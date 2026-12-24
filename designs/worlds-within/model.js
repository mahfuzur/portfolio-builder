// Turns a résumé into a chain of worlds, outermost (now) first.
//   valley > room > box > map > seed
// The valley and the seed are always there. The worlds between them exist only when they have something to hold.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'story', 'contact']
export const FEATURES = 4 // jobs drawn in one world; the panel lists the rest
export const OBJECTS = 4 // projects drawn in one world

const TITLES = { valley: 'The valley', room: 'The room', box: 'The box', map: 'The map', seed: 'The seed' }

// 2024 -> months since year 0. A bare year means its first month, or its last when it ends something.
const months = (date, end) => {
  const [y, m] = String(date).split('-').map(Number)
  return y * 12 + (m ? m - 1 : end ? 11 : 0)
}

// Newest first, cut into periods. The older periods take the odd ones.
function periods(jobs) {
  const n = jobs.length <= 1 ? jobs.length : jobs.length <= FEATURES * 2 ? 2 : 3
  const out = []
  let at = 0
  for (let i = 0; i < n; i++) {
    const size = Math.floor((jobs.length - at) / (n - i))
    out.push(jobs.slice(at, at + size))
    at += size
  }
  return out
}

// Which job a project belongs to: one that mentions it, else the one it shares most time with. -1 when nothing tells.
function jobOf(project, jobs) {
  const name = project.name.toLowerCase()
  const text = [project.description, ...project.highlights].join(' ').toLowerCase()
  const said = jobs.findIndex(
    (j) => [j.summary, ...j.highlights].join(' ').toLowerCase().includes(name) || (j.name.length > 3 && text.includes(j.name.toLowerCase()))
  )
  if (said >= 0) return said
  const from = project.startDate || project.endDate
  if (!from) return -1
  const a = months(from)
  const b = months(project.endDate || from, true)
  let best = -1
  let most = -Infinity
  jobs.forEach((j, i) => {
    if (!j.startDate) return
    const shared = Math.min(b, j.endDate ? months(j.endDate, true) : Infinity) - Math.max(a, months(j.startDate))
    if (shared > most) [best, most] = [i, shared]
  })
  return best
}

const span = (list) => {
  const from = list.map((x) => x.startDate).filter(Boolean).sort()[0]
  if (!from) return ''
  const open = list.some((x) => x.startDate && !x.endDate)
  const to = list.map((x) => x.endDate).filter(Boolean).sort().pop()
  return period(from, open ? '' : to)
}

// The first sentence rests on the ridge, the rest goes into the panel.
function firstSentence(text) {
  const [first = '', ...more] = paragraphs(text)
  const cut = first.match(/^(.+?[.!?。！？؟])(?:\s+|$)([\s\S]*)$/)
  const line = cut ? cut[1] : first
  if (line.length > 150) return ['', [first, ...more]]
  return [line, [cut ? cut[2] : '', ...more].filter(Boolean)]
}

// The longest line of the name when it is set on one or two lines, in average letters.
function nameLine(name) {
  const wide = (t) => [...t].reduce((n, c) => n + (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uff60]/.test(c) ? 1.9 : 1), 0)
  const words = name.split(/\s+/)
  if (wide(name) <= 15 || words.length < 2) return { letters: Math.max(5, wide(name)), lines: 1 }
  let best = Infinity
  for (let i = 1; i < words.length; i++) best = Math.min(best, Math.max(wide(words.slice(0, i).join(' ')), wide(words.slice(i).join(' '))))
  return { letters: best, lines: 2 }
}

export function build(resume, settings) {
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const on = (k) => wanted.includes(k)
  const { basics } = resume
  const extras = on('story') ? resume.extras : { sideProject: {} }
  const jobs = on('experience') ? resume.work : []
  const skills = on('skills') ? resume.skills : []
  const education = on('education') ? resume.education : []

  let id = 0
  const projects = (on('projects') ? resume.projects : []).map((p) => ({ ...p, id: `thing-${++id}` }))
  if (extras.sideProject.name)
    projects.push({ highlights: [], keywords: [], startDate: '', endDate: '', ...extras.sideProject, id: `thing-${++id}`, side: true })

  const groups = periods(jobs)
  if (!groups.length && projects.length) groups.push([])
  const things = groups.map(() => [])
  const loose = []
  for (const p of projects) {
    if (p.side) {
      things[0].push(p)
      continue
    }
    const job = jobOf(p, jobs)
    const g = job < 0 ? -1 : groups.findIndex((list) => list.includes(jobs[job]))
    if (g < 0) loose.push(p)
    else things[g].push(p)
  }
  // nothing says when these were made: they keep the résumé's order, spread from now to then
  loose.forEach((p, i) => things[Math.floor((i * groups.length) / loose.length)].push(p))

  const kinds = ['room', 'box', 'map'].slice(0, groups.length)
  if ((skills.length || education.length) && !kinds.includes('map')) kinds.push('map')

  const between = kinds.map((kind, i) => {
    // the map comes after the last period when there are fewer than three
    const g = kind === 'map' && groups.length < 3 ? -1 : i
    const list = groups[g] || []
    return { kind, jobs: list, projects: things[g] || [], when: span(list) }
  })

  // a skill is a place on the map, larger the more worlds mention it
  const texts = between.map((l) =>
    [...l.jobs.flatMap((j) => [j.position, j.summary, ...j.highlights]), ...l.projects.flatMap((p) => [p.name, p.description, ...p.highlights, ...p.keywords])]
      .join(' ')
      .toLowerCase()
  )
  const places = skills
    .flatMap((k) => (k.keywords.length ? k.keywords : [k.name]))
    .map((name) => {
      const word = name.toLowerCase().split(/[^\p{L}\p{N}+#.]+/u).sort((a, b) => b.length - a.length)[0]?.replace(/s$/, '') || name.toLowerCase()
      return { name, used: texts.filter((t) => t.includes(word)).length }
    })
    .sort((a, b) => b.used - a.used)

  const levels = [{ kind: 'valley', jobs: [], projects: [], when: '' }, ...between, { kind: 'seed', jobs: [], projects: [], when: '' }]
  levels.forEach((l) => (l.title = TITLES[l.kind]))

  const about = on('about')
  const now = jobs.find((j) => !j.endDate) || jobs[0]
  const [sentence, rest] = about ? firstSentence(basics.summary) : ['', []]
  const job = now ? [now.position, now.name].filter(Boolean).join(', ') : ''

  // one ring round the seed for every year between the first date and the last
  const starts = [...jobs, ...education, ...projects].map((x) => +year(x.startDate)).filter(Boolean)
  const ends = [...jobs, ...education, ...projects].map((x) => +year(x.endDate)).filter(Boolean)
  const first = Math.min(...starts)
  const last = Math.max(...starts, ...ends)
  const rings = starts.length && last > first ? { first, last, begun: [...new Set(starts)].sort((a, b) => a - b) } : null

  const contact = on('contact')
    ? [
        basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []

  const has = (kind) => between.some((l) => l.kind === kind)
  const strong = (basics.summary || basics.name).match(/\p{L}/u)?.[0] || ''

  return {
    name: basics.name,
    nameLine: nameLine(basics.name),
    label: about ? basics.label : '',
    where: about ? place(basics.location) : '',
    ridge: sentence || (about && (basics.label || job)) || '',
    about: rest,
    outside: about ? resume.extras.outside || resume.interests.map((i) => i.name).join(', ') : '',
    levels,
    skills,
    places,
    education,
    contact,
    rings,
    how: extras.how || '',
    // how the person works sits with the skills, or in the nearest world there is
    howIn: has('map') ? 'map' : has('room') ? 'room' : 'valley',
    why: extras.why || '',
    next: extras.next || '',
    rtl: /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.test(strong),
  }
}
