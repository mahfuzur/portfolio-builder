// Turns a résumé into the page: an opening, then stones (one verse and one stroke each) with intervals between.
import { period, place, plainUrl, year } from '../../lib/format'
import { setAreas, setName, setText, setTitle } from './verse'

export const PARTS = ['why', 'how', 'work', 'projects', 'skills', 'education', 'outside', 'next', 'contact']
export const WORDS = {
  about: 'About',
  why: 'Why',
  how: 'How',
  work: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
  outside: 'Outside work',
  next: 'Next',
  contact: 'Contact',
  sideProject: 'Side project',
  earlier: 'Earlier',
  more: 'More',
  rest: 'Read the rest',
  email: 'Email',
  website: 'Website',
  write: ['If any of this', 'stayed with you,', 'write to me.'],
  visit: ['If any of this', 'stayed with you,', 'look here next.'],
}
const LINES = 3 // what shows of a verse before its dot is opened
const HALVE = 6 // more verses than this in one part and its intervals halve
const GATHER = 10 // more than this and the oldest share one verse

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const LETTER = /\p{L}/u

const paras = (texts) => texts.flatMap((t) => String(t || '').split(/\n+/)).map((t) => t.trim()).filter(Boolean)

// A title takes the first line (or two, when it is long); the texts fill what is left of three; the rest folds.
function verse(title, texts, keys = []) {
  const head = title ? setTitle(title) : []
  const all = paras(texts)
  if (!all.length && keys.length) {
    const { lines, rest } = setAreas(keys, LINES - head.length)
    return { head, lines, folded: rest.length ? [{ keys: rest }] : [] }
  }
  const [first = '', ...others] = all
  const { lines, rest } = setText(first, LINES - head.length, others.length > 0 || keys.length > 0)
  const folded = [rest, ...others].filter(Boolean).map((text) => ({ text }))
  if (keys.length) folded.push({ keys })
  return { head, lines, folded }
}

const months = (a, b) => {
  const at = (d) => Number(d.slice(0, 4)) * 12 + (Number(d.slice(5, 7)) || 1)
  return a && b ? Math.max(0, at(b) - at(a)) : 0
}

function jobs(work) {
  // how long each job lasted sets the length of its stroke; a current job, whose length is not known, gets the longest
  const spans = work.map((j) => (j.startDate && !j.endDate ? Infinity : months(j.startDate, j.endDate)))
  const longest = Math.max(1, ...spans.filter(Number.isFinite))
  return work.map((j, i) => {
    const when = period(j.startDate, j.endDate)
    const thin = !j.summary && !j.highlights.length
    const v = verse(j.position || j.name, [j.summary, ...j.highlights])
    const byline = j.position ? { text: j.name, url: j.url } : null
    if (thin && byline) v.byline = byline
    return {
      ...v,
      url: j.position ? '' : j.url,
      label: [!thin && byline, when && { text: when, date: true }].filter(Boolean),
      size: Math.min(1, spans[i] / longest) || 0,
      fact: [year(j.startDate)],
      single: { when, text: [j.position, j.name].filter(Boolean).join(', '), url: j.url },
      name: j.position || j.name,
    }
  })
}

const projects = (list) =>
  list.map((p) => {
    const when = period(p.startDate, p.endDate)
    return {
      ...verse(p.name, [p.description, ...p.highlights], p.keywords),
      url: p.url,
      label: when ? [{ text: when, date: true }] : [],
      fact: [year(p.endDate), year(p.startDate)],
      single: { when, text: p.name, url: p.url },
      name: p.name,
    }
  })
const aside = (side, title) => (side.name ? [{ ...verse(side.name, [side.description]), url: side.url, label: [{ text: title }], name: side.name }] : [])

const skills = (list) => {
  const most = Math.max(1, ...list.map((k) => k.keywords.length))
  return list.map((k) => {
    const head = setTitle(k.name)
    const { lines, rest } = setAreas(k.keywords, LINES - head.length)
    return { head, lines, folded: rest.length ? [{ keys: rest }] : [], label: [], size: k.keywords.length / most, name: k.name }
  })
}

const education = (list) =>
  list.map((e) => {
    const when = period(e.startDate, e.endDate)
    const course = [e.studyType, e.area].filter(Boolean)
    const label = [course.length > 0 && { text: e.institution, url: e.url }, when && { text: when, date: true }].filter(Boolean)
    const [title, ...then] = course.length ? course : [e.institution]
    return { head: setTitle(title), lines: then.flatMap(setTitle), folded: [], url: course.length ? '' : e.url, label, fact: [year(e.startDate)], name: title }
  })

// Beyond ten, the oldest become single lines in one verse (two at least); anything more they had to say waits behind its dot.
function gather(stones, title) {
  if (stones.length <= GATHER) return stones
  const kept = Math.min(GATHER, stones.length - 2)
  const old = stones.slice(kept)
  const folded = old.flatMap((o) => {
    const said = [o.lines.join(' '), ...o.folded.map((f) => f.text || f.keys.join(', '))].filter(Boolean)
    return said.length ? [{ name: o.single.text, text: said.join(' ') }] : []
  })
  return [...stones.slice(0, kept), { head: [title], lines: [], folded, label: [], singles: old.map((o) => o.single), name: title }]
}

const STROKES = { why: 'dash', how: 'dash', work: 'upright', projects: 'sweep', skills: 'dot', education: 'hook', outside: 'dash', next: 'dash', contact: 'circle' }

export function initials(name) {
  const parts = name.split(/[\s\-–]+/).filter((p) => LETTER.test(p))
  // a name written without spaces, in a script without capitals, is short enough to stand whole
  if (parts.length === 1 && /[\u2e80-\u9fff\uac00-\ud7af]/.test(name)) return [...parts[0]].slice(0, 4)
  return parts.slice(0, 4).map((p) => p.match(LETTER)[0].toLocaleUpperCase())
}

export function model(resume, settings) {
  const { basics, work, interests, extras } = resume
  const words = { ...WORDS }
  for (const [k, v] of Object.entries(settings?.words || {})) {
    const lines = Array.isArray(WORDS[k])
    if (lines && Array.isArray(v) && v.length && v.every((t) => typeof t === 'string')) words[k] = v
    if (!lines && k in WORDS && typeof v === 'string' && v.trim()) words[k] = v
  }
  const where = place(basics.location)

  // The opening: who they are, over three lines. Without a summary, the profession or the newest job speaks.
  const said = paras([basics.summary])
  const newest = work[0] ? [work[0].position, work[0].name].filter(Boolean).join(', ') : ''
  const opening = verse('', said.length ? said : [basics.label || (work.length > 1 ? newest : '')])
  opening.label = said.length && basics.label ? [{ text: basics.label }] : []

  const links = [
    basics.email && { name: words.email, text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { name: words.website, text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ name: p.network, text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const hobbies = interests.map((i) => i.name)
  const one = (text, keys) => (paras([text]).length ? [{ ...verse('', [text], keys), label: [] }] : [])
  const build = {
    why: () => one(extras.why),
    how: () => one(extras.how),
    work: () => gather(jobs(work), words.earlier),
    projects: () => [...gather(projects(resume.projects), words.more), ...aside(extras.sideProject, words.sideProject)],
    skills: () => skills(resume.skills),
    education: () => education(resume.education),
    outside: () => {
      if (extras.outside) return one(extras.outside, hobbies)
      const { lines, rest } = setAreas(hobbies, LINES)
      return hobbies.length ? [{ head: [], lines, folded: rest.length ? [{ keys: rest }] : [], label: [] }] : []
    },
    next: () => one(extras.next),
    contact: () => (links.length ? [{ head: [], lines: basics.email ? words.write : words.visit, folded: [], label: where ? [{ text: where }] : [], links }] : []),
  }

  const wanted = Array.isArray(settings?.sections) ? settings.sections : PARTS
  const parts = [...new Set(wanted)].filter((k) => PARTS.includes(k)).map((id) => ({ id, title: words[id], stones: build[id]() })).filter((p) => p.stones.length)

  // Years and places for the intervals. A verse with a year of its own is followed by that year;
  // the others are followed, one each, by where and when the rest of it happened.
  const spare = [
    ...[basics.location.city, basics.location.region].filter(Boolean),
    ...resume.projects.filter((p) => p.startDate || p.endDate).map((p) => `${year(p.startDate || p.endDate)}\u2003${p.name}`),
    ...work.filter((j) => j.startDate).map((j) => `${year(j.startDate)}\u2003${j.name}`),
    ...resume.education.filter((e) => e.endDate).map((e) => `${year(e.endDate)}\u2003${e.institution}`),
  ]
  const told = new Set()
  const fact = (own = []) => {
    const t = [...own, ...spare].find((x) => x && !told.has(x)) || ''
    told.add(t)
    return t
  }
  opening.fact = fact()

  // Verses alternate from the first to the last, whatever part they belong to. The opening stands at the end side.
  let side = 'end'
  for (const part of parts) {
    part.half = part.stones.length > HALVE
    part.stones.forEach((stone, i) => {
      side = side === 'end' ? 'start' : 'end'
      stone.side = side
      stone.seed = `${part.id}${i}${stone.name || basics.name}`
      stone.stroke = STROKES[part.id]
      stone.fact = fact(stone.fact)
    })
  }
  if (parts.length) parts.at(-1).stones.at(-1).fact = ''

  const lang = [...basics.name].find((c) => LETTER.test(c)) || ''
  const rtl = settings?.direction === 'rtl' || (settings?.direction !== 'ltr' && RTL.test(lang))
  return { name: setName(basics.name), opening, parts, words, rtl, seal: initials(basics.name) }
}
