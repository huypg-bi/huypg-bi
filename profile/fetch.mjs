// Lấy dữ liệu công khai từ GitHub GraphQL API và lưu vào profile/data/github.json.
// Không có GITHUB_TOKEN thì chỉ in thông báo rồi thoát bình thường (render sẽ dùng dữ liệu mẫu).
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const token = process.env.GITHUB_TOKEN

if (!token) {
  console.log('Không có GITHUB_TOKEN nên bỏ qua bước lấy dữ liệu. Card sẽ dùng dữ liệu mẫu có nhãn "Sample data".')
  process.exit(0)
}

const cfg = JSON.parse(await fs.readFile(path.join(root, 'profile/config.json'), 'utf8'))
const login = cfg.username

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
    body: JSON.stringify({ query, variables }),
  })
  if (!res.ok) throw new Error(`GitHub API trả về ${res.status} ${res.statusText}`)
  const json = await res.json()
  if (json.errors?.length) throw new Error(`GraphQL lỗi: ${json.errors.map((e) => e.message).join('; ')}`)
  return json.data
}

const DAY = 86400000
const iso = (d) => d.toISOString().slice(0, 10)

// 1. Thông tin chung
const { user } = await gql(
  `query($login:String!){ user(login:$login){ createdAt followers{ totalCount } repositories(ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC){ totalCount } } }`,
  { login },
)
if (!user) throw new Error(`Không tìm thấy user "${login}"`)

// 2. Tổng commit, PR, issue của mọi năm (API chỉ cho tối đa 1 năm mỗi lần hỏi)
const totals = { commits: 0, pullRequests: 0, issues: 0, reviews: 0 }
const now = new Date()
const created = new Date(user.createdAt)
for (let year = created.getUTCFullYear(); year <= now.getUTCFullYear(); year++) {
  const from = new Date(Math.max(Date.UTC(year, 0, 1), created.getTime()))
  const to = new Date(Math.min(Date.UTC(year, 11, 31, 23, 59, 59), now.getTime()))
  const d = await gql(
    `query($login:String!,$from:DateTime!,$to:DateTime!){ user(login:$login){ contributionsCollection(from:$from,to:$to){ totalCommitContributions totalPullRequestContributions totalIssueContributions totalPullRequestReviewContributions } } }`,
    { login, from: from.toISOString(), to: to.toISOString() },
  )
  const c = d.user.contributionsCollection
  totals.commits += c.totalCommitContributions
  totals.pullRequests += c.totalPullRequestContributions
  totals.issues += c.totalIssueContributions
  totals.reviews += c.totalPullRequestReviewContributions
}

// 3. Đồ thị đóng góp 12 tháng gần nhất
const cal = await gql(
  `query($login:String!,$from:DateTime!,$to:DateTime!){ user(login:$login){ contributionsCollection(from:$from,to:$to){ contributionCalendar{ weeks{ contributionDays{ date contributionCount } } } } } }`,
  { login, from: new Date(now.getTime() - 364 * DAY).toISOString(), to: now.toISOString() },
)
const days = cal.user.contributionsCollection.contributionCalendar.weeks
  .flatMap((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount })))
  .sort((a, b) => a.date.localeCompare(b.date))

// 4. Repo: sao và dung lượng từng ngôn ngữ (chỉ repo công khai, không phải fork)
let stars = 0
const langs = new Map()
let after = null
do {
  const d = await gql(
    `query($login:String!,$after:String){ user(login:$login){ repositories(first:100, after:$after, ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC){ pageInfo{ hasNextPage endCursor } nodes{ stargazerCount languages(first:10, orderBy:{field:SIZE, direction:DESC}){ edges{ size node{ name } } } } } } }`,
    { login, after },
  )
  const page = d.user.repositories
  for (const repo of page.nodes) {
    stars += repo.stargazerCount
    for (const e of repo.languages.edges) langs.set(e.node.name, (langs.get(e.node.name) ?? 0) + e.size)
  }
  after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null
} while (after)

const data = {
  login,
  fetchedAt: iso(now),
  followers: user.followers.totalCount,
  repos: user.repositories.totalCount,
  stars,
  totals,
  languages: [...langs].map(([name, size]) => ({ name, size })).sort((a, b) => b.size - a.size),
  calendar: { from: days[0].date, to: days.at(-1).date, days },
}

await fs.mkdir(path.join(root, 'profile/data'), { recursive: true })
await fs.writeFile(path.join(root, 'profile/data/github.json'), JSON.stringify(data, null, 2) + '\n')
console.log(`Đã lưu profile/data/github.json: ${data.repos} repo, ${stars} sao, ${totals.commits} commit, ${days.length} ngày đóng góp.`)
