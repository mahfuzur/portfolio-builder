// EXPERIMENT (needs the owner): not part of the product yet
// What the two experiment scripts share: a small server on this computer only, and the browser they drive.
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, firefox, webkit } from '@playwright/test'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' }

// Serves a folder at a free port with clean addresses. `extra` maps an address to a file outside the folder.
// Every address asked for is kept in `asked`, and those that were not there in `missing`.
export async function serve(dir, extra = {}) {
  const asked = []
  const missing = []
  const server = http.createServer((req, res) => {
    asked.push(`${req.method} ${req.url}`)
    const at = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    let f = extra[at] || path.join(dir, at)
    if (!extra[at] && !path.resolve(f).startsWith(path.resolve(dir))) return res.writeHead(403).end()
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html')
    if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html'
    if (!fs.existsSync(f)) {
      missing.push(at)
      return res.writeHead(404).end('not found')
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' })
    fs.createReadStream(f).pipe(res)
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  return { url: `http://127.0.0.1:${server.address().port}`, asked, missing, close: () => (server.closeAllConnections(), server.close()) }
}

// Chrome from this computer, as scripts/shot.mjs uses it; or Playwright's own Safari engine or Firefox
export function launch(name = 'chrome') {
  if (name === 'webkit') return webkit.launch()
  if (name === 'firefox') return firefox.launch()
  if (name !== 'chrome') throw new Error(`--browser is chrome, webkit or firefox, not "${name}"`)
  const executablePath = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find((p) => p && fs.existsSync(p))
  if (!executablePath) throw new Error('Chrome was not found. Set CHROME to its path.')
  return chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
}

// --name value pairs, and --name alone as true
export function options(args) {
  const out = {}
  for (let i = 0; i < args.length; i++) {
    if (!args[i].startsWith('--')) throw new Error(`"${args[i]}" was not expected`)
    out[args[i].slice(2)] = args[i + 1] === undefined || args[i + 1].startsWith('--') ? true : args[++i]
  }
  return out
}
