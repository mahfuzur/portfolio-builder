// Turns a résumé into lines and stops, and decides where two lines meet. Pure: no window, no chance.
// The rules it follows are written out in README.md. Keep the two in step.
import { host, period, place, plainUrl } from '../../lib/format.js'
import { firstSentence } from './text.js'

export const SECTIONS = ['work', 'projects', 'study', 'own', 'skills', 'contact', 'next']
export const PALETTE = ['#d8343a', '#1f6fd1', '#1d9a6c', '#f0b323']
export const MOST_LINES = 5
export const MOST_SYMBOLS = 8
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const RTL = /[\p{sc=Arabic}\p{sc=Hebrew}\p{sc=Syriac}\p{sc=Thaana}]/u

// the words an owner can use in `lines` to mean every entry of one kind
const KIND_OF = { work: 'job', study: 'study', projects: 'project', 'own time': 'own' }
const DEFAULTS = [
  ['job', 'Work'],
  ['study', 'Study'],
  ['project', 'Projects'],
  ['own', 'Own time'],
]

const object = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
const texts = (v) => (Array.isArray(v) ? v : [v]).filter((x) => typeof x === 'string' && x.trim())
const fold = (t) => String(t).trim().toLowerCase()

/* ------------------------------------------------------------------ is this name written here? */

const words = (t) => t.toLowerCase().normalize('NFKC').match(/[\p{L}\p{M}\p{N}+#]+/gu) || []
const single = (w) => (/^[a-z]{4,}s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w)
const key = (t) => words(t).map(single).join(' ')

// The whole name, as whole words. "Waterfront" is "Waterfronts"; "design" is not "designer".
function named(text, name) {
  if (!text || !name) return false
  if (/^[\x21-\x7e]{1,3}$/.test(name)) {
    const safe = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return name !== name.toLowerCase() && new RegExp(`(^|[^\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}+#])`, 'u').test(text)
  }
  if (/[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]/u.test(name)) return Array.from(name).length > 1 && text.includes(name)
  const k = key(name)
  return Boolean(k) && ` ${key(text)} `.includes(` ${k} `)
}
// A keyword is a label somebody chose, so "Drainage" also stands for "Grading and drainage".
const tagged = (tags, name) => {
  const own = [name, ...name.split(/\s+(?:and|&|\+)\s+|\s*[,/&]\s*/i)].map(key).filter(Boolean)
  return tags.some((t) => own.includes(key(t)))
}

/* ------------------------------------------------------------------ dates */

const from = (d) => (d ? (d.length === 4 ? `${d}-01-01` : d.length === 7 ? `${d}-01` : d) : '')
const upto = (d) => (d ? (d.length === 4 ? `${d}-12-31` : d.length === 7 ? `${d}-31` : d) : '')
// The time an entry covers, as far as its dates tell. No end with a start means it goes on.
const span = (a, b) => (a || b ? { a: from(a || b), b: b ? upto(b) : '9999-12-31' } : null)

function shared(x, y) {
  if (!x || !y) return ''
  const a = x.a > y.a ? x.a : y.a
  const b = x.b < y.b ? x.b : y.b
  if (a > b) return ''
  const [p, q] = [a.slice(0, 4), b.slice(0, 4)]
  if (q === '9999') return `the time since ${p}`
  return p === q ? `the year ${p}` : `the years ${p} to ${q}`
}

/* ------------------------------------------------------------------ the model */

export function makeModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const show = Array.isArray(settings?.sections) ? SECTIONS.filter((x) => settings.sections.includes(x)) : SECTIONS
  const on = (x) => show.includes(x)

  /* ---------- everything that can be a stop, each list oldest first ---------- */

  // When every entry of a list has a start, the dates decide. Otherwise the list is turned round, since it is newest first.
  const oldest = (list) => {
    const turned = [...list].reverse()
    return turned.every((x) => x.start) ? turned.sort((p, q) => (p.start < q.start ? -1 : p.start > q.start ? 1 : 0)) : turned
  }
  const jobs = oldest(
    (on('work') ? work : []).map((w, i) => ({
      id: `job-${i}`,
      kind: 'job',
      name: w.name,
      role: w.position,
      start: w.startDate,
      when: period(w.startDate, w.endDate),
      span: span(w.startDate, w.endDate),
      summary: w.summary,
      points: w.highlights,
      tags: [],
      url: w.url,
      text: [w.position, w.summary, ...w.highlights].join('. '),
    }))
  )
  const studies = oldest(
    (on('study') ? education : []).map((e, i) => {
      const degree = [e.studyType, e.area].filter(Boolean).join(', ')
      return {
        id: `study-${i}`,
        kind: 'study',
        name: e.institution,
        role: degree,
        start: e.startDate,
        when: e.startDate || !e.endDate ? period(e.startDate, e.endDate) : e.endDate.slice(0, 4),
        span: span(e.startDate, e.endDate),
        summary: '',
        points: [],
        tags: [],
        url: e.url,
        text: degree,
      }
    })
  )
  const works = oldest(
    (on('projects') ? projects : []).map((p, i) => ({
      id: `project-${i}`,
      kind: 'project',
      name: p.name,
      role: '',
      start: p.startDate,
      when: period(p.startDate, p.endDate),
      span: span(p.startDate, p.endDate),
      summary: p.description,
      points: p.highlights,
      tags: p.keywords,
      url: p.url,
      text: [p.name, p.description, ...p.highlights].join('. '),
    }))
  )
  const side = extras.sideProject
  const likes = interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': '))
  const own = !on('own')
    ? []
    : [
        (extras.outside || likes.length > 0) && {
          id: 'outside',
          kind: 'own',
          name: 'Away from work',
          role: '',
          when: '',
          span: null,
          summary: extras.outside,
          points: likes,
          tags: [],
          url: '',
          text: '',
        },
        side.name && { id: 'side', kind: 'own', name: side.name, role: 'Side project', when: '', span: null, summary: side.description, points: [], tags: [], url: side.url, text: `${side.name}. ${side.description}` },
      ].filter(Boolean)

  const entries = [...jobs, ...studies, ...works, ...own]
  const byId = Object.fromEntries(entries.map((e) => [e.id, e]))

  // "Name" means every entry of that name. "Name, position" and "Name#2" (the second in the résumé) mean one of them.
  const inFile = [...entries].sort((p, q) => Number(p.id.split('-')[1] || 0) - Number(q.id.split('-')[1] || 0))
  const find = (wanted) => {
    const w = fold(wanted)
    const all = inFile.filter((e) => fold(e.name) === w || (e.role && fold(`${e.name}, ${e.role}`) === w))
    if (all.length) return all
    const nth = w.match(/^(.*)#(\d+)$/)
    return nth ? inFile.filter((e) => fold(e.name) === nth[1].trim()).slice(nth[2] - 1, nth[2]) : []
  }
  const setting = (table, e) => {
    const t = object(table)
    const hits = Object.keys(t).filter((k) => find(k).includes(e))
    // the more exact of two names wins
    return hits.length ? t[hits.sort((p, q) => find(p).length - find(q).length)[0]] : undefined
  }

  /* ---------- which entry comes from which: the only reasons for a ring ---------- */

  const links = [] // { from, to, why }: a project and its job, a course and the job it ran beside
  for (const e of entries) {
    if (e.kind === 'job' && setting(settings?.meets, e) === undefined) continue
    const told = setting(settings?.meets, e)
    if (told !== undefined) {
      // the owner's word replaces what the dates and texts say; an empty text means it meets nothing
      const to = texts(told).flatMap(find).find((x) => x !== e)
      if (to) links.push({ from: e, to, why: '' })
      continue
    }
    if (e.kind === 'study') {
      const j = jobs.find((x) => x.span && shared(e.span, x.span))
      if (j) links.push({ from: e, to: j, why: `Their dates share ${shared(e.span, j.span)}.` })
      continue
    }
    if (e.id === 'outside') continue
    const says = jobs.find((j) => named(j.text, e.name))
    const said = jobs.find((j) => Array.from(j.name).length > 3 && named(e.text, j.name))
    if (says || said) {
      links.push({ from: e, to: says || said, why: says ? 'The job’s own entry names it.' : 'Its own entry names the job.' })
      continue
    }
    if (e.kind !== 'project' || !e.start) continue
    const during = jobs.filter((j) => j.span && j.start && j.span.a <= e.span.a && e.span.b <= j.span.b)
    if (during.length === 1) links.push({ from: e, to: during[0], why: 'Its dates fall inside this job and no other.' })
  }
  const comesFrom = Object.fromEntries(links.map((l) => [l.from.id, l]))

  /* ---------- one order for everything, so that no line ever has to go back ---------- */

  const rank = {}
  jobs.forEach((j, i) => (rank[j.id] = i + 1))
  const placeIn = (list, base, step) => list.forEach((e, i) => (rank[e.id] = base + (i + 1) * step))
  for (const [list, before] of [
    [studies, true],
    [works, false],
    [own, false],
  ]) {
    const free = list.filter((e) => !comesFrom[e.id] || comesFrom[e.id].to.kind !== 'job')
    // no link: by its own date among the jobs, and an entry without a date waits at the start
    placeIn(free.filter((e) => !e.start), 0, 0.0001)
    for (const e of free.filter((x) => x.start)) {
      const earlier = jobs.filter((j) => j.start && j.start <= e.start).length
      rank[e.id] = (earlier ? rank[jobs.filter((j) => j.start && j.start <= e.start).pop().id] : 0) + 0.3 + list.indexOf(e) * 0.0001
    }
    for (const j of jobs) {
      const mine = list.filter((e) => comesFrom[e.id]?.to === j)
      placeIn(mine, rank[j.id] + (before ? -0.4 : 0.1), 0.0001)
    }
  }
  // something that comes from an entry that is no job stands right after it
  for (const l of links) if (l.to.kind !== 'job') rank[l.from.id] = rank[l.to.id] + 0.00005
  const inOrder = (list) => [...list].sort((p, q) => rank[p.id] - rank[q.id])

  /* ---------- the lines ---------- */

  const custom = (Array.isArray(settings?.lines) ? settings.lines : [])
    .map(object)
    .filter((l) => typeof l.name === 'string' && l.name.trim())
    .slice(0, MOST_LINES)
    .map((l) => ({
      name: l.name.trim(),
      color: HEX.test(l.color || '') ? l.color : '',
      items: [...new Set(texts(l.stops || []).flatMap((n) => (KIND_OF[fold(n)] ? entries.filter((e) => e.kind === KIND_OF[fold(n)]) : find(n))))],
    }))
  const taken = new Set(custom.flatMap((l) => l.items))
  let lines = [
    ...custom,
    ...DEFAULTS.map(([kind, name]) => ({ name, color: '', items: entries.filter((e) => e.kind === kind && !taken.has(e)) })),
  ].filter((l) => l.items.length)
  // there is room for five; what is left over rides on the fifth
  if (lines.length > MOST_LINES) {
    const rest = lines.slice(MOST_LINES).flatMap((l) => l.items)
    lines = lines.slice(0, MOST_LINES)
    lines[MOST_LINES - 1].items = [...new Set([...lines[MOST_LINES - 1].items, ...rest])]
  }
  // the first line is the one that carries the most jobs
  const trunk = lines.reduce((best, l, i) => (l.items.filter((e) => e.kind === 'job').length > lines[best].items.filter((e) => e.kind === 'job').length ? i : best), 0)

  const set = Array.isArray(settings?.colors?.lines) ? settings.colors.lines : []
  lines = lines.map((l, i) => {
    const mine = new Set(l.items)
    const visits = links.filter((k) => mine.has(k.from) && !mine.has(k.to)).map((k) => k.to)
    return {
      i,
      id: `line-${i}`,
      name: l.name,
      color: l.color || (HEX.test(set[i] || '') ? set[i] : '') || PALETTE[i] || '',
      dashed: i === 4,
      own: l.items.map((e) => e.id),
      stops: inOrder([...new Set([...l.items, ...visits])]).map((e) => e.id),
    }
  })

  /* ---------- where all lines meet, and where they end ---------- */

  const contact = !on('contact')
    ? []
    : [
        basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ].filter(Boolean)

  const here = {
    id: 'here',
    kind: 'here',
    name: basics.name,
    role: basics.label,
    when: '',
    where: place(basics.location),
    summary: basics.summary,
    why: extras.why,
    how: extras.how,
  }
  const ends = [here]
  if (contact.length) ends.push({ id: 'contact', kind: 'contact', name: 'Contact', role: '', when: '', links: contact })
  if (extras.next && on('next')) ends.push({ id: 'next', kind: 'next', name: 'What comes next', role: '', when: '', summary: extras.next })
  for (const e of ends) byId[e.id] = e
  for (const l of lines) l.stops.push(...ends.map((e) => e.id))

  const stops = [...inOrder(entries.filter((e) => lines.some((l) => l.stops.includes(e.id)))), ...ends]
  for (const s of stops) {
    s.lines = lines.filter((l) => l.stops.includes(s.id)).map((l) => l.i)
    s.ring = s.lines.length > 1
    // why each line is here: it owns the stop, or something on it has to do with the stop
    s.meets = s.kind === 'here' || s.kind === 'contact' || s.kind === 'next' ? [] : s.lines.map((i) => ({ line: i, own: lines[i].own.includes(s.id), with: links.filter((k) => k.to === s && lines[i].own.includes(k.from.id)).map((k) => ({ id: k.from.id, why: k.why })) }))
    s.from = comesFrom[s.id] ? { id: comesFrom[s.id].to.id, why: comesFrom[s.id].why } : null
  }

  /* ---------- skills: a small symbol where the entry names one ---------- */

  const groups = !on('skills')
    ? []
    : skills.map((g) => {
        const t = object(settings?.uses)
        const told = Object.keys(t).find((k) => fold(k) === fold(g.name))
        const at = {}
        if (told !== undefined) for (const e of texts(t[told]).flatMap(find)) at[e.id] = []
        else
          for (const e of entries) {
            const hits = [g.name, ...g.keywords].filter((n) => tagged(e.tags, n) || named(e.text, n))
            if (hits.length) at[e.id] = hits
          }
        return { name: g.name, keywords: g.keywords, at, symbol: -1 }
      })
  const used = groups.filter((g) => Object.keys(g.at).length)
  const best = [...used].sort((p, q) => Object.keys(q.at).length - Object.keys(p.at).length).slice(0, MOST_SYMBOLS)
  groups.filter((g) => best.includes(g)).forEach((g, i) => (g.symbol = i))
  for (const s of stops) s.skills = groups.filter((g) => g.at[s.id]).map((g) => ({ name: g.name, symbol: g.symbol, hits: g.at[s.id] }))

  /* ---------- the title block ---------- */

  const said = firstSentence(basics.summary) || firstSentence(extras.why)
  const wanted = settings?.direction
  return {
    name: basics.name,
    label: basics.label,
    where: here.where,
    line: said,
    lines,
    trunk,
    stops,
    byId,
    groups,
    contact,
    rtl: wanted === 'rtl' || (wanted !== 'ltr' && RTL.test(basics.name)),
  }
}
