// Trang xem thử local: hiện README ở chế độ light và dark, đúng chiều rộng khung README của GitHub.
import http from 'node:http'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cardsDir = path.join(root, 'profile/cards')
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

function panel(manifest, mode) {
  const body = manifest.rows
    .map((row) =>
      row.cards
        .map((c) => {
          const img = `<img src="/cards/${c.id}-${mode}.svg" alt="${esc(c.alt)}" width="${row.width}%">`
          return c.href ? `<a href="${esc(c.href)}" target="_blank" rel="noreferrer">${img}</a>` : img
        })
        .join('\n'),
    )
    .join('\n\n')
  return `<section class="panel ${mode}"><h2>${mode === 'light' ? 'Light' : 'Dark'}</h2><div class="readme">${body}</div></section>`
}

async function page() {
  const manifest = JSON.parse(await fs.readFile(path.join(cardsDir, 'manifest.json'), 'utf8'))
  return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Xem thử profile README</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;padding:20px;font:14px/1.5 system-ui,sans-serif;background:#eef0f3;color:#1f2328}
  .bar{display:flex;flex-wrap:wrap;gap:12px 20px;align-items:center;margin-bottom:16px}
  .bar h1{font-size:18px;margin:0 8px 0 0}
  label{display:flex;gap:6px;align-items:center}
  select{font:inherit;padding:4px 8px}
  .wrap{display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start}
  .panel{border:1px solid #d0d7de;border-radius:8px;padding:16px;background:#fff}
  .panel.dark{background:#0d1117;border-color:#30363d;color:#e6edf3}
  .panel h2{font-size:12px;letter-spacing:.08em;text-transform:uppercase;margin:0 0 12px;opacity:.6}
  .readme{width:var(--w,830px);text-align:center;font-size:16px;line-height:1.5}
  .readme img{max-width:100%;height:auto}
  .readme a{text-decoration:none}
  body.only-light .panel.dark,body.only-dark .panel.light{display:none}
</style></head>
<body>
<div class="bar"><h1>Xem thử profile README</h1>
  <label>Chiều rộng khung README <select id="w"><option value="830">830px (trang repo)</option><option value="728">728px (trang profile)</option><option value="375">375px (điện thoại)</option></select></label>
  <label>Chế độ <select id="m"><option value="">Light và Dark</option><option value="only-light">Chỉ Light</option><option value="only-dark">Chỉ Dark</option></select></label>
</div>
<div class="wrap">${panel(manifest, 'light')}${panel(manifest, 'dark')}</div>
<script>
  const w=document.getElementById('w'),m=document.getElementById('m')
  w.onchange=()=>document.documentElement.style.setProperty('--w',w.value+'px')
  m.onchange=()=>{document.body.className=m.value}
  const q=new URLSearchParams(location.search)
  if(q.get('w')){w.value=q.get('w');w.onchange()}
  if(q.get('m')){m.value=q.get('m');m.onchange()}
</script>
</body></html>`
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      return res.end(await page())
    }
    if (url.pathname === '/favicon.ico') return res.writeHead(204).end()
    const m = url.pathname.match(/^\/cards\/([\w-]+\.svg)$/)
    if (m) {
      res.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' })
      return res.end(await fs.readFile(path.join(cardsDir, m[1])))
    }
    res.writeHead(404).end('Not found')
  } catch (e) {
    res.writeHead(500).end(String(e.message))
  }
})

const start = Number(process.env.PORT ?? 4173)
function listen(port) {
  server.once('error', (e) => (e.code === 'EADDRINUSE' && port < start + 20 ? listen(port + 1) : (console.error(e.message), process.exit(1))))
  server.listen(port, '127.0.0.1', () => console.log(`Xem thử tại http://localhost:${port}`))
}
listen(start)
