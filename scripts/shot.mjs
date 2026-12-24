#!/usr/bin/env node
// Takes pictures of a built design with the Chrome already on this computer.
//
//   npm run build                          first: the pictures are taken from out/
//   node scripts/shot.mjs <slug>           writes into designs/<slug>/: preview.webp (desktop, 1280x960),
//                                          tablet.webp (820x1180) and phone.webp (390x844)
//   node scripts/shot.mjs <slug> --look    writes look-*.png into designs/<slug>/.look/ instead (not committed):
//                                          the top of the page and four steps down it, at desktop, tablet and phone width
//   options: --wait 3000   milliseconds to let the opening settle (default 3000)
//            --path /demo/<slug>   another page of the built site
//            --reduced     ask for reduced motion
// Set CHROME to the browser's path if it is not in the usual place.
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const slug = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--wait' && args[args.indexOf(a) - 1] !== '--path')
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d)
if (!slug) {
  console.error('Usage: node scripts/shot.mjs <slug> [--look] [--wait ms] [--path /demo/<slug>] [--reduced]')
  process.exit(1)
}
const wait = Number(opt('--wait', 3000))
const page = opt('--path', `/demo/${slug}`)
const look = args.includes('--look')
const out = path.join(root, 'out')
if (!fs.existsSync(path.join(out, 'index.html'))) {
  console.error('out/ is missing. Run `npm run build` first.')
  process.exit(1)
}

const CHROME = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find((p) => p && fs.existsSync(p))
if (!CHROME) {
  console.error('Chrome was not found. Set CHROME to its path.')
  process.exit(1)
}

// a tiny static server with clean addresses: /demo/console -> /demo/console.html
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' }
const server = http.createServer((req, res) => {
  let f = path.join(out, decodeURIComponent(new URL(req.url, 'http://x').pathname))
  if (!f.startsWith(out)) return res.writeHead(403).end()
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html')
  if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html'
  if (!fs.existsSync(f)) return res.writeHead(404).end('not found')
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' })
  fs.createReadStream(f).pipe(res)
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const base = `http://127.0.0.1:${server.address().port}`

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const problems = []
// the three widths every design must work at
const SIZES = {
  desktop: { w: 1280, h: 960, touch: false, density: 1, file: 'preview.webp', quality: 82 },
  tablet: { w: 820, h: 1180, touch: true, density: 1, file: 'tablet.webp', quality: 80 },
  phone: { w: 390, h: 844, touch: true, density: 2, file: 'phone.webp', quality: 80 },
}
const open = async ({ w, h, touch, density }) => {
  const p = await browser.newPage()
  p.on('pageerror', (e) => problems.push(`page error: ${e.message}`))
  p.on('console', (m) => m.type() === 'error' && problems.push(`console error: ${m.text()}`))
  if (args.includes('--reduced')) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: density })
  await p.goto(base + page, { waitUntil: 'networkidle0', timeout: 60000 })
  await new Promise((r) => setTimeout(r, wait))
  const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  if (over > 1) problems.push(`${w}px wide: the page scrolls sideways by ${over}px`)
  return p
}

const dir = path.join(root, 'designs', slug)
if (look) {
  const to = path.join(dir, '.look')
  fs.mkdirSync(to, { recursive: true })
  for (const [name, size] of Object.entries(SIZES)) {
    const h = name === 'desktop' ? 800 : size.h
    const p = await open({ ...size, h })
    const total = await p.evaluate(() => document.documentElement.scrollHeight)
    for (let i = 0; i < 5; i++) {
      const y = Math.round(((total - h) * i) / 4)
      if (i && total <= h) break
      await p.evaluate((y) => window.scrollTo(0, y), y)
      await new Promise((r) => setTimeout(r, 900))
      await p.screenshot({ path: path.join(to, `look-${name}-${i}.png`) })
    }
    await p.close()
  }
  console.log(`looked: ${to}`)
} else {
  for (const size of Object.values(SIZES)) {
    const p = await open(size)
    await p.screenshot({ path: path.join(dir, size.file), type: 'webp', quality: size.quality })
    await p.close()
  }
  console.log(`wrote designs/${slug}/preview.webp, tablet.webp and phone.webp`)
}
await browser.close()
server.close()
if (problems.length) {
  console.log('Problems seen while the page was open:\n  - ' + [...new Set(problems)].join('\n  - '))
  process.exitCode = 2
}
