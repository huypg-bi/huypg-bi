import { createAnim, r2 } from '../svg.mjs'
import { computeStreaks, toWeeks, fmtDate, fmtNum } from '../data.mjs'

const W = 1280
const H = 340
const D = 14
const PITCH = 17
const SIZE = 13

// Mức màu theo phân vị của các ngày có đóng góp, giống cách GitHub chia mức
function levelFn(days) {
  const nz = days.map((d) => d.count).filter((c) => c > 0).sort((a, b) => a - b)
  const q = (p) => nz[Math.min(nz.length - 1, Math.floor(nz.length * p))] ?? 1
  const [a, b, c] = [q(0.25), q(0.5), q(0.75)]
  return (n) => (n === 0 ? 0 : n <= a ? 1 : n <= b ? 2 : n <= c ? 3 : 4)
}

export default {
  id: 'streak',
  build(ctx) {
    const { P, data } = ctx
    const A = createAnim(D)
    const days = data.calendar.days
    const weeks = toWeeks(days)
    const level = levelFn(days)
    const { total, current, longest } = computeStreaks(days)
    const gx = 36
    const gy = 114

    let body = ctx.heading(A, 'Chuỗi đóng góp')
    if (data.sample) body += ctx.sampleBadge(A, W - 36, 46)

    const gw = weeks.length * PITCH - (PITCH - SIZE)
    body += `<pattern id="ps" x="${gx}" y="${gy}" width="${PITCH}" height="${PITCH}" patternUnits="userSpaceOnUse"><rect width="${SIZE}" height="${SIZE}" rx="3" fill="${P.levels[0]}"/></pattern>`
    body += `<rect x="${gx}" y="${gy}" width="${gw}" height="${7 * PITCH - (PITCH - SIZE)}" fill="url(#ps)"/>`

    // Nhãn tháng ở tuần đầu tiên của mỗi tháng; bỏ nhãn nếu sát nhãn kế tiếp để không đè chữ
    const marks = []
    weeks.forEach((w, c) => {
      const m = Number(w.find(Boolean).date.slice(5, 7))
      if (c === 0 || m !== marks.at(-1).m) marks.push({ c, m })
    })
    marks.forEach((mk, i) => {
      const next = marks[i + 1]?.c ?? weeks.length + 3
      if (next - mk.c >= 3) body += `<g${A.attr('fade', 0.2)}>${ctx.text(gx + mk.c * PITCH, gy - 12, `Th${mk.m}`, { size: 12, fill: P.muted })}</g>`
    })

    const inStreak = new Set()
    if (longest.len > 0) for (const d of days) if (d.date >= longest.start && d.date <= longest.end) inStreak.add(d.date)

    // Gợn sóng dựng đồ thị từ trái sang phải
    let ring = ''
    let k = 0
    const stepDay = Math.min(0.06, 2.6 / Math.max(1, longest.len))
    weeks.forEach((w, c) => {
      w.forEach((d, r) => {
        if (!d) return
        const lv = level(d.count)
        const x = gx + c * PITCH
        const y = gy + r * PITCH
        if (lv > 0) body += `<rect${A.attr('pop', (c / weeks.length) * 1.7 + ((c * 7 + r) % 5) * 0.04)} x="${x}" y="${y}" width="${SIZE}" height="${SIZE}" rx="3" fill="${P.levels[lv]}"/>`
        if (inStreak.has(d.date)) {
          // vòng viền sáng lên từng ngày của chuỗi dài nhất
          ring += `<rect${A.attr('pop', 2.0 + k * stepDay)} x="${x - 2}" y="${y - 2}" width="${SIZE + 4}" height="${SIZE + 4}" rx="4" fill="none" stroke="${P.text}" stroke-width="2"/>`
          k++
        }
      })
    })
    body += ring

    // Chú giải
    const ly = gy + 7 * PITCH + 34
    body += `<g${A.attr('fade', 0.6)}>${ctx.text(gx, ly + 11, 'Ít', { size: 13, fill: P.muted })}`
    for (let i = 0; i < 5; i++) body += ctx.sq(gx + 28 + i * 19, ly, 13, P.levels[i], { rx: 3, attrs: i === 0 ? ` stroke="${P.border}"` : '' })
    body += `${ctx.text(gx + 28 + 5 * 19 + 6, ly + 11, 'Nhiều', { size: 13, fill: P.muted })}`
    body += `<rect x="${gx + 230}" y="${ly - 2}" width="17" height="17" rx="4" fill="none" stroke="${P.text}" stroke-width="2"/>${ctx.text(gx + 256, ly + 11, 'Chuỗi dài nhất', { size: 13, fill: P.muted })}</g>`

    // Ba số liệu bên phải
    const sx = gx + gw + 48
    const range = (s) => (s.len > 0 ? `${fmtDate(s.start)} - ${fmtDate(s.end)}` : 'Chưa có chuỗi')
    const blocks = [
      ['Tổng đóng góp', fmtNum(total), `${fmtDate(days[0].date)} - ${fmtDate(days.at(-1).date)}`],
      ['Chuỗi hiện tại', `${current.len} ngày`, range(current)],
      ['Chuỗi dài nhất', `${longest.len} ngày`, range(longest)],
    ]
    blocks.forEach(([label, value, dates], i) => {
      const y = 92 + i * 84
      body +=
        `<g${A.attr('rise', 0.5 + i * 0.3)}>` +
        ctx.text(sx, y, label, { size: 14, fill: P.muted }) +
        ctx.text(sx, y + 36, value, { size: 34, weight: 700, fill: i === 0 ? P.text : ctx.accent }) +
        ctx.text(sx, y + 58, dates, { size: 12.5, fill: P.muted }) +
        `</g>`
    })

    return {
      w: W,
      h: H,
      css: A.css(),
      body,
      title: 'Chuỗi đóng góp',
      desc: `Đồ thị đóng góp 12 tháng gần nhất. Tổng ${total} đóng góp, chuỗi hiện tại ${current.len} ngày, chuỗi dài nhất ${longest.len} ngày.${data.sample ? ' Đây là dữ liệu mẫu.' : ''}`,
    }
  },
}
