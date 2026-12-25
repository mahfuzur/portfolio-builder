// Turns a résumé into one numbered list of rows. Everything the page shows comes from here.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

// the order is fixed: about first, contact last
export const KINDS = ['about', 'job', 'project', 'skills', 'study', 'contact']

// "Dr. Ada wrote it. Then…": a full stop after a short capitalised word or an initial does not end a sentence
const ABBREVIATION = /(^|[\s(])(\p{Lu}\p{L}{0,2}|e\.g|i\.e|etc|approx|no|vs)\.$/u

// The first sentence of a text, and what is left of it.
export function firstSentence(text) {
  const ends = /[.!?؟۔।]+["'”’)\]]*(?=\s)|[。！？]+[”’」』）]*/gu
  for (let m = ends.exec(text); m; m = ends.exec(text)) {
    const end = m.index + m[0].length
    const head = text.slice(0, end)
    const rest = text.slice(end).trim()
    if (ABBREVIATION.test(head) || /^\p{Ll}/u.test(rest)) continue
    return [head, rest]
  }
  return [text, '']
}

// Finds a term as whole words, in singular or plural. Scripts written without spaces are searched as they are.
function finder(term) {
  const t = term.trim()
  if (!t) return () => false
  if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}]/u.test(t)) return (text) => text.includes(t)
  const stem = t.length > 3 ? t.replace(/s$/i, '') : t
  const word = stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
  // very short names ("C", "R", "Go") must match letter for letter
  const re = new RegExp(`(^|[^\\p{L}\\p{N}])${word}${t.length > 3 ? 's?' : ''}(?=$|[^\\p{L}\\p{N}+#])`, t.length > 3 ? 'iu' : 'u')
  return (text) => re.test(text)
}

// "2021-03 to now": only said when it is more exact than the years in the table
const exact = (a, b) => (a.length > 4 || b.length > 4 ? (a ? `${a} to ${b || 'now'}` : b) : '')

export function buildRows(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? KINDS.filter((k) => settings.sections.includes(k)) : KINDS
  const kinds = wanted.length ? wanted : KINDS

  const [opening, ...others] = paragraphs(basics.summary)
  const [sentence, rest] = opening ? firstSentence(opening) : [basics.label, '']

  const rows = []
  const add = (kind, row) => {
    if (kinds.includes(kind)) rows.push({ kind, title: '', href: '', where: '', when: '', dates: '', paras: [], points: [], tags: [], list: [], address: '', links: [], ...row })
  }

  const why = [rest, ...others, ...paragraphs(extras.why)].filter(Boolean)
  const city = place(basics.location)
  if (why.length || city || (opening && basics.label)) add('about', { title: (opening && basics.label) || 'About', where: city, paras: why })
  if (extras.how) add('about', { title: 'How I work', paras: paragraphs(extras.how) })
  if (extras.outside || interests.length) {
    add('about', {
      title: 'Outside work',
      paras: paragraphs(extras.outside),
      list: interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)),
      listName: 'Interests',
    })
  }
  if (extras.next) add('about', { title: 'What comes next', paras: paragraphs(extras.next) })

  for (const w of work) {
    add('job', {
      title: w.position || w.name,
      where: w.position ? w.name : '',
      when: period(w.startDate, w.endDate),
      dates: exact(w.startDate, w.endDate),
      paras: paragraphs(w.summary),
      points: w.highlights,
      address: w.url,
      called: w.name,
    })
  }
  for (const p of projects) {
    add('project', {
      title: p.name,
      where: host(p.url),
      // a project with one date happened then; it is not still going on
      when: p.startDate ? period(p.startDate, p.endDate || p.startDate) : period('', p.endDate),
      dates: p.endDate ? exact(p.startDate, p.endDate) : p.startDate.length > 4 ? p.startDate : '',
      paras: paragraphs(p.description),
      points: p.highlights,
      tags: p.keywords,
      address: p.url,
      called: p.name,
    })
  }
  const side = extras.sideProject
  if (side.name) add('project', { title: side.name, where: 'Side project', paras: paragraphs(side.description), address: side.url, called: side.name })
  for (const g of skills) add('skills', { title: g.name, list: g.keywords })
  for (const e of education) {
    const degree = [e.studyType, e.area].filter(Boolean).join(' in ')
    add('study', {
      title: degree || e.institution,
      where: degree ? e.institution : '',
      when: period(e.startDate, e.endDate),
      dates: exact(e.startDate, e.endDate),
      address: e.url,
    })
  }
  if (basics.email) add('contact', { title: basics.email, href: `mailto:${basics.email}`, where: 'Email' })
  if (basics.url) add('contact', { title: plainUrl(basics.url), href: basics.url, where: 'Website' })
  for (const p of basics.profiles) add('contact', { title: plainUrl(p.url), href: p.url, where: p.network })

  rows.forEach((r, i) => (r.n = i + 1))
  crossLink(rows)
  for (const r of rows) {
    r.opens = !r.href && Boolean(r.dates || r.paras.length || r.points.length || r.tags.length || r.list.length || r.address || r.links.length)
  }
  return { sentence, rows }
}

// The rows refer to each other, and only where the résumé's own words do:
// a job or project that uses a skill's name links to that skill, and one that names another links to it.
function crossLink(rows) {
  const told = rows.filter((r) => r.kind === 'job' || r.kind === 'project')
  const words = (r) => [...r.paras, ...r.points].join('\n')

  const groups = rows
    .filter((r) => r.kind === 'skills')
    .map((row) => ({ row, terms: [...row.list, row.title].map((term) => ({ term, find: finder(term), near: finder })) }))

  for (const r of told) {
    const text = words(r)
    const used = new Set()
    const link = (g, term, label) => {
      used.add(`${g.row.n} ${term}`)
      if (!g.row.links.some((l) => l.n === r.n)) g.row.links.push({ n: r.n, label: r.title })
      return { n: g.row.n, label, word: term }
    }
    // a project's own keyword that is a skill, or part of the name of one ("Drainage", "Grading and drainage")
    r.tags = r.tags.map((tag) => {
      const has = finder(tag)
      for (const g of groups) {
        const hit = g.terms.find((t) => has(t.term) || t.find(tag))
        if (hit) return link(g, hit.term, tag)
      }
      return { label: tag }
    })
    r.skills = []
    for (const g of groups) for (const t of g.terms) if (!used.has(`${g.row.n} ${t.term}`) && t.find(text)) r.skills.push(link(g, t.term, t.term))
    if (r.skills.length) r.links.push(...r.skills.map((l) => ({ ...l, skill: true })))
  }

  for (const a of told) {
    const text = words(a)
    for (const b of told) {
      // two rows with one name cannot be told apart, so neither is linked
      if (a === b || b.called.length < 4 || told.filter((r) => r.called === b.called).length > 1) continue
      if (!finder(b.called)(text)) continue
      if (!a.links.some((l) => !l.skill && l.n === b.n)) a.links.push({ n: b.n, label: b.title })
      if (!b.links.some((l) => !l.skill && l.n === a.n)) b.links.push({ n: a.n, label: a.title })
    }
  }
  for (const g of groups) {
    const at = g.row.links.map((l) => l.n)
    if (at.length) g.row.where = `${at.length > 1 ? 'rows' : 'row'} ${at.join(', ')}`
  }
}

// How many bytes the words on the page are.
export function textBytes(name, sentence, rows) {
  const all = [name, sentence]
  for (const r of rows) all.push(r.title, r.where, r.when, r.dates, ...r.paras, ...r.points, ...r.tags.map((t) => t.label), ...r.list, r.address)
  return new TextEncoder().encode(all.join('')).length
}

// Written right to left when most of the person's own words are.
export function direction(resume) {
  const text = [resume.basics.name, resume.basics.label, resume.basics.summary, ...resume.work.map((w) => w.position + w.name)].join('')
  const rtl = (text.match(/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/g) || []).length
  return rtl * 2 > (text.match(/\p{L}/gu) || []).length ? 'rtl' : 'ltr'
}
