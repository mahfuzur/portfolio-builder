// "Use this design" on a design's page and the short block on the home page: the prompts a visitor copies for an
// AI agent or a chat app. The texts are read from lib/, so these tests hold with the placeholder address and the real one.
import { expect, test } from '@playwright/test'
import { agentPrompt, installGuide } from '../../lib/agent-prompt.mjs'
import { CONVERT_PROMPT } from '../../lib/convert-prompt.mjs'
import { SIZES, sideways, sized, watch } from './helpers.mjs'

const CONSOLE = { name: 'Console', slug: 'console' }
const section = (page) => page.locator('#use')
const agentButton = (within) => within.getByRole('button', { name: 'Copy the agent prompt' })
const chatButton = (within) => within.getByRole('button', { name: 'Copy the chat prompt' })
const copied = (page) => page.evaluate(() => window.copied)
const selected = (page) => page.evaluate(() => document.activeElement.value?.slice(document.activeElement.selectionStart, document.activeElement.selectionEnd))
const levels = (page) => page.locator('main :is(h1, h2, h3, h4, h5, h6)').evaluateAll((list) => list.map((h) => Number(h.tagName[1])))

// a clipboard of our own, because WebKit gives a test no permission to use the real one
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.refuse = false
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => (window.refuse ? Promise.reject(new Error('no')) : void (window.copied = text)) } })
  })
})

for (const [size, s] of Object.entries(SIZES)) {
  test.describe(`the prompts, ${size}`, () => {
    test.use(sized(s))

    test('a design page puts the agent first, then the chat app, then the steps by hand', async ({ page }) => {
      await page.goto('/designs/console')
      await expect(section(page).getByRole('heading', { level: 2 })).toHaveText('Use this design')
      await expect(section(page).getByRole('heading', { level: 3 })).toHaveText(['Ask your coding agent', 'Only have an AI chat app?', 'By hand'])
      await expect(section(page).getByRole('heading', { level: 4 })).toHaveText(['Get the code', 'Add your résumé', 'Build and host'])
      await expect(section(page).getByLabel('Prompt for an AI chat app')).toHaveValue(CONVERT_PROMPT)

      const box = section(page).getByLabel('Prompt for a coding agent')
      await expect(box).toHaveValue(agentPrompt(CONSOLE))
      await expect(box).toHaveValue(/with the design "Console" \(console\)/)
      await expect(box).toHaveAttribute('readonly')
    })

    test('each button copies its own prompt and says so', async ({ page }) => {
      await page.goto('/designs/console')
      const says = section(page).locator('[aria-live="polite"]')
      await expect(says).toHaveText(['', ''])
      await agentButton(section(page)).click()
      await expect(says).toHaveText(['Copied', ''])
      expect(await copied(page)).toBe(agentPrompt(CONSOLE))
      await chatButton(section(page)).click()
      await expect(says.nth(1)).toHaveText('Copied')
      expect(await copied(page)).toBe(CONVERT_PROMPT)
    })

    test('a refused copy leaves the text selected, and nothing on the page moves', async ({ page }) => {
      await page.goto('/designs/console')
      await page.evaluate(() => (window.refuse = true))
      const height = () => section(page).evaluate((el) => el.getBoundingClientRect().height)
      const before = await height()
      await agentButton(section(page)).click()
      await expect(section(page).locator('[aria-live="polite"]').first()).toContainText('Not copied')
      expect(await selected(page)).toBe(agentPrompt(CONSOLE))
      await chatButton(section(page)).click()
      await expect(section(page).locator('[aria-live="polite"]').last()).toContainText('Not copied')
      expect(await selected(page)).toBe(CONVERT_PROMPT)
      expect(await height()).toBe(before)
    })

    test('the home page has the general prompt before the designs', async ({ page }) => {
      await page.goto('/')
      const block = page.getByRole('region', { name: 'Have an AI agent? Give it your CV.' })
      await expect(block.getByLabel('Prompt for a coding agent')).toHaveValue(agentPrompt())
      await agentButton(block).click()
      await expect(block.locator('[aria-live="polite"]')).toHaveText('Copied')
      expect(await copied(page)).toBe(agentPrompt())
    })

    test('both pages stay clean: no script error, no other site, one main, headings in order', async ({ page, context, baseURL }) => {
      const problems = watch(page)
      const elsewhere = []
      context.on('request', (r) => /^https?:/.test(r.url()) && new URL(r.url()).origin !== new URL(baseURL).origin && elsewhere.push(r.url()))
      for (const address of ['/', '/designs/console']) {
        await page.goto(address, { waitUntil: 'networkidle' })
        await agentButton(page).click()
        await expect(page.locator('[aria-live="polite"]').filter({ hasText: 'Copied' })).toHaveCount(1)
        expect(await sideways(page)).toBeLessThanOrEqual(1)
        await expect(page.getByRole('main')).toHaveCount(1)
        const found = await levels(page)
        expect(found.filter((n) => n === 1)).toHaveLength(1)
        // a heading may go at most one level deeper than the one before it
        expect(found.filter((n, i) => n > (i ? found[i - 1] : 0) + 1), `${address}: ${found}`).toEqual([])
      }
      expect([...new Set(problems)]).toEqual([])
      expect(elsewhere).toEqual([])
    })
  })
}

test('the keyboard reaches the box and the button, and both keys press it', async ({ page, browserName }) => {
  await page.goto('/designs/console')
  const button = agentButton(section(page))
  await section(page).getByLabel('Prompt for a coding agent').focus()
  // on a Mac, Safari's plain Tab stops at text boxes only, and Option with Tab at everything
  await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab')
  await expect(button).toBeFocused()
  for (const key of ['Enter', 'Space']) {
    await page.evaluate(() => (window.copied = null))
    await page.keyboard.press(key)
    await expect.poll(() => copied(page)).toBe(agentPrompt(CONSOLE))
  }
  // the button keeps the keyboard, so the visitor goes on from the same place
  await expect(button).toBeFocused()
})

test('going on to the next design changes the prompt and forgets the last copy', async ({ page }) => {
  await page.goto('/designs/console')
  await agentButton(section(page)).click()
  await expect(section(page).locator('[aria-live="polite"]').first()).toHaveText('Copied')
  await page.getByRole('navigation', { name: 'Neighbouring designs' }).getByRole('link', { name: 'Blackboard' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Blackboard')
  await expect(section(page).getByLabel('Prompt for a coding agent')).toHaveValue(agentPrompt({ name: 'Blackboard', slug: 'blackboard' }))
  await expect(section(page).locator('[aria-live="polite"]')).toHaveText(['', ''])
})

test('the placeholder address is never shown, and the plugin link only with a real one', async ({ page, request }) => {
  for (const address of ['/', '/designs/console']) expect(await (await request.get(address)).text()).not.toContain('OWNER/REPO')
  await page.goto('/designs/console')
  const link = section(page).getByRole('link', { name: 'install the steps as a plugin' })
  const guide = installGuide()
  if (guide) await expect(link).toHaveAttribute('href', guide)
  else await expect(link).toHaveCount(0)
})
