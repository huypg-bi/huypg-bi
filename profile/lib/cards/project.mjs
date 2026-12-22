import { createAnim, fit, wrap, textWidth, r2 } from '../svg.mjs'
import { decorGrid } from '../decor.mjs'

const W = 630
const H = 240

export function projectCard(index) {
  return {
    id: `project-${index + 1}`,
    build(ctx) {
      const { P, cfg } = ctx
      const p = cfg.projects[index]
      const A = createAnim(11 + (index % 2) * 0.5)
      const base = index * 0.12
      let body = decorGrid(ctx, A, { x: W - 32 - 6 * 12 + 2, y: 26, cols: 6, rows: 3, pitch: 12, size: 9, seed: 9000 + index, delay: 0.2 + base, spread: 0.8 })

      body += `<g${A.attr('rise', 0.3 + base)}>${ctx.sq(32, 40, 9, ctx.accent, { rx: 2 })}${ctx.sq(43, 40, 9, P.levels[2], { rx: 2 })}${ctx.sq(32, 51, 9, P.levels[2], { rx: 2 })}${ctx.sq(43, 51, 9, P.levels[1], { rx: 2 })}`
      body += ctx.text(64, 62, fit(p.name, 26, 400), { size: 26, weight: 700 }) + '</g>'

      wrap(p.description.normalize('NFC'), Math.floor((W - 64) / (0.6 * 16)), 3).forEach((line, i) => {
        body += `<g${A.attr('rise', 0.5 + base + i * 0.15)}>${ctx.text(32, 102 + i * 24, line, { size: 16, fill: P.muted })}</g>`
      })

      // Tag dạng chip
      let x = 32
      p.tags.forEach((tag, i) => {
        const w = textWidth(tag, 14) + 22
        body +=
          `<g${A.attr('pop', 1.0 + base + i * 0.15)}><rect x="${r2(x)}" y="166" width="${r2(w)}" height="28" rx="6" fill="${P.levels[0]}" stroke="${P.border}"/>` +
          ctx.text(x + w / 2, 185, tag, { size: 14, anchor: 'middle' }) +
          `</g>`
        x += w + 10
      })

      body += `<g${A.attr('rise', 1.4 + base)}>${ctx.sq(32, 211, 12, ctx.accent, { rx: 3 })}${ctx.text(52, 222, p.language, { size: 15 })}</g>`

      return {
        w: W,
        h: H,
        css: A.css(),
        body,
        href: p.url,
        title: `${p.name} - ${p.language}`,
        desc: `${p.description} Ngôn ngữ chính ${p.language}. Thẻ: ${p.tags.join(', ')}.`,
      }
    },
  }
}
