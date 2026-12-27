#!/usr/bin/env node
// Writes out/catalog.json: every design's name, summary, tags and settings, for programs and agents that choose
// a design without opening the gallery. `npm run build` runs it last, because Next empties out/ when it builds.
// `npm run build:site` does not run it: a person's own site has one design and no catalogue.
// It always lists every design. ONLY limits what is built, not what is in the catalogue.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadCards } from '../lib/briefs.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'out')
// lib/briefs.mjs finds briefs/ from the working folder, so this works from any folder it is started in
process.chdir(root)
if (!fs.existsSync(path.join(out, 'index.html'))) {
  console.error('out/ is missing. Run `npm run build`: it builds the gallery and then writes the catalogue.')
  process.exit(1)
}
// only the gallery has design pages; a person's own site must not get a catalogue of 200 designs
if (!fs.existsSync(path.join(out, 'designs'))) {
  console.error('out/ holds a person\'s own site, not the gallery, so no catalogue is written. Run `npm run build` for the gallery.')
  process.exit(1)
}

// The gallery's cards have no layout, navigation, motion or storytelling, so those come from the registry.
const [head, ...rows] = fs.readFileSync(path.join(root, 'briefs/_registry.tsv'), 'utf8').trim().split('\n').map((l) => l.split('\t'))
const registry = new Map(rows.map((row) => [row[0], Object.fromEntries(head.map((key, i) => [key, row[i]]))]))

const records = loadCards()
  .filter(({ slug }) => fs.existsSync(path.join(root, 'designs', slug)))
  .map(({ slug, name, effort, cost }) => {
    const { family, origin, layout, navigation, motion, storytelling } = registry.get(slug)
    const { summary, settings } = JSON.parse(fs.readFileSync(path.join(root, 'designs', slug, 'design.json'), 'utf8'))
    return {
      slug,
      name,
      summary,
      family,
      origin,
      layout,
      navigation,
      motion,
      storytelling,
      complexity: effort,
      compute: cost,
      settings: Object.keys(settings),
      demo: `/demo/${slug}`,
      page: `/designs/${slug}`,
    }
  })

// one record per line, in the registry's order, so that two catalogues can be compared line by line
fs.writeFileSync(path.join(out, 'catalog.json'), `[\n${records.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`)
console.log(`catalogue: ${records.length} designs in out/catalog.json`)
