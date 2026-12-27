// Tests of the design catalogue, out/catalog.json: a gallery build has it, a person's own site does not.
//   node --test tests/catalog.test.mjs
// It runs both builds, so it replaces .next/ and out/. Its gallery build has two designs only, which can drop the
// other designs' fonts from the build cache: run it in a copy of the repository without a cache you want to keep.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const file = path.join(root, 'out/catalog.json')
const TEXT = ['slug', 'name', 'summary', 'family', 'origin', 'layout', 'navigation', 'motion', 'storytelling', 'compute', 'demo', 'page']
const FIELDS = [...TEXT, 'complexity', 'settings'].sort()

function build(script, env) {
  // settings from the shell that runs the test must not change what is built
  const clean = { ...process.env }
  for (const key of ['ONLY', 'DESIGN', 'SITE', 'RESUME', 'NODE_TEST_CONTEXT']) delete clean[key]
  const run = spawnSync('npm', ['run', script], { cwd: root, env: { ...clean, ...env }, encoding: 'utf8' })
  assert.equal(run.status, 0, `npm run ${script} failed:\n${run.stdout}\n${run.stderr}`)
}

// In this order on purpose: the site build starts with a catalogue in out/ and must not leave it there.
test('the catalogue is in the gallery and not in a person\'s own site', async (t) => {
  await t.test('a gallery build of two designs lists all 200', () => {
    build('build', { ONLY: 'console,blackboard' })
    assert.deepEqual(fs.readdirSync(path.join(root, 'out/demo')).filter((f) => f.endsWith('.html')).sort(), ['blackboard.html', 'console.html'])

    const text = fs.readFileSync(file, 'utf8')
    const records = JSON.parse(text)
    assert.equal(records.length, 200)

    const slugs = records.map((r) => r.slug)
    const folders = fs.readdirSync(path.join(root, 'designs'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
    assert.equal(new Set(slugs).size, slugs.length, 'a slug is listed twice')
    assert.deepEqual([...slugs].sort(), folders.sort())

    const order = fs.readFileSync(path.join(root, 'briefs/_registry.tsv'), 'utf8').trim().split('\n').slice(1).map((l) => l.split('\t')[0])
    assert.deepEqual(slugs, order)

    // a line for each record, between the brackets
    const lines = text.trimEnd().split('\n').slice(1, -1)
    assert.deepEqual(lines.map((l) => JSON.parse(l.replace(/,$/, ''))), records)

    for (const r of records) {
      assert.deepEqual(Object.keys(r).sort(), FIELDS, r.slug)
      for (const key of TEXT) assert.ok(typeof r[key] === 'string' && r[key], `${r.slug}: ${key} is empty`)
      const info = JSON.parse(fs.readFileSync(path.join(root, 'designs', r.slug, 'design.json'), 'utf8'))
      assert.equal(r.name, info.name)
      assert.equal(r.summary, info.summary)
      assert.deepEqual(r.settings, Object.keys(info.settings), r.slug)
      assert.equal(r.demo, `/demo/${r.slug}`)
      assert.equal(r.page, `/designs/${r.slug}`)
      // the brief itself is the source of the tags
      const brief = fs.readFileSync(path.join(root, info.brief), 'utf8')
      for (const key of ['family', 'origin', 'layout', 'navigation', 'motion', 'storytelling', 'complexity', 'compute']) {
        assert.ok(brief.includes(`\n${key}: ${r[key]}\n`), `${r.slug}: ${key} is not what ${info.brief} says`)
      }
      assert.ok(Number.isInteger(r.complexity), `${r.slug}: complexity is not a number`)
    }
  })

  await t.test('a site build has no catalogue', () => {
    assert.ok(fs.existsSync(file), 'the gallery build before this one left no catalogue')
    build('build:site', { DESIGN: 'console' })
    assert.ok(fs.existsSync(path.join(root, 'out/index.html')))
    assert.ok(!fs.existsSync(file), 'out/catalog.json is in a person\'s own site')
  })
})
