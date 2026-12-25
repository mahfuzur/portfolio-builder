// Turns a résumé into a wall: what hangs on the board, what its tags may say, and what lies on the bench.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { TOOL_NAMES } from './tools'
import { PIECE_NAMES } from './pieces'

export const FULL = 30 // tools the board holds before groups are rolled up
export const PARTS = ['about', 'skills', 'education', 'experience', 'projects', 'contact']

/* ---------- words ---------- */

export function hash(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  // stir, so that near names do not land near each other
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  return (h ^ (h >>> 13)) >>> 0
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const mostly = (text, re) => {
  const letters = Array.from(text || '').filter((c) => /\p{L}/u.test(c))
  return letters.length > 0 && letters.filter((c) => re.test(c)).length > letters.length / 2
}
export const isRtl = (text) => mostly(text, RTL)
const isForeign = (text) => mostly(text, /[^\p{Script=Latin}]/u)

const flat = (t) => String(t).replace(/\s+/g, ' ').trim()
const firstSentence = (t) => (flat(t).match(/^.*?(?:[.!?؟](?=\s|$)|[。！？]|$)/u) || [''])[0]
export function shorten(text, most) {
  const all = Array.from(flat(text))
  if (all.length <= most) return all.join('')
  const cut = all.slice(0, most - 1).join('')
  const word = cut.replace(/\s+\S*$/, '')
  return (word.length > most * 0.6 ? word : cut).replace(/[\s,;:.]+$/, '') + '…'
}

/* ---------- where a skill was used ----------
   A résumé does not say it, so it is looked for: a job or a project counts when its own words name the
   skill. Nothing is guessed, and the docket behind a tag quotes the words it was found in. */

const plain = (t) => String(t).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
const tokens = (t) => plain(t).match(/[\p{L}\p{N}][\p{L}\p{N}+#]*/gu) || []
const stem = (w) => {
  let x = w.toLowerCase()
  if (x.length > 4) x = x.replace(/ies$/, 'y').replace(/(x|ch|sh|ss)es$/, '$1').replace(/([^su])s$/, '$1')
  if (x.length > 5) x = x.replace(/(ing|ed)$/, '')
  return x.length > 4 ? x.replace(/e$/, '') : x
}
// words that go with any trade and so prove nothing
const COMMON = new Set(
  ['design', 'work', 'skill', 'management', 'develop', 'development', 'general', 'physical', 'basic', 'advanced', 'method', 'tool', 'software', 'system', 'service', 'of', 'the', 'for', 'in', 'with', 'to', 'a', 'on'].map(stem),
)
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u

// "Grading and drainage" is two skills in one: a sentence that names either names it
const termsOf = (name) =>
  name
    .split(/\s+(?:and|or)\s+|\s*[&/,;]\s*/i)
    .map((p) => {
      const all = tokens(p)
      const telling = all.filter((w) => !COMMON.has(stem(w)))
      return telling.length ? telling : all
    })
    .filter((p) => p.length)

function names(text, skill, terms) {
  if (UNSPACED.test(skill)) return plain(text).toLowerCase().includes(plain(skill).toLowerCase())
  const raw = new Set(tokens(text))
  const stems = new Set([...raw].map(stem))
  // a word of one to three letters has to be written just so
  return terms.some((t) => t.every((w) => (w.length < 4 ? raw.has(w) : stems.has(stem(w)))))
}
const sentences = (t) => paragraphs(t).flatMap((p) => flat(p).match(/.+?(?:[.!?؟](?=\s|$)|[。！？]|$)/gu) || []).map((x) => x.trim()).filter(Boolean)

/* ---------- colours ---------- */

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const rgb = (hex) => {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
}
const light = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}
const COLOURS = { board: '#3f6b5c', outline: '#f4f1e6', bench: '#b98a55', steel: '#c3c7c9', handle: '#c8452f', ink: '#1f2320' }
function palette(given) {
  const c = Object.fromEntries(Object.entries(COLOURS).map(([k, v]) => [k, typeof given?.[k] === 'string' && HEX.test(given[k]) ? given[k] : v]))
  // words painted on the board take the outline colour, unless that cannot be read on it
  const paint = contrast(c.outline, c.board) >= 4.5 ? c.outline : contrast('#ffffff', c.board) > contrast('#111311', c.board) ? '#ffffff' : '#111311'
  return { ...c, paint }
}

/* ---------- the wall ---------- */

const REPEAT = (list, h, used) => {
  // the hash picks; a shape already on the wall gives way to the next one until all have hung once
  if (used.size >= list.length) used.clear()
  let i = h % list.length
  const step = 1 + ((h >>> 8) % (list.length - 1))
  for (let k = 0; k < list.length * 2 && used.has(list[i]); k++) i = (i + (k < list.length ? step : 1)) % list.length
  used.add(list[i])
  return list[i]
}

// a docket on the clipboard holds this many lines; the rest is on the full docket
const LINES = 11
const WIDE = 35
function trim(points) {
  let left = LINES
  const out = []
  for (const p of points) {
    const need = Math.max(1, Math.ceil(Array.from(p.text).length / (WIDE - (p.point ? 3 : 0))))
    if (need <= left) {
      out.push(p)
      left -= need + 0.4
      continue
    }
    if (left >= 2) out.push({ ...p, text: shorten(p.text, Math.floor(left) * (WIDE - 4)) })
    return { shown: out, more: true }
  }
  return { shown: out, more: false }
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => PARTS.includes(k)) : PARTS
  const on = (k) => wanted.includes(k)
  const chosen = (key, name, list) => {
    const given = settings?.[key]
    const own = given && typeof given === 'object' && Object.hasOwn(given, name) ? given[name] : null
    return list.includes(own) ? own : null
  }

  const jobs = !on('experience')
    ? []
    : work.map((w, i) => {
        const body = [...paragraphs(w.summary).map((text) => ({ text })), ...w.highlights.map((text) => ({ text, point: true }))]
        const short = trim(body)
        return { id: `job-${i}`, title: w.position || w.name, where: w.position ? w.name : '', name: w.name, when: period(w.startDate, w.endDate), url: w.url, body, short: short.shown, more: short.more, words: [w.position, ...body.map((b) => b.text)] }
      })

  const usedPieces = new Set()
  const pieceFor = (name) => {
    const own = chosen('pieces', name, PIECE_NAMES)
    if (own) usedPieces.add(own)
    return own || REPEAT(PIECE_NAMES, hash(name), usedPieces)
  }
  const pieces = !on('projects')
    ? []
    : projects.map((p, i) => ({
        id: `piece-${i}`,
        title: p.name,
        name: p.name,
        when: period(p.startDate, p.endDate),
        url: p.url,
        body: [...paragraphs(p.description).map((text) => ({ text })), ...p.highlights.map((text) => ({ text, point: true }))],
        keywords: p.keywords,
        words: [p.name, p.description, ...p.highlights],
        shape: pieceFor(p.name),
      }))
  const side = extras.sideProject
  if (on('projects') && side.name)
    pieces.push({ id: 'piece-side', title: side.name, name: side.name, when: '', aside: 'Side project', url: side.url, body: paragraphs(side.description).map((text) => ({ text })), keywords: [], words: [side.name, side.description], shape: pieceFor(side.name) })

  /* skills */
  const places = [...jobs.map((j) => ({ ...j, kind: 'job' })), ...pieces.map((p) => ({ ...p, kind: 'piece' }))]
  const told = settings?.usedAt && typeof settings.usedAt === 'object' ? settings.usedAt : {}
  const usedAt = (name) => {
    const terms = termsOf(name)
    const by = Object.hasOwn(told, name) ? [told[name]].flat() : []
    const out = []
    for (const p of places) {
      const quote = p.words.flatMap(sentences).find((x) => names(x, name, terms))
      const filed = (p.keywords || []).find((k) => names(k, name, terms))
      if (!quote && !filed && !by.includes(p.name)) continue
      const same = out.find((o) => o.name === p.name && o.kind === p.kind)
      if (same) continue
      out.push({ id: p.id, kind: p.kind, name: p.name, when: p.when, quote: quote && quote !== p.name ? quote : '', filed: quote ? '' : filed || '' })
    }
    return out
  }
  const usedTools = new Set()
  const make = (name, group, i) => {
    const own = chosen('tools', name, TOOL_NAMES)
    if (own) usedTools.add(own)
    return { id: `skill-${i}`, name, group, places: usedAt(name), tool: own || REPEAT(TOOL_NAMES, hash(name), usedTools), other: isForeign(name) }
  }
  let count = 0
  const groups = !on('skills')
    ? []
    : skills.map((g) => ({ name: g.name, loose: !g.keywords.length, tools: (g.keywords.length ? g.keywords : [g.name]).map((k) => make(k, g.keywords.length ? g.name : '', count++)) }))
  // up to thirty things hang singly. With more, each group with several is rolled up, and what is still too much goes into one last roll.
  let hooks = groups.flatMap((g) => g.tools)
  if (hooks.length > FULL) {
    hooks = groups.flatMap((g, i) => (g.tools.length > 1 ? [{ roll: true, id: `roll-${i}`, name: g.name, tools: g.tools }] : g.tools))
    // single things first: a roll grows when it is opened
    hooks.sort((a, b) => Boolean(a.roll) - Boolean(b.roll))
    if (hooks.length > FULL) hooks = [...hooks.slice(0, FULL - 1), { roll: true, id: 'roll-rest', name: 'More', tools: hooks.slice(FULL - 1).flatMap((h) => (h.roll ? h.tools : [h])) }]
  }

  /* about */
  const outside = extras.outside || interests.map((i) => i.name).join(', ')
  const source = basics.summary || extras.why || extras.how || extras.outside || extras.next
  const line = on('about') ? firstSentence(source) : ''
  const rest = flat(source).slice(line.length).trim()
  const summary = basics.summary ? paragraphs(basics.summary) : []
  const about = on('about')
    ? [
        { text: summary },
        { title: 'Why I do this', text: paragraphs(extras.why) },
        { title: 'How I work', text: paragraphs(extras.how) },
        { title: 'Away from work', text: paragraphs(outside) },
        { title: 'What next', text: paragraphs(extras.next) },
      ].filter((b) => b.text.length)
    : []
  const note = shorten(line, 150)
  const noteMore = Boolean(line) && (Boolean(rest) || note !== flat(line) || about.length > 1)

  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
  const schools = on('education') ? education.map((e, i) => ({ id: `school-${i}`, title: degree(e) || e.institution, where: degree(e) ? e.institution : '', when: period(e.startDate, e.endDate), url: e.url })) : []

  const contact = !on('contact')
    ? []
    : [
        basics.email && ['Email', basics.email, `mailto:${basics.email}`],
        basics.url && ['Website', plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => [p.network || host(p.url), p.username || plainUrl(p.url), p.url]),
      ].filter(Boolean)

  // the name on one strip of tape, or two when it is long
  const name = flat(basics.name)
  const words = name.split(' ')
  let strips = [name]
  if (Array.from(name).length > 18 && words.length > 1) {
    let best = Infinity
    for (let i = 1; i < words.length; i++) {
      const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
      const longest = Math.max(...two.map((t) => Array.from(t).length))
      if (longest < best) [best, strips] = [longest, two]
    }
  }
  const size = (t) => Array.from(t).reduce((sum, c) => sum + (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(c) ? 1.02 : /[mwMW@]/.test(c) ? 0.72 : /[il.,'\s-]/.test(c) ? 0.27 : /\p{Lu}/u.test(c) ? 0.56 : 0.47), 0)

  return {
    name,
    strips,
    wide: Math.max(2, ...strips.map(size)),
    under: [basics.label, place(basics.location)].filter(Boolean),
    note,
    noteMore,
    about,
    hooks,
    skills: groups,
    schools,
    jobs,
    pieces,
    contact,
    rtl: isRtl(basics.summary || basics.name),
    colors: palette(settings?.colors),
  }
}
