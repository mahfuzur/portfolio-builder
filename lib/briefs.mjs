// Reads the design briefs for the gallery: the registry, each brief's front matter and its text.
// Node only: pages call this from getStaticProps and getStaticPaths.
import fs from 'node:fs'
import path from 'node:path'

const dir = path.resolve(process.cwd(), 'briefs')

// Family keys as the registry writes them, with the names the gallery shows, in gallery order.
export const FAMILIES = {
  screen: 'Screens and software',
  print: 'Print and press',
  paper: 'Paper and desk',
  craft: 'Crafts and materials',
  art: 'Art',
  movement: 'Design movements and styles',
  place: 'Places',
  spatial: 'Spatial and abstract',
  stage: 'Stage, film and music',
  game: 'Games',
  science: 'Science',
  machine: 'Machines and instruments',
  nature: 'Nature',
}

export const SECTIONS = [
  'Direction',
  'Visual identity',
  'Layout and navigation',
  'Signature interaction',
  'Motion',
  'Storytelling',
  "Any person's content",
  'Accessibility and fallback',
  'Not this',
]

const pad = (n) => String(n).padStart(3, '0')
const firstSentence = (text) => (text.match(/^.*?[.!?](?=\s|$)/) || [text])[0]

let registry
function rows() {
  if (registry) return registry
  const lines = fs.readFileSync(path.join(dir, '_registry.tsv'), 'utf8').trim().split('\n').slice(1)
  registry = lines.map((line, i) => {
    const [slug, name, family, , , , , , seed] = line.split('\t')
    if (!FAMILIES[family]) throw new Error(`briefs/_registry.tsv: "${slug}" has a family the gallery does not know: "${family}"`)
    return { id: i + 1, number: pad(i + 1), slug, name, family, seed }
  })
  return registry
}

function read(row) {
  const file = `${row.number}-${row.slug}.md`
  const text = fs.readFileSync(path.join(dir, file), 'utf8')
  const fm = text.match(/^---\n([\s\S]*?)\n---\n/)
  if (!fm) throw new Error(`${file}: no front matter`)
  const meta = Object.fromEntries(fm[1].split('\n').map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]))
  return { file, meta, body: text.slice(fm[0].length) }
}

function sectionsOf(file, body) {
  const out = {}
  const parts = body.split(/^## /m).slice(1)
  for (const part of parts) {
    const nl = part.indexOf('\n')
    out[part.slice(0, nl).trim()] = part.slice(nl + 1).trim()
  }
  const found = Object.keys(out)
  if (found.join('|') !== SECTIONS.join('|')) throw new Error(`${file}: sections are not the nine the template asks for`)
  return out
}

// The colours of a brief, in the order it names them. Roles are not parsed: the first is the ground.
const colours = (visual) => [...new Set((visual.match(/#[0-9a-fA-F]{6}\b/g) || []).map((h) => h.toLowerCase()))]

function card(row) {
  const { file, meta, body } = read(row)
  const sec = sectionsOf(file, body)
  const colors = colours(sec['Visual identity'])
  if (colors.length < 4 || colors.length > 6) throw new Error(`${file}: ${colors.length} colours, the gallery expects 4 to 6`)
  return {
    number: row.number,
    slug: row.slug,
    name: row.name,
    family: row.family,
    line: firstSentence(row.seed),
    colors,
    effort: Number(meta.complexity),
    cost: meta.compute,
  }
}

// Everything a gallery card needs, for all briefs, in catalogue order.
let cards
export function loadCards() {
  // every design page asks for these, so the briefs are read once for each build worker
  cards ||= rows().map(card)
  return cards
}

// ---- brief text -> blocks the page can draw without a markdown library.
// The briefs use only paragraphs, bullet lists, one table, **bold** and `code`. Anything else stops the build.
function inline(text, file, names) {
  const out = []
  for (const piece of text.split(/(\*\*[^*]+\*\*|`[^`]+`)/)) {
    if (!piece) continue
    if (piece.startsWith('**')) out.push({ b: piece.slice(2, -2) })
    else if (piece.startsWith('`')) out.push({ code: piece.slice(1, -1) })
    else {
      if (/\*\*|`|\]\(/.test(piece)) throw new Error(`${file}: markup the gallery cannot draw in "${piece.slice(0, 60)}"`)
      if (names) out.push(...linked(piece, names))
      else out.push({ t: piece })
    }
  }
  return out
}

// In "Not this", the names of neighbouring designs become links to them.
function linked(text, names) {
  const out = []
  let last = 0
  for (const m of text.matchAll(names.re)) {
    if (m.index > last) out.push({ t: text.slice(last, m.index) })
    out.push({ link: m[0], slug: names.slugs[m[0]] })
    last = m.index + m[0].length
  }
  if (last < text.length) out.push({ t: text.slice(last) })
  return out
}

function blocks(text, file, names) {
  const out = []
  const lines = text.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!line.trim()) continue
    if (line.startsWith('- ')) {
      const items = []
      for (; i < lines.length && lines[i].startsWith('- '); i++) items.push(inline(lines[i].slice(2), file, names))
      i--
      out.push({ ul: items })
    } else if (line.startsWith('|')) {
      const table = []
      for (; i < lines.length && lines[i].startsWith('|'); i++) table.push(lines[i].trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()))
      i--
      const [head, rule, ...body] = table
      if (!rule || !rule.every((c) => /^:?-+:?$/.test(c)) || body.some((r) => r.length !== head.length)) throw new Error(`${file}: a table the gallery cannot draw`)
      out.push({ head: head.map((c) => inline(c, file)), rows: body.map((r) => r.map((c) => inline(c, file))) })
    } else if (/^(#|>|\d+\. |\s)/.test(line)) {
      throw new Error(`${file}: a line the gallery cannot draw: "${line.slice(0, 60)}"`)
    } else {
      out.push({ p: inline(line, file, names) })
    }
  }
  return out
}

// One brief in full, with its neighbours in catalogue order.
export function loadBrief(slug) {
  const all = rows()
  const i = all.findIndex((r) => r.slug === slug)
  if (i < 0) throw new Error(`No brief called "${slug}"`)
  const row = all[i]
  const { file, body } = read(row)
  const sec = sectionsOf(file, body)

  const others = all.filter((r) => r.slug !== slug).sort((a, b) => b.name.length - a.name.length)
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const names = {
    re: new RegExp(`(?<![\\p{L}\\p{N}])(?:${others.map((r) => esc(r.name)).join('|')})(?![\\p{L}\\p{N}])`, 'gu'),
    slugs: Object.fromEntries(others.map((r) => [r.name, r.slug])),
  }
  const step = (r) => r && { number: r.number, slug: r.slug, name: r.name }
  return {
    ...card(row),
    lede: row.seed,
    sections: SECTIONS.map((title) => ({ title, blocks: blocks(sec[title], file, title === 'Not this' ? names : null) })),
    prev: step(all[i - 1]) || null,
    next: step(all[i + 1]) || null,
  }
}

export const briefSlugs = () => rows().map((r) => r.slug)
