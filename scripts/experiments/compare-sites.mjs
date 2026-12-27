// EXPERIMENT (needs the owner): not part of the product yet
// Is a packed site the same as the site `npm run build:site` makes? Both must hold the same design and résumé.
//
//   RESUME=<file> DESIGN=<slug> npm run build:site, then copy out/ somewhere
//   node scripts/experiments/compare-sites.mjs --packed <folder> --built <folder> [--shots <folder>] [--browser webkit]
//
// Prints one JSON object. Pictures: the built site is taken twice, so that what moves by itself in a design
// ("noise") is not blamed on the packed one. Exit code 1 when the packed site differs or reports a problem.
import fs from 'node:fs'
import path from 'node:path'
import { launch, options, root, serve } from './serve.mjs'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const part = (html, pattern) => html.match(pattern)?.[1] ?? null
const read = (dir) => {
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
  return {
    body: part(html, /<body>(.*)<script id="__NEXT_DATA__"/s),
    title: part(html, /<title[^>]*>(.*?)<\/title>/s),
    description: part(html, /<meta name="description" content="([^"]*)"/),
    resume: JSON.stringify(JSON.parse(part(html, /<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/s)).props.pageProps.resume),
  }
}

// Opens one address of a site and lists what goes wrong. `kept` says whether React took over the HTML it was given:
// after a mismatch React throws that HTML away and draws the page again.
async function visit(browser, dir, address, { reduced = false, act } = {}) {
  const site = await serve(dir)
  const context = await browser.newContext({ viewport: { width: 1280, height: 960 }, reducedMotion: reduced ? 'reduce' : 'no-preference' })
  const page = await context.newPage()
  const problems = []
  page.on('pageerror', (e) => problems.push(`page error: ${e.message.slice(0, 300)}`))
  page.on('console', (m) => m.type() === 'error' && problems.push(`console error: ${m.text().slice(0, 300)}`))
  await page.addInitScript(() => {
    // 'interactive' comes after the HTML is read and before the deferred scripts start
    document.addEventListener('readystatechange', () => document.readyState === 'interactive' && (window.__first = document.querySelector('#__next > *')))
  })
  try {
    await page.goto(site.url + address, { waitUntil: 'networkidle', timeout: 60000 })
    await wait(3000)
    const seen = await page.evaluate(() => ({ kept: Boolean(window.__first?.isConnected), text: document.getElementById('__next').innerText, title: document.title, path: location.pathname + location.search + location.hash }))
    const shot = act ? null : await page.screenshot()
    const acted = act ? await act(page) : null
    return { ...seen, shot, acted, problems: [...problems, ...site.missing.map((m) => `not in the site: ${m}`)] }
  } finally {
    await context.close()
    site.close()
  }
}

async function withoutScripts(browser, dir) {
  const site = await serve(dir)
  const context = await browser.newContext({ viewport: { width: 1280, height: 960 }, javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto(site.url, { waitUntil: 'load' })
  const seen = { text: await page.locator('body').innerText(), shot: await page.screenshot() }
  await context.close()
  site.close()
  return seen
}

// How many of the picture's dots differ visibly, in percent
async function apart(browser, a, b) {
  const page = await browser.newPage()
  const share = await page.evaluate(
    async ([a, b]) => {
      const dots = async (src) => {
        const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${src}`)).blob())
        const c = new OffscreenCanvas(img.width, img.height).getContext('2d')
        c.drawImage(img, 0, 0)
        return c.getImageData(0, 0, img.width, img.height).data
      }
      const [x, y] = [await dots(a), await dots(b)]
      let n = 0
      for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) > 8 || Math.abs(x[i + 1] - y[i + 1]) > 8 || Math.abs(x[i + 2] - y[i + 2]) > 8) n++
      return (400 * n) / x.length
    },
    [a.toString('base64'), b.toString('base64')],
  )
  await page.close()
  return Number(share.toFixed(3))
}

// Down the whole page, so that code and pictures that load late are asked for; then a link within the page, and back
async function useIt(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 700) {
      window.scrollTo(0, y)
      await new Promise((r) => setTimeout(r, 120))
    }
    window.scrollTo(0, 0)
  })
  await wait(1000)
  const before = await page.evaluate(() => ((window.__same = true), history.length))
  const link = await page.evaluate(() => {
    const a = [...document.querySelectorAll('#__next a[href^="#"]')].find((a) => a.getAttribute('href').length > 1 && a.checkVisibility())
    a?.click()
    return a?.getAttribute('href') ?? null
  })
  await wait(700)
  const [after, now] = await page.evaluate(() => [location.hash, history.length])
  // some designs replace the address instead of adding to the history; Back would then leave the page
  if (now > before) await page.evaluate(() => history.back())
  await wait(1200)
  return { link, after, back: await page.evaluate(() => location.pathname + location.hash), reloaded: !(await page.evaluate(() => window.__same)) }
}

export async function compare({ browser, packed, built, shots, name = 'site' }) {
  const [p, b] = [read(packed), read(built)]
  const out = { name, html: { body: p.body === b.body, title: p.title === b.title, description: p.description === b.description, resume: p.resume === b.resume } }
  const [quietP, quietB, again] = [await withoutScripts(browser, packed), await withoutScripts(browser, built), await withoutScripts(browser, built)]
  out.withoutScripts = { same: quietP.text === quietB.text, characters: quietP.text.trim().length, differs: await apart(browser, quietP.shot, quietB.shot), noise: await apart(browser, quietB.shot, again.shot) }
  if (shots) for (const [who, v] of [['built', quietB], ['packed', quietP]]) {
    fs.mkdirSync(shots, { recursive: true })
    fs.writeFileSync(path.join(shots, `${name}-noscript-${who}.png`), v.shot)
  }
  out.pictures = {}
  out.problems = []
  out.builtProblems = []
  for (const reduced of [true, false]) {
    const [one, two, mine] = [await visit(browser, built, '/', { reduced }), await visit(browser, built, '/', { reduced }), await visit(browser, packed, '/', { reduced })]
    const mode = reduced ? 'still' : 'moving'
    out.pictures[mode] = { differs: await apart(browser, one.shot, mine.shot), noise: await apart(browser, one.shot, two.shot) }
    if (reduced) out.text = { same: mine.text === one.text, noise: two.text !== one.text }
    out.kept = (out.kept ?? true) && mine.kept
    out.problems.push(...mine.problems)
    out.builtProblems.push(...one.problems)
    if (shots) for (const [who, v] of [['built', one], ['packed', mine]]) fs.writeFileSync(path.join(shots, `${name}-${mode}-${who}.png`), v.shot)
  }
  // addresses that make Next's router look at the page's name
  for (const address of ['/?from=test', '/#nothing-here', '/?from=test#nothing-here']) {
    const [mine, theirs] = [await visit(browser, packed, address, { act: async () => null }), await visit(browser, built, address, { act: async () => null })]
    out.problems.push(...mine.problems.map((x) => `${address}: ${x}`))
    out.builtProblems.push(...theirs.problems.map((x) => `${address}: ${x}`))
    if (mine.path !== theirs.path) out.problems.push(`${address}: ends at ${mine.path}, the built site at ${theirs.path}`)
  }
  const [mine, theirs] = [await visit(browser, packed, '/', { act: useIt }), await visit(browser, built, '/', { act: useIt })]
  out.used = mine.acted
  out.problems.push(...mine.problems)
  out.builtProblems.push(...theirs.problems)
  if (JSON.stringify(mine.acted) !== JSON.stringify(theirs.acted)) out.problems.push(`used the same way, the built site gives ${JSON.stringify(theirs.acted)}`)
  out.problems = [...new Set(out.problems)]
  out.builtProblems = [...new Set(out.builtProblems)]
  out.same = Object.values(out.html).every(Boolean) && out.withoutScripts.same && out.kept && !out.problems.length && (out.text.same || out.text.noise)
  return out
}

// Proves that the checks above can fail: the built site with another name in its data must be caught.
export async function control(browser, built, scratch) {
  fs.rmSync(scratch, { recursive: true, force: true })
  // the real folder, never a link to it: the copy is changed below
  fs.cpSync(fs.realpathSync(built), scratch, { recursive: true })
  const file = path.join(scratch, 'index.html')
  const html = fs.readFileSync(file, 'utf8')
  fs.writeFileSync(file, html.replace(/("basics":\{"name":")[^"]*/, '$1Someone Else'))
  const v = await visit(browser, scratch, '/')
  return { kept: v.kept, problems: v.problems }
}

async function main() {
  const o = options(process.argv.slice(2))
  if (typeof o.packed !== 'string' || typeof o.built !== 'string') throw new Error('Usage: node scripts/experiments/compare-sites.mjs --packed <folder> --built <folder> [--shots <folder>] [--browser webkit]')
  const browser = await launch(o.browser)
  try {
    const result = await compare({ browser, packed: o.packed, built: o.built, shots: o.shots, name: path.basename(path.resolve(o.packed)) })
    console.log(JSON.stringify(result, null, 2))
    if (!result.same) process.exitCode = 1
  } finally {
    await browser.close()
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.join(root, 'scripts/experiments/compare-sites.mjs'))
  main().catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
