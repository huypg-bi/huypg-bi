import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import subsetFont from 'subset-font'

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../node_modules/jetbrains-mono/fonts/webfonts')
const FILES = { 400: 'JetBrainsMono-Regular.woff2', 700: 'JetBrainsMono-Bold.woff2' }
const cache = new Map()

// Cắt JetBrains Mono chỉ còn những chữ card dùng, nhúng vào SVG dạng base64
export async function buildFontCss(chars) {
  let css = ''
  for (const [weight, file] of Object.entries(FILES)) {
    const text = [...chars[weight]].join('')
    if (!text) continue
    if (!cache.has(file)) cache.set(file, await fs.readFile(path.join(dir, file)))
    const out = await subsetFont(cache.get(file), text, { targetFormat: 'woff2' })
    css += `@font-face{font-family:JBM;font-weight:${weight};src:url(data:font/woff2;base64,${Buffer.from(out).toString('base64')}) format('woff2')}`
  }
  return css
}
