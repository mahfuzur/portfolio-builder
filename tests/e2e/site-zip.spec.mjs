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

const { name: SAMPLE, email: SAMPLE_EMAIL } = JSON.parse(fs.readFileSync(path.join(root, 'content/resume.json'), 'utf8')).basics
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

// zlib.crc32 came with Node 20.15 and 22.2; the project allows 20.9, so the sum is worked out here where it is missing
const SUMS = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n >>> 0
})
const slowSum = (bytes) => {
  let c = 0xffffffff
  for (const b of bytes) c = SUMS[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const sum = zlib.crc32 || slowSum

// Reads a zip by its index, the way unzip does: Map of path -> Buffer. Checks what an unzip program checks: that every
// entry says the same as its line in the index, and that its bytes add up to the sum written there.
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
    expect(sum(bytes), `the sum of ${name}`).toBe(zip.readUInt32LE(at + 16))
    expect(zip.readUInt32LE(entry)).toBe(0x04034b50)
    // version, flags, method, time, day, sum, sizes and the length of the name
    expect(zip.toString('hex', entry + 4, entry + 28), `the entry of ${name}`).toBe(zip.toString('hex', at + 6, at + 30))
    expect(zip.toString('utf8', entry + 30, entry + 30 + names)).toBe(name)
    expect(files.has(name), `${name} is there twice`).toBe(false)
    files.set(name, bytes)
    at += 46 + names + extra + note
  }
  expect(at, 'the index ends where the end record begins').toBe(end)
  return files
}

async function download(page, slug) {
  await page.goto(`/designs/${slug}`)
  const [file] = await Promise.all([page.waitForEvent('download'), button(page).click()])
  expect(file.suggestedFilename()).toBe(`my-portfolio-${slug}.zip`)
  return unzip(fs.readFileSync(await file.path()))
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' }

// A host of its own for the files of one zip, on a free port, so nothing the gallery keeps is there
async function host(files) {
  const missing = []
  const asked = []
  const server = http.createServer((req, res) => {
    const name = decodeURIComponent(new URL(req.url, 'http://x').pathname).slice(1) || 'index.html'
    asked.push(name)
    const found = files.has(name)
    if (!found) missing.push(name)
    res.writeHead(found ? 200 : 404, { 'content-type': TYPES[path.extname(found ? name : '404.html')] || 'application/octet-stream' })
    res.end(files.get(found ? name : '404.html'))
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  return { url: `http://127.0.0.1:${server.address().port}`, asked, missing, close: () => server.close() }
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
// How far apart the numbers in two texts are at most, or Infinity when anything but a number differs
const NUMBER = /-?\d+(?:\.\d+)?(?:e-?\d+)?/g
const apart = (a, b) => {
  if (a === b) return 0
  if (a.replace(NUMBER, '#') !== b.replace(NUMBER, '#')) return Infinity
  const [x, y] = [a.match(NUMBER), b.match(NUMBER)]
  return x.reduce((most, n, i) => (n === y[i] ? most : Math.max(most, Math.abs(n - y[i]))), 0)
}
// Node and a browser round some sines differently. That may move a point of a drawn line (the d of a path) by one step
// of the last digit a design writes, 0.1 of a pixel, and any other number by next to nothing.
const PATH = /(?<=<path\b[^>]*? d=")[^"]*/g
const compare = (mine, theirs) => ({ lines: apart((mine.match(PATH) || []).join('\n'), (theirs.match(PATH) || []).join('\n')), rest: apart(mine.replace(PATH, ''), theirs.replace(PATH, '')) })
// Designs whose lines are known to differ by more. Everything but the lines is still compared.
// weather-map draws finer lines when it finds itself in a browser (designs/weather-map/Chart.jsx). assembly-manual
// leaves out points that lie on a straight line, and the rounding decides about a few of them. open-city-map draws a
// few of its 601 blocks differently.
const OTHER_LINES = { chromium: ['assembly-manual', 'weather-map'], webkit: ['open-city-map', 'weather-map'] }

test('there are designs to pack', () => expect(slugs.length).toBeGreaterThan(0))

for (const slug of slugs) {
  test(`the zip of ${slug} is the visitor's own site`, async ({ page, browser }, info) => {
    const { name } = FULL.basics
    await give(page, FULL)
    const files = await download(page, slug)
    const html = files.get('index.html').toString('utf8')
    info.annotations.push({ type: 'files', description: String(files.size) }, { type: 'bytes', description: String([...files.values()].reduce((n, b) => n + b.length, 0)) })

    // beside Next's own files there is nothing but these: no resume.json, no list of designs, no page of the gallery
    const build = html.match(/"buildId":"([^"]+)"/)[1]
    expect([...files.keys()].filter((f) => !f.startsWith('_next/static/')).sort()).toEqual(['404.html', '_headers', 'favicon.svg', 'index.html', `_next/data/${build}/demo/${slug}.json`, `_next/data/${build}/index.json`].sort())
    // the code that made the zip is not in it, and neither is any page of the gallery
    for (const [file, bytes] of files) if (/\.(js|html)$/.test(file)) for (const mark of [...PACKER, 'Portfolio Builder']) expect(bytes.includes(mark), `${file} holds "${mark}"`).toBe(false)
    expect(html).not.toContain('tryon')
    // nothing of the sample person is left anywhere, also not in the data or the head
    for (const [file, bytes] of files) if (/\.(html|json)$/.test(file)) for (const mark of [SAMPLE, SAMPLE_EMAIL]) expect(bytes.toString('utf8').toLowerCase().includes(mark.toLowerCase()), `${file} holds "${mark}"`).toBe(false)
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
      // the one message that is known and written down for this design's demo is let through, and nothing else
      const known = /ResizeObserver loop/.test(KNOWN[`${info.project.name}/desktop/${slug}`])
      expect([...new Set(problems)].filter((p) => !(known && p === 'page error: ResizeObserver loop completed with undelivered notifications.'))).toEqual([])
      expect(site.missing).toEqual([])
      await clean.close()
    } finally {
      site.close()
    }

    if (!process.env.SITES) return
    // a missing file fails here
    const [mine, theirs] = [parts(html), parts(fs.readFileSync(path.join(process.env.SITES, slug, 'index.html'), 'utf8'))]
    const { lines, rest } = compare(mine.body, theirs.body)
    info.annotations.push({ type: 'build:site', description: mine.body === theirs.body ? 'same HTML' : `lines ${lines} apart, the rest ${rest}` })
    expect({ ...mine, body: '' }).toEqual({ ...theirs, body: '' })
    expect(rest, 'the HTML differs from the one build:site makes').toBeLessThan(1e-6)
    if (!OTHER_LINES[info.project.name]?.includes(slug)) expect(lines, 'the drawn lines differ from the ones build:site makes').toBeLessThan(0.11)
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

// After some ways of going back Next's router opens the page anew and asks for the page's data as a file. Without that
// file it loads the whole page again, or stops with an error.
const BACK = {
  'dense-spec-sheet': async (visit, wait) => {
    // the design writes the filter into the address
    await visit.locator('input[type="checkbox"]').first().click({ force: true })
    await expect.poll(() => visit.evaluate(() => location.search)).not.toBe('')
    await visit.locator('a[href="#notes"]').first().evaluate((a) => a.click())
    await wait()
    await visit.evaluate(() => history.back())
    await wait()
  },
  console: async (visit, wait) => {
    for (const step of ['#a', 'back', 'forward', 'back', '#b', 'back']) {
      await visit.evaluate((s) => (s[0] === '#' ? void (location.hash = s) : history[s]()), step)
      await wait()
    }
  },
}
for (const [slug, act] of Object.entries(BACK)) {
  test(`going back in the site of ${slug} never loads the page again`, async ({ page, browser }) => {
    test.skip(!built.includes(slug), `${slug} is not in this build: add it to ONLY`)
    await give(page, FULL)
    const site = await host(await download(page, slug))
    const context = await browser.newContext()
    const visit = await context.newPage()
    const problems = watch(visit)
    await visit.goto(site.url, { waitUntil: 'networkidle' })
    await visit.evaluate(() => (window.same = true))
    await act(visit, () => visit.waitForTimeout(700))
    // Next only wants the head of index.json. Chromium calls that request broken off although it was answered, on a site
    // made by build:site too. Were the file not there, `missing` would say so.
    const real = problems.filter((p) => !/^failed to load \/_next\/data\/[^/]+\/index\.json$/.test(p))
    expect({ missing: site.missing, problems: real, loadedAgain: !(await visit.evaluate(() => window.same)) }).toEqual({ missing: [], problems: [], loadedAgain: false })
    // it did ask for the data, so this went the way that needs the file
    expect(site.asked.filter((f) => f.startsWith('_next/data/')).length).toBeGreaterThan(0)
    await expectPerson(visit, FULL.basics.name)
    await context.close()
    site.close()
  })
}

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
      await expect(card(page).getByRole('listitem')).toHaveCount(5)
      await expect(card(page)).toContainText('Do this on a computer')
      await expect(card(page).getByRole('listitem').nth(3)).toContainText('Check that your site is public')
      await expect(card(page).getByRole('link', { name: 'app.netlify.com/drop' })).toHaveAttribute('href', 'https://app.netlify.com/drop')
      expect(await sideways(page)).toBeLessThanOrEqual(1)
      expect(problems).toEqual([])
    })
  })
}

test('a photo that is only a file name is left out, and the card says so', async ({ page }) => {
  const me = structuredClone(LINKED)
  me.basics.image = 'me.jpg'
  await give(page, me)
  const files = await download(page, slugs[0])
  await expect(card(page)).toContainText('Your photo is left out')
  await expect(card(page)).not.toContainText('Your photo is a link')
  const html = files.get('index.html').toString('utf8')
  expect(html).not.toContain('me.jpg')
  expect(parts(html).resume.basics).toMatchObject({ name: me.basics.name, email: me.basics.email, image: '' })

  // one that is written into the file goes along
  me.basics.image = 'data:image/png;base64,iVBORw0KGgo='
  await page.evaluate(() => localStorage.clear())
  await give(page, me)
  const whole = await download(page, slugs[0])
  await expect(card(page)).not.toContainText('Your photo')
  expect(parts(whole.get('index.html').toString('utf8')).resume.basics.image).toBe(me.basics.image)
})

test('no zip is made when the gallery was updated after the page was opened', async ({ page }) => {
  await give(page, FULL)
  await page.goto(`/designs/${slugs[0]}`)
  await page.route(`**/demo/${slugs[0]}`, async (route) => {
    const answer = await route.fetch()
    await route.fulfill({ response: answer, body: (await answer.text()).replace(/"buildId":"[^"]+"/, '"buildId":"a-later-one"') })
  })
  await button(page).click()
  const status = card(page).getByRole('status')
  await expect(status).toContainText('Reload this page and try again')
  await expect(status).toContainText('the gallery was updated after this page was opened')
})

// A host may add things of its own to every page it hands out. The first and the last are what Netlify added to the
// gallery's own pages in December 2026: a comment after the first tag of the head, and the script of its badge after
// the end of the page. The one in the middle is where other hosts put a script that counts visits.
const ADDED = {
  head: '\n<!-- This site is hosted on a host. Anyone can deploy a site\n     like this one: https://host.example/new -->',
  body: '<script defer src="https://static.host.example/beacon.min.js" data-site="0000"></script>',
  end: '<script async src="/.host/scripts/badge?variant=public" data-site-id="0000" data-account-tier="free"></script>\n',
}
const withAdded = (html) => html.replace(/(<head><meta charSet="utf-8"[^>]*>)/, `$1${ADDED.head}`).replace('</body>', `${ADDED.body}</body>`) + ADDED.end

test('what a host adds to the pages it hands out stays out of the zip', async ({ page }) => {
  const slug = slugs[0]
  await give(page, FULL)
  const plainly = await download(page, slug)
  // the zip's 404 page is the build's own file, so there is something to compare with
  expect(plainly.get('404.html').equals(fs.readFileSync(path.join(out, '404.html')))).toBe(true)

  const changed = new Set()
  await page.route(/\/(demo\/[^/.]+|404\.html)$/, async (route) => {
    const answer = await route.fetch()
    const html = withAdded(await answer.text())
    for (const part of Object.values(ADDED)) expect(html).toContain(part)
    changed.add(new URL(route.request().url()).pathname)
    await route.fulfill({ response: answer, body: html })
  })
  const files = await download(page, slug)
  expect([...changed].sort()).toEqual(['/404.html', `/demo/${slug}`])
  expect([...files.keys()].sort()).toEqual([...plainly.keys()].sort())
  for (const name of ['index.html', '404.html']) expect(files.get(name).toString('utf8'), name).toBe(plainly.get(name).toString('utf8'))
})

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
