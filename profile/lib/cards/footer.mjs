import { createAnim, textWidth } from '../svg.mjs'

const W = 1280
const H = 190
const D = 11
const BAR = 40

export default {
  id: 'footer',
  build(ctx) {
    const { P } = ctx
    const A = createAnim(D)
    const size = 26
    const cmd = 'git push origin main'
    const tx = 36 + 2 * 0.6 * size
    const cw = textWidth(cmd, size)
    const typeStart = 0.3
    const typeEnd = 1.2

    // Gõ lệnh: một tấm phủ màu nền co dần về bên phải để lộ chữ từng ký tự
    let body = `<g${A.attr('fade', 0.1)}>${ctx.text(36, 66, '$', { size, weight: 700, fill: ctx.accent })}${ctx.text(tx, 66, cmd, { size })}</g>`
    body += `<rect class="a cover" x="${tx - 2}" y="34" width="${cw + 6}" height="40" fill="${P.card}"/>`
    body += `<rect class="a cursor" x="${tx + cw + 8}" y="40" width="14" height="28" fill="${ctx.accent}"/>`
    A.custom(
      `@keyframes cover{0%{transform:scaleX(1)}${A.p(typeStart)}{transform:scaleX(1);animation-timing-function:steps(${cmd.length},end)}${A.p(typeEnd)}{transform:scaleX(0)}${A.p(A.holdEnd + 0.4)}{transform:scaleX(0)}${A.p(A.holdEnd + 0.45)}{transform:scaleX(1)}100%{transform:scaleX(1)}}` +
        `.cover{transform-origin:100% 50%;transform:scaleX(0)}@keyframes blink{0%,49%{opacity:1}50%,100%{opacity:0}}`,
      `.cover{animation:cover ${D}s infinite both}.cursor{animation:blink 1.1s steps(1) infinite}`,
    )

    // Thanh tiến trình bằng ô vuông
    const bx = 36
    const by = 98
    for (let i = 0; i < BAR; i++) {
      const lv = 1 + Math.min(3, Math.floor((i / BAR) * 4))
      body += ctx.sq(bx + i * 24, by, 18, P.levels[lv], { rx: 4, attrs: A.attr('pop', 1.4 + i * 0.03) })
    }
    body += `<g${A.attr('rise', 2.8)}>${ctx.sq(bx + BAR * 24 + 8, by + 2, 14, ctx.accent, { rx: 3 })}</g>`
    body += `<g${A.attr('rise', 2.8)}>${ctx.text(36, 164, 'Everything up-to-date', { size: 20, weight: 700, fill: ctx.accent })}</g>`

    return { w: W, h: H, css: A.css(), body, title: 'git push origin main', desc: 'Lệnh git push origin main, thanh ô vuông chạy đầy và dòng Everything up-to-date.' }
  },
}
