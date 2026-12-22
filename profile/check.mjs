// Kiểm tra mọi SVG hợp lệ và tuân thủ luật của GitHub (không script, không file ngoài).
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dir = path.join(root, 'profile/cards')
const errors = []
const fail = (file, msg) => errors.push(`${file}: ${msg}`)

// Kiểm tra thẻ mở/đóng khớp nhau và thuộc tính có ngoặc kép
function checkWellFormed(file, svg) {
  const stack = []
  const re = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<(\/?)([A-Za-z][\w:.-]*)((?:\s+[\w:.-]+="[^"]*")*)\s*(\/?)>/g
  let last = 0
  let m
  while ((m = re.exec(svg))) {
    const between = svg.slice(last, m.index)
    if (/[<]/.test(between)) return fail(file, `có "<" lạ gần vị trí ${last}`)
    last = re.lastIndex
    if (!m[2]) continue
    if (m[4]) continue
    if (m[1]) {
      if (stack.pop() !== m[2]) return fail(file, `thẻ đóng </${m[2]}> không khớp`)
    } else stack.push(m[2])
  }
  if (svg.slice(last).trim()) return fail(file, 'còn nội dung thừa sau thẻ cuối')
  if (stack.length) fail(file, `thẻ chưa đóng: ${stack.join(', ')}`)
}

const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.svg')).sort()
if (!files.length) fail('profile/cards', 'chưa có SVG nào, hãy chạy npm run render')

for (const f of files) {
  const svg = await fs.readFile(path.join(dir, f), 'utf8')
  checkWellFormed(f, svg)
  if (/<script|<foreignObject|\son\w+\s*=|javascript:/i.test(svg)) fail(f, 'có script hoặc event handler')
  if (/(href|src)\s*=\s*"(?!data:|#)/i.test(svg) || /url\(\s*['"]?(?!data:|#)/i.test(svg) || /@import/.test(svg)) fail(f, 'tham chiếu file ngoài')
  if (/:hover|:focus|:active/.test(svg)) fail(f, 'dùng hover/focus (ảnh trên GitHub không có tương tác)')
  if (!/<title id="t">.+<\/title>/.test(svg) || !/<desc id="d">.+<\/desc>/.test(svg)) fail(f, 'thiếu title/desc')
  if (!svg.includes('font/woff2;base64,')) fail(f, 'chưa nhúng font')
  if (svg.includes('@keyframes') && !svg.includes('prefers-reduced-motion')) fail(f, 'có animation nhưng thiếu prefers-reduced-motion')
  const kb = Buffer.byteLength(svg) / 1024
  if (kb > 400) fail(f, `quá nặng (${kb.toFixed(0)} KB)`)
  try {
    // librsvg đọc XML rất chặt: file hỏng sẽ báo lỗi ở đây
    const meta = await sharp(Buffer.from(svg)).metadata()
    const m = svg.match(/width="(\d+)" height="(\d+)" viewBox="0 0 (\d+) (\d+)"/)
    if (!m || m[1] !== m[3] || m[2] !== m[4] || meta.width !== Number(m[1])) fail(f, 'width/height không khớp viewBox')
    await sharp(Buffer.from(svg)).resize({ width: 64 }).raw().toBuffer()
  } catch (e) {
    fail(f, `không đọc được bằng sharp: ${e.message}`)
  }
}

// Mỗi card phải có đủ bản light và dark, README chỉ trỏ tới file có thật
const readme = await fs.readFile(path.join(root, 'README.md'), 'utf8')
const refs = [...readme.matchAll(/(?:src|srcset)="([^"]+)"/g)].map((m) => m[1])
for (const r of refs) if (!files.includes(path.basename(r))) fail('README.md', `trỏ tới file không tồn tại: ${r}`)
for (const f of files) if (!refs.some((r) => r.endsWith(`/${f}`))) fail('README.md', `không dùng ${f}`)
const imgs = [...readme.matchAll(/<img [^>]*>/g)].map((m) => m[0])
for (const tag of imgs) if (!/alt="[^"]+"/.test(tag)) fail('README.md', `ảnh thiếu alt: ${tag.slice(0, 60)}`)

if (errors.length) {
  console.error(`Phát hiện ${errors.length} lỗi:\n- ${errors.join('\n- ')}`)
  process.exit(1)
}
console.log(`OK: ${files.length} SVG hợp lệ, README trỏ đúng ${refs.length} đường dẫn, ${imgs.length} ảnh đều có alt.`)
