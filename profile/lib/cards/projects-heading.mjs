import { createAnim } from '../svg.mjs'
import { decorGrid } from '../decor.mjs'

export default {
  id: 'projects-heading',
  build(ctx) {
    const { P, cfg } = ctx
    const A = createAnim(11)
    const W = 1280
    const H = 120
    let body = decorGrid(ctx, A, { x: W - 36 - 14 * 18 + 4, y: 20, cols: 14, rows: 5, pitch: 18, size: 14, seed: 7701, delay: 0.2 })
    body += `<g${A.attr('rise', 0.3)}>${ctx.sq(36, 34, 12, ctx.accent, { rx: 3 })}${ctx.sq(52, 34, 12, P.levels[2], { rx: 3 })}${ctx.text(36, 86, 'Dự án nổi bật', { size: 32, weight: 700 })}</g>`
    body += `<g${A.attr('rise', 0.6)}>${ctx.text(36 + 13 * 0.6 * 32 + 24, 86, `${cfg.projects.length} repo chọn lọc`, { size: 16, fill: P.muted })}</g>`
    return { w: W, h: H, css: A.css(), body, title: 'Dự án nổi bật', desc: `${cfg.projects.length} dự án chọn lọc trên GitHub.` }
  },
}
