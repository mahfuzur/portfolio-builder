// Turns a résumé into a small archive: entries with accession numbers, terms, and the
// references between them. Every reference comes from the résumé's own words and dates.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

const ROMAN = ['I', 'II', 'III', 'IV']
const PARTS = ['about', 'work', 'projects', 'skills', 'education', 'notes', 'contact']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const clean = (list) => list.filter(Boolean)
const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// "Drainage, waterfronts" -> " drainage waterfront ": whole words, without case or plural
const words = (text) =>
  ` ${clean(
    String(text)
      .toLowerCase()
      .split(/[^\p{L}\p{N}\p{M}]+/u)
  )
    .map((w) => (w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w))
    .join(' ')} `

// Does this text name that term? Short names and names with signs ("Go", "C#") must match as written.
function names(text, term) {
  if (term.length < 4 || /[^\p{L}\p{N}\p{M}\s'’\-–]/u.test(term))
    return new RegExp(`(?<![\\p{L}\\p{N}])${escape(term)}(?![\\p{L}\\p{N}+#])`, 'u').test(text)
  // scripts written without spaces have no words to compare
  if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u.test(term)) return text.includes(term)
  return words(text).includes(words(term))
}
// "Grading and drainage" is also named by "drainage"
const forms = (term) => [term, ...term.split(/\s+and\s+|\s*[&/,]\s*/i).filter((p) => p !== term && p.length > 3)]

const typed = (date) => {
  const [y, m] = String(date).split('-')
  return m ? `${MONTHS[m - 1] || ''} ${y}`.trim() : y
}
const dates = (a, b) => {
  if (!a) return typed(b)
  const from = typed(a)
  const to = b ? typed(b) : 'now'
  return from === to ? from : `${from} – ${to}`
}

const count = (n, one, many = `${one}s`) => n > 0 && `${n} ${n === 1 ? one : many}`

// The first sentence, when it is short enough to stand on its own, and the rest.
function split(text) {
  const [first = '', ...more] = paragraphs(text)
  const m = first.match(/^(.{12,}?[.!?](?=\s+\S)|.+?[。！？])\s*/su)
  const line = m ? m[1] : first
  if (line.length > 190) return { line: '', rest: [first, ...more] }
  return { line, rest: clean([m ? first.slice(m[0].length) : '', ...more]) }
}

function direction(resume) {
  const text = [resume.basics.name, resume.basics.label, resume.basics.summary, ...resume.work.map((w) => w.name + w.position)].join('')
  const rtl = (text.match(/[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/gu) || []).length
  const all = (text.match(/\p{L}/gu) || []).length
  return rtl * 2 > all ? 'rtl' : 'ltr'
}

export function catalogue(resume, settings) {
  const { basics, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : PARTS
  const on = (k) => wanted.includes(k)

  const jobs = (on('work') ? resume.work : []).map((w) => ({
    kind: 'work',
    title: w.name,
    sub: w.position,
    text: w.summary,
    points: w.highlights,
    fields: clean([w.position && ['Post', w.position]]),
    ...w,
  }))
  const side = extras.sideProject
  const works = (on('projects') ? [...resume.projects, ...(side.name ? [{ ...side, highlights: [], keywords: [], aside: true }] : [])] : []).map((p) => ({
    kind: 'projects',
    title: p.name,
    sub: p.aside ? 'A side project' : '',
    text: p.description,
    result: p.highlights[0] || '',
    points: p.highlights,
    fields: clean([p.keywords.length > 0 && ['Subjects', p.keywords.join(', ')]]),
    ...p,
  }))
  const study = (on('education') ? resume.education : []).map((e) => {
    const course = clean([e.studyType, e.area]).join(', ')
    return {
      kind: 'education',
      title: course || e.institution,
      sub: course ? e.institution : '',
      text: '',
      points: [],
      fields: clean([course && ['School', e.institution]]),
      ...e,
    }
  })
  const entries = [...jobs, ...works, ...study]

  // accession numbers: the year it began and its order within that year, oldest first
  const rank = { work: 0, projects: 1, education: 2 }
  const seen = new Map()
  const began = (e) => e.startDate || e.endDate
  ;[...entries]
    .map((e, i) => [e, i])
    .sort(([a, i], [b, j]) => (began(a) || '9999').localeCompare(began(b) || '9999') || rank[a.kind] - rank[b.kind] || i - j)
    .forEach(([e]) => {
      const y = year(began(e)) || 'n.d.'
      const n = (seen.get(y) || 0) + 1
      seen.set(y, n)
      e.no = `${y}${y === 'n.d.' ? '' : '.'}${String(n).padStart(2, '0')}`
      e.id = `no-${e.no.replace(/\./g, '-').replace('n-d-', 'nd-')}`
      e.when = period(e.startDate, e.endDate)
      e.typed = began(e) ? dates(e.startDate, e.endDate) : ''
      e.see = new Set()
      e.terms = new Set()
      e.body = [e.aside ? '' : e.sub, e.text, ...e.points, ...(e.keywords || [])].join('\n')
      e.all = `${e.title}\n${e.body}`
    })

  const link = (a, b) => {
    if (a === b) return
    a.see.add(b)
    b.see.add(a)
  }
  // one entry names another
  for (const a of entries) for (const b of entries) if (a !== b && b.name && b.name.length > 4 && names(a.body, b.name)) link(a, b)
  // a project no job names belongs to the job whose years hold it, if there is exactly one
  for (const p of works) {
    if (!p.startDate || [...p.see].some((e) => e.kind === 'work')) continue
    const from = year(p.startDate)
    const to = year(p.endDate) || '9999'
    const held = jobs.filter((j) => j.startDate && year(j.startDate) <= from && to <= (year(j.endDate) || '9999'))
    if (held.length === 1) link(p, held[0])
  }

  // the index of terms
  let t = 0
  const groups = (on('skills') ? resume.skills : []).map((g, i) => {
    const group = { kind: 'group', id: `terms-${i + 1}`, title: g.name, see: new Set() }
    group.terms = g.keywords.map((name) => ({ kind: 'term', id: `term-${++t}`, title: name, group: g.name, see: new Set() }))
    for (const x of [group, ...group.terms]) for (const e of entries) if (forms(x.title).some((f) => names(e.all, f))) x.see.add(e)
    return group
  })

  // what the owner adds by hand: pairs of names
  const byName = (n) => [...entries, ...groups.flatMap((g) => [...g.terms, g])].filter((x) => [x.title, x.name].includes(n))
  for (const pair of Array.isArray(settings?.seeAlso) ? settings.seeAlso : []) {
    if (!Array.isArray(pair) || pair.length !== 2) continue
    for (const a of byName(pair[0]))
      for (const b of byName(pair[1])) {
        if (a.no && b.no) link(a, b)
        else if (b.no) a.see.add(b)
        else if (a.no) b.see.add(a)
      }
  }
  for (const g of groups) {
    for (const x of g.terms) for (const e of x.see) e.terms.add(x) && g.see.add(e)
    if (!g.terms.some((x) => x.see.size)) for (const e of g.see) e.terms.add(g)
  }

  // from here on, plain lists of ids, in the order of the page
  const order = [...entries, ...groups, ...groups.flatMap((g) => g.terms)]
  const byId = Object.fromEntries(order.map((x) => [x.id, x]))
  const ids = (set) => order.filter((x) => set.has(x)).map((x) => x.id)
  for (const x of order) x.seeIds = ids(x.see)
  for (const e of entries) e.termIds = ids(e.terms)

  const range = (list) => {
    const from = list.map((e) => year(began(e))).filter(Boolean).sort()[0]
    if (!from) return ''
    const open = list.some((e) => e.startDate && !e.endDate && e.kind !== 'education')
    const to = open ? 'now' : list.map((e) => year(e.endDate || e.startDate)).filter(Boolean).sort().pop()
    return from === to ? from : `${from}–${to}`
  }
  const terms = groups.reduce((n, g) => n + (g.terms.length || 1), 0)
  const series = [
    { key: 'work', name: 'Experience', items: jobs, held: count(jobs.length, 'entry', 'entries') },
    { key: 'projects', name: 'Projects', items: works, held: count(works.length, 'entry', 'entries') },
    { key: 'skills', name: 'Skills', items: groups, held: count(terms, 'term') },
    { key: 'education', name: 'Education', items: study, held: count(study.length, 'entry', 'entries') },
  ]
    .filter((x) => x.items.length)
    .map((x, i) => ({ ...x, numeral: ROMAN[i], id: `series-${x.key}`, range: x.key === 'skills' ? '' : range(x.items) }))
  for (const x of series) for (const e of x.items) e.series = x

  const about = on('about') ? split(basics.summary) : { line: '', rest: [] }
  const head = {
    name: basics.name,
    line: about.line || (on('about') ? basics.label : ''),
    scope: on('about') ? [...about.rest, ...paragraphs(extras.why)] : [],
    fields: clean([
      basics.label && about.line && ['Occupation', basics.label],
      place(basics.location) && ['Place', place(basics.location)],
      range([...jobs, ...works, ...study]) && ['Dates', range([...jobs, ...works, ...study])],
    ]),
  }

  const outside = clean([...paragraphs(extras.outside), !extras.outside && resume.interests.map((i) => i.name).join(', ')])
  const notes = !on('notes')
    ? []
    : [
        ['Method', paragraphs(extras.how)],
        ['Outside work', outside],
        ['Accruals expected', paragraphs(extras.next)],
      ].filter(([, text]) => text.length)

  const contact = !on('contact')
    ? []
    : clean([
        basics.email && ['Email', basics.email, `mailto:${basics.email}`],
        basics.url && ['Website', plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
      ])

  return { dir: direction(resume), head, series, notes, contact, byId }
}
