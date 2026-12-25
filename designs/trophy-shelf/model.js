// Turns a résumé into a collection: entries, the medallions standing in each, and the skills that earned them.
import { host, paragraphs, period, place, plainUrl, slugify, year } from '../../lib/format'
import { RELIEFS } from './Medallion'

export const KINDS = { work: 'Work', projects: 'Projects', study: 'Study' }
export const TAGGED = { about: 'About', work: 'Work', projects: 'Project', study: 'Study' }
const SECTIONS = ['about', 'work', 'projects', 'study', 'skills', 'contact']
export const FULL = 12 // medallions on one entry's shelf before "and more"

export function hash(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}

/* ---------- words ---------- */

const plain = (t) => String(t).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
const tokens = (t) => plain(t).match(/[\p{L}\p{N}][\p{L}\p{N}+#]*/gu) || []
// "Waterfronts" and "waterfront", "planting" and "plants" are the same word here
const stem = (w) => {
  let x = w.toLowerCase()
  if (x.length > 4) x = x.replace(/ies$/, 'y').replace(/(x|ch|sh|ss)es$/, '$1').replace(/([^su])s$/, '$1')
  if (x.length > 5) x = x.replace(/(ing|ed)$/, '')
  return x.length > 4 ? x.replace(/e$/, '') : x
}
// words too common in any trade to prove that a sentence is about the skill
const COMMON = new Set(['design', 'work', 'skill', 'management', 'develop', 'development', 'general', 'basic', 'advanced', 'method', 'tool', 'software', 'system', 'service', 'of', 'the', 'for', 'in', 'with', 'to', 'a', 'on'].map(stem))
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u

// "Grading and drainage" is two skills in one; a sentence that names either names it
const parts = (tag) =>
  tag
    .split(/\s+(?:and|or)\s+|\s*[&/,;]\s*/i)
    .map((p) => {
      const all = tokens(p)
      const telling = all.filter((w) => !COMMON.has(stem(w)))
      return telling.length ? telling : all
    })
    .filter((p) => p.length)

const bag = (text) => {
  const raw = tokens(text)
  return { text: plain(text).toLowerCase(), raw: new Set(raw), stems: new Set(raw.map(stem)) }
}
const speaks = (tag, b) =>
  UNSPACED.test(tag.name)
    ? b.text.includes(plain(tag.name).toLowerCase())
    : // a name of one to three letters ("Go", "C++") has to be written just so
      tag.parts.some((p) => p.every((w) => (w.length < 4 ? b.raw.has(w) : b.stems.has(stem(w)))))

const keyOf = (words) => words.map(stem).sort().join(' ')

/* ---------- reliefs ---------- */

// A word in the sentence may suggest its relief; otherwise the sentence's hash picks one.
const HINTS = [
  ['bridge', /\b(bridges?|boardwalks?|decks?|connect(ed|ing)?|link(ed|ing)?)\b/i],
  ['leaf', /\b(plant(ed|ing|s)?|trees?|gardens?|meadows?|species|green|ecolog\w+|farm\w*)\b/i],
  ['book', /\b(schools?|pupils?|students?|class(es|rooms?)?|taught|teach\w*|books?|wrote|published|courses?)\b/i],
  ['star', /\b(won|awards?|awarded|prizes?|first|best|honou?rs?)\b/i],
  ['wave', /\b(water\w*|rain|storms?|rivers?|sea|harbou?r|tid(e|al))\b/i],
  ['key', /\b(opened|founded|started|launch\w*|set up|secur\w+|access)\b/i],
  ['gear', /\b(built|engines?|machin\w+|automat\w+|systems?|rebuilt)\b/i],
  ['compass', /\b(led|lead|guid(ed|ing)|direct(ed|ing)|plann(ed|ing)|map(s|ped)?)\b/i],
]
function relief(text, used, chosen) {
  if (chosen) return chosen
  const hint = HINTS.find(([name, re]) => re.test(text) && !used.has(name))
  if (hint) return hint[0]
  const at = hash(text) % RELIEFS.length
  for (let i = 0; i < RELIEFS.length; i++) {
    const name = RELIEFS[(at + i) % RELIEFS.length]
    if (!used.has(name)) return name
  }
  return RELIEFS[at]
}

/* ---------- colours ---------- */

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const rgb = (hex) => {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
}
const light = (c) => {
  const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}
const COLOURS = { baize: '#10261f', pane: '#173329', ivory: '#efe9d8', brass: '#c9a24b', bronze: '#5d5a44', red: '#c8553d' }

function palette(given) {
  const c = Object.fromEntries(Object.entries(COLOURS).map(([k, v]) => [k, HEX.test(given?.[k] || '') ? given[k] : v]))
  // words on a lit chip are ivory: the red behind them is deepened until they read
  let fill = rgb(c.red)
  const ivory = rgb(c.ivory)
  for (let i = 0; i < 20 && contrast(fill, ivory) < 4.6; i++) fill = fill.map((v) => v * 0.94)
  const ink = contrast(rgb(c.baize), rgb(c.brass)) >= contrast(ivory, rgb(c.brass)) ? c.baize : c.ivory
  return { ...Object.fromEntries(Object.entries(c).map(([k, v]) => [`--${k}`, v])), '--red-fill': `rgb(${fill.map(Math.round).join(' ')})`, '--on-brass': ink }
}

/* ---------- the collection ---------- */

const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/gu
const count = (t, re) => (t.match(re) || []).length
// letters that have no capitals to speak of, or that condensed capitals would do no favours
export const foreign = (t) => /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(t || '')
export const firstSentence = (t) => (paragraphs(t)[0] || '').match(/^.+?[.!?。！？؟](?=\s|$)|^.+[。！？]|^.+$/su)?.[0] || ''

export function collection(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const has = (k) => wanted.includes(k)
  const chosen = settings?.reliefs && typeof settings.reliefs === 'object' ? settings.reliefs : {}

  const ids = new Map()
  const entry = (kind, i, e) => {
    const base = slugify(e.name) || `${kind}-${i + 1}`
    const n = (ids.get(base) || 0) + 1
    ids.set(base, n)
    const id = n > 1 ? `${base}-${n}` : base
    const from = +year(e.startDate) || +year(e.endDate) || null
    const to = +year(e.endDate) || (from ? Infinity : null)
    const own = Array.isArray(chosen[e.name]) ? chosen[e.name] : [chosen[e.name]]
    const used = new Set()
    const medals = e.medals.map((text, k) => {
      if (used.size === RELIEFS.length) used.clear()
      const pick = relief(text, used, RELIEFS.includes(own[k]) ? own[k] : null)
      used.add(pick)
      return { id: `${id}:${k}`, text, relief: pick }
    })
    return { ...e, id, kind, from, to, when: period(e.startDate, e.endDate), medals, keywords: e.keywords || [], story: paragraphs(e.story) }
  }

  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')
  let entries = [
    ...(has('work') ? work.map((w, i) => entry('work', i, { ...w, sub: w.position, story: w.summary, medals: w.highlights })) : []),
    ...(has('projects') ? projects.map((p, i) => entry('projects', i, { ...p, sub: '', story: p.description, medals: p.highlights })) : []),
    ...(has('study') ? education.map((e, i) => entry('study', i, { ...e, name: e.institution, sub: '', story: '', medals: degree(e) ? [degree(e)] : [] })) : []),
  ]
  // newest first, whatever kind it is; entries without a date keep the résumé's order, at the end
  const end = (e) => (e.to === Infinity ? 9999 : e.to)
  entries = [...entries.filter((e) => e.from).sort((a, b) => end(b) - end(a) || b.from - a.from), ...entries.filter((e) => !e.from)]

  /* skills: every keyword of the résumé's skills, then the words its projects are filed under */
  const tags = []
  const known = new Map()
  const addTag = (name) => {
    const ps = parts(name)
    const key = ps.length ? keyOf(ps.flat()) : name.toLowerCase()
    if (!known.has(key)) {
      const tag = { id: `t${tags.length}`, name, parts: ps }
      tags.push(tag)
      known.set(key, tag)
      if (ps.length > 1) for (const p of ps) if (!known.has(keyOf(p))) known.set(keyOf(p), tag)
    }
    return known.get(key)
  }
  let groups = []
  if (has('skills')) {
    groups = skills.map((g) => ({ name: g.name, tags: (g.keywords.length ? g.keywords : [g.name]).map((k) => ({ name: k, tag: addTag(k) })), alone: !g.keywords.length }))
    for (const e of entries) e.keywords.forEach(addTag)
  }
  for (const t of tags) {
    t.names = new Set() // entries that mention it at all
    t.earned = new Set() // medallions it produced
  }
  for (const e of entries) {
    const filed = e.keywords.map(bag)
    const about = bag([e.name, e.sub, ...e.story].join('. '))
    const each = e.medals.map((m) => bag(m.text))
    e.tags = tags.filter((t) => {
      // filed under the skill by the person: everything done there was done with it
      const whole = filed.some((b) => speaks(t, b))
      each.forEach((b, i) => (whole || speaks(t, b)) && t.earned.add(e.medals[i].id))
      if (whole || speaks(t, about) || e.medals.some((m) => t.earned.has(m.id))) t.names.add(e.id)
      return t.names.has(e.id)
    })
  }
  const live = tags.filter((t) => t.names.size).sort((a, b) => b.earned.size - a.earned.size)

  /* years: only offered when there is a span to choose from */
  const dated = entries.filter((e) => e.from)
  const all = dated.flatMap((e) => [e.from, e.to === Infinity ? e.from : e.to])
  const years = all.length ? { min: Math.min(...all), max: Math.max(...all), now: dated.some((e) => e.to === Infinity) } : null

  const links = has('contact')
    ? [
        basics.email && ['Email', basics.email, `mailto:${basics.email}`],
        basics.url && ['Website', plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => [p.network || host(p.url), p.username || plainUrl(p.url), p.url]),
      ].filter(Boolean)
    : []

  const outside = extras.outside || interests.map((i) => i.name).join(', ')
  const about = has('about')
    ? {
        account: [...paragraphs(basics.summary), ...paragraphs(extras.why)],
        asides: [['How I work', extras.how], ['Away from work', outside], ['What comes next', extras.next]].filter(([, t]) => t).map(([h, t]) => [h, paragraphs(t)]),
        side: extras.sideProject.name ? { ...extras.sideProject, relief: relief(`${extras.sideProject.name} ${extras.sideProject.description}`, new Set(), RELIEFS.includes(chosen[extras.sideProject.name]) ? chosen[extras.sideProject.name] : null) } : null,
      }
    : { account: [], asides: [], side: null }
  const collector = about.account.length || about.asides.length || about.side || groups.length ? { id: 'the-collector', kind: 'about', name: 'The collector', ...about, groups } : null
  while (collector && ids.has(collector.id)) collector.id += '-'

  const said = [basics.name, basics.label, basics.summary].join(' ')
  const right = count(said, RTL)
  return {
    basics,
    where: place(basics.location),
    line: has('about') ? firstSentence(basics.summary) || firstSentence(extras.why) : '',
    entries,
    collector,
    tags: live,
    kinds: Object.keys(KINDS).filter((k) => entries.some((e) => e.kind === k)),
    years: years && years.max > years.min ? years : null,
    links,
    rtl: right > count(said, /\p{L}/gu) / 2,
    colours: palette(settings?.colors),
    felt: settings?.felt !== false,
  }
}

// How many skill chips fill two rows of the sidebar, leaving room for the button that shows the rest
export function twoRows(tags) {
  const wide = (t) => Math.min(256, 33 + [...t.name].length * 6.6)
  const rows = [285, 216]
  let r = 0
  let at = 0
  for (let i = 0; i < tags.length; i++) {
    if (at + wide(tags[i]) > rows[r]) {
      r++
      at = 0
      if (r === rows.length || wide(tags[i]) > rows[r]) return Math.max(2, i)
    }
    at += wide(tags[i])
  }
  return tags.length
}

export const decade = (e, years) => {
  if (!e.from) return 'No date'
  const y = e.to === Infinity ? Math.max(years?.max || 0, e.from) : e.to
  return `${Math.floor(y / 10) * 10}s`
}
