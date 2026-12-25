// Turns a résumé into sections round a collar, and each section into at most eight stops.
import { period, place, plainUrl } from '../../lib/format'
import { GLASS, LOOKS, callsOf, lettersOf, palettes, piecesOf } from './glass.js'

export const NAMES = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const STOPS = 8
const FULL = 360 // what the window takes, in letters: sixty words and a heading
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const RTL = /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/u
const WIDE = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/

// how much room a text takes, counted in ordinary letters
const room = (text) => {
  let n = 0
  for (const ch of text) n += WIDE.test(ch) ? 2.1 : 1
  return n
}

// Sentences: a stop or a question mark with a space and a capital after it, so "1.2 km" and "e.g. this" stay whole.
function sentences(text) {
  const words = text.replace(/\s+/g, ' ').trim().split(' ')
  const out = []
  let line = ''
  words.forEach((w, i) => {
    line = line ? `${line} ${w}` : w
    const next = words[i + 1]
    if (/[.!?…]["'”’)»]*$/.test(w) && next && /^["'“‘(«]*[^\p{Ll}]/u.test(next)) {
      out.push(line)
      line = ''
    }
  })
  if (line) out.push(line)
  // scripts that write no space after a full stop
  return out.flatMap((s) => (room(s) > 60 ? s.match(/[^。！？]+[。！？]*/g) || [s] : [s]))
}
// a text too long for one stop is broken between words, or anywhere when it has none
function pieces(text, max) {
  if (room(text) <= max) return [text]
  const out = []
  let line = ''
  const units = /\s/.test(text) ? text.match(/\s*\S+/g) : [...text]
  for (const u of units) {
    if (line && room(line + u) > max) {
      out.push(line.trim())
      line = ''
    }
    line += u
  }
  if (line.trim()) out.push(line.trim())
  return out
}
const paras = (text) => String(text || '').split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean)

// text and points as a run of small parts: { kind: 'p' | 'li', text, para }
const partsOf = (text, points = []) => [
  ...paras(text).flatMap((p, para) => sentences(p).map((t) => ({ kind: 'p', text: t, para }))),
  ...points.map((t) => ({ kind: 'li', text: t })),
]
// deals the parts out over pages. `first` is the room left beside the heading on the first one
function deal(parts, first, max) {
  const out = [[]]
  let left = Math.max(first, 80)
  for (const part of parts) {
    for (const text of pieces(part.text, max)) {
      const need = room(text) + (part.kind === 'li' ? 14 : 4)
      if (need > left && (out.at(-1).length || out.length === 1)) {
        out.push([])
        left = max
      }
      out.at(-1).push({ ...part, text })
      left -= need
    }
  }
  // a page is kept even when empty only if it is the first: it still has its heading
  return out.filter((p, i) => i === 0 || p.length)
}

const headRoom = (e) => room(e.title) * 1.45 + room([e.sub, e.meta].filter(Boolean).join(' ')) + (e.link ? 34 : 0) + 24

// entries -> stops. Every entry gets one or more; past eight the oldest share the last one, by title
function stopsOf(entries, more) {
  const many = entries.length > STOPS
  const own = many ? entries.slice(0, STOPS - 1) : entries
  const rest = many ? entries.slice(STOPS - 1) : []
  let max = FULL
  let pages
  do {
    pages = own.flatMap((e) =>
      deal(e.parts, max - headRoom(e), max).map((body, i, all) => ({ ...e, body, cont: i > 0, link: i === all.length - 1 ? e.link : null })),
    )
    max *= 1.18
  } while (pages.length + (many ? 1 : 0) > STOPS && max < 9000)
  if (many) pages.push({ title: more, titles: rest.map((e) => ({ text: e.title, sub: e.sub, meta: e.meta, link: e.link })), entry: rest[0].entry, body: [] })
  return pages
}

// About: short parts with a heading each. They stand alone while there is room and share a stop when there is not
function aboutStops(units) {
  let max = FULL
  let out
  for (;;) {
    const pages = units.flatMap((u) => deal(u.parts, max - 30, max).map((body, i) => ({ groups: [{ title: i ? '' : u.title, was: u.title, body }] })))
    if (pages.length < STOPS) return pages
    out = []
    for (const p of pages) {
      const last = out.at(-1)
      const weigh = (g) => g.reduce((n, x) => n + 30 + x.body.reduce((m, b) => m + room(b.text), 0), 0)
      if (last && weigh(last.groups) + weigh(p.groups) <= max) last.groups.push(...p.groups)
      else out.push({ groups: [...p.groups] })
    }
    if (out.length < STOPS) return out
    max *= 1.18
  }
}

// The name in at most three lines. `ems` is the width there is, in ems of the text; the answer is a size in the same ems
export function nameSize(name, ems, most = 2.75, least = 0.9) {
  const words = name.match(/[^\s-]+-?|-/g) || [name]
  const wide = (t) => [...t].reduce((n, ch) => n + (WIDE.test(ch) ? 1.02 : /\p{Lu}/u.test(ch) ? 0.68 : /[MWmw]/.test(ch) ? 0.82 : 0.54), 0)
  for (let size = most; size > least; size -= 0.05) {
    const line = ems / size
    let lines = 1
    let x = 0
    let ok = true
    for (const w of words) {
      const need = wide(w)
      if (need > line) {
        if (!WIDE.test(w)) ok = false
        lines += Math.floor(need / line)
      }
      if (x && x + 0.27 + need > line) {
        lines++
        x = need
      } else x += (x ? 0.27 : 0) + need
    }
    if (ok && lines <= 3) return Math.round(size * 100) / 100
  }
  return least
}

// letters again, but word by word, for the row under the view
const wordsOf = (letters) =>
  letters.reduce((out, l, i) => {
    if (!i || l.gap) out.push([])
    out.at(-1).push({ ...l, i })
    return out
  }, [])

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const where = place(basics.location)
  const say = sentences(paras(basics.summary)[0] || '')
  const newest = work[0]
  const opening = say[0] && room(say[0]) <= 190 ? say[0] : ''
  const line = opening || (basics.label || !newest ? '' : [newest.position, newest.name].filter(Boolean).join(', '))

  // ---- About
  const summary = partsOf(basics.summary).slice(opening ? 1 : 0)
  const liking = interests.map((x) => (x.keywords.length ? `${x.name}: ${x.keywords.join(', ')}` : x.name))
  const units = [
    { title: 'About', parts: summary },
    { title: 'Why', parts: partsOf(extras.why) },
    { title: 'How', parts: partsOf(extras.how) },
    { title: 'Outside work', parts: extras.outside ? partsOf(extras.outside) : partsOf('', liking) },
    { title: 'What next', parts: partsOf(extras.next) },
  ].filter((u) => u.parts.length)
  const about = [{ hello: true, name: basics.name, label: basics.label, place: where, line }, ...(units.length ? aboutStops(units) : [])]

  // ---- the others: one entry each, and every entry has its own letter while there are letters
  let entry = 0
  const next = (list) => list.map((e) => ({ ...e, entry: entry++ }))
  const jobs = next(work.map((j) => ({ title: j.position || j.name, sub: j.position ? j.name : '', meta: period(j.startDate, j.endDate), parts: partsOf(j.summary, j.highlights), link: j.url })))
  const side = extras.sideProject
  const made = next([
    ...projects.map((p) => ({ title: p.name, sub: p.keywords.join(', '), meta: period(p.startDate, p.endDate), parts: partsOf(p.description, p.highlights), link: p.url })),
    ...(side.name ? [{ title: side.name, sub: 'Side project', meta: '', parts: partsOf(side.description), link: side.url }] : []),
  ])
  // a group is one entry; past eight groups the last stop holds the remaining ones, one line each
  const kit = next(skills.map((g) => ({ title: g.name, sub: '', meta: '', parts: g.keywords.map((text) => ({ kind: 'word', text })) })))
  const learnt = next(
    education.map((e) => ({ title: e.area || e.studyType || e.institution, sub: [e.area ? e.studyType : '', e.area || e.studyType ? e.institution : ''].filter(Boolean).join(', '), meta: period(e.startDate, e.endDate), parts: [], link: e.url })),
  )
  const skillStops = stopsOf(kit, 'And also').map((st) =>
    st.titles ? { ...st, titles: kit.slice(STOPS - 1).map((g) => ({ text: g.title, meta: g.parts.map((p) => p.text).join(', ') })) } : st,
  )
  const links = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network, text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  const perStop = Math.max(4, Math.ceil(links.length / STOPS))
  const contact = []
  for (let i = 0; i < links.length; i += perStop) contact.push({ title: 'Contact', links: links.slice(i, i + perStop), place: i ? '' : where })

  const stopsBy = { about, experience: stopsOf(jobs, 'Earlier work'), projects: stopsOf(made, 'More projects'), skills: skillStops, education: stopsOf(learnt, 'Earlier courses'), contact }
  const wanted = Array.isArray(settings?.sections) ? settings.sections : Object.keys(NAMES)
  const ids = [...new Set(['about', ...wanted])].filter((id) => NAMES[id] && stopsBy[id].length)

  // ---- round the collar
  const pieces = piecesOf(basics.name)
  const arc = 1 / ids.length
  const sections = ids.map((id, i) => ({ id, name: NAMES[id], mirrors: LOOKS[id].mirrors, from: i * arc, to: (i + 1) * arc, first: 0, count: stopsBy[id].length }))
  const stops = []
  sections.forEach((sec) => {
    sec.first = stops.length
    // the ten degrees at either end of an arc are where the mirrors change, so no stop lies there
    const gap = sec.count > 1 ? Math.min((arc - 22 / 360) / (sec.count - 1), 13 / 360) : 0
    stopsBy[sec.id].forEach((st, i) => {
      const turn = sec.from + arc / 2 + (i - (sec.count - 1) / 2) * gap
      stops.push({ ...st, id: `${sec.id}${i ? `-${i + 1}` : ''}`, section: sec, no: i + 1, turn, piece: st.entry === undefined ? null : st.entry % pieces.length })
    })
  })
  for (const st of stops) {
    const what = st.hello ? st.name : st.groups ? st.groups.map((g) => g.was).filter((t, i, a) => a.indexOf(t) === i && t !== 'About').join(', ') : st.links ? '' : [st.title, st.section.id !== 'projects' && st.sub].filter(Boolean).join(', ')
    st.say = `${st.section.name}${st.section.count > 1 ? `, ${st.no} of ${st.section.count}` : ''}${what ? `: ${what}` : ''}`
  }

  const given = Array.isArray(settings?.glass) ? settings.glass : []
  const glass = GLASS.map((c, i) => (HEX.test(given[i]) ? given[i] : c))
  const dial = { sections, stops }
  return {
    name: basics.name,
    rtl: RTL.test(basics.name),
    where,
    links,
    sections,
    stops,
    letters: lettersOf(basics.name),
    words: wordsOf(lettersOf(basics.name)),
    // the same pieces the canvas and the still drawing are made of
    glass: { pieces, dial, calls: callsOf(pieces, dial), colours: palettes(glass) },
  }
}
