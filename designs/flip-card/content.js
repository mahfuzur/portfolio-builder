// Turns a résumé into the sections of the card. A section is a list of atoms (a job line, a paragraph, a
// link), and paginate.js deals the atoms out to faces. A section with nothing in it is not made at all.
import { paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']

export const LABELS = {
  about: 'About',
  experience: 'Work',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Study',
  contact: 'Contact',
  front: 'Front',
  why: 'Why',
  how: 'How',
  outside: 'Outside work',
  next: 'Next',
}

// How many of a kind one face may hold, however much room is left.
export const CAPS = { job: 4, project: 3, study: 4, link: 4, group: 3, column: 3 }

const tidy = (t) => String(t || '').replace(/\s+/g, ' ').trim()

export function firstSentence(text) {
  const t = tidy(text)
  const m = t.match(/^.{12,}?(?:[.!?؟।](?=\s|$)|[。！？])/u)
  return m ? m[0] : t
}

// The opening clause of a text, for a line that has to be short.
export function opening(text, max) {
  const first = firstSentence(text)
  if (first.length <= max) return first
  const cut = first.slice(0, max)
  const clause = Math.max(...[', ', '; ', ': ', ' – ', ' — '].map((m) => cut.lastIndexOf(m)))
  if (clause > max * 0.4) return `${cut.slice(0, clause).trim()}…`
  const word = cut.lastIndexOf(' ')
  return `${(word > max * 0.4 ? cut.slice(0, word) : cut).replace(/[\s,;:.–—]+$/, '')}…`
}

// "LO" from "Linnea Okafor". Scripts without capitals give the first character of each part of the name.
export function monogram(name) {
  const parts = tidy(name).split(' ').filter((p) => /[\p{L}\p{N}]/u.test(p))
  const firsts = parts.map((p) => [...p].find((c) => /[\p{L}\p{N}]/u.test(c)))
  const some = firsts.length > 3 ? [firsts[0], firsts[1], firsts[firsts.length - 1]] : firsts
  return some.map((c) => c.toLocaleUpperCase('en'))
}

// Which way the card opens: by the letters the person writes most.
export function isRtl(resume) {
  const { basics, work } = resume
  const text = [basics.name, basics.label, basics.summary, ...work.map((j) => j.position)].join(' ')
  const rtl = (text.match(/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g) || []).length
  const all = (text.match(/\p{L}/gu) || []).length
  return rtl > all / 2
}

export function labelsFrom(settings) {
  const own = settings?.labels
  const out = { ...LABELS }
  if (own && typeof own === 'object') {
    for (const key of Object.keys(LABELS)) if (typeof own[key] === 'string' && own[key].trim()) out[key] = own[key].trim()
  }
  return out
}

const texts = (kind, text, extra) => paragraphs(text).map((p, i) => ({ kind, text: tidy(p), ...(i ? null : extra) }))

// lead: how much of the summary the front has already said.
function about(resume, labels, lead) {
  const { basics, interests, extras } = resume
  const said = tidy(lead)
  const paras = paragraphs(basics.summary).map(tidy)
  if (paras.length && said && paras[0].startsWith(said)) paras[0] = paras[0].slice(said.length).trim()
  const likes = interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)).join(' · ')
  const out = paras.filter(Boolean).map((text) => ({ kind: 'text', text }))
  out.push(...texts('text', extras.why, { over: labels.why }))
  out.push(...texts('text', extras.how, { over: labels.how }))
  if (extras.outside) out.push(...texts('text', extras.outside, { over: labels.outside }))
  if (likes) out.push({ kind: extras.outside ? 'quiet' : 'text', text: likes, ...(extras.outside ? null : { over: labels.outside }) })
  out.push(...texts('text', extras.next, { over: labels.next }))
  return out
}

function experience(resume, details) {
  const list = []
  const more = []
  resume.work.forEach((job, i) => {
    const years = period(job.startDate, job.endDate)
    const id = `job-${i}`
    const full = details && Boolean(job.summary || job.highlights.length || job.url)
    list.push({ kind: 'job', title: job.position || job.name, by: job.position ? job.name : '', years, to: full ? id : '', url: full ? '' : job.url })
    if (!full) return
    more.push({ kind: 'head', id, fresh: true, title: job.position || job.name, over: job.position ? job.name : '', years, url: job.url })
    more.push(...texts('text', job.summary))
    more.push(...job.highlights.map((text) => ({ kind: 'point', text: tidy(text) })))
  })
  return [...list, ...more]
}

function projects(resume, details, room) {
  const { sideProject } = resume.extras
  const all = resume.projects.map((p) => ({ ...p, years: p.startDate || p.endDate ? period(p.startDate, p.endDate || p.startDate) : '' }))
  if (sideProject?.name) all.push({ ...sideProject, years: '', highlights: [], keywords: [] })
  const list = []
  const more = []
  all.forEach((p, i) => {
    const id = `project-${i}`
    const line = opening(p.description, room)
    const full = details && Boolean(line !== tidy(p.description) || p.highlights.length || p.keywords.length || p.url)
    list.push({ kind: 'project', title: p.name, line, to: full ? id : '', url: full ? '' : p.url })
    if (!full) return
    more.push({ kind: 'head', id, fresh: true, title: p.name, years: p.years, url: p.url })
    more.push(...texts('text', p.description))
    more.push(...p.highlights.map((text) => ({ kind: 'point', text: tidy(text) })))
    if (p.keywords.length) more.push({ kind: 'quiet', text: p.keywords.join(' · ') })
  })
  return [...list, ...more]
}

// On a wide face a group is a column of words; on a narrow one a heading with the words running on.
function skills(resume, columns) {
  const groups = resume.skills.filter((g) => g.keywords.length)
  const loose = resume.skills.filter((g) => !g.keywords.length).map((g) => g.name)
  const all = groups.map((g) => ({ name: g.name, words: g.keywords }))
  if (loose.length) all.push({ name: '', words: loose })
  return all.map((g) => (columns ? { kind: 'column', ...g } : { kind: 'group', over: g.name, text: g.words.join(', ') }))
}

const education = (resume) =>
  resume.education.map((e) => ({
    kind: 'study',
    title: e.institution,
    line: [e.studyType, e.area].filter(Boolean).join(', '),
    years: e.startDate || e.endDate ? period(e.startDate, e.endDate || e.startDate) : '',
    url: e.url,
  }))

function contact(resume) {
  const { basics } = resume
  const out = []
  if (basics.email) out.push({ kind: 'link', over: 'Email', text: basics.email, href: `mailto:${basics.email}` })
  if (basics.url) out.push({ kind: 'link', over: 'Web', text: plainUrl(basics.url), href: basics.url })
  for (const p of basics.profiles) {
    if (!p.url && !p.username) continue
    out.push({ kind: 'link', over: p.network, text: p.username || plainUrl(p.url), href: p.url })
  }
  return out
}

// What the front says before anything is measured: the name, what they do, one sentence.
export function front(resume) {
  const { basics, work } = resume
  const job = work[0]
  const role = basics.label || (job ? [job.position, job.name].filter(Boolean).join(', ') : '')
  const sentence = firstSentence(paragraphs(basics.summary)[0])
  return { name: basics.name, role, sentence, short: opening(sentence, 90) }
}

export function sections(resume, { labels, wanted, details, lead, columns, room }) {
  const { basics } = resume
  const made = {
    about: about(resume, labels, lead),
    experience: experience(resume, details),
    projects: projects(resume, details, room),
    skills: skills(resume, columns),
    education: education(resume),
    contact: contact(resume),
  }
  const inside = ['experience', 'projects', 'skills', 'education'].filter((k) => wanted.includes(k) && made[k].length)
  const where = place(basics.location)
  return {
    about: wanted.includes('about') ? made.about : [],
    contact: wanted.includes('contact') ? made.contact : [],
    where: wanted.includes('contact') ? where : '',
    inside: Object.fromEntries(inside.map((k) => [k, made[k]])),
  }
}
