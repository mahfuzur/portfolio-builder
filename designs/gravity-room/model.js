// The résumé as blocks: a heading for every section that has something in it, and what is inside each.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const NAMES = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const NOUNS = { experience: ['job', 'jobs'], projects: ['project', 'projects'], skills: ['skill', 'skills'], education: ['place of study', 'places of study'] }
export const many = (id, n, word = '') => `${n} ${word}${NOUNS[id][n === 1 ? 0 : 1]}`
const ORDER = Object.keys(NAMES)
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { wall: '#efece6', ink: '#17171a', heading: '#ff5a36', job: '#2d5bff', project: '#12a57a', skill: '#f4b400' }

export const isRtl = (text) => /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/u.test(text)
// Anton draws Latin letters only
export const isLatin = (text) => !/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(text)

// The first sentence of a text. A full stop ends one only when a new start follows it.
export function firstSentence(text) {
  const one = paragraphs(text)[0]?.replace(/\s+/g, ' ') || ''
  const end = one.match(/^.{12,}?(?:[.!?…]["”’)]?(?=\s+[^\p{Ll}\s])|[。！？।؟])/u)
  return end ? end[0] : one
}

const lum = (hex) => {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)
const inkOn = (fill, ink) => (contrast(fill, ink) >= 4.5 ? ink : contrast(fill, '#ffffff') >= contrast(fill, '#000000') ? '#ffffff' : '#000000')

// Years between two résumé dates. "now" is the visitor's own clock, so this is only asked for in the browser.
export function yearsOf(item, now) {
  const at = (d, late) => {
    const [y, m] = d.split('-')
    return Number(y) + (m ? (Number(m) - 1 + (late ? 1 : 0)) / 12 : 0)
  }
  if (!item.start) return null
  return Math.max(0.1, (item.end ? at(item.end, true) : now) - at(item.start))
}

// "5 years 9 months", or whole years when the résumé gives no months
export function lengthOf(item, now) {
  const years = yearsOf(item, now)
  if (!years) return ''
  const exact = item.start.length > 4 && (!item.end || item.end.length > 4)
  const all = Math.max(1, Math.round(years * 12))
  const say = (n, word) => (n ? `${n} ${word}${n === 1 ? '' : 's'}` : '')
  if (!exact) return say(Math.floor(all / 12), 'year')
  return [say(Math.floor(all / 12), 'year'), say(all % 12, 'month')].filter(Boolean).join(' ')
}

export function makeModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const colors = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v]))
  if (contrast(colors.wall, colors.ink) < 4.5) colors.ink = inkOn(colors.wall, colors.ink)

  const job = (w, i) => ({
    id: `experience-${i}`,
    kind: 'job',
    label: w.name,
    title: w.name,
    sub: w.position,
    when: period(w.startDate, w.endDate),
    start: w.startDate,
    end: w.endDate,
    paras: paragraphs(w.summary),
    points: w.highlights,
    link: w.url,
  })
  const project = (p, i) => ({
    id: `projects-${i}`,
    kind: 'project',
    label: p.name,
    title: p.name,
    when: period(p.startDate, p.endDate),
    paras: paragraphs(p.description),
    points: p.highlights || [],
    tags: p.keywords || [],
    link: p.url,
  })
  const side = extras.sideProject
  const things = projects.map(project)
  if (side.name) things.push({ ...project(side, projects.length), sub: 'Side project' })

  const pebbles = skills.flatMap((g) => (g.keywords.length ? g.keywords.map((k) => ({ word: k, group: g })) : [{ word: g.name, group: null }]))
  const skillItems = pebbles.map(({ word, group }, i) => ({
    id: `skills-${i}`,
    kind: 'skill',
    label: word,
    title: word,
    sub: group?.name || '',
    beside: group ? group.keywords.filter((k) => k !== word) : [],
    paras: [],
    points: [],
  }))

  const schools = education.map((e, i) => ({
    id: `education-${i}`,
    kind: 'school',
    label: e.institution,
    small: period(e.startDate, e.endDate),
    title: e.institution,
    sub: [e.studyType, e.area].filter(Boolean).join(' in '),
    when: period(e.startDate, e.endDate),
    paras: [],
    points: [],
    link: e.url,
  }))

  const links = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const first = firstSentence(basics.summary)
  const latest = work[0] ? [work[0].position, work[0].name].filter(Boolean).join(', ') : ''
  const sentence = first || basics.label || latest

  const outside = paragraphs(extras.outside)
  const hobbies = interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)).join(', ')
  if (hobbies) outside.push(hobbies)
  const parts = [
    { head: 'Why', paras: paragraphs(extras.why) },
    { head: 'How I work', paras: paragraphs(extras.how) },
    { head: 'Outside work', paras: outside },
    { head: 'Next', paras: paragraphs(extras.next) },
  ].filter((p) => p.paras.length)
  const where = place(basics.location)
  const summary = paragraphs(basics.summary)

  const all = {
    about: (summary.length || parts.length || basics.label || where) && { sub: basics.label, where, paras: summary, parts, items: [] },
    experience: work.length && { items: work.map(job) },
    projects: things.length && { items: things },
    skills: skillItems.length && { items: skillItems, groups: skills },
    education: schools.length && { items: schools },
    contact: links.length && { links, items: [] },
  }
  const wanted = Array.isArray(settings?.sections) ? [...new Set(settings.sections)].filter((k) => ORDER.includes(k)) : ORDER
  const sections = wanted.filter((k) => all[k]).map((k) => ({ id: k, kind: 'heading', title: NAMES[k], label: NAMES[k], ...all[k] }))

  return {
    name: basics.name,
    sentence,
    rtl: isRtl(basics.name),
    sections,
    links: wanted.includes('contact') ? links : [],
    colors,
    onColors: Object.fromEntries(['heading', 'job', 'project', 'skill'].map((k) => [k, inkOn(colors[k], colors.ink)])),
    start: settings?.start === 'tidy' ? 'tidy' : 'drop',
  }
}
