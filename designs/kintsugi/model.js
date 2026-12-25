// Turns a résumé into a bowl: which shards there are, in what order they come, which chip belongs in the edge
// of which shard, and what each seam joins. Every word about the person comes from the résumé, or from the
// `seams` setting; what is worked out here is only order, dates and whether two names are the same.
import { host, paragraphs, period as years, place, plainUrl, year } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const COLORS = { cloth: '#1c1917', glaze: '#a8bfae', band: '#3a5972', gold: '#d3a336', goldLight: '#f5dc8f', text: '#f1ecdf' }
const LARGE = 16 // large shards for work, the merged one included
const SMALL = 6 // shards beside the foot, the merged one included

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
export const isRtl = (text) => {
  const letters = Array.from(text).filter((c) => /\p{L}/u.test(c))
  return letters.length > 0 && letters.filter((c) => RTL.test(c)).length > letters.length / 2
}

// "2016–2021" never breaks over two lines, nor turns round in a right-to-left one
const span = (a, b) => years(a, b) && `\u2066${years(a, b).replace('–', '\u2060–\u2060')}\u2069`

export const firstSentence = (text) => (text.replace(/\s+/g, ' ').trim().match(/^.*?(?:[.!?؟।](?=\s|$)|[。！？]|$)/u) || [''])[0]

// How wide a line of the name is, in ems.
const WIDE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/
const wide = (text) =>
  Array.from(text).reduce((w, c) => w + (WIDE.test(c) ? 1 : /[ilj.,'’ \-ftI]/.test(c) ? 0.33 : /[mwMW]/.test(c) ? 0.92 : /\p{Lu}/u.test(c) ? 0.73 : /\p{M}/u.test(c) ? 0.1 : 0.55), 0)

// The name on the foot: on one, two or three lines, whichever can be written largest inside the circle.
// The size comes back as a share of the bowl's radius.
function stamp(name, inner) {
  const bits = name.split(/(?<=-)|\s+/).filter(Boolean)
  const join = (list) => list.reduce((t, b) => (t && !t.endsWith('-') ? `${t} ${b}` : t + b), '')
  const all = [[join(bits)]]
  for (let i = 1; i < bits.length; i++) {
    all.push([join(bits.slice(0, i)), join(bits.slice(i))])
    for (let j = i + 1; j < bits.length; j++) all.push([join(bits.slice(0, i)), join(bits.slice(i, j)), join(bits.slice(j))])
  }
  const sized = all.map((lines) => {
    // every line has to end inside the circle, the outer ones where it is narrower
    const need = lines.map((l, i) => Math.hypot(wide(l) / 2, (Math.abs(i - (lines.length - 1) / 2) + 0.42) * 1.16))
    return { lines, size: Math.min(inner / Math.max(...need), 0.128) }
  })
  return sized.reduce((a, b) => (b.size > a.size * 1.04 ? b : a))
}

const months = (date, end) => (date ? Number(date.slice(0, 4)) * 12 + (date.length > 4 ? Number(date.slice(5, 7)) - 1 : end ? 11 : 0) : null)
const same = (a, b) => Boolean(a) && a.trim().toLowerCase() === String(b).trim().toLowerCase()
const names = (text, name) => {
  const w = name.trim().toLowerCase()
  if (Array.from(w).length < 3) return false
  return new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u').test(text.toLowerCase())
}

// The job a project was part of: the one that names it or is named by it, or else the one that shares the most
// months with it. The slip says which of the two it was.
function partOf(project, work) {
  const words = [project.description, ...project.highlights].join(' ')
  const named = work.findIndex((w) => names([w.summary, ...w.highlights].join(' '), project.name) || names(words, w.name))
  if (named >= 0) return { job: named, why: 'named' }
  const a = months(project.startDate) ?? months(project.endDate)
  if (a === null) return null
  const b = months(project.endDate, true) ?? months(project.startDate, true)
  let job = -1
  let most = 0
  work.forEach((w, i) => {
    if (!w.startDate) return
    const shared = Math.min(b, w.endDate ? months(w.endDate, true) : Infinity) - Math.max(a, months(w.startDate)) + 1
    if (shared > most) [most, job] = [shared, i]
  })
  return job < 0 ? null : { job, why: 'dates' }
}

// oldest first. A résumé lists the newest first, so an undated list is only turned round.
const oldestFirst = (list) => {
  const turned = [...list].reverse()
  return turned.every((x) => x.startDate || x.endDate) ? turned.sort((a, b) => (a.startDate || a.endDate).localeCompare(b.startDate || b.endDate)) : turned
}

const course = (e) => [e.studyType, e.area].filter(Boolean).join(', ')

const asJob = (w) => ({
  title: w.position || w.name,
  at: w.position ? w.name : '',
  when: span(w.startDate, w.endDate),
  start: w.startDate,
  end: w.endDate,
  text: paragraphs(w.summary),
  points: w.highlights,
  url: w.url,
})
const asCourse = (e) => ({
  title: course(e) || e.institution,
  at: course(e) ? e.institution : '',
  short: e.studyType,
  when: span(e.startDate, e.endDate),
  start: e.startDate,
  end: e.endDate,
  text: [],
  points: [],
  url: e.url,
})

// the oldest ones become one shard that lists them all
function merge(list, most, title) {
  if (list.length <= most) return list
  const old = list.slice(0, list.length - most + 1)
  const from = old.find((x) => x.start)?.start || ''
  const ends = old.map((x) => x.end || x.start).filter(Boolean).sort()
  const one = { title, at: '', when: span(from, ends[ends.length - 1]), start: from, end: ends[ends.length - 1] || '', text: [], points: [], url: '', list: old }
  return [one, ...list.slice(old.length)]
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)

  const jobsIn = on('experience') ? work : []
  const jobRows = oldestFirst(jobsIn)
  const jobs = merge(jobRows.map(asJob), LARGE, 'Early years').map((p) => ({ ...p, kind: 'job' }))
  const merged = jobRows.length - jobs.length
  const shardOfRow = (row) => Math.max(0, row - merged)
  const courses = merge(on('education') ? oldestFirst(education).map(asCourse) : [], SMALL, 'Earlier courses').map((p) => ({ ...p, kind: 'course' }))

  // ---- periods in order: jobs by their start, each course before the first job that starts after it
  const periods = []
  let c = 0
  jobs.forEach((j) => {
    while (c < courses.length) {
      const from = courses[c].start || courses[c].end
      if (from && j.start && from.localeCompare(j.start) > 0) break
      periods.push(courses[c++])
    }
    periods.push(j)
  })
  while (c < courses.length) periods.push(courses[c++])
  periods.forEach((p, i) => (p.id = `p${i}`))
  const shardIds = jobs.map((j) => j.id)

  // ---- chips
  const chips = on('projects')
    ? projects.map((p, i) => {
        const part = jobRows.length ? partOf(p, jobRows) : null
        return {
          id: `c${i}`,
          kind: 'chip',
          title: p.name,
          when: span(p.startDate, p.endDate),
          start: p.startDate,
          end: p.endDate,
          text: paragraphs(p.description),
          points: p.highlights,
          tags: p.keywords,
          url: p.url,
          into: part ? shardIds[shardOfRow(part.job)] : 'more',
          why: part?.why || '',
        }
      })
    : []
  // projects that no job claims have a shard of their own
  const loose = chips.filter((x) => x.into === 'more')
  const more = loose.length ? { id: 'more', kind: 'more', title: jobs.length ? 'More projects' : 'Projects', at: '', when: '', text: [], points: [] } : null

  // ---- seams: one between each period and the next
  const lines = settings?.seams && typeof settings.seams === 'object' ? settings.seams : {}
  const seams = periods.slice(1).map((b, i) => {
    const a = periods[i]
    const where = (p) => p.at || p.title
    const y = year(b.start || b.end)
    const own = [`${where(b)}, ${y}`, where(b)].map((k) => lines[k]).find((v) => typeof v === 'string' && v.trim())
    const over = Boolean(a.start && b.start) && !a.list && (!a.end || a.end.slice(0, 7).localeCompare(b.start.slice(0, a.end.length)) > 0)
    const back = periods.slice(0, i).some((p) => !p.list && p.kind === b.kind && same(where(p), where(b))) && !same(where(a), where(b))
    const facts = []
    if (!a.list && !b.list) {
      if (a.kind === b.kind && same(where(a), where(b))) facts.push('The same place, under a new title.')
      else if (back) facts.push(`Back at ${where(b)}.`)
      else if (a.kind === b.kind && a.at && b.at && same(a.title, b.title)) facts.push('The same title, at a new place.')
    }
    // what else the résumé dates to that year
    const also = !y
      ? []
      : chips.flatMap((p) => [year(p.start) === y && [p, 'begun'], year(p.end) === y && year(p.end) !== year(p.start) && [p, 'finished']].filter(Boolean)).map(([p, did]) => ({ id: p.id, title: p.title, did }))
    return { id: `s${i}`, kind: 'seam', a: a.id, b: b.id, year: y, own: own ? own.trim() : '', facts, over, also, before: a, after: b }
  })

  // ---- the foot, the band and the seal
  const about = on('about')
    ? [
        ['', paragraphs(basics.summary)],
        ['Why', paragraphs(extras.why)],
        ['How I work', paragraphs(extras.how)],
        ['Outside work', extras.outside ? paragraphs(extras.outside) : interests.length ? [interests.map((i) => i.name).join(', ')] : []],
        ['Next', paragraphs(extras.next)],
      ].filter(([, t]) => t.length)
    : []
  const side = on('about') && extras.sideProject.name ? extras.sideProject : null
  const contact = on('contact')
    ? [
        basics.email && ['Email', basics.email, `mailto:${basics.email}`],
        basics.url && ['Website', plainUrl(basics.url), basics.url],
        ...basics.profiles.filter((p) => p.url).map((p) => [p.network || host(p.url), p.username || plainUrl(p.url), p.url]),
      ].filter(Boolean)
    : []
  const groups = on('skills') ? skills : []
  const words = groups.flatMap((g) => (g.keywords.length ? g.keywords : [g.name]))

  // ---- the order everything is read in: a change, the period it leads to, the projects set in that period
  const steps = [{ id: 'foot', kind: 'foot' }]
  periods.forEach((p, i) => {
    if (i) steps.push(seams[i - 1])
    steps.push(p, ...chips.filter((x) => x.into === p.id))
  })
  if (more) steps.push(more, ...loose)
  if (groups.length) steps.push({ id: 'skills', kind: 'skills' })
  if (contact.length) steps.push({ id: 'contact', kind: 'contact' })

  const given = settings?.colors || {}
  const colors = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, /^#[0-9a-f]{6}$/i.test(given[k] || '') ? given[k] : v]))
  const direction = settings?.direction
  return {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    line: on('about') ? firstSentence(basics.summary) : '',
    stamp: stamp(basics.name, 0.318),
    rtl: direction === 'rtl' || (direction !== 'ltr' && isRtl(basics.name)),
    start: settings?.start === 'mended' ? 'mended' : 'pieces',
    periods,
    courses,
    jobs,
    more,
    chips,
    seams,
    about,
    side,
    contact,
    groups,
    words,
    steps,
    byId: Object.fromEntries(steps.map((x) => [x.id, x])),
    // the shards in the order they are mended
    shards: steps.filter((x) => ['job', 'course', 'more', 'chip'].includes(x.kind)),
    colors,
  }
}
