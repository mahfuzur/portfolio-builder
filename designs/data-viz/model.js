// Turns a résumé into marks for one chart: arcs for jobs and study, dots for projects, lanes for skill areas,
// and the ties between them.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { mentions, namesAny, ready, termsOf } from './words'

export const SECTIONS = ['about', 'jobs', 'projects', 'skills', 'education', 'contact']
const MOST_AREAS = 8
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/

const yearOf = (d) => Number(d.slice(0, 4))
const monthOf = (d) => (d.length > 4 ? Number(d.slice(5, 7)) : 0)

// Where an entry starts and stops on the scale of years. A date given as a year alone is put at the middle of it.
function when(e) {
  if (!e.startDate && !e.endDate) return null
  const a = e.startDate || e.endDate
  const b = e.endDate || (e.startDate ? '' : a)
  let from = yearOf(a) + (monthOf(a) ? (monthOf(a) - 1) / 12 : 0.5)
  let to = b ? yearOf(b) + (monthOf(b) ? monthOf(b) / 12 : 0.5) : null
  if (b && yearOf(a) === yearOf(b)) {
    if (!monthOf(a)) from = yearOf(a)
    if (!monthOf(b)) to = yearOf(b) + 1
  }
  if (to !== null && to <= from) to = from + 1 / 12
  return { from, to, soft: Boolean(b) && !monthOf(b) }
}

function lasted(e, now) {
  if (!monthOf(e.startDate || '') || (e.endDate && !monthOf(e.endDate)) || (!e.endDate && !now)) return ''
  const end = e.endDate ? yearOf(e.endDate) * 12 + monthOf(e.endDate) : now.year * 12 + now.month
  const n = end - (yearOf(e.startDate) * 12 + monthOf(e.startDate)) + 1
  if (n < 1) return ''
  const part = (x, w) => (x ? `${x} ${w}${x === 1 ? '' : 's'}` : '')
  return [part(Math.floor(n / 12), 'year'), part(n % 12, 'month')].filter(Boolean).join(' ')
}

const firstSentence = (text) => {
  const [first = ''] = paragraphs(text)
  const cut = first.match(/^[\s\S]{12,}?(?:[.!?…](?=\s+[^\p{Ll}\s])|[。！？])/u)
  return cut ? cut[0] : first
}

// Jobs held at the same time share the thickness of the ring: each gets a lane within its group.
function lanes(items) {
  const sorted = [...items].sort((a, b) => a.v0 - b.v0 || a.v1 - b.v1)
  let group = []
  let end = -Infinity
  const close = () => group.forEach((x) => (x.lanes = Math.max(...group.map((y) => y.lane)) + 1))
  for (const x of sorted) {
    if (x.v0 >= end - 0.02) {
      close()
      group = []
      end = -Infinity
    }
    let lane = 0
    while (group.some((y) => y.lane === lane && y.v1 > x.v0 + 0.02)) lane++
    x.lane = lane
    group.push(x)
    end = Math.max(end, x.v1)
  }
  close()
}

// `now` is null until the visitor's own clock is known; until then something still running is drawn to the end of
// the last year the résumé mentions.
export function build(resume, settings, now) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)

  const jobs = (on('jobs') ? work : []).map((e, i) => ({
    id: `job-${i}`, ring: 'inner', kind: 'job',
    title: e.position || e.name, org: e.position ? e.name : '', name: e.name, source: e,
    text: e.summary, points: e.highlights, url: e.url, tags: [],
    words: ready([e.position, e.summary, ...e.highlights]), // an employer's own name says nothing about the job
  }))
  const studies = (on('education') ? education : []).map((e, i) => {
    const course = [e.studyType, e.area].filter(Boolean).join(', ')
    return {
      id: `study-${i}`, ring: 'inner', kind: 'study',
      title: course || e.institution, org: course ? e.institution : '', name: e.institution, source: e,
      text: '', points: [], url: e.url, tags: [],
    }
  })
  const things = (on('projects') ? projects : []).map((e, i) => ({
    id: `project-${i}`, ring: 'middle', kind: 'project',
    title: e.name, org: '', name: e.name, source: e,
    text: e.description, points: e.highlights, url: e.url, tags: e.keywords,
    words: ready([e.name, e.description, ...e.highlights, ...e.keywords]),
  }))
  const inner = [...jobs, ...studies]
  const all = [...inner, ...things]

  // ---- years
  for (const x of all) {
    // a project with a start and no end is put at its start: nothing says it is still going on
    const e = x.kind === 'project' && !x.source.endDate ? { ...x.source, endDate: x.source.startDate } : x.source
    x.years = period(e.startDate, e.endDate)
    x.running = !e.endDate && Boolean(e.startDate)
    x.span = when(e)
    x.lasted = lasted(x.source, now)
  }
  const dated = all.filter((x) => x.span)
  const known = dated.flatMap((x) => [Math.floor(x.span.from), Math.ceil(x.span.to ?? x.span.from) - 1])
  const horizon = dated.length ? Math.max(Math.max(...known) + 1, ...dated.map((x) => x.span.to ?? 0)) : 0
  const today = now ? now.year + (now.month - 0.5) / 12 : horizon
  for (const x of dated) if (x.span.to === null) x.span.to = Math.max(today, x.span.from + 1 / 12)
  // "2009–2013" followed by a start in August 2013 is one after the other, not an overlap
  for (const x of inner)
    if (x.span?.soft) {
      const y = Math.floor(x.span.to)
      const next = inner.filter((o) => o !== x && o.span && o.span.from > x.span.from && o.span.from >= y && o.span.from < x.span.to)
      if (next.length) x.span.to = Math.min(...next.map((o) => o.span.from))
    }

  // ---- one scale for all three rings. Entries without dates go in a stretch of their own after the years.
  const t0 = dated.length ? Math.min(...dated.map((x) => x.span.from)) : 0
  const t1 = dated.length ? Math.max(...dated.map((x) => x.span.to)) : 0
  const looseInner = inner.filter((x) => !x.span).reverse()
  const looseDots = things.filter((x) => !x.span).reverse()
  const u0 = dated.length ? t1 + 1 : 0
  for (const x of dated) [x.v0, x.v1] = [x.span.from, x.span.to]
  for (const set of [looseInner, looseDots]) set.forEach((x, i) => ([x.v0, x.v1] = [u0 + i / set.length, u0 + (i + 1) / set.length]))
  lanes(inner)

  // ---- skill areas, eight at most
  const listed = on('skills') ? skills : []
  const areas = listed.slice(0, listed.length > MOST_AREAS ? MOST_AREAS : undefined).map((k) => ({ title: k.name, keywords: k.keywords, terms: termsOf(k), names: [k.name] }))
  const rest = listed.slice(areas.length)
  if (rest.length) areas.push({ title: 'Other', other: true, keywords: rest.flatMap((k) => [k.name, ...k.keywords]), terms: rest.flatMap(termsOf), names: rest.map((k) => k.name) })
  const given = settings?.links && typeof settings.links === 'object' ? settings.links : {}
  const lanesOut = areas.map((a, i) => {
    const hand = a.names.flatMap((n) => (Array.isArray(given[n]) ? given[n].map(String) : []))
    const used = [...jobs, ...things].filter((x) => hand.includes(x.name) || namesAny(x.words, a.terms))
    const spans = []
    for (const x of [...used].sort((p, q) => p.v0 - q.v0)) {
      const last = spans[spans.length - 1]
      if (last && x.v0 <= last[1] + 0.02) last[1] = Math.max(last[1], x.v1)
      else spans.push([x.v0, x.v1])
    }
    const years = used.filter((x) => x.span)
    const a0 = years.length ? Math.min(...years.map((x) => x.span.from)) : 0
    const a1 = years.length ? Math.max(...years.map((x) => x.span.to)) : 0
    const still = years.some((x) => x.running)
    return {
      id: `skill-${i}`, ring: 'outer', kind: 'skill', i,
      title: a.title, org: '', other: a.other, keywords: a.keywords, spans, uses: used,
      v0: spans.length ? spans[0][0] : u0 + 1,
      years: years.length ? period(String(Math.floor(a0)), still ? '' : String(Math.ceil(a1) - 1)) : '',
    }
  })

  // ---- ties
  for (const x of all) x.skills = lanesOut.filter((k) => k.uses.includes(x))
  for (const x of inner) x.projects = []
  for (const p of things) {
    const named = jobs.filter((j) => mentions(j.words, p.name))
    const shared = (j) => (p.span && j.span ? Math.min(p.span.to, j.span.to) - Math.max(p.span.from, j.span.from) : 0)
    const best = jobs.reduce((b, j) => (shared(j) > (b ? shared(b) : 0) ? j : b), null)
    p.jobs = named.length ? named : best ? [best] : []
    p.jobs.forEach((j) => j.projects.push(p))
  }

  const ringNo = { inner: 0, middle: 1, outer: 2 }
  const marks = [...all, ...lanesOut].sort((a, b) => a.v0 - b.v0 || ringNo[a.ring] - ringNo[b.ring])
  marks.forEach((x, i) => (x.order = i))

  const contact = on('contact')
    ? [
        basics.email && { kind: 'mail', label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { kind: 'web', label: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.filter((p) => p.url).map((p) => ({ kind: 'profile', label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []
  const sentence = firstSentence(basics.summary)
  const outside = extras.outside || interests.map((x) => x.name).join(', ')
  const about = on('about')
    ? [
        { key: 'summary', text: paragraphs(basics.summary) },
        { key: 'why', title: 'Why', text: paragraphs(extras.why) },
        { key: 'how', title: 'How', text: paragraphs(extras.how) },
        { key: 'next', title: 'Next', text: paragraphs(extras.next) },
        { key: 'outside', title: 'Outside work', text: paragraphs(outside) },
        extras.sideProject.name && { key: 'side', title: 'On the side', lead: extras.sideProject.name, url: extras.sideProject.url, text: paragraphs(extras.sideProject.description) },
      ].filter((x) => x && (x.text.length || x.lead))
    : []

  return {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    sentence: sentence.length <= 120 ? sentence : '',
    about,
    contact,
    marks,
    byId: Object.fromEntries(marks.map((x) => [x.id, x])),
    inner,
    dots: things,
    lanes: lanesOut,
    hasJobs: jobs.length > 0,
    dated: dated.length > 0,
    t0,
    t1,
    u0,
    loose: Math.max(looseInner.length, looseDots.length),
    looseInner: looseInner.length,
    startYear: dated.length ? Math.floor(t0) : 0,
    endLabel: dated.length ? (dated.some((x) => x.running) ? 'now' : String(Math.ceil(t1) - 1)) : '',
    rtl: RTL.test(basics.name + basics.label + basics.summary.slice(0, 80)),
  }
}
