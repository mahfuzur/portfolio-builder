#!/usr/bin/env node
// Measures how hard each design works a visitor's browser, and sets it beside the "device load" its brief claims
// (light, medium or heavy). Each demo is opened in Chrome, left to settle, and then watched while nobody touches it.
//
//   npm run build                       first: the pages are read from out/
//   npm run cost                        every demo, at desktop size
//   npm run cost -- console proof       only these demos
//   options: --size phone     phone (390x844) or tablet (820x1180) instead of desktop (1280x960)
//            --again          measure a page again even when its result is already saved
//            --watch 4        seconds each page is watched (default 4), after 3 seconds to settle
//
// Writes profile/browser-cost.md (the tables) and one small file per page in profile/browser-cost/, as it goes.
// profile/ is not in git. One page is measured at a time. Run it alone: other heavy work spoils the numbers.
// The report says what drew 3D in this Chrome: the computer's graphics chip, or software.
// Uses the Chrome already on this computer; set CHROME to its path if it is not in the usual place.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'
import { loadCards } from '../lib/briefs.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d)
const SIZES = { phone: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, tablet: { width: 820, height: 1180, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }, desktop: { width: 1280, height: 960, deviceScaleFactor: 1 } }
const size = opt('--size', 'desktop')
const watch = Number(opt('--watch', 4))
const again = args.includes('--again')
const named = args.filter((a, i) => !a.startsWith('--') && !['--size', '--watch'].includes(args[i - 1]))
const port = Number(process.env.PORT) || 4811
const SETTLE = 3000
if (!SIZES[size] || !(watch > 0)) {
  console.error('Usage: node scripts/browser-cost.mjs [slug ...] [--size phone|tablet|desktop] [--watch seconds] [--again]')
  process.exit(1)
}
if (!fs.existsSync(path.join(root, 'out/index.html'))) {
  console.error('out/ is missing. Run `npm run build` first.')
  process.exit(1)
}
const CHROME = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find((p) => p && fs.existsSync(p))
if (!CHROME) {
  console.error('Chrome was not found. Set CHROME to its path.')
  process.exit(1)
}

const cards = Object.fromEntries(loadCards().map((c) => [c.slug, c]))
const all = fs.readdirSync(path.join(root, 'designs'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()
const unknown = named.filter((s) => !all.includes(s))
if (unknown.length) {
  console.error(`No such design: ${unknown.join(', ')}`)
  process.exit(1)
}
const slugs = named.length ? named : all
const dir = path.join(root, 'profile/browser-cost')
fs.mkdirSync(dir, { recursive: true })
const fileOf = (slug) => path.join(dir, `${slug}.${size}.json`)

const server = spawn(process.execPath, [path.join(root, 'tests/server.mjs'), String(port)], { stdio: 'ignore' })
let browser = null
const launch = async () => (browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }))
const shut = async () => {
  await browser?.close().catch(() => {})
  browser = null
}
process.on('SIGINT', async () => {
  await shut()
  server.kill()
  process.exit(130)
})
await new Promise((r) => setTimeout(r, 700))

// what draws 3D in this Chrome: the computer's graphics chip, or software (SwiftShader)
async function drawnBy() {
  if (!browser) await launch()
  const page = await browser.newPage()
  try {
    return await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl')
      const info = gl && gl.getExtension('WEBGL_debug_renderer_info')
      return !gl ? 'nothing: WebGL is not available' : info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'not reported'
    })
  } catch {
    return 'not reported'
  } finally {
    await page.close().catch(() => {})
  }
}
const gl = await drawnBy()

// seconds of processor time Chrome's graphics process has used so far
async function drawing() {
  try {
    const cdp = await browser.target().createCDPSession()
    const { processInfo } = await cdp.send('SystemInfo.getProcessInfo')
    await cdp.detach()
    return processInfo.filter((p) => p.type === 'GPU').reduce((n, p) => n + p.cpuTime, 0)
  } catch {
    return null
  }
}

async function measure(slug) {
  if (!browser) await launch()
  const page = await browser.newPage()
  try {
    await page.setViewport(SIZES[size])
    // what the page downloads, by kind, as sent over the wire
    const cdp = await page.createCDPSession()
    await cdp.send('Network.enable')
    const kind = new Map()
    const bytes = {}
    cdp.on('Network.requestWillBeSent', (e) => kind.set(e.requestId, e.type || 'Other'))
    cdp.on('Network.loadingFinished', (e) => {
      const k = kind.get(e.requestId) || 'Other'
      bytes[k] = (bytes[k] || 0) + e.encodedDataLength
    })
    const began = Date.now()
    await page.goto(`http://127.0.0.1:${port}/demo/${slug}`, { waitUntil: 'networkidle0', timeout: 60000 })
    const load = Date.now() - began
    await new Promise((r) => setTimeout(r, SETTLE))
    // while it is watched: long tasks, and how many frames the page manages to draw
    await page.evaluate(() => {
      const w = (window.__watch = { long: 0, longMs: 0, frames: 0, on: true })
      try {
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            w.long++
            w.longMs += e.duration
          }
        }).observe({ entryTypes: ['longtask'] })
      } catch {}
      const tick = () => {
        if (!w.on) return
        w.frames++
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    const a = await page.metrics()
    const drawA = await drawing()
    const t = Date.now()
    await new Promise((r) => setTimeout(r, watch * 1000))
    const b = await page.metrics()
    const drawB = await drawing()
    const secs = (Date.now() - t) / 1000
    const seen = await page.evaluate(() => {
      window.__watch.on = false
      return { ...window.__watch, canvases: document.querySelectorAll('canvas').length }
    })
    const pct = (k) => Math.round(((b[k] - a[k]) / secs) * 1000) / 10
    return {
      slug,
      load,
      // share of the watched time the page's main thread was working, and what on
      busy: pct('TaskDuration'),
      script: pct('ScriptDuration'),
      layout: Math.round((pct('LayoutDuration') + pct('RecalcStyleDuration')) * 10) / 10,
      // processor time of Chrome's graphics process: painting, and 3D, which headless Chrome draws in software
      draw: drawA === null || drawB === null ? null : Math.round(((drawB - drawA) / secs) * 1000) / 10,
      long: seen.long,
      longMs: Math.round(seen.longMs),
      fps: Math.round(seen.frames / secs),
      heap: b.JSHeapUsedSize,
      nodes: b.Nodes,
      canvases: seen.canvases,
      bytes,
      total: Object.values(bytes).reduce((n, v) => n + v, 0),
      error: '',
    }
  } catch (e) {
    await shut()
    return { slug, error: String(e.message || e).split('\n')[0].slice(0, 200) }
  } finally {
    await page.close().catch(() => {})
  }
}

let n = 0
for (const slug of slugs) {
  n++
  if (!again && fs.existsSync(fileOf(slug))) continue
  const r = await measure(slug)
  fs.writeFileSync(fileOf(slug), JSON.stringify(r, null, 1))
  console.log(`${String(n).padStart(3)}/${slugs.length} ${slug}  ${r.error ? `error: ${r.error}` : `busy ${r.busy}%  drawing ${r.draw}%  ${r.fps} frames a second  ${r.long} long tasks`}`)
}
await shut()
server.kill()

// the tables
const rows = slugs.map((s) => ({ ...JSON.parse(fs.readFileSync(fileOf(s), 'utf8')), label: cards[s]?.cost || '?' }))
const ok = rows.filter((r) => !r.error)
const middle = (list) => {
  const s = [...list].sort((a, b) => a - b)
  return s.length ? s[Math.floor((s.length - 1) / 2)] : 0
}
const kb = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`)
const row = (cells) => `| ${cells.join(' | ')} |`
const LABELS = ['light', 'medium', 'heavy']
const HEAD = [row(['Design', 'Brief says', 'Busy', 'of it scripts', 'Drawing', 'Frames a second', 'Long tasks', 'Memory', 'Download', 'Canvases']), row([':---', ':---', '---:', '---:', '---:', '---:', '---:', '---:', '---:', '---:'])]
const line = (r) => row([r.slug, r.label, `${r.busy}%`, `${r.script}%`, r.draw === null ? '' : `${r.draw}%`, r.fps, r.long, kb(r.heap), kb(r.total), r.canvases])
const md = ['# Browser cost', '']
md.push(`Measured ${new Date().toISOString().slice(0, 10)} in headless Chrome at ${size} size (${SIZES[size].width}x${SIZES[size].height}). Each demo was loaded, left ${SETTLE / 1000} seconds to settle, then watched for ${watch} seconds with nobody touching it.`, '')
md.push(`"Busy" is the share of the watched time the page's main thread spent working: scripts, layout and style. "Drawing" is the processor time of Chrome's graphics process over the same time: painting and 3D. About 1% of each is this tool's own frame counter, so a page at rest reads about 1%. 3D was drawn by: ${gl}. When that names this computer's graphics chip, designs that draw 3D do better here than on a phone; when it names SwiftShader, 3D was drawn in software and they do worse. The numbers belong to this computer.`, '')
md.push('## Measured, by what the brief says', '')
md.push(row(['Brief says', 'Designs', 'Busy, middle', 'Busy, highest', 'Under 5% busy', '5% to 25%', 'Over 25%', 'Drawing, middle', 'Drawing, highest', 'Memory, middle', 'Download, middle']), row([':---', '---:', '---:', '---:', '---:', '---:', '---:', '---:', '---:', '---:', '---:']))
for (const l of LABELS) {
  const g = ok.filter((r) => r.label === l)
  if (!g.length) continue
  md.push(row([l, g.length, `${middle(g.map((r) => r.busy))}%`, `${Math.max(...g.map((r) => r.busy))}%`, g.filter((r) => r.busy < 5).length, g.filter((r) => r.busy >= 5 && r.busy <= 25).length, g.filter((r) => r.busy > 25).length, `${middle(g.map((r) => r.draw || 0))}%`, `${Math.max(...g.map((r) => r.draw || 0))}%`, kb(middle(g.map((r) => r.heap))), kb(middle(g.map((r) => r.total)))]))
}
const busiest = [...ok].sort((a, b) => b.busy - a.busy)
md.push('', `## The ${Math.min(20, busiest.length)} busiest`, '', ...HEAD, ...busiest.slice(0, 20).map(line), '')
const heavyMid = middle(ok.filter((r) => r.label === 'heavy').map((r) => r.busy))
const lightMid = middle(ok.filter((r) => r.label === 'light').map((r) => r.busy))
const over = busiest.filter((r) => r.label === 'light' && r.busy > 25)
const under = busiest.filter((r) => r.label === 'heavy' && r.busy < 5).reverse()
const drawers = [...ok].filter((r) => r.draw !== null).sort((x, y) => y.draw - x.draw)
md.push(`## The ${Math.min(20, drawers.length)} that draw the most`, '', ...HEAD, ...drawers.slice(0, 20).map(line), '')
md.push('## Where the brief and the measurement disagree most', '')
md.push(`The middle design marked light was busy ${lightMid}% of the time, the middle one marked heavy ${heavyMid}%.`, '')
md.push(`Marked light but busy more than a quarter of the time: ${over.length ? '' : 'none.'}`, '')
if (over.length) md.push(...HEAD, ...over.map(line), '')
md.push(`Marked heavy but busy less than 5% of the time: ${under.length ? '' : 'none.'}`, '')
if (under.length) md.push(...HEAD, ...under.map(line), '')
const big = [...ok].sort((a, b) => b.total - a.total).slice(0, 10)
md.push('## Largest downloads', '', ...HEAD, ...big.map(line), '')
const slow = ok.filter((r) => r.fps < 50)
md.push('## Could not keep up', '', `A page that draws fewer than 50 frames a second here is not keeping up with the screen: ${slow.length ? '' : 'none. That says little: this is a desktop computer with nothing slowed down, and a phone has far less to spare.'}`, '')
if (slow.length) md.push(...HEAD, ...[...slow].sort((a, b) => a.fps - b.fps).map(line), '')
const broken = rows.filter((r) => r.error)
if (broken.length) md.push('## Pages that could not be measured', '', ...broken.map((r) => `- ${r.slug}: ${r.error}`), '')
fs.writeFileSync(path.join(root, 'profile/browser-cost.md'), md.join('\n'))
console.log(`\n${md.join('\n')}\nWritten to profile/browser-cost.md`)
process.exit(0)
