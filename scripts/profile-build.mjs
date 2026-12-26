#!/usr/bin/env node
// Finds the designs that are slow to build. It builds the whole gallery once for each test résumé and times
// every page inside the build (lib/build-timing.mjs does the timing). It times the drawing of a page, which is
// where a design's own work happens, not the reading of the résumé before it.
//
//   npm run profile                                  the sample résumé and every valid one in tests/fixtures/
//   npm run profile -- tests/fixtures/dense.json     only the résumés named
//   options: --limit 600   seconds one build may take before it is stopped (default 600)
//            --top 15      how many designs the table lists (default 15)
//
// Writes profile/build-times.md (the tables), profile/build-times.json (every number) and one build log per
// résumé. profile/ is not in git: the numbers belong to the computer they were measured on.
// Each build replaces .next/ and out/. The sample résumé is built last, so out/ ends up as the usual gallery.
// Run it alone: other heavy work on the computer makes every number larger.
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadResume } from '../lib/resume.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const opt = (k, d) => (args.includes(k) ? Number(args[args.indexOf(k) + 1]) : d)
const limit = opt('--limit', 600)
const top = opt('--top', 15)
const named = args.filter((a, i) => !a.startsWith('--') && !['--limit', '--top'].includes(args[i - 1]))
if (!(limit > 0) || !(top > 0)) {
  console.error('Usage: node scripts/profile-build.mjs [résumé.json ...] [--limit seconds] [--top rows]')
  process.exit(1)
}

// a real build gives up on a worker that finishes no page for this long (Next's staticPageGenerationTimeout)
const GIVES_UP = 60
const SAMPLE = path.join(root, 'content/resume.json')
const fixtures = path.join(root, 'tests/fixtures')
const files = named.length
  ? named.map((f) => path.resolve(f))
  : [...fs.readdirSync(fixtures).filter((f) => f.endsWith('.json')).sort().map((f) => path.join(fixtures, f)), SAMPLE]

const skipped = []
const resumes = []
for (const file of files) {
  const label = file === SAMPLE ? 'sample' : path.basename(file, '.json')
  try {
    loadResume(file)
    resumes.push({ file, label })
  } catch {
    skipped.push(label)
  }
}
if (!resumes.length) {
  console.error('No valid résumé to build with.')
  process.exit(1)
}

const out = path.join(root, 'profile')
fs.mkdirSync(out, { recursive: true })
const listed = spawnSync(process.execPath, [path.join(root, 'scripts/list-designs.mjs')], { cwd: root, stdio: 'inherit' })
if (listed.status !== 0) process.exit(1)

// how busy the computer was before the first build: later readings would mostly show the build before them
const load = os.loadavg()[0]
const secs = (ms) => (ms / 1000).toFixed(ms < 995 ? 2 : 1)

// one whole build with one résumé; resolves when it ends or is stopped at the limit
function build({ file, label }) {
  const rows = path.join(out, `.pages-${label}.jsonl`)
  fs.writeFileSync(rows, '')
  const log = fs.createWriteStream(path.join(out, `${label}.log`))
  const began = Date.now()
  return new Promise((resolve) => {
    // its own process group, so that stopping it also stops the build's workers
    const child = spawn(process.execPath, [path.join(root, 'node_modules/next/dist/bin/next'), 'build'], {
      cwd: root,
      env: { ...process.env, RESUME: file, PROFILE_OUT: rows, PROFILE_LIMIT: String(limit), SITE: '' },
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    child.stdout.pipe(log, { end: false })
    child.stderr.pipe(log, { end: false })
    let stopped = false
    const timer = setTimeout(() => {
      stopped = true
      try {
        process.kill(-child.pid, 'SIGKILL')
      } catch {}
    }, limit * 1000)
    child.on('close', (code) => {
      clearTimeout(timer)
      log.end()
      const lines = fs.readFileSync(rows, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
      fs.rmSync(rows)
      resolve({ label, seconds: (Date.now() - began) / 1000, result: stopped ? 'stopped' : code === 0 ? 'built' : 'failed', lines })
    })
  })
}

// what one build's lines say: each page's time, the pages that never finished, and each worker's longest quiet spell
function read(run) {
  const pages = {}
  const open = new Map()
  const workers = {}
  for (const l of run.lines) {
    const key = `${l.pid} ${l.page} ${l.start}`
    const w = (workers[l.pid] ||= { last: l.start, pause: 0, page: '' })
    if (l.ms === undefined) {
      open.set(key, l.page)
      continue
    }
    open.delete(key)
    const p = (pages[l.page] ||= { ms: 0, cpu: 0, bytes: 0, tries: 0 })
    p.tries++
    if (l.ms >= p.ms) Object.assign(p, { ms: l.ms, cpu: l.cpu, bytes: l.bytes, pid: l.pid, start: l.start })
    const end = l.start + l.ms
    if (end - w.last > w.pause) Object.assign(w, { pause: end - w.last, page: l.page })
    w.last = Math.max(w.last, end)
  }
  const unfinished = [...new Set(open.values())].sort()
  const pause = Object.values(workers).sort((a, b) => b.pause - a.pause)[0] || { pause: 0, page: '' }
  const total = Object.values(pages).reduce((n, p) => n + p.ms, 0)
  const [slowest = ['', { ms: 0 }]] = Object.entries(pages).sort((a, b) => b[1].ms - a[1].ms)
  // a worker draws one page at a time: these are the pages the same worker drew after the slowest one
  const end = slowest[1].start + slowest[1].ms
  const behind = Object.entries(pages).filter(([, p]) => p.pid === slowest[1].pid && p.start >= end).sort((a, b) => a[1].start - b[1].start).map(([page]) => page)
  return { label: run.label, result: run.result, seconds: run.seconds, workers: Object.keys(workers).length, total, slowest: { page: slowest[0], ms: slowest[1].ms, behind }, pause: { ms: pause.pause, page: pause.page }, unfinished, pages }
}

const runs = []
for (const r of resumes) {
  process.stdout.write(`building with ${r.label} ... `)
  const run = read(await build(r))
  runs.push(run)
  console.log(`${run.result} in ${run.seconds.toFixed(0)} s, slowest page ${run.slowest.page} ${secs(run.slowest.ms)} s`)
}

// the tables
const demo = (slug) => `/demo/${slug}`
const slugs = [...new Set(runs.flatMap((r) => Object.keys(r.pages)).filter((p) => p.startsWith('/demo/')).map((p) => p.slice(6)))]
const worst = (slug) => Math.max(...runs.map((r) => r.pages[demo(slug)]?.ms || 0))
slugs.sort((a, b) => worst(b) - worst(a))
const cell = (r, slug) => {
  const p = r.pages[demo(slug)]
  if (!p) return r.unfinished.includes(demo(slug)) ? 'never finished' : ''
  return p.ms >= 1000 ? `**${secs(p.ms)}**` : secs(p.ms)
}
const row = (cells) => `| ${cells.join(' | ')} |`
const md = []
md.push('# Build times', '')
md.push(`Measured ${new Date().toISOString().slice(0, 10)} on ${os.cpus().length} processors, Node ${process.version.slice(1)}. Load average before the first build: ${load.toFixed(1)}. Times are seconds. The numbers belong to this computer and to how busy it was.`, '')
md.push('## Each build', '')
md.push(row(['Résumé', 'Result', 'Whole build', 'All pages together', 'Slowest page', 'Longest quiet spell of one worker']), row([':---', ':---', '---:', '---:', ':---', ':---']))
for (const r of runs) {
  const result = r.result === 'built' ? 'built' : r.result === 'stopped' ? `stopped at ${limit} s` : 'failed'
  const left = r.unfinished.length ? `, ${r.unfinished.length} page${r.unfinished.length > 1 ? 's' : ''} never finished` : ''
  const pause = `${secs(r.pause.ms)}${r.pause.ms >= GIVES_UP * 1000 ? ' (over the limit)' : ''}${r.pause.page ? `, ended by ${r.pause.page}` : ''}`
  md.push(row([r.label, result + left, r.seconds.toFixed(1), secs(r.total), `${r.slowest.page} ${secs(r.slowest.ms)}`, pause]))
}
md.push('', `An ordinary build stops a worker that finishes no page for ${GIVES_UP} seconds, tries its pages again, and fails if that keeps happening. These builds let a worker stay quiet for ${limit} seconds instead, so that a slow page is measured and not cut off.`, '')
const held = runs.filter((r) => r.slowest.ms >= 1000 && r.slowest.behind.length)
if (held.length) {
  md.push('A worker draws one page at a time, so a slow page holds up what the same worker draws after it. The build can then report a page that only waited as slow, or stop it at the limit. Drawn later by the same worker:', '')
  for (const r of held) md.push(`- ${r.label}: ${r.slowest.behind.length} page${r.slowest.behind.length > 1 ? 's' : ''} after ${r.slowest.page}, first ${r.slowest.behind.slice(0, 7).join(', ')}`)
  md.push('')
}
for (const r of runs.filter((x) => x.unfinished.length)) md.push(`Never finished with ${r.label}: ${r.unfinished.join(', ')}.`, '')
if (skipped.length) md.push(`Left out because the résumé check rejects them: ${skipped.join(', ')}.`, '')
md.push(`## The ${Math.min(top, slugs.length)} slowest designs`, '')
md.push(`The time to draw each design's page once, for each résumé. A second or more is in bold.`, '')
md.push(row(['Design', ...runs.map((r) => r.label)]), row([':---', ...runs.map(() => '---:')]))
for (const slug of slugs.slice(0, top)) md.push(row([slug, ...runs.map((r) => cell(r, slug))]))
const quick = slugs.filter((s) => worst(s) < 1000).length
md.push('', `${quick} of ${slugs.length} designs stayed under one second with every résumé.`, '')

fs.writeFileSync(path.join(out, 'build-times.md'), md.join('\n'))
fs.writeFileSync(path.join(out, 'build-times.json'), JSON.stringify({ date: new Date().toISOString(), processors: os.cpus().length, node: process.version, load, limit, skipped, runs }, null, 1))
console.log('\n' + md.join('\n'))
console.log('Written to profile/build-times.md and profile/build-times.json')
process.exit(runs.some((r) => r.result !== 'built') ? 1 : 0)
