// Turns a résumé into a heap of blocks: what each one says, in reading order.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'contact']
const LIMIT = 20 // blocks in the heap before the oldest items are gathered into one

export const COLORS = {
  ground: '#fdf6e3',
  ink: '#111111',
  about: '#ffd60a',
  work: '#ff5fa2',
  projects: '#3a86ff',
  skills: '#5ef2b0',
  education: '#fdf6e3',
}
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

const luminance = (hex) => {
  const h = hex.length === 4 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1)
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

// The colours to use, and for each fill whichever of the two text colours reads best on it.
export function palette(settings) {
  const given = settings?.colors || {}
  const c = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(given[k]) ? given[k] : v]))
  const on = (fill) => (contrast(fill, c.ink) >= contrast(fill, c.ground) ? c.ink : c.ground)
  return { ...c, on }
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const LETTER = /\p{L}/gu
export function isRtl(resume) {
  const text = [resume.basics.name, resume.basics.label, resume.basics.summary, ...resume.work.map((w) => w.name + w.position)].join(' ')
  return (text.match(RTL) || []).length > (text.match(LETTER) || []).length / 2
}

// How a title is set: the wide face if it is Latin and its words are short enough, the text face in bold if not.
// `n` is the length of the longest piece that cannot break, which the stylesheet uses to fit the size.
export function face(text, longest, total) {
  const latin = !/[^\u0000-\u024f\u1e00-\u1eff\u2000-\u206f\u20a0-\u20bf]/.test(text)
  const words = text.split(/[\s-]+/).filter(Boolean)
  // scripts written without spaces can break anywhere, and each sign is about two letters wide
  const solid = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(text)
  const n = solid ? 8 : Math.max(1, ...words.map((w) => [...w].length))
  return { wide: latin && n <= longest && [...text].length <= total, latin, n: Math.min(n, 18) }
}

// "One sentence. And the rest." -> the sentence, and what is left of the paragraph
function firstSentence(text) {
  const m = text.match(/^[\s\S]{24,}?[.!?؟](?=\s|$)|^[\s\S]{8,}?[。！？]/)
  const lead = m ? m[0] : text
  return [lead.trim(), text.slice(lead.length).trim()]
}

const span = (items) => {
  const years = items.flatMap((i) => [i.startDate, i.endDate]).filter(Boolean).map((d) => d.slice(0, 4)).sort()
  return years.length ? period(years[0], years[years.length - 1]) : ''
}

export function blocksOf(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const given = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const wanted = [...new Set(given)]

  const [lead, left] = firstSentence(paragraphs(basics.summary)[0] || '')
  const side = extras.sideProject
  const contact = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const single = {
    about: {
      kind: 'about',
      tab: 'About',
      title: basics.name,
      role: [basics.label, place(basics.location)].filter(Boolean),
      lead,
      more: [left, ...paragraphs(basics.summary).slice(1)].filter(Boolean),
      parts: [
        ['Why', paragraphs(extras.why)],
        ['How I work', paragraphs(extras.how)],
        ['Outside work', extras.outside ? paragraphs(extras.outside) : []],
        ['Next', paragraphs(extras.next)],
      ].filter(([, p]) => p.length),
      likes: extras.outside ? [] : interests.map((i) => i.name),
    },
    skills: skills.length > 0 && { kind: 'skills', tab: 'Skills', title: 'Skills', groups: skills },
    education: education.length > 0 && { kind: 'education', tab: 'Education', title: 'Education', schools: education },
    contact: contact.length > 0 && { kind: 'contact', tab: 'Contact', title: 'Get in touch', links: contact },
  }

  let jobs = work.map((w) => ({
    kind: 'work',
    tab: 'Job',
    when: period(w.startDate, w.endDate),
    now: Boolean(w.startDate && !w.endDate),
    title: w.name,
    position: w.position,
    text: paragraphs(w.summary),
    points: w.highlights,
    url: w.url,
  }))
  let made = projects.map((p) => ({
    kind: 'projects',
    tab: 'Project',
    when: period(p.startDate, p.endDate),
    title: p.name,
    text: paragraphs(p.description),
    points: p.highlights,
    tags: p.keywords,
    url: p.url,
  }))
  const extra = side.name
    ? [{ kind: 'projects', tab: 'Side project', title: side.name, text: paragraphs(side.description), points: [], tags: [], url: side.url }]
    : []

  // Twenty blocks is a heap; more is a landslide. The oldest jobs become one block with a list in it,
  // and if the projects alone would still overflow it, so do the oldest projects.
  const others = wanted.filter((k) => single[k]).length + (wanted.includes('projects') ? extra.length : 0)
  let room = LIMIT - others
  const jobCount = wanted.includes('work') ? jobs.length : 0
  const madeCount = wanted.includes('projects') ? made.length : 0
  if (jobCount + madeCount > room) {
    const keepJobs = Math.min(jobCount, Math.max(4, room - madeCount))
    room -= keepJobs
    if (keepJobs < jobCount) {
      const old = work.slice(keepJobs - 1)
      jobs = [...jobs.slice(0, keepJobs - 1), { kind: 'work', tab: 'Earlier', when: span(old), title: 'Earlier jobs', older: old.map((w) => ({ when: period(w.startDate, w.endDate), title: w.name, note: w.position, text: paragraphs(w.summary), points: w.highlights })) }]
    }
    if (madeCount > room) {
      const old = projects.slice(room - 1)
      made = [...made.slice(0, room - 1), { kind: 'projects', tab: 'Earlier', when: span(old), title: 'Earlier projects', older: old.map((p) => ({ when: period(p.startDate, p.endDate), title: p.name, note: '', text: paragraphs(p.description), points: p.highlights, url: p.url })) }]
    }
  }

  return wanted
    .flatMap((k) => (k === 'work' ? jobs : k === 'projects' ? [...made, ...extra] : single[k] ? [single[k]] : []))
    .map((b, i) => ({ ...b, id: i }))
}
