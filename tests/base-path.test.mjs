#!/usr/bin/env node
// Checks a site that lives under a path, as a GitHub Pages project site does: https://someone.github.io/my-repo/
//
//   node tests/base-path.test.mjs                       seven designs, one after the other
//   node tests/base-path.test.mjs console wet-canvas    only the designs named
//   node tests/base-path.test.mjs --gallery             the gallery, with four designs in it
//
// Each one is built with BASE_PATH=/sub and served under /sub/ by a server that answers 404 to every other address.
// The page must open cleanly, and every file it asks for must come from under /sub/.
// It is not part of `npm test`. Every build replaces out/, so build the gallery again afterwards.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const BASE = '/sub'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'out')
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'

// These four load their moving scene after the page has started. The test waits until they have asked for it.
const LATE = ['turning-object', 'synthwave-horizon', 'island-realm', 'voxel-world']
// console is the first design; fantasy-codex has pictures in its stylesheet; plain-text keeps the note being read in the address
const DESIGNS = ['console', ...LATE, 'fantasy-codex', 'plain-text']

const args = process.argv.slice(2)
const gallery = args.includes('--gallery')
const named = args.filter((a) => !a.startsWith('--'))

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8' }
const server = http.createServer((req, res) => {
  const { pathname, search } = new URL(req.url, 'http://x')
  // a host sends the bare folder name on to the folder
  if (pathname === BASE) return res.writeHead(301, { location: `${BASE}/${search}` }).end()
  if (!pathname.startsWith(`${BASE}/`)) return res.writeHead(404).end('not found')
  let f = path.join(out, decodeURIComponent(pathname.slice(BASE.length)))
  if (!f.startsWith(out)) return res.writeHead(403).end()
  if (pathname.endsWith('/')) f = path.join(f, 'index.html')
  else if (!path.extname(f)) f += '.html'
  if (!fs.existsSync(f)) return res.writeHead(404).end('not found')
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' })
  fs.createReadStream(f).pipe(res)
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const origin = `http://127.0.0.1:${server.address().port}`
const site = `${origin}${BASE}/`

function build(script, env) {
  const run = spawnSync(npm, ['run', script], { cwd: root, env: { ...process.env, ...env, BASE_PATH: BASE }, encoding: 'utf8', maxBuffer: 1 << 28 })
  return run.status === 0 ? '' : `${run.stdout}${run.stderr}`.trim().split('\n').slice(-12).join('\n')
}

// Addresses in the built files that start at the top of the domain. This also finds the ones no visit happens to ask for.
// Next's own lists of pages and next/link write their addresses without the path on purpose, so for links and frames
// only the finished HTML counts.
function rootAddresses() {
  const found = new Set()
  for (const entry of fs.readdirSync(out, { recursive: true })) {
    if (!/\.(html|js|css|json)$/.test(entry)) continue
    const text = fs.readFileSync(path.join(out, entry), 'utf8')
    for (const m of text.matchAll(/["'`(=](\/(?:_next\/static\/|favicon\.svg)[^"'`)\s&<]*)/g)) found.add(`${entry} holds ${m[1]}`)
    if (!entry.endsWith('.html')) continue
    for (const m of text.matchAll(/\s(?:href|src|srcset|poster|action)="(\/[^"]*)"/gi)) if (m[1] !== BASE && !m[1].startsWith(`${BASE}/`) && !m[1].startsWith(`${BASE}?`) && !m[1].startsWith(`${BASE}#`)) found.add(`${entry} links to ${m[1]}`)
  }
  return [...found]
}

// Opens a page and writes down everything it asks for and everything that goes wrong.
async function open(browser, address, problems) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 960 } })
  const asked = []
  page.on('request', (r) => {
    const url = new URL(r.url())
    if (url.origin !== origin) return
    asked.push(url.pathname)
    // the gallery's home with a search is /sub?q=..., and the host adds the slash
    if (!url.pathname.startsWith(`${BASE}/`) && !(gallery && url.pathname === BASE)) problems.push(`asked for ${url.pathname}, which is not under ${BASE}/`)
  })
  page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} for ${r.url()}`))
  page.on('requestfailed', (r) => r.failure()?.errorText !== 'net::ERR_ABORTED' && problems.push(`failed to load ${r.url()}`))
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`))
  page.on('console', (m) => m.type() === 'error' && problems.push(`console error: ${m.text()}`))
  await page.goto(address, { waitUntil: 'networkidle', timeout: 60000 })
  return { page, asked }
}

const until = async (test, ms = 20000) => {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 200))) if (await test()) return true
  return false
}

// Opening a note and going back must work whatever the page was opened with. A link in a newsletter often adds a question mark part.
async function backInNotes(browser, address, problems) {
  const { page } = await open(browser, address, problems)
  const shown = () => page.locator('[data-page][data-on]').getAttribute('data-page')
  await page.locator('[data-page=""] a[href^="#"]').first().click()
  if (!(await until(async () => (await shown()) !== '', 3000))) problems.push(`${address}: a click does not open the note`)
  if (!new URL(page.url()).pathname.startsWith(`${BASE}/`)) problems.push(`${address}: the address became ${page.url()}, without the slash after ${BASE}`)
  await page.goBack()
  if (!(await until(async () => (await shown()) === '', 3000))) problems.push(`${address}: Back changes the address but leaves the note open`)
  await page.close()
}

async function checkDesign(browser, slug, problems) {
  const { page, asked } = await open(browser, site, problems)
  if (LATE.includes(slug)) {
    const first = await (await fetch(site)).text()
    const late = () => asked.filter((p) => p.endsWith('.js') && !first.includes(p))
    if (!(await until(() => late().length))) problems.push('never asked for the code of its scene, so that was not tested')
  }
  await page.waitForTimeout(3000)
  if (!(await page.locator('body').innerText()).trim()) problems.push('the page is empty')
  await page.close()
  if (slug === 'plain-text') for (const address of [site, `${site}?from=letter`]) await backInNotes(browser, address, problems)
  return asked.length
}

async function checkGallery(browser, slugs, problems) {
  const { page, asked } = await open(browser, site, problems)
  // every picture on the page, also the ones a visitor would have to scroll to
  const pictures = await page.locator('img').evaluateAll((list) => list.map((img) => img.src))
  if (pictures.length < slugs.length) problems.push(`the gallery shows ${pictures.length} pictures for ${slugs.length} designs`)
  for (const src of pictures) if ((await fetch(src)).status !== 200) problems.push(`the picture ${src} is missing`)

  // a search is kept in the address, and the address still works
  await page.getByPlaceholder('Search designs').fill(slugs[0])
  await page.waitForURL(/[?&]q=/)
  await page.reload({ waitUntil: 'networkidle' })
  if ((await page.getByPlaceholder('Search designs').inputValue()) !== slugs[0]) problems.push('the search is lost on a reload')

  // from a card to its design, to its demo in the frame, to the demo on its own, and back to the gallery
  await page.locator(`a[href="${BASE}/designs/${slugs[0]}"]`).first().click()
  await page.waitForURL(`${site}designs/${slugs[0]}`)
  const frame = page.frameLocator('iframe')
  await frame.locator('main').first().waitFor()
  // the zip a visitor can download only works at the top of an address, so a gallery under a path does not offer it
  const use = await page.locator('#use').innerText()
  if (/Download (your site|the zip)|download your site below/.test(use)) problems.push('a design page offers the zip')
  if (!use.includes('Building the site from that file still needs a computer with Node.js, or a coding agent.')) problems.push('a design page does not say what the résumé file still needs')
  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Designs' }).click()
  await page.getByPlaceholder('Search designs').waitFor()
  await page.goBack()
  for (const name of ['Open live demo', 'Open full screen']) {
    await page.getByRole('link', { name }).click()
    await page.waitForURL(`${site}demo/${slugs[0]}`)
    await page.waitForLoadState('networkidle')
    await page.goBack({ waitUntil: 'networkidle' })
  }
  await page.close()
  return asked.length
}

const jobs = gallery ? [{ name: 'the gallery', slugs: named.length ? named : DESIGNS.slice(0, 4) }] : (named.length ? named : DESIGNS).map((slug) => ({ name: slug, slug }))
// the same graphics flags as playwright.config.mjs, so the scenes are drawn
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
let bad = 0
for (const { name, slug, slugs } of jobs) {
  const problems = []
  let files = 0
  const failed = slug ? build('build:site', { DESIGN: slug }) : build('build', { ONLY: slugs.join(',') })
  if (failed) problems.push(`the build failed:\n${failed}`)
  else {
    problems.push(...rootAddresses())
    try {
      files = slug ? await checkDesign(browser, slug, problems) : await checkGallery(browser, slugs, problems)
    } catch (e) {
      problems.push(e.message)
    }
  }
  if (problems.length) bad++
  console.log(problems.length ? `FAIL  ${name}\n  - ${[...new Set(problems)].join('\n  - ')}` : `ok    ${name}: ${files} files, all from under ${BASE}/`)
}
await browser.close()
server.close()
process.exit(bad ? 1 : 0)
