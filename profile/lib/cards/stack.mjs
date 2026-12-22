import { createAnim, r2, fit } from '../svg.mjs'
import { iconMarkup } from '../icons.mjs'

const W = 1280
const D = 13
const COLS = 8
const GAP = 14
const PAD = 36
const TILE_H = 130

export default {
  id: 'stack',
  build(ctx) {
    const { P, cfg } = ctx
    const A = createAnim(D)
    const items = cfg.stack
    const tileW = (W - PAD * 2 - GAP * (COLS - 1)) / COLS
    const rows = Math.ceil(items.length / COLS)
    const top = 76
    const H = top + rows * (TILE_H + GAP) - GAP + PAD

    let body = ctx.heading(A, 'Công nghệ')
    items.forEach((it, i) => {
      const x = PAD + (i % COLS) * (tileW + GAP)
      const y = top + Math.floor(i / COLS) * (TILE_H + GAP)
      const cx = x + tileW / 2
      body +=
        `<g${A.attr('flip', 0.3 + i * 0.11)}>` +
        `<rect x="${r2(x)}" y="${y}" width="${r2(tileW)}" height="${TILE_H}" rx="10" fill="${P.levels[0]}" stroke="${P.border}"/>` +
        iconMarkup(it.icon, r2(cx - 21), y + 24, 42, ctx.accent) +
        ctx.text(cx, y + 104, fit(it.name, 16, tileW - 16), { size: 16, anchor: 'middle' }) +
        `</g>`
    })

    return {
      w: W,
      h: H,
      css: A.css(),
      body,
      title: 'Công nghệ',
      desc: `Công nghệ thường dùng: ${items.map((i) => i.name).join(', ')}.`,
    }
  },
}
