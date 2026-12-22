import { createAnim, r2, fit } from '../svg.mjs'

const W = 630
const H = 400
const D = 12
const PITCH = 26
const SIZE = 22

// Chia 100 ô theo phần trăm (largest remainder để tổng luôn đúng 100)
export function allocate(percents) {
  const base = percents.map((p) => Math.floor(p))
  let left = 100 - base.reduce((a, b) => a + b, 0)
  const order = percents.map((p, i) => [p - Math.floor(p), i]).sort((a, b) => b[0] - a[0])
  for (const [, i] of order) {
    if (left <= 0) break
    base[i]++
    left--
  }
  return base
}

export default {
  id: 'languages',
  build(ctx) {
    const { P, data } = ctx
    const A = createAnim(D)
    const sorted = [...data.languages].sort((a, b) => b.size - a.size)
    const total = sorted.reduce((s, l) => s + l.size, 0) || 1
    const top = sorted.slice(0, 4).map((l) => ({ name: l.name, pct: (l.size / total) * 100 }))
    const rest = 100 - top.reduce((s, l) => s + l.pct, 0)
    const entries = rest > 0.05 ? [...top, { name: 'Khác', pct: rest, other: true }] : top
    const counts = allocate(entries.map((e) => e.pct))
    // ngôn ngữ lớn nhất đậm nhất; "Khác" là ô trống có viền
    const fills = entries.map((e, i) => (e.other ? P.levels[0] : P.levels[4 - i]))

    let body = ctx.heading(A, 'Ngôn ngữ')
    if (data.sample) body += ctx.sampleBadge(A, W - 32, 46)

    const gx = 32
    const gy = 84
    body += `<pattern id="pl" x="${gx}" y="${gy}" width="${PITCH}" height="${PITCH}" patternUnits="userSpaceOnUse"><rect width="${SIZE}" height="${SIZE}" rx="4" fill="${P.levels[0]}"/></pattern>`
    body += `<rect x="${gx}" y="${gy}" width="${10 * PITCH - 4}" height="${10 * PITCH - 4}" fill="url(#pl)"/>`
    let k = 0
    entries.forEach((e, ei) => {
      for (let n = 0; n < counts[ei]; n++, k++) {
        const x = gx + (k % 10) * PITCH
        const y = gy + Math.floor(k / 10) * PITCH
        const stroke = e.other ? ` stroke="${P.border}"` : ''
        body += `<rect${A.attr('pop', 0.3 + k * 0.022)} x="${x}" y="${y}" width="${SIZE}" height="${SIZE}" rx="4" fill="${fills[ei]}"${stroke}/>`
      }
    })

    const lx = gx + 10 * PITCH + 28
    entries.forEach((e, i) => {
      const y = 112 + i * 44
      const stroke = e.other ? ` stroke="${P.border}"` : ''
      body +=
        `<g${A.attr('slide', 0.8 + i * 0.35)}>` +
        `<rect x="${lx}" y="${y - 14}" width="18" height="18" rx="4" fill="${fills[i]}"${stroke}/>` +
        ctx.text(lx + 30, y, fit(e.name, 17, 120), { size: 17 }) +
        ctx.text(W - 32, y, `${e.pct.toFixed(1)}%`, { size: 17, weight: 700, fill: P.muted, anchor: 'end' }) +
        `</g>`
    })

    return {
      w: W,
      h: H,
      css: A.css(),
      body,
      title: 'Ngôn ngữ',
      desc: `Tỉ lệ ngôn ngữ: ${entries.map((e) => `${e.name} ${e.pct.toFixed(1)}%`).join(', ')}.${data.sample ? ' Đây là dữ liệu mẫu.' : ''}`,
    }
  },
}
