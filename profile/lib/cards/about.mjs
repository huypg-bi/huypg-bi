import { createAnim, r2, fit, textWidth } from '../svg.mjs'
import { createHash } from 'node:crypto'

const W = 1280
const D = 12
const ROW = 64
const TOP = 150

// Mã hash ngắn sinh từ chính nội dung dòng đó
const shortHash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 7)

export default {
  id: 'about',
  build(ctx) {
    const { P, cfg } = ctx
    const A = createAnim(D)
    const items = cfg.about
    const H = TOP + (items.length - 1) * ROW + 38
    const size = 22
    const gx = 64 // cột của nhánh git
    let body = ''

    // Thanh tiêu đề kiểu cửa sổ terminal
    body += `<path d="M1 48V11a10 10 0 0 1 10-10h1258a10 10 0 0 1 10 10v37z" fill="${P.levels[0]}"/><path d="M1 48.5h1278" stroke="${P.border}"/>`
    ;[1, 2, 3].forEach((lv, i) => {
      body += ctx.sq(24 + i * 22, 19, 11, P.levels[lv], { rx: 2.5 })
    })
    body += ctx.text(W / 2, 30, `~/${cfg.username}  git log --graph`, { size: 15, fill: P.muted, anchor: 'middle' })
    body += `<g${A.attr('fade', 0.1)}>${ctx.text(36, 98, '$', { size: size, weight: 700, fill: ctx.accent })}${ctx.text(36 + 2 * 13.2, 98, 'git log --graph --oneline', { size })}</g>`

    // Nhánh git: các ô nhỏ nối giữa các commit, vẽ dần xuống theo từng commit
    const step = 0.6
    const first = 0.5
    let line = ''
    let rows = ''
    const baseY = (i) => TOP + i * ROW
    items.forEach((it, i) => {
      const y = baseY(i)
      const d = first + i * step
      const head = i === 0
      const hash = shortHash(`${it.message}${it.date}`)
      let x = 104
      let row = ctx.text(x, y, hash, { size, weight: 700, fill: ctx.accent })
      x += textWidth(hash, size) + 14
      if (head) {
        const label = '(HEAD -> main)'
        const w = textWidth(label, size) + 16
        row += `<rect x="${r2(x)}" y="${y - 22}" width="${r2(w)}" height="32" rx="5" fill="${ctx.accent}"/>`
        row += ctx.text(x + w / 2, y, label, { size, weight: 700, fill: P.card, anchor: 'middle' })
        x += w + 14
      }
      const dateW = textWidth(it.date, size)
      const msg = fit(it.message, size, 1244 - dateW - 28 - x)
      row += ctx.text(x, y, msg, { size })
      row += ctx.text(1244, y, it.date, { size, fill: P.muted, anchor: 'end' })
      rows += `<g${A.attr('slide', d)}>${row}</g>`
      // nút commit
      rows += ctx.sq(gx - 9, y - 18, 18, head ? ctx.accent : P.levels[2], { rx: 4, attrs: A.attr('pop', d) })
      // đoạn nhánh nối xuống commit kế tiếp
      if (i < items.length - 1) {
        const y0 = y - 18 + 18 + 5
        const y1 = baseY(i + 1) - 18 - 5
        const n = Math.max(1, Math.floor((y1 - y0) / 10))
        for (let k = 0; k < n; k++) {
          line += ctx.sq(gx - 3, y0 + k * 10, 6, P.levels[1], { rx: 1.5, attrs: A.attr('pop', d + 0.1 + (k / n) * (step - 0.15)) })
        }
      }
    })

    return {
      w: W,
      h: H,
      css: A.css(),
      body: body + line + rows,
      title: 'Giới thiệu',
      desc: `Lịch sử git log --graph kể về ${cfg.name}: ${items.map((i) => `${i.date}: ${i.message}`).join('; ')}.`,
    }
  },
}
