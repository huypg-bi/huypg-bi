import { esc } from './svg.mjs'

// Một card: <picture> đổi light/dark theo prefers-color-scheme, bọc <a> nếu card là liên kết
function cardHtml(card, width) {
  const base = `profile/cards/${card.id}`
  const img =
    `<picture>` +
    `<source media="(prefers-color-scheme: dark)" srcset="${base}-dark.svg">` +
    `<img src="${base}-light.svg" alt="${esc(card.alt)}" width="${width}%">` +
    `</picture>`
  return card.href ? `<a href="${esc(card.href)}">${img}</a>` : img
}

export function buildReadme(rows, results) {
  const body = rows
    .map((row) => row.cards.map((c) => cardHtml(results.get(c.id), row.width)).join('\n'))
    .join('\n\n')
  return `<!-- File này do profile/render.mjs tạo ra. Muốn sửa nội dung, hãy sửa profile/config.json. -->\n<div align="center">\n\n${body}\n\n</div>\n`
}
