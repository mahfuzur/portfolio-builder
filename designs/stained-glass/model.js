// What the résumé gives each pane of the window. Nothing here knows how a pane looks.
import { host, paragraphs, period, place } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const TITLES = { experience: 'Experience', projects: 'Projects', more: 'More projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const COLORS = { stone: '#14121a', inscription: '#efe6cc', ruby: '#b01f33', cobalt: '#1f4fa3', amber: '#e0a526', green: '#2f8a5b' }
const FULL_JOBS = 10 // jobs after these are painted as single lines
const ROUND_LINKS = 8 // links the round pane can hold; the rest go under the name
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

export const rgb = (hex) => {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
}
const luminance = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function options(settings) {
  const s = settings || {}
  const list = (v, d) => (Array.isArray(v) ? v.filter((k) => SECTIONS.includes(k)) : d)
  const colors = { ...COLORS }
  for (const k of Object.keys(COLORS)) if (typeof s.colors?.[k] === 'string' && HEX.test(s.colors[k])) colors[k] = s.colors[k]
  // the paint on the inscription glass is dark and the letters on the stone are pale: a colour that would swallow them is ignored
  if (luminance(colors.inscription) < 0.5) colors.inscription = COLORS.inscription
  if (luminance(colors.stone) > 0.06) colors.stone = COLORS.stone
  const titles = { ...TITLES }
  for (const k of Object.keys(TITLES)) if (typeof s.titles?.[k] === 'string' && s.titles[k].trim()) titles[k] = s.titles[k].trim()
  return { sections: list(s.sections, SECTIONS), lit: list(s.lit, ['about']), dawn: s.dawn !== false, colors, titles }
}

// "First sentence. The rest." -> ["First sentence.", "The rest."]
function firstSentence(text) {
  const m = text.match(/^[\s\S]{16,}?[.!?…](?=\s)|^[\s\S]*?[。！？]/u)
  return m ? [m[0].trim(), text.slice(m[0].length).trim()] : [text, '']
}

const words = (p) => 60 + p.name.length * 1.5 + p.description.length + p.highlights.join('').length + p.keywords.join('').length * 0.8

// The projects keep their order; the cut goes where the two ruby panes come out nearest to equally full.
// The left pane is a little wider, so it takes a little more.
function share(list) {
  if (list.length < 2) return [list, []]
  const total = list.reduce((n, p) => n + words(p), 0)
  let best = 1
  let gap = Infinity
  let sum = 0
  for (let i = 1; i < list.length; i++) {
    sum += words(list[i - 1])
    const d = Math.abs(sum - total * 0.54)
    if (d < gap) [best, gap] = [i, d]
  }
  return [list.slice(0, best), list.slice(best)]
}

export function model(resume, sections) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const on = (k) => sections.includes(k)

  const [first, ...later] = paragraphs(basics.summary)
  const [sentence, rest] = firstSentence(first || '')
  const outside = extras.outside || interests.map((i) => i.name).join(', ')
  const links = [
    basics.email && { label: 'Email', url: `mailto:${basics.email}`, detail: basics.email },
    basics.url && { label: 'Website', url: basics.url, detail: host(basics.url) },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), url: p.url, detail: p.username || host(p.url) })),
  ].filter(Boolean)
  const about = {
    sentence,
    notes: [
      ...[rest, ...later].filter(Boolean).map((text) => ({ text })),
      ...paragraphs(extras.why).map((text) => ({ text })),
      // how the work is done belongs with the skills; without a skills pane it is told here
      ...(on('skills') && skills.length ? [] : paragraphs(extras.how).map((text) => ({ text }))),
      outside && { label: 'Outside work', text: outside },
      extras.next && { label: 'Next', text: extras.next },
    ].filter(Boolean),
    links: on('contact') ? links.slice(ROUND_LINKS) : [],
  }

  const jobs = work.map((w) => ({ ...w, when: period(w.startDate, w.endDate) }))
  const made = projects.map((p) => ({ ...p, when: period(p.startDate, p.endDate) }))
  if (extras.sideProject.name) made.push({ ...extras.sideProject, when: 'On the side', highlights: [], keywords: [] })

  return {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    rtl: RTL.test(basics.name),
    about: on('about') ? about : { sentence: '', notes: [], links: about.links },
    jobs: on('experience') ? jobs.slice(0, FULL_JOBS) : [],
    earlier: on('experience') ? jobs.slice(FULL_JOBS) : [],
    ruby: on('projects') ? share(made) : [[], []],
    skills: on('skills') ? skills : [],
    how: on('skills') && skills.length ? paragraphs(extras.how) : [],
    education: on('education')
      ? education.map((e) => ({ ...e, title: [e.studyType, e.area].filter(Boolean).join(', '), when: period(e.startDate, e.endDate) }))
      : [],
    links: on('contact') ? links.slice(0, ROUND_LINKS) : [],
  }
}
