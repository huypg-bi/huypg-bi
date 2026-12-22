import { createAnim, r2 } from '../svg.mjs'
import { iconMarkup } from '../icons.mjs'

const W = 240
const H = 96

export function linkCard(index) {
  return {
    id: `link-${index + 1}`,
    build(ctx) {
      const { P, cfg } = ctx
      const l = cfg.links[index]
      const A = createAnim(10 + (index % 2) * 0.5)
      const d = index * 0.15
      let body =
        `<g${A.attr('pop', 0.2 + d)}><rect x="20" y="20" width="56" height="56" rx="10" fill="${ctx.accent}"/>` +
        iconMarkup(l.icon, 32, 32, 32, P.card) +
        `</g>`
      body += `<g${A.attr('rise', 0.5 + d)}>${ctx.text(92, 54, l.label, { size: 22, weight: 700 })}</g>`
      for (let i = 0; i < 5; i++) {
        body += ctx.sq(92 + i * 14, 66, 9, P.levels[i === 0 ? 1 : i], { rx: 2, attrs: A.attr('pop', 0.9 + d + i * 0.1) })
      }
      return { w: W, h: H, css: A.css(), body, href: l.url, title: l.label, desc: `Liên kết tới ${l.label}.` }
    },
  }
}
