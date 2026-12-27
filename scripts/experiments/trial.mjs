// EXPERIMENT (needs the owner): not part of the product yet
// Packs several designs and compares each with the site a real build made of it.
//
//   node scripts/experiments/trial.mjs --gallery <built gallery> --sites <folder> --resume <file> --work <folder>
//        [--form json] [--keep-address] [--only slug,slug]
//
// <folder>/<slug>/ in --sites is a copy of out/ after RESUME=<file> DESIGN=<slug> npm run build:site.
import fs from 'node:fs'
import path from 'node:path'
import { compare, control } from './compare-sites.mjs'
import { pack, save } from './pack-site.mjs'
import { launch, options } from './serve.mjs'

const o = options(process.argv.slice(2))
const resume = JSON.parse(fs.readFileSync(o.resume, 'utf8'))
const kind = `${o.form || 'html'}${o['keep-address'] ? '-address' : ''}`
const slugs = fs.readdirSync(o.sites).filter((s) => !o.only || o.only.split(',').includes(s))
const browser = await launch(o.browser)
const rows = []
try {
  if (kind === 'html') {
    const caught = await control(browser, path.join(o.sites, slugs[0]), path.join(o.work, 'control'))
    if (caught.kept || !caught.problems.length) throw new Error('The comparison cannot see a mismatch, so its results mean nothing')
  }
  for (const design of slugs) {
    const packed = path.join(o.work, kind, design)
    fs.rmSync(packed, { recursive: true, force: true })
    const made = await pack({ browser, gallery: path.resolve(o.gallery), design, resume, form: o.form, keepAddress: Boolean(o['keep-address']) })
    await save(made.zip, packed)
    const row = await compare({ browser, packed, built: path.join(o.sites, design), shots: path.join(o.work, 'shots', kind), name: design })
    rows.push({ ...row, zipBytes: made.zip.length, files: made.files.length, ms: made.ms })
    console.log(JSON.stringify({ design, ...row, name: undefined }))
  }
} finally {
  await browser.close()
  fs.writeFileSync(path.join(o.work, `${kind}.json`), JSON.stringify(rows, null, 1))
}
