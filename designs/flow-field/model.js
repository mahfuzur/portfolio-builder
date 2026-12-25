// Turns a résumé into sections, and each section into the streams its current is made of.
// A stream is only ever "one entry": nothing here weighs, ranks or measures an entry.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

export const LANES = 7
export const POOLS = 8
export const BRANCHES = 8
export const RISES = 6

const NAMES = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const PATTERN = { about: 'swirl', experience: 'lanes', projects: 'pools', skills: 'fan', education: 'column', contact: 'drain' }

const COLORS = { ground: '#0c0e12', text: '#e6e2d8', edge: '#8d93a1', unlit: '#3b4252', warm: '#f3d9a4', cool: '#8fc7d9' }
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

export function rgb(hex) {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
}
const luminance = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const number = (v, a, b, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d)

export function readSettings(settings) {
  const given = settings?.colors || {}
  const colors = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, typeof given[k] === 'string' && HEX.test(given[k]) ? given[k] : v]))
  // words have to stay readable: a pair of colours that is too close is put back
  if (contrast(colors.text, colors.ground) < 7 || contrast(colors.edge, colors.ground) < 4.5) Object.assign(colors, { ground: COLORS.ground, text: COLORS.text, edge: COLORS.edge })
  if (contrast(colors.warm, colors.ground) < 4.5) colors.warm = COLORS.warm
  return {
    colors,
    particles: Math.round(number(settings?.particles, 500, 9000, 6000)),
    dwell: Math.round(number(settings?.dwell, 200, 3000, 600)),
  }
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const LETTER = /\p{L}/u

// the first sentence of a text
const sentence = (text) => {
  const first = paragraphs(text)[0] || ''
  return (first.match(/^.*?(?:[.!?؟](?=\s|$)|[。！？])/su)?.[0] || first).trim()
}
const joined = (...parts) => parts.filter(Boolean).join(' · ')

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const rtl = RTL.test([...basics.name].find((c) => LETTER.test(c)) || '')
  const years = (a, b) => (rtl && period(a, b) ? `\u2066${period(a, b)}\u2069` : period(a, b))
  // a job with no end is a current one; for a project or a course nothing says so
  const begun = (a, b) => (a && !b ? `from ${year(a)}` : years(a, b))

  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
  const outside = extras.outside ? paragraphs(extras.outside) : interests.map((i) => i.name).join(', ') ? [interests.map((i) => i.name).join(', ')] : []
  const notes = [
    ['Why', paragraphs(extras.why)],
    ['How', paragraphs(extras.how)],
    ['Outside work', outside],
    ['Next', paragraphs(extras.next)],
  ].filter(([, text]) => text.length)

  // the last lane is shared by every job that has no lane of its own
  const shared = work.length > LANES ? LANES - 1 : Infinity
  const jobs = work.map((w, i) => ({
    title: w.position || w.name,
    sub: joined(w.position && w.name, years(w.startDate, w.endDate)),
    text: paragraphs(w.summary),
    points: w.highlights,
    url: w.url,
    stream: Math.min(i, shared),
    print: [w.position || w.name, w.position && w.name, years(w.startDate, w.endDate)],
  }))

  const side = extras.sideProject
  const made = [
    ...projects.map((p) => ({ title: p.name, sub: joined(begun(p.startDate, p.endDate), p.keywords.join(', ')), text: paragraphs(p.description), points: p.highlights, url: p.url })),
    ...(side.name ? [{ title: side.name, sub: 'Side project', text: paragraphs(side.description), points: [], url: side.url }] : []),
  ].map((p, i) => ({ ...p, stream: i < POOLS ? i : null, print: [p.title] }))

  const few = skills.length > BRANCHES ? BRANCHES - 1 : Infinity
  const groups = skills.map((g, i) => ({ title: g.name, sub: '', text: g.keywords.length ? [g.keywords.join(', ')] : [], points: [], stream: Math.min(i, few), print: [g.name, ...g.keywords] }))

  const schools = education.map((e, i) => ({
    title: degree(e) || e.institution,
    sub: joined(degree(e) && e.institution, begun(e.startDate, e.endDate)),
    text: [],
    points: [],
    url: e.url,
    stream: i < RISES ? i : null,
    print: [e.institution, begun(e.startDate, e.endDate)],
  }))

  const links = [
    basics.email && ['Email', basics.email, `mailto:${basics.email}`],
    basics.url && ['Website', plainUrl(basics.url), basics.url],
    ...basics.profiles.map((p) => [p.network || host(p.url), p.username || plainUrl(p.url), p.url]),
  ].filter((l) => l && (l[1] || l[2]))

  const where = place(basics.location)
  const has = {
    about: Boolean(basics.summary || notes.length || basics.label || where),
    experience: jobs.length > 0,
    projects: made.length > 0,
    skills: groups.length > 0,
    education: schools.length > 0,
    contact: links.length > 0,
  }
  const content = {
    about: { title: basics.label || NAMES.about, sub: where, paras: paragraphs(basics.summary), notes },
    experience: { entries: jobs },
    projects: { entries: made },
    skills: { entries: groups },
    education: { entries: schools },
    contact: { links, sub: where },
  }

  const wanted = Array.isArray(settings?.sections) ? settings.sections : Object.keys(NAMES)
  const ids = [...new Set(wanted)].filter((id) => typeof id === 'string' && Object.hasOwn(NAMES, id) && has[id])

  const sections = ids.map((id) => {
    const own = settings?.names?.[id]
    const name = typeof own === 'string' && own.trim() ? own.trim().slice(0, 24) : NAMES[id]
    const entries = content[id].entries || []
    // what each stream prints when it is lit
    const streams = []
    for (const e of entries) {
      if (e.stream === null) continue
      if (!streams[e.stream]) streams[e.stream] = { print: e.print.filter(Boolean), count: 1 }
      else streams[e.stream].count++
    }
    if (id === 'experience' && work.length > LANES) streams[LANES - 1].print = ['Earlier', `${work.length - LANES + 1} jobs`]
    if (id === 'skills' && skills.length > BRANCHES) streams[BRANCHES - 1].print = [`${skills.length - BRANCHES + 1} more`]
    return { id, name, title: name, sub: '', paras: [], notes: [], links: [], ...content[id], entries, streams, pattern: PATTERN[id] }
  })

  const now = work[0]
  const first = sentence(basics.summary)
  const line = (first.length <= 220 && first) || basics.label || first || (now && [now.position, now.name].filter(Boolean).join(', ')) || where
  return { name: basics.name, line, rtl, sections }
}

// Where each name stands: in two columns at the edges, and on a phone in rows along the bottom.
export function seats(n) {
  const left = Math.ceil(n / 2)
  const rows = n <= 3 ? [n] : [Math.ceil(n / 2), Math.floor(n / 2)]
  return Array.from({ length: n }, (_, i) => {
    const far = i >= left
    const row = i < rows[0] ? 0 : 1
    return {
      side: far ? 'end' : 'start',
      '--i': i,
      '--k': far ? i - left - (n - left - 1) / 2 : i - (left - 1) / 2,
      '--col': row ? i - rows[0] : i,
      '--cols': rows[row],
      '--up': rows.length - 1 - row,
    }
  })
}
