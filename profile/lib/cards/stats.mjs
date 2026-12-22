import { createAnim, r2 } from '../svg.mjs'
import { fmtNum } from '../data.mjs'

const W = 630
const H = 400
const D = 11
const MAX_BLOCKS = 10
const BLOCK_H = 18
const BLOCK_GAP = 4
const TOWER_W = 70
const GAP = 54
const BASE = 336

// Thang log để số nhỏ vẫn có vài khối; mốc tối thiểu 100 để hồ sơ mới không bị tháp đầy
export function blocksFor(v, ref) {
  if (v <= 0) return 0
  return Math.max(1, Math.ceil((MAX_BLOCKS * Math.log10(1 + v)) / Math.log10(1 + ref)))
}

export default {
  id: 'stats',
  build(ctx) {
    const { P, data } = ctx
    const A = createAnim(D)
    const stats = [
      ['commits', data.totals.commits],
      ['PRs', data.totals.pullRequests],
      ['issues', data.totals.issues],
      ['stars', data.stars],
      ['repos', data.repos],
    ]
    const ref = Math.max(100, ...stats.map((s) => s[1]))
    let body = ctx.heading(A, 'Số liệu')
    if (data.sample) body += ctx.sampleBadge(A, W - 32, 46)

    stats.forEach(([label, value], i) => {
      const x = 32 + i * (TOWER_W + GAP)
      const n = blocksFor(value, ref)
      for (let j = 0; j < n; j++) {
        const lv = n === 1 ? 4 : 1 + Math.round((3 * j) / (n - 1))
        const y = BASE - (j + 1) * BLOCK_H - j * BLOCK_GAP
        body += `<rect${A.attr('drop', 0.3 + i * 0.28 + j * 0.07)} x="${x}" y="${y}" width="${TOWER_W}" height="${BLOCK_H}" rx="4" fill="${P.levels[lv]}"/>`
      }
      const top = BASE - n * BLOCK_H - Math.max(0, n - 1) * BLOCK_GAP
      body += `<g${A.attr('rise', 0.3 + i * 0.28 + n * 0.07 + 0.25)}>${ctx.text(x + TOWER_W / 2, top - 14, fmtNum(value), { size: 22, weight: 700, anchor: 'middle' })}</g>`
      body += `<g${A.attr('fade', 0.4 + i * 0.28)}>${ctx.text(x + TOWER_W / 2, BASE + 32, label, { size: 15, fill: P.muted, anchor: 'middle' })}</g>`
    })
    body += `<rect x="32" y="${BASE + 4}" width="${W - 64}" height="2" fill="${P.border}"/>`

    return {
      w: W,
      h: H,
      css: A.css(),
      body,
      title: 'Số liệu GitHub',
      desc: `${stats.map(([l, v]) => `${v} ${l}`).join(', ')}.${data.sample ? ' Đây là dữ liệu mẫu.' : ''}`,
    }
  },
}
