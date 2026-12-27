// "Download your site" on a design's page: the zip holds the visitor's own site, it works on a host of its own, and
// the résumé does not leave the browser while the zip is made.
//   ZIPS=all npx playwright test site-zip --project=chromium      packs every design in out/, not only the picks below
//   SITES=<folder>    with it, each page is also compared with the one `npm run build:site` makes. The folder holds a
//                     copy of out/ for each design, <folder>/<slug>/, built with RESUME=tests/fixtures/many.json
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import zlib from 'node:zlib'
import { expect, test } from '@playwright/test'
import { KNOWN, SIZES, root, sideways, sized, watch } from './helpers.mjs'

const SAMPLE = JSON.parse(fs.readFileSync(path.join(root, 'content/resume.json'), 'utf8')).basics.name
const fixture = (name) => JSON.parse(fs.readFileSync(path.join(root, 'tests/fixtures', `${name}.json`), 'utf8'))
const FULL = fixture('many')
const LINKED = structuredClone(fixture('minimal'))
Object.assign(LINKED.basics, { email: 'tobias.private@example.com', image: 'https://photos.example.com/tobias-portrait.jpg' })

// a plain one, two that use the router, one whose ids come from useId, one that loads code late, and one whose map is
// drawn in the build and not in the browser
const PICKS = ['console', 'lab-notebook', 'plain-text', 'slide-deck', 'voxel-world', 'contour-map']
const out = path.join(root, 'out')
const built = fs.existsSync(path.join(out, 'demo')) ? fs.readdirSync(path.join(out, 'demo')).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)) : []
const slugs = built.filter((slug) => process.env.ZIPS === 'all' || PICKS.includes(slug)).sort()

// words that are only in the code that makes the zip
const PACKER = ['renderToReadableStream', 'was expected once in the demo page']
const chunks = path.join(out, '_next/static/chunks')
const packerFiles = fs.existsSync(chunks) ? fs.readdirSync(chunks).filter((f) => f.endsWith('.js') && PACKER.some((words) => fs.readFileSync(path.join(chunks, f), 'utf8').includes(words))) : []

// letters only, so a name set in capitals, in columns or letter by letter is still found
const plain = (text) => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
const card = (page) => page.locator('#use').locator('div', { has: page.getByRole('heading', { name: 'Download your site' }) }).last()
const button = (page) => card(page).getByRole('button', { name: 'Download the zip' })

// gives the résumé the way a visitor does
async function give(page, resume) {
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Try with your résumé' }).click()
  await page.getByLabel(/^Drop your résumé file/).fill(JSON.stringify(resume))
  await page.getByRole('button', { name: 'Show the demos with it' }).click()
  await expect(page.getByRole('complementary', { name: 'Try with your résumé' })).toContainText(resume.basics.name)
}

// Reads a zip by its index, the way unzip does: Map of path -> Buffer
function unzip(zip) {
  const end = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]))
  const files = new Map()
  let at = zip.readUInt32LE(end + 16)
  for (let left = zip.readUInt16LE(end + 10); left; left--) {
    expect(zip.readUInt32LE(at)).toBe(0x02014b50)
    const [names, extra, note] = [28, 30, 32].map((o) => zip.readUInt16LE(at + o))
    const name = zip.toString('utf8', at + 46, at + 46 + names)
    const entry = zip.readUInt32LE(at + 42)
    const from = entry + 30 + zip.readUInt16LE(entry + 26) + zip.readUInt16LE(entry + 28)
    const body = zip.subarray(from, from + zip.readUInt32LE(at + 20))
    const bytes = zip.readUInt16LE(at + 10) === 8 ? zlib.inflateRawSync(body) : body
    expect(bytes.length, name).toBe(zip.readUInt32LE(at + 24))
    files.set(name, bytes)
    at += 46 + names + extra + note
  }
  return files
}

async function download(page, slug) {
  await page.goto(`/designs/${slug}`)
  const [file] = await Promise.all([page.waitForEvent('download'), button(page).click()])
  expect(file.suggestedFilename()).toBe(`my-portfolio-${slug}.zip`)
  return unzip(fs.readFileSync(await file.path()))
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp' }

// A host of its own for the files of one zip, on a free port, so nothing the gallery keeps is there
async function host(files) {
  const missing = []
  const server = http.createServer((req, res) => {
    const name = decodeURIComponent(new URL(req.url, 'http://x').pathname).slice(1) || 'index.html'
    const found = files.has(name)
    if (!found) missing.push(name)
    res.writeHead(found ? 200 : 404, { 'content-type': TYPES[path.extname(found ? name : '404.html')] || 'application/octet-stream' })
    res.end(files.get(found ? name : '404.html'))
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  return { url: `http://127.0.0.1:${server.address().port}`, missing, close: () => server.close() }
}

// what the page holds in words, without its scripts and styles
const words = (page) =>
  page.evaluate(() => {
    const copy = document.getElementById('__next').cloneNode(true)
    for (const el of copy.querySelectorAll('script, style')) el.remove()
    const labels = [...copy.querySelectorAll('[aria-label], [alt]')].map((el) => `${el.getAttribute('aria-label') || ''} ${el.getAttribute('alt') || ''}`)
    return `${copy.textContent} ${labels.join(' ')}`
  })
const expectPerson = async (page, name) => {
  await expect(page).toHaveTitle(new RegExp(`^${name}`))
  const held = plain(await words(page))
  // word by word: a reference work puts the family name first
  for (const word of name.split(' ')) expect(held).toContain(plain(word))
  for (const word of SAMPLE.split(' ')) expect(held).not.toContain(plain(word))
}

// notes the built page before any script of Next runs. After a mismatch React throws that HTML away and draws anew.
const noteFirst = (page) =>
  page.addInitScript(() => {
    document.addEventListener('readystatechange', () => document.readyState === 'interactive' && (window.firstDrawn = document.querySelector('#__next > *')))
  })
const kept = (page) => page.evaluate(() => Boolean(window.firstDrawn?.isConnected))

const parts = (html) => ({
  body: html.match(/<body>(.*)<script id="__NEXT_DATA__"/s)[1],
  title: html.match(/<title[^>]*>(.*?)<\/title>/s)[1],
  description: html.match(/<meta name="description" content="([^"]*)"/)?.[1],
  resume: JSON.parse(html.match(/<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/s)[1]).props.pageProps.resume,
})
// Node and a browser round some sines differently, which moves a drawn line by far less than a pixel. Gives null when
// more than that differs, otherwise the largest distance between two numbers.
const NUMBER = /-?\d+(?:\.\d+)?(?:e-?\d+)?/g
const apart = (a, b) => {
  if (a.replace(NUMBER, '#') !== b.replace(NUMBER, '#')) return null
  const [x, y] = [a.match(NUMBER), b.match(NUMBER)]
  const most = x.reduce((m, n, i) => (n === y[i] ? m : Math.max(m, Math.abs(n - y[i]))), 0)
  return most <= 0.11 ? most : null
}
// weather-map draws finer lines when it finds itself in a browser (designs/weather-map/Chart.jsx). assembly-manual
// leaves out points that lie on a straight line, and the rounding decides about a few of them.
// open-city-map draws a few of its 601 blocks differently in WebKit.
const OTHERWISE = ['assembly-manual', 'open-city-map', 'weather-map']

test('there are designs to pack', () => expect(slugs.length).toBeGreaterThan(0))

for (const slug of slugs) {
  test(`the zip of ${slug} is the visitor's own site`, async ({ page, browser }, info) => {
    const { name } = FULL.basics
    await give(page, FULL)
    const files = await download(page, slug)
    info.annotations.push({ type: 'files', description: String(files.size) }, { type: 'bytes', description: String([...files.values()].reduce((n, b) => n + b.length, 0)) })

    for (const file of ['index.html', '404.html', '_headers', 'favicon.svg']) expect([...files.keys()]).toContain(file)
    expect([...files.keys()].filter((f) => /resume|catalog|^designs|^demo/.test(f))).toEqual([])
    // the code that made the zip is not in it, and neither is any page of the gallery
    for (const [file, bytes] of files) if (/\.(js|html)$/.test(file)) for (const mark of [...PACKER, 'Portfolio Builder']) expect(bytes.includes(mark), `${file} holds "${mark}"`).toBe(false)
    const html = files.get('index.html').toString('utf8')
    expect(html).not.toContain('tryon')
    // no other design came along: the largest of these needs about 60 files, and all the designs have thousands
    if (PICKS.includes(slug)) expect(files.size).toBeLessThan(120)

    const site = await host(files)
    try {
      const quiet = await browser.newContext({ javaScriptEnabled: false })
      const still = await quiet.newPage()
      await still.goto(site.url)
      await expect(still).toHaveTitle(new RegExp(`^${name}`))
      const read = plain(html.match(/<body>(.*)<script id="__NEXT_DATA__"/s)[1].replace(/<(script|style)\b.*?<\/\1>/gs, '').replace(/<[^>]+>/g, ''))
      for (const word of name.split(' ')) expect(read).toContain(plain(word))
      for (const word of SAMPLE.split(' ')) expect(read).not.toContain(plain(word))
      await expect(still.locator('#__next > *').first()).toBeVisible()
      if (slug === 'contour-map') expect(await still.locator('svg[preserveAspectRatio="xMidYMid slice"] path').count()).toBeGreaterThan(0)
      await quiet.close()

      const clean = await browser.newContext()
      const alive = await clean.newPage()
      const problems = watch(alive)
      await noteFirst(alive)
      await alive.goto(site.url, { waitUntil: 'networkidle', timeout: 60000 })
      await alive.waitForTimeout(1500)
      await expectPerson(alive, name)
      expect(await kept(alive), 'React drew the page again').toBe(true)
      // to the end, so that what loads late is asked for
      await alive.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
      await alive.waitForTimeout(800)
      // what is known and written down for the demos holds here too
      if (!KNOWN[`${info.project.name}/desktop/${slug}`]) expect([...new Set(problems)]).toEqual([])
      expect(site.missing).toEqual([])
      await clean.close()
    } finally {
      site.close()
    }

    const real = process.env.SITES && path.join(process.env.SITES, slug, 'index.html')
    if (!real || !fs.existsSync(real)) return
    const [mine, theirs] = [parts(html), parts(fs.readFileSync(real, 'utf8'))]
    const far = apart(mine.body, theirs.body)
    info.annotations.push({ type: 'build:site', description: mine.body === theirs.body ? 'same HTML' : far === null ? 'other HTML' : `same HTML, with numbers up to ${far} apart` })
    expect({ ...mine, body: '' }).toEqual({ ...theirs, body: '' })
    if (!OTHERWISE.includes(slug)) expect(far, 'the HTML differs from the one build:site makes').not.toBeNull()
  })
}

test('the check for a page that React draws again can fail', async ({ page, browser }) => {
  const files = await download((await give(page, FULL), page), slugs[0])
  files.set('index.html', Buffer.from(files.get('index.html').toString('utf8').replace(/("basics":\{"name":")[^"]*/, '$1Someone Else')))
  const site = await host(files)
  const context = await browser.newContext()
  const other = await context.newPage()
  const problems = watch(other)
  await noteFirst(other)
  await other.goto(site.url, { waitUntil: 'networkidle' })
  await other.waitForTimeout(1000)
  expect(problems.length > 0 || !(await kept(other))).toBe(true)
  await context.close()
  site.close()
})

test('the site works at other addresses, and never looks in the storage', async ({ page, browser }) => {
  test.setTimeout(180000)
  const slug = slugs.includes('lab-notebook') ? 'lab-notebook' : slugs[0]
  // signs that mean something in HTML, in a script and in a replacement
  const tricky = structuredClone(FULL)
  tricky.basics.label = `Baker's "bread" & <b>rolls</b> $& $1 </script><!--`
  await give(page, tricky)
  const files = await download(page, slug)
  const site = await host(files)
  const context = await browser.newContext()
  // someone else's résumé, kept by a gallery that was once at this address
  await context.addInitScript((text) => localStorage.setItem('portfolio-builder:resume', text), JSON.stringify(fixture('minimal')))
  for (const address of ['/?from=test', '/?slug=console', '/#nothing-here', '/?from=test#nothing-here']) {
    const visit = await context.newPage()
    const problems = watch(visit)
    await visit.goto(site.url + address, { waitUntil: 'networkidle' })
    await visit.waitForTimeout(800)
    await expectPerson(visit, FULL.basics.name)
    await expect(visit).toHaveTitle(`${FULL.basics.name} · ${tricky.basics.label}`)
    expect(problems, address).toEqual([])
    expect(await visit.evaluate(() => location.pathname + location.search), address).toBe(address.split('#')[0])
    // within the page and back again
    await visit.evaluate(() => (window.same = true))
    await visit.evaluate(() => (location.hash = 'elsewhere'))
    await visit.waitForTimeout(300)
    await visit.goBack()
    await visit.waitForTimeout(500)
    expect(await visit.evaluate(() => window.same), `${address}: Back loaded the page again`).toBe(true)
    expect(problems, address).toEqual([])
    await visit.close()
  }
  expect(site.missing).toEqual([])

  const lost = await context.newPage()
  const errors = []
  lost.on('pageerror', (e) => errors.push(e.message))
  const answer = await lost.goto(`${site.url}/no-such-page`, { waitUntil: 'networkidle' })
  expect(answer.status()).toBe(404)
  await expect(lost.locator('body')).toContainText('This page could not be found')
  expect(errors).toEqual([])
  expect(site.missing).toEqual(['no-such-page'])
  await context.close()
  site.close()
})

test('the résumé does not leave the browser, and the code for the zip is loaded on the press only', async ({ page, context, baseURL }) => {
  expect(packerFiles.length).toBeGreaterThan(0)
  const { name, email, image } = LINKED.basics
  const secrets = [name, ...name.split(' '), email, image, LINKED.work[0].name].flatMap((v) => [v, encodeURIComponent(v), Buffer.from(v).toString('base64').replace(/=+$/, '')]).map((v) => v.toLowerCase())
  const sent = []
  context.on('request', (r) => /^https?:/.test(r.url()) && sent.push({ method: r.method(), url: r.url(), all: `${r.url()} ${r.postDataBuffer()?.toString('utf8') || ''} ${JSON.stringify(r.headers())}`.toLowerCase() }))
  page.on('websocket', (w) => sent.push({ method: 'websocket', url: w.url(), all: '' }))
  const asked = (file) => sent.some((r) => r.url.endsWith(file))

  await give(page, LINKED)
  await page.goto(`/designs/${slugs[0]}`, { waitUntil: 'networkidle' })
  await expect(button(page)).toBeEnabled()
  await expect(card(page)).toContainText('Your photo is a link')
  expect(packerFiles.filter(asked), 'loaded before the press').toEqual([])
  const before = sent.length
  const [file] = await Promise.all([page.waitForEvent('download'), button(page).click()])
  const files = unzip(fs.readFileSync(await file.path()))
  expect(packerFiles.every(asked), 'the requests of the press are seen').toBe(true)
  expect(sent.length).toBeGreaterThan(before + 5)
  expect(sent.filter((r) => r.method !== 'GET' || new URL(r.url).origin !== new URL(baseURL).origin).map((r) => `${r.method} ${r.url}`)).toEqual([])
  expect(sent.filter((r) => secrets.some((v) => r.all.includes(v))).map((r) => r.url)).toEqual([])

  // the page says that all of the résumé is in the site, and it is, with the photo's address
  const { resume } = parts(files.get('index.html').toString('utf8'))
  expect(resume.basics).toMatchObject({ name, email, image })
})

test('the rule for browsers to keep files is the one the gallery has', async ({ page }) => {
  await give(page, FULL)
  const rules = (text) => text.split('\n').filter((line) => line.trim() && !line.startsWith('#'))
  const files = await download(page, slugs[0])
  expect(rules(files.get('_headers').toString('utf8'))).toEqual(rules(fs.readFileSync(path.join(root, 'public/_headers'), 'utf8')))
})

for (const [size, s] of Object.entries(SIZES)) {
  test.describe(`the card, ${size}`, () => {
    test.use(sized(s))

    test('says what to do first, then names the person, then says how to go on', async ({ page }) => {
      const problems = watch(page)
      await page.goto(`/designs/${slugs[0]}`, { waitUntil: 'networkidle' })
      await expect(button(page)).toBeDisabled()
      await expect(card(page)).toContainText('First add your résumé')
      await expect(card(page).getByRole('link', { name: 'the home page' })).toHaveAttribute('href', '/')

      await give(page, FULL)
      await page.goto(`/designs/${slugs[0]}`, { waitUntil: 'networkidle' })
      await expect(card(page)).toContainText(`with the résumé of ${FULL.basics.name}`)
      await expect(card(page)).toContainText('Your whole résumé goes into the site’s code')
      const status = card(page).getByRole('status')
      await expect(status).toBeEmpty()
      await Promise.all([page.waitForEvent('download'), button(page).click()])
      await expect(status).toContainText(new RegExp(`Done: my-portfolio-${slugs[0]}\\.zip, .* MB, \\d+ files`))
      await expect(card(page).getByRole('listitem')).toHaveCount(4)
      await expect(card(page).getByRole('link', { name: 'app.netlify.com/drop' })).toHaveAttribute('href', 'https://app.netlify.com/drop')
      expect(await sideways(page)).toBeLessThanOrEqual(1)
      expect(problems).toEqual([])
    })
  })
}

test('a zip that cannot be made says so, and the button works again', async ({ page }) => {
  await give(page, FULL)
  await page.goto(`/designs/${slugs[0]}`)
  await page.route('**/404.html', (route) => route.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><title>Another page</title>' }))
  await button(page).click()
  const status = card(page).getByRole('status')
  await expect(status).toContainText('The zip could not be made.')
  await expect(status).toContainText('/404.html is not the page that was expected')
  await page.unroute('**/404.html')
  await Promise.all([page.waitForEvent('download'), button(page).click()])
  await expect(status).toContainText('Done:')
})

test('removing the résumé in another tab switches the button off', async ({ page, context }) => {
  await give(page, FULL)
  await page.goto(`/designs/${slugs[0]}`)
  await expect(button(page)).toBeEnabled()
  const other = await context.newPage()
  await other.goto('/')
  await other.getByRole('button', { name: 'Remove résumé' }).click()
  await expect(button(page)).toBeDisabled()
  await expect(card(page)).not.toContainText(FULL.basics.name)
})
