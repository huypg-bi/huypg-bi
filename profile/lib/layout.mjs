import header from './cards/header.mjs'
import about from './cards/about.mjs'
import stack from './cards/stack.mjs'
import stats from './cards/stats.mjs'
import languages from './cards/languages.mjs'
import streak from './cards/streak.mjs'
import projectsHeading from './cards/projects-heading.mjs'
import { projectCard } from './cards/project.mjs'
import { linkCard } from './cards/link.mjs'
import footer from './cards/footer.mjs'

const chunk = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n))

// Bố cục README: mỗi hàng là một nhóm card cùng chiều rộng (% của khung README)
export function buildLayout(cfg) {
  const projects = cfg.projects.map((_, i) => projectCard(i))
  const links = cfg.links.map((_, i) => linkCard(i))
  const linkWidth = links.length === 4 ? 23 : Math.floor(92 / links.length)
  return [
    { width: 100, cards: [header] },
    { width: 100, cards: [about] },
    { width: 100, cards: [stack] },
    { width: 49, cards: [stats, languages] },
    { width: 100, cards: [streak] },
    { width: 100, cards: [projectsHeading] },
    ...chunk(projects, 2).map((cards) => ({ width: 49, cards })),
    { width: linkWidth, cards: links },
    { width: 100, cards: [footer] },
  ]
}
