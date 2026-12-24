#!/usr/bin/env node
// Checks every design concept brief against the registry and the template.
// Usage: node briefs/_tools/check.mjs [--ids 1-25] [--min 200] [--quiet]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d)
const min = Number(opt('--min', 200))
const range = opt('--ids', '')
const quiet = args.includes('--quiet')

const VOCAB = {
  layout: 'column broadsheet asym grid bento split scenes strip canvas scene3d pile desktop panels table spine radial spread poster sidebar collage thread feed deck depth onescreen film objects rows geomap sheet terminal nested'.split(' '),
  navigation: 'scroll pageturn pan dragobj open type arrows tabs filter hover draw knob scrub zoom walk gamepad arrange search layers hold deal container pins play choose swipe light assemble tune unfold roll'.split(' '),
  motion: 'still inkdraw typeon pageflip parallax physics morph wipe flicker glow mechanical fluid particle stepped camera fold grow scanline snap fade shutter spin bounce weave press zoomcont counter glitch float lightsweep'.split(' '),
}
const HEADINGS = ['Direction', 'Visual identity', 'Layout and navigation', 'Signature interaction', 'Motion', 'Storytelling', "Any person's content", 'Accessibility and fallback', 'Not this']
const RESUME_PARTS = ['About', 'Experience', 'Projects', 'Skills', 'Education', 'Contact']
// real brands, titles and products that must not appear in a public template
const BANNED = ['Apple', 'iPhone', 'macOS', 'Macintosh', 'Google', 'Material Design', 'Meta', 'Facebook', 'Amazon', 'Netflix', 'Microsoft', 'Windows 9', 'Fluent Design', 'Stripe', 'Vercel', 'NVIDIA', 'Cyberpunk 2077', 'PlayStation', 'PS5', 'Xbox', 'Nintendo', 'Game Boy', 'Valve', 'GTA', 'Grand Theft', 'Minecraft', 'Valorant', 'League of Legends', 'New York Times', 'NYT', 'The Guardian', 'Financial Times', 'The Economist', 'Severance', 'The Matrix', 'Inception', 'Dribbble', 'Lego', 'Polaroid', 'Post-it', 'Jupyter', 'Risograph', 'Tetris', 'Pac-Man', 'Mario', 'Zelda', 'Pokemon', 'Pokémon', 'Monopoly', 'IKEA', 'Spotify', 'Instagram', 'Twitter', 'Slack', 'Notion', 'Figma', 'VS Code', 'Excel', 'Photoshop', 'Ceefax', 'Kodak', 'Leica', 'Rolex', 'Moleskine', 'Sony', 'Walkman', 'Disney', 'Pixar', 'Marvel', 'Star Wars', 'Blade Runner', 'Tron', 'Wes Anderson', 'Studio Ghibli', 'Wikipedia', 'Bloomberg', 'Monocle', 'Vogue', 'Helvetica', 'Claymation', 'Rubik', 'IBM']
const bannedRe = new RegExp('(?<![A-Za-z])(' + BANNED.map((b) => b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![A-Za-z])')

const words = (s) => (s.match(/[A-Za-z0-9'’-]+/g) || []).length
const pad = (n) => String(n).padStart(3, '0')

// ---- registry
const rows = fs.readFileSync(path.join(dir, '_registry.tsv'), 'utf8').trim().split('\n').slice(1).map((l, i) => {
  const [slug, name, family, origin, layout, navigation, motion, storytelling, seed] = l.split('\t')
  return { id: i + 1, slug, name, family, origin, layout, navigation, motion, storytelling, seed }
})
const regErrors = []
const seen = { slug: new Map(), name: new Map(), triple: new Map() }
for (const r of rows) {
  for (const k of ['layout', 'navigation', 'motion']) if (!VOCAB[k].includes(r[k])) regErrors.push(`${r.slug}: unknown ${k} "${r[k]}"`)
  const triple = [r.layout, r.navigation, r.motion].join('+')
  for (const [k, v] of [['slug', r.slug], ['name', r.name], ['triple', triple]]) {
    if (seen[k].has(v)) regErrors.push(`${r.slug}: same ${k} as ${seen[k].get(v)} (${v})`)
    seen[k].set(v, r.slug)
  }
  if (bannedRe.test(r.name + ' ' + r.seed)) regErrors.push(`${r.slug}: banned name in registry`)
}

// ---- files
let [lo, hi] = [1, rows.length]
if (range) [lo, hi] = range.split('-').map(Number)
if (!hi) hi = lo
const section = (body, h) => {
  const m = body.match(new RegExp('^## ' + h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\n([\\s\\S]*?)(?=^## )', 'm'))
  return m ? m[1].trim() : null
}
const results = []
const directions = []
for (const r of rows) {
  if (r.id < lo || r.id > hi) continue
  const file = `${pad(r.id)}-${r.slug}.md`
  const p = path.join(dir, file)
  const errs = []
  if (!fs.existsSync(p)) {
    results.push({ ...r, file, errs: ['file missing'] })
    continue
  }
  const text = fs.readFileSync(p, 'utf8')
  const fm = text.match(/^---\n([\s\S]*?)\n---\n/)
  if (!fm) errs.push('no frontmatter')
  const meta = {}
  if (fm) for (const l of fm[1].split('\n')) { const i = l.indexOf(':'); if (i > 0) meta[l.slice(0, i).trim()] = l.slice(i + 1).trim().replace(/^["']|["']$/g, '') }
  const body = (fm ? text.slice(fm[0].length) : text) + '\n## \n'
  for (const k of ['slug', 'name', 'family', 'origin', 'layout', 'navigation', 'motion', 'storytelling']) if (meta[k] !== r[k]) errs.push(`frontmatter ${k} is "${meta[k]}", registry says "${r[k]}"`)
  if (Number(meta.id) !== r.id) errs.push(`frontmatter id is "${meta.id}", expected ${pad(r.id)}`)
  if (!['1', '2', '3'].includes(meta.complexity)) errs.push('complexity must be 1, 2 or 3')
  if (!['light', 'medium', 'heavy'].includes(meta.compute)) errs.push('compute must be light, medium or heavy')
  if (!new RegExp('^# ' + r.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'm').test(body)) errs.push('missing "# ' + r.name + '" title')
  const found = [...body.matchAll(/^## (.+?)\s*$/gm)].map((m) => m[1]).filter(Boolean)
  if (found.join('|') !== HEADINGS.join('|')) errs.push('sections must be exactly, in order: ' + HEADINGS.join(' / '))
  const sec = Object.fromEntries(HEADINGS.map((h) => [h, section(body, h) || '']))
  const dw = words(sec['Direction'])
  if (dw < 100 || dw > 150) errs.push(`Direction is ${dw} words, must be 100 to 150`)
  const total = words(body)
  if (total < 420 || total > 800) errs.push(`brief is ${total} words, must be 420 to 800`)
  const hex = new Set((sec['Visual identity'].match(/#[0-9a-fA-F]{6}\b/g) || []).map((h) => h.toLowerCase()))
  if (hex.size < 4 || hex.size > 6) errs.push(`Visual identity has ${hex.size} hex colours, must be 4 to 6`)
  for (const lab of ['**Palette:**', '**Typefaces:**', '**Texture and imagery:**']) if (!sec['Visual identity'].includes(lab)) errs.push(`Visual identity lacks ${lab}`)
  for (const part of RESUME_PARTS) if (!new RegExp('^\\|\\s*' + part + '\\s*\\|\\s*\\S.{12,}\\|\\s*$', 'm').test(sec['Storytelling'])) errs.push(`Storytelling table lacks a filled row for ${part}`)
  const any = sec["Any person's content"].toLowerCase()
  for (const [label, re] of [['no photo', /photo|portrait/], ['a long name or text', /long/], ['an empty or missing section', /empty|missing|none|no projects|absent/], ['many items', /many|fifteen|dozen|twenty|ten\b/], ['other scripts', /right-to-left|rtl|non-latin|script/]]) if (!re.test(any)) errs.push(`Any person's content does not cover ${label}`)
  if (words(sec["Any person's content"]) < 50) errs.push("Any person's content is under 50 words")
  const acc = sec['Accessibility and fallback'].toLowerCase()
  for (const [label, re] of [['reduced motion', /reduced motion/], ['keyboard', /keyboard/], ['390px phone', /390/], ['screen readers', /screen reader/]]) if (!re.test(acc)) errs.push(`Accessibility does not cover ${label}`)
  for (const h of ['Layout and navigation', 'Signature interaction', 'Motion', 'Not this']) if (words(sec[h]) < 30) errs.push(`${h} is under 30 words`)
  const others = rows.filter((o) => o.id !== r.id && sec['Not this'].includes(o.name))
  if (others.length < 2) errs.push('Not this must name at least two other concepts from the registry by their exact names')
  const bad = body.match(bannedRe)
  if (bad) errs.push(`banned brand or title: "${bad[0]}"`)
  if (/lorem ipsum|TODO|TBD|\.\.\.\s*\|/i.test(body)) errs.push('placeholder text left in')
  if (/[\u2014]/.test(body)) errs.push('em dash used; write a comma, colon or full stop')
  directions.push({ slug: r.slug, set: shingles(sec['Direction']) })
  results.push({ ...r, file, errs })
}
function shingles(s) {
  const w = s.toLowerCase().match(/[a-z']+/g) || []
  const out = new Set()
  for (let i = 0; i + 2 < w.length; i++) out.add(w[i] + ' ' + w[i + 1] + ' ' + w[i + 2])
  return out
}
// no two Directions may share much wording
const bySlug = Object.fromEntries(results.map((r) => [r.slug, r]))
for (let i = 0; i < directions.length; i++) for (let j = i + 1; j < directions.length; j++) {
  const a = directions[i], b = directions[j]
  if (!a.set.size || !b.set.size) continue
  let inter = 0
  for (const x of a.set) if (b.set.has(x)) inter++
  const jac = inter / (a.set.size + b.set.size - inter)
  if (jac > 0.12) { bySlug[a.slug].errs.push(`Direction wording overlaps ${b.slug} (${jac.toFixed(2)})`); bySlug[b.slug].errs.push(`Direction wording overlaps ${a.slug} (${jac.toFixed(2)})`) }
}

const passed = results.filter((r) => !r.errs.length)
const failed = results.filter((r) => r.errs.length)
if (!quiet) for (const r of failed) console.log(`FAIL ${r.file}\n  - ${r.errs.join('\n  - ')}`)
for (const e of regErrors) console.log('REGISTRY ' + e)
const full = !range
const ok = regErrors.length === 0 && failed.length === 0 && (!full || passed.length >= min)
console.log(`\nregistry: ${rows.length} concepts, ${regErrors.length} problems`)
console.log(`briefs checked: ${results.length} · passed: ${passed.length} · failed: ${failed.length}` + (full ? ` · required: ${min}` : ''))
console.log(ok ? 'RESULT: PASS' : 'RESULT: FAIL')
if (full) fs.writeFileSync(path.join(dir, '_tools', 'report.json'), JSON.stringify({ checkedAt: new Date().toISOString(), registry: rows.length, passed: passed.length, failed: failed.map((r) => ({ file: r.file, errs: r.errs })), result: ok ? 'PASS' : 'FAIL' }, null, 1))
process.exit(ok ? 0 : 1)
