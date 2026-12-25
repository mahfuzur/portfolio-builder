// Turns a résumé into entries on a year scale, and works out which skills each entry names.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['work', 'projects', 'skills', 'currently', 'education', 'contact']
export const KINDS = { job: 'Jobs', project: 'Projects', study: 'Study' }
const CHIPS = 8

// ---- words

const plain = (text) =>
  String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
const LOOSE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u // written without spaces
const words = (text) => String(text || '').match(/[\p{L}\p{N}\p{M}]+/gu) || []

// "Drawings", "drawing" and "draw" are one word; so are "waterfront" and "waterfronts"
function stem(word) {
  let w = plain(word)
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1)
  const cut = w.replace(/(ing|ed|er)$/, '')
  if (cut.length >= 4) w = cut.replace(/([bdgklmnprt])\1$/, '$1')
  return w
}
const keyOf = (text) => words(text).map(stem).join(' ') || plain(text)

// A text made ready for looking terms up in
const ready = (texts) => {
  const lines = texts.filter(Boolean)
  return { lines, stems: lines.map((t) => words(t).map(stem)), exact: lines.map(words) }
}

// Does the text name the term? All of its words, side by side. A term of three letters or fewer must match
// capitals and all ("CAD", "Go"), and one with signs in it ("C++", "Node.js") must match sign for sign.
function names(text, term) {
  if (LOOSE.test(term)) return text.lines.some((t) => t.includes(term))
  if (/[+#.]/.test(term)) {
    const safe = plain(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = new RegExp(`(^|[^\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}+#])`, 'u')
    return text.lines.some((t) => re.test(plain(t)))
  }
  const own = words(term)
  if (!own.length) return false
  const short = own.length === 1 && own[0].length <= 3
  const want = short ? own : own.map(stem)
  return (short ? text.exact : text.stems).some((line) => line.some((_, i) => want.every((w, j) => line[i + j] === w)))
}
// "Grading and drainage" is named by either half
const halves = (term) => {
  const bits = term.split(/\s+(?:and|&|\/)\s+|\s*[,/]\s*/i).filter(Boolean)
  return bits.length > 1 ? [term, ...bits] : [term]
}

// ---- time

// Whole years an entry touches, and where its bar starts and stops. The last year of an entry with no end is the
// scale's own last year, filled in later.
function when(e, open) {
  const y = (d) => Number(d.slice(0, 4))
  const month = (d) => (d.length > 4 ? Number(d.slice(5, 7)) : 0)
  if (!e.startDate && !e.endDate) return null
  const first = e.startDate || e.endDate
  const running = open && !e.endDate
  const last = e.endDate || first
  const span = {
    a: y(first),
    b: y(last),
    from: y(first) + (month(first) ? (month(first) - 1) / 12 : 0),
    to: y(last) + (month(last) ? month(last) / 12 : 1),
    running,
  }
  if (span.to <= span.from) Object.assign(span, { b: span.a, to: span.from + 1 / 12 })
  return span
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/

// the first sentence, and what is left after it
function opening(text) {
  const [first = '', ...rest] = paragraphs(text)
  const cut = first.match(/^[\s\S]{12,}?(?:[.!?…](?=\s+[^\p{Ll}\s])|[。！？])/u)
  const lead = cut ? cut[0] : first
  return [lead, [first.slice(lead.length).trim(), ...rest].filter(Boolean)]
}

const initials = (name) => {
  const w = name.split(/[\s-]+/).filter((x) => /[\p{L}\p{N}]/u.test(x))
  const pick = w.length > 1 ? [w[0], w[w.length - 1]] : w
  return pick.map((x) => Array.from(x)[0]).join('').toLocaleUpperCase()
}

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)

  const entry = (kind) => (e, i) => {
    const degree = [e.studyType, e.area].filter(Boolean).join(', ')
    const title = kind === 'job' ? e.position || e.name : kind === 'project' ? e.name : degree || e.institution
    const under = kind === 'job' ? (e.position ? e.name : '') : kind === 'study' ? (degree ? e.institution : '') : ''
    return {
      id: `${kind}-${i}`,
      kind,
      title,
      under,
      name: e.name || e.institution,
      span: when(e, true),
      years: period(e.startDate, e.endDate),
      open: !e.endDate && (kind === 'job' || Boolean(e.startDate)),
      text: e.summary || e.description || '',
      points: e.highlights || [],
      tags: e.keywords || [],
      url: e.url,
      cites: [],
      // an employer's name is not searched: "Something Design Ltd" says nothing about the job
      words: ready(kind === 'job' ? [e.position, e.summary, ...e.highlights] : kind === 'project' ? [e.name, e.description, ...e.highlights, ...e.keywords] : [degree]),
    }
  }
  const jobs = on('work') ? work.map(entry('job')) : []
  const things = on('projects') ? projects.map(entry('project')) : []
  const studies = on('education') ? education.map(entry('study')) : []
  const entries = [...jobs, ...things, ...studies]

  // ---- skills: every family, every skill in one, and every project tag. The same word twice is one skill.
  const found = new Map()
  const add = (label, terms, source) => {
    const key = keyOf(label)
    if (!key) return
    const t = found.get(key) || { id: key, label, source, terms: new Set() }
    terms.forEach((x) => t.terms.add(x))
    found.set(key, t)
  }
  const families = on('skills') ? skills : []
  families.forEach((f) => {
    f.keywords.forEach((k) => add(k, halves(k), 'skill'))
    add(f.name, [f.name, ...f.keywords.flatMap(halves)], 'family')
  })
  // a tag that is half of a skill's name ("Drainage" of "Grading and drainage") belongs to that skill
  const half = new Map()
  for (const t of found.values()) if (t.source === 'skill') for (const x of t.terms) if (!found.has(keyOf(x))) half.set(keyOf(x), t.id)
  if (on('skills')) things.forEach((p) => p.tags.forEach((t) => half.has(keyOf(t)) || add(t, [t], 'tag')))
  const given = settings?.cites && typeof settings.cites === 'object' ? settings.cites : {}
  const byHand = new Map(Object.entries(given).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [keyOf(k), v.map(String)]))
  for (const t of found.values()) {
    const terms = [...t.terms]
    const hand = byHand.get(t.id) || []
    for (const e of entries) if (hand.includes(e.name) || terms.some((x) => names(e.words, x))) e.cites.push(t.id)
  }
  const count = (id) => [...jobs, ...things].filter((e) => e.cites.includes(id)).length
  const all = [...found.values()].map(({ id, label, source }, i) => ({ id, label, source, i, total: count(id) }))
  const cited = all.filter((t) => t.total).sort((a, b) => b.total - a.total || a.i - b.i)
  const isCited = new Set(cited.map((t) => t.id))
  // skills nobody's entry names are still listed, by family, without a bar
  const listed = families
    .map((f) => ({ name: f.name, terms: f.keywords.filter((k) => !isCited.has(keyOf(k))) }))
    .filter((f) => f.terms.length || !isCited.has(keyOf(f.name)))

  // ---- about
  const [lead, rest] = opening(basics.summary)
  const current = work.filter((w) => !w.endDate)
  const outside = extras.outside || interests.map((i) => i.name).join(', ')
  const status = ['open', 'closed'].includes(settings?.status) ? settings.status : settings?.status === 'none' ? 'none' : 'auto'
  const now = on('currently')
    ? [
        extras.next && { label: 'Next', text: extras.next },
        extras.sideProject.name && { label: 'On the side', title: extras.sideProject.name, text: extras.sideProject.description, url: extras.sideProject.url },
        outside && { label: 'Away from work', text: outside },
      ].filter(Boolean)
    : []

  const contact = on('contact')
    ? [
        ...(basics.url ? [{ label: 'Website', text: plainUrl(basics.url), href: basics.url }] : []),
        ...basics.profiles.filter((p) => p.url).map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ]
    : []

  const dated = entries.filter((e) => e.span)
  return {
    name: basics.name,
    initials: initials(basics.name),
    label: basics.label,
    where: place(basics.location),
    lead,
    more: [
      { text: rest },
      { label: 'Why', text: paragraphs(extras.why) },
      { label: 'How', text: paragraphs(extras.how) },
    ].filter((x) => x.text.length),
    status,
    current: current.map((w) => ({ title: w.position || w.name, under: w.position ? w.name : '', since: w.startDate.slice(0, 4) })),
    now,
    email: on('contact') ? basics.email : '',
    contact,
    jobs,
    projects: things,
    studies,
    entries,
    skills: cited,
    chips: cited.slice(0, CHIPS),
    listed,
    termOf: (tag) => [keyOf(tag), half.get(keyOf(tag))].find((id) => isCited.has(id)) || null,
    first: dated.length ? Math.min(...dated.map((e) => e.span.a)) : null,
    last: dated.length ? Math.max(...dated.map((e) => e.span.b)) : null,
    running: dated.some((e) => e.span.running),
    rtl: RTL.test(basics.name + basics.label + basics.summary.slice(0, 80)),
  }
}

// The scale the bars and the range share. `today` is null until the visitor's own clock is known; until then
// something still running is drawn to the last year the résumé mentions.
export function scale(m, today) {
  if (m.first === null) return null
  const a = m.first
  const b = m.running && today ? Math.max(m.last, today.year) : m.last
  const n = b - a + 1
  const at = (y) => Math.min(100, Math.max(0, ((y - a) / n) * 100))
  const step = (most) => [1, 2, 5, 10, 20, 50].find((s) => n / s <= most) || 100
  const end = (s) => (s.running ? (today ? Math.max(today.at, s.from + 1 / 12) : b + 1) : s.to)
  return { a, b, n, at, wide: step(13), slim: step(6), end, lastYear: (s) => (s.running ? b : s.b) }
}

// Which entries pass. A filter with nothing chosen lets everything through; an entry without dates passes only
// while the whole range is open.
export function passes(entry, { range, kinds, skills }, axis) {
  if (kinds.length && !kinds.includes(entry.kind)) return false
  if (skills.length && !skills.some((id) => entry.cites.includes(id))) return false
  if (!range) return true
  return Boolean(entry.span) && entry.span.a <= range[1] && axis.lastYear(entry.span) >= range[0]
}
