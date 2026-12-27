// EXPERIMENT (needs the owner): not part of the product yet
// Makes one person's site from a gallery that is already built, without running a Next build.
//
//   npm run build                       first (or ONLY=<slug> npm run build): the files are taken from out/
//   node scripts/experiments/pack-site.mjs --design <slug> --resume <file> --out <folder or file.zip>
//   options: --form json      the page is drawn when it loads, from resume.json (default html: the page is finished)
//            --gallery <dir>  a built gallery somewhere else (default out/)
//            --browser webkit or firefox (default: the Chrome on this computer)
//            --keep-address   leave the page calling itself /demo/<slug>, to see what that breaks
//            --json           print what was made as JSON
//
// The work is done in a real browser by pack-in-browser.mjs, the way the gallery would do it for a visitor. This
// script only opens the demo page, hands over the résumé and saves the zip that comes back. It uploads nothing.
import fs from 'node:fs'
import path from 'node:path'
import { launch, options, root, serve } from './serve.mjs'
import { unzip } from './zip.mjs'

const HERE = '/scripts/experiments'

// browser: already launched, so that many designs can be packed with one
export async function pack({ browser, gallery, design, resume, form = 'html', keepAddress = false }) {
  if (!fs.existsSync(path.join(gallery, 'demo', `${design}.html`))) throw new Error(`${path.join(gallery, 'demo', `${design}.html`)} is missing. Build the gallery first: ONLY=${design} npm run build`)
  const site = await serve(gallery, {
    [`${HERE}/pack-in-browser.mjs`]: path.join(root, 'scripts/experiments/pack-in-browser.mjs'),
    [`${HERE}/zip.mjs`]: path.join(root, 'scripts/experiments/zip.mjs'),
    '/lib/check-resume.mjs': path.join(root, 'lib/check-resume.mjs'),
    // STUB (needs the owner): the gallery does not serve this file. The product would add it as a script that is
    // loaded when the visitor asks for the zip. May the gallery grow by this one file?
    '/react-dom-server.js': path.join(root, 'node_modules/react-dom/cjs/react-dom-server.browser.production.js'),
  })
  const page = await browser.newPage({ viewport: { width: 1280, height: 960 } })
  const sent = []
  page.on('request', (r) => sent.push({ method: r.method(), url: r.url(), body: r.postData() || '' }))
  try {
    await page.goto(`${site.url}/demo/${design}`, { waitUntil: 'load' })
    // the page is ready to pack once its own design has been drawn
    await page.waitForFunction(() => window.next?.router?.components?.['/_app'] && document.getElementById('__next').childElementCount)
    const made = await page.evaluate(
      async ({ here, ...job }) => {
        const { packSite } = await import(`${here}/pack-in-browser.mjs`)
        const renderSource = await (await fetch('/react-dom-server.js')).text()
        const made = await packSite({ ...job, renderSource })
        if (made.errors) return made
        // bytes cannot cross to Node as they are
        const url = await new Promise((done) => Object.assign(new FileReader(), { onload: (e) => done(e.target.result) }).readAsDataURL(new Blob([made.zip])))
        return { ...made, zip: url.slice(url.indexOf(',') + 1) }
      },
      { here: HERE, slug: design, resume, form, root: !keepAddress },
    )
    if (made.errors) throw new Error(`The résumé has ${made.errors.length} problem${made.errors.length > 1 ? 's' : ''}:\n  - ${made.errors.join('\n  - ')}`)
    // the promise: the résumé stays in the browser. Anything but a plain GET to this server, or an address or a body
    // that carries a value from the résumé, breaks it.
    const words = [resume.basics.name, resume.basics.email].filter(Boolean).flatMap((w) => [w, encodeURIComponent(w)])
    const leaks = sent.filter((r) => !/^(data|blob):/.test(r.url) && (r.method !== 'GET' || r.body || !r.url.startsWith(site.url) || words.some((w) => r.url.includes(w))))
    if (leaks.length) throw new Error(`The résumé may have left the browser: ${leaks.map((r) => `${r.method} ${r.url}`).join(', ')}`)
    return { ...made, zip: Buffer.from(made.zip, 'base64'), requests: sent.length }
  } finally {
    await page.close()
    site.close()
  }
}

// Writes the zip, or unpacks that same zip into a folder
export async function save(archive, to) {
  if (to.endsWith('.zip')) {
    fs.mkdirSync(path.dirname(path.resolve(to)), { recursive: true })
    return fs.writeFileSync(to, archive)
  }
  if (fs.existsSync(to) && fs.readdirSync(to).length) throw new Error(`${to} is not empty. Name a new folder, or empty this one first.`)
  for (const [file, bytes] of await unzip(archive)) {
    fs.mkdirSync(path.dirname(path.join(to, file)), { recursive: true })
    fs.writeFileSync(path.join(to, file), bytes)
  }
}

async function main() {
  const o = options(process.argv.slice(2))
  if (typeof o.design !== 'string' || typeof o.resume !== 'string' || typeof o.out !== 'string') throw new Error('Usage: node scripts/experiments/pack-site.mjs --design <slug> --resume <file> --out <folder or file.zip>')
  if (o.form && !['html', 'json'].includes(o.form)) throw new Error('--form is html or json')
  const resume = JSON.parse(fs.readFileSync(o.resume, 'utf8'))
  const browser = await launch(o.browser)
  try {
    const made = await pack({ browser, gallery: path.resolve(o.gallery || path.join(root, 'out')), design: o.design, resume, form: o.form, keepAddress: Boolean(o['keep-address']) })
    await save(made.zip, o.out)
    const total = made.files.reduce((n, f) => n + f.bytes, 0)
    if (o.json) console.log(JSON.stringify({ design: o.design, out: path.resolve(o.out), zipBytes: made.zip.length, bytes: total, ms: made.ms, files: made.files }, null, 2))
    else console.log(`${o.design}: ${made.files.length} files, ${(total / 1e6).toFixed(2)} MB, ${(made.zip.length / 1e6).toFixed(2)} MB as a zip, packed in ${(made.ms.all / 1000).toFixed(1)} s\nwrote ${path.resolve(o.out)}`)
  } finally {
    await browser.close()
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.join(root, 'scripts/experiments/pack-site.mjs'))
  main().catch((e) => {
    console.error(e.message)
    process.exitCode = 1
  })
