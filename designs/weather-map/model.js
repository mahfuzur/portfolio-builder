// Turns a résumé into weather: when each system holds, when each front leaves, and where the slider stops.
// Time is a number: 2016.67 is September 2016. With no dates anywhere it counts steps instead of years.
import { host } from '../../lib/format'

export const PARTS = ['education', 'work', 'projects', 'skills', 'outside', 'contact']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

// A year on its own means some time in that year. It is taken as spring, so that at the
// middle of the year, where the slider stops, the newer of two systems already prevails.
const SPRING = 0.3
function when(date, atEnd) {
  if (!date) return null
  const [y, m] = date.split('-').map(Number)
  if (!m) return y + SPRING
  return y + (clamp(m, 1, 12) - (atEnd ? 0.02 : 1)) / 12
}
const words = (date) => {
  const [y, m] = date.split('-').map(Number)
  return m ? `${MONTHS[clamp(m, 1, 12) - 1]} ${y}` : String(y)
}
function spell(start, end, open) {
  if (start && end) return words(start) === words(end) ? words(start) : `${words(start)} to ${words(end)}`
  if (start) return open === 'job' ? `${words(start)} to now` : `since ${words(start)}`
  return end ? `until ${words(end)}` : ''
}

// The first sentence of the summary when it is short enough for the title box, or else the label.
function sentence({ summary, label }) {
  const line = summary.split(/\n/)[0].match(/^.*?[.!?。！？۔؟](?=\s|$|[^\x00-\x7f])/)?.[0] || summary.split(/\n/)[0]
  return line && line.length <= 110 && line.split(/\s+/).every((w) => w.length < 32) ? line : label
}

export const isRtl = (text) => /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.test(text)

export function buildModel(resume, settings, clock) {
  const wanted = Array.isArray(settings?.sections) ? PARTS.filter((p) => settings.sections.includes(p)) : PARTS
  const on = (part) => wanted.includes(part)
  const { basics, extras } = resume

  // oldest first from here on
  const schools = on('education')
    ? [...resume.education].reverse().map((e) => ({
        kind: 'school',
        name: e.institution,
        role: [e.studyType, e.area].filter(Boolean).join(', '),
        url: e.url,
        points: [],
        text: '',
        raw: e,
      }))
    : []
  const jobs = on('work')
    ? [...resume.work].reverse().map((w) => ({ kind: 'job', name: w.name, role: w.position, url: w.url, text: w.summary, points: w.highlights, raw: w }))
    : []
  const works = on('projects')
    ? [...resume.projects].reverse().map((p) => ({ kind: 'front', name: p.name, role: '', url: p.url, text: p.description, points: p.highlights, tags: p.keywords, raw: p }))
    : []
  for (const e of [...schools, ...jobs, ...works]) {
    const { startDate, endDate } = e.raw
    e.start = when(startDate, false)
    e.end = when(endDate, true)
    e.dates = spell(startDate, endDate, e.kind === 'front' ? 'front' : 'job')
    e.dated = Boolean(startDate || endDate)
    e.open = Boolean(startDate && !endDate)
    if (e.start !== null && e.end !== null && e.end < e.start) e.end = e.start + 0.1
  }

  const all = [...schools, ...jobs, ...works]
  const known = all.flatMap((e) => [e.start, e.end]).filter((v) => v !== null)
  const years = known.length > 0
  let t0, tMax
  let firstKnown = -Infinity

  if (years) {
    tMax = clock || Math.floor(Math.max(...known)) + 0.98
    // a date still to come counts as now
    for (const e of all) {
      if (e.start !== null) e.start = Math.min(e.start, tMax - 0.05)
      if (e.end !== null && e.end >= tMax) {
        e.end = tMax
        e.open = true
      }
    }
    firstKnown = Math.floor(Math.min(...known, tMax))
    place(jobs, firstKnown, tMax, null)
    const firstJob = jobs.length ? Math.min(...jobs.map((j) => j.start)) : null
    place(schools, firstKnown, tMax, firstJob)
    t0 = Math.min(firstKnown, ...[...schools, ...jobs].map((s) => Math.floor(s.start)))
  } else {
    // nothing has a date: every entry gets one step, all the same length
    const line = schools.length + jobs.length ? [...schools, ...jobs] : works
    line.forEach((e, i) => Object.assign(e, { start: i + SPRING, end: i + 1 + SPRING, from: i, to: i }))
    t0 = 0
    tMax = line.length ? line.length + SPRING : 0.98
    const last = line[line.length - 1]
    if (last && last.kind !== 'front') Object.assign(last, { open: true, end: tMax, to: line.length })
  }

  // the order in which systems reach the map
  const systems = [...schools, ...jobs].map((s, n) => ({ ...s, n })).sort((a, b) => a.start - b.start || a.n - b.n)
  systems.forEach((s, i) => {
    s.i = i
    s.id = `system-${i}`
    s.sign = s.kind === 'job' ? -1 : 1
    s.born = Math.floor(s.start)
    if (years) {
      s.from = Math.floor(s.start)
      s.to = Math.floor(s.end)
    }
    s.ramp = Math.max(0.05, Math.min(0.5, (s.end - s.start) / 2 + 0.1, s.open ? tMax - s.start : 1))
  })

  const fronts = frontsOf(works, systems, years, t0, tMax)

  // stops: the middle of every year (or step), and now
  const last = Math.floor(tMax)
  const stops = []
  for (let y = t0; y < last; y++) {
    const early = years && y < firstKnown
    stops.push({ y, t: y + 0.5, label: early ? '–' : years ? String(y) : String(y + 1), say: early ? `Before ${firstKnown}` : years ? String(y) : `Step ${y + 1}` })
  }
  stops.push({ y: last, t: tMax, label: 'Now', say: 'Now', now: true })

  // one pressure line is one year, or two, or five, so that no system has more than ten
  const longest = Math.max(1, ...systems.map((s) => s.end - s.start))
  const unit = longest <= 10 ? 1 : longest <= 20 ? 2 : longest <= 50 ? 5 : 10

  for (const f of fronts) f.mark = stops[clamp(f.at - t0, 0, stops.length - 1)].t

  const side = extras.sideProject.name && on('projects') ? { ...extras.sideProject, text: extras.sideProject.description } : null
  const outside = on('outside') ? extras.outside || resume.interests.map((i) => i.name).join(', ') : ''
  const links = on('contact')
    ? [
        basics.email && ['Email', basics.email, `mailto:${basics.email}`],
        basics.url && ['Website', host(basics.url), basics.url],
        ...basics.profiles.map((p) => [p.network || host(p.url), p.username || host(p.url), p.url]),
      ].filter(Boolean)
    : []

  const says = basics.summary || basics.label || extras.why || extras.how || extras.next || outside || side || resume.skills.length || systems.length || fronts.length

  return {
    name: basics.name,
    bare: !says && !links.length, // nothing but a name: the chart then has the page to itself
    label: basics.label,
    sentence: sentence(basics),
    summary: basics.summary,
    city: [basics.location.city, basics.location.region || basics.location.countryCode].filter(Boolean).join(', '),
    extras,
    outside,
    side,
    links,
    systems,
    fronts,
    years,
    unit,
    t0,
    tMax,
    stops,
    rose: on('skills') ? roseOf(resume.skills, [...systems, ...fronts], t0, tMax) : [],
    rtl: isRtl(basics.name),
  }
}

// Entries without dates are spaced evenly between the dated entries on either side of them.
function place(list, lo, now, ceiling) {
  // half a date is enough to stand on: a school or a job is then drawn a year long
  for (const e of list) {
    if (e.start === null && e.end !== null) e.start = e.end - 1
    if (e.start !== null && e.end === null) e.end = now
  }
  for (let a = 0; a < list.length; a++) {
    if (list[a].start !== null) continue
    let b = a
    while (b + 1 < list.length && list[b + 1].start === null) b++
    const n = b - a + 1
    const prev = a > 0 ? list[a - 1].end : null
    const next = b + 1 < list.length ? list[b + 1].start : ceiling
    let from, to
    if (prev !== null && next !== null) {
      const mid = (prev + next) / 2
      const span = Math.max(next - prev, 0.6 * n)
      from = mid - span / 2
      to = mid + span / 2
    } else if (next !== null) {
      from = next - n
      to = next
    } else if (prev !== null) {
      from = Math.min(prev, now - 0.5 * n)
      to = now
    } else {
      from = lo
      to = now
    }
    for (let k = a; k <= b; k++) {
      list[k].start = from + ((to - from) * (k - a)) / n
      list[k].end = from + ((to - from) * (k - a + 1)) / n
    }
    if (to >= now) list[b].open = true
    a = b
  }
}

function frontsOf(works, systems, years, t0, tMax) {
  const list = works.map((p, n) => {
    let end = p.end
    let start = p.start
    if (!p.dated && years) end = t0 + ((n + 0.6) / works.length) * (tMax - t0)
    else if (!p.dated && systems.length) end = ((n + 0.6) / works.length) * tMax
    else if (end === null) end = tMax // begun and not finished: still growing now
    if (start === null || !p.dated) start = Math.max(t0, end - 0.8)
    return { ...p, n, start, end }
  })
  // several finished in one year with no month given: let them leave one after another
  const same = new Map()
  for (const f of list) if (f.dated && /^\d{4}$/.test(f.raw.endDate)) same.set(f.raw.endDate, [...(same.get(f.raw.endDate) || []), f])
  for (const g of same.values()) if (g.length > 1) g.forEach((f, k) => (f.end = Math.floor(f.end) + 0.12 + (0.32 * k) / (g.length - 1)))
  list.sort((a, b) => a.end - b.end || a.n - b.n)

  list.forEach((f, i) => {
    f.i = i
    f.id = `front-${i}`
    f.warm = i % 2 === 1
    f.at = Math.min(Math.floor(f.end), Math.floor(tMax))
    f.from = f.dated && f.raw.startDate ? Math.floor(f.start) : f.at
    // it leaves the job that was going on when it finished: the latest begun, or else the nearest in time
    let best = null
    for (const s of systems) {
      const inside = f.end >= s.start - 0.05 && f.end <= s.end + 0.3
      const off = inside ? 0 : Math.min(Math.abs(f.end - s.start), Math.abs(f.end - s.end))
      const cost = off * 10 + (s.kind === 'school' ? 4 : 0) + (tMax - s.start) * 0.001
      if (!best || cost < best.cost) best = { s, cost }
    }
    f.parent = best ? best.s.i : -1
  })
  // marks of one year stand side by side on the slider
  for (const f of list) {
    const row = list.filter((o) => o.at === f.at)
    f.beside = row.indexOf(f) - (row.length - 1) / 2
  }
  // a front clears the map about two years on, or sooner when newer ones need the room;
  // the last two of a job that is still going on stay on the chart
  for (const f of list) {
    const later = list.filter((o) => o.parent === f.parent && o.i > f.i)
    const parent = systems[f.parent]
    f.gone = f.end + 1.7
    if (later.length < 2 && (!parent || parent.open)) f.gone = Infinity
    // when its job is over it follows, and leaves the chart to the next system
    if (parent && !parent.open) f.gone = Math.min(f.gone, Math.max(f.end + 0.5, parent.end + 0.2))
    if (later.length >= 3) f.gone = Math.min(f.gone, Math.max(f.end + 0.25, later[2].end - 0.2))
  }
  return list
}

/* The wind rose: which entries name a skill group, or any skill in it. */

const stem = (w) => (w.length > 4 ? w.replace(/(ings?|ers?|ed|es|s)$/, '') : w)
const tokens = (text) => (text.toLowerCase().match(/[\p{L}\p{N}+#]+/gu) || []).map(stem)
const BIG = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/

function names(phrase, text, hay) {
  if (BIG.test(phrase)) return text.includes(phrase)
  if (phrase.length <= 3) return new RegExp(`(^|[^\\p{L}\\p{N}])${phrase.replace(/[^\p{L}\p{N}]/gu, '\\$&')}($|[^\\p{L}\\p{N}])`, 'u').test(text)
  const want = tokens(phrase)
  if (!want.length) return false
  return hay.some((_, i) => want.every((w, k) => hay[i + k] === w))
}

function roseOf(skills, entries, t0, tMax) {
  const read = entries.map((e) => {
    const text = [e.role, e.text, ...e.points, ...(e.tags || []), e.kind === 'front' ? e.name : ''].join(' · ')
    return { e, text, hay: tokens(text) }
  })
  const groups = skills.map((g) => {
    const phrases = [g.name, ...g.keywords].flatMap((k) => k.split(/\s+(?:and|&)\s+|[,/]/)).map((k) => k.trim()).filter(Boolean)
    const by = read.filter((r) => phrases.some((p) => names(p, r.text, r.hay))).map((r) => r.e)
    return { name: g.name, keywords: g.keywords, by }
  })
  const most = Math.max(1, ...groups.map((g) => g.by.length))
  // A quarter of a spoke grows with the years alone. The rest grows while an entry that names the group is
  // under way. A group nothing names grows with the years to half length, because its absence proves nothing.
  return groups.map((g) => ({
    ...g,
    length: (t) => {
      const age = clamp((t - t0) / (tMax - t0 || 1), 0, 1)
      if (!g.by.length) return 0.5 * age
      return 0.25 * age + (0.75 / most) * g.by.reduce((sum, e) => sum + clamp((t - e.start) / Math.max(0.1, e.end - e.start), 0, 1), 0)
    },
  }))
}

export const stopAt = (m, t) => clamp(Math.floor(t) - m.t0, 0, m.stops.length - 1)

// what is on the chart at one stop
export function entriesAt(m, stop) {
  const { y } = stop
  return {
    systems: m.systems.filter((s) => s.from <= y && s.to >= y).reverse(),
    fronts: m.fronts.filter((f) => f.at === y),
    underway: m.fronts.filter((f) => f.from <= y && f.at > y),
  }
}
