#!/usr/bin/env node
// Serves the built site in out/ for the browser tests, with clean addresses: /demo/console -> /demo/console.html
//   node tests/server.mjs [port]      default port 4810
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'out')
const port = Number(process.argv[2]) || 4810
if (!fs.existsSync(path.join(out, 'index.html'))) {
  console.error('out/ is missing. Run `npm run build` first.')
  process.exit(1)
}
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain; charset=utf-8' }
http
  .createServer((req, res) => {
    let f = path.join(out, decodeURIComponent(new URL(req.url, 'http://x').pathname))
    if (!f.startsWith(out)) return res.writeHead(403).end()
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html')
    if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html'
    if (!fs.existsSync(f)) return res.writeHead(404).end('not found')
    res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' })
    fs.createReadStream(f).pipe(res)
  })
  .listen(port, '127.0.0.1', () => console.log(`out/ is served at http://127.0.0.1:${port}`))
