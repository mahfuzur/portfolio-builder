// Turns a résumé into numbered sections of rows, and answers questions about them.
// Plain functions, no browser: the same code runs in the build and on the page.
import { host, paragraphs, place, plainUrl, year } from '../../lib/format'

export const KINDS = ['experience', 'projects', 'capabilities', 'education']
export const TITLES = {
  summary: 'Summary',
  experience: 'Experience',
  projects: 'Projects',
  capabilities: 'Capabilities',
  education: 'Education',
  contact: 'Contact',
}
const LONG = 260 // characters a cell holds before the rest moves to a note

/* ---------- finding a tag in a text ---------- */

const WORD = /[\p{L}\p{N}\p{M}]+(?:[.'’][\p{L}\p{N}]+)*[+#]*/gu
// scripts written without spaces between words are searched as plain text instead
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}]/u

// "Waterfronts" and "waterfront" count as one word; nothing cleverer than that is tried
function fold(word) {
  const w = word.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  if (w.length < 4 || !/^[a-z.'’-]+$/.test(w)) return w
  if (/(ss|us|is)$/.test(w)) return w
  if (/ies$/.test(w)) return w.slice(0, -3) + 'y'
  if (/(ch|sh|x|z|ss)es$/.test(w)) return w.slice(0, -2)
  return w.replace(/s$/, '')
}

const words = (text) => [...text.matchAll(WORD)].map((m) => ({ w: fold(m[0]), at: m.index, to: m.index + m[0].length }))

// "Grading and drainage" is cited by a row that names either. Short halves ("R&D") are left whole.
function phrases(label) {
  const parts = label.split(/\s+(?:and|or)\s+|\s*[,/&]\s*/i).filter(Boolean)
  const list = parts.length > 1 && parts.every((p) => p.trim().length > 2) ? parts : [label]
  return list.map((p) => (UNSPACED.test(p) ? { plain: p.trim().toLowerCase() } : { seq: words(p).map((x) => x.w) })).filter((p) => p.plain || p.seq.length)
}

// a tag's name in the address: "C++" and "C#" must stay two tags
const tagId = (label) => label.normalize('NFC').toLowerCase().replace(/\s+/g, '-')

const samePhrase = (a, b) => (a.plain ? a.plain === b.plain : Boolean(b.seq) && a.seq.join(' ') === b.seq.join(' '))

// [from, to] of every place in the text that names one of the phrases, in order, never overlapping
export function find(text, list) {
  if (!text || !list.length) return []
  const hits = []
  const ws = words(text)
  const low = text.toLowerCase()
  for (const p of list) {
    if (p.plain) {
      for (let i = low.indexOf(p.plain); i >= 0; i = low.indexOf(p.plain, i + p.plain.length)) hits.push([i, i + p.plain.length])
    } else {
      for (let i = 0; i + p.seq.length <= ws.length; i++)
        if (p.seq.every((w, n) => ws[i + n].w === w)) hits.push([ws[i].at, ws[i + p.seq.length - 1].to])
    }
  }
  hits.sort((a, b) => a[0] - b[0] || b[1] - a[1])
  return hits.filter((h, i) => i === 0 || h[0] >= Math.max(...hits.slice(0, i).map((x) => x[1])))
}

/* ---------- dates ---------- */

const num = (date) => (date ? +year(date) : null)

// A job with no end is still going on. Anything else with one date happened then.
function span(start, end, open) {
  const a = num(start)
  const b = num(end)
  if (a === null && b === null) return null
  if (a === null) return [b, b]
  if (b === null) return [a, open ? Infinity : a]
  return [Math.min(a, b), Math.max(a, b)]
}

function when(start, end, open) {
  if (!start) return end || ''
  if (!end) return open ? `${start} to now` : start
  return start === end ? start : `${start} to ${end}`
}

const spanText = ([a, b]) => (b === Infinity ? `${a} to now` : a === b ? `${a}` : `${a} to ${b}`)

function mergeSpans(list) {
  const out = []
  for (const [a, b] of [...list].sort((x, y) => x[0] - y[0])) {
    const last = out[out.length - 1]
    if (last && a <= last[1] + 1) last[1] = Math.max(last[1], b)
    else out.push([a, b])
  }
  return out
}

/* ---------- long text ---------- */

function clip(text) {
  const room = text.slice(0, LONG)
  const stops = [...room.matchAll(/[.!?。！？؟](?=\s|$)/g)]
  const stop = stops.length ? stops[stops.length - 1].index + 1 : 0
  return stop > LONG / 3 ? room.slice(0, stop) : room.replace(/\s+\S*$/, '') + '…'
}

// the first sentence stands under the name; the rest goes into the table of facts
function firstSentence(summary) {
  const [first = '', ...rest] = paragraphs(summary)
  const m = first.match(/^.*?(?:[.!?؟]+(?=\s+[^\p{Ll}\s])|[。！？]+)/su)
  const head = m && m[0].length > 12 ? m[0] : first
  return [head, [first.slice(head.length).trim(), ...rest].filter(Boolean).join(' ')]
}

const RTL = /[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}]/gu
const LETTER = /\p{L}/gu

/* ---------- the sheet ---------- */

export function buildModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : Object.keys(TITLES)
  const want = (k) => wanted.includes(k)

  const notes = []
  const note = (text, row = '') => {
    notes.push({ n: notes.length + 1, text, row })
    return notes.length
  }
  // a text for a cell: whole when it fits, otherwise its start and the number of the note with the rest
  const cell = (text, row) => (text.length > LONG * 1.25 ? { text: clip(text), note: note(text, row) } : { text })

  const dates = [...work, ...projects, ...education].flatMap((x) => [x.startDate, x.endDate]).filter(Boolean)
  const latest = dates.reduce((a, b) => (b > a ? b : a), '')
  const revision = latest && { date: latest, note: note('The revision is the latest date given anywhere on this sheet.') }

  // which sections there will be, so that rows can be numbered as they are made
  const current = work.filter((w) => !w.endDate)
  const post = (w) => [w.position, w.name].filter(Boolean).join(', ')
  let [sentence, rest] = firstSentence(basics.summary)
  const derived = !sentence && !basics.label && work.length > 0
  if (derived) sentence = `${post(current[0] || work[0])}.`

  const jobSpans = work.map((w) => span(w.startDate, w.endDate, true))
  const allSpans = [...jobSpans, ...[...projects, ...education].map((x) => span(x.startDate, x.endDate))].filter(Boolean)
  const covered = allSpans.length ? [Math.min(...allSpans.map((x) => x[0])), Math.max(...allSpans.map((x) => x[1]))] : null
  const facts = [
    ['Occupation', basics.label],
    ['Location', place(basics.location)],
    [current.length > 1 ? 'Current posts' : 'Current post', derived ? '' : current.map(post).join('; ')],
    ['Period covered', covered ? spanText(covered) : '', 'date'],
    ['Description', rest],
    ['Reason for work', extras.why.replace(/\s+/g, ' ')],
    ['Method', extras.how.replace(/\s+/g, ' ')],
    ['Next', extras.next.replace(/\s+/g, ' ')],
    ['Outside work', (extras.outside || interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)).join(', ')).replace(/\s+/g, ' ')],
  ].filter(([, v]) => v)
  const factRows = facts.map(([label, text, type]) => ({ label, text, type }))

  const figure = settings?.figure !== false && want('experience') && jobSpans.some(Boolean)
  const contact = [
    basics.email && ['Email', basics.email, `mailto:${basics.email}`],
    basics.url && ['Website', plainUrl(basics.url), basics.url],
    ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
  ].filter(Boolean)
  const side = extras.sideProject
  const caps = []
  const known = new Set()
  for (const k of skills)
    for (const name of k.keywords.length ? k.keywords : [k.name]) {
      const id = tagId(name)
      if (known.has(id)) continue
      known.add(id)
      caps.push({ id, name, group: k.keywords.length ? k.name : '' })
    }

  const has = {
    summary: factRows.length > 0,
    experience: work.length > 0,
    projects: projects.length > 0 || Boolean(side.name),
    capabilities: caps.length > 0,
    education: education.length > 0,
    contact: contact.length > 0,
  }
  const sections = Object.keys(TITLES)
    .filter((k) => want(k) && has[k])
    .map((k, i) => ({ key: k, no: i + 1, title: TITLES[k] }))
  const no = (k) => sections.find((x) => x.key === k)?.no
  if (no('summary')) for (const f of factRows) Object.assign(f, f.type ? {} : cell(f.text))

  const rows = []
  const add = (kind, i, dated, search, data) =>
    rows.push({ kind, ref: `${no(kind)}.${i + 1}`, id: `r${no(kind)}-${i + 1}`, span: dated, search: search.filter(Boolean), tags: new Set(), ...data })

  if (no('experience'))
    work.forEach((w, i) => {
      const id = `r${no('experience')}-${i + 1}`
      add('experience', i, jobSpans[i], [w.position, w.name, w.summary, ...w.highlights], {
        name: w.name,
        cells: { period: when(w.startDate, w.endDate, true), role: { text: w.position }, org: { text: w.name, url: w.url }, scope: cell(w.summary, id), result: w.highlights.map((h) => cell(h, id)) },
      })
    })
  if (no('projects'))
    [...projects, ...(side.name ? [{ name: side.name, description: side.description, url: side.url, highlights: [], keywords: [], side: true }] : [])].forEach((p, i) => {
      const id = `r${no('projects')}-${i + 1}`
      add('projects', i, span(p.startDate, p.endDate), [p.name, p.description, ...p.highlights, ...p.keywords], {
        name: p.name,
        cells: {
          period: when(p.startDate, p.endDate),
          project: { text: p.name, url: p.url, sub: p.side ? 'Side project' : '' },
          subject: p.keywords.map((text) => ({ text })),
          scope: cell(p.description, id),
          result: p.highlights.map((h) => cell(h, id)),
        },
      })
    })

  // a capability is backed by the rows above that name it; its years are their years
  const above = [...rows]
  const tags = caps.map((c) => ({ id: c.id, label: c.name, find: phrases(c.name) }))
  if (no('capabilities')) {
    const capNote = note('A capability is cited where a row above names it, and its years are the years of those rows. A dash means that no row names it, not that it was never used.')
    sections.find((x) => x.key === 'capabilities').note = capNote
    caps.forEach((c, i) => {
      const cited = above.filter((r) => r.search.some((t) => find(t, tags[i].find).length))
      const spans = mergeSpans(cited.map((r) => r.span).filter(Boolean))
      const last = spans.length ? spans[spans.length - 1][1] : null
      add('capabilities', i, null, [c.name], {
        name: c.name,
        spans,
        cells: { capability: { text: c.name }, group: { text: c.group }, used: spans.map(spanText).join(', '), last: last === null ? '' : last === Infinity ? 'now' : String(last), cited: cited.map((r) => ({ ref: r.ref, id: r.id })) },
      })
    })
  }
  if (no('education'))
    education.forEach((e, i) =>
      add('education', i, span(e.startDate, e.endDate), [e.studyType, e.area, e.institution], {
        name: e.institution,
        cells: { period: when(e.startDate, e.endDate), qualification: { text: [e.studyType, e.area].filter(Boolean).join(', ') }, institution: { text: e.institution, url: e.url } },
      })
    )

  // project keywords are tags too, unless a skill already says the same
  for (const label of projects.flatMap((p) => p.keywords)) {
    const id = tagId(label)
    const f = phrases(label)
    if (tags.some((t) => t.id === id || f.every((a) => t.find.some((b) => samePhrase(a, b))))) continue
    tags.push({ id, label, find: f })
  }
  for (const t of tags) for (const r of rows) if (r.search.some((x) => find(x, t.find).length)) r.tags.add(t.id)
  // a tag that leads only to its own line under Capabilities answers nothing
  const count = (t) => rows.filter((r) => r.tags.has(t.id)).length
  const useful = tags
    .filter((t) => rows.some((r) => r.kind !== 'capabilities' && r.tags.has(t.id)))
    .map((t, i) => ({ ...t, i, n: count(t) }))
    .sort((a, b) => b.n - a.n || a.i - b.i)

  const sample = [basics.name, basics.label, basics.summary].join(' ')
  const rtl = (sample.match(RTL) || []).length > (sample.match(LETTER) || []).length / 2
  const dir = ['ltr', 'rtl'].includes(settings?.direction) ? settings.direction : rtl ? 'rtl' : 'ltr'

  const groups = Array.isArray(settings?.filters) ? settings.filters : ['kind', 'years', 'tags']
  const kinds = groups.includes('kind') ? KINDS.filter((k) => rows.some((r) => r.kind === k)) : []
  const spans = rows.flatMap((r) => (r.span ? [r.span] : []))
  const first = spans.length ? Math.min(...spans.map((x) => x[0])) : null
  const lastGiven = spans.length ? Math.max(...spans.flat().filter(Number.isFinite)) : null

  return {
    name: basics.name,
    label: basics.label,
    sentence,
    revision,
    sections,
    facts: factRows,
    contact,
    rows,
    notes,
    figure,
    dir,
    kinds: kinds.length > 1 ? kinds : [],
    tags: groups.includes('tags') ? useful : [],
    years: groups.includes('years') && spans.length ? { first, last: lastGiven, open: spans.some((x) => x[1] === Infinity) } : null,
    first,
    lastGiven,
  }
}

const spansOf = (r) => r.spans || (r.span ? [r.span] : [])

/* ---------- the question ---------- */

export const NONE = { kinds: [], from: null, to: null, tags: [] }
export const isAsked = (q) => q.kinds.length > 0 || q.tags.length > 0 || q.from !== null || q.to !== null

export function matches(row, q) {
  if (q.kinds.length && !q.kinds.includes(row.kind)) return false
  if (q.tags.length && !q.tags.some((t) => row.tags.has(t))) return false
  if (q.undated) return !spansOf(row).length
  if (q.from === null && q.to === null) return true
  return spansOf(row).some(([a, b]) => b >= (q.from ?? -Infinity) && a <= (q.to ?? Infinity))
}

export const countRows = (m, q) => m.rows.reduce((n, r) => n + (matches(r, q) ? 1 : 0), 0)

export function readQuery(search, m) {
  const p = new URLSearchParams(search)
  const y = (k) => (m.years && /^\d{4}$/.test(p.get(k) || '') ? +p.get(k) : null)
  let [from, to] = [y('from'), y('to')]
  if (from !== null && to !== null && from > to) [from, to] = [to, from]
  return {
    kinds: m.kinds.filter((k) => p.getAll('kind').includes(k)),
    from,
    to,
    tags: m.tags.map((t) => t.id).filter((id) => p.getAll('tag').includes(id)),
  }
}

// keeps whatever else the address holds
export function writeQuery(search, q) {
  const p = new URLSearchParams(search)
  for (const k of ['kind', 'from', 'to', 'tag']) p.delete(k)
  q.kinds.forEach((k) => p.append('kind', k))
  if (q.from !== null) p.set('from', q.from)
  if (q.to !== null) p.set('to', q.to)
  q.tags.forEach((t) => p.append('tag', t))
  const s = p.toString()
  return s ? `?${s}` : ''
}

export function yearsText({ from, to }) {
  if (from === null && to === null) return ''
  if (from === null) return `up to ${to}`
  if (to === null) return `since ${from}`
  return from === to ? `in ${from}` : `${from} to ${to}`
}

export const listWords = (list, word) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} ${word} ${list[list.length - 1]}`)
