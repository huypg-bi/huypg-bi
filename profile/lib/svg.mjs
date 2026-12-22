// Công cụ dùng chung cho các card: escape, số ngẫu nhiên có seed, animation loop, vẽ chữ.

export const CHAR_W = 0.6 // JetBrains Mono: mỗi ký tự rộng 0.6em
export const FONT_FAMILY = "JBM,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace"

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Làm tròn tọa độ để SVG gọn
export const r2 = (v) => Math.round(v * 100) / 100

export function seedOf(str) {
  let h = 2166136261
  for (const ch of String(str)) {
    h ^= ch.codePointAt(0)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const textWidth = (s, size) => [...s].length * CHAR_W * size

// Cắt chuỗi cho vừa chiều rộng, thêm dấu … nếu bị cắt
export function fit(s, size, maxW) {
  const max = Math.max(1, Math.floor(maxW / (CHAR_W * size)))
  const chars = [...s]
  return chars.length <= max ? s : chars.slice(0, max - 1).join('').trimEnd() + '…'
}

// Ngắt dòng theo số ký tự (font monospace nên đếm ký tự là đủ chính xác)
export function wrap(s, maxChars, maxLines) {
  const words = s.split(/\s+/).filter(Boolean)
  const lines = []
  let cur = ''
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w
    if ([...next].length <= maxChars) cur = next
    else {
      if (cur) lines.push(cur)
      cur = w
    }
  }
  if (cur) lines.push(cur)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    kept[maxLines - 1] = [...lines[maxLines - 1]].slice(0, maxChars - 1).join('').trimEnd() + '…'
    return kept
  }
  return lines
}

// Mỗi card chạy một vòng lặp dài D giây: dựng, giữ nguyên, xóa, dựng lại.
// Độ trễ riêng của từng phần tử (animation-delay dương) làm vòng dựng và vòng xóa đều lan thành gợn sóng.
// Trạng thái nghỉ (không animation) luôn là card hoàn chỉnh.
const KINDS = {
  pop: { from: 'opacity:0;transform:scale(.2)', over: 'opacity:1;transform:scale(1.16)', ease: 'cubic-bezier(.2,.8,.3,1)' },
  rise: { from: 'opacity:0;transform:translateY(12px)', ease: 'cubic-bezier(.2,.8,.3,1)' },
  slide: { from: 'opacity:0;transform:translateX(-18px)', ease: 'cubic-bezier(.2,.8,.3,1)' },
  drop: { from: 'opacity:0;transform:translateY(-90px)', out: 'opacity:0;transform:translateY(-20px)', ease: 'cubic-bezier(.3,1.35,.5,1)' },
  flip: { from: 'opacity:0;transform:scaleX(.05)', ease: 'cubic-bezier(.2,.9,.3,1.2)' },
  grow: { from: 'opacity:0;transform:scaleY(.05)', origin: '50% 0', ease: 'ease-out' },
  fade: { from: 'opacity:0', ease: 'ease-out' },
}

export function createAnim(D, { tail = 1.7, inT = 0.5, outT = 0.5 } = {}) {
  const used = new Set()
  const customs = []
  const holdEnd = D - tail
  const p = (t) => `${r2((t / D) * 100)}%`

  const kf = (name, k) => {
    const out = k.out ?? k.from
    const over = k.over ? `${p(inT * 0.7)}{${k.over}}` : ''
    return (
      `@keyframes ${name}{0%{${k.from};animation-timing-function:${k.ease}}${over}` +
      `${p(inT)}{opacity:1;transform:none}${p(holdEnd)}{opacity:1;transform:none;animation-timing-function:ease-in}` +
      `${p(holdEnd + outT)}{${out}}100%{${out}}}`
    )
  }

  return {
    D,
    holdEnd,
    outT,
    p,
    // thuộc tính class + độ trễ cho một phần tử
    attr(kind, delay = 0, extra = '') {
      used.add(kind)
      return ` class="a ${kind}${extra ? ` ${extra}` : ''}" style="animation-delay:${r2(delay)}s"`
    },
    // keyframes riêng của card; rule là phần CSS đi kèm trong media query
    custom(css, rule = '') {
      customs.push({ css, rule })
    },
    css() {
      let out = '.a{transform-box:fill-box;transform-origin:center}'
      let rules = ''
      for (const kind of used) {
        const k = KINDS[kind]
        out += kf(kind, k)
        rules += `.${kind}{animation:${kind} ${D}s infinite both}`
        if (k.origin) out += `.${kind}{transform-origin:${k.origin}}`
      }
      for (const c of customs) {
        out += c.css
        rules += c.rule
      }
      return `${out}@media (prefers-reduced-motion:no-preference){${rules}}`
    },
  }
}

// Bối cảnh vẽ cho một card ở một chế độ màu
export function createCtx({ P, mode, cfg, data, prep }) {
  const chars = { 400: new Set(), 700: new Set() }

  const ctx = {
    P,
    mode,
    cfg,
    data,
    prep,
    chars,
    // màu nhấn dùng cho chữ và icon: đủ tương phản với nền của từng chế độ
    accent: mode === 'light' ? P.levels[3] : P.levels[4],
    text(x, y, s, { size = 16, weight = 400, fill = P.text, anchor = 'start', attrs = '' } = {}) {
      const str = String(s).normalize('NFC')
      for (const ch of str) chars[weight].add(ch)
      const a = anchor === 'start' ? '' : ` text-anchor="${anchor}"`
      return `<text x="${r2(x)}" y="${r2(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}"${a}${attrs}>${esc(str)}</text>`
    },
    sq(x, y, s, fill, { rx = 0, attrs = '' } = {}) {
      return `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(s)}" height="${r2(s)}"${rx ? ` rx="${rx}"` : ''} fill="${fill}"${attrs}/>`
    },
    // Tiêu đề nhỏ của card: ba ô vuông tăng dần + nhãn
    heading(A, label, x = 36, y = 46) {
      const P2 = P.levels
      const bars = [1, 2, 3]
        .map((lv, i) => ctx.sq(x + i * 11, y - 11, 8, P2[lv], { rx: 2 }))
        .join('')
      return (
        `<g${A.attr('fade', 0.1)}>${bars}${ctx.text(x + 40, y, label, { size: 16, weight: 700, fill: P.muted })}</g>`
      )
    },
    sampleBadge(A, x, y) {
      const s = 'Sample data'
      const w = textWidth(s, 12) + 22
      return (
        `<g${A.attr('fade', 0.2)}><rect x="${r2(x - w)}" y="${y - 15}" width="${r2(w)}" height="22" rx="4" fill="${P.levels[0]}" stroke="${P.border}"/>` +
        ctx.text(x - w / 2, y, s, { size: 12, fill: P.muted, anchor: 'middle' }) +
        `</g>`
      )
    },
  }
  return ctx
}

// Ghép SVG hoàn chỉnh từ phần thân, CSS và font
export function shell({ w, h, title, desc, css, fontCss, body, P }) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t d">` +
    `<title id="t">${esc(title)}</title><desc id="d">${esc(desc)}</desc>` +
    `<style>${fontCss}text{font-family:${FONT_FAMILY}}${css}</style>` +
    `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="10" fill="${P.card}" stroke="${P.border}"/>` +
    body +
    `</svg>\n`
  )
}
