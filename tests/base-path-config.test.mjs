// What next.config.js makes of BASE_PATH, without a build:  node --test tests/base-path-config.test.mjs
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// loads the config in a process of its own, because it reads the environment once, when it is loaded
function config(BASE_PATH, more = {}) {
  const run = spawnSync(process.execPath, ['-e', "process.stdout.write(JSON.stringify(require('./next.config.js')))"], { cwd: root, env: { ...process.env, SITE: '', FIT: '', PROFILE_OUT: '', ...more, BASE_PATH }, encoding: 'utf8' })
  return run.status === 0 ? JSON.parse(run.stdout) : { refused: run.stderr }
}

test('no path leaves the site at the top of its address', () => {
  for (const value of ['', '/', '  ']) {
    const made = config(value)
    assert.equal(made.basePath, undefined, `BASE_PATH="${value}"`)
    assert.equal(made.env.BASE_PATH, '', `BASE_PATH="${value}"`)
  }
})

test('a path is tidied to one slash in front and none at the end', () => {
  for (const value of ['/my-repo', 'my-repo', '/my-repo/', '//my-repo//', ' /my-repo ']) {
    const made = config(value)
    assert.equal(made.basePath, '/my-repo', `BASE_PATH="${value}"`)
    assert.equal(made.env.BASE_PATH, '/my-repo', `BASE_PATH="${value}"`)
  }
  assert.equal(config('/a/b_c/v1.2').basePath, '/a/b_c/v1.2')
})

test("only a person's site keeps the slash at the end of its addresses", () => {
  assert.equal(config('/my-repo', { SITE: '1' }).trailingSlash, true)
  assert.equal(config('/my-repo').trailingSlash, false)
  assert.equal(config('', { SITE: '1' }).trailingSlash, undefined)
})

test('a path that is not a plain path is refused, in words that say what to write', () => {
  for (const value of ['https://example.com/me', '/my repo', '/a?b=1', '/a#b', '/..', '/.', '/a/../b', '/a/./b', '/...']) {
    const made = config(value)
    assert.ok(made.refused, `BASE_PATH="${value}" was accepted as ${made.basePath}`)
    assert.match(made.refused, /BASE_PATH=\/my-repo/, `BASE_PATH="${value}"`)
  }
})

test('a fitting-room build and a site build both leave the saved build cache alone', () => {
  assert.equal(config('', { FIT: '1' }).experimental.turbopackFileSystemCacheForBuild, false)
  assert.equal(config('/my-repo', { SITE: '1' }).experimental.turbopackFileSystemCacheForBuild, false)
  assert.equal(config('').experimental, undefined)
})
