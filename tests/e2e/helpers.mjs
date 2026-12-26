// Shared by the browser tests.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

// the three widths every design must work at, as scripts/shot.mjs opens them
export const SIZES = {
  phone: { viewport: { width: 390, height: 844 }, touch: true, deviceScaleFactor: 2 },
  tablet: { viewport: { width: 820, height: 1180 }, touch: true, deviceScaleFactor: 1 },
  desktop: { viewport: { width: 1280, height: 960 }, touch: false, deviceScaleFactor: 1 },
}

// what test.use() needs for one size; Firefox has no phone mode, so it only gets the size and touch
export const sized = ({ viewport, touch, deviceScaleFactor }) => ({
  viewport,
  deviceScaleFactor,
  hasTouch: touch,
  isMobile: async ({ browserName }, use) => use(touch && browserName !== 'firefox'),
})

// collects what goes wrong while a page is open: script errors, errors written to the console, files that fail to load
export function watch(page) {
  const problems = []
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`))
  page.on('console', (m) => m.type() === 'error' && problems.push(`console error: ${m.text()}`))
  page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} for ${new URL(r.url()).pathname}`))
  page.on('requestfailed', (r) => problems.push(`failed to load ${new URL(r.url()).pathname}`))
  return problems
}

// how far the page scrolls sideways, in pixels
export const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

// failures that are known and written down, for each résumé the site can be built with:
// { "sample": { "browser/size/slug": "what is wrong" } }
const resume = process.env.RESUME ? path.basename(process.env.RESUME, '.json') : 'sample'
export const KNOWN = JSON.parse(fs.readFileSync(path.join(root, 'tests/e2e/known-failures.json'), 'utf8'))[resume] || {}
