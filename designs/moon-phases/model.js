// Which part of the résumé hangs under which moon. The phases only put the parts in order:
// nothing about a phase says anything about the years or the work listed under it.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const PHASES = [
  'New moon',
  'Waxing crescent',
  'First quarter',
  'Waxing gibbous',
  'Full moon',
  'Waning gibbous',
  'Last quarter',
  'Waning crescent',
]
export const PARTS = ['about', 'education', 'experience', 'projects', 'skills', 'more', 'contact']
export const FIRST = 5 // entries listed before the rest go under "show all"

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const LATIN = /[a-z\u00c0-\u024f]/i

// The first sentence, when it is short enough to stand under the name.
function opening(text) {
  const [first = ''] = paragraphs(text)
  const line = (first.match(/^.*?[.!?。！？؟](?=\s|$|[^\x00-\x7f])/s)?.[0] || first).trim()
  return line.length <= 170 ? line : ''
}

// How many letters wide the name is when it is set on two lines, so that a long one can be set smaller.
const WIDE = /[\u1100-\u11ff\u2e80-\ud7af\uf900-\ufaff\uff00-\uff60]/
function twoLines(name) {
  const wide = (text) => [...text].reduce((n, ch) => n + (WIDE.test(ch) ? 2 : 1), 0)
  const words = name.replace(/([-\u2010])(?=\S)/g, '$1 ').split(/\s+/) // a line may also end at a hyphen
  if (words.length === 1) return Math.ceil(wide(name) / 2)
  return Math.min(...words.slice(1).map((_, i) => Math.max(wide(words.slice(0, i + 1).join(' ')), wide(words.slice(i + 1).join(' ')))))
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => PARTS.includes(k)) : PARTS
  const on = (k) => wanted.includes(k)

  // the line under the name, and whatever it leaves for the new moon to say
  const sentence = opening(basics.summary)
  const line = sentence || basics.label
  const [first = '', ...others] = paragraphs(basics.summary)
  const left = sentence ? first.slice(sentence.length).trim() : first
  const rest = [left, ...others, ...paragraphs(extras.why)].filter(Boolean)
  const about = {
    role: [line === basics.label ? '' : basics.label, place(basics.location)].filter(Boolean).join(', '),
    text: rest,
  }

  const jobs = work.map((w) => ({
    title: w.position || w.name,
    at: w.position ? w.name : '',
    url: w.url,
    when: period(w.startDate, w.endDate),
    text: w.summary,
    points: w.highlights,
  }))
  // newest first in the file, so the earlier half is the end of the list; an odd job goes to the earlier half
  const cut = Math.floor(jobs.length / 2)
  const earlier = jobs.slice(cut)
  const recent = jobs.slice(0, cut)

  const schools = education.map((e) => {
    const degree = [e.studyType, e.area].filter(Boolean).join(', ')
    return {
      title: degree || e.institution,
      at: degree ? e.institution : '',
      url: e.url,
      when: period(e.startDate, e.endDate),
      points: [],
    }
  })

  const made = projects.map((p) => ({
    title: p.name,
    link: p.url,
    when: period(p.startDate, p.endDate || p.startDate), // an open-ended project is not called current
    text: p.description,
    points: p.highlights,
    tags: p.keywords,
  }))

  const side = extras.sideProject
  const more = [
    extras.how && { title: 'How I work', text: extras.how },
    (extras.outside || interests.length > 0) && {
      title: 'Outside work',
      text: extras.outside || interests.map((i) => i.name).join(', '),
    },
    (side?.name || side?.description) && {
      title: side.name || 'On the side',
      kind: side.name ? 'Side project' : '',
      text: side.description,
      link: side.url,
    },
  ].filter(Boolean)

  const links = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles
      .filter((p) => p.url || p.username)
      .map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const chapters = [
    on('about') && (about.role || about.text.length) && { id: 'about', part: 'About', about },
    on('education') && schools.length && { id: 'education', part: 'Education', entries: schools, noun: 'places of study' },
    on('experience') &&
      earlier.length && { id: 'earlier-work', part: recent.length ? 'Earlier work' : 'Work', entries: earlier, noun: 'earlier jobs' },
    on('experience') && recent.length && { id: 'recent-work', part: 'Recent work', entries: recent, noun: 'recent jobs' },
    on('projects') && made.length && { id: 'projects', part: 'Projects', entries: made, noun: 'projects' },
    on('skills') && skills.length && { id: 'skills', part: 'Skills', skills },
    on('more') && more.length && { id: 'more', part: 'More', more },
    on('contact') && (links.length || extras.next) && { id: 'contact', part: 'Contact', next: extras.next, links },
  ].map((c) => c || null)

  const filled = chapters.flatMap((c, i) => (c ? [i] : []))
  const words = `${basics.name} ${basics.label} ${basics.summary}`
  return {
    name: basics.name,
    span: Math.max(1, twoLines(basics.name)),
    line,
    chapters, // eight of them, null where the résumé has nothing
    filled,
    start: filled.length ? filled[0] : 0,
    rtl: RTL.test(basics.name) || (RTL.test(words) && !LATIN.test(basics.name)),
  }
}

// The filled phase nearest to a place along the band.
export const nearest = (filled, p) => filled.reduce((best, i) => (Math.abs(i - p) < Math.abs(best - p) ? i : best), filled[0] ?? 0)

const HEX = /^#[0-9a-f]{6}$/i
export function palette(settings) {
  const base = { sky: '#0b1020', lit: '#e9e4d4', shadow: '#2a3046', text: '#d9dce6', accent: '#d8b86a', quiet: '#7f88a3' }
  for (const k of Object.keys(base)) if (HEX.test(settings?.colors?.[k] || '')) base[k] = settings.colors[k]
  return base
}
