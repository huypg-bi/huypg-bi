import { r2, rng } from './svg.mjs'

// Lưới ô vuông trang trí kiểu contribution graph. Ô trống vẽ bằng pattern tĩnh, ô có màu nổi lên lần lượt.
export function decorGrid(ctx, A, { x, y, cols, rows, pitch, size, seed, delay = 0, spread = 1.4 }) {
  const { P } = ctx
  const rand = rng(seed)
  let squares = ''
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const v = rand()
      const lv = v < 0.45 ? 0 : v < 0.72 ? 1 : v < 0.9 ? 2 : v < 0.97 ? 3 : 4
      const jitter = rand() * 0.25
      if (lv === 0) continue
      const d = delay + (c / cols) * spread + jitter
      squares += `<rect${A.attr('pop', d)} x="${r2(x + c * pitch)}" y="${r2(y + r * pitch)}" width="${size}" height="${size}" rx="${r2(size * 0.22)}" fill="${P.levels[lv]}"/>`
    }
  }
  const w = cols * pitch - (pitch - size)
  const h = rows * pitch - (pitch - size)
  const id = `g${seed}`
  const pattern =
    `<pattern id="${id}" x="${x}" y="${y}" width="${pitch}" height="${pitch}" patternUnits="userSpaceOnUse">` +
    `<rect width="${size}" height="${size}" rx="${r2(size * 0.22)}" fill="${P.levels[0]}"/></pattern>` +
    `<rect x="${x}" y="${y}" width="${r2(w)}" height="${r2(h)}" fill="url(#${id})"/>`
  return pattern + squares
}
