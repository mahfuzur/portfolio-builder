// Tests of the fitting room (scripts/fit.mjs). They need Chrome and take about a minute: one of them builds.
//   node --test tests/fit.test.mjs
// Afterwards out/ holds only two designs: `npm run build` brings the full gallery back.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'fit-'))
after(() => fs.rmSync(temp, { recursive: true, force: true }))

const run = (args, env = {}) => spawnSync(process.execPath, [path.join(root, 'scripts/fit.mjs'), ...args], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, ...env } })
const minimal = ['--resume', 'tests/fixtures/minimal.json']

// A stand-in for npm, first on the PATH: it writes down what it was asked to build, builds nothing, and ends
// with the exit code in FAKE_BUILD. With 0, fit goes on with the out/ that is already there.
const bin = path.join(temp, 'bin')
const asked = path.join(temp, 'asked.txt')
fs.mkdirSync(bin)
fs.writeFileSync(path.join(bin, 'npm'), `#!/bin/sh\necho "$* RESUME=$RESUME ONLY=$ONLY FIT=$FIT SITE=$SITE" > "${asked}"\nexit $FAKE_BUILD\n`, { mode: 0o755 })
const pretend = (args, code = 0, env = {}) => {
  fs.rmSync(asked, { force: true })
  return run(args, { PATH: bin + path.delimiter + process.env.PATH, FAKE_BUILD: String(code), ...env })
}
const size = (file) => {
  const png = fs.readFileSync(file)
  assert.equal(png.toString('latin1', 1, 4), 'PNG', `${file} is a PNG`)
  return [png.readUInt32BE(16), png.readUInt32BE(20)]
}

test('what cannot work is refused before a build starts', () => {
  const cases = [
    [[...minimal, '--designs', 'console,no-such-design'], /no design called "no-such-design"/],
    [[...minimal, '--designs', '../lib'], /no design called/],
    [['--resume', 'tests/fixtures/broken.json', '--designs', 'console'], /has 6 problems:[^]*basics\.name is missing[^]*work must be a list/],
    [['--resume', 'tests/fixtures/none.json', '--designs', 'console'], /Could not read/],
    [['--designs', 'console'], /--resume is missing/],
    [minimal, /--designs is missing/],
    [[...minimal, '--designs', 'console', '--wait', 'soon'], /--wait must be a number/],
    [[...minimal, '--designs', 'console', '--colour'], /Usage:/],
    [[...minimal, '--designs', 'console', '--out', 'designs/console'], /--out cannot be inside designs/],
    [[...minimal, '--designs', 'console', '--out', 'out/room'], /--out cannot be inside out/],
  ]
  for (const [args, says] of cases) {
    const r = pretend(args)
    assert.equal(r.status, 1, `${args.join(' ')}\n${r.stderr}`)
    assert.match(r.stderr, says)
    assert.equal(r.stdout, '', 'nothing on stdout')
    assert.ok(!fs.existsSync(asked), `no build for ${args.join(' ')}`)
  }
})

test('a folder that cannot be used is refused before a build starts, and nothing is written', () => {
  const at = (name) => path.join(temp, 'refused', name)
  const put = (name, text = 'mine') => {
    fs.mkdirSync(path.dirname(at(name)), { recursive: true })
    fs.writeFileSync(at(name), text)
  }
  put('a-file')
  put('site/index.html', '<!doctype html><title>My own page</title>')
  for (const name of ['picture/console.png', 'sheet/contact-sheet.png', 'page/index.html']) fs.mkdirSync(at(name), { recursive: true })
  fs.symlinkSync(path.join(root, 'designs'), at('link'))
  fs.symlinkSync(root, at('home'))
  const cases = [
    ['.', /cannot be the folder of this repository/],
    [root, /cannot be the folder of this repository/],
    [at('home'), /cannot be the folder of this repository/],
    [at('link'), /cannot be inside designs/],
    [at('link/fit-test-room'), /cannot be inside designs/],
    [at('home/out/fit-test-room'), /cannot be inside out/],
    [at('site'), /index\.html was not written by this command/],
    [at('a-file'), /cannot be used: a file is in the way/],
    [at('a-file/room'), /cannot be used: a file is in the way/],
    [at('picture'), /console\.png is a folder/],
    [at('sheet'), /contact-sheet\.png is a folder/],
    [at('page'), /index\.html is a folder/],
  ]
  // on a disk that ignores case, these are the same folders under another spelling
  if (fs.existsSync(path.join(root, 'PACKAGE.JSON'))) cases.push(['Designs/fit-test-room', /cannot be inside designs/], ['OUT/fit-test-room', /cannot be inside out/])
  const all = () => fs.readdirSync(at(''), { recursive: true }).sort()
  const before = all()
  for (const [out, says] of cases) {
    const r = pretend([...minimal, '--designs', 'console', '--out', out, '--json'])
    assert.equal(r.status, 1, `${out}\n${r.stderr}`)
    assert.match(r.stderr, says)
    assert.doesNotMatch(r.stderr, /^\s+at /m, 'a plain message, no stack trace')
    assert.equal(r.stdout, '', 'nothing on stdout')
    assert.ok(!fs.existsSync(asked), `no build for ${out}`)
  }
  assert.deepEqual(all(), before)
  assert.equal(fs.readFileSync(at('site/index.html'), 'utf8'), '<!doctype html><title>My own page</title>')
  for (const f of ['designs/fit-test-room', 'out/fit-test-room', 'index.html', 'console.png']) assert.ok(!fs.existsSync(path.join(root, f)), f)
})

test('FIT=1 turns the saved build cache off, and without it the config is the one on origin/main', (t) => {
  // the config reads its settings when it is loaded, so each case gives it an environment of its own
  const load = (text, env) => {
    const module = {}
    new Function('module', '__dirname', 'process', text)(module, root, { env })
    return module.exports
  }
  const text = fs.readFileSync(path.join(root, 'next.config.js'), 'utf8')
  const plain = load(text, {})
  const fit = load(text, { FIT: '1' })
  assert.equal(fit.experimental.turbopackFileSystemCacheForBuild, false)
  assert.notEqual(plain.experimental?.turbopackFileSystemCacheForBuild, false)
  const main = spawnSync('git', ['show', 'origin/main:next.config.js'], { cwd: root, encoding: 'utf8' })
  if (main.status !== 0) return t.diagnostic('origin/main is not here, so the config was not compared with it')
  assert.deepEqual(plain, load(main.stdout, {}))
})

test('the build gets the résumé, the designs and FIT=1, and a failed build ends the run', () => {
  const r = pretend([...minimal, '--designs', 'console, blackboard,console', '--out', path.join(temp, 'failed')], 1, { SITE: '1' })
  assert.equal(r.status, 1)
  assert.match(r.stderr, /The build failed/)
  assert.equal(fs.readFileSync(asked, 'utf8').trim(), `run build RESUME=${path.join(root, 'tests/fixtures/minimal.json')} ONLY=console,blackboard FIT=1 SITE=`)
  assert.ok(!fs.existsSync(path.join(temp, 'failed')))
})

// "contact-sheet" is also the name of a design, so its picture must not land on the sheet
test('after a real build', async (t) => {
  const out = path.join(temp, 'room')
  const designs = ['--designs', 'contact-sheet,console']
  const status = () => spawnSync('git', ['status', '--porcelain', '--', 'designs'], { cwd: root, encoding: 'utf8' }).stdout
  let clean, real
  before(() => {
    clean = status()
    real = run([...minimal, ...designs, '--out', out, '--json'])
  })

  await t.test('the pictures, the page and the sheet are there, and --json lists them', () => {
    assert.equal(real.status, 0, real.stderr)
    assert.deepEqual(JSON.parse(real.stdout), {
      out,
      sheet: path.join(out, 'contact-sheet.png'),
      page: path.join(out, 'index.html'),
      designs: [
        { slug: 'contact-sheet', name: 'Contact Sheet', picture: path.join(out, 'contact-sheet-design.png'), problems: [] },
        { slug: 'console', name: 'Console', picture: path.join(out, 'console.png'), problems: [] },
      ],
    })
    assert.deepEqual(size(path.join(out, 'console.png')), [1280, 960])
    assert.deepEqual(size(path.join(out, 'contact-sheet-design.png')), [1280, 960])
    assert.equal(size(path.join(out, 'contact-sheet.png'))[0], 2000)
    const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8')
    for (const text of ['Tobias Wrenfield-Aldersgate', 'src="console.png"', 'src="contact-sheet-design.png"', '<h2>Contact Sheet</h2>']) assert.ok(html.includes(text), text)
    assert.ok(!/(src|href)="(https?:|\/)/.test(html), 'the page needs no server')
  })

  await t.test('nothing git keeps in designs/ has changed', () => assert.equal(status(), clean))

  await t.test('a page with a problem is still pictured, and the exit code is 2', () => {
    const demo = path.join(root, 'out/demo/console.html')
    const good = fs.readFileSync(demo)
    const to = path.join(temp, 'problem')
    try {
      fs.writeFileSync(demo, '<!doctype html><title>x</title><div style="width:3000px">wide</div><script>console.error("a lamp broke"); throw new Error("a wheel fell off")</script>')
      const r = pretend([...minimal, ...designs, '--out', to, '--wait', '100', '--json'])
      assert.equal(r.status, 2, r.stderr)
      const [fine, bad] = JSON.parse(r.stdout).designs
      assert.deepEqual(fine.problems, [])
      assert.match(bad.problems.join('\n'), /a lamp broke/)
      assert.match(bad.problems.join('\n'), /a wheel fell off/)
      assert.match(bad.problems.join('\n'), /scrolls sideways by 1\d\d\dpx/)
      assert.deepEqual(size(bad.picture), [1280, 960])
      assert.ok(fs.existsSync(path.join(to, 'contact-sheet.png')))
    } finally {
      fs.writeFileSync(demo, good)
    }
  })

  await t.test('a name that holds HTML is shown as text', () => {
    const resume = JSON.parse(fs.readFileSync(path.join(root, 'tests/fixtures/minimal.json'), 'utf8'))
    resume.basics.name = '<img src=x onerror=alert(1)> "Q" </title><script>alert(2)</script>'
    const file = path.join(temp, 'html.json')
    fs.writeFileSync(file, JSON.stringify(resume))
    // the same folder as the real run: a page that fit wrote itself may be replaced
    const r = pretend(['--resume', file, ...designs, '--out', out, '--wait', '100'])
    assert.equal(r.status, 0, r.stderr)
    const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8')
    const safe = '&lt;img src=x onerror=alert(1)&gt; &quot;Q&quot; &lt;/title&gt;&lt;script&gt;alert(2)&lt;/script&gt;'
    for (const text of [`<title>Fitting room: ${safe}</title>`, `<bdi>${safe}</bdi>`, `alt="${safe} in the design Console"`]) assert.ok(html.includes(text), text)
    assert.doesNotMatch(html, /<script|<img src=x/i)
  })

  await t.test('without a contact sheet the pictures and the page stay, and the exit code is 2', () => {
    // the sheet page asks for console.png and is told that it is not there
    const lose = path.join(temp, 'lose.mjs')
    const picture = path.join(out, 'console.png')
    fs.writeFileSync(lose, `import fs from 'node:fs'\nconst has = fs.existsSync\nfs.existsSync = (p) => p !== ${JSON.stringify(picture)} && has(p)\n`)
    assert.ok(fs.existsSync(path.join(out, 'contact-sheet.png')), 'a sheet from the run before')
    const r = pretend([...minimal, ...designs, '--out', out, '--wait', '100', '--json'], 0, { NODE_OPTIONS: `--import=${lose}` })
    assert.equal(r.status, 2, r.stderr)
    assert.match(r.stderr, /The contact sheet could not be made/)
    const said = JSON.parse(r.stdout)
    assert.deepEqual([said.sheet, said.page, said.designs.map((d) => d.problems)], [null, path.join(out, 'index.html'), [[], []]])
    assert.deepEqual(size(picture), [1280, 960])
    assert.ok(!fs.existsSync(path.join(out, 'contact-sheet.png')), 'the earlier sheet does not pass for this one')
    assert.ok(!fs.readFileSync(said.page, 'utf8').includes('contact-sheet.png'), 'the page does not lead to it')
  })

  await t.test('without Chrome the exit code is 3, and the message says how to look anyway', () => {
    // hides every browser from fs.existsSync, wherever this computer keeps it
    const hide = path.join(temp, 'hide.mjs')
    fs.writeFileSync(hide, "import fs from 'node:fs'\nconst has = fs.existsSync\nfs.existsSync = (p) => !/chrom/i.test(String(p)) && has(p)\n")
    const to = path.join(temp, 'blind')
    const r = pretend([...minimal, ...designs, '--out', to, '--json'], 0, { CHROME: '', NODE_OPTIONS: `--import=${hide}` })
    assert.equal(r.status, 3, r.stderr)
    assert.match(r.stderr, /npm run preview/)
    assert.match(r.stderr, /\/demo\/console/)
    const said = JSON.parse(r.stdout)
    assert.deepEqual([said.sheet, said.page, said.designs.map((d) => d.picture)], [null, null, [null, null]])
    assert.ok(!fs.existsSync(to))
  })
})
