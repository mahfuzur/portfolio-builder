// Turns a résumé into what the landscape holds: which features stand in it, and the text of every window.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format.js'
import { BOATS, POSTS } from './scene.js'

// section -> its feature in the picture, the letter that opens it, and its heading
export const SECTIONS = {
  about: { key: 'h', thing: 'house', title: 'About' },
  experience: { key: 'r', thing: 'road', title: 'Experience' },
  projects: { key: 'b', thing: 'boats', title: 'Projects' },
  skills: { key: 't', thing: 'tree', title: 'Skills' },
  education: { key: 'w', thing: 'tower', title: 'Education' },
  contact: { key: 'l', thing: 'letterbox', title: 'Contact' },
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const LETTER = /\p{L}/gu
const count = (text, re) => (text.match(re) || []).length

export function isRtl(resume, wanted) {
  if (wanted === 'rtl' || wanted === 'ltr') return wanted === 'rtl'
  const { basics, work, projects } = resume
  const text = [basics.name, basics.label, basics.summary, ...work.map((w) => w.position + w.name + w.summary), ...projects.map((p) => p.name + p.description)].join(' ')
  return count(text, RTL) * 2 > count(text, LETTER)
}

// The first sentence, if it is short enough to stand in the sky. A longer one is cut between words.
function opening(text, max) {
  const first = paragraphs(text)[0] || ''
  const s = (first.match(/^.+?[.!?。！？؟](?=\s|$)/su) || [first])[0].replace(/\s+/g, ' ')
  if (s.length <= max) return s
  const cut = s.slice(0, max).replace(/\s+\S*$/u, '')
  return `${cut.length > max * 0.15 ? cut : s.slice(0, max)}…`
}

const join = (...parts) => parts.filter(Boolean).join(', ')

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : Object.keys(SECTIONS)
  const where = place(basics.location)

  const outside = extras.outside || interests.map((i) => i.name).filter(Boolean).join(', ')
  const about = [
    ['', basics.summary],
    ['Why', extras.why],
    ['How I work', extras.how],
    ['At home', outside],
    ['Next', extras.next],
  ]
    .map(([title, text]) => ({ title, text: paragraphs(text) }))
    .filter((p) => p.text.length)

  const jobs = work.map((w) => ({
    title: w.position || w.name,
    meta: [w.position ? w.name : '', period(w.startDate, w.endDate)].filter(Boolean),
    text: paragraphs(w.summary),
    points: w.highlights,
    url: w.url,
  }))
  const made = projects.map((p) => ({
    title: p.name,
    meta: [period(p.startDate, p.endDate), p.keywords.join(', ')].filter(Boolean),
    text: paragraphs(p.description),
    points: p.highlights,
    url: p.url,
  }))
  const side = extras.sideProject
  if (side.name || side.description) made.push({ title: side.name || 'Side project', meta: ['Side project'], text: paragraphs(side.description), points: [], url: side.url, side: true })

  const groups = skills.filter((g) => g.name || g.keywords.length)
  const schools = education
    .map((e) => {
      const degree = [e.studyType, e.area].filter(Boolean).join(', ')
      return { title: e.institution || degree, meta: [e.institution ? degree : '', period(e.startDate, e.endDate)].filter(Boolean), text: [], points: [], url: e.url }
    })
    .filter((e) => e.title)
  const links = [
    basics.email && ['Email', basics.email, `mailto:${basics.email}`],
    basics.url && ['Website', plainUrl(basics.url), basics.url],
    ...basics.profiles.filter((p) => p.url).map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
  ].filter(Boolean)

  // Windows. `part` is what the scene calls the feature, `i` which one of them.
  const windows = []
  const add = (section, part, i, body) => windows.push({ id: `${section}-${i + 1}`, section, part, i, ...body })
  // a label too long for the sky has to be said here
  const label = basics.label.length <= 48 ? basics.label : ''
  if (about.length || where || basics.label !== label) add('about', 'about', 0, { name: 'About', about, line: join(basics.label, where) })
  jobs.slice(0, POSTS).forEach((job, i) => add('experience', 'jobs', i, { name: join(job.title, ...job.meta), items: [job] }))
  if (jobs.length > POSTS) add('experience', 'signpost', POSTS, { name: `${jobs.length - POSTS} earlier jobs`, items: jobs.slice(POSTS) })
  const afloat = made.length > BOATS ? BOATS - 1 : BOATS
  made.slice(0, afloat).forEach((p, i) => add('projects', 'projects', i, { name: p.title, items: [p] }))
  if (made.length > BOATS) add('projects', 'fleet', BOATS - 1, { name: `${made.length - afloat} more projects`, items: made.slice(afloat) })
  if (groups.length) add('skills', 'skills', 0, { name: 'Skills', groups })
  if (schools.length) add('education', 'education', 0, { name: 'Education', items: schools })
  if (links.length) add('contact', 'contact', 0, { name: 'Contact', links, line: where })

  const shown = windows.filter((w) => wanted.includes(w.section))
  const sections = Object.keys(SECTIONS)
    .filter((k) => shown.some((w) => w.section === k))
    .map((k) => ({ id: k, ...SECTIONS[k], windows: shown.filter((w) => w.section === k) }))
  const has = (k) => sections.some((x) => x.id === k)

  // the plain line under the banner
  const now = jobs[0] ? join(jobs[0].title, jobs[0].meta[0]) : ''
  const line = opening(basics.summary || extras.why, 110)
  return {
    name: basics.name,
    label: label || (line ? '' : now),
    line,
    sections,
    windows: shown,
    what: {
      about: has('about') ? 1 : 0,
      jobs: has('experience') ? jobs.length : 0,
      projects: has('projects') ? made.length : 0,
      side: made.length <= BOATS ? made.findIndex((p) => p.side) : -1,
      skills: has('skills') ? groups.reduce((n, g) => n + Math.max(1, g.keywords.length), 0) : 0,
      education: has('education') ? 1 : 0,
      contact: has('contact') ? 1 : 0,
    },
  }
}
