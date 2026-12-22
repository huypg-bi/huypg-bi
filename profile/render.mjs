// Vẽ toàn bộ card (light + dark) vào profile/cards/ và ghi README.md.
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildPalette, MODES } from './lib/palette.mjs'
import { createCtx, shell } from './lib/svg.mjs'
import { buildFontCss } from './lib/font.mjs'
import { buildFace } from './lib/face.mjs'
import { loadData } from './lib/data.mjs'
import { buildLayout } from './lib/layout.mjs'
import { buildReadme } from './lib/readme.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cfg = JSON.parse(await fs.readFile(path.join(root, 'profile/config.json'), 'utf8'))
const data = loadData(root)
const palettes = buildPalette(cfg.accent.hue)
const prep = { face: await buildFace(cfg, root) }
const rows = buildLayout(cfg)
const outDir = path.join(root, 'profile/cards')

await fs.rm(outDir, { recursive: true, force: true })
await fs.mkdir(outDir, { recursive: true })

const results = new Map()
let count = 0
for (const card of rows.flatMap((r) => r.cards)) {
  // Vẽ cả hai chế độ trước để gom đủ ký tự, rồi mới cắt font một lần cho cả hai
  const drawn = MODES.map((mode) => {
    const ctx = createCtx({ P: palettes[mode], mode, cfg, data, prep })
    return { mode, ctx, out: card.build(ctx) }
  })
  const chars = { 400: new Set(), 700: new Set() }
  for (const { ctx } of drawn) for (const w of [400, 700]) ctx.chars[w].forEach((c) => chars[w].add(c))
  const fontCss = await buildFontCss(chars)

  for (const { mode, out } of drawn) {
    const svg = shell({ ...out, fontCss, P: palettes[mode] })
    await fs.writeFile(path.join(outDir, `${card.id}-${mode}.svg`), svg)
    count++
  }
  results.set(card.id, { id: card.id, alt: drawn[0].out.title === drawn[0].out.desc ? drawn[0].out.title : `${drawn[0].out.title}. ${drawn[0].out.desc}`, href: drawn[0].out.href, w: drawn[0].out.w, h: drawn[0].out.h })
}

await fs.writeFile(path.join(root, 'README.md'), buildReadme(rows, results))
await fs.writeFile(path.join(root, 'profile/cards/manifest.json'), JSON.stringify({ rows: rows.map((r) => ({ width: r.width, cards: r.cards.map((c) => results.get(c.id)) })) }, null, 2) + '\n')
console.log(`Đã vẽ ${count} file SVG (${results.size} card x ${MODES.length} chế độ)${data.sample ? ' bằng dữ liệu mẫu' : ' bằng dữ liệu GitHub thật'}.`)
