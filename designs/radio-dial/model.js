// Turns a résumé into stations, stations into wave bands, and a band into places on the glass.
import { host, paragraphs, period, place, plainUrl, slugify, year } from '../../lib/format'

export const SECTIONS = ['about', 'education', 'experience', 'projects', 'skills', 'more', 'contact']
export const WORDS = 60 // the cloth shows this many words at the ordinary text size

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const LETTER = /\p{L}/gu
const WIDE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/g

const count = (text, re) => (text.match(re) || []).length
const sentences = (text) => text.match(/[^.!?。！？]+[.!?。！？]*["'”’)]*\s*|[.!?。！？]+\s*/gu) || [text]

// How much room a text takes, counted in ordinary words. A long word or a line of Chinese counts for what it fills.
const size = (text) => {
  const words = text.split(/\s+/).filter(Boolean).length
  return Math.max(words, Math.ceil((text.length + count(text, WIDE)) / 6.5))
}

const p = (text) => paragraphs(text).map((t) => ({ kind: 'p', text: t }))
const points = (list) => list.filter(Boolean).map((text) => ({ kind: 'li', text }))
const link = (label, text, href) => ({ kind: 'link', label, text, href })

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)
  const where = place(basics.location)

  // the sentence along the top of the glass. When it opens the summary, the first station need not say it again.
  let intro = paragraphs(basics.summary)
  let line = ''
  if (on('about')) {
    const [first = '', ...others] = intro.length ? sentences(intro[0]) : []
    const short = first.trim()
    if (short && short.length <= 120 && short.split(/\s+/).every((w) => w.length < 26)) {
      line = short
      const rest = [others.join('').trim(), ...intro.slice(1)].filter(Boolean)
      if (rest.length || extras.why || extras.how) intro = rest
    }
  }
  const label = basics.label
  const newest = work[0]
  if (!line) line = label || (newest && on('experience') ? [newest.position, newest.name].filter(Boolean).join(', ') : '') || where

  const stations = []
  const add = (st) => stations.push({ sub: '', subUrl: '', years: '', blocks: [], words: [], reach: 7, ...st })

  // the low end of the band
  if (on('about')) {
    const blocks = [...intro.map((text) => ({ kind: 'p', text })), ...p(extras.why), ...p(extras.how)]
    if (blocks.length || label || where) add({ kind: 'about', label: 'About', kicker: 'About', title: label || 'About', sub: where, blocks })
  }
  if (on('education'))
    for (const e of oldestFirst(education)) {
      const degree = [e.studyType, e.area].filter(Boolean).join(' in ')
      add({
        kind: 'study',
        label: e.institution || degree || 'Education',
        kicker: 'Early broadcast',
        title: degree || e.institution || 'Education',
        sub: degree ? e.institution : '',
        subUrl: e.url,
        years: period(e.startDate, e.endDate),
        start: e.startDate || e.endDate,
      })
    }

  // the middle: jobs oldest first, with the projects at the point in time where they belong
  const jobs = on('experience')
    ? oldestFirst(work).map((w) => ({
        kind: 'job',
        label: w.name || w.position || 'Experience',
        kicker: 'Experience',
        title: w.position || w.name || 'Experience',
        sub: w.position ? w.name : '',
        subUrl: w.url,
        years: period(w.startDate, w.endDate),
        start: w.startDate,
        end: w.endDate,
        blocks: [...p(w.summary), ...points(w.highlights)],
      }))
    : []
  const shows = on('projects')
    ? oldestFirst(projects).map((x) => ({
        kind: 'project',
        label: x.name || 'Project',
        kicker: 'Project',
        title: x.name || 'Project',
        sub: x.keywords.join(', '),
        years: period(x.startDate, x.endDate),
        start: x.startDate || x.endDate,
        blocks: [...p(x.description), ...points(x.highlights), ...(x.url ? [link('', plainUrl(x.url), x.url)] : [])],
        words: x.keywords,
        reach: 4.5,
      }))
    : []
  const dated = jobs.every((j) => j.start)
  const slots = jobs.map(() => [])
  const before = []
  shows.forEach((x, i) => {
    let at = Math.floor(((i + 0.5) * jobs.length) / shows.length)
    if (dated && x.start) at = jobs.filter((j) => j.start.slice(0, x.start.length) <= x.start).length - 1
    ;(slots[at] || before).push(x)
  })
  before.forEach(add)
  jobs.forEach((j, i) => {
    add(j)
    slots[i].forEach(add)
  })

  // above the jobs
  const side = extras.sideProject
  if (on('projects') && (side.name || side.description))
    add({
      kind: 'project',
      label: side.name || 'Side project',
      kicker: 'Side project',
      title: side.name || 'Side project',
      blocks: [...p(side.description), ...(side.url ? [link('', plainUrl(side.url), side.url)] : [])],
      reach: 4.5,
    })
  if (on('more')) {
    const outside = p(extras.outside)
    const hobbies = points(interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': ')))
    if (outside.length || hobbies.length) add({ kind: 'note', label: 'After hours', kicker: 'More', title: 'After hours', blocks: outside.length ? outside : hobbies })
    if (extras.next) add({ kind: 'note', label: 'Up next', kicker: 'More', title: 'Up next', blocks: p(extras.next) })
  }

  // the top of the band, always strong
  if (on('contact')) {
    const blocks = [
      basics.email && link('Email', basics.email, `mailto:${basics.email}`),
      basics.url && link('Website', plainUrl(basics.url), basics.url),
      ...basics.profiles.filter((x) => x.url).map((x) => link(x.network || host(x.url), x.username || plainUrl(x.url), x.url)),
    ].filter(Boolean)
    if (blocks.length) add({ kind: 'contact', label: 'Contact', kicker: 'Contact', title: 'Contact', sub: where, blocks, reach: 11 })
  }
  // a résumé with only a name still has something on the air
  if (!stations.length) add({ kind: 'about', label: basics.name, kicker: 'On the air', title: basics.name })

  const seen = new Set(['skills'])
  for (const st of stations) {
    const base = slugify(st.label) || st.kind
    let id = base
    for (let n = 2; seen.has(id); n++) id = `${base}-${n}`
    seen.add(id)
    st.id = id
  }

  const text = [basics.name, basics.summary, ...stations.map((st) => st.title)].join(' ')
  return {
    name: basics.name,
    line,
    stations,
    skills: on('skills') ? card(skills, stations) : [],
    rtl: count(text, RTL) > count(text, LETTER) / 2,
  }
}

// Résumés list the newest first. Sort by date when every entry has one, otherwise turn the list round.
function oldestFirst(list) {
  const turned = [...list].reverse()
  const at = (x) => x.startDate || x.endDate
  return turned.every(at) ? turned.sort((a, b) => at(a).localeCompare(at(b))) : turned
}

// The printed card: each group of skills, and the stations that mention one of them.
const plain = (t) =>
  ` ${t
    .toLowerCase()
    .replace(/[^\p{L}\p{N}+#]+/gu, ' ')
    .trim()
    .split(' ')
    .map((w) => (w.length > 3 ? w.replace(/s$/, '') : w))
    .join(' ')} `
function card(skills, stations) {
  const places = stations
    .filter((st) => st.kind === 'job' || st.kind === 'project')
    .map((st) => ({ st, text: plain([st.title, ...st.blocks.filter((b) => b.kind !== 'link').map((b) => b.text)].join(' ')), words: st.words.map(plain).filter((w) => w.trim()) }))
  return skills
    .filter((g) => g.name || g.keywords.length)
    .map((g) => {
      const names = (g.keywords.length ? g.keywords : [g.name]).map(plain).filter((n) => n.trim())
      const heard = places.filter((x) => names.some((n) => x.text.includes(n) || x.words.some((w) => w.includes(n) || n.includes(w))))
      return { name: g.name, keywords: g.keywords, heard: heard.map((x) => x.st) }
    })
}

// Cuts a station's text into pages of about `limit` words, at the ends of sentences where it can.
export function pages(blocks, limit) {
  const pieces = blocks.flatMap((b, i) => {
    if (b.kind === 'link') return [{ ...b, i, n: Math.max(9, size(b.text)) }]
    return sentences(b.text).flatMap((t) => {
      if (size(t) <= limit) return [{ ...b, text: t, i, n: size(t) }]
      const out = []
      let run = ''
      for (const w of t.split(/(?<=\s)/)) {
        if (run && size(run + w) > limit) {
          out.push(run)
          run = ''
        }
        run += w
      }
      return [...out, run].map((x) => ({ ...b, text: x, i, n: size(x) }))
    })
  })
  const total = pieces.reduce((n, x) => n + x.n, 0)
  // a last page of three words is worse than a slightly fuller first one
  const room = total <= limit * 1.15 ? total : limit
  const out = [[]]
  let used = 0
  pieces.forEach((x, k) => {
    // a paragraph that fits on a page of its own is not cut in two, unless that would leave this page half empty
    const starts = k === 0 || pieces[k - 1].i !== x.i
    const whole = pieces.reduce((n, y) => (y.i === x.i ? n + y.n : n), 0)
    if (used && (used + x.n > room || (starts && used + whole > room && whole <= room && used >= room / 2))) {
      out.push([])
      used = 0
    }
    used += x.n
    const page = out[out.length - 1]
    const last = page[page.length - 1]
    if (last && last.i === x.i && x.kind !== 'link') last.text += x.text
    else page.push({ ...x, more: x.kind === 'li' && out.length > 1 && !page.length && out[out.length - 2].some((y) => y.i === x.i) })
  })
  return out
}

// Divides the stations into as many bands as the glass needs. The contact station is on every band.
export function bands(stations, room) {
  if (stations.length <= room) return [{ name: '', years: '', list: stations }]
  const always = stations.filter((st) => st.kind === 'contact')
  const rest = stations.filter((st) => st.kind !== 'contact')
  const n = Math.ceil(rest.length / (room - always.length))
  return Array.from({ length: n }, (_, i) => {
    const list = rest.slice(Math.round((i * rest.length) / n), Math.round(((i + 1) * rest.length) / n))
    const ys = list
      .map((st) => year(st.start))
      .filter(Boolean)
      .sort()
    return {
      name: n === 2 ? ['Early', 'Recent'][i] : `Band ${i + 1}`,
      years: ys.length ? (ys[0] === ys[ys.length - 1] ? ys[0] : `${ys[0]}–${ys[ys.length - 1]}`) : '',
      list: [...list, ...always],
    }
  })
}

const months = (d) => (d ? Number(d.slice(0, 4)) * 12 + (Number(d.slice(5, 7)) || 1) : 0)
const shares = (a, b) => {
  const words = plain(b)
    .split(' ')
    .filter((w) => w.length > 2)
  return plain(a)
    .split(' ')
    .some((w) => w.length > 2 && words.includes(w))
}

// Where each station sits, from 0 at the low end to 100 at the top. Jobs that followed one another are close
// together; time between two jobs, or a different kind of job, leaves empty air.
export function tune(list) {
  if (list.length === 1) return [{ ...list[0], x: 50, lock: 2 }]
  let job = null
  let sum = 0
  const at = list.map((st, i) => {
    const prev = list[i - 1]
    if (prev) {
      const run = (k) => k.kind === 'job' || k.kind === 'project'
      let w = run(prev) && run(st) ? 0.85 : 1.25
      if (st.kind === 'job' && job) {
        const idle = job.end && st.start ? months(st.start) - months(job.end) : 0
        if (idle > 9 || !shares(job.title, st.title)) w = 1.6
      }
      if (st.kind === 'contact') w = 1.5
      sum += w
    }
    if (st.kind === 'job') job = st
    return sum
  })
  const low = list.length < 4 ? 12 : 4
  const xs = at.map((v) => low + (v / sum) * (100 - low * 2))
  return list.map((st, i) => {
    const gap = Math.min(xs[i] - (xs[i - 1] ?? -99), (xs[i + 1] ?? 199) - xs[i])
    return { ...st, x: xs[i], lock: Math.min(2, gap * 0.3) }
  })
}

// Puts every name on one of the ruled lines of the glass so that no two print over each other.
// A name can stand after its mark or before it, in one line, folded in two, or in three where the lines are tall enough.
export function print(list, width, rows, em, lines) {
  const most = Math.max(84, Math.min(width * (list.length < 5 ? 0.42 : width < 480 ? 0.32 : 0.27), 230))
  const places = list.map((st, i) => {
    const long = Math.max(...st.label.split(/\s+/).map((w) => w.length)) * em * 0.76 + 16
    const natural = (st.label.length + count(st.label, WIDE) * 0.4) * em * 0.76 + 16
    const fold = (part) => Math.min(most, Math.max(natural * part, Math.min(long, most)))
    const widths = [natural > most ? fold(0.62) : natural, fold(0.62), ...(lines > 2 ? [fold(0.44)] : [])]
    const x = (st.x / 100) * width
    const ways = [false, true].flatMap((back) => widths.map((w) => ({ w, back, from: back ? x - w : x })))
    const fit = ways.filter(({ w, from }) => from > 0 && from + w < width - 4)
    return (fit.length ? fit : ways.slice(-1)).flatMap((way) => Array.from({ length: rows }, (_, k) => ({ ...way, row: (i + k) % rows })))
  })
  const touch = (a, b) => (a.row === b.row ? Math.max(0, Math.min(a.from + a.w, b.from + b.w) - Math.max(a.from, b.from) + 8) : 0)

  // take the first arrangement in which nothing touches; after a fair number of tries, the one that touches least
  let best = null
  let tries = 0
  const put = (done, sum) => {
    if (best && sum >= best.sum) return
    if (done.length === list.length) {
      best = { sum, done }
      return
    }
    const next = places[done.length].map((way) => ({ way, clash: done.reduce((n, d) => n + touch(d, way), 0) })).sort((a, b) => a.clash - b.clash)
    for (const { way, clash } of next) {
      if (best && (best.sum === 0 || tries++ > 3000)) return
      put([...done, way], sum + clash)
    }
  }
  put([], 0)
  return list.map((st, i) => ({ ...st, row: best.done[i].row, back: best.done[i].back, w: Math.ceil(best.done[i].w) }))
}
