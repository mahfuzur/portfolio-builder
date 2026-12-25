// Turns a résumé into a print: events in date order, and what each event's tracks stand for.
// Every rule here is written out in the README. Nothing is inferred beyond names and dates.
import { period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'side', 'skills', 'education', 'next', 'contact']
const MOST = 9 // tracks one event may draw
const isMap = (v) => v && typeof v === 'object' && !Array.isArray(v)

// a small repeatable random source: the same résumé always gives the same print
export function dice(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// "2021" starts at 2021.0 and ends at 2022.0; "2021-03" starts at 2021.17
const from = (d) => (d ? +d.slice(0, 4) + (d.length > 4 ? (+d.slice(5, 7) - 1) / 12 : 0) : null)
const upTo = (d) => (d ? +d.slice(0, 4) + (d.length > 4 ? +d.slice(5, 7) / 12 : 1) : null)

const low = (t) => t.toLowerCase().replace(/\s+/g, ' ').trim()
const single = (t) => low(t).replace(/s$/, '')
const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// "Grading and drainage" is also met as "grading" and as "drainage"
const forms = (skill) => [skill, ...skill.split(/\s+(?:and|&)\s+|\s*\/\s*/i)].filter((t, i, a) => t && a.indexOf(t) === i)

function named(skill, text) {
  return forms(skill).some((f) => {
    const short = f.length < 4
    if (!/^[\x20-\u024f]+$/.test(f)) return text.includes(f)
    // names of three letters or fewer ("Go", "R") must match their capitals
    const word = short ? escape(f) : `${escape(f.replace(/s$/i, ''))}s?`
    return new RegExp(`(^|[^\\p{L}\\p{N}])${word}(?![\\p{L}\\p{N}+#])`, short ? 'u' : 'iu').test(text)
  })
}

// the first few words of a longer text, for the end of a track
export function brief(text, most = 30) {
  if (text.length <= most) return text
  const cut = text.slice(0, most)
  const word = cut.replace(/\s+\S*$/, '')
  return `${(word.length > most / 2 ? word : cut).replace(/[\s,;:.]+$/, '')}…`
}

function sentence(basics) {
  const text = basics.summary.split(/\n\s*\n/)[0].trim()
  const first = text.match(/^.+?[.!?。！？؟](?=\s|$)/su)?.[0] || text
  return first && first.length <= 170 ? first : basics.label || (first ? brief(first, 150) : '')
}

export function model(resume, settings) {
  const { basics, extras, interests } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)
  const groups = on('skills') ? resume.skills : []
  const skills = groups.flatMap((g, i) => (g.keywords.length ? g.keywords : [g.name]).map((name) => ({ group: i, name })))
  const used = isMap(settings?.used) ? settings.used : {}
  const belongs = isMap(settings?.belongs) ? settings.belongs : {}

  // jobs, oldest first. Résumés list the newest first, so turn them round; sort only when every one has a date.
  let jobs = on('experience') ? [...resume.work].reverse() : []
  const dated = jobs.length > 0 && jobs.every((j) => j.startDate)
  if (dated) jobs.sort((a, b) => from(a.startDate) - from(b.startDate))
  jobs = jobs.map((j) => ({
    type: 'job',
    title: j.name,
    role: j.position,
    when: period(j.startDate, j.endDate),
    a: from(j.startDate),
    b: j.startDate ? (j.endDate ? upTo(j.endDate) : 9999) : null,
    text: j.summary,
    points: j.highlights,
    words: [],
    url: j.url,
    children: [],
  }))

  let works = on('projects') ? [...resume.projects].reverse() : []
  works = works.map((p) => ({
    type: 'project',
    title: p.name,
    role: '',
    when: period(p.startDate, p.endDate),
    a: from(p.startDate) ?? (p.endDate ? +p.endDate.slice(0, 4) : null),
    b: upTo(p.endDate) ?? (p.startDate ? +p.startDate.slice(0, 4) + 1 : null),
    text: p.description,
    points: p.highlights,
    words: p.keywords,
    url: p.url,
    children: [],
  }))

  // a project goes with the job that covers most of its dates, when that is at least half of them
  for (const p of works) {
    const said = belongs[p.title]
    p.parent = said && jobs.find((j) => low(j.title) === low(String(said)))
    p.said = Boolean(p.parent)
    if (!p.parent && p.a !== null) {
      const share = (j) => (j.a === null ? 0 : (Math.min(p.b, j.b) - Math.max(p.a, j.a)) / (p.b - p.a || 1))
      const best = jobs.reduce((m, j) => (share(j) > (m ? share(m) : 0) ? j : m), null)
      if (best && share(best) >= 0.5) p.parent = best
    }
  }

  // along the beam: by date where there are dates, a project never before its job, the undated last
  const events = [...jobs]
  const loose = []
  for (const p of works) {
    if (p.parent || (p.a !== null && (dated || !jobs.length))) {
      const first = p.parent ? events.indexOf(p.parent) + 1 : 0
      let at = first
      if (dated || !jobs.length) for (let i = first; i < events.length; i++) if (events[i].a !== null && p.a !== null && events[i].a <= p.a) at = i + 1
      while (!dated && events[at]?.parent === p.parent && p.parent) at++
      events.splice(at, 0, p)
    } else loose.push(p)
  }
  events.push(...loose)
  const side = extras.sideProject
  if (on('side') && side.name)
    events.push({ type: 'side', title: side.name, role: '', when: '', a: null, text: side.description, points: [], words: [], url: side.url, children: [] })

  events.forEach((e, i) => {
    e.id = i
  })
  events.forEach((e) => e.parent && e.parent.children.push(e))

  for (const e of events) {
    // skills: said in the settings, given as a keyword, or named in the entry's own words
    const said = Array.isArray(used[e.title]) ? used[e.title].map((t) => low(String(t))) : []
    const prose = [e.role, e.text, ...e.points].join('\n')
    const topics = []
    const met = new Set(skills.filter((k) => said.includes(low(k.name))))
    for (const w of e.words) {
      const hit = skills.find((k) => forms(k.name).some((f) => single(f) === single(w)))
      if (hit) met.add(hit)
      else topics.push(w)
    }
    for (const k of skills) if (named(k.name, prose)) met.add(k)
    const list = [
      ...e.points.map((text) => ({ kind: 'arc', text })),
      ...skills.filter((k) => met.has(k)).map((k) => ({ kind: `skill${k.group}`, text: k.name })),
      ...topics.map((text) => ({ kind: 'topic', text })),
    ]
    // draw at most nine, a fair share of each kind; a project keeps two for its own V
    const room = MOST - (e.type === 'job' ? 0 : 2)
    if (list.length > room) {
      const piles = ['a', 's', 't'].map((k) => list.filter((t) => t.kind[0] === k))
      const keep = new Set()
      for (let i = 0; keep.size < room; i++) for (const pile of piles) if (pile[i] && keep.size < room) keep.add(pile[i])
      list.forEach((t) => (t.hidden = !keep.has(t)))
    }
    let n = 0
    for (const t of list) if (!t.hidden) t.n = ++n
    // with no skills in the résumé there is one kind of track and no key
    if (!skills.length) list.forEach((t) => (t.kind = 'arc'))
    e.outcomes = list
  }

  const kinds = []
  if (skills.length) {
    const any = (k) => events.some((e) => e.outcomes.some((t) => t.kind === k))
    if (any('arc')) kinds.push({ id: 'arc', shape: 'Long arc', means: 'a result' })
    groups.forEach((g, i) => kinds.push({ id: `skill${i}`, shape: 'Spiral', means: g.name, group: i, words: g.keywords }))
    if (any('topic')) kinds.push({ id: 'topic', shape: 'Straight', means: 'what it was about' })
    if (events.some((e) => e.type !== 'job')) kinds.push({ id: 'v', shape: 'V in open film', means: 'a project' })
    for (const k of kinds) {
      k.in = events.filter((e) => (k.id === 'v' ? e.type !== 'job' : e.outcomes.some((t) => t.kind === k.id && !t.hidden))).map((e) => e.id)
      k.count = k.id === 'v' ? k.in.length : events.reduce((s, e) => s + e.outcomes.filter((t) => t.kind === k.id && !t.hidden).length, 0)
    }
  }

  const study = on('education')
    ? [...resume.education].reverse().map((e) => {
        const what = [e.studyType, e.area].filter(Boolean).join(' ')
        return { what: what || e.institution, where: what ? e.institution : '', when: period(e.startDate, e.endDate), url: e.url }
      })
    : []

  const about = on('about')
  const notes = about
    ? [
        ['', basics.summary],
        ['Why', extras.why],
        ['How I work', extras.how],
        ['Outside work', extras.outside || interests.map((i) => i.name).join(', ')],
      ].filter(([, t]) => t)
    : []
  const links = on('contact')
    ? [
        basics.email && ['Email', basics.email, `mailto:${basics.email}`],
        basics.url && ['Website', plainUrl(basics.url), basics.url],
        ...basics.profiles.filter((p) => p.url).map((p) => [p.network || 'Profile', p.network || plainUrl(p.url), p.url]),
      ].filter(Boolean)
    : []

  const years = events.map((e) => e.a).filter((a) => a !== null).map(Math.floor)
  const still = jobs.some((j) => j.b === 9999)
  const last = Math.max(...years, ...events.filter((e) => e.b && e.b !== 9999).map((e) => Math.ceil(e.b) - 1))
  const span = years.length ? period(String(Math.min(...years)), still ? '' : String(last)) : ''

  return {
    name: basics.name,
    label: basics.label,
    line: about ? sentence(basics) : '',
    where: place(basics.location),
    notes,
    events,
    kinds,
    groups,
    study,
    links,
    span,
    next: on('next') ? extras.next : '',
    seed: basics.name + events.length,
    rtl: settings?.direction === 'rtl' || (settings?.direction !== 'ltr' && /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufefc]/u.test(basics.name)),
  }
}
