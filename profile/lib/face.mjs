import path from 'node:path'
import sharp from 'sharp'

export const FACE_N = 40
const PX = 8 // mỗi ô lưới lấy mẫu 8x8 điểm ảnh
const BG_MAX = 6 // điểm ảnh có kênh sáng nhất <= giá trị này coi là nền đen

function inPolygon(px, py, poly) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

// Cắt ảnh sát mặt (cho phép vùng cắt vượt ra ngoài ảnh, phần thiếu được đệm đen) rồi đổi thành lưới 40x40.
// Mỗi ô là -1 (nền, để trống) hoặc 0..6 (0 tối nhất, 6 sáng nhất).
// Nền là phần đen của ảnh đã tách nền; silhouette (tọa độ theo điểm ảnh của ảnh gốc) chỉ để cắt bỏ phần áo.
export async function buildFace(cfg, root) {
  const { path: file, crop, silhouette } = cfg.photo
  const N = FACE_N
  const S = N * PX
  const src = path.resolve(root, file)
  const meta = await sharp(src).metadata()

  // Nền trong suốt được đặt lên nền đen. Vùng "erase" (ví dụ logo/watermark) được tô bằng màu lấy ngay bên trái nó.
  const flatSrc = await sharp(src).flatten({ background: '#000000' }).png().toBuffer()
  const patches = []
  for (const r of cfg.photo.erase ?? []) {
    const px = await sharp(flatSrc).extract({ left: Math.max(0, r.x - 20), top: r.y + Math.floor(r.h / 2), width: 1, height: 1 }).removeAlpha().raw().toBuffer()
    const input = await sharp({ create: { width: r.w, height: r.h, channels: 3, background: { r: px[0], g: px[1], b: px[2] } } }).png().toBuffer()
    patches.push({ input, left: r.x, top: r.y })
  }
  const cleanSrc = patches.length ? await sharp(flatSrc).composite(patches).png().toBuffer() : flatSrc

  const x0 = Math.max(0, crop.left)
  const y0 = Math.max(0, crop.top)
  const x1 = Math.min(meta.width, crop.left + crop.size)
  const y1 = Math.min(meta.height, crop.top + crop.size)
  const piece = await sharp(cleanSrc).extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 }).toBuffer()
  const padded = await sharp({ create: { width: crop.size, height: crop.size, channels: 3, background: '#000000' } })
    .composite([{ input: piece, left: x0 - crop.left, top: y0 - crop.top }])
    .png()
    .toBuffer()
  const big = await sharp(padded).resize(S, S, { kernel: 'lanczos3' }).png().toBuffer()

  // Ô nào có đủ điểm ảnh không đen thì là người
  const { data: rgb, info } = await sharp(big).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const ch = info.channels
  let fg = new Array(N * N).fill(false)
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      let hit = 0
      for (let y = 0; y < PX; y++)
        for (let x = 0; x < PX; x++) {
          const o = ((j * PX + y) * S + i * PX + x) * ch
          if (Math.max(rgb[o], rgb[o + 1], rgb[o + 2]) > BG_MAX) hit++
        }
      fg[j * N + i] = hit >= (PX * PX) / 2
    }
  }

  // Tóc rất tối có thể lủng lỗ: nền nào không nối được ra mép ảnh thì thuộc về người
  const outside = new Array(N * N).fill(false)
  const stack = []
  const push = (i, j) => {
    if (i < 0 || j < 0 || i >= N || j >= N || fg[j * N + i] || outside[j * N + i]) return
    outside[j * N + i] = true
    stack.push([i, j])
  }
  for (let k = 0; k < N; k++) [push(k, 0), push(k, N - 1), push(0, k), push(N - 1, k)]
  while (stack.length) {
    const [i, j] = stack.pop()
    push(i + 1, j), push(i - 1, j), push(i, j + 1), push(i, j - 1)
  }
  fg = fg.map((v, k) => v || !outside[k])

  // Cắt phần áo theo silhouette
  const poly = silhouette.map(([x, y]) => [(x - crop.left) / crop.size, (y - crop.top) / crop.size])
  const inside = fg.map((v, k) => {
    if (!v) return false
    const i = k % N
    const j = Math.floor(k / N)
    return inPolygon((i + 0.5) / N, (j + 0.5) / N, poly)
  })

  // Tăng tương phản cục bộ (ảnh gốc trừ bản mờ) để lộ chân mày, mắt, kính, môi khi thu nhỏ còn 40x40.
  // Điểm nền được thay bằng độ sáng trung bình để viền đen không kéo lệch kết quả.
  const grey = await sharp(big).greyscale().raw().toBuffer()
  let sum = 0
  let cnt = 0
  const isFg = new Uint8Array(S * S)
  for (let p = 0; p < S * S; p++) {
    if (Math.max(rgb[p * ch], rgb[p * ch + 1], rgb[p * ch + 2]) > BG_MAX) {
      isFg[p] = 1
      sum += grey[p]
      cnt++
    }
  }
  const mean = Math.round(sum / Math.max(1, cnt))
  const flat = Buffer.from(grey.map((v, p) => (isFg[p] ? v : mean)))
  const blurred = await sharp(flat, { raw: { width: S, height: S, channels: 1 } }).blur(S / 14).extractChannel(0).raw().toBuffer()
  const enhanced = Buffer.from(flat.map((v, p) => Math.max(0, Math.min(255, Math.round(v + 1.6 * (v - blurred[p]))))))
  const data = await sharp(enhanced, { raw: { width: S, height: S, channels: 1 } })
    .resize(N, N, { kernel: 'lanczos3' })
    .extractChannel(0)
    .raw()
    .toBuffer()

  // Trộn thang tuyến tính với cân bằng histogram: tóc vẫn tối nhất nhưng da được chia đủ sắc độ để lộ mắt, kính, môi
  const idx = []
  for (let k = 0; k < N * N; k++) if (inside[k]) idx.push(k)
  const sorted = [...idx].sort((p, q) => data[p] - data[q])
  const rank = new Map(sorted.map((k, r) => [k, r / Math.max(1, sorted.length - 1)]))
  const vals = idx.map((k) => data[k]).sort((p, q) => p - q)
  const lo = vals[Math.floor(vals.length * 0.02)]
  const hi = vals[Math.floor(vals.length * 0.98)]

  return inside.map((on, k) => {
    if (!on) return -1
    const linear = Math.min(1, Math.max(0, (data[k] - lo) / Math.max(1, hi - lo)))
    return Math.round((0.4 * linear + 0.6 * rank.get(k)) * 6)
  })
}
