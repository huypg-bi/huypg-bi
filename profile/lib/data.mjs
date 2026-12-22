import fs from 'node:fs'
import path from 'node:path'
import { rng } from './svg.mjs'

const DAY = 86400000
const iso = (d) => d.toISOString().slice(0, 10)

// Chuỗi ngày liên tiếp có đóng góp. days đã sắp xếp theo ngày, mỗi ngày { date, count }.
export function computeStreaks(days) {
  const total = days.reduce((s, d) => s + d.count, 0)
  let longest = { len: 0, start: null, end: null }
  let run = null
  for (const d of days) {
    if (d.count > 0) {
      run = run ? { ...run, len: run.len + 1, end: d.date } : { len: 1, start: d.date, end: d.date }
      if (run.len > longest.len) longest = run
    } else run = null
  }
  // Streak hiện tại: hôm nay chưa có đóng góp thì tính tới hôm qua
  let i = days.length - 1
  if (i >= 0 && days[i].count === 0) i--
  let current = { len: 0, start: null, end: null }
  while (i >= 0 && days[i].count > 0) {
    current = { len: current.len + 1, start: days[i].date, end: current.end ?? days[i].date }
    i--
  }
  return { total, current, longest }
}

// Dữ liệu mẫu cố định (seed) để xem thử khi chưa có dữ liệu thật. Luôn được gắn nhãn "Sample data" trên card.
function sampleData() {
  const rand = rng(20240101)
  const today = new Date(`${iso(new Date())}T00:00:00Z`)
  const days = []
  let burst = 0
  for (let k = 364; k >= 0; k--) {
    const d = new Date(today.getTime() - k * DAY)
    const wd = d.getUTCDay()
    if (burst === 0 && rand() < 0.035) burst = 6 + Math.floor(rand() * 18)
    let count = 0
    if (burst > 0) {
      count = 1 + Math.floor(rand() * 9)
      burst--
    } else if (wd !== 0 && wd !== 6 && rand() < 0.38) count = 1 + Math.floor(rand() * 5)
    else if (rand() < 0.1) count = 1 + Math.floor(rand() * 3)
    days.push({ date: iso(d), count })
  }
  const total = days.reduce((s, d) => s + d.count, 0)
  return {
    login: 'sample',
    followers: 12,
    repos: 14,
    stars: 27,
    totals: { commits: Math.round(total * 0.82), pullRequests: 31, issues: 9, reviews: 6 },
    languages: [
      { name: 'TypeScript', size: 420000 },
      { name: 'JavaScript', size: 310000 },
      { name: 'Go', size: 150000 },
      { name: 'Python', size: 90000 },
      { name: 'CSS', size: 60000 },
      { name: 'HTML', size: 30000 },
    ],
    calendar: { from: days[0].date, to: days.at(-1).date, days },
  }
}

export function loadData(root) {
  const file = path.join(root, 'profile/data/github.json')
  if (fs.existsSync(file)) return { ...JSON.parse(fs.readFileSync(file, 'utf8')), sample: false }
  return { ...sampleData(), sample: true }
}

// Xếp ngày vào lưới tuần (cột) x thứ (hàng), tuần bắt đầu từ Chủ nhật như GitHub
export function toWeeks(days) {
  const first = new Date(`${days[0].date}T00:00:00Z`)
  const pad = first.getUTCDay()
  const weeks = []
  days.forEach((d, i) => {
    const slot = i + pad
    const w = Math.floor(slot / 7)
    ;(weeks[w] ??= new Array(7).fill(null))[slot % 7] = d
  })
  return weeks
}

export const fmtDate = (s) => {
  const [y, m, d] = s.split('-')
  return `${d}/${m}/${y}`
}

export const fmtNum = (n) => (n >= 10000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : n.toLocaleString('en-US'))
