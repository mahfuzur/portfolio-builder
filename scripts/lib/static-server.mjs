// A small static server for a built site, with the clean addresses the free hosts use:
// /demo/console is demo/console.html, and a folder is its index.html.
//
//   createStaticServer(dir, { headers, notFound, gzip })     returns a node http server that is not listening yet
//     headers    sent with every answer, for example { 'cache-control': 'no-store' }
//     notFound   the page in dir to send, with status 404, for a missing path (without it: the words "not found")
//     gzip       send text files gzipped to a browser that accepts it, as a real host does
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import zlib from 'node:zlib'

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
}
// already compressed formats (fonts, pictures) are sent as they are
const SQUEEZE = /^(text\/|application\/(json|xml)|image\/svg)/

// the file's bytes, or null when it is not there (or a new build has just taken it away)
const read = (file) => {
  try {
    return fs.readFileSync(file)
  } catch {
    return null
  }
}

export function createStaticServer(dir, { headers = {}, notFound, gzip = false } = {}) {
  const root = path.resolve(dir)
  return http.createServer((req, res) => {
    const send = (status, type, body) => {
      const h = { ...headers, 'content-type': type }
      if (gzip && SQUEEZE.test(type)) {
        h.vary = 'Accept-Encoding'
        if (/\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
          h['content-encoding'] = 'gzip'
          body = zlib.gzipSync(body)
        }
      }
      res.writeHead(status, { ...h, 'content-length': Buffer.byteLength(body) }).end(body)
    }
    const plain = (status, words) => send(status, TYPES['.txt'], words)

    let asked
    try {
      // the address up to its query, without the slash some hosts add at the end
      asked = path.join(root, decodeURIComponent(req.url.split(/[?#]/)[0])).replace(/[\\/]+$/, '')
    } catch {
      return plain(400, 'bad address')
    }
    if (asked !== root && !asked.startsWith(root + path.sep)) return plain(403, 'forbidden')

    for (const file of [asked, path.join(asked, 'index.html'), asked + '.html']) {
      // root + '.html' is beside the site, not in it
      const body = file === root + '.html' ? null : read(file)
      if (body) return send(200, TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', body)
    }
    const page = notFound && read(path.join(root, notFound))
    return page ? send(404, TYPES['.html'], page) : plain(404, 'not found')
  })
}
