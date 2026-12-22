import { r2, rng, seedOf, createAnim } from '../svg.mjs'
import { FACE_N } from '../face.mjs'
import { layoutPixelText } from '../pixel-font.mjs'

const W = 1280
const H = 420
const D = 13

// Pha trộn màu hex với màu khác, dùng cho ánh sáng quét qua tên
function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const ch = (s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t)
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('')}`
}

export default {
  id: 'header',
  build(ctx) {
    const { P, cfg, mode, prep } = ctx
    const A = createAnim(D)
    const sq = (x, y, s, fill, extra = '') => `<rect${extra} x="${r2(x)}" y="${r2(y)}" width="${s}" height="${s}" rx="${r2(s * 0.24)}" fill="${fill}"/>`
    let body = ''

    // ---- Ảnh chân dung: lưới 40x40, 7 sắc độ. Sáng/tối đảo theo chế độ để luôn đọc ra khuôn mặt.
    const fx = 30
    const fy = 30
    const fp = 9
    const fs = 7.4
    body +=
      `<pattern id="pf" x="${fx}" y="${fy}" width="${fp}" height="${fp}" patternUnits="userSpaceOnUse">` +
      `<rect width="${fs}" height="${fs}" rx="1.8" fill="${P.levels[0]}"/></pattern>` +
      `<rect x="${fx}" y="${fy}" width="${FACE_N * fp - 1.6}" height="${FACE_N * fp - 1.6}" fill="url(#pf)"/>`
    const rand = rng(seedOf(`${cfg.username}-face`))
    const mid = (FACE_N - 1) / 2
    prep.face.forEach((v, k) => {
      if (v < 0) return
      const i = k % FACE_N
      const j = Math.floor(k / FACE_N)
      const shade = mode === 'light' ? P.shades[6 - v] : P.shades[v]
      const d = Math.hypot(i - mid, j - mid) * 0.07 + rand() * 0.2
      body += `<rect${A.attr('pop', d)} x="${r2(fx + i * fp)}" y="${r2(fy + j * fp)}" width="${fs}" height="${fs}" rx="1.8" fill="${shade}"/>`
    })

    // ---- Tên bằng font pixel 5x7 trên lưới contribution graph
    const name = layoutPixelText(cfg.name)
    const areaX = 440
    const areaW = 810
    const pitch = Math.min(18, Math.floor(areaW / (name.cols + 4)))
    const size = pitch - 4
    const cols = Math.floor(areaW / pitch)
    const rows = 11
    const gridH = rows * pitch - 4
    const contentH = gridH + 38 + 34 + 26
    const gy = Math.round((H - contentH) / 2)
    const nameCol = Math.floor((cols - name.cols) / 2)
    const nameRow = Math.floor((rows - 7) / 2)

    const glow = mode === 'light' ? P.levels[2] : mix(P.levels[4], '#FFFFFF', 0.65)
    const nameColor = P.levels[4]
    const G = 1.3 // độ trễ từ lúc ô nổi lên đến lúc sáng thành chữ
    const rand2 = rng(seedOf(`${cfg.username}-graph`))
    const rect = (c, r, fill, extra) =>
      `<rect${extra} x="${areaX + c * pitch}" y="${gy + r * pitch}" width="${size}" height="${size}" rx="${r2(size * 0.22)}" fill="${fill}"`
    let grid = ''
    let glints = ''
    // Chỉ các ô của tên được tô màu; mọi ô còn lại để trống như đồ thị chưa có đóng góp
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        if (!name.lit.has(`${c - nameCol},${r - nameRow}`)) continue
        const d = (c / cols) * 1.35 + rand2() * 0.3
        const lit = d + G
        grid += `${rect(c, r, nameColor, ` class="a nm" style="--c0:${P.levels[0]};animation-delay:${r2(d)}s,${r2(lit)}s"`)}/>`
        glints += `${rect(c, r, glow, ` class="a gl" style="animation-delay:${r2(lit + 0.9)}s"`)} opacity="0"/>`
      }
    }
    body +=
      `<pattern id="pg" x="${areaX}" y="${gy}" width="${pitch}" height="${pitch}" patternUnits="userSpaceOnUse">` +
      `<rect width="${size}" height="${size}" rx="${r2(size * 0.22)}" fill="${P.levels[0]}"/></pattern>` +
      `<rect x="${areaX}" y="${gy}" width="${cols * pitch - 4}" height="${gridH}" fill="url(#pg)"/>` +
      grid +
      glints

    // Tên sáng lên từ trái sang phải; sau đó hai lượt ánh sáng quét qua
    const holdEnd = A.holdEnd
    const revert = holdEnd + A.outT - G + 0.1
    A.custom(
      `@keyframes lit{0%{fill:var(--c0)}${A.p(0.35)}{fill:${nameColor}}${A.p(revert - 0.05)}{fill:${nameColor}}${A.p(revert)}{fill:var(--c0)}100%{fill:var(--c0)}}` +
        `@keyframes glint{0%{opacity:0}${A.p(0.2)}{opacity:.8}${A.p(0.75)}{opacity:0}${A.p(3.8)}{opacity:0}${A.p(4.0)}{opacity:.8}${A.p(4.55)}{opacity:0}100%{opacity:0}}`,
      `.nm{animation:pop ${D}s infinite both,lit ${D}s infinite both}.gl{animation:glint ${D}s infinite both}`,
    )

    // ---- Chức danh và nơi ở
    const tx = areaX
    const ty = gy + gridH + 52
    body += `<g${A.attr('rise', 2.2)}>${sq(tx, ty - 22, 10, ctx.accent)}${sq(tx + 14, ty - 22, 10, P.levels[2])}${ctx.text(tx + 40, ty, cfg.role, { size: 30, weight: 700 })}</g>`
    body += `<g${A.attr('rise', 2.5)}>${sq(tx, ty + 18, 10, P.levels[1])}${ctx.text(tx + 40, ty + 36, cfg.location, { size: 20, fill: P.muted })}</g>`

    return {
      w: W,
      h: H,
      css: A.css(),
      body,
      title: `${cfg.name} - ${cfg.role}`,
      desc: `Ảnh chân dung của ${cfg.name} dựng từ lưới 40x40 ô vuông, bên cạnh tên viết bằng font pixel trên lưới contribution graph. ${cfg.role}, ${cfg.location}.`,
    }
  },
}
