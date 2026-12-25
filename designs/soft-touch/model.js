// Turns a résumé and the settings into what stands on the surface. No React and no browser here.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'more', 'contact']
const LABELS = {
  about: 'About',
  work: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
  more: 'More',
  contact: 'Contact',
}
export const ON_FACE = 12 // a longer label moves from the button to beneath it
export const PER_PAGE = { work: 8, projects: 5, links: 4 }

const HEX = /^#[0-9a-f]{6}$/i
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const WIDE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7ff\uf900-\ufaff\uff00-\uff60]/

const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

const DEFAULTS = { surface: '#e6e9ef', light: '#ffffff', shade: '#b9c0cc', text: '#3b4252', quiet: '#5a6275', lamp: '#f08a4b' }

// Only full hex colours count, and words must stay readable on the surface (4.5 to 1).
function palette(given) {
  const c = { ...DEFAULTS }
  for (const k of Object.keys(c)) if (HEX.test(given?.[k] || '')) c[k] = given[k]
  for (const k of ['text', 'quiet']) if (contrast(c[k], c.surface) < 4.5) c[k] = contrast(DEFAULTS[k], c.surface) >= 4.5 ? DEFAULTS[k] : '#1f2430'
  return Object.fromEntries(Object.entries(c).map(([k, v]) => [`--${k}`, v]))
}

// The first sentence goes on the plate when it is short; the rest is what the About button is for.
function opening(summary) {
  const paras = paragraphs(summary)
  if (!paras.length) return { sentence: '', rest: [] }
  const m = paras[0].match(/^(.+?[.!?。！？؟])(?:\s+|(?<=[。！？])|$)/su)
  const first = m ? m[1] : paras[0]
  if ([...first].length > 120) return { sentence: '', rest: paras }
  const left = paras[0].slice(m ? m[0].length : first.length).trim()
  return { sentence: first, rest: [left, ...paras.slice(1)].filter(Boolean) }
}

// How wide the name is, counted in letters: the longest piece that may not break, or the longer half when it takes two
// lines. Alone on its plate it may take three, so there it is only the longest piece.
function nameWidth(name, alone) {
  const w = (t) => [...t].reduce((n, c) => n + (WIDE.test(c) ? 1.75 : 1), 0)
  const longest = Math.max(...name.split(/\s+|(?<=-)/).map(w))
  // greedy: how short a line can be and still give two lines
  const words = name.split(/\s+|(?<=-)/)
  let best = w(name)
  for (let i = 1; i < words.length; i++) best = Math.min(best, Math.max(w(words.slice(0, i).join(' ')), w(words.slice(i).join(' '))))
  return Math.max(longest, alone ? 0 : best, 6)
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const { sentence, rest } = opening(basics.summary)
  const about = [...rest, ...paragraphs(extras.why)]

  const jobs = work.map((w) => ({
    key: w.name,
    title: w.position || w.name,
    sub: w.position ? w.name : '',
    url: w.url,
    when: period(w.startDate, w.endDate),
    text: paragraphs(w.summary),
    points: w.highlights,
  }))
  const tiles = projects.map((p) => ({
    title: p.name,
    url: p.url,
    when: period(p.startDate, p.endDate),
    text: paragraphs(p.description),
    points: p.highlights,
    tags: p.keywords,
  }))
  const side = extras.sideProject
  const hobbies = interests.map((i) => i.name + (i.keywords.length ? ` (${i.keywords.join(', ')})` : ''))
  const more = [
    extras.how && { key: 'How I work', text: paragraphs(extras.how) },
    (extras.outside || hobbies.length > 0) && {
      key: 'Outside work',
      text: paragraphs(extras.outside),
      points: extras.outside ? [] : hobbies,
    },
    extras.next && { key: 'What’s next', text: paragraphs(extras.next) },
    side.name && { key: 'Side project', title: side.name, text: paragraphs(side.description), url: side.url },
  ]
    .filter(Boolean)
    .map((x) => ({ points: [], when: '', sub: '', ...x, title: x.title || x.key }))

  const plates = education.map((e) =>
    [
      ['Studied', [e.studyType, e.area].filter(Boolean).join(', ')],
      ['At', e.institution, e.url],
      ['Years', period(e.startDate, e.endDate)],
    ].filter(([, v]) => v),
  )
  const areas = skills.filter((k) => k.keywords.length)
  const loose = skills.filter((k) => !k.keywords.length).map((k) => k.name)

  const links = [
    basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  // with nothing left for the About button, the plate's sentence is all there is to say
  const has = {
    about: about.length > 0,
    work: jobs.length > 0,
    projects: tiles.length > 0,
    skills: skills.length > 0,
    education: education.length > 0,
    more: more.length > 0,
    contact: links.length > 0,
  }
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const shown = [...new Set(wanted)].filter((k) => SECTIONS.includes(k) && has[k])
  const labels = { ...LABELS }
  for (const k of SECTIONS) {
    const t = settings?.labels?.[k]
    if (typeof t === 'string' && t.trim()) labels[k] = t.trim()
  }

  const all = [basics.name, basics.label, basics.summary, ...work.map((w) => `${w.name} ${w.position}`)].join(' ')
  const rtl = (all.match(RTL) || []).length > (all.match(/\p{L}/gu) || []).length / 2

  const pads = shown.filter((k) => k !== 'contact')
  const many = { work: jobs.length > 1, projects: tiles.length > 1, more: more.length > 1 }

  return {
    // whether anything here can be held at all: the first button is on from the start
    holds: pads.length > 1 || shown.includes('contact') || pads.some((k) => many[k]),
    name: basics.name,
    nameWidth: nameWidth(basics.name, !basics.label && !sentence && !place(basics.location)),
    label: basics.label,
    where: place(basics.location),
    sentence,
    about,
    jobs,
    tiles,
    areas,
    loose,
    plates,
    more,
    links: shown.includes('contact') ? links : [],
    pads,
    labels,
    dir: rtl ? 'rtl' : 'ltr',
    colors: palette(settings?.colors),
    tap: settings?.latch === 'tap',
    sound: settings?.sound === true,
  }
}

// Round buttons stand in two staggered rows, like eggs in a box.
export function rows(pads) {
  const first = pads.length <= 3 ? pads.length : Math.ceil(pads.length / 2)
  return [pads.slice(0, first), pads.slice(first)].filter((r) => r.length)
}

export const chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n))
