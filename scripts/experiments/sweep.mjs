// EXPERIMENT (needs the owner): not part of the product yet
// Tries the packer on every design of a built gallery, with no build at all.
//
//   node scripts/experiments/sweep.mjs --gallery <folder> [--resume <file>] [--against <folder>] [--only slug,slug]
//        [--out result.json] [--browser webkit]
//
// 1. Each design is packed with the résumé the gallery itself was built with. The result must be the gallery's own
//    HTML for that design, to the letter: that HTML was drawn by Next during the build. With --against, the résumé and
//    the HTML come from a second gallery, built with another résumé. That is the harder test: the page the packer runs
//    on shows one person while it draws another, so anything a design keeps from the first shows up.
// 2. With --resume it is packed again for that person, served at / and opened: React must take over the HTML as it
//    is, with no error, no missing file and no sideways scrolling.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pack, save } from './pack-site.mjs'
import { launch, options, serve } from './serve.mjs'

const o = options(process.argv.slice(2))
const gallery = path.resolve(o.gallery)
const reference = path.resolve(o.against || gallery)
const slugs = fs.readdirSync(path.join(reference, 'demo')).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)).filter((s) => !o.only || o.only.split(',').includes(s))
const other = o.resume && JSON.parse(fs.readFileSync(o.resume, 'utf8'))
const body = (html) => html.match(/<body>(.*)<script id="__NEXT_DATA__"/s)[1]
const browser = await launch(o.browser)
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'pack-sweep-'))
const rows = []

async function one(design) {
  const row = { design, problems: [] }
  const html = fs.readFileSync(path.join(reference, 'demo', `${design}.html`), 'utf8')
  const own = JSON.parse(html.match(/<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/s)[1]).props.pageProps.resume
  const dir = path.join(scratch, design)
  try {
    const first = await pack({ browser, gallery, design, resume: own })
    Object.assign(row, { zipBytes: first.zip.length, bytes: first.files.reduce((n, f) => n + f.bytes, 0), files: first.files.length, ms: first.ms, kinds: {} })
    for (const f of first.files) row.kinds[path.extname(f.path)] = (row.kinds[path.extname(f.path)] || 0) + f.bytes
    await save(first.zip, dir)
    row.identical = body(fs.readFileSync(path.join(dir, 'index.html'), 'utf8')) === body(html)
    if (!other) return row
    fs.rmSync(dir, { recursive: true, force: true })
    await save((await pack({ browser, gallery, design, resume: other })).zip, dir)
    const site = await serve(dir)
    const page = await browser.newPage({ viewport: { width: 1280, height: 960 } })
    page.on('pageerror', (e) => row.problems.push(`page error: ${e.message.slice(0, 200)}`))
    page.on('console', (m) => m.type() === 'error' && row.problems.push(`console error: ${m.text().slice(0, 200)}`))
    await page.addInitScript(() => document.addEventListener('readystatechange', () => document.readyState === 'interactive' && (window.__first = document.querySelector('#__next > *'))))
    try {
      await page.goto(site.url, { waitUntil: 'load', timeout: 60000 })
      await page.waitForTimeout(2500)
      Object.assign(row, await page.evaluate((name) => ({ kept: Boolean(window.__first?.isConnected), named: document.title.includes(name) }), other.basics.name))
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
      await page.waitForTimeout(1200)
    } finally {
      row.problems.push(...site.missing.map((m) => `not in the site: ${m}`))
      await page.close()
      site.close()
    }
  } catch (e) {
    row.problems.push(`failed: ${e.message.slice(0, 300)}`)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
  return row
}

try {
  for (const design of slugs) {
    const row = await one(design)
    rows.push(row)
    if (!row.identical || row.kept === false || row.problems.length) console.log(JSON.stringify({ design, identical: row.identical, kept: row.kept, problems: row.problems }))
  }
} finally {
  await browser.close()
  fs.rmSync(scratch, { recursive: true, force: true })
  if (o.out) fs.writeFileSync(o.out, JSON.stringify(rows, null, 1))
}
const size = rows.map((r) => r.zipBytes).filter(Boolean).sort((a, b) => a - b)
console.log(`${rows.length} designs: ${rows.filter((r) => r.identical).length} identical to the build's HTML${other ? `, ${rows.filter((r) => r.kept && !r.problems.length).length} open cleanly with the other résumé` : ''}. Zip: median ${(size[size.length >> 1] / 1e6).toFixed(2)} MB, largest ${(size.at(-1) / 1e6).toFixed(2)} MB`)
