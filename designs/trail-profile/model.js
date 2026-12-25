// Turns a résumé into a route: which stages it has, how long each is, and where along the line every waypoint stands.
//
// Distance along the line is time. One unit of `u` is one year. Three things are not to scale, and each is drawn so
// that it shows: an entry without dates (dashed line, no year columns), a stretch of more than GAP years in which
// nothing is dated (cut, with a break mark), and the short ground before the first date and after the last.
// The height of a stage is its own length and nothing else. Every stage starts from the same level.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const PARTS = ['about', 'experience', 'projects', 'skills', 'education', 'extras', 'contact']
const GAP = 3
const CAIRNS = 3 // shown on one stage before a "more" marker takes the rest
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const isRtl = (text) => /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.test(text)

// ---- dates ----

const split = (date) => (date ? date.split('-').map(Number) : [])
// 2016-09 is 2016.67 as a start; as an end it means the end of that month. A year alone is taken as its middle.
function time(date, atEnd) {
  if (!date) return null
  const [y, m] = split(date)
  return m ? y + (clamp(m, 1, 12) - (atEnd ? 0 : 1)) / 12 : y + 0.5
}

// "4 yr 6 mo" when both ends name a month, "about 4 yr" when they are years. Empty when the résumé cannot say.
function length(start, end, clock) {
  const [y1, m1] = split(start)
  if (!y1 || (!end && !clock)) return ''
  let [y2, m2] = split(end)
  if (!end) {
    y2 = Math.floor(clock)
    m2 = Math.floor((clock - y2) * 12) + 1
  }
  const tail = end ? '' : ' so far'
  if (!m1 || !m2) return y2 > y1 ? `about ${y2 - y1} yr${tail}` : ''
  const n = (y2 - y1) * 12 + m2 - m1 + 1
  if (n < 1) return ''
  return [Math.floor(n / 12) && `${Math.floor(n / 12)} yr`, n % 12 && `${n % 12} mo`].filter(Boolean).join(' ') + tail
}

// ---- words ----

const fold = (t) => t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// does the text name this thing? Whole words, but "waterfronts" finds "waterfront" and the other way round
function names(text, thing) {
  const t = fold(thing).trim()
  if (t.length < 2) return false
  const stem = /^[a-z ]{5,}s$/.test(t) && !t.endsWith('ss') ? t.slice(0, -1) : t
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escape(stem)}(s?)(?=$|[^\\p{L}\\p{N}])`, 'u').test(fold(text))
}

// The sentence on the signpost: the first one of the summary when it fits on a board, or else the label.
function onTheSign({ summary, label }) {
  const first = summary.split(/\n/)[0]
  const line = first.match(/^.*?[.!?。！？۔؟](?=\s|$|[^\x00-\x7f])/)?.[0] || first
  if (line && line.length <= 125 && line.split(/\s+/).every((w) => w.length < 28)) return { sentence: line, rest: summary.slice(line.length).trim(), fromLabel: false }
  return { sentence: label, rest: summary, fromLabel: Boolean(label) }
}

// ---- which of two jobs at once is the route ----

// Jobs that overlap cannot share one line. The set that covers most is the route (weighted by the square root of
// length, so four jobs beat the one that ran beside them all, and a main job beats a small one beside it).
// The others stand as a paler ridge behind, on their own true dates.
function chooseRoute(jobs) {
  const list = jobs.filter((j) => j.t0 !== null).sort((a, b) => a.t1 - b.t1 || a.t0 - b.t0)
  const best = [{ w: 0, set: [] }]
  list.forEach((j, i) => {
    let k = i
    while (k > 0 && list[k - 1].t1 > j.t0 + 0.26) k--
    const w = best[k].w + Math.sqrt(Math.max(0.05, j.t1 - j.t0))
    best.push(w > best[i].w ? { w, set: [...best[k].set, j] } : best[i])
  })
  const front = new Set(best[list.length].set)
  for (const j of jobs) j.behind = j.t0 !== null && !front.has(j)
}

export function buildModel(resume, settings, clock) {
  const list = Array.isArray(settings?.sections) ? settings.sections : PARTS
  const on = (p) => list.includes(p)
  const { basics, extras } = resume
  const belongs = settings?.belongs && typeof settings.belongs === 'object' ? settings.belongs : {}
  const packed = settings?.packed && typeof settings.packed === 'object' ? settings.packed : {}

  // oldest first from here on
  const jobs = on('experience')
    ? [...resume.work].reverse().map((w) => ({ kind: 'stage', title: w.position || w.name, sub: w.position ? w.name : '', url: w.url, text: paragraphs(w.summary), points: w.highlights, raw: w }))
    : []
  const huts = on('education')
    ? [...resume.education].reverse().map((e) => {
        const what = [e.studyType, e.area].filter(Boolean).join(', ')
        return { kind: 'hut', title: what || e.institution, sub: what ? e.institution : '', school: e.institution, url: e.url, text: [], points: [], raw: e }
      })
    : []
  const projects = on('projects')
    ? resume.projects.map((p, order) => ({ kind: 'cairn', order, title: p.name, sub: '', url: p.url, text: paragraphs(p.description), points: p.highlights, tags: p.keywords, raw: p }))
    : []

  const everything = [...jobs, ...huts, ...projects]
  const known = everything.flatMap((e) => [time(e.raw.startDate), time(e.raw.endDate, true)]).filter((v) => v !== null)
  // the visitor's own date is known only in the browser; the page as built stops at the end of the last year it names
  const now = Math.max(clock || Math.floor(Math.max(0, ...known)) + 0.98, ...known)

  for (const e of everything) {
    const { startDate, endDate } = e.raw
    e.t0 = time(startDate)
    e.t1 = time(endDate, true)
    e.known = e.t0 !== null && (e.t1 !== null || e.kind === 'stage')
    e.open = e.kind === 'stage' && Boolean(startDate) && !endDate
    if (e.t0 === null && e.t1 !== null) e.t0 = e.kind === 'stage' ? e.t1 - 1 : e.t1
    if (e.t0 !== null && e.t1 === null) e.t1 = e.open ? now : e.t0
    if (startDate && startDate === endDate) {
      e.t0 -= startDate.length === 4 ? 0.35 : 0
      e.t1 += startDate.length === 4 ? 0.35 : 0
    }
    if (e.t0 !== null && e.t1 < e.t0 + 0.04) e.t1 = e.t0 + 0.04
    e.when = e.kind === 'stage' || (startDate && endDate) ? period(startDate, endDate) : startDate ? `from ${startDate.slice(0, 4)}` : period('', endDate)
    if (!startDate && !endDate) e.when = ''
    e.length = e.kind === 'cairn' ? '' : length(startDate, endDate || (e.kind === 'stage' ? '' : startDate), clock)
  }

  // ---- the ruler: time to distance ----
  const dated = everything.filter((e) => e.t0 !== null)
  const tMin = dated.length ? Math.min(...dated.map((e) => e.t0)) : 0
  const tMax = dated.length ? Math.max(...dated.map((e) => e.t1)) : 0
  const cuts = []
  let reach = tMin
  for (const e of [...dated].sort((a, b) => a.t0 - b.t0)) {
    if (e.t0 - reach > GAP) cuts.push([reach, e.t0])
    reach = Math.max(reach, e.t1)
  }

  // an entry without dates gets a stretch of its own between its neighbours, all of them the same length
  const lengths = jobs.filter((j) => j.known && j.t0 !== null).map((j) => j.t1 - j.t0).sort((a, b) => a - b)
  const nominal = lengths.length ? clamp(lengths[lengths.length >> 1], 1, 4) : 2
  const inserts = []
  const slot = (row, i, size) => {
    const e = row[i]
    const older = row.slice(0, i).filter((x) => x.t0 !== null).pop()
    const newer = row.slice(i + 1).find((x) => x.t0 !== null)
    const at = older ? older.t1 : newer ? newer.t0 : e.kind === 'hut' ? tMin - 1 : tMax
    inserts.push({ at, size, e, rank: e.kind === 'hut' ? 0 : 1, n: i })
  }
  huts.forEach((h, i) => h.t0 === null && slot(huts, i, nominal * 0.6))
  jobs.forEach((j, i) => j.t0 === null && slot(jobs, i, nominal))
  inserts.sort((a, b) => a.at - b.at || a.rank - b.rank || a.n - b.n)

  chooseRoute(jobs)
  const flat = (t) => {
    let u = Math.max(0, t - tMin)
    for (const [a, b] of cuts) {
      if (t >= b) u -= b - a - 1
      else if (t > a) u -= (t - a) * (1 - 1 / (b - a))
    }
    return u
  }
  const toU = (t, isEnd) => flat(t) + inserts.reduce((n, x) => n + (isEnd ? x.at < t - 1e-6 : x.at <= t + 1e-6) * x.size, 0)
  let run = 0
  for (const x of inserts) {
    x.e.a = flat(x.at) + run
    x.e.b = x.e.a + x.size
    run += x.size
  }
  for (const e of dated) {
    e.a = toU(e.t0, false)
    e.b = Math.max(e.a + 0.04, toU(e.t1, true))
  }
  const span = Math.max(flat(tMax) + run, projects.length || huts.length || jobs.length ? 1 : 0)

  // ---- stages ----
  const stages = [...jobs].sort((a, b) => a.a - b.a || a.b - b.b)
  const total = stages.length
  stages.forEach((s, i) => (s.n = i + 1))
  const route = stages.filter((s) => !s.behind)
  route.forEach((s, i) => {
    if (i) s.a = Math.max(s.a, Math.min(route[i - 1].b, s.b - 0.04))
    s.size = s.known ? Math.max(0.04, s.t1 - s.t0) : nominal
    s.open = s.open && i === route.length - 1
  })
  for (const s of stages) if (s.behind) s.size = Math.max(0.04, s.t1 - s.t0)

  // ---- waypoints ----
  const ways = [{ id: 'trailhead', kind: 'trailhead', u: 0, rank: 0 }]
  const add = (w) => ways.push(w)
  stages.forEach((s) => add(Object.assign(s, { id: `stage-${s.n}`, u: s.a + (s.b - s.a) * 0.3, rank: 2, of: total, cairns: [] })))
  huts.forEach((h, i) => add(Object.assign(h, { id: `hut-${i + 1}`, u: (h.a + h.b) / 2, rank: 1 })))

  // Which stage a project branches from: the owner's word, then a name in the text, then the years they share.
  const homeOf = (p) => {
    const said = belongs[p.title]
    if (typeof said === 'string') {
      const s = stages.find((x) => fold(x.raw.name) === fold(said))
      if (s) return [s, 'named']
    }
    const text = [...p.text, ...p.points].join(' ')
    const byName = stages.filter((s) => names([...s.text, ...s.points].join(' '), p.title) || names(text, s.raw.name))
    if (byName.length === 1) return [byName[0], 'named']
    if (p.t0 === null) return [null, '']
    const shared = (s) => (s.t0 === null ? 0 : Math.min(s.t1, p.t1) - Math.max(s.t0, p.t0))
    const best = [...stages].sort((a, b) => shared(b) - shared(a) || a.behind - b.behind)[0]
    return best && shared(best) > 0 ? [best, 'years'] : [null, '']
  }
  const loose = []
  const groups = new Map()
  for (const p of projects) {
    const [home, why] = homeOf(p)
    p.home = home
    p.why = why
    if (!home && p.t0 === null) loose.push(p)
    else {
      // dated, but in nobody's years: it stands alone on the level ground at its own date
      const key = home || `ground ${Math.floor((p.a + p.b) / 4)}`
      groups.set(key, [...(groups.get(key) || []), p])
    }
  }
  const more = (items, u, home) => ({ id: `more-${home ? home.n : Math.round(u * 100)}`, kind: 'more', title: home ? 'More on this stage' : 'More projects', u, rank: 4, home, items, text: [], points: [] })
  for (const [key, items] of groups) {
    const home = typeof key === 'string' ? null : key
    const shown = items.slice(0, CAIRNS)
    shown.forEach((p, i) => {
      if (home) {
        const lo = home.a + (home.b - home.a) * 0.42
        const hi = home.a + (home.b - home.a) * (items.length > CAIRNS ? 0.86 : 0.94)
        const mid = p.t0 === null || home.t0 === null ? lo + ((hi - lo) * (i + 0.5)) / shown.length : (Math.max(p.a, home.a) + Math.min(p.b, home.b)) / 2
        p.u = clamp(mid, lo, hi)
      } else p.u = (p.a + p.b) / 2
      add(Object.assign(p, { id: `project-${p.order + 1}`, rank: 3 }))
    })
    const rest = items.slice(CAIRNS)
    if (rest.length) add(more(rest, home ? home.a + (home.b - home.a) * 0.93 : Math.max(...shown.map((p) => p.u)) + 0.1, home))
    if (home) home.cairns = [...shown].sort((a, b) => a.u - b.u).concat(rest.length ? ways[ways.length - 1] : [])
  }

  // springs: the person's own words, at the low ground between stages. A résumé does not date them, so where they
  // stand says nothing.
  const own = on('extras')
    ? [
        extras.why && { id: 'why', title: 'Why I do this work', text: paragraphs(extras.why) },
        extras.how && { id: 'how', title: 'How I work', text: paragraphs(extras.how) },
        (extras.outside || resume.interests.length > 0) && {
          id: 'outside',
          title: 'Outside work',
          text: paragraphs(extras.outside),
          interests: resume.interests.map((x) => [x.name, x.keywords.join(', ')].filter(Boolean).join(': ')),
        },
      ].filter(Boolean)
    : []
  const lows = route.map((s) => s.a).filter((a) => a > span * 0.03)
  const early = Math.max(0, own.length - lows.length)
  const lead = Math.max(span, 1) * (0.03 + 0.05 * early)
  own.forEach((w, j) => {
    const k = j - early
    const n = own.length - early
    const u = k < 0 ? -lead + (lead * (j + 1)) / (early + 1) : lows[Math.floor(((k + 0.5) * lows.length) / n)]
    add({ ...w, kind: 'spring', points: [], u, rank: 1.5 })
  })

  // beyond the last date
  const step = Math.max(span, 1) * 0.05
  let u = span
  const shownLoose = loose.slice(0, CAIRNS)
  shownLoose.forEach((p) => add(Object.assign(p, { id: `project-${p.order + 1}`, u: (u += step), rank: 3 })))
  if (loose.length > CAIRNS) add(more(loose.slice(CAIRNS), (u += step), null))
  const side = extras.sideProject
  if (on('extras') && side.name) add({ id: 'side-project', kind: 'cairn', side: true, title: side.name, url: side.url, text: paragraphs(side.description), points: [], tags: [], u: (u += step), rank: 3 })
  const solidTo = u
  if (on('extras') && extras.next) add({ id: 'ahead', kind: 'ahead', title: 'What I want next', text: paragraphs(extras.next), points: [], u: (u += step), rank: 5 })
  const links = on('contact')
    ? [
        basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []
  if (links.length) add({ id: 'register', kind: 'register', title: 'Where to find me', links, text: [], points: [], u: (u += step), rank: 6 })

  // in walking order, and never so close together that the marker cannot stop at each
  ways.forEach((w) => (w.u += lead))
  for (const s of stages) {
    s.a += lead
    s.b += lead
  }
  for (const h of huts) {
    h.a += lead
    h.b += lead
  }
  ways[0].u = 0
  ways.sort((a, b) => a.u - b.u || a.rank - b.rank)
  const end = u + lead + step * 0.5
  const gap = Math.min(0.34, end / (ways.length * 2.2))
  for (let i = 1; i < ways.length; i++) ways[i].u = Math.max(ways[i].u, ways[i - 1].u + gap)
  for (let i = ways.length - 1, top = end; i > 0 && ways[i].u > top; i--, top -= gap) ways[i].u = top
  ways.forEach((w, i) => (w.i = i))

  // ---- years ----
  const years = []
  if (dated.length) {
    const skip = (t) => cuts.some(([a, b]) => t > a + 0.2 && t < b - 0.2)
    for (let y = Math.ceil(tMin); y <= Math.floor(tMax + 0.02); y++) if (!skip(y)) years.push({ y, u: toU(y, false) + lead })
  }
  const breaks = cuts.map(([a, b]) => ({ u: (toU(a, true) + toU(b, false)) / 2 + lead, text: `${Math.floor(a)} to ${Math.floor(b)}, nothing dated` }))
  const last = route[route.length - 1]

  // ---- the pack ----
  // A skill goes in at the first stage, hut or project whose own words name it. The rest are carried from the start:
  // a résumé does not say where they were picked up, and this does not pretend to know.
  const readable = ways.filter((w) => ['stage', 'hut', 'cairn', 'more'].includes(w.kind))
  const wordsOf = (w) => (w.kind === 'more' ? w.items : [w]).flatMap((x) => [x.title, ...x.text, ...x.points, ...(x.tags || [])]).join(' · ')
  const packAt = (item) => {
    const said = packed[item]
    if (typeof said === 'string') {
      const w = readable.find((x) => [x.title, x.raw?.name, x.school].some((n) => n && fold(n) === fold(said)))
      if (w) return w.i
    }
    return readable.find((w) => names(wordsOf(w), item))?.i ?? 0
  }
  const pack = on('skills')
    ? resume.skills.map((k) => ({ name: k.keywords.length ? k.name : '', items: (k.keywords.length ? k.keywords : [k.name]).map((name) => ({ name, at: packAt(name) })) }))
    : []

  const sign = onTheSign(basics)
  if (!on('about')) Object.assign(sign, { sentence: basics.label, rest: '', fromLabel: true })
  const dir = settings?.direction
  return {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    ...sign,
    rtl: dir === 'rtl' || (dir !== 'ltr' && isRtl(basics.name)),
    end,
    solidTo: solidTo + lead,
    lead,
    ways,
    stages,
    route,
    huts,
    years,
    breaks,
    nowU: last?.open ? last.b : null,
    anyDated: dated.length > 0,
    undated: everything.some((e) => e.kind !== 'cairn' && e.t0 === null),
    pack,
    kinds: [...new Set(ways.map((w) => w.kind))],
  }
}

// What a waypoint is called in one line, for the slider, the list and the buttons.
export function say(m, w) {
  if (w.kind === 'trailhead') return `Trailhead: ${m.name}`
  if (w.kind === 'stage') return [`Stage ${w.n} of ${w.of}: ${w.title}`, w.sub, w.when || 'no dates given'].filter(Boolean).join(', ')
  if (w.kind === 'hut') return [`Hut: ${w.title}`, w.sub, w.when || 'no dates given'].filter(Boolean).join(', ')
  if (w.kind === 'cairn') return [`Cairn: ${w.title}`, w.when].filter(Boolean).join(', ')
  if (w.kind === 'more') return `Cairn: ${w.title}, ${w.items.length} projects`
  if (w.kind === 'spring') return `Spring: ${w.title}`
  if (w.kind === 'ahead') return `The path ahead: ${w.title}`
  return `End-of-trail register: ${w.title}`
}
