// Turns a résumé into the contents of one drawing sheet. Nothing here knows about sizes or positions.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const PARTS = ['notes', 'plan', 'details', 'section', 'schedule', 'queries']
export const MOST_ROOMS = 20
const NOTE_WORDS = 80
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/g

// months since year 0. A date with only a year starts in January and ends in December.
const start = (d) => (d ? +d.slice(0, 4) * 12 + (d.length > 4 ? +d.slice(5, 7) - 1 : 0) : null)
const end = (d) => (d ? +d.slice(0, 4) * 12 + (d.length > 4 ? +d.slice(5, 7) : 12) : null)

// How long a job lasted, in months; null when that is not known. `now` is null while the page is built.
function lasted(w, now) {
  const a = start(w.startDate)
  if (a === null) return null
  if (!w.endDate) return now === null ? null : Math.max(1, now - a)
  // two bare years: the difference is all that is known
  if (w.startDate.length === 4 && w.endDate.length === 4) return Math.max(6, (+w.endDate - +w.startDate) * 12)
  return Math.max(1, end(w.endDate) - a)
}

function span(w, months) {
  if (months === null) return ''
  const bare = w.startDate.length === 4 || (w.endDate && w.endDate.length === 4)
  if (bare) {
    const y = Math.round(months / 12)
    return y ? `${y} yr` : ''
  }
  const y = Math.floor(months / 12)
  const mo = months % 12
  return [y && `${y} yr`, mo && `${mo} mo`].filter(Boolean).join(' ')
}

// A note holds 80 words. A longer text carries on in the next note, broken between sentences where it can be.
export function notesOf(text) {
  const out = []
  for (const para of paragraphs(text)) {
    let held = []
    const flush = () => {
      if (held.length) out.push(held.join(' '))
      held = []
    }
    for (const sentence of para.split(/(?<=[.!?。؟])\s+/)) {
      const words = sentence.split(/\s+/)
      if (held.length + words.length > NOTE_WORDS) flush()
      while (words.length > NOTE_WORDS) out.push(words.splice(0, NOTE_WORDS).join(' '))
      held.push(...words)
    }
    flush()
  }
  return out
}

const plain = (t) => ` ${String(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `
const names = (text, name) => name.length > 3 && plain(text).includes(plain(name))
// a word or phrase, in the singular or the plural
const mentions = (text, phrase) => {
  const p = plain(phrase).trim()
  if (p.length < 3) return false
  const one = p.replace(/s$/, '')
  return [p, one, `${one}s`].some((v) => text.includes(` ${v} `))
}

// The room a project belongs to: the job that names it, or the one its dates overlap most. -1 when neither is known.
function roomOf(p, rooms) {
  const own = [p.name, p.description, ...p.highlights].join(' ')
  const named = rooms.findIndex((r) => names([r.summary, ...r.highlights].join(' '), p.name) || names(own, r.name))
  if (named >= 0) return named
  const a = start(p.startDate) ?? (p.endDate ? end(p.endDate) - 1 : null)
  if (a === null) return -1
  const b = p.endDate ? end(p.endDate) : a + 1
  let best = -1
  let most = 0
  rooms.forEach((r, i) => {
    const from = start(r.startDate)
    if (from === null) return
    const shared = Math.min(b, r.endDate ? end(r.endDate) : Infinity) - Math.max(a, from)
    if (shared > 0 && shared >= most) [best, most] = [i, shared]
  })
  return best
}

export function buildModel(resume, settings, now = null) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? PARTS.filter((k) => settings.sections.includes(k)) : PARTS
  const on = (k) => wanted.includes(k)

  // oldest first: the entrance is where the working life began
  let jobs = work.map((w) => ({ ...w }))
  jobs = jobs.every((w) => w.startDate) ? jobs.sort((a, b) => a.startDate.localeCompare(b.startDate)) : jobs.reverse()
  const older = jobs.slice(0, Math.max(0, jobs.length - MOST_ROOMS))
  const rooms = jobs.slice(older.length).map((w, i) => {
    const months = lasted(w, now)
    return { ...w, no: i + 1, months, span: span(w, months), when: w.startDate || w.endDate ? period(w.startDate, w.endDate) : '' }
  })
  const hasPlan = on('plan') && rooms.length > 0

  const details = on('details')
    ? projects.map((p, i) => ({
        no: i + 1,
        name: p.name,
        when: p.startDate ? period(p.startDate, p.endDate) : p.endDate ? period('', p.endDate) : '',
        notes: [p.description, ...p.highlights].filter(Boolean),
        keywords: p.keywords,
        url: p.url,
        room: hasPlan ? roomOf(p, rooms) : null,
      }))
    : []
  const side = extras.sideProject
  if (on('details') && side.name)
    details.push({ no: details.length + 1, name: side.name, when: '', notes: [side.description].filter(Boolean), keywords: [], url: side.url, room: hasPlan ? 'yard' : null, side: true })

  // the line under the name: the first sentence of the summary, or the job title when that sentence is too long to letter
  const summary = paragraphs(basics.summary)
  const first = (summary[0] || '').match(/^.+?[.!?。؟](?=\s|$)|^.+$/s)?.[0] || ''
  const sentence = first && first.length <= 170 ? first : basics.label
  const rest = sentence === first && first ? [summary[0].slice(first.length).trim(), ...summary.slice(1)] : summary

  const trees = hasPlan && interests.length <= 6 ? interests : []
  const notes = []
  const note = (lead, text) => notesOf(text).forEach((t, i) => notes.push({ lead: i ? '' : lead, text: t }))
  note('About', rest.filter(Boolean).join('\n\n'))
  note('Purpose', extras.why)
  note('Method', extras.how)
  note('Off site', extras.outside)
  if (!trees.length) note('Also', interests.map((i) => i.name).join(', '))
  if (!hasPlan) note('Next', extras.next)

  // skills against rooms: a room is ticked when its own words, or those of its projects, use the skill's words
  const words = rooms.map((r, i) =>
    plain(
      [r.position, r.summary, ...r.highlights, ...projects.filter((_, n) => details[n] && !details[n].side && details[n].room === i).flatMap((p) => [p.description, ...p.highlights, ...p.keywords])].join(' | ')
    )
  )
  const schedule = on('schedule')
    ? skills.map((k, i) => ({
        mark: `S${i + 1}`,
        name: k.name,
        keywords: k.keywords,
        rooms: hasPlan ? rooms.filter((r, n) => [k.name, ...k.keywords].some((w) => mentions(words[n], w))).map((r) => r.no) : [],
      }))
    : []

  const contact = on('queries')
    ? [
        basics.email && ['Email', basics.email, `mailto:${basics.email}`],
        basics.url && ['Website', plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
      ].filter(Boolean)
    : []

  const dated = jobs.filter((w) => w.startDate)
  const sample = `${basics.name} ${basics.summary} ${basics.label}`
  return {
    basics,
    rtl: (sample.match(RTL) || []).length > sample.replace(/[^\p{L}]/gu, '').length / 2,
    sentence,
    where: place(basics.location),
    career: dated.length ? period(dated[0].startDate, jobs.some((w) => !w.endDate) ? '' : jobs.map((w) => w.endDate).sort().at(-1)) : '',
    notes: on('notes') ? notes : [],
    rooms: hasPlan ? rooms : [],
    older: hasPlan ? older.map((w) => ({ ...w, when: w.startDate ? period(w.startDate, w.endDate) : '' })) : [],
    next: hasPlan ? extras.next : '',
    trees,
    details,
    schedule,
    footings: on('section')
      ? [...education].reverse().map((e) => ({
          title: [e.studyType, e.area].filter(Boolean).join(', ') || e.institution,
          school: e.studyType || e.area ? e.institution : '',
          when: e.startDate ? period(e.startDate, e.endDate) : e.endDate ? period('', e.endDate) : '',
          url: e.url,
        }))
      : [],
    contact,
    key: [details.length && ['mark', 'Detail number, over the zone of this sheet it is drawn in'], hasPlan && (details.length || extras.next) && ['room', 'Room number: one room to each job'], hasPlan && extras.next && ['dash', 'Planned, not built yet']].filter(Boolean),
  }
}
