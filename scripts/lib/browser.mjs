// What the picture tools share (scripts/shot.mjs and scripts/fit.mjs): finding the Chrome already on this
// computer, serving built files to it, and opening a page at one size while noting what goes wrong on it.
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import puppeteer from 'puppeteer-core'

// Set CHROME to the browser's path if it is not in one of the usual places. Returns undefined when there is none.
export const findChrome = () => [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find((p) => p && fs.existsSync(p))

// the flags let Chrome draw 3D in software on a computer without a usable graphics chip
export const launch = (chrome) => puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' }

// A tiny static server for one folder, with clean addresses: /demo/console -> /demo/console.html
// It answers this computer only, on any free port. Returns { base, close }.
export async function serve(folder) {
  const server = http.createServer((req, res) => {
    let f = path.join(folder, decodeURIComponent(new URL(req.url, 'http://x').pathname))
    if (!f.startsWith(folder)) return res.writeHead(403).end()
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html')
    if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html'
    if (!fs.existsSync(f)) return res.writeHead(404).end('not found')
    res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' })
    fs.createReadStream(f).pipe(res)
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() }
}

// Opens an address in a new tab, lets its opening settle for `wait` milliseconds, and adds what it saw go wrong
// to `problems`: page errors, console errors, sideways scrolling. A page that does not finish loading throws,
// unless `keepGoing` is set: that is then one more problem, and the tab is returned as far as it got.
export async function openPage(browser, address, { w, h, touch, density }, { wait, reduced = false, keepGoing = false, problems }) {
  const p = await browser.newPage()
  p.on('pageerror', (e) => problems.push(`page error: ${e.message}`))
  p.on('console', (m) => m.type() === 'error' && problems.push(`console error: ${m.text()}`))
  if (reduced) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await p.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: density })
  try {
    await p.goto(address, { waitUntil: 'networkidle0', timeout: 60000 })
  } catch (e) {
    if (!keepGoing) throw e
    problems.push(`the page did not finish loading: ${e.message}`)
  }
  await new Promise((r) => setTimeout(r, wait))
  const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  if (over > 1) problems.push(`${w}px wide: the page scrolls sideways by ${over}px`)
  return p
}
