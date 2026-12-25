import { host, paragraphs, place, plainUrl } from '../../lib/format'
import { wave } from './shapes'

// Turns a résumé into clips on a strip. Time is counted in whole months (year * 12 + month) and then
// mapped to pixels piece by piece, because empty stretches close up and short clips are widened.

const MIN = 96 // no clip is narrower than this
const BEAT = 44 // and each further beat needs at least this much room to be dragged through
const LANES = 3
const WORDS = 90
export const PARTS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

/* ---- dates ---- */
const read = (d) => {
  if (!d) return null
  const [y, m] = d.split('-').map(Number)
  return { y, m: m ? clamp(m, 1, 12) : 0 }
}
const first = (d) => d.y * 12 + (d.m || 1) - 1
const past = (d) => d.y * 12 + (d.m || 12) // the month after the last one
const write = (d) => (d.m ? `${MONTHS[d.m - 1]} ${d.y}` : String(d.y))
export const monthName = (t) => `${MONTHS[((Math.floor(t) % 12) + 12) % 12]} ${Math.floor(Math.floor(t) / 12)}`

function when(e) {
  const a = read(e.startDate)
  const b = read(e.endDate)
  if (!a) return b ? write(b) : ''
  const end = b ? write(b) : 'now'
  return write(a) === end ? end : `${write(a)} – ${end}`
}

// The months an entry covers, or null when it has no dates.
function span(e, now) {
  const a = read(e.startDate)
  const b = read(e.endDate)
  if (!a && !b) return null
  if (!a) return { start: first(b), end: past(b), soft: false }
  const start = first(a)
  if (!b) return { start, end: Math.max(now, start + 1), soft: false }
  return { start, end: Math.max(past(b), start + 1), soft: !b.m }
}

/* ---- words ---- */
const count = (t) => t.split(/\s+/).filter(Boolean).length
// scripts without spaces are counted by the letter instead
const weigh = (t) => Math.max(count(t), Math.ceil([...t].length / 7))

// A paragraph of more than 90 words is cut at the end of a sentence (on a phone, where a job shares
// the frame with its insets, of more than fifty).
function split(text, limit) {
  if (weigh(text) <= limit) return [text]
  const out = []
  let line = ''
  const units = text.match(/[^.!?。！？]+[.!?。！？]*\s*/gu) || [text]
  for (const unit of units) {
    const bits = weigh(unit) <= limit ? [unit] : unit.match(/(?:\S+\s*){1,45}/gu).flatMap((b) => b.match(/[\s\S]{1,600}/gu))
    for (const bit of bits) {
      if (line && weigh(line + bit) > limit) {
        out.push(line.trim())
        line = ''
      }
      line += bit
    }
  }
  if (line.trim()) out.push(line.trim())
  return out
}

// One beat for each paragraph. Short points are kept together, up to about fifty words, or forty on a phone.
function beatsOf(text, points = [], room = 50) {
  const cut = (t) => split(t, room < 50 ? 50 : WORDS)
  const beats = paragraphs(text).flatMap(cut).map((p) => ({ text: p, points: [] }))
  for (const point of points.flatMap(cut)) {
    const last = beats[beats.length - 1]
    const held = last ? weigh(last.text) + last.points.reduce((n, p) => n + weigh(p), 0) : 999
    if (last && held + weigh(point) <= room) last.points.push(point)
    else beats.push({ text: '', points: [point] })
  }
  return beats.length ? beats : [{ text: '', points: [] }]
}
export const firstSentence = (text) => {
  const p = paragraphs(text)[0] || ''
  const m = p.match(/^[\s\S]{12,}?(?:[.!?؟](?=\s|$)|[。！？])/u)
  const line = m ? m[0] : p
  return line.length > 150 ? `${line.slice(0, 150).replace(/\s+\S*$/, '')}…` : line
}

/* ---- skills: where the résumé first mentions one ---- */
const ENDINGS = new Set(['', 's', 'es', 'er', 'ers', 'ed', 'ing', 'ings'])
const SMALL = new Set(['and', 'or', 'of', 'the', 'with', 'for', 'in', 'on', 'to', 'a'])
const tokens = (t) => t.split(/[^\p{L}\p{N}+#.]+/u).map((w) => w.replace(/^\.+|\.+$/g, '')).filter(Boolean)
function mentions(skill, text, words) {
  if (/[\u3040-\u9fff\uac00-\ud7af]/.test(skill)) return text.includes(skill)
  return skill.split(/\s+(?:and|or)\s+|\s*[&/,]\s*/i).some((part) => {
    const need = tokens(part).filter((w) => !SMALL.has(w.toLowerCase()))
    return need.length > 0 && need.every((w) => {
      if (w.length <= 3) return words.includes(w)
      const root = w.toLowerCase().replace(/s$/, '')
      return words.some((x) => x.toLowerCase().startsWith(root) && ENDINGS.has(x.toLowerCase().slice(root.length)))
    })
  })
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/gu
const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')

/* ---- lanes: clips of one track that overlap are split into at most three; the rest are stacked ---- */
function lay(clips) {
  const sorted = [...clips].sort((a, b) => a.start - b.start || b.end - a.end)
  const lanes = []
  const out = []
  for (const c of sorted) {
    let lane = lanes.findIndex((l) => l[l.length - 1].end <= c.start)
    if (lane < 0 && lanes.length < LANES) lane = lanes.push([]) - 1
    if (lane >= 0) {
      const own = { ...c, lane }
      lanes[lane].push(own)
      out.push(own)
      continue
    }
    // no lane free: join the clip that lies last in the bottom lane
    const under = lanes[LANES - 1][lanes[LANES - 1].length - 1]
    if (!under.items) {
      under.items = [{ ...under }]
      under.id = `${under.id}+`
      under.kind = 'stack'
      under.org = ''
      under.when = ''
      under.url = ''
      under.keywords = []
      under.beats = [{ text: '', points: [] }]
    }
    under.items.push({ ...c })
    under.end = Math.max(under.end, c.end)
    under.title = `${under.items.length} ${['jobs', 'projects', 'courses'][under.track]} at once`
    under.words = under.items.map((x) => x.title).join(' ')
  }
  // clips that never touch the others keep the whole height of the track
  const groups = []
  for (const c of out) {
    const g = groups[groups.length - 1]
    if (g && c.start < g.end) {
      g.clips.push(c)
      g.end = Math.max(g.end, c.end)
    } else groups.push({ clips: [c], end: c.end })
  }
  for (const g of groups) {
    const n = Math.max(...g.clips.map((c) => c.lane)) + 1
    for (const c of g.clips) c.lanes = n
  }
  return out
}

// `room` is the width there is to fill: a strip that would be shorter is stretched to it.
export function build(resume, settings, now, room, phone = false) {
  const most = phone ? 40 : 50
  const { basics, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => PARTS.includes(k)) : PARTS
  const on = (k) => wanted.includes(k)
  const perYear = clamp(Number(settings?.pixelsPerYear) || 80, 40, 240)
  const side = extras.sideProject

  /* the entries of each track */
  const jobs = on('experience')
    ? resume.work.map((w, i) => ({
        id: `j${i}`, kind: 'job', track: 0, title: w.position || w.name, org: w.position ? w.name : '', url: w.url, when: when(w), keywords: [],
        beats: beatsOf(w.summary, w.highlights, most), words: [w.summary, ...w.highlights].join(' ').trim(), about: [w.position, w.summary, ...w.highlights].join(' '), e: w,
      }))
    : []
  const projects = on('projects')
    ? [
        ...resume.projects.map((p, i) => ({
          id: `p${i}`, kind: 'project', track: 1, title: p.name, org: '', url: p.url, when: when(p), keywords: p.keywords,
          beats: beatsOf(p.description, p.highlights, most), words: [p.description, ...p.highlights].join(' ').trim(), about: [p.name, p.description, ...p.highlights, ...p.keywords].join(' '), e: p,
        })),
        ...(side.name
          ? [{ id: 'side', kind: 'project', track: 1, title: side.name, org: 'Side project', url: side.url, when: '', keywords: [], beats: beatsOf(side.description), words: side.description, about: `${side.name} ${side.description}`, e: {} }]
          : []),
      ]
    : []
  const learning = on('education')
    ? resume.education.map((e, i) => ({
        id: `l${i}`, kind: 'learn', track: 2, title: degree(e) || e.institution, org: degree(e) ? e.institution : '', url: e.url, when: when(e), keywords: [],
        beats: beatsOf(''), words: '', about: degree(e), e,
      }))
    : []
  const entries = [...jobs, ...projects, ...learning]
  for (const c of entries) Object.assign(c, span(c.e, now) || { start: null })

  // "2016" as an end means some time in 2016: when the next thing begins that year, it ended there
  for (const c of entries) {
    if (c.start === null || !c.soft) continue
    const next = entries
      .filter((o) => o !== c && o.start !== null && (o.track === c.track || (c.track === 2 && o.track === 0)) && o.start > c.start && o.start >= c.end - 12 && o.start < c.end)
      .map((o) => o.start)
    if (next.length) c.end = Math.min(...next)
  }

  const dated = entries.filter((c) => c.start !== null)
  const undated = entries.filter((c) => c.start === null)

  /* gaps the person has put words to */
  const gaps = []
  const worked = jobs.filter((c) => c.start !== null).sort((a, b) => a.start - b.start)
  for (const [i, g] of (Array.isArray(settings?.gaps) ? settings.gaps : []).entries()) {
    if (!g || typeof g.caption !== 'string' || !g.caption.trim() || !/^\d{4}(-\d{2})?/.test(String(g.date || ''))) continue
    const d = read(String(g.date))
    const t = d.m ? first(d) : d.y * 12 + 6
    // a bare year may name any month of it, so take the gap that touches the year
    const fits = (a, b) => (d.m ? t >= a && t < b : a < d.y * 12 + 12 && b > d.y * 12)
    let end = -Infinity
    for (const w of worked) {
      if (end > -Infinity && w.start > end && fits(end, w.start) && !gaps.some((x) => x.start === end)) {
        gaps.push({ id: `g${i}`, kind: 'gap', track: 0, title: g.caption.trim(), org: '', url: '', when: '', keywords: [], beats: beatsOf(g.caption), words: g.caption, about: '', start: end, end: w.start })
        break
      }
      end = Math.max(end, w.end)
    }
  }

  const tracks = [
    { n: 2, name: 'Learning', clips: lay(dated.filter((c) => c.track === 2)) },
    { n: 1, name: 'Projects', clips: lay(dated.filter((c) => c.track === 1)) },
    { n: 0, name: 'Jobs', clips: lay([...dated.filter((c) => c.track === 0), ...gaps]) },
  ]
  const placed = tracks.flatMap((t) => t.clips)
  const least = (c) => MIN + (Math.max(c.beats.length, c.items ? c.items.length : 0) - 1) * BEAT

  /* the axis: one stretch between each two moments when something begins or ends */
  const marks = [...new Set(placed.flatMap((c) => [c.start, c.end]))].sort((a, b) => a - b)
  const stretch = marks.slice(1).map((b, i) => {
    const a = marks[i]
    const over = placed.filter((c) => c.start <= a && c.end >= b)
    // nothing at all: closed up. Only a captioned gap: a short black frame, whatever its length
    return { a, b, w: !over.length ? 0 : over.every((c) => c.kind === 'gap') ? (b - a) / 100 : ((b - a) * perYear) / 12 }
  })
  const width = (c) => stretch.reduce((n, s) => (s.a >= c.start && s.b <= c.end ? n + s.w : n), 0)
  for (const c of [...placed].sort((a, b) => width(a) - width(b))) {
    const w = width(c)
    if (w < least(c)) for (const s of stretch) if (s.a >= c.start && s.b <= c.end) s.w *= least(c) / w
  }

  /* frames before and after the dated part */
  const frame = (id, title, text, extra) => ({ id, kind: 'words', track: -1, title, org: '', url: '', when: '', keywords: [], beats: beatsOf(text), words: text, about: '', ...extra })
  const opening = firstSentence(basics.summary)
  const longer = basics.summary && basics.summary.trim() !== opening
  const head = [
    { ...frame('title', 'Title', ''), kind: 'title', words: `${basics.name} ${opening || basics.label}`, w: 126 },
    on('about') && longer && frame('about', 'About', basics.summary),
    on('about') && extras.why && frame('why', 'Why', extras.why),
    on('about') && extras.how && frame('how', 'How I work', extras.how),
  ].filter(Boolean)
  const links = on('contact')
    ? [
        basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []
  const away = extras.outside || resume.interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': ')).join('. ')
  const tail = [
    on('about') && away && frame('outside', 'Outside work', away),
    on('about') && extras.next && frame('next', 'Next', extras.next),
    links.length > 0 && { ...frame('end', 'Contact', ''), kind: 'end', links, words: links.map((l) => l.text).join(' '), w: 190 },
  ].filter(Boolean)
  for (const c of [...head, ...tail]) c.w = c.w || least(c) - 10

  // entries without dates lie one after another, all the same length, never pretending to overlap
  const same = undated.length ? Math.max(132, ...undated.map(least)) : 0
  const middle = stretch.reduce((n, s) => n + s.w, 0) + same * undated.length
  const ends = [...head, ...tail].reduce((n, c) => n + c.w, 0)
  const k = middle > 0 ? Math.max(1, (room - ends - 8) / middle) : 1

  let x = 0
  for (const c of head) {
    c.x = x
    x += c.w
  }
  const x0 = x
  for (const s of stretch) {
    s.x = x
    s.w *= k
    x += s.w
  }
  const x1 = x
  const xOf = (t) => {
    if (!stretch.length) return x0
    if (t <= marks[0]) return x0
    for (const s of stretch) if (t < s.b) return s.x + (s.w * (t - s.a)) / (s.b - s.a)
    return x1
  }
  const dateAt = (px) => {
    for (const s of stretch) if (s.w && px < s.x + s.w) return Math.min(s.b - 0.001, s.a + ((px - s.x) / s.w) * (s.b - s.a))
    return marks[marks.length - 1] - 0.001
  }
  for (const c of placed) {
    c.x = xOf(c.start)
    c.w = xOf(c.end) - c.x
    for (const it of c.items || []) it.x = xOf(it.start)
  }
  // the undated ones follow in the order the résumé lists them
  for (const c of undated) {
    const own = { ...c, lane: 0, lanes: 1, x, w: same * k }
    tracks.find((t) => t.n === c.track).clips.push(own)
    x += own.w
  }
  const x2 = x
  for (const c of tail) {
    c.x = x
    x += c.w
  }
  const total = x

  const shown = tracks.filter((t) => t.clips.length)
  for (const t of shown) t.lanes = Math.max(...t.clips.map((c) => c.lanes))
  const clips = [...head, ...shown.flatMap((t) => t.clips), ...tail]
  for (const c of clips) c.wave = wave(c.words || `${c.title} ${c.org}`, c.w - 16)

  /* every place where the monitor shows something new, in order */
  const stops = clips
    .flatMap((c) => [
      ...(c.id === 'title' ? [{ x: 76, id: c.id }] : c.beats.map((_, b) => ({ x: c.x + (c.w * b) / c.beats.length + 0.5, id: c.id }))),
      ...(c.items || []).map((it, i) => ({ x: Math.min(c.x + c.w - 1, Math.max(it.x, c.x) + 0.5 + i * 0.01), id: it.id })),
    ])
    .map((s) => ({ ...s, track: s.id[0] === 'j' || s.id[0] === 'g' ? 0 : s.id[0] === 'p' ? 1 : 2 }))
    .sort((a, b) => a.x - b.x || a.track - b.track)

  /* the ruler */
  const years = []
  const ticks = []
  if (stretch.length) {
    const inside = (t) => stretch.some((s) => s.w > 0 && t >= s.a && t < s.b)
    for (let y = Math.floor(marks[0] / 12); y * 12 < marks[marks.length - 1]; y++) {
      // a year whose start was closed up is marked where it first shows
      const t = [...Array(12).keys()].map((m) => y * 12 + m).find((u) => u >= marks[0] && inside(u))
      if (t) {
        const px = xOf(t)
        const last = years[years.length - 1]
        if (!last || px - last.x >= 46) years.push({ y, x: px })
        else if (px - last.x > 3) ticks.push({ x: px, tall: true })
      }
      for (let m = 1; m < 12; m++) {
        const u = y * 12 + m
        if (u > marks[0] && inside(u)) ticks.push({ x: xOf(u), tall: m % 6 === 0 })
      }
    }
  }

  /* the bin, and flags where a skill is first mentioned */
  const pool = clips.flatMap((c) => (c.items ? c.items.map((it) => ({ ...it, x: Math.max(it.x, c.x) })) : [c])).filter((c) => c.about)
  for (const c of pool) c.tokens = tokens(c.about)
  const find = (name) => {
    const hits = pool.filter((c) => mentions(name, c.about, c.tokens)).sort((a, b) => a.x - b.x)
    const old = hits.filter((c) => c.start !== null)[0]
    const go = old || hits[0]
    return { name, ids: hits.map((c) => c.id), go: go ? go.id : '', x: go ? go.x : 0, year: old ? Math.floor(old.start / 12) : 0 }
  }
  const bin = on('skills') ? resume.skills.map((g) => ({ ...find(g.name), items: g.keywords.map(find) })) : []
  const flags = []
  for (const f of bin.flatMap((g) => [g, ...g.items]).filter((f) => f.year).sort((a, b) => a.x - b.x)) {
    const last = flags[flags.length - 1]
    if (last && last.names.includes(f.name)) continue
    if (last && f.x - last.x < 84) last.names.push(f.name)
    else flags.push({ x: f.x, id: f.go, names: [f.name], year: f.year })
  }
  flags.forEach((f, i) => (f.room = (flags[i + 1]?.x ?? total) - f.x - 6))

  const said = `${basics.name}${basics.label}${basics.summary}`
  const rtl = (said.match(RTL) || []).length > (said.match(/\p{L}/gu) || []).length / 2

  return {
    basics, opening: opening || basics.label, line: [opening ? basics.label : '', place(basics.location)].filter(Boolean).join(', '),
    tracks: shown, head, tail, clips, stops, total, x0, x1, x2, years, ticks, flags, bin, links, xOf, dateAt, rtl,
    origin: marks[0] ?? null, last: marks[marks.length - 1] ?? null, rows: shown.reduce((n, t) => n + t.lanes, 0),
  }
}

// What lies under a point of the strip: the clip that fills the frame, and the others beside it.
export function under(m, x, front) {
  const here = m.clips.filter((c) => x >= c.x && x < c.x + c.w)
  const rank = { title: 0, words: 0, end: 0, gap: 1, job: 1, project: 2, stack: 2, learn: 3 }
  const list = here.sort((a, b) => rank[a.kind] - rank[b.kind] || (b.start ?? 0) - (a.start ?? 0))
  let main = list[0]
  let whole = main
  if (front) {
    for (const c of list) {
      const it = c.items?.find((i) => i.id === front)
      if (c.id === front || it) {
        main = it || c
        whole = c
      }
    }
  }
  if (!main) return { main: m.clips[m.clips.length - 1], rest: [], beat: 0 }
  const beat = main === whole ? Math.min(main.beats.length - 1, Math.floor(((x - main.x) / main.w) * main.beats.length)) : 0
  return { main, beat: Math.max(0, beat), rest: list.filter((c) => c !== whole || main !== whole) }
}
