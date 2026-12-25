// Turns a résumé into a chart: cells, families, numbers and bonds.
// Nothing here is rated or guessed. A number is a place in date order, a count is a count of
// jobs and projects, and two cells are bonded only when the résumé's own words put them together.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'
import { outline, seat } from './outline'
import { symbolMaker } from './symbols'

export const SECTIONS = ['education', 'skills', 'keywords', 'interests', 'work', 'projects', 'notes', 'contact']
const FAMILIES = 6 // three colours, solid and dashed
const FULL = 90 // cells in the full outline

/* ---------- which job or project names which skill ---------- */

// too general to prove anything on their own: "site plan" is not "site supervision"
const LOOSE = new Set(
  'and or of the a an in on for with to at by as is my our design designs work working site space spaces public project projects people team teams new general basic advanced modern hand physical tool tools system systems service services management development skill skills process practice'.split(' ')
)
const plain = (t) => t.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')
const tokens = (t) => (plain(t).match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}+#.]*/gu) || []).map((w) => w.replace(/\.+$/, ''))
const stem = (w) => {
  const x = w.toLowerCase()
  if (x.length > 4 && x.endsWith('ies')) return x.slice(0, -3) + 'y'
  return x.length > 3 && x.endsWith('s') && !x.endsWith('ss') ? x.slice(0, -1) : x
}
const sameKey = (t) => tokens(t).map(stem).join(' ') || t.toLowerCase()
const SOLID_SCRIPT = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u

// Words count together only inside one clause: "paper cutting, wood carving" does not name paper carving.
function reader(text) {
  const clauses = text.split(/[,;:!?()،؛؟]|\.(?=\s|$)/).filter((x) => x.trim()).map(clause)
  return (name) => clauses.some((names) => names(name))
}
function clause(text) {
  const raw = tokens(text)
  const exact = new Set(raw)
  const stems = raw.map(stem)
  const set = new Set(stems)
  const long = stems.filter((w) => w.length >= 7)
  const line = ` ${stems.join(' ')} `
  // "architect" answers to "architecture"; anything of three letters or fewer has to be written the same way
  const word = (w) => {
    if (w.length <= 3) return exact.has(w)
    const x = stem(w)
    return set.has(x) || (x.length >= 7 && long.some((y) => y.startsWith(x) || x.startsWith(y)))
  }
  return (name) => {
    if (SOLID_SCRIPT.test(name)) return text.includes(name)
    if (line.includes(` ${sameKey(name)} `) && (name.length > 3 || word(name))) return true
    // "Grading and drainage" is two things; either will do
    return name.split(/\s+(?:and|or|&)\s+|[/,]/i).some((part) => {
      const telling = tokens(part).filter((w) => !LOOSE.has(w.toLowerCase()))
      return telling.length > 0 && telling.every(word)
    })
  }
}

/* ---------- the chart ---------- */

const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')
const span = (x) => (x.endDate ? period(x.startDate, x.endDate) : year(x.startDate))
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`

export function buildChart(resume, settings) {
  const { basics, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const on = (k, list) => (wanted.includes(k) ? list : [])

  /* jobs and projects */
  const jobs = on('work', resume.work).map((w, i) => ({
    kind: 'work', id: `j${i}`, name: w.name, start: w.startDate, src: w,
    prop: period(w.startDate, w.endDate) || w.position,
    text: [w.name, w.position, w.summary, ...w.highlights].join(' . '),
  }))
  const side = extras.sideProject
  const projects = on('projects', [...resume.projects, ...(side.name ? [{ ...side, side: true, highlights: [], keywords: [], startDate: '', endDate: '' }] : [])]).map((p, i) => ({
    kind: 'projects', id: `p${i}`, name: p.name, start: p.startDate, src: p,
    prop: span(p) || (p.side ? 'side project' : p.keywords[0] || ''),
    text: [p.name, p.description, ...p.highlights, ...p.keywords].join(' . '),
  }))
  const uses = [...jobs, ...projects]
  for (const u of uses) u.names = reader(u.text)

  /* elements: a family for studies, one for each skill area, one for project keywords, one for interests */
  const known = new Map()
  const element = (name, kind, group, extra) => {
    const key = sameKey(name)
    if (known.has(key)) return null
    const c = { kind, id: `e${known.size}`, name, group, ...extra }
    known.set(key, c)
    return c
  }
  const make = (label, kind, cells) => ({ label, kind, cells: cells.filter(Boolean) })
  const studies = make('Education', 'education', on('education', resume.education).map((e, i) => {
    const c = { kind: 'education', id: `s${i}`, name: e.area || e.studyType || e.institution, group: 'Education', start: e.startDate || e.endDate, src: e }
    return { ...c, prop: span(e) || (c.name === e.institution ? '' : e.institution) }
  }))
  const bare = []
  let areas = []
  for (const g of on('skills', resume.skills)) {
    if (g.keywords.length) areas.push(make(g.name, 'skill', g.keywords.map((k) => element(k, 'skill', g.name))))
    else bare.push(element(g.name, 'skill', 'Skills'))
  }
  if (bare.length) areas.push(make('Skills', 'skill', bare))
  const words = make('Project keywords', 'keyword', on('keywords', resume.projects).flatMap((p) => p.keywords.map((k) => element(k, 'keyword', 'Project keywords'))))
  const pastimes = make('Interests', 'interest', on('interests', resume.interests).map((x) => element(x.name, 'interest', 'Interests', { src: x })))

  const some = (f) => f.cells.length > 0
  areas = areas.filter(some)
  const room = FAMILIES - [studies, words, pastimes].filter(some).length
  if (areas.length > room) {
    // the largest areas keep a family of their own, the rest share one
    const keep = new Set([...areas].sort((a, b) => b.cells.length - a.cells.length).slice(0, room - 1))
    const rest = areas.filter((a) => !keep.has(a))
    areas = [...areas.filter((a) => keep.has(a)), make('Other skills', 'skill', rest.flatMap((a) => a.cells))]
  }
  let families = [studies, ...areas, words, pastimes].filter(some)

  /* bonds */
  const links = settings?.links && typeof settings.links === 'object' ? settings.links : {}
  const elements = families.flatMap((f) => f.cells)
  for (const c of elements) {
    const byHand = Array.isArray(links[c.name]) ? links[c.name] : []
    c.usedIn = c.kind === 'interest' ? [] : uses.filter((u) => byHand.includes(u.name) || u.names(c.name))
    c.with = elements.filter((d) => d !== c)
  }
  for (const c of elements) {
    c.with = c.usedIn.length ? c.with.filter((d) => d.usedIn.some((u) => c.usedIn.includes(u))) : []
    // a cell no job or project names keeps to the ones it is listed with
    c.listedWith = c.usedIn.length || c.with.length ? [] : elements.filter((d) => d !== c && d.group === c.group)
  }
  for (const u of uses) u.holds = elements.filter((c) => c.usedIn.includes(u))
  for (const u of uses) u.beside = []
  for (const p of projects) {
    let near = jobs.filter((j) => j.names(p.name) && tokens(p.name).length > 0)
    let how = 'named'
    if (!near.length && p.start) {
      // no job names it: the one job that was under way for the whole of its first year
      const y = year(p.start)
      near = jobs.filter((j) => j.start && year(j.start) < y && (!j.src.endDate || year(j.src.endDate) > y))
      if (near.length > 1) near = []
      how = 'years'
    }
    for (const j of near) {
      p.beside.push({ cell: j, how })
      j.beside.push({ cell: p, how })
    }
  }

  /* numbers: everything in one count, by date; what has no date follows */
  for (const c of elements) {
    if (c.start !== undefined) continue
    const dated = c.usedIn.filter((u) => u.start).sort((a, b) => (a.start < b.start ? -1 : 1))
    c.first = dated[0] || c.usedIn[0] || null
    c.start = dated[0]?.start || ''
  }
  const rank = { education: 0, work: 1, projects: 2, skill: 3, keyword: 4, interest: 5 }
  const listed = [...[...studies.cells].reverse(), ...[...jobs].reverse(), ...[...projects].reverse(), ...elements.filter((c) => c.kind !== 'education')]
  const ordered = listed
    .map((c, i) => ({ c, i }))
    .sort((a, b) => {
      if (Boolean(a.c.start) !== Boolean(b.c.start)) return a.c.start ? -1 : 1
      if (a.c.start !== b.c.start) return a.c.start < b.c.start ? -1 : 1
      return rank[a.c.kind] - rank[b.c.kind] || a.i - b.i
    })
    .map((x) => x.c)
  ordered.forEach((c, i) => (c.number = i + 1))
  const byNumber = (a, b) => a.number - b.number
  for (const f of families) f.cells.sort(byNumber)
  jobs.sort(byNumber)
  projects.sort(byNumber)

  /* one line of properties */
  for (const c of elements) {
    if (c.kind === 'education') continue
    if (c.usedIn.length) c.prop = [year(c.start), `${c.usedIn.length}×`].filter(Boolean).join(' · ')
    else c.prop = c.kind === 'interest' ? 'interest' : 'listed'
  }

  /* with no skills to show, the jobs and projects are the elements */
  const rows = []
  if (families.length) {
    if (jobs.length) rows.push({ id: 'jobs', label: 'Experience', kind: 'work', cells: jobs, look: 6 })
    if (projects.length) rows.push({ id: 'projects', label: 'Projects', kind: 'projects', cells: projects, look: 7 })
  } else {
    families = [make('Experience', 'work', jobs), make('Projects', 'projects', projects)].filter(some)
  }
  families = families.map((f, i) => ({ ...f, id: `f${i}`, look: i }))

  /* past ninety, a family folds into one cell: the smallest that makes enough room, never the largest of all */
  const inBlock = () => families.reduce((n, f) => n + (f.folded ? 1 : f.cells.length), 0)
  while (inBlock() > FULL) {
    const open = families.filter((f) => !f.folded && f.cells.length > 1).sort((a, b) => a.cells.length - b.cells.length)
    open.pop()
    if (!open.length) break
    const over = inBlock() - FULL
    const fold = open.find((f) => f.cells.length > over) || open[open.length - 1]
    fold.folded = true
  }

  /* symbols, in the order of the numbers so the oldest cells get the plainest ones */
  const symbol = symbolMaker(settings?.symbols && typeof settings.symbols === 'object' ? settings.symbols : {})
  for (const c of ordered) c.symbol = symbol(c.name)
  for (const f of families) {
    if (f.folded) f.host = { kind: 'fold', id: f.id, name: f.label, symbol: symbol(f.label), number: f.cells[0].number, prop: `holds ${f.cells.length}`, family: f }
  }

  /* seats */
  const block = families.flatMap((f) => (f.folded ? [f.host] : f.cells))
  const plans = block.length ? { wide: outline(block.length, 'wide'), upright: outline(block.length, 'upright') } : null
  const seats = plans && { wide: seat(block, plans.wide), upright: seat(block, plans.upright) }

  const groups = [...families, ...rows]
  for (const g of groups) for (const c of g.cells) c.family = g

  /* what to light when a cell is lit */
  const hostOf = (c) => (c.family.folded ? c.family.host.id : c.id)
  const cells = Object.fromEntries(ordered.map((c) => [c.id, c]))
  const near = {}
  for (const c of ordered) {
    const list = c.usedIn ? [...c.usedIn, ...c.with, ...c.listedWith] : [...c.holds, ...c.beside.map((b) => b.cell)]
    near[c.id] = { full: [hostOf(c)], faint: [...new Set(list.map(hostOf))].filter((id) => id !== hostOf(c)) }
  }
  for (const g of groups) near[g.id] = { full: g.folded ? [g.host.id] : g.cells.map((c) => c.id), faint: [] }

  /* the sample cell is the one with the most to show: bonded to jobs, projects and other cells alike */
  const worth = (c) => {
    if (c.family.folded) return -1
    if (!c.usedIn) return c.beside.length + c.holds.length
    const kinds = new Set(c.usedIn.map((u) => u.kind)).size
    return kinds * 100 + c.usedIn.length * 10 + Math.min(c.with.length, 9)
  }
  const sample = ordered.reduce((best, c) => (!best || worth(c) > worth(best) ? c : best), null)

  /* words */
  const about = splitAbout(basics.summary)
  const notes = on('notes', [
    ['More about me', about.rest],
    ['Why', paragraphs(extras.why)],
    ['How I work', paragraphs(extras.how)],
    ['Outside work', paragraphs(extras.outside)],
    ['Next', paragraphs(extras.next)],
  ].filter(([, t]) => t.length))
  const contact = on('contact', [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean))

  return {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    about, notes, contact, families, rows, groups, plans, seats, cells, near, sample,
    total: ordered.length,
    rtl: isRtl(`${basics.name} ${basics.label} ${basics.summary}`),
  }
}

const isRtl = (t) => {
  const r = (t.match(/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g) || []).length
  return r * 2 > (t.match(/\p{L}/gu) || []).length
}

// The notch holds one sentence and a short paragraph; what does not fit goes to the notes under the chart.
const ROOM = 230
function splitAbout(summary) {
  const paras = paragraphs(summary)
  if (!paras.length) return { sentence: '', body: [], rest: [] }
  const sentences = paras.map((p) => p.match(/.+?(?:[.!?؟](?=\s|$)|[。！？]|$)/gsu).map((x) => x.trim()).filter(Boolean))
  let sentence = ''
  if (sentences[0][0].length <= 150) sentence = sentences[0].shift()
  const body = []
  const rest = []
  let left = ROOM
  for (const list of sentences) {
    const here = []
    while (list.length && left >= 0 && !rest.length && (list[0].length <= left || (!sentence && !body.length && !here.length))) {
      left -= list[0].length
      here.push(list.shift())
    }
    if (here.length) body.push(here.join(' '))
    if (list.length) {
      left = -1
      rest.push(list.join(' '))
    }
  }
  return { sentence, body, rest }
}

/* ---------- what the key panel says about a cell ---------- */

export function describe(c) {
  if (c.kind === 'fold') return family(c.family)
  const x = c.src
  if (c.kind === 'education') {
    const title = degree(x) || x.institution
    return {
      kind: 'Education', title,
      meta: [title === x.institution ? '' : x.institution, span(x)],
      groups: [group('Named in', c.usedIn), group('Together with', c.with), group('Listed with', c.listedWith)],
      link: x.url,
    }
  }
  if (c.kind === 'work')
    return {
      kind: 'Experience', title: c.name,
      meta: [x.position, period(x.startDate, x.endDate)],
      paras: paragraphs(x.summary), points: x.highlights,
      groups: [group('Mentions', [...c.holds, ...beside(c, 'named')]), group('Projects begun then', beside(c, 'years'))],
      link: x.url,
    }
  if (c.kind === 'projects')
    return {
      kind: x.side ? 'Side project' : 'Project', title: c.name,
      meta: [span(x)],
      paras: paragraphs(x.description), points: x.highlights,
      groups: [group('Mentions', c.holds), group('Mentioned by', beside(c, 'named')), group('Begun while at', beside(c, 'years'))],
      link: x.url,
    }
  if (c.kind === 'interest')
    return { kind: 'Interest', title: c.name, meta: [x.keywords.join(', ')], groups: [group('Listed with', c.listedWith)] }
  const jobs = c.usedIn.filter((u) => u.kind === 'work').length
  const made = c.usedIn.length - jobs
  const counted = [jobs && count(jobs, 'job', 'jobs'), made && count(made, 'project', 'projects')].filter(Boolean).join(' and ')
  return {
    kind: c.kind === 'keyword' ? 'Project keyword' : c.group, title: c.name,
    meta: [c.first ? `First named in ${c.first.name}${c.start ? `, ${year(c.start)}` : ''}` : 'Listed as a skill; no job or project names it', counted && `Named by ${counted}`],
    groups: [group('Named in', c.usedIn), group('Together with', c.with), group('Listed with', c.listedWith)],
  }
}
export function family(f) {
  return { kind: 'Family', title: f.label, meta: [count(f.cells.length, 'cell', 'cells')], groups: [group('Holds', f.cells)] }
}
const group = (label, cells) => ({ label, cells: cells || [] })
const beside = (c, how) => c.beside.filter((b) => b.how === how).map((b) => b.cell)

// Read aloud: symbol, name, family, where it was first named.
export function spoken(c) {
  const sym = c.symbol.text + c.symbol.sub
  if (c.kind === 'fold') return `${sym}, ${c.name}, a family of ${c.family.cells.length}`
  const x = c.src
  const last = {
    education: () => (c.name === x.institution ? '' : `studied at ${x.institution}`),
    work: () => x.position,
    projects: () => span(x),
  }[c.kind]
  const where = last ? last() : c.first ? `first named in ${c.first.name}` : ''
  return [sym, c.name, c.family.label, where].filter(Boolean).join(', ')
}

// What each part of the sample cell means, in the words of that cell.
export function legendOf(c) {
  const prop = () => {
    if (c.kind === 'work') return c.start ? 'the years there' : 'the position held'
    if (c.kind === 'projects' || c.kind === 'education') return c.start ? 'its years' : 'where it belongs'
    if (!c.usedIn.length) return 'no job or project names it'
    return c.start ? 'year first named, and in how many places' : 'how many jobs or projects name it'
  }
  return [
    ['number', c.start ? 'place in order of date' : 'place in order given'],
    ['symbol', 'letters from its name'],
    ['name', `in the family ${c.family.label}`],
    ...(c.prop ? [['prop', prop()]] : []),
  ]
}
