#!/usr/bin/env node
// Runs Lighthouse on the built site in out/: the gallery's pages and every design's demo, as a phone would load
// them (390x844, a slow 4G connection and a processor four times slower, both simulated by Lighthouse).
// It records a baseline. Nothing passes or fails.
//
//   npm run build                             first: the pages are read from out/
//   npm run lighthouse                        the gallery's pages and every demo
//   npm run lighthouse -- console proof       the gallery's pages and only these demos
//   options: --again      measure a page again even when its result is already saved
//            --times 3    measure each page this many times and report the middle value (default 1)
//
// Writes profile/lighthouse.md (the tables), profile/lighthouse-elements.md (the elements each failing check points
// at, and what moved on pages whose layout shifts) and one small file per page in profile/lighthouse/, as it goes, so
// a run that is interrupted carries on where it stopped. profile/ is not in git.
// One page is measured at a time. Run it alone: other heavy work on the computer lowers the performance scores.
// Uses the Chrome already on this computer; set CHROME to its path if it is not in the usual place.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import lighthouse from 'lighthouse'
import puppeteer from 'puppeteer-core'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const times = args.includes('--times') ? Number(args[args.indexOf('--times') + 1]) : 1
const again = args.includes('--again')
const named = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--times')
const port = Number(process.env.PORT) || 4811
if (!(times >= 1)) {
  console.error('Usage: node scripts/lighthouse.mjs [slug ...] [--again] [--times n]')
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

const slugs = fs.readdirSync(path.join(root, 'designs'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()
const unknown = named.filter((s) => !slugs.includes(s))
if (unknown.length) {
  console.error(`No such design: ${unknown.join(', ')}`)
  process.exit(1)
}
const demos = named.length ? named : slugs
const pages = ['/', `/designs/${slugs.includes('console') ? 'console' : slugs[0]}`, ...demos.map((s) => `/demo/${s}`)]

const dir = path.join(root, 'profile/lighthouse')
fs.mkdirSync(dir, { recursive: true })
const fileOf = (page) => path.join(dir, `${page === '/' ? 'home' : page.slice(1).replace(/\//g, '-')}.json`)
const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo']
const FLAGS = {
  logLevel: 'silent',
  output: 'json',
  onlyCategories: CATEGORIES,
  // Lighthouse's picture of the whole page stretches the window to the page's full height, which makes the
  // gallery fetch all 200 card pictures and count them as part of loading. A visitor's phone fetches five.
  disableFullPageScreenshot: true,
  // the repo's phone size, not Lighthouse's own 412x823
  screenEmulation: { mobile: true, width: 390, height: 844, deviceScaleFactor: 2, disabled: false },
}

// one element Lighthouse points at: where it is, its opening tag, its words, and what is wrong with it
const short = (t, n) => (t || '').replace(/\s+/g, ' ').trim().slice(0, n)
function element(node, sub) {
  if (!node || node.type !== 'node') return null
  const related = (sub?.items || []).map((i) => i.relatedNode?.snippet).filter(Boolean).slice(0, 3)
  return { selector: short(node.selector, 160), snippet: short(node.snippet, 220), label: short(node.nodeLabel, 80), why: short(node.explanation, 300), ...(related.length ? { related } : {}) }
}

// what is kept of one Lighthouse report
function keep(lhr, seconds) {
  const a = lhr.audits
  const num = (id) => (a[id] && typeof a[id].numericValue === 'number' ? Math.round(a[id].numericValue * 1000) / 1000 : null)
  const bytes = {}
  for (const r of a['network-requests']?.details?.items || []) bytes[r.resourceType || 'Other'] = (bytes[r.resourceType || 'Other'] || 0) + (r.transferSize || 0)
  const failed = {}
  for (const id of CATEGORIES.slice(1))
    failed[id] = (lhr.categories[id]?.auditRefs || [])
      .map((ref) => a[ref.id] && { ...a[ref.id], weight: ref.weight })
      .filter((x) => x && x.score !== null && x.score < 1 && !['informative', 'notApplicable', 'manual'].includes(x.scoreDisplayMode))
      // weight 0: Lighthouse runs the check and leaves it out of the score (it marks such checks experimental)
      .map((x) => ({ id: x.id, title: x.title, weight: x.weight, items: x.details?.items?.length || 0, where: (x.details?.items || []).slice(0, 6).map((i) => element(i.node, i.subItems)).filter(Boolean) }))
  // what moved while the page loaded, largest first, and what Lighthouse says caused it
  const moved = (a['layout-shifts']?.details?.items || [])
    .slice(0, 4)
    .map((i) => ({ ...element(i.node), score: Math.round((i.score || 0) * 1000) / 1000, causes: [...new Set((i.subItems?.items || []).map((c) => c.cause).filter(Boolean))] }))
  return {
    seconds,
    scores: Object.fromEntries(CATEGORIES.map((id) => [id, lhr.categories[id]?.score == null ? null : Math.round(lhr.categories[id].score * 100)])),
    fcp: num('first-contentful-paint'),
    lcp: num('largest-contentful-paint'),
    tbt: num('total-blocking-time'),
    cls: num('cumulative-layout-shift'),
    weight: num('total-byte-weight'),
    bytes,
    requests: (a['network-requests']?.details?.items || []).length,
    nodes: num('dom-size-insight'),
    failed,
    moved,
    error: lhr.runtimeError?.code || '',
    warnings: lhr.runWarnings || [],
    benchmark: lhr.environment?.benchmarkIndex || null,
    lighthouse: lhr.lighthouseVersion,
    chrome: (lhr.environment?.hostUserAgent || '').match(/Chrome\/([\d.]+)/)?.[1] || '',
  }
}

const server = spawn(process.execPath, [path.join(root, 'tests/server.mjs'), String(port)], { stdio: 'ignore' })
let browser = null
const launch = async () => (browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }))
const shut = async () => {
  await browser?.close().catch(() => {})
  browser = null
}
const end = async (code) => {
  await shut()
  server.kill()
  process.exit(code)
}
process.on('SIGINT', () => end(130))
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

// one measurement; a page that does not finish in three minutes is given up on
async function measure(address) {
  if (!browser) await launch()
  const page = await browser.newPage()
  const began = Date.now()
  let timer
  try {
    const result = await Promise.race([
      lighthouse(`http://127.0.0.1:${port}${address}`, FLAGS, undefined, page),
      new Promise((_, no) => (timer = setTimeout(() => no(new Error('did not finish in three minutes')), 180000))),
    ])
    await page.close().catch(() => {})
    return keep(result.lhr, Math.round((Date.now() - began) / 100) / 10)
  } catch (e) {
    // start again with a fresh browser, in case this one is stuck
    await shut()
    return { seconds: Math.round((Date.now() - began) / 100) / 10, scores: {}, failed: {}, bytes: {}, warnings: [], error: String(e.message || e).split('\n')[0].slice(0, 200) }
  } finally {
    clearTimeout(timer)
  }
}

let n = 0
for (const address of pages) {
  n++
  const file = fileOf(address)
  if (!again && fs.existsSync(file) && JSON.parse(fs.readFileSync(file, 'utf8')).runs?.length >= times) continue
  const runs = []
  for (let i = 0; i < times; i++) runs.push(await measure(address))
  fs.writeFileSync(file, JSON.stringify({ page: address, runs }, null, 1))
  const r = runs[0]
  console.log(`${String(n).padStart(3)}/${pages.length} ${address}  ${r.error ? `error: ${r.error}` : CATEGORIES.map((c) => r.scores[c]).join(' / ')}  (${r.seconds} s)`)
}
await shut()
server.kill()

// the tables, from the saved files of the pages asked for
const middle = (list) => {
  const s = list.filter((v) => typeof v === 'number').sort((a, b) => a - b)
  return s.length ? s[Math.floor((s.length - 1) / 2)] : null
}
const rows = pages.map((address) => {
  const { runs } = JSON.parse(fs.readFileSync(fileOf(address), 'utf8'))
  const good = runs.filter((r) => !r.error)
  const first = good[0] || runs[0]
  const mid = (k) => middle(good.map((r) => r[k]))
  const perf = good.map((r) => r.scores.performance).filter((v) => typeof v === 'number')
  return {
    page: address,
    name: address.startsWith('/demo/') ? address.slice(6) : address,
    error: good.length ? '' : first.error,
    scores: Object.fromEntries(CATEGORIES.map((c) => [c, middle(good.map((r) => r.scores[c]))])),
    spread: perf.length > 1 ? Math.max(...perf) - Math.min(...perf) : null,
    lcp: mid('lcp'),
    tbt: mid('tbt'),
    cls: mid('cls'),
    weight: mid('weight'),
    script: middle(good.map((r) => r.bytes.Script || 0)),
    failed: first.failed || {},
    first,
  }
})
const ok = rows.filter((r) => !r.error)
const demo = ok.filter((r) => r.page.startsWith('/demo/'))
const info = ok[0]?.first || {}
const s1 = (ms) => (ms == null ? '' : (ms / 1000).toFixed(1))
const kb = (b) => (b == null ? '' : b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`)
const row = (cells) => `| ${cells.join(' | ')} |`
const NAMES = { performance: 'Performance', accessibility: 'Accessibility', 'best-practices': 'Best practices', seo: 'Search' }
const line = (r) => row([r.name, ...CATEGORIES.map((c) => r.scores[c] ?? ''), s1(r.lcp), r.tbt == null ? '' : Math.round(r.tbt), r.cls == null ? '' : r.cls.toFixed(3), kb(r.weight), kb(r.script)])
const HEAD = [row(['Page', 'Performance', 'Accessibility', 'Best practices', 'Search', 'Largest paint (s)', 'Blocked (ms)', 'Layout shift', 'Download', 'of it scripts']), row([':---', '---:', '---:', '---:', '---:', '---:', '---:', '---:', '---:', '---:'])]

const md = ['# Lighthouse baseline', '']
md.push(`Measured ${new Date().toISOString().slice(0, 10)} with Lighthouse ${info.lighthouse || '?'} in headless Chrome ${info.chrome || '?'}, as a phone: 390x844, simulated slow 4G and a processor four times slower. Each page measured ${times === 1 ? 'once' : `${times} times, middle value shown`}. Lighthouse's speed figure for this computer: ${middle(ok.map((r) => r.first.benchmark)) ?? '?'}.`, '')
md.push(`Scores are out of 100. This is a baseline, not a test: nothing passes or fails. 3D was drawn by: ${gl}. When that names this computer's graphics chip, designs that draw 3D do better here than on a phone; when it names SwiftShader, 3D was drawn in software and they do worse.`, '')
md.push('The checks are automatic and look at each page as it first appears, at phone size only. A score of 100 for accessibility means none of the checks that count towards the score failed, not that the design has been found accessible. Lighthouse also runs checks that it leaves out of the score; they are listed below and marked.', '')
md.push('## The gallery', '', ...HEAD, ...ok.filter((r) => !r.page.startsWith('/demo/')).map(line), '')
if (demo.length) {
  md.push(`## The ${demo.length} demos`, '')
  md.push(row(['', 'Middle', 'Lowest', 'At 100', '90 to 99', '50 to 89', 'Under 50']), row([':---', '---:', '---:', '---:', '---:', '---:', '---:']))
  for (const c of CATEGORIES) {
    const v = demo.map((r) => r.scores[c]).filter((x) => typeof x === 'number')
    md.push(row([NAMES[c], middle(v), Math.min(...v), v.filter((x) => x === 100).length, v.filter((x) => x >= 90 && x < 100).length, v.filter((x) => x >= 50 && x < 90).length, v.filter((x) => x < 50).length]))
  }
  const spreads = demo.map((r) => r.spread).filter((x) => x !== null)
  if (spreads.length) md.push('', `${spreads.length} of these pages were measured more than once. Between the measurements of one page, the performance score moved by ${middle(spreads)} points in the middle case and ${Math.max(...spreads)} at most.`)
  const low = [...demo].sort((a, b) => a.scores.performance - b.scores.performance).slice(0, 15)
  md.push('', `### Lowest performance`, '', ...HEAD, ...low.map(line), '')
  const heavy = [...demo].sort((a, b) => b.weight - a.weight).slice(0, 10)
  md.push(`### Largest downloads`, '', ...HEAD, ...heavy.map(line), '')
  for (const c of CATEGORIES.slice(1)) {
    const by = {}
    for (const r of demo) for (const f of r.failed[c] || []) (by[f.id] ||= { title: f.title, weight: f.weight, in: [] }).in.push(r.name)
    const list = Object.entries(by).sort((a, b) => b[1].in.length - a[1].in.length)
    md.push(`### ${NAMES[c]}: checks that fail`, '')
    if (!list.length) {
      md.push('None.', '')
      continue
    }
    md.push(row(['Check', 'Designs', 'Which']), row([':---', '---:', ':---']))
    for (const [id, x] of list) md.push(row([`${x.title.replace(/\|/g, '/')} (\`${id}\`)${x.weight === 0 ? ' Not counted in the score.' : ''}`, x.in.length, x.in.slice(0, 8).join(', ') + (x.in.length > 8 ? `, and ${x.in.length - 8} more` : '')]))
    md.push('')
  }
}
// a second file for whoever fixes them: each failing check with the elements it points at, and what moved on
// each page whose layout shifts
const el = ['# Lighthouse: the elements behind the findings', '', `From the same measurements as lighthouse.md. Class names are the built ones; the part before the underscore changes with each build.`, '']
for (const c of CATEGORIES.slice(1)) {
  const by = {}
  for (const r of demo) for (const f of r.failed[c] || []) (by[f.id] ||= { title: f.title, weight: f.weight, in: [] }).in.push([r.name, f])
  for (const [id, x] of Object.entries(by).sort((a, b) => b[1].in.length - a[1].in.length)) {
    el.push(`## ${x.title} (\`${id}\`), ${x.in.length} ${x.in.length === 1 ? 'design' : 'designs'}`, '')
    if (x.weight === 0) el.push('Lighthouse leaves this check out of the score.', '')
    for (const [name, f] of x.in) {
      el.push(`- **${name}**: ${f.items} ${f.items === 1 ? 'element' : 'elements'}`)
      for (const w of f.where || []) el.push(`  - \`${w.snippet.replace(/\`/g, "'")}\` “${w.label}”${w.why ? `: ${w.why}` : ''}${w.related ? ` Related: ${w.related.map((t) => `\`${t.replace(/\`/g, "'")}\``).join(', ')}` : ''}`)
    }
    el.push('')
  }
}
const shifting = demo.filter((r) => r.cls > 0.1).sort((a, b) => b.cls - a.cls)
if (shifting.length) {
  el.push(`## Layout shift above 0.1, ${shifting.length} ${shifting.length === 1 ? 'design' : 'designs'}`, '')
  for (const r of shifting) {
    el.push(`- **${r.name}**: ${r.cls.toFixed(3)}`)
    for (const m of r.first.moved || []) el.push(`  - ${m.score.toFixed(3)} \`${(m.snippet || '').replace(/\`/g, "'")}\` “${m.label || ''}”${m.causes?.length ? `: ${m.causes.join(', ')}` : ''}`)
  }
  el.push('')
}
fs.writeFileSync(path.join(root, 'profile/lighthouse-elements.md'), el.join('\n'))

const warned = ok.filter((r) => r.first.warnings?.length)
if (warned.length) md.push('## Warnings from Lighthouse', '', ...warned.map((r) => `- ${r.name}: ${r.first.warnings.join(' ')}`), '')
const broken = rows.filter((r) => r.error)
if (broken.length) md.push('## Pages that could not be measured', '', ...broken.map((r) => `- ${r.name}: ${r.error}`), '')
fs.writeFileSync(path.join(root, 'profile/lighthouse.md'), md.join('\n'))
console.log(`\n${md.join('\n')}\nWritten to profile/lighthouse.md and profile/lighthouse-elements.md`)
process.exit(0)
