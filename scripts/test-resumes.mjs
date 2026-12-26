#!/usr/bin/env node
// Runs the demo tests against the site built with other résumés: almost empty, very full, very long, right to left.
//
//   npm run test:resumes                                    minimal, many, very-long and right-to-left-long
//   npm run test:resumes -- tests/fixtures/dense.json       only the résumés named
//
// Every résumé needs its own full build, so this takes about four minutes for each. Chromium only.
// The sample résumé is built again at the end, so out/ ends up as the usual gallery.
// Writes test-results/resumes.md.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const named = process.argv.slice(2)
const files = (named.length ? named : ['minimal', 'many', 'very-long', 'right-to-left-long'].map((n) => `tests/fixtures/${n}.json`)).map((f) => path.resolve(f))
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const run = (args, env = {}) => spawnSync(npm, args, { cwd: root, env: { ...process.env, ...env }, encoding: 'utf8', maxBuffer: 1 << 28 })

// every test of one run, flattened out of Playwright's report
function read() {
  const report = JSON.parse(fs.readFileSync(path.join(root, 'test-results/results.json'), 'utf8'))
  const rows = []
  const walk = (suite, titles) => {
    for (const spec of suite.specs || [])
      for (const t of spec.tests) {
        const last = t.results[t.results.length - 1] || {}
        const said = (last.errors || []).map((e) => e.message || '').join('\n')
        // the test lists what went wrong as an array of sentences
        const problems = [...said.matchAll(/^\+\s+"(.*)",?$/gm)].map((m) => m[1])
        rows.push({ title: [...titles, spec.title].join(' › '), status: t.status, problems: problems.length ? problems : said ? [said.split('\n')[0]] : [] })
      }
    for (const s of suite.suites || []) walk(s, s.title && !s.file?.endsWith(s.title) ? [...titles, s.title] : titles)
  }
  for (const s of report.suites) walk(s, [])
  return rows
}

const md = ['# The demos with other résumés', '', 'Chromium, at phone, tablet and desktop width.', '']
let bad = 0
for (const file of files) {
  const label = path.basename(file, '.json')
  process.stdout.write(`${label}: building ... `)
  const built = run(['run', 'build'], { RESUME: file })
  if (built.status !== 0) {
    console.log('the build failed')
    md.push(`## ${label}`, '', 'The build failed:', '', '```', (built.stdout + built.stderr).trim().split('\n').slice(-12).join('\n'), '```', '')
    bad++
    continue
  }
  process.stdout.write('testing ... ')
  run(['exec', '--', 'playwright', 'test', 'demos', '--project=chromium'], { RESUME: file })
  const rows = read()
  const failed = rows.filter((r) => r.status === 'unexpected')
  const known = rows.filter((r) => r.status === 'expected' && r.problems.length).length
  console.log(`${rows.length - failed.length} of ${rows.length} pass`)
  md.push(`## ${label}`, '', `${rows.length - failed.length} of ${rows.length} pass${known ? `, ${known} of them known failures` : ''}.`, '')
  for (const r of failed) md.push(`- ${r.title}: ${r.problems.join('; ') || 'passed, but is listed as a known failure'}`)
  if (failed.length) md.push('')
  bad += failed.length
}
process.stdout.write('building with the sample résumé again ... ')
console.log(run(['run', 'build'], { RESUME: '' }).status === 0 ? 'done' : 'that build failed')
fs.mkdirSync(path.join(root, 'test-results'), { recursive: true })
fs.writeFileSync(path.join(root, 'test-results/resumes.md'), md.join('\n'))
console.log('\n' + md.join('\n') + '\nWritten to test-results/resumes.md')
process.exit(bad ? 1 : 0)
