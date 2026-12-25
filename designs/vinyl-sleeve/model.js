// Turns a résumé into a pressing: discs, sides, tracks, and what is printed on the sleeve.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

const SIDE = 7 // tracks on a side
const DISCS = 2 // discs in the sleeve; anything older is a bonus list in the notes
const PARTS = ['about', 'work', 'projects', 'more', 'skills', 'education', 'contact']
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/

export const cut = (text, n = 34) => {
  const c = Array.from(text)
  return c.length > n ? c.slice(0, n - 1).join('').trimEnd() + '…' : text
}

const month = (d) => (d.length > 4 ? +d.slice(5, 7) : 0)

// How long something lasted. `text` is years:months when both ends name a month, whole years when they do not.
export function length({ start, end }, now) {
  if (!start) return { months: 0, text: '' }
  const to = end || now
  if (!to) return { months: 0, text: '' }
  const years = +to.slice(0, 4) - +start.slice(0, 4)
  if (month(start) && month(to)) {
    const months = Math.max(1, years * 12 + month(to) - month(start) + 1)
    return { months, text: `${Math.floor(months / 12)}:${String(months % 12).padStart(2, '0')}` }
  }
  return { months: Math.max(6, years * 12), text: years > 0 ? `${years} yr` : '<1 yr' }
}

// The grooves of one side, from the rim inwards, in hundredths of the record's radius.
// A band is as wide as its track was long. One without dates gets a middling width.
export const RIM = 95
export const RUNOUT = 41
const GAP = 1.6
export function bands(tracks, now) {
  const n = tracks.length
  if (!n) return []
  const known = tracks.map((t) => (t.dated ? length(t, now).months : 0))
  const some = known.filter(Boolean)
  const mean = some.length ? some.reduce((a, b) => a + b, 0) / some.length : 12
  let w = known.map((m, i) => m || (tracks[i].dated ? mean : mean * 0.6))
  const sum = w.reduce((a, b) => a + b, 0)
  w = w.map((x) => Math.max(x / sum, 0.075))
  const all = w.reduce((a, b) => a + b, 0)
  const room = RIM - RUNOUT - GAP * (n - 1)
  let r = RIM
  return w.map((x) => {
    const from = r
    const to = r - (x / all) * room
    r = to - GAP
    return { from, to }
  })
}

// How long the needle takes to cross a track: the time it takes to read its notes at a brisk pace.
export function reading(t) {
  const text = [...t.words, ...t.points, ...t.tags, ...t.groups.flatMap((g) => [g.name, ...g.keywords])].join(' ')
  const words = text.split(/\s+/).filter(Boolean).reduce((n, w) => n + Math.max(1, Array.from(w).length / 9), 0)
  return Math.min(60000, Math.max(2600, Math.round(words * 150)))
}

const sentence = (text) => {
  const flat = text.replace(/\s+/g, ' ').trim()
  const first = (flat.match(/^.+?[.!?。！？؟।](?=\s|$)/) || [flat])[0]
  return Array.from(first).length > 170 ? Array.from(first).slice(0, 170).join('').replace(/\s+\S*$/, '') + '…' : first
}

function initials(name) {
  const letters = name.split(/[\s-]+/).map((w) => w.normalize('NFD')[0] || '').filter((c) => /[a-z]/i.test(c))
  return letters.length ? letters.slice(0, 3).join('').toUpperCase() : 'VS'
}

export function build(resume, settings) {
  const { basics, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => PARTS.includes(k)) : PARTS
  const on = (k) => wanted.includes(k)
  const list = (k) => (on(k) ? resume[k] : [])
  const work = list('work')
  const projects = list('projects')
  const skills = list('skills').filter((k) => k.name || k.keywords.length)
  const education = list('education')
  const summary = on('about') ? basics.summary : ''

  const track = (id, t) => ({ by: '', when: '', start: '', end: '', dated: false, words: [], points: [], tags: [], groups: [], url: '', feat: [], ...t, id })
  const dates = (x) => ({ start: x.startDate, end: x.endDate, when: period(x.startDate, x.endDate), dated: Boolean(x.startDate) })

  const jobs = work.map((w, i) =>
    track(`job-${i}`, { kind: 'job', name: w.name, by: w.position, ...dates(w), words: paragraphs(w.summary), points: w.highlights, url: w.url })
  )
  const pieces = projects.map((p, i) =>
    track(`piece-${i}`, { kind: 'project', name: p.name, by: 'Project', ...dates(p), words: paragraphs(p.description), points: p.highlights, tags: p.keywords, url: p.url })
  )
  // a project named in a job's own text is a guest on that track
  for (const j of jobs) {
    const text = [...j.words, ...j.points].join(' ').toLowerCase()
    j.feat = pieces.filter((p) => Array.from(p.name).length > 3 && text.includes(p.name.toLowerCase())).map((p) => p.id)
  }

  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' ')
  const more = []
  if (on('more')) {
    const side = extras.sideProject
    if (side.name) more.push(track('side', { name: side.name, by: 'Side project', words: paragraphs(side.description), url: side.url }))
    if (extras.how) more.push(track('how', { name: 'How I work', words: paragraphs(extras.how) }))
    if (extras.outside || resume.interests.length)
      more.push(
        track('outside', {
          name: 'Away from work',
          words: paragraphs(extras.outside),
          tags: resume.interests.flatMap((i) => [i.name, ...i.keywords]),
        })
      )
    if (extras.next) more.push(track('next', { name: 'What comes next', words: paragraphs(extras.next) }))
  }
  // with no projects, side B takes the studies and the skills
  const learned = pieces.length
    ? []
    : [
        ...education.map((e, i) =>
          track(`school-${i}`, { name: degree(e) || e.institution, by: degree(e) ? e.institution : 'Education', ...dates(e), url: e.url })
        ),
        ...(skills.length ? [track('skills', { name: 'What I work with', groups: skills })] : []),
      ]

  let a = jobs
  let b = [...pieces, ...learned, ...more]
  if (!a.length) [a, b] = [b, []]

  const discs = []
  for (let d = 0; d < DISCS; d++) {
    const sides = [a, b].map((l) => l.slice(d * SIDE, (d + 1) * SIDE)).filter((l) => l.length)
    if (sides.length) discs.push(sides.map((tracks, i) => ({ letter: 'AB'[i], tracks })))
  }
  const bonus = [...a.slice(DISCS * SIDE), ...b.slice(DISCS * SIDE)]
  const where = new Map()
  discs.forEach((sides, disc) => sides.forEach((sd, side) => sd.tracks.forEach((t, i) => where.set(t.id, { disc, side, track: i + 1, name: t.name }))))
  const count = a.length + b.length

  const contact = on('contact')
    ? [
        basics.email && ['Email', basics.email, `mailto:${basics.email}`],
        basics.url && ['Website', plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => [p.network || host(p.url), p.username || plainUrl(p.url), p.url]),
      ].filter(Boolean)
    : []

  const title = summary ? sentence(summary) : ''
  const own = typeof settings?.catalogue === 'string' ? settings.catalogue.trim().slice(0, 14) : ''
  return {
    name: basics.name,
    role: basics.label,
    place: place(basics.location),
    title,
    about: [...paragraphs(summary), ...(on('about') ? paragraphs(extras.why) : [])],
    discs,
    bonus,
    where,
    count,
    skills,
    schools: education.map((e) => ({ name: e.institution, what: degree(e), when: period(e.startDate, e.endDate), url: e.url })),
    contact,
    catalogue: own || `${initials(basics.name)} ${String(count).padStart(3, '0')}`,
    rtl: RTL.test((basics.name.match(/\p{L}/u) || [''])[0]),
    // the last month the résumé knows of: a stand-in for today until the page runs in a browser
    latest: [...work, ...projects, ...education].flatMap((x) => [x.startDate, x.endDate]).filter(Boolean).sort().pop() || '',
  }
}
