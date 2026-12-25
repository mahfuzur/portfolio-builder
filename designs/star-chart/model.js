// Turns a résumé into groups of stars. Nothing here looks at the screen or the clock, so the page built ahead of
// time and the page in the browser say the same.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'
import { firstSentence, isRtl, longDate, opening, pair } from './text'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'contact']
const MOST = 7 // stars in one constellation; what is left over is in the note
const NAMED = 60 // skill stars with a label
const LABEL = 46

const flat = (t) => ` ${String(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `
const names = (hay, needle) => flat(needle).trim().length > 3 && flat(hay).includes(flat(needle))

const at = (d) => {
  const [y, m] = String(d).split('-').map(Number)
  return y + (m ? (m - 1) / 12 : 0)
}
export const timeOf = at
// a year on its own means the whole of that year
const till = (d) => at(d) + (String(d).length === 4 ? 1 : 1 / 12)
function shared(p, w) {
  const from = p.startDate || p.endDate
  if (!from || !w.startDate) return 0
  const end = p.endDate ? till(p.endDate) : at(from) + 1
  return Math.min(end, w.endDate ? till(w.endDate) : 9999) - Math.max(at(from), at(w.startDate))
}

const oldestFirst = (list) => {
  const l = [...list].reverse()
  return l.every((x) => x.startDate || x.endDate) ? l.map((x, i) => [x, i]).sort((a, b) => at(a[0].startDate || a[0].endDate) - at(b[0].startDate || b[0].endDate) || a[1] - b[1]).map((x) => x[0]) : l
}

// The first star keeps what does not fit in the sky.
function gather(group, first, moments, last) {
  const room = MOST - 1 - (last ? 1 : 0)
  // the closing star gives up its place before a real moment does
  const keepLast = last && moments.length <= room
  const shown = moments.slice(0, keepLast ? room : MOST - 1)
  first.list = moments.slice(shown.length).map((m) => m.text || m.title)
  group.stars = [first, ...shown, ...(keepLast ? [last] : [])].map((s, i) => ({ paras: [], list: [], ...s, id: `${group.id}.${i}` }))
  return group
}

function closing(x, what) {
  if (x.endDate && x.endDate !== x.startDate) return { size: 2, mark: 'four', label: year(x.endDate), title: `${what} ${longDate(x.endDate)}` }
  return null
}

export function buildModel(resume, settings) {
  const { basics, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)
  const where = place(basics.location)

  // ---- the person: the brightest star, and what they say about themselves around the name ----
  const side = extras.sideProject
  const about = { size: 5, mark: 'glory', label: '', title: basics.name, over: [basics.label, where].filter(Boolean).join(', '), paras: paragraphs(basics.summary) }
  const likes = interests.map((i) => (i.keywords.length ? `${i.name}: ${i.keywords.join(', ')}` : i.name))
  const said = on('about')
    ? [
        extras.why && { size: 3, mark: 'six', title: 'Why I do this work', paras: paragraphs(extras.why) },
        extras.how && { size: 3, mark: 'four', title: 'How I work', paras: paragraphs(extras.how) },
        (extras.outside || likes.length > 0) && { size: 2, mark: 'four', title: 'Outside work', paras: paragraphs(extras.outside), list: likes },
        side.name && { size: 3, mark: 'four', title: side.name, over: 'A side project', paras: paragraphs(side.description), url: side.url },
        extras.next && { size: 3, mark: 'six', title: 'What I want next', paras: paragraphs(extras.next) },
      ].filter(Boolean)
    : []
  const sentence = firstSentence(basics.summary)
  const person = gather({ id: 'person', kind: 'person', name: basics.name, sub: basics.label, sentence: [...sentence].length <= 150 ? sentence : '' }, about, said.map((s) => ({ ...s, label: opening(s.title, 40) })))
  person.blank = !about.over && !about.paras.length

  // ---- jobs, oldest first, along the path ----
  const work = on('work') ? oldestFirst(resume.work) : []
  const jobs = work.map((w, i) => {
    const g = { id: `job-${i}`, kind: 'job', name: w.name, sub: pair(w.position, period(w.startDate, w.endDate)), when: period(w.startDate, w.endDate), start: w.startDate, end: w.endDate, projects: [] }
    const role = { size: 4, mark: 'six', label: opening(w.position, LABEL), title: w.position || w.name, paras: paragraphs(w.summary), url: w.url, head: true }
    const moments = w.highlights.map((h) => ({ size: 3, mark: 'four', label: opening(h, LABEL), text: h }))
    // a job with a single line gets a star for the role and one for the place
    if (!moments.length && w.position) moments.push({ size: 3, mark: 'four', label: '', title: w.name })
    const last = w.startDate && !w.endDate ? { size: 2, mark: 'ring', label: 'Now', title: `Since ${longDate(w.startDate)}, and still here` } : closing(w, 'Until')
    return gather(g, role, moments, last)
  })

  // ---- projects, each tied to a job when the résumé says so ----
  const works = (on('projects') ? projects : []).map((p, i) => {
    const text = [p.name, p.description, ...p.highlights].join(' ')
    let tie = work.findIndex((w) => names([w.summary, ...w.highlights].join(' '), p.name) || names(text, w.name))
    if (tie < 0) {
      let best = 0.01
      work.forEach((w, n) => {
        const o = shared(p, w)
        if (o > best) [best, tie] = [o, n]
      })
    }
    const g = { id: `project-${i}`, kind: 'project', name: p.name, sub: period(p.startDate, p.endDate), tie: tie < 0 ? null : `job-${tie}` }
    if (tie >= 0) jobs[tie].projects.push({ id: g.id, name: p.name })
    const last = closing(p, 'Finished')
    const moments = [...p.highlights.map((h) => ({ size: 3, mark: 'four', label: opening(h, LABEL), text: h })), ...p.keywords.map((k) => ({ size: 1, mark: 'four', label: opening(k, LABEL), title: k, keyword: true }))]
    const first = { size: 3, mark: 'six', label: opening(p.description, LABEL), title: p.name, paras: paragraphs(p.description), url: p.url, head: true, keywords: p.keywords }
    // with nothing but a description, that takes the second star
    if (!moments.length && !last && p.description) {
      moments.push({ size: 2, mark: 'four', label: first.label, text: p.description })
      first.label = ''
    }
    return gather(g, first, moments, last)
  })

  // ---- study: one constellation at the rising edge ----
  const schools = on('education') ? oldestFirst(education) : []
  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
  let study = null
  if (schools.length === 1) {
    const e = schools[0]
    const moments = [e.studyType && e.area && { size: 3, mark: 'four', label: opening(e.studyType, LABEL), title: e.studyType }].filter(Boolean)
    study = gather({ id: 'study', kind: 'study', name: e.institution, sub: period(e.startDate, e.endDate), start: e.startDate, end: e.endDate }, { size: 4, mark: 'six', label: opening(e.area || e.studyType, LABEL), title: e.area || e.studyType || e.institution, over: '', url: e.url, head: true, begun: e.startDate }, moments, closing(e, 'Finished'))
  } else if (schools.length) {
    const first = schools.find((e) => e.startDate)?.startDate || ''
    const stars = schools.map((e) => ({
      size: 3,
      mark: 'six',
      label: opening([degree(e) || e.institution, year(e.endDate || e.startDate)].filter(Boolean).join(', '), LABEL),
      title: e.institution,
      over: pair(degree(e), period(e.startDate, e.endDate)),
      text: pair([e.institution, degree(e)].filter(Boolean).join(', '), period(e.startDate, e.endDate)),
      url: e.url,
    }))
    study = gather({ id: 'study', kind: 'study', name: 'Places of study', sub: '', start: first, end: first }, stars[0], stars.slice(1))
  }

  // ---- skills: clusters in the hazy band ----
  const kinds = on('skills') ? skills.filter((k) => k.keywords.length).map((k) => ({ name: k.name, all: k.keywords })) : []
  const loose = on('skills') ? skills.filter((k) => !k.keywords.length).map((k) => k.name) : []
  if (loose.length) kinds.push({ name: kinds.length ? 'Other skills' : 'Skills', all: loose })
  // sixty labels at most, shared out in turn so that no kind goes without
  const quota = kinds.map(() => 0)
  for (let left = NAMED, more = true; left > 0 && more; ) {
    more = false
    kinds.forEach((k, i) => {
      if (left > 0 && quota[i] < k.all.length) {
        quota[i]++
        left--
        more = true
      }
    })
  }
  const clusters = kinds.map((k, i) => ({
    id: `skills-${i}`,
    kind: 'skills',
    name: k.name,
    sub: '',
    stars: k.all.map((t, n) => ({ id: `skills-${i}.${n}`, size: 1, mark: 'four', label: n < quota[i] ? opening(t, 34) : '', title: t, skill: true, paras: [], list: [] })),
  }))

  const links = on('contact')
    ? [
        basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((x) => ({ name: x.network || host(x.url), text: x.username || plainUrl(x.url), href: x.url })),
      ].filter(Boolean)
    : []

  // the order of the visit: the person, then the path from its start with each job's projects after it
  const free = works.filter((g) => !g.tie)
  const groups = [person, ...(study ? [study] : []), ...jobs.flatMap((j) => [j, ...works.filter((g) => g.tie === j.id)]), ...free, ...clusters]
  for (const g of groups) for (const s of g.stars) s.group = g.id

  return { person, study, jobs, projects: works, clusters, groups, links, where, label: basics.label, rtl: settings?.direction === 'rtl' || (settings?.direction !== 'ltr' && isRtl(basics.name)) }
}
