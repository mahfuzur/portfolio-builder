#!/usr/bin/env node
// The fitting room: one person's own résumé in several finished designs, side by side.
// It builds the gallery with only the designs named, takes one desktop picture of each with the Chrome already
// on this computer, and lays the pictures out together.
//
//   npm run fit -- --resume content/me.json --designs console,blackboard,art-deco
//   options: --out fitting-room   the folder to write into (default fitting-room/, which is not in git)
//            --wait 3000          milliseconds each design gets to settle before its picture (default 3000)
//            --json               print one JSON object and nothing else; everything a person reads goes to stderr.
//                                 npm adds two lines of its own: `npm run --silent fit -- --json ...` leaves them out.
//                                 With exit code 1 there is no JSON: stdout stays empty and the message is on stderr
//
// Writes <out>/<slug>.png (1280x960), <out>/index.html (opens without a server) and <out>/contact-sheet.png.
// It never writes pictures into designs/. Like every build it replaces out/ and the lists in designs/, which then
// hold only the designs named; the saved build cache is left alone (FIT=1, see next.config.js).
// Exit codes: 0 all is well
//             1 nothing was made: a wrong option, a résumé with mistakes, a folder that cannot be used, or a failed build
//             2 the pictures were made, but a page reported a problem, or a picture or the contact sheet could not be
//               taken (with --json, a missing contact sheet is "sheet": null)
//             3 the designs are built, but there is no Chrome to take pictures with
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { loadResume } from '../lib/resume.mjs'
import { findChrome, launch, openPage, serve } from './lib/browser.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const site = path.join(root, 'out')
const stop = (message, code = 1) => {
  console.error(message)
  process.exit(code)
}

let given
try {
  given = parseArgs({ options: { resume: { type: 'string' }, designs: { type: 'string' }, out: { type: 'string' }, wait: { type: 'string', default: '3000' }, json: { type: 'boolean', default: false } } }).values
} catch (e) {
  given = { wrong: e.message }
}
const slugs = [...new Set((given.designs || '').split(',').map((s) => s.trim()).filter(Boolean))]
const wait = Number(given.wait)
if (!given.wrong && !given.resume) given.wrong = '--resume is missing: name the résumé file.'
if (!given.wrong && !slugs.length) given.wrong = '--designs is missing: name at least one design.'
if (!given.wrong && !(given.wait.trim() && wait >= 0 && wait < Infinity)) given.wrong = '--wait must be a number of milliseconds, such as 3000.'
if (given.wrong) stop(`${given.wrong}\nUsage: npm run fit -- --resume <file> --designs <slug,slug,...> [--out fitting-room] [--wait ms] [--json]\nWith --json, stdout holds one JSON object. When the exit code is 1 it holds nothing, and the message is on stderr.`)

const file = path.resolve(given.resume)
const room = given.out ? path.resolve(given.out) : path.join(root, 'fitting-room')
// Where a path really is, with links followed and letters as the disk spells them. The end of the path may not exist
// yet and is kept as it was typed, so on a disk that ignores case the answer is in small letters, for comparing only.
const anyCase = fs.existsSync(path.join(root, 'PACKAGE.JSON'))
function real(p) {
  let found
  try {
    found = fs.realpathSync.native(p)
  } catch {
    const up = path.dirname(p)
    found = up === p ? p : path.join(real(up), path.basename(p))
  }
  return anyCase ? found.toLowerCase() : found
}
const at = real(room)
if (at === real(root)) stop('--out cannot be the folder of this repository itself. Choose another folder, such as fitting-room.')
for (const [folder, why] of [[path.join(root, 'designs'), 'it holds the catalogue'], [site, 'every build empties it']]) {
  if (at === real(folder) || at.startsWith(real(folder) + path.sep)) stop(`--out cannot be inside ${path.basename(folder)}/, because ${why}. Choose another folder.`)
}
const known = fs.readdirSync(path.join(root, 'designs'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
const unknown = slugs.filter((s) => !known.includes(s))
if (unknown.length) stop(`There is no design called ${unknown.map((s) => `"${s}"`).join(', ')}. The first column of briefs/_registry.tsv lists every design.`)
let resume
try {
  resume = loadResume(file)
} catch (e) {
  stop(e.message)
}

// The folder is made and checked now, so that a folder that cannot be used is not found out after a long build.
const MARK = '<!-- Written by npm run fit, which may replace this file. -->'
const page = path.join(room, 'index.html')
const sheet = path.join(room, 'contact-sheet.png')
// one design is itself called "contact-sheet": its picture must not take the sheet's place
const pictureOf = (slug) => path.join(room, slug === 'contact-sheet' ? 'contact-sheet-design.png' : `${slug}.png`)
let fresh // the first folder that had to be made, if any
try {
  fresh = fs.mkdirSync(room, { recursive: true })
  fs.accessSync(room, fs.constants.W_OK | fs.constants.X_OK)
} catch (e) {
  const why = { EEXIST: 'a file is in the way', ENOTDIR: 'a file is in the way', EACCES: 'this account may not write there', EPERM: 'this account may not write there', EROFS: 'the disk is read-only' }[e.code] || e.message
  stop(`The folder ${room} cannot be used: ${why}. Choose another folder with --out.`)
}
for (const f of [page, sheet, ...slugs.map(pictureOf)]) {
  if (fs.statSync(f, { throwIfNoEntry: false })?.isDirectory()) stop(`${f} is a folder, but a file with that name has to be written. Move it, or choose another folder with --out.`)
}
let old = MARK
try {
  old = fs.readFileSync(page, 'utf8')
} catch (e) {
  if (e.code !== 'ENOENT') stop(`${page} is already there and cannot be read (${e.code}). Move it, or choose another folder with --out.`)
}
if (!old.startsWith(MARK)) stop(`${page} was not written by this command, so it is not replaced. Move or delete it, or choose another folder with --out.`)

// Takes away the folders made above when nothing was put in them.
function unmake() {
  if (!fresh) return
  try {
    for (let d = room; d.startsWith(fresh); d = path.dirname(d)) fs.rmdirSync(d)
  } catch {
    // something else is in there now: it stays
  }
}

const say = given.json ? console.error : console.log
const secs = (from) => `${((Date.now() - from) / 1000).toFixed(0)} s`
const designs = slugs.map((slug) => ({ slug, name: JSON.parse(fs.readFileSync(path.join(root, 'designs', slug, 'design.json'), 'utf8')).name, picture: null, problems: [] }))
const FULL = 'out/ now holds only these designs. `npm run build` brings the full gallery back.'

// the gallery build, limited to these designs. With --json its messages go to stderr.
say(`Building ${slugs.length} design${slugs.length > 1 ? 's' : ''} with ${file}`)
const building = Date.now()
const built = spawnSync('npm run build', { cwd: root, shell: true, env: { ...process.env, RESUME: file, ONLY: slugs.join(','), FIT: '1', SITE: '', BASE_PATH: '' }, stdio: ['ignore', given.json ? 2 : 'inherit', 'inherit'] })
// every fitting build downloads its designs' fonts again, because it does not save them, so a slow answer can end it
if (built.status !== 0) {
  unmake()
  stop('The build failed, so there are no pictures. The messages above say why.\nIf they say that a font could not be downloaded, check the internet connection and run the same command again.')
}
say(`Built in ${secs(building)}.`)

// No browser: the designs can still be looked at live.
function live(reason) {
  unmake()
  if (given.json) console.log(JSON.stringify({ out: room, sheet: null, page: null, designs }, null, 2))
  say(FULL)
  stop(`${reason} No pictures were taken, but the designs are built.
To see them, run \`npm run preview\` and open these pages at the address it prints:
${slugs.map((s) => `  /demo/${s}`).join('\n')}
To get pictures, install Chrome, or set CHROME to the path of a browser made from Chromium, and run this again.`, 3)
}
const chrome = findChrome()
if (!chrome) live('Chrome was not found.')
let browser
try {
  browser = await launch(chrome)
} catch (e) {
  live(`Chrome could not be started (${e.message.trim().split('\n')[0]}).`)
}

const picturing = Date.now()
const demos = await serve(site)
for (const d of designs) {
  const to = pictureOf(d.slug)
  // a picture from an earlier run must not pass for this one
  fs.rmSync(to, { force: true })
  const problems = []
  try {
    const p = await openPage(browser, `${demos.base}/demo/${d.slug}`, { w: 1280, h: 960, touch: false, density: 1 }, { wait, keepGoing: true, problems })
    await p.screenshot({ path: to })
    d.picture = to
    await p.close()
  } catch (e) {
    problems.push(`${d.picture ? 'the page did not close' : 'no picture could be taken'}: ${e.message}`)
  }
  d.problems = [...new Set(problems)]
  say(`${d.picture ? 'pictured' : 'no picture of'} ${d.name}${d.problems.length ? `, with problems:\n  - ${d.problems.join('\n  - ')}` : ''}`)
}
demos.close()

// How many pictures go in a row on the sheet: near a square, and with the fewest gaps in the last row.
function across(n) {
  const near = Math.ceil(Math.sqrt(n))
  const gaps = (cols) => Math.ceil(n / cols) * cols - n
  return gaps(near + 1) < gaps(near) ? near + 1 : near
}

// One page does both jobs: a person opens it, and Chrome takes the sheet's picture from it with data-sheet set.
const esc = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const cards = designs.map((d) => {
  const src = d.picture && path.basename(d.picture)
  const picture = src ? `<a href="${src}"><img src="${src}" width="1280" height="960" alt="${esc(resume.basics.name)} in the design ${esc(d.name)}"></a>` : '<div class="none">No picture</div>'
  const note = d.problems.length ? `<p class="note">This page reported a problem: ${esc(d.problems.join('; '))}</p>` : ''
  return `<li>${picture}<h2>${esc(d.name)}</h2><p class="slug">${d.slug}</p>${note}</li>`
})
const link = ', or open <a href="contact-sheet.png">all of them in one picture</a>'
const html = `${MARK}
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fitting room: ${esc(resume.basics.name)}</title>
<link rel="icon" href="data:,">
<style>
* { box-sizing: border-box; margin: 0 }
body { padding: 32px; background: #f3f2ef; color: #1d1c1a; font: 16px/1.5 system-ui, sans-serif }
header { margin-bottom: 28px }
h1 { font-size: 28px; line-height: 1.25; overflow-wrap: anywhere }
a { color: inherit }
ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 400px), 1fr)); gap: 28px; padding: 0; list-style: none }
li { min-width: 0 }
img, .none { display: block; width: 100%; height: auto; aspect-ratio: 4 / 3; border-radius: 6px; background: #dddbd5; box-shadow: 0 1px 3px #0003 }
.none { display: grid; place-items: center; color: #55524c }
h2 { margin-top: 10px; font-size: 18px; line-height: 1.3 }
.slug, .note { color: #55524c; font-size: 14px; overflow-wrap: anywhere }
[data-sheet] header, [data-sheet] .slug, [data-sheet] .note { display: none }
[data-sheet] ul { grid-template-columns: repeat(${across(designs.length)}, minmax(0, 1fr)) }
</style>
</head>
<body>
<header>
<h1><bdi>${esc(resume.basics.name)}</bdi> in ${designs.length} design${designs.length > 1 ? 's' : ''}</h1>
<p>Choose a picture to see it in full size${link}.</p>
</header>
<main>
<ul>
${cards.join('\n')}
</ul>
</main>
</body>
</html>
`
// a sheet from an earlier run must not pass for this one
fs.rmSync(sheet, { force: true })
fs.writeFileSync(page, html)

let made
let noSheet = ''
try {
  made = await serve(room)
  const p = await openPage(browser, `${made.base}/index.html`, { w: designs.length > 1 ? 2000 : 1200, h: 800, touch: false, density: 1 }, { wait: 0, problems: [] })
  await p.evaluate(async () => {
    document.documentElement.dataset.sheet = ''
    await Promise.all([...document.images].map((i) => i.decode()))
  })
  await p.screenshot({ path: sheet, fullPage: true })
} catch (e) {
  noSheet = e.message.trim().split('\n')[0] || 'no reason was given'
  // half a picture is no picture, and the page must not lead to one that is not there
  fs.rmSync(sheet, { force: true })
  fs.writeFileSync(page, html.replace(link, ''))
}
// the pictures are safe by now, so a browser that does not close well is no reason to fail
await browser.close().catch(() => {})
made?.close()

const bad = designs.filter((d) => d.problems.length)
say(`Pictured in ${secs(picturing)}.`)
if (given.json) console.log(JSON.stringify({ out: room, sheet: noSheet ? null : sheet, page, designs }, null, 2))
else say(['Wrote:', page, ...(noSheet ? [] : [sheet]), ...designs.flatMap((d) => d.picture || [])].join('\n  '))
say(FULL)
if (bad.length) {
  say(`${bad.length} of ${designs.length} designs reported a problem: ${bad.map((d) => d.slug).join(', ')}.`)
  process.exitCode = 2
}
if (noSheet) {
  say(`The contact sheet could not be made (${noSheet}). The other files are there: open ${page} to see the designs side by side.`)
  process.exitCode = 2
}
