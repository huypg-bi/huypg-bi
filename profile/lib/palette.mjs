// Bảng màu gốc (đỏ) cho light / dark. Màu accent được dựng lại bằng cách đổi hue, giữ nguyên độ bão hòa và độ sáng.
const BASE = {
  light: {
    card: '#FBF3EC',
    border: '#EAD3CC',
    text: '#1E0B0C',
    muted: '#7A5E5A',
    levels: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
  },
  dark: {
    card: '#140A0B',
    border: '#2E1A1C',
    text: '#FBF3EC',
    muted: '#A98F8B',
    levels: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
  },
}

function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16)
  const r = ((n >> 16) & 255) / 255
  const g = ((n >> 8) & 255) / 255
  const b = (n & 255) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1))
  return { s, l }
}

function hslToHex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase()
}

const recolor = (hex, hue) => {
  const { s, l } = hexToHsl(hex)
  return hslToHex(hue, s, l)
}

function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const ch = (shift) => Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t)
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('')}`.toUpperCase()
}

// 7 sắc độ từ nhạt đến đậm (cho ảnh chân dung) nội suy từ 4 mức có màu của thang gốc
function sevenShades(levels) {
  const stops = levels.slice(1)
  return Array.from({ length: 7 }, (_, i) => {
    const pos = (i / 6) * (stops.length - 1)
    const lo = Math.floor(pos)
    const hi = Math.min(lo + 1, stops.length - 1)
    return mix(stops[lo], stops[hi], pos - lo)
  })
}

export function buildPalette(hue) {
  const out = {}
  for (const mode of ['light', 'dark']) {
    const b = BASE[mode]
    const levels = b.levels.map((c) => recolor(c, hue))
    out[mode] = {
      mode,
      card: recolor(b.card, hue),
      border: recolor(b.border, hue),
      text: recolor(b.text, hue),
      muted: recolor(b.muted, hue),
      levels,
      // sắc độ dùng cho ảnh: light = sáng→tối theo độ tối của ảnh, dark = tối→sáng theo độ sáng của ảnh
      shades: sevenShades(levels),
    }
  }
  return out
}

export const MODES = ['light', 'dark']
