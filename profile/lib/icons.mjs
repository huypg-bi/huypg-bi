import * as simple from 'simple-icons'

// Gom icon của simple-icons theo slug
const bySlug = new Map(
  Object.values(simple)
    .filter((i) => i && typeof i === 'object' && i.slug && i.path)
    .map((i) => [i.slug, i]),
)

// Icon vẽ tay (nét đường, lưới 24x24) cho logo simple-icons không có
const LINE = {
  'react-native':
    '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><ellipse cx="12" cy="12" rx="4.2" ry="1.7"/><ellipse cx="12" cy="12" rx="4.2" ry="1.7" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="4.2" ry="1.7" transform="rotate(120 12 12)"/>',
  java: '<path d="M4 10h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3.5c-1 1.4 1 2.2 0 3.5M12 3.5c-1 1.4 1 2.2 0 3.5"/>',
  linkedin:
    '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10.5V16M8 7.8v.1M12 16v-5.5M12 13c0-1.7 1-2.5 2.3-2.5S16.5 11.3 16.5 13V16"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.8 7 8.2 6.2L20.2 7"/>',
}

// Trả về markup đặt tại (x, y) với kích thước size. Ưu tiên logo simple-icons, thiếu thì dùng icon nét vẽ tay.
export function iconMarkup(slug, x, y, size, color) {
  const s = size / 24
  const icon = bySlug.get(slug)
  if (icon) return `<path transform="translate(${x} ${y}) scale(${s})" d="${icon.path}" fill="${color}"/>`
  const line = LINE[slug]
  if (line) {
    return `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${line}</g>`
  }
  throw new Error(`Không có icon cho "${slug}" (simple-icons và icon vẽ tay đều thiếu)`)
}
