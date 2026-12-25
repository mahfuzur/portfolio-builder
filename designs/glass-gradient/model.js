// Turns a résumé into a stack of sheets, front to back. A part with nothing in it has no sheet.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const COLORS = {
  peach: '#ffc9a8',
  lilac: '#c9b6ff',
  sky: '#a8d8ff',
  glass: '#ffffff',
  ink: '#1d1b2e',
  plum: '#4b3b8f',
}
const TITLES = {
  about: 'About',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
  contact: 'Contact',
}
export const ROWS = 8 // jobs set in full; later ones get a single line
export const TILES = 8 // project tiles before "show all"
const TWO_LINES = 78 // characters that surely fit in the two lines a closed tile shows
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
const WIDE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/

export function palette(settings) {
  const given = settings?.colors || {}
  return Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [`--${k}`, HEX.test(given[k]) ? given[k] : v]))
}

// How much everything drifts: 0 is still, 1 is as designed, 2 is twice as far.
export function drift(settings) {
  const n = settings?.drift
  return typeof n === 'number' && n >= 0 && n <= 2 ? n : 1
}

// Rough width of a word in Outfit, in em.
const em = (word) =>
  [...word].reduce((n, c) => n + (WIDE.test(c) ? 1.02 : /[mwMW]/.test(c) ? 0.88 : /[iljtfr.,'’\-]/.test(c) ? 0.36 : /\p{Lu}/u.test(c) ? 0.72 : 0.59), 0)

// The largest size, in percent of the sheet's width, at which the name takes one line, or two when one would be small.
// `most` caps it, and a line that would come out smaller than `least` is broken in two. A name too long even for that
// is kept at `floor` and takes a third line, as long as its longest word still fits.
export function nameSize(name, { least, most, floor }) {
  const parts = (WIDE.test(name) ? [...name] : name.split(/(?<=-)|\s+/)).filter(Boolean)
  const widths = parts.map((p) => em(p) + (WIDE.test(p) || p.endsWith('-') ? 0 : 0.26))
  const total = widths.reduce((a, b) => a + b, 0)
  const one = 96 / total
  if (one >= least) return Math.min(one, most)
  let half = total
  for (let i = 1, sum = 0; i <= widths.length; i++) {
    sum += widths[i - 1]
    half = Math.min(half, Math.max(sum, total - sum))
  }
  return Math.max(Math.min(floor, 94 / Math.max(...widths)), Math.min(94 / half, most))
}

// The first sentence of a text, and what is left of it.
function lead(text) {
  const [first = '', ...rest] = paragraphs(text)
  const m = first.match(/^[\s\S]{12,200}?[.!?。！？؟](?=\s|$|[\u3000-\u9fff])/)
  if (m) return { sentence: m[0], rest: [first.slice(m[0].length).trim(), ...rest].filter(Boolean) }
  return first.length <= 200 ? { sentence: first, rest } : { sentence: '', rest: [first, ...rest] }
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const { sentence, rest } = lead(basics.summary)
  const side = extras.sideProject || {}
  const where = place(basics.location)

  const tiles = projects.map((p) => ({
    ...p,
    when: period(p.startDate, p.endDate),
    // a tile opens only when there is more to read than its two lines
    more: Boolean(p.highlights.length || p.keywords.length || p.description.length > TWO_LINES),
  }))
  const loose = skills.filter((k) => !k.keywords.length).map((k) => k.name).filter(Boolean)
  const links = [
    basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.filter((p) => p.url).map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const parts = {
    about: {
      kicker: [basics.label, where].filter(Boolean),
      sentence,
      text: [...rest, ...paragraphs(extras.why)],
      notes: [
        ['How I work', extras.how],
        ['Outside work', extras.outside || interests.map((i) => i.name).filter(Boolean).join(', ')],
        ['What comes next', extras.next],
      ].filter(([, text]) => text),
    },
    experience: work.length > 0 && {
      jobs: work.map((w) => ({ ...w, title: w.position || w.name, at: w.position ? w.name : '', when: period(w.startDate, w.endDate) })),
    },
    projects: (tiles.length > 0 || side.name) && { tiles, side: side.name ? side : null },
    skills: skills.length > 0 && {
      groups: [...skills.filter((k) => k.keywords.length), ...(loose.length ? [{ name: '', keywords: loose }] : [])],
    },
    education: education.length > 0 && {
      rows: education.map((e) => {
        const degree = [e.studyType, e.area].filter(Boolean).join(' ')
        return { ...e, title: degree || e.institution, at: degree ? e.institution : '', when: period(e.startDate, e.endDate) }
      }),
    },
    contact: links.length > 0 && { links, where },
  }

  // About is always in front and Contact always at the back; the ones between keep the order of the setting
  const known = Object.keys(TITLES)
  const wanted = Array.isArray(settings?.sections) ? [...new Set(settings.sections)].filter((k) => known.includes(k)) : known
  const between = wanted.filter((k) => k !== 'about' && k !== 'contact')
  const order = ['about', ...between, ...(wanted.includes('contact') ? ['contact'] : [])]
  const sheets = order.filter((k) => parts[k]).map((id) => ({ id, title: TITLES[id], ...parts[id] }))

  const letters = `${basics.name} ${basics.summary}`
  return {
    name: basics.name,
    size: nameSize(basics.name, { least: 11, most: 15, floor: 7.5 }),
    sizePhone: nameSize(basics.name, { least: 17, most: 20, floor: 8 }),
    sheets,
    rtl: RTL.test(basics.name) || (letters.match(new RegExp(RTL, 'g')) || []).length > letters.length / 3,
  }
}

// "#show=skills,projects" -> the sheets that are switched on. Nothing usable means all of them.
export function readCut(hash, ids) {
  const m = String(hash || '').match(/^#show=([\w,%-]+)$/)
  if (!m) return ids
  const asked = decodeURIComponent(m[1]).split(',')
  const on = ids.filter((id) => asked.includes(id))
  if (!on.length) return ids
  return ids.filter((id) => on.includes(id) || id === 'contact')
}

export function writeCut(on, ids) {
  if (on.length === ids.length) return ''
  const named = on.filter((id) => id !== 'contact')
  return `#show=${(named.length ? named : on).join(',')}`
}
