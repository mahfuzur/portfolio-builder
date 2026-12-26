// Every design's live demo, at phone, tablet and desktop width: it loads, nothing goes wrong while it is open,
// it holds text, and it does not scroll sideways.
// The site in out/ must have been built with the same résumé as RESUME names here (the sample when unset).
import fs from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { loadResume } from '../../lib/resume.mjs'
import { KNOWN, SIZES, root, sideways, sized, watch } from './helpers.mjs'

const only = (process.env.ONLY || '').split(',').map((s) => s.trim()).filter(Boolean)
const slugs = fs
  .readdirSync(path.join(root, 'designs'), { withFileTypes: true })
  .filter((e) => e.isDirectory() && (!only.length || only.includes(e.name)))
  .map((e) => e.name)
  .sort()
const { name } = loadResume().basics
// how long a page is left open before it is judged, so an opening animation can go wrong if it is going to
const SETTLE = Number(process.env.SETTLE) || 1500

for (const [size, s] of Object.entries(SIZES)) {
  test.describe(size, () => {
    test.use(sized(s))
    for (const slug of slugs) {
      test(`demo ${slug}`, async ({ page }, info) => {
        const known = KNOWN[`${info.project.name}/${size}/${slug}`]
        test.fail(Boolean(known), known)
        const problems = watch(page)
        const response = await page.goto(`/demo/${slug}`, { waitUntil: 'networkidle', timeout: 60000 })
        await page.waitForTimeout(SETTLE)
        if (response.status() !== 200) problems.push(`the page answered ${response.status()}`)
        if (!(await page.title()).includes(name)) problems.push(`the page title does not hold the name "${name}"`)
        if ((await page.evaluate(() => document.body.innerText.trim().length)) < 20) problems.push('the page holds almost no text')
        const over = await sideways(page)
        // the contract forbids sideways scrolling on a phone and a tablet; on a desktop it is only noted
        if (over > 1 && size !== 'desktop') problems.push(`scrolls sideways by ${over}px`)
        if (over > 1 && size === 'desktop') info.annotations.push({ type: 'note', description: `scrolls sideways by ${over}px` })
        expect([...new Set(problems)], `/demo/${slug} at ${s.viewport.width}px`).toEqual([])
      })
    }
  })
}
