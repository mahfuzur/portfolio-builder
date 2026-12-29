// "Try with your résumé": the control on the gallery, the demos drawn with the visitor's résumé, and the promise
// that the résumé never leaves the browser.
//   TRYON=all npx playwright test tryon      tries every demo in out/, not only the picks below
import fs from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { SIZES, root, sized, watch } from './helpers.mjs'

const KEY = 'portfolio-builder:resume'
const SAMPLE = 'Linnea Okafor'
const fixture = (name) => fs.readFileSync(path.join(root, 'tests/fixtures', `${name}.json`), 'utf8')
const nameIn = (text) => JSON.parse(text).basics.name

// different families: a terminal, a slate, a 3D island, and designs that prepare their first look with a script
const PICKS = ['console', 'blackboard', 'dense-spec-sheet', 'island-realm', 'crossword-page', 'transit-map', 'trophy-shelf', 'sketchbook', 'contact-sheet', 'phone-home-screen', 'plain-text', 'kanban-board', 'bento-grid']
const out = path.join(root, 'out/demo')
const built = fs.existsSync(out) ? fs.readdirSync(out).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)) : []
const slugs = built.filter((slug) => process.env.TRYON === 'all' || PICKS.includes(slug)).sort()

const keep = (page, text) => page.addInitScript(([key, value]) => localStorage.setItem(key, value), [KEY, text])
const stored = (page) => page.evaluate((key) => localStorage.getItem(key), KEY)
// letters only, so a name set in capitals, in columns or letter by letter is still found
const plain = (text) => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
// everything the design holds, seen or only read aloud, without its scripts and styles
const words = (page) =>
  page.evaluate(() => {
    const copy = document.getElementById('tryon-stage').cloneNode(true)
    for (const el of copy.querySelectorAll('script, style')) el.remove()
    const labels = [...copy.querySelectorAll('[aria-label], [alt]')].map((el) => `${el.getAttribute('aria-label') || ''} ${el.getAttribute('alt') || ''}`)
    return `${copy.textContent} ${labels.join(' ')}`
  })

// notes every frame in which the sample person can be read on the page or in its title
const watchForSample = (page) =>
  page.addInitScript((sample) => {
    window.sampleSeen = []
    const look = () => {
      if (document.title.includes(sample)) window.sampleSeen.push('title')
      if (document.body?.innerText.toLowerCase().includes(sample.toLowerCase())) window.sampleSeen.push('page')
      requestAnimationFrame(look)
    }
    requestAnimationFrame(look)
  }, SAMPLE)

const openWindow = async (page) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Try with your résumé' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
}
const control = (page) => page.getByRole('complementary', { name: 'Try with your résumé' })
const box = (page) => page.getByLabel(/^Drop your résumé file/)
const paste = async (page, text) => {
  await box(page).fill(text)
  await page.getByRole('button', { name: 'Show the demos with it' }).click()
}
const dropFiles = async (page, files) => {
  const data = await page.evaluateHandle((list) => {
    const dt = new DataTransfer()
    for (const [name, text] of list) dt.items.add(new File([text], name))
    return dt
  }, files)
  await box(page).dispatchEvent('dragover', { dataTransfer: data })
  await box(page).dispatchEvent('drop', { dataTransfer: data })
}

test('there are demos to try', () => expect(slugs.length).toBeGreaterThan(0))

for (const which of ['minimal', 'right-to-left-long']) {
  for (const slug of slugs) {
    test(`demo ${slug} shows the visitor's résumé (${which})`, async ({ page }) => {
      const text = fixture(which)
      const problems = watch(page)
      await watchForSample(page)
      await keep(page, text)
      await page.goto(`/demo/${slug}`, { waitUntil: 'networkidle', timeout: 60000 })
      await expect(page).toHaveTitle(new RegExp(nameIn(text)))
      await page.waitForTimeout(1500)
      const held = plain(await words(page))
      // word by word: a reference work puts the family name first
      for (const word of nameIn(text).split(' ')) expect(held).toContain(plain(word))
      for (const word of SAMPLE.split(' ')) expect(held).not.toContain(plain(word))
      expect(await page.evaluate(() => window.sampleSeen), 'the sample person was on screen').toEqual([])
      expect(await page.locator('meta[name="viewport"]').count()).toBe(1)
      expect(await page.evaluate(() => location.search), 'the address holds something a reload would send').toBe('')
      expect([...new Set(problems)]).toEqual([])
    })
  }
}

test("a design's own opening script runs again for the visitor's résumé", async ({ page }) => {
  test.skip(!slugs.includes('transit-map'), 'transit-map is not in this build')
  // that script finds its place in the page through document.currentScript, and nothing else on the page asks for it by then
  await page.addInitScript(() => {
    const { get } = Object.getOwnPropertyDescriptor(Document.prototype, 'currentScript')
    window.placed = []
    Object.defineProperty(document, 'currentScript', {
      get() {
        const el = get.call(document)
        if (el?.closest('#tryon-stage')) window.placed.push(document.getElementById('tryon-wait') ? 'built' : 'fresh')
        return el
      },
    })
  })
  await keep(page, fixture('minimal'))
  await page.goto('/demo/transit-map')
  await expect(page).toHaveTitle(new RegExp(nameIn(fixture('minimal'))))
  expect(await page.evaluate(() => window.placed)).toEqual(['built', 'fresh'])
})

test('a design is drawn once the fonts for the résumé are there', async ({ page }) => {
  test.skip(!slugs.includes('phone-home-screen'), 'phone-home-screen is not in this build')
  await page.route('**/*.woff2', async (route) => {
    await new Promise((done) => setTimeout(done, 300))
    await route.continue()
  })
  // the moment the design is drawn is the moment the page stops being hidden
  await page.addInitScript(() => {
    const { remove } = Element.prototype
    Element.prototype.remove = function () {
      if (this.id === 'tryon-wait') window.arabicAtStart = [...document.fonts].some((f) => /arabic/i.test(f.family) && f.status === 'loaded')
      return remove.call(this)
    }
  })
  await keep(page, fixture('right-to-left-long'))
  await page.goto('/demo/phone-home-screen')
  await expect(page).toHaveTitle(new RegExp(nameIn(fixture('right-to-left-long'))))
  expect(await page.evaluate(() => window.arabicAtStart)).toBe(true)
})

test('with nothing kept, a demo shows the sample person', async ({ page }) => {
  const problems = watch(page)
  await page.goto('/demo/console', { waitUntil: 'networkidle' })
  await expect(page).toHaveTitle(new RegExp(SAMPLE))
  expect(plain(await words(page))).toContain(plain(SAMPLE))
  expect(problems).toEqual([])
})

test('a kept résumé that is no longer valid leaves the sample person', async ({ page }) => {
  const problems = watch(page)
  await keep(page, fixture('broken'))
  await page.goto('/demo/console', { waitUntil: 'networkidle' })
  await expect(page).toHaveTitle(new RegExp(SAMPLE))
  await expect(page.locator('#tryon-stage > *').first()).toBeVisible()
  expect(problems).toEqual([])
})

test('when the page scripts do not load, the built page is shown', async ({ page }) => {
  await keep(page, fixture('minimal'))
  await page.route('**/_next/static/**/*.js', (route) => route.abort())
  await page.goto('/demo/console')
  await expect(page).toHaveTitle(new RegExp(SAMPLE))
  await expect(page.locator('#tryon-stage > *').first()).toBeVisible()
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  test('a demo shows the sample person', async ({ page }) => {
    await page.goto('/demo/console')
    await expect(page).toHaveTitle(new RegExp(SAMPLE))
    await expect(page.locator('#tryon-stage')).toContainText(SAMPLE)
  })
})

for (const [size, s] of Object.entries(SIZES)) {
  test.describe(`control, ${size}`, () => {
    test.use(sized(s))

    test('paste, look, remove', async ({ page }) => {
      const problems = watch(page)
      const text = fixture('minimal')
      await openWindow(page)
      await paste(page, text)
      await expect(page.getByRole('dialog')).toBeHidden()
      const strip = control(page)
      await expect(strip).toContainText(nameIn(text))
      expect(await stored(page)).toBe(text)

      // the frame on a design's page follows, there and then
      await page.goto('/designs/console')
      const framed = page.frameLocator('iframe[src="/demo/console"]').locator('#tryon-stage')
      await expect(framed).toContainText(nameIn(text))

      await page.goto('/')
      await strip.getByRole('button', { name: 'Remove résumé' }).click()
      await expect(strip.getByRole('button', { name: 'Try with your résumé' })).toBeVisible()
      expect(await stored(page)).toBeNull()
      await page.goto('/demo/console')
      await expect(page).toHaveTitle(new RegExp(SAMPLE))
      expect(problems).toEqual([])
    })

    test('the window fits', async ({ page }) => {
      await openWindow(page)
      const { x, width } = await page.getByRole('dialog').boundingBox()
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x + width).toBeLessThanOrEqual(s.viewport.width)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    })
  })
}

test('an open demo is drawn again when the résumé changes in another tab', async ({ page, context }) => {
  const problems = watch(page)
  await page.goto('/demo/console', { waitUntil: 'networkidle' })
  const other = await context.newPage()
  await openWindow(other)
  await paste(other, fixture('minimal'))
  await expect(page).toHaveTitle(new RegExp(nameIn(fixture('minimal'))))
  await other.getByRole('button', { name: 'Remove résumé' }).click()
  await expect(page).toHaveTitle(new RegExp(SAMPLE))
  expect(plain(await words(page))).not.toContain(plain(nameIn(fixture('minimal'))))
  expect(problems).toEqual([])
})

test('removing the résumé also removes what designs kept for that person, and nothing else', async ({ page }) => {
  test.skip(!built.includes('bento-grid') || !built.includes('pulp-paperback'), 'bento-grid or pulp-paperback is not in this build: add both to ONLY')
  const name = nameIn(fixture('minimal'))
  const theirs = ['kanban-board:tobias-wrenfield-aldersgate', 'sticky-wall:tobias-wrenfield-aldersgate', `passport-stamps:${name}`, `letter-box:${name}`]
  // the sample person's, another program's, and the gallery's own
  const foreign = ['kanban-board:linnea-okafor', 'bento-grid:1', 'pulp-paperback:1', `otherapp:${name}`, 'session:tobias-wrenfield-aldersgate', name, 'tobias-wrenfield-aldersgate', 'portfolio-builder-theme'].sort()
  const keys = () => page.evaluate(() => Object.keys(localStorage).sort())
  await openWindow(page)
  await paste(page, fixture('minimal'))
  await expect(control(page)).toContainText(name)
  await page.evaluate((list) => list.forEach((key) => localStorage.setItem(key, 'dark')), [...theirs, ...foreign])

  // two designs name their keys with a sum, so they are made to write them
  await page.goto('/demo/pulp-paperback', { waitUntil: 'networkidle' })
  await page.locator('[data-slip="large"]').click()
  await expect.poll(async () => (await keys()).some((k) => /^pulp-paperback:.+:large$/.test(k))).toBe(true)
  await page.goto('/demo/bento-grid', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: /^RESIZE/i }).first().click()
  await expect.poll(async () => (await keys()).filter((k) => k.startsWith('bento-grid:')).length).toBe(2)

  await page.goto('/', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Remove résumé' }).click()
  await expect.poll(keys).toEqual(foreign)
})

test('a dropped file is used', async ({ page }) => {
  await openWindow(page)
  await dropFiles(page, [['me.json', fixture('right-to-left-long')]])
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(control(page)).toContainText(nameIn(fixture('right-to-left-long')))
})

// The prompt's answer is the file in a code block with a list under it, and a person may paste all of it.
for (const [what, around] of [
  ['a code block and a list under it', (json) => `\`\`\`json\n${json}\n\`\`\`\n\n1. Left out until you say yes: your email {private}.\n2. "2014 -" was unclear.\n\nThe file is ready to use as it is.`],
  ['words around it and no code block', (json) => `Here is your file:\n\n${json}\n\nTell me which links may be public.`],
]) {
  test(`a chat app's whole answer is used: ${what}`, async ({ page }) => {
    const json = fixture('right-to-left-long')
    await openWindow(page)
    await paste(page, around(json))
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(control(page)).toContainText(nameIn(json))
    // only the file is kept, so the pages that read it back find JSON and nothing else
    expect(JSON.parse(await stored(page))).toEqual(JSON.parse(json))
    await page.reload({ waitUntil: 'networkidle' })
    await expect(control(page)).toContainText(nameIn(json))
  })
}

test('an answer whose code block is not a résumé is refused with its problems', async ({ page }) => {
  await openWindow(page)
  await paste(page, `\`\`\`json\n${fixture('broken')}\n\`\`\`\nThe file is ready.`)
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('basics.name is missing')
  expect(await stored(page)).toBeNull()
})

test('a design page says where the chat answer goes, and its link leads there', async ({ page }) => {
  await page.goto('/designs/console', { waitUntil: 'networkidle' })
  const note = page.locator('#use p', { hasText: 'Its first answer already holds the file.' })
  await expect(note).toContainText('Paste that answer into “Try with your résumé” on the home page')
  await note.getByRole('link', { name: 'the home page' }).click()
  await expect(control(page).getByRole('button', { name: 'Try with your résumé' })).toBeVisible()
})

test('a broken file is refused with its problems, and nothing is kept', async ({ page }) => {
  await openWindow(page)
  await dropFiles(page, [['broken.json', fixture('broken')]])
  const alert = page.getByRole('dialog').getByRole('alert')
  for (const problem of ['basics.name is missing', 'basics.url is "javascript:alert(1)"; a link must start with http:// or https://', 'work must be a list', 'projects[0].name is missing']) await expect(alert).toContainText(problem)
  await expect(box(page)).toBeFocused()
  expect(await stored(page)).toBeNull()

  await paste(page, 'Here is your JSON: {')
  await expect(alert).toContainText('this is not complete JSON')
  await dropFiles(page, [['cv.pdf', '%PDF']])
  await expect(alert).toContainText('cv.pdf is not a .json file')
  await dropFiles(page, [['a.json', '{}'], ['b.json', '{}']])
  await expect(alert).toContainText('one file at a time')
  expect(await stored(page)).toBeNull()
})

test('a file too large to keep says so', async ({ page }) => {
  await openWindow(page)
  const me = JSON.parse(fixture('minimal'))
  me.basics.image = `data:image/png;base64,${'A'.repeat(6 * 1024 * 1024)}`
  await dropFiles(page, [['me.json', JSON.stringify(me)]])
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('too large for the browser to keep; use a smaller photo')
  expect(await stored(page)).toBeNull()
})

test('a kept résumé that no longer passes the check is removed by the gallery', async ({ page }) => {
  await page.goto('/404')
  for (const text of [fixture('broken'), 'not JSON']) {
    await page.evaluate(([key, value]) => localStorage.setItem(key, value), [KEY, text])
    await page.goto('/', { waitUntil: 'networkidle' })
    await expect(control(page).getByRole('button', { name: 'Try with your résumé' })).toBeVisible()
    expect(await stored(page)).toBeNull()
  }
})

test('the keyboard alone is enough', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Safari leaves buttons out of the Tab order unless its user turns them on')
  await page.addInitScript(() => {
    window.focusRead = []
    addEventListener('focusin', (e) => e.target.tagName === 'P' && window.focusRead.push(e.target.textContent))
  })
  await page.goto('/', { waitUntil: 'networkidle' })
  const opener = page.getByRole('button', { name: 'Try with your résumé' })
  await opener.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(opener).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Close' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(box(page)).toBeFocused()
  await page.keyboard.insertText(fixture('minimal'))
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  const strip = control(page)
  await expect(strip.locator('p').first()).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(strip.getByRole('button', { name: 'Remove résumé' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(strip.locator('p').first()).toBeFocused()
  // what a screen reader was given each time: the words the line held at the moment it got the focus
  expect(await page.evaluate(() => window.focusRead)).toEqual([`The live demos show the résumé of ${nameIn(fixture('minimal'))}.`, 'See the live demos with your own details.'])
  expect(await stored(page)).toBeNull()
})

test('the prompt is copied, and a refusal leaves it selected', async ({ page }) => {
  const { CONVERT_PROMPT } = await import('../../lib/convert-prompt.mjs')
  expect(CONVERT_PROMPT).not.toMatch(/placeholder/i)
  for (const part of ['"basics"', '"work"', '"highlights"', '"extras"']) expect(CONVERT_PROMPT).toContain(part)
  await page.addInitScript(() => {
    window.refuse = false
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => (window.refuse ? Promise.reject(new Error('no')) : void (window.copied = text)) } })
  })
  await openWindow(page)
  const button = page.getByRole('button', { name: 'Copy the prompt' })
  await button.click()
  await expect(page.getByRole('status')).toHaveText('Copied.')
  expect(await page.evaluate(() => window.copied)).toBe(CONVERT_PROMPT)
  await page.evaluate(() => (window.refuse = true))
  await button.click()
  await expect(page.getByRole('status')).toContainText('did not allow copying')
  expect(await page.evaluate(() => document.activeElement.value.slice(document.activeElement.selectionStart, document.activeElement.selectionEnd))).toBe(CONVERT_PROMPT)
})

test('no request carries any part of the résumé', async ({ page, context, baseURL }) => {
  // contact-sheet is the design that would fetch a photo from the address in the résumé, so without it this proves little
  test.skip(!slugs.includes('contact-sheet'), 'contact-sheet is not in this build: add it to ONLY')
  test.setTimeout(240000)
  const me = JSON.parse(fixture('minimal'))
  Object.assign(me.basics, { email: 'tobias.private@example.com', image: 'https://photos.example.com/tobias-portrait.jpg', url: 'https://tobias.example.com' })
  const secrets = [me.basics.name, 'Tobias', 'Wrenfield', me.basics.email, 'tobias.private', me.basics.image, me.work[0].name].flatMap((v) => [v, encodeURIComponent(v), new URLSearchParams({ v }).toString().slice(2), Buffer.from(v).toString('base64').replace(/=+$/, '')]).map((v) => v.toLowerCase())
  const leaks = []
  const elsewhere = []
  let seen = 0
  context.on('request', (r) => {
    if (!/^https?:/.test(r.url())) return
    seen++
    if (new URL(r.url()).origin !== new URL(baseURL).origin) elsewhere.push(r.url())
    const sent = `${r.url()} ${r.postDataBuffer()?.toString('utf8') || ''} ${JSON.stringify(r.headers())}`.toLowerCase()
    if (secrets.some((v) => sent.includes(v))) leaks.push(r.url())
  })
  page.on('websocket', (w) => elsewhere.push(w.url()))

  await openWindow(page)
  await paste(page, JSON.stringify(me))
  await expect(control(page)).toContainText(me.basics.name)
  for (const slug of slugs.filter((x) => PICKS.includes(x))) {
    await page.goto(`/demo/${slug}`, { waitUntil: 'networkidle', timeout: 60000 })
    await expect(page).toHaveTitle(new RegExp(me.basics.name))
    await page.waitForTimeout(500)
  }
  await page.goto('/designs/console', { waitUntil: 'networkidle' })
  await expect(page.frameLocator('iframe').locator('#tryon-stage')).toContainText(me.basics.name)
  expect(seen).toBeGreaterThan(0)
  expect(leaks).toEqual([])
  expect(elsewhere).toEqual([])

  // the check itself works: a request that does carry the name is caught
  await page.evaluate((name) => fetch(`/?q=${encodeURIComponent(name)}`), me.basics.name)
  await expect.poll(() => leaks.length).toBe(1)
})

test('a choice made in a design does not put a word of the résumé in a request', async ({ page, context }) => {
  test.skip(!slugs.includes('dense-spec-sheet'), 'dense-spec-sheet is not in this build: add it to ONLY')
  const me = JSON.parse(fixture('minimal'))
  me.skills = [{ name: 'Baking', keywords: ['zebra-secret', 'rye'] }]
  me.work[0].highlights = ['Used zebra-secret every day']
  const sent = []
  context.on('request', (r) => sent.push(`${r.url()} ${r.headers().referer || ''}`))
  const problems = watch(page)
  await keep(page, JSON.stringify(me))
  await page.goto('/demo/dense-spec-sheet', { waitUntil: 'networkidle' })
  await expect(page).toHaveTitle(new RegExp(me.basics.name))
  const tag = page.getByRole('checkbox', { name: /zebra-secret/ }).first()
  await tag.click({ force: true })
  await expect(tag).toBeChecked()
  expect(await page.evaluate(() => location.search + JSON.stringify(history.state))).not.toContain('zebra')
  await page.reload({ waitUntil: 'networkidle' })
  await expect(page).toHaveTitle(new RegExp(me.basics.name))
  expect(sent.length).toBeGreaterThan(0)
  expect(sent.filter((x) => x.includes('zebra'))).toEqual([])
  expect(problems).toEqual([])
})
