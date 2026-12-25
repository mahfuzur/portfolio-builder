// Turns a résumé into a dive: what hangs in each zone, and at what depth.
import { host, paragraphs, period as years, place, plainUrl } from '../../lib/format'
import { COLORS } from './colour'

const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const HEX = /^#[0-9a-f]{6}$/i
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const LETTER = /\p{L}/u
const WIDE = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60]/

export const LIGHTS = 40 // single lights before each kind becomes a shoal

// "I plant trees. Then I wait." -> ["I plant trees.", "Then I wait."]
function firstSentence(text) {
  const [first = '', ...rest] = paragraphs(text)
  const m = first.match(/^[\s\S]{12,}?(?:[.!?…]["'”’)]*(?=\s+\p{Lu}|\s*$)|[。！？])/u)
  const sentence = m ? m[0] : first
  const left = first.slice(sentence.length).trim()
  return [sentence.replace(/\s+/g, ' '), left ? [left, ...rest] : rest]
}

// about how wide a word is in the title face, in ems
const ems = (word) => [...word].reduce((n, c) => n + (WIDE.test(c) ? 1.02 : c === ' ' ? 0.24 : /[MWmw@]/.test(c) ? 0.92 : /[A-Z]/.test(c) ? 0.7 : /[ijltfI.,'-]/.test(c) ? 0.35 : 0.57), 0)

// n things spread over a zone's metres, rounded to what a gauge would show
const spread = (from, to, n, step) => (i) => Math.round((from + ((to - from) * (i + 0.55)) / (n + 0.1)) / step) * step

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const on = new Set(Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS)
  const has = (k, list) => (on.has(k) ? list : [])
  const rtl = RTL.test([...basics.name].find((c) => LETTER.test(c)) || '')
  const period = (a, b) => (rtl && years(a, b) ? `\u2066${years(a, b)}\u2069` : years(a, b))
  const about = on.has('about')

  const [sentence, more] = about ? firstSentence(basics.summary) : ['', []]
  const words = basics.name.split(/\s+|(?<=-)/).filter(Boolean)
  const width = Math.max(1.2, ems(basics.name))
  const lines = width < 9.5 ? 1 : width < 17 ? 2 : 3
  const narrow = Math.min(4, Math.max(words.length > 1 ? 2 : 1, Math.ceil(width / 7))) // on a phone
  // the longest line, in ems, when the name is set on n of them; with a line for every word, the longest word decides
  const perLine = (n) => (n === 1 ? width : words.length <= n ? 0 : (width * 1.15) / n).toFixed(2)

  const jobDepth = spread(0, 200, work.length, 1)
  const jobs = has('experience', work).map((w, i) => ({
    title: w.position || w.name,
    at: w.position ? w.name : '',
    url: w.url,
    when: period(w.startDate, w.endDate),
    text: paragraphs(w.summary),
    points: w.highlights,
    depth: jobDepth(i),
  }))

  const made = has('projects', projects).map((p) => ({ title: p.name, url: p.url, when: period(p.startDate, p.endDate), text: paragraphs(p.description), points: p.highlights, tags: p.keywords }))
  const side = extras.sideProject
  if (on.has('projects') && side.name) made.push({ title: side.name, url: side.url, when: '', text: paragraphs(side.description), points: [], tags: [], side: true })
  const madeDepth = spread(200, 1000, made.length, 5)
  made.forEach((p, i) => (p.depth = madeDepth(i)))

  // kinds of skill; those with no names under them are lights themselves
  const kinds = []
  const alone = []
  for (const k of has('skills', skills)) {
    if (k.keywords.length) kinds.push({ name: k.name, names: k.keywords })
    else if (k.name) alone.push(k.name)
  }
  if (alone.length) kinds.push({ name: '', names: alone })
  const total = kinds.reduce((n, k) => n + k.names.length, 0)
  const shoals = total > LIGHTS
  for (const k of kinds) k.lights = shoals ? Math.max(2, Math.round((LIGHTS * k.names.length) / total)) : k.names.length

  const eduDepth = spread(4000, 6000, education.length, 50)
  const learned = has('education', education).map((e, i) => {
    const degree = [e.studyType, e.area].filter(Boolean).join(' ')
    return { title: degree || e.institution, at: degree ? e.institution : '', url: e.url, when: period(e.startDate, e.endDate), text: [], points: [], depth: eduDepth(i) }
  })

  const links = !on.has('contact')
    ? []
    : [
        basics.email && { kind: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { kind: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.filter((p) => p.url).map((p) => ({ kind: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ].filter(Boolean)

  const why = about ? paragraphs(extras.why) : []
  const how = about ? paragraphs(extras.how) : []
  const next = about ? paragraphs(extras.next) : []
  const outside = about ? paragraphs(extras.outside) : []
  const likes = about && !outside.length ? interests.map((i) => i.name).filter(Boolean) : []
  const away = outside.length + likes.length > 0

  const zones = [
    { id: 'surface', zone: 'Surface', part: sentence || why.length ? 'About' : '', on: true },
    { id: 'sunlight', zone: 'Sunlight', part: 'Experience', range: '0 to 200 m', on: jobs.length > 0 },
    { id: 'twilight', zone: 'Twilight', part: 'Projects', range: '200 to 1,000 m', on: made.length > 0 },
    { id: 'midnight', zone: 'Midnight', part: kinds.length ? 'Skills' : 'How I work', range: '1,000 to 4,000 m', on: kinds.length + how.length > 0 },
    { id: 'abyss', zone: 'Abyss', part: learned.length ? 'Education' : 'Away from work', range: '4,000 to 6,000 m', on: learned.length > 0 || away },
    { id: 'floor', zone: 'Sea floor', part: links.length ? 'Contact' : next.length ? 'What comes next' : '', range: '6,000 m', on: links.length + next.length > 0 },
  ]

  const colors = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v]))
  const life = typeof settings?.life === 'number' && Number.isFinite(settings.life) ? Math.min(1, Math.max(0, settings.life)) : 1

  return {
    dir: rtl ? 'rtl' : 'ltr',
    name: basics.name,
    // how wide the name is, in ems, so that it can be set as large as the water is wide
    fit: { '--word': Math.max(1.2, ...words.map(ems)).toFixed(2), '--line': perLine(lines), '--line-s': perLine(narrow) },
    short: lines === 1,
    label: basics.label,
    where: place(basics.location),
    sentence,
    more,
    why,
    jobs,
    made,
    kinds,
    shoals,
    how,
    learned,
    outside,
    likes,
    away,
    next,
    links,
    zones,
    colors,
    life,
    metres: settings?.metres !== false,
  }
}
