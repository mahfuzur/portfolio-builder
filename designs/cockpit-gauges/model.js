// Turns a résumé into what the instruments show. Every reading is a count of entries or of years.
// Nothing here rates anybody: where the résumé gives no figure, a reading is null and a flag covers the dial.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { FULL, REST } from './needles'

export const SETS = ['log', 'routes', 'systems', 'training', 'radio']
export const TITLES = { log: 'Flight Log', routes: 'Routes', systems: 'Systems', training: 'Training', radio: 'Radio' }
export const PLAIN = { log: 'jobs', routes: 'projects', systems: 'skills', training: 'education', radio: 'contact' }
const SWEEP = FULL - REST
const RING = 20 // ticks a ring holds
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/

const round = (n) => Math.round(n * 100) / 100
export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const nice = (n) => [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80].find((x) => x >= n) || Math.ceil(n / 10) * 10
const stepFor = (n, most) => [1, 2, 5, 10, 20, 50].find((x) => n / x <= most) || 100

// ---- words: does a text name a skill?

const plain = (t) =>
  String(t || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
const wordsOf = (t) => String(t || '').match(/[\p{L}\p{N}\p{M}+#]+/gu) || []
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u

// "Drawings", "drawing" and "draws" are one word
function stem(word) {
  let w = plain(word)
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1)
  const cut = w.replace(/(ing|ed|er)$/, '')
  return cut.length >= 4 ? cut : w
}
function names(texts, term) {
  if (UNSPACED.test(term)) return texts.some((t) => t.includes(term))
  const own = wordsOf(term)
  if (!own.length) return false
  const exact = own.length === 1 && own[0].length <= 3 // "CAD" and "Go" have to match their capitals
  const want = exact ? own : own.map(stem)
  return texts.some((t) => {
    const line = exact ? wordsOf(t) : wordsOf(t).map(stem)
    return line.some((_, i) => want.every((w, j) => line[i + j] === w))
  })
}
// "Grading and drainage" is named by either half
const halves = (term) => {
  const bits = term.split(/\s+(?:and|&)\s+|\s*[,/]\s*/i).filter(Boolean)
  return bits.length > 1 ? [term, ...bits] : [term]
}

// ---- time, in years. A date given only as a year stands at the middle of that year.

function point(date, isEnd) {
  const y = Number(date.slice(0, 4))
  const m = date.length > 4 ? Number(date.slice(5, 7)) : 0
  return m ? y + (m - 1 + (isEnd ? 1 : 0)) / 12 : y + 0.5
}
function span(e, now) {
  if (!e.startDate && !e.endDate) return null
  const from = point(e.startDate || e.endDate, false)
  const to = e.endDate ? point(e.endDate, Boolean(e.startDate)) : now
  return { from, to: Math.max(from, to), months: e.startDate.length > 4 && (!e.endDate || e.endDate.length > 4), known: Boolean(e.startDate) }
}
function length(s) {
  if (!s || !s.known) return null
  const m = Math.round((s.to - s.from) * 12)
  return s.months ? { years: Math.floor(m / 12), months: m % 12, value: m / 12 } : { years: Math.floor(m / 12), months: null, value: Math.floor(m / 12) }
}
export function say(len) {
  if (!len) return ''
  const bits = [len.years ? count(len.years, 'year') : '', len.months ? count(len.months, 'month') : ''].filter(Boolean)
  return bits.join(' ') || (len.months === null ? 'less than a year' : 'less than a month')
}
export const short = (len) => (len.months === null ? `${len.years || '<1'}y` : `${len.years}y ${len.months}m`)
const union = (spans) => {
  let total = 0
  let end = -Infinity
  for (const s of [...spans].sort((a, b) => a.from - b.from)) {
    total += Math.max(0, s.to - Math.max(end, s.from))
    end = Math.max(end, s.to)
  }
  return total
}

// "now" while the page is being built: the latest date the résumé gives. The browser puts its own date in later.
export const lastDate = ({ work, projects, education }) =>
  Math.max(0, ...[...work, ...projects, ...education].flatMap((e) => [e.startDate, e.endDate]).filter(Boolean).map((d) => point(d, false)))

// The first sentence goes on the plate, the rest into the central window.
function opening(text) {
  const [first = '', ...rest] = paragraphs(text)
  const cut = first.match(/^[\s\S]{12,}?(?:[.!?…](?=\s+[^\p{Ll}\s])|[。！？])/u)
  const lead = cut ? cut[0] : first
  return [lead, [first.slice(lead.length).trim(), ...rest].filter(Boolean)]
}

export function build(resume, settings, now) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SETS
  const on = (k, list) => (wanted.includes(k) ? list : [])
  const table = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})

  // ---- jobs, clockwise: the oldest first
  const jobs = on('log', [...work].reverse()).map((e, i) => {
    const s = span(e, now)
    return { id: i, title: e.position || e.name, under: e.position ? e.name : '', name: e.name, years: period(e.startDate, e.endDate), start: e.startDate, span: s, length: length(s), text: e.summary, points: e.highlights, url: e.url, routes: [] }
  })
  const dated = jobs.filter((j) => j.span)
  const log = { items: jobs, first: jobs.length - 1, marks: [], arcs: [], undated: [], lanes: 1 }
  if (dated.length) {
    const a = Math.floor(Math.min(...dated.map((j) => j.span.from)))
    const b = Math.max(a + 1, Math.ceil(Math.max(...dated.map((j) => j.span.to))))
    const at = (v) => round(REST + (SWEEP * (v - a)) / (b - a))
    const step = stepFor(b - a, 8)
    for (let y = a; y <= b; y++) log.marks.push({ at: at(y), text: (y - a) % step === 0 ? String(y).slice(2) : '' })
    const ends = [] // where each lane is free again
    for (const j of [...dated].sort((x, y) => x.span.from - y.span.from)) {
      let lane = ends.findIndex((e) => e <= j.span.from + 0.01)
      if (lane < 0) lane = ends.length < 3 ? ends.length : ends.indexOf(Math.min(...ends))
      ends[lane] = Math.max(ends[lane] || 0, j.span.to)
      const from = at(j.span.from)
      log.arcs.push({ id: j.id, from, to: Math.min(FULL, Math.max(from + 5, at(j.span.to))), lane })
    }
    log.lanes = ends.length
    log.range = [a, b]
  } else {
    // no dates anywhere: the rim counts posts instead of years, an equal arc each
    jobs.forEach((j) => log.arcs.push({ id: j.id, from: round(REST + (SWEEP * j.id) / jobs.length), to: round(REST + (SWEEP * (j.id + 1)) / jobs.length), lane: 0 }))
    log.arcs.forEach((a, i) => log.marks.push({ at: round((a.from + a.to) / 2), text: jobs.length <= 12 || i % 5 === 0 ? String(i + 1) : '' }))
    log.counts = true
  }
  jobs.forEach((j) => {
    const arc = log.arcs.find((a) => a.id === j.id)
    j.arc = arc || null
    j.angle = !arc ? REST : log.counts ? round((arc.from + arc.to) / 2) : arc.from // the year it began, or the middle of its share
    if (!arc) log.undated.push(j.id)
  })

  // ---- how long: one scale for every job
  const longest = Math.max(0, ...jobs.map((j) => j.length?.value || 0))
  const time = { max: nice(Math.max(1, longest)), marks: [] }
  const tstep = stepFor(time.max, 6)
  const minor = time.max <= 12 ? 1 : tstep
  for (let y = 0; y <= time.max; y += minor) time.marks.push({ at: round(REST + (SWEEP * y) / time.max), text: y % tstep === 0 ? String(y) : '' })
  jobs.forEach((j) => {
    j.timeAngle = j.length ? round(REST + (SWEEP * j.length.value) / time.max) : REST
  })
  if (log.range) {
    const ends = work.map((w) => (w.startDate && !w.endDate ? 'now' : (w.endDate || w.startDate).slice(0, 4))).filter(Boolean)
    time.record = { from: String(log.range[0]), to: ends.includes('now') ? 'now' : ends.sort().pop() }
  }

  // ---- projects, clockwise as the résumé lists them: the newest first
  const posts = table(settings?.posts)
  const list = on('routes', projects).map((p) => {
    const s = span(p, now)
    const own = [p.name, p.description, ...p.highlights]
    let job = null
    let why = ''
    if (posts[p.name]) job = [...jobs].reverse().find((j) => j.name === posts[p.name]) || null
    if (!job) {
      const newest = [...jobs].reverse()
      job = newest.find((j) => names([j.text, ...j.points], p.name) || (wordsOf(j.name).length > 1 && names(own, j.name))) || null
      if (job) why = 'named'
    }
    if (!job && s) {
      // otherwise the post whose dates cover most of the project, and at least half of it
      const whole = Math.max(0.25, s.to - s.from)
      const cover = (j) => (j.span ? Math.min(j.span.to, Math.max(s.to, s.from + 0.25)) - Math.max(j.span.from, s.from) : 0)
      const best = [...jobs].reverse().sort((x, y) => cover(y) - cover(x))[0]
      if (best && cover(best) >= whole / 2) {
        job = best
        why = 'dates'
      }
    }
    return { title: p.name, years: period(p.startDate, p.endDate), text: p.description, points: p.highlights, tags: p.keywords, url: p.url, job: job ? job.id : null, why }
  })
  const most = RING * 2
  const routes = { items: list, first: 0, total: list.length }
  if (list.length > most) routes.items = [...list.slice(0, most - 1), { title: 'Earlier', group: list.slice(most - 1), job: null, points: [], tags: [] }]
  const spread = (n, i, a = REST, b = FULL) => (n < 2 ? 0 : round(a + ((b - a) * i) / (n - 1)))
  const outer = Math.min(RING, routes.items.length)
  routes.items.forEach((r, i) => {
    r.id = i
    r.inner = i >= RING
    r.angle = r.inner ? spread(routes.items.length - RING, i - RING) : spread(outer, i)
    if (r.job !== null && jobs[r.job]) jobs[r.job].routes.push(i)
  })

  // ---- skills: the years covered by dated jobs and projects whose own words name the group
  const uses = table(settings?.uses)
  const sources = [
    ...work.map((e) => ({ name: e.name, title: e.position || e.name, span: span(e, now), texts: [e.position, e.summary, ...e.highlights] })),
    ...projects.map((e) => ({ name: e.name, title: e.name, span: span(e, now), texts: [e.name, e.description, ...e.highlights, ...e.keywords] })),
  ]
  const groups = on('systems', skills).map((g) => {
    const terms = [g.name, ...g.keywords].flatMap(halves)
    const extra = Array.isArray(uses[g.name]) ? uses[g.name] : []
    const by = sources.filter((x) => extra.includes(x.name) || terms.some((t) => names(x.texts, t)))
    const spans = by.map((x) => x.span).filter(Boolean)
    return { title: g.name, tags: g.keywords, by: [...new Set(by.map((x) => x.name))], years: spans.length ? union(spans) : null }
  })
  const top = nice(Math.max(1, ...groups.map((g) => g.years || 0)))
  groups.forEach((g, i) => {
    g.id = i
    g.figure = g.years === null ? null : g.years < 1 ? '<1' : String(Math.floor(g.years + 0.02))
    g.angle = g.years === null ? REST : round(REST + (SWEEP * g.years) / top)
  })
  const systems = { items: groups, first: 0, max: top }

  // ---- courses
  const training = { items: [], first: 0 }
  training.items = on('training', education).map((e, i, all) => {
    const degree = [e.studyType, e.area].filter(Boolean).join(', ')
    return { id: i, title: degree || e.institution, under: degree ? e.institution : '', years: period(e.startDate, e.endDate), year: (e.endDate || e.startDate).slice(0, 4), url: e.url, angle: spread(all.length, i) }
  })

  // ---- links
  const links = []
  if (basics.email) links.push({ title: 'Email', text: basics.email, href: `mailto:${basics.email}` })
  if (basics.url) links.push({ title: 'Website', text: plainUrl(basics.url), href: basics.url })
  basics.profiles.forEach((p) => links.push({ title: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url }))
  const radio = { items: on('radio', links).map((l, i, all) => ({ ...l, id: i, angle: spread(all.length, i) })), first: 0 }

  // ---- the compass: the person's own words, then the sets that are fitted
  // The plate has room for about 110 letters. A longer first sentence stays with the rest, and the label is stamped.
  const [first, after] = opening(basics.summary)
  const fits = first && first.length <= 110
  const lead = fits ? first : ''
  const rest = fits ? after : paragraphs(basics.summary)
  const where = place(basics.location)
  const about = []
  const role = lead || basics.label.length > 110 ? basics.label : '' // otherwise it is on the plate already
  if (role || where || rest.length) about.push({ key: 'about', mark: 'About', title: role || 'About', under: where, body: rest })
  if (extras.why) about.push({ key: 'why', mark: 'Why', title: 'Why this work', body: paragraphs(extras.why) })
  if (extras.how) about.push({ key: 'how', mark: 'How', title: 'How I work', body: paragraphs(extras.how) })
  const likes = interests.map((x) => ({ name: x.name, more: x.keywords.join(', ') }))
  if (extras.outside || likes.length) about.push({ key: 'outside', mark: 'Outside', title: 'Outside work', body: paragraphs(extras.outside), list: likes })
  if (extras.next) about.push({ key: 'next', mark: 'Next', title: 'What next', body: paragraphs(extras.next) })
  const side = extras.sideProject
  if (side.name) about.push({ key: 'side', mark: 'Side', title: side.name, under: 'On the side', body: paragraphs(side.description), url: side.url })

  const sets = { log, routes, systems, training, radio }
  const keys = SETS.filter((k) => sets[k].items.length)
  const tally = {
    log: count(jobs.length, 'job'),
    routes: count(list.length, 'project'),
    systems: count(groups.length, 'group') + ' of skills',
    training: count(training.items.length, 'course'),
    radio: count(links.length, 'link'),
  }
  const range = time.record ? `${time.record.from} to ${time.record.to}` : ''
  const heads = [...about, ...keys.map((k) => ({ key: k, set: k, mark: k === 'log' ? 'Log' : TITLES[k], title: TITLES[k], under: [tally[k], k === 'log' && range].filter(Boolean).join(', ') }))]
  heads.forEach((h, i) => {
    h.id = i
    h.angle = round((360 * i) / heads.length)
  })

  return { name: basics.name, lead: lead || (basics.label.length <= 110 ? basics.label : ''), rtl: RTL.test(`${basics.name} ${basics.label} ${basics.summary}`), about, heads, sets, keys, time, tally }
}
