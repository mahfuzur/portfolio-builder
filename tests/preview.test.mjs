// Tests of `npm run preview` and its server. They need a built gallery with Console in it:
//   ONLY=console,blackboard npm run build
//   node --test tests/preview.test.mjs
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createStaticServer } from '../scripts/lib/static-server.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const script = path.join(root, 'scripts', 'preview.mjs')
const built = (file) => fs.readFileSync(path.join(root, 'out', file), 'utf8')

const running = new Set()
after(() => running.forEach((child) => child.kill('SIGKILL')))

// starts the preview; `ended` gives its exit code and everything it printed
const run = (args = [], file = script) => {
  const child = spawn(process.execPath, [file, ...args], { cwd: root })
  running.add(child)
  const p = { child, out: '', err: '' }
  child.stdout.on('data', (d) => (p.out += d))
  child.stderr.on('data', (d) => (p.err += d))
  p.ended = new Promise((resolve) =>
    child.on('close', (code, signal) => {
      running.delete(child)
      resolve({ code, signal, out: p.out, err: p.err })
    }),
  )
  return p
}
const ready = async (p) => {
  for (let i = 0; i < 200; i++) {
    const m = p.out.match(/^preview: (http:\/\/127\.0\.0\.1:(\d+))\n/)
    if (m) return { url: m[1], port: Number(m[2]) }
    if (p.child.exitCode !== null) break
    await new Promise((r) => setTimeout(r, 50))
  }
  throw new Error(`no ready line. Printed: ${p.out}${p.err}`)
}
const connects = (host, port) =>
  new Promise((resolve) => {
    const s = net.connect({ host, port, timeout: 2000 })
    const done = (yes) => {
      s.destroy()
      resolve(yes)
    }
    s.once('connect', () => done(true))
    s.once('error', () => done(false))
    s.once('timeout', () => done(false))
  })
const listening = (server, ...where) => new Promise((r) => server.listen(...where, () => r(server.address().port)))
// asks for an address exactly as written; fetch would tidy it first
const raw = (port, address, method = 'GET') =>
  new Promise((resolve, reject) => {
    http
      .request({ host: '127.0.0.1', port, path: address, method, agent: false }, (res) => {
        let body = ''
        res.on('data', (d) => (body += d))
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }))
      })
      .on('error', reject)
      .end()
  })

test('serves the site and prints one line; SIGTERM and Ctrl+C stop it', { timeout: 60000 }, async () => {
  const first = run()
  const { url, port } = await ready(first)

  await test('a clean address, a folder and a slash at the end', async () => {
    for (const address of ['/demo/console', '/demo/console/', '/demo/console?x=1', '/demo/console.html']) {
      const res = await fetch(url + address)
      assert.equal(res.status, 200, address)
      assert.equal(res.headers.get('content-type'), 'text/html; charset=utf-8')
      assert.equal(res.headers.get('cache-control'), 'no-store')
      assert.equal(await res.text(), built('demo/console.html'))
    }
    assert.equal(await (await fetch(url)).text(), built('index.html'))
  })

  await test('every file of the build comes whole and with a known type', async () => {
    const files = fs.readdirSync(path.join(root, 'out'), { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
    for (const e of files) {
      const file = path.join(e.parentPath ?? e.path, e.name)
      const address = '/' + path.relative(path.join(root, 'out'), file).split(path.sep).map(encodeURIComponent).join('/')
      // the same address with [slug] left as it is, the way some browsers ask for it
      for (const a of new Set([address, decodeURIComponent(address)])) {
        const res = await raw(port, a)
        assert.equal(res.status, 200, a)
        assert.equal(Number(res.headers['content-length']), fs.statSync(file).size, a)
        // _headers is for the host and has no type of its own
        if (e.name !== '_headers') assert.notEqual(res.headers['content-type'], 'application/octet-stream', a)
      }
    }
  })

  await test('a missing path gets the 404 page with status 404', async () => {
    for (const address of ['/no/such/page', '/demo']) {
      const res = await fetch(url + address)
      assert.equal(res.status, 404, address)
      assert.equal(res.headers.get('cache-control'), 'no-store')
      assert.equal(await res.text(), built('404.html'))
    }
  })

  await test('only this computer can reach it', async (t) => {
    assert.equal(await connects('127.0.0.1', port), true)
    assert.equal(await connects('::1', port), false)
    const others = Object.values(os.networkInterfaces()).flat().filter((a) => a.family === 'IPv4' && !a.internal)
    if (!others.length) t.diagnostic('this computer has no network address to try')
    for (const { address } of others) assert.equal(await connects(address, port), false, address)
  })

  await test('a second preview moves to another port', async () => {
    const second = run()
    const other = await ready(second)
    assert.notEqual(other.port, port)
    assert.equal((await fetch(`${other.url}/demo/console`)).status, 200)
    second.child.kill('SIGINT')
    const end = await second.ended
    assert.deepEqual(end, { code: 0, signal: null, out: `preview: ${other.url}\n`, err: '' })
  })

  await test('--port refuses a port that is taken', async () => {
    const end = await run(['--port', String(port)]).ended
    assert.equal(end.code, 1)
    assert.equal(end.out, '')
    assert.match(end.err, /already in use/)
  })

  first.child.kill('SIGTERM')
  assert.deepEqual(await first.ended, { code: 0, signal: null, out: `preview: ${url}\n`, err: '' })
})

test('--port also sees a program that listens on every address', { timeout: 20000 }, async (t) => {
  const everywhere = net.createServer((s) => s.destroy())
  t.after(() => everywhere.close())
  const port = await listening(everywhere, 0)
  const end = await run(['--port', String(port)]).ended
  assert.equal(end.code, 1)
  assert.match(end.err, /already in use/)
})

test('--port uses the port, and --for 1 stops by itself with a connection open', { timeout: 20000 }, async () => {
  const spare = net.createServer()
  const port = await listening(spare, 0, '127.0.0.1')
  await new Promise((r) => spare.close(r))
  const p = run(['--port', String(port), '--for', '1'])
  assert.equal((await ready(p)).port, port)
  const open = net.connect({ host: '127.0.0.1', port })
  open.on('error', () => {})
  const end = await p.ended
  open.destroy()
  assert.equal(end.code, 0)
  assert.equal(end.err, '')
})

test('refuses options it cannot use', { timeout: 20000 }, async () => {
  for (const args of [['--port', 'abc'], ['--port', '70000'], ['--for', '0'], ['--for', 'soon'], ['--nope']]) {
    const end = await run(args).ended
    assert.equal(end.code, 1, args.join(' '))
    assert.equal(end.out, '')
    assert.match(end.err, /Usage: npm run preview/)
  }
})

test('refuses with a plain message when out/ is missing', { timeout: 20000 }, async (t) => {
  // the same two files in an empty project
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'preview-'))
  t.after(() => fs.rmSync(dir, { recursive: true }))
  fs.mkdirSync(path.join(dir, 'scripts/lib'), { recursive: true })
  for (const f of ['scripts/preview.mjs', 'scripts/lib/static-server.mjs']) fs.copyFileSync(path.join(root, f), path.join(dir, f))
  const end = await run([], path.join(dir, 'scripts/preview.mjs')).ended
  assert.equal(end.code, 1)
  assert.equal(end.out, '')
  assert.match(end.err, /no built site in out\/ yet\. Run `npm run build`/)
})

test('the server: file types, addresses outside the site, broken addresses, gzip', { timeout: 20000 }, async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'static-'))
  t.after(() => fs.rmSync(dir, { recursive: true }))
  const site = path.join(dir, 'site')
  fs.mkdirSync(path.join(site, 'both'), { recursive: true })
  fs.mkdirSync(path.join(dir, 'site-private'))
  fs.writeFileSync(path.join(dir, 'site-private/a.txt'), 'private')
  fs.writeFileSync(path.join(dir, 'site.html'), 'private')
  // a folder without an index.html beside a page of the same name
  fs.writeFileSync(path.join(site, 'both/a.txt'), 'x')
  fs.writeFileSync(path.join(site, 'both.html'), 'both')
  const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', woff2: 'font/woff2', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', ico: 'image/x-icon', txt: 'text/plain; charset=utf-8', xml: 'application/xml' }
  for (const ext of Object.keys(types)) fs.writeFileSync(path.join(site, `file.${ext}`), ext)
  const server = createStaticServer(site, { gzip: true })
  t.after(() => server.close())
  const port = await listening(server, 0, '127.0.0.1')

  for (const [ext, type] of Object.entries(types)) assert.equal((await raw(port, `/file.${ext}`)).headers['content-type'], type)
  assert.equal((await raw(port, '/both')).body, 'both')
  assert.equal((await raw(port, '/..%2Fsite-private%2Fa.txt')).status, 403)
  assert.deepEqual([(await raw(port, '/')).status, (await raw(port, '/')).body], [404, 'not found'])
  assert.equal((await raw(port, '/%E0%A4%A')).status, 400)
  assert.equal((await raw(port, '/bad%00name')).status, 404)
  const head = await raw(port, '/file.txt', 'HEAD')
  assert.deepEqual([head.status, head.headers['content-length'], head.body], [200, '3', ''])

  const squeezed = await fetch(`http://127.0.0.1:${port}/file.css`)
  assert.equal(squeezed.headers.get('content-encoding'), 'gzip')
  assert.equal(await squeezed.text(), 'css')
  assert.equal((await fetch(`http://127.0.0.1:${port}/file.png`)).headers.get('content-encoding'), null)
})
