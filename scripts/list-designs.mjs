#!/usr/bin/env node
// Writes the lists of built designs (designs/index.js, built.js, load.js and site.js) from the folders in designs/.
// It runs before every dev and build command, so adding a design is adding a folder: nothing to register.
// ONLY=slug (or ONLY=slug,other) lists just those designs. A build then skips every other design and its fonts,
// which is much faster on a first build. It also drops the other designs' fonts from the build cache, so the
// next full build downloads them all again: leave ONLY out once a full build has passed.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dir = path.join(root, 'designs')
const order = fs.readFileSync(path.join(root, 'briefs/_registry.tsv'), 'utf8').trim().split('\n').slice(1).map((l) => l.split('\t')[0])

const slugs = fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
const problems = []
for (const slug of slugs) {
  const at = path.join(dir, slug)
  if (!order.includes(slug)) problems.push(`designs/${slug}: no brief with that slug in briefs/_registry.tsv`)
  if (!fs.existsSync(path.join(at, 'index.jsx'))) problems.push(`designs/${slug}: index.jsx is missing`)
  if (!fs.existsSync(path.join(at, 'design.json'))) problems.push(`designs/${slug}: design.json is missing`)
  else {
    const info = JSON.parse(fs.readFileSync(path.join(at, 'design.json'), 'utf8'))
    if (info.slug !== slug) problems.push(`designs/${slug}/design.json: "slug" must be "${slug}"`)
    if (!info.name || !info.settings) problems.push(`designs/${slug}/design.json: needs "name" and "settings"`)
  }
}
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}

const all = slugs.length
const only = (process.env.ONLY || '').split(',').map((s) => s.trim()).filter(Boolean)
const unknown = only.filter((s) => !slugs.includes(s))
if (unknown.length) {
  console.error(`ONLY names ${unknown.map((s) => `"${s}"`).join(', ')}, but there is no such folder in designs/`)
  process.exit(1)
}
if (only.length) slugs.splice(0, slugs.length, ...slugs.filter((s) => only.includes(s)))
slugs.sort((a, b) => order.indexOf(a) - order.indexOf(b))
const NOTE = '// Written by scripts/list-designs.mjs from the folders in designs/. Do not edit: it is rewritten on every dev and build.'
const has = (slug, file) => fs.existsSync(path.join(dir, slug, file))
const write = (name, lines) => {
  const out = path.join(dir, name)
  const text = lines.join('\n')
  if (!fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== text) fs.writeFileSync(out, text)
}

// index.js: every design, each loaded when it is asked for. Only the demo pages import it. A page that imports
// it is built with the code and the fonts of every design within reach.
const lines = [NOTE, "import dynamic from 'next/dynamic'"]
slugs.forEach((slug, i) => {
  lines.push(`import info${i} from './${slug}/design.json'`)
  if (has(slug, 'preview.webp')) lines.push(`import preview${i} from './${slug}/preview.webp'`)
})
lines.push('', 'export const DESIGNS = [')
slugs.forEach((slug, i) => {
  const preview = has(slug, 'preview.webp') ? `preview: preview${i}, ` : ''
  lines.push(`  { ...info${i}, ${preview}Component: dynamic(() => import('./${slug}')) },`)
})
lines.push(']', '', 'export const findDesign = (slug) => DESIGNS.find((d) => d.slug === slug)', '')
write('index.js', lines)

// built.js: which designs are built and their pictures, with none of their code. The gallery's own pages
// import this one, so they do not carry the designs or their fonts.
const built = [NOTE]
slugs.forEach((slug, i) => has(slug, 'preview.webp') && built.push(`import preview${i} from './${slug}/preview.webp'`))
built.push('', 'export const BUILT = [')
slugs.forEach((slug, i) => built.push(`  { slug: '${slug}', preview: ${has(slug, 'preview.webp') ? `preview${i}` : 'null'} },`))
built.push(']', '', 'export const findBuilt = (slug) => BUILT.find((d) => d.slug === slug)', '')
write('built.js', built)

// load.js: a way to fetch each design and its settings, for the zip a visitor downloads (src/gallery/site-zip/pack.js).
// Unlike the Component in index.js, what it gives is there to be drawn at once.
const loaders = [NOTE, 'const both = async (info, code) => ({ ...(await info).default, Component: (await code).default })', '', 'export const LOADERS = {']
slugs.forEach((slug) => loaders.push(`  '${slug}': () => both(import('./${slug}/design.json'), import('./${slug}')),`))
loaders.push('}', '')
write('load.js', loaders)

// site.js: the one design of a person's own site, so that `npm run build:site` builds that design and no other.
// DESIGN=<slug> chooses it; without it, the first design in the catalogue.
const chosen = slugs.includes(process.env.DESIGN) ? process.env.DESIGN : slugs[0]
write('site.js', [NOTE, `import info from './${chosen}/design.json'`, `import Component from './${chosen}'`, '', 'export const DESIGN = { ...info, Component }', `export const SLUGS = ${JSON.stringify(slugs)}`, ''])
console.log(only.length ? `designs: ${slugs.length} of ${all} listed because ONLY is set (${slugs.join(', ')})` : `designs: ${slugs.length} built (${slugs.join(', ')})`)
