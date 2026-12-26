// The gallery itself, at phone, tablet and desktop width: finding a design, opening it, and the choices a
// visitor makes (theme, card size) staying made.
import fs from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { SIZES, root, sideways, sized, watch } from './helpers.mjs'

const total = fs.readFileSync(path.join(root, 'briefs/_registry.tsv'), 'utf8').trim().split('\n').length - 1
const cards = (page) => page.getByRole('region', { name: 'Designs' }).locator('ul > li')
const heading = (page) => page.getByRole('region', { name: 'Designs' }).getByRole('heading', { level: 2 })
// the gallery's own ground: the wrapper round the bar, painted by the stylesheet before any script runs
const background = (page) => page.locator('header').first().evaluate((bar) => getComputedStyle(bar.parentElement).backgroundColor)
// the page behind it, which a script colours to match once the page is running
const behind = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
const LIGHT = 'rgb(250, 250, 247)'
const DARK = 'rgb(15, 15, 13)'

// A page that imports the list of every design (designs/index.js) is built with every design's fonts, and asks
// each visitor's browser to fetch all of them first: about 900 files. The gallery's own pages use two.
test('the gallery pages ask for their own fonts only', async ({ request }) => {
  for (const address of ['/', '/designs/console']) {
    const html = await (await request.get(address)).text()
    const fonts = html.match(/<link[^>]+rel="preload"[^>]+as="font"/g) || []
    expect(fonts.length, `${address} asks for ${fonts.length} fonts before anything else`).toBeLessThan(10)
  }
})

for (const [size, s] of Object.entries(SIZES)) {
  test.describe(`gallery, ${size}`, () => {
    test.use(sized(s))

    test('the home page and a design page open cleanly', async ({ page }) => {
      const problems = watch(page)
      for (const address of ['/', '/designs/console']) {
        await page.goto(address, { waitUntil: 'networkidle' })
        await page.waitForTimeout(800)
        const over = await sideways(page)
        if (over > 1) problems.push(`${address} scrolls sideways by ${over}px`)
      }
      expect([...new Set(problems)]).toEqual([])
    })

    test('every design has a card', async ({ page }) => {
      await page.goto('/')
      await expect(heading(page)).toHaveText('All designs')
      await expect(cards(page)).toHaveCount(total)
    })

    test('a search narrows the cards, is kept in the address, and can be cleared', async ({ page }) => {
      await page.goto('/')
      await page.getByPlaceholder('Search designs').fill('console')
      await expect(heading(page)).toHaveText(new RegExp(`^\\d+ of ${total} designs$`))
      const shown = Number((await heading(page).textContent()).split(' ')[0])
      expect(shown).toBeGreaterThan(0)
      expect(shown).toBeLessThan(total)
      await expect(cards(page)).toHaveCount(shown)
      await expect(page).toHaveURL(/[?&]q=console/)

      await page.reload()
      await expect(page.getByPlaceholder('Search designs')).toHaveValue('console')
      await expect(cards(page)).toHaveCount(shown)

      await page.getByRole('button', { name: 'Clear filters' }).click()
      await expect(heading(page)).toHaveText('All designs')
      await expect(cards(page)).toHaveCount(total)
      await expect(page).toHaveURL(/\/$/)
    })

    test('a search that matches nothing says so', async ({ page }) => {
      await page.goto('/')
      await page.getByPlaceholder('Search designs').fill('zzqqxx')
      await expect(page.getByText('No design matches these filters.')).toBeVisible()
      await expect(cards(page)).toHaveCount(0)
    })

    test('a family shows only its own designs', async ({ page }) => {
      await page.goto('/')
      const family = page.getByRole('group', { name: 'Family' }).getByRole('button').nth(1)
      // the button reads "Name 23": the number is how many designs the family holds
      const count = Number((await family.textContent()).trim().match(/(\d+)$/)[1])
      await family.click()
      await expect(family).toHaveAttribute('aria-pressed', 'true')
      await expect(heading(page)).toHaveText(`${count} of ${total} designs`)
      await expect(cards(page)).toHaveCount(count)
      await expect(page).toHaveURL(/[?&]family=/)
    })

    test('a card opens its design, and the breadcrumb leads back', async ({ page }) => {
      await page.goto('/')
      const link = cards(page).first().getByRole('heading').getByRole('link')
      const name = (await link.textContent()).trim()
      await link.click()
      await expect(page).toHaveURL(/\/designs\/[a-z0-9-]+$/)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)

      const crumbs = page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link')
      const family = (await crumbs.nth(1).textContent()).trim()
      await crumbs.nth(1).click()
      await expect(page).toHaveURL(/\/\?family=[a-z-]+$/)
      await expect(page.getByRole('group', { name: 'Family' }).locator('button[aria-pressed="true"]')).toContainText(family)
      await expect(heading(page)).toHaveText(new RegExp(`^\\d+ of ${total} designs$`))

      await page.goBack()
      await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link').first().click()
      await expect(page).toHaveURL(/\/$/)
      await expect(heading(page)).toHaveText('All designs')
    })

    test('the chosen theme wins over the device and survives a reload', async ({ page }) => {
      await page.emulateMedia({ colorScheme: 'light' })
      await page.goto('/')
      const theme = page.getByRole('group', { name: 'Theme' })
      expect(await background(page)).toBe(LIGHT)

      await theme.getByRole('button', { name: 'Dark theme' }).click()
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
      expect(await background(page)).toBe(DARK)
      await page.reload()
      expect(await background(page)).toBe(DARK)
      await expect.poll(() => behind(page)).toBe(DARK)
      await expect(theme.getByRole('button', { name: 'Dark theme' })).toHaveAttribute('aria-pressed', 'true')

      await page.emulateMedia({ colorScheme: 'dark' })
      await theme.getByRole('button', { name: 'Light theme' }).click()
      expect(await background(page)).toBe(LIGHT)

      await theme.getByRole('button', { name: 'Follow this device' }).click()
      await expect(page.locator('html')).not.toHaveAttribute('data-theme')
      expect(await background(page)).toBe(DARK)
    })

    test('the chosen card size survives a reload', async ({ page }) => {
      await page.goto('/')
      const group = page.getByRole('group', { name: 'Card size' })
      await group.getByRole('button', { name: 'Smaller cards' }).click()
      await expect(page.locator('html')).toHaveAttribute('data-density', 'compact')
      await page.reload()
      await expect(page.locator('html')).toHaveAttribute('data-density', 'compact')
      await expect(group.getByRole('button', { name: 'Smaller cards' })).toHaveAttribute('aria-pressed', 'true')
      await group.getByRole('button', { name: 'Larger cards' }).click()
      await expect(page.locator('html')).not.toHaveAttribute('data-density')
    })

    test('a design page frames its demo and links to its neighbours', async ({ page }) => {
      await page.goto('/designs/console')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Console')
      await expect(page.getByRole('link', { name: 'Open live demo' })).toHaveAttribute('href', '/demo/console')
      await expect(page.locator('iframe[src="/demo/console"]')).toBeVisible()

      // a narrow screen starts on the phone size, a wide one on the desktop size
      const sizes = page.getByRole('group', { name: 'Demo size' })
      await expect(sizes.locator('button[aria-pressed="true"]')).toHaveText(size === 'phone' ? 'phone' : 'desktop')
      await sizes.getByRole('button', { name: 'tablet' }).click()
      await expect(sizes.getByRole('button', { name: 'tablet' })).toHaveAttribute('aria-pressed', 'true')

      await page.getByRole('navigation', { name: 'Neighbouring designs' }).getByRole('link').last().click()
      await expect(page).toHaveURL(/\/designs\/(?!console$)[a-z0-9-]+$/)
      await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Console')
    })

    if (size === 'desktop') {
      test('the bar leads to the designs and to how it works', async ({ page }) => {
        await page.goto('/')
        const bar = page.getByRole('navigation', { name: 'Main' })
        await bar.getByRole('link', { name: 'How it works' }).click()
        await expect(page).toHaveURL(/#how$/)
        await expect(page.getByRole('heading', { name: 'How it works' })).toBeInViewport()
        await bar.getByRole('link', { name: 'Designs' }).click()
        await expect(page).toHaveURL(/#designs$/)
      })

      test('pointing at a card shows a way straight to its demo', async ({ page }) => {
        await page.goto('/')
        const card = cards(page).first()
        const demo = card.getByRole('link', { name: /^Open the live demo of / })
        await expect(demo).toHaveCSS('opacity', '0')
        await card.hover()
        await expect(demo).toHaveCSS('opacity', '1')
        await expect(demo).toHaveAttribute('href', /^\/demo\/[a-z0-9-]+$/)
      })

      test('each card is one stop for the keyboard', async ({ page }) => {
        await page.goto('/')
        const stops = await cards(page).evaluateAll((list) => list.map((li) => [...li.querySelectorAll('a, button')].filter((el) => el.tabIndex >= 0).length))
        expect(stops.filter((n) => n !== 1)).toEqual([])
      })
    }
  })
}
