// Turns a résumé into a workbook: plain sheets of rows and cells, and the few formulas that read them.
import { host, period, place, plainUrl, year } from '../../lib/format'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const BLANK = '(blank)'

// 0 -> A, 25 -> Z, 26 -> AA
export const letter = (i) => (i > 25 ? letter(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26))
export const column = (letters) => [...letters.toUpperCase()].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const joined = (list, by = ', ') => list.filter(Boolean).join(by)

/* ---------- cells ---------- */

const text = (t, more) => (t ? { text: t, ...more } : { text: '' })

// highlights and other lists: one line in the cell, one line each in the contents bar
const lines = (list) => (list.length ? { text: list.join(' · '), full: list.join('\n') } : { text: '' })

const months = (d) => +d.slice(0, 4) * 12 + (d.length > 4 ? +d.slice(5, 7) - 1 : 0)

const date = (d) => (d ? { text: d.length > 4 ? `${MONTHS[+d.slice(5, 7) - 1]} ${year(d)}` : d, key: months(d), values: [year(d)] } : { text: '' })

const PRESENT = { text: 'Present', key: Infinity, values: ['Present'] }

// Years between two dates. Months are counted, first and last included, only when both dates have one.
function duration(start, end, now) {
  const till = end || (start.length > 4 ? now : year(now))
  if (!start) return { text: '' }
  const exact = start.length > 4 && till.length > 4
  const n = exact ? months(till) - months(start) + 1 : (+year(till) - +year(start)) * 12
  if (n < 0) return { text: '' }
  const y = Math.floor(n / 12)
  const long = !n ? 'Under a year' : joined([y && plural(y, 'year'), n % 12 && plural(n % 12, 'month')], ' ')
  return {
    text: !n ? '<1' : exact ? (n / 12).toFixed(1) : String(y),
    full: `${long}, ${date(start).text} to ${end ? date(end).text : 'the present'}`,
    key: n / 12,
    values: [y ? plural(y, 'year') : 'Under a year'],
    type: 'number',
  }
}

/* ---------- where a skill was used ---------- */

const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// A skill counts as used where an entry's own words name it: the whole name, or one side of an "and".
function finder(skill) {
  const parts = [skill, ...skill.split(/\s+and\s+|\s*[&,/]\s*/i)].map((p) => p.trim()).filter((p) => p.length > 1)
  const tests = [...new Set(parts)].map((p) => {
    const body = p.length > 3 ? `${escape(p.replace(/s$/i, ''))}s?` : escape(p)
    return new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}+#])`, p.length > 3 ? 'iu' : 'u')
  })
  return (words) => tests.some((t) => t.test(words))
}

function usage(skill, entries, given) {
  if (given && typeof given === 'object') {
    const ok = (d) => (/^\d{4}(-\d{2})?$/.test(d || '') ? date(d) : { text: '' })
    return { first: ok(given.first), last: ok(given.last), where: text(typeof given.where === 'string' ? given.where : '') }
  }
  const test = finder(skill)
  const hits = entries.filter((e) => test(e.words))
  const starts = hits.filter((e) => e.start).sort((a, b) => months(a.start) - months(b.start))
  const ends = hits.filter((e) => e.start && !e.open).map((e) => e.end || e.start)
  ends.sort((a, b) => months(b) - months(a))
  return {
    first: date(starts[0]?.start),
    last: hits.some((e) => e.start && e.open) ? PRESENT : date(ends[0]),
    where: lines([...new Set(hits.map((e) => e.name))]),
  }
}

/* ---------- the data sheets ---------- */

// w is [desktop, tablet, phone] in pixels. A flex column takes what is left, between w and cap.
const COLUMNS = {
  experience: [
    { id: 'start', name: 'Start', type: 'date', w: [92, 86, 88] },
    { id: 'end', name: 'End', type: 'date', w: [92, 86, 88] },
    { id: 'years', name: 'Years', type: 'number', w: [128, 92, 112] },
    { id: 'role', name: 'Role', w: [232, 146, 138] },
    { id: 'org', name: 'Organisation', w: [212, 134, 144], count: true },
    { id: 'summary', name: 'Summary', w: [220, 116, 220], flex: true, cap: 460 },
    { id: 'highlights', name: 'Highlights', w: [236, 110, 220] },
  ],
  projects: [
    { id: 'name', name: 'Name', w: [240, 168, 146], count: true },
    { id: 'year', name: 'Year', type: 'date', w: [116, 98, 104] },
    { id: 'summary', name: 'Summary', w: [220, 116, 220], flex: true, cap: 460 },
    { id: 'result', name: 'Result', w: [240, 128, 220] },
    { id: 'tags', name: 'Tags', w: [180, 124, 160] },
    { id: 'link', name: 'Link', w: [200, 130, 190] },
  ],
  skills: [
    { id: 'area', name: 'Area', w: [210, 170, 140] },
    { id: 'skill', name: 'Skill', w: [250, 200, 156], count: true },
    { id: 'first', name: 'First used', type: 'date', w: [130, 116, 116] },
    { id: 'last', name: 'Last used', type: 'date', w: [130, 116, 116] },
    { id: 'where', name: 'Where', w: [260, 160, 220], flex: true, cap: 514 },
  ],
  education: [
    { id: 'title', name: 'Qualification', w: [380, 300, 176] },
    { id: 'school', name: 'Institution', w: [320, 280, 190], count: true },
    { id: 'year', name: 'Year', type: 'date', w: [140, 120, 110] },
  ],
}
// On a phone the frozen first column has to say which row it is, so the naming column leads.
const LEAD = { experience: ['role', 'org'], skills: ['skill'] }
export const NAMES = { experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education' }

const linked = (t, url) => text(t, url ? { href: url } : undefined)
const span = (a, b) => {
  const t = b ? period(a, b) : year(a)
  return t ? { text: t, key: months(a || b), values: [year(a || b)] } : { text: '' }
}

function records(resume, settings, now) {
  const { work, projects, skills, education } = resume
  const entries = [
    ...work.map((w) => ({ name: w.name, start: w.startDate, end: w.endDate, open: !w.endDate, words: joined([w.position, w.summary, ...w.highlights], '\n') })),
    ...projects.map((p) => ({ name: p.name, start: p.startDate, end: p.endDate, words: joined([p.name, p.description, ...p.highlights, ...p.keywords], '\n') })),
  ]
  const used = settings?.used && typeof settings.used === 'object' ? settings.used : {}
  return {
    experience: work.map((w) => ({
      start: date(w.startDate),
      end: w.endDate ? date(w.endDate) : w.startDate ? PRESENT : { text: '' },
      years: duration(w.startDate, w.endDate, now),
      role: text(w.position),
      org: linked(w.name, w.url),
      summary: text(w.summary),
      highlights: lines(w.highlights),
    })),
    projects: projects.map((p) => ({
      name: text(p.name),
      year: span(p.startDate, p.endDate),
      summary: text(p.description),
      result: lines(p.highlights),
      tags: p.keywords.length ? { text: p.keywords.join(', '), values: p.keywords } : { text: '' },
      link: p.url ? { text: plainUrl(p.url), href: p.url } : { text: '' },
    })),
    skills: skills.flatMap((s) => {
      const list = s.keywords.length ? s.keywords.map((k) => [s.name, k]) : [['', s.name]]
      return list.map(([area, skill]) => ({ area: text(area), skill: text(skill), ...usage(skill, entries, Object.hasOwn(used, skill) && used[skill]) }))
    }),
    education: education.map((e) => ({
      title: text(joined([e.studyType, e.area])),
      school: linked(e.institution, e.url),
      year: span(e.startDate, e.endDate),
    })),
  }
}

export function openWorkbook(resume, settings, now, narrow) {
  const all = records(resume, settings, now)
  const asked = Array.isArray(settings?.sheets) ? settings.sheets : Object.keys(NAMES)
  const ids = [...new Set(asked)].filter((id) => NAMES[id] && all[id].length)
  const sheets = ids.map((id) => {
    const items = all[id]
    let cols = COLUMNS[id].filter((c) => items.some((it) => it[c.id].text))
    if (narrow && LEAD[id]) cols = [...cols.filter((c) => LEAD[id].includes(c.id)), ...cols.filter((c) => !LEAD[id].includes(c.id))]
    const most = Math.max(...items.map((it) => it.years?.key || 0))
    if (most) items.forEach((it) => it.years.text && (it.years.bar = Math.max(0.04, it.years.key / most)))
    return { id, name: NAMES[id], cols, items }
  })
  return { sheets, resume, narrow }
}

/* ---------- sort and filter ---------- */

export const valuesOf = (cell) => (cell.text ? cell.values || [cell.text] : [BLANK])

// The values a column's menu offers, each with the number of rows that hold it.
export function choices(sheet, col) {
  const seen = new Map()
  for (const it of sheet.items)
    for (const v of new Set(valuesOf(it[col.id]))) {
      const had = seen.get(v)
      seen.set(v, { value: v, n: (had?.n || 0) + 1, key: had?.key ?? it[col.id].key })
    }
  const dated = col.type === 'date' || col.type === 'number'
  return [...seen.values()].sort((a, b) => {
    if (a.value === BLANK || b.value === BLANK) return a.value === BLANK ? 1 : -1
    return dated ? (b.key > a.key ? 1 : b.key < a.key ? -1 : 0) : a.value.localeCompare(b.value, undefined, { numeric: true })
  })
}

export const isFiltered = (view) => Object.keys(view?.keep || {}).length > 0

// Rows in the order the sheet shows them. Row numbers belong to places, so a hidden row leaves a gap.
export function arrange(sheet, view) {
  let items = sheet.items
  if (view?.sort) {
    const { col, dir } = view.sort
    items = [...items].sort((x, y) => {
      const a = x[col]
      const b = y[col]
      if (!a.text || !b.text) return !a.text - !b.text // blanks stay at the foot either way
      if (a.key !== undefined && b.key !== undefined) return a.key === b.key ? 0 : (a.key < b.key ? -1 : 1) * dir
      return a.text.localeCompare(b.text, undefined, { numeric: true }) * dir
    })
  }
  const keep = Object.entries(view?.keep || {})
  return items.map((it, i) => ({ n: i + 2, it, hidden: keep.some(([col, set]) => !valuesOf(it[col]).some((v) => set.has(v))) }))
}

/* ---------- formulas ---------- */

const FORMULA = /^=(\w+)\((?:(\d+), )?(.+)!([A-Z]+)(\d+):([A-Z]+)(\d+)\)$/

export const target = (formula) => {
  const [, , , sheet, col, row] = formula.match(FORMULA)
  return { sheet, c: column(col), r: +row }
}

// Reads the same rows the sheets show, so a formula and the sheet it counts cannot disagree.
export function evaluate(formula, book, views) {
  const [, fn, mode, name, col, from, , to] = formula.match(FORMULA)
  const sheet = book.sheets.find((s) => s.name === name)
  const id = sheet.cols[column(col)].id
  const rows = arrange(sheet, views[sheet.id]).filter((r) => r.n >= +from && r.n <= +to)
  const filled = rows.filter((r) => r.it[id].text)
  if (fn === 'COUNTA') return String(filled.length)
  if (fn === 'SUBTOTAL' && mode === '103') return String(filled.filter((r) => !r.hidden).length)
  const best = filled.map((r) => r.it[id]).sort((a, b) => a.key - b.key)
  return (fn === 'MIN' ? best[0] : best[best.length - 1])?.text || ''
}

/* ---------- the Read Me sheet ---------- */

export function readMe(book, narrow) {
  const { basics, work, interests, extras } = book.resume
  const side = extras.sideProject
  const latest = work[0]
  const label = joined([basics.label || joined([latest?.position, latest?.name])])
  const where = place(basics.location)

  const notes = [
    ['Based in', where],
    ['Why', extras.why],
    ['How', extras.how],
    ['Outside work', extras.outside],
    ['Interests', joined(interests.map((i) => i.name))],
    ['Next', extras.next],
    ['Side project', joined([side.name, side.description], ': '), side.url, side.name],
  ].filter(([, v]) => v)

  const contact = [
    basics.email && ['Email', basics.email, `mailto:${basics.email}`],
    basics.url && ['Website', plainUrl(basics.url), basics.url],
    ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
  ].filter(Boolean)

  const stacked = narrow || !notes.length
  const cols = narrow
    ? [{ w: [0, 0, 112] }, { w: [0, 0, 116] }, { w: [0, 0, 120], flex: true, cap: 400 }]
    : stacked
      ? [{ w: [176, 160] }, { w: [120, 100] }, { w: [120, 110] }, { w: [200, 130] }, { w: [200, 130] }, { w: [200, 100], flex: true, cap: 418 }]
      : [{ w: [150, 118] }, { w: [360, 320], flex: true, cap: 680 }, { w: [36, 20] }, { w: [170, 122] }, { w: [96, 76] }, { w: [110, 96] }]
  const wide = cols.length

  const rows = [] // rows[n - 1] = { look, cells: Map(column -> cell) }
  const row = (n) => (rows[n - 1] ||= { n, look: '', at: new Map() })
  const put = (n, c, cell) => row(n).at.set(c, { c, span: 1, down: 1, ...cell })

  put(1, 0, { text: basics.name, look: 'name', span: wide, down: 3, label: 'Name' })
  row(2)
  row(3)
  let n = 4
  if (label) put(n, 0, { text: label, look: 'label', span: wide, label: basics.label ? 'Title' : 'Latest post' })
  row(n).look = 'label'
  n++
  if (basics.summary) {
    put(n, 0, { text: basics.summary.replace(/\s*\n\s*/g, ' '), full: basics.summary, look: 'line', span: wide, label: 'About' })
    row(n).look = 'line'
    n++
  }
  row(n++)

  const noteBlock = (top) => {
    const across = narrow ? 2 : 1
    put(top, 0, { text: 'Notes', look: 'band', span: across + 1, label: 'Heading' })
    notes.forEach(([k, v, href, linkText], i) => {
      put(top + 1 + i, 0, { text: k, look: 'key', label: 'Label' })
      put(top + 1 + i, 1, { text: v, href, linkText, span: across, label: k })
    })
    return top + 1 + notes.length
  }
  const tableBlock = (top, c) => {
    if (!book.sheets.length) return top
    ;['Sheet', 'Rows', 'Showing'].forEach((t, i) => put(top, c + i, { text: t, look: 'band', num: i > 0, label: 'Heading' }))
    let r = top + 1
    for (const s of book.sheets) {
      const col = letter(s.cols.findIndex((x) => x.count))
      const range = `${s.name}!${col}2:${col}${s.items.length + 1}`
      put(r, c, { text: s.name, go: s.id, label: 'Sheet' })
      put(r, c + 1, { formula: `=COUNTA(${range})`, num: true, label: `Rows on ${s.name}` })
      put(r, c + 2, { formula: `=SUBTOTAL(103, ${range})`, num: true, label: `${s.name} rows showing` })
      r++
    }
    // two dated jobs or more give something to compare
    const jobs = book.sheets.find((s) => s.id === 'experience')
    if (jobs && jobs.items.filter((it) => it.start.text).length > 1) {
      const range = (id) => {
        const col = letter(jobs.cols.findIndex((x) => x.id === id))
        return `${jobs.name}!${col}2:${col}${jobs.items.length + 1}`
      }
      put(r, c, { text: 'First start', look: 'key', span: 2, label: 'Label' })
      put(r++, c + 2, { formula: `=MIN(${range('start')})`, num: true, label: 'First start' })
      put(r, c, { text: 'Longest stay, years', look: 'key', span: 2, label: 'Label' })
      put(r++, c + 2, { formula: `=MAX(${range('years')})`, num: true, label: 'Longest stay, years' })
    }
    return r
  }

  if (stacked) {
    if (notes.length) n = noteBlock(n) + 1
    n = tableBlock(n, 0)
  } else n = Math.max(noteBlock(n), tableBlock(n, 3))

  if (contact.length) {
    n++
    const across = narrow ? 2 : stacked ? 4 : 1
    put(n, 0, { text: 'Contact', look: 'band', span: across + 1, label: 'Heading' })
    contact.forEach(([k, v, href], i) => {
      put(n + 1 + i, 0, { text: k, look: 'key', label: 'Label' })
      put(n + 1 + i, 1, { text: v, href, span: across, label: k })
    })
  }

  // blank cells fill every place no block covers
  const covered = new Set()
  for (let i = 0; i < rows.length; i++) {
    const r = row(i + 1)
    for (const cell of [...r.at.values()])
      for (let y = 0; y < cell.down; y++) for (let x = 0; x < cell.span; x++) if (x || y) covered.add(`${r.n + y}:${cell.c + x}`)
    for (let c = 0; c < wide; c++) if (!r.at.has(c) && !covered.has(`${r.n}:${c}`)) r.at.set(c, { c, span: 1, down: 1, text: '' })
    r.cells = [...r.at.values()].sort((a, b) => a.c - b.c)
  }
  return { id: 'readme', name: 'Read Me', cols, rows, first: basics.summary ? { r: 5, c: 0 } : { r: 1, c: 0 }, facts: { label, notes, contact } }
}

/* ---------- plain files ---------- */

const quote = (v) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
const csv = (rows) => rows.map((r) => r.map((v) => quote(String(v || ''))).join(',')).join('\r\n') + '\r\n'

export function files(book, readme) {
  const { basics } = book.resume
  const { label, notes, contact } = readme.facts
  return [
    {
      name: 'read-me.csv',
      text: csv([
        ['Label', 'Value', 'Link'],
        ['Name', basics.name],
        ...(label ? [['Title', label]] : []),
        ...(basics.summary ? [['About', basics.summary]] : []),
        ...notes.map(([k, v, href]) => [k, v, href]),
        ...contact.map(([k, v, href]) => [k, v, href]),
      ]),
    },
    ...book.sheets.map((s) => {
      const links = s.cols.filter((c) => c.id !== 'link' && s.items.some((it) => it[c.id].href))
      return {
        name: `${s.id}.csv`,
        text: csv([
          [...s.cols.map((c) => c.name), ...links.map((c) => `${c.name} link`)],
          ...s.items.map((it) => [...s.cols.map((c) => (c.id === 'link' ? it.link.href : c.type === 'number' ? it[c.id].text : it[c.id].full || it[c.id].text)), ...links.map((c) => it[c.id].href)]),
        ]),
      }
    }),
  ]
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
export const isRtl = ({ name, label, summary }) => {
  const letters = `${name} ${label} ${summary}`.match(/\p{L}/gu) || []
  return letters.filter((l) => RTL.test(l)).length > letters.length / 2
}
