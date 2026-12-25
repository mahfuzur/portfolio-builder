// Turns a résumé into a wall of sheets. A part with nothing in it prints no sheet.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { balance, em } from './fit'

export const SECTIONS = ['about', 'why', 'work', 'projects', 'skills', 'education', 'outside', 'contact']
const SLOGANS = {
  why: 'Here is why',
  work: 'The work so far',
  projects: 'Things made',
  skills: 'Tools in hand',
  education: 'Learned here',
  outside: 'Off the clock',
  contact: 'Write today',
}
const NAMES = { about: 'About', why: 'Why', work: 'Work', projects: 'Projects', skills: 'Skills', education: 'Education', outside: 'Off the clock', contact: 'Contact' }
const PER_SHEET = { work: 5, projects: 4, skills: 4, education: 3 }
const LOUD_LINKS = 5
const WORDS = 60

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n))
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const clip = (text, n) => (text.length <= n ? text : `${text.slice(0, n).replace(/\s+\S*$/, '')}…`)

// The first sentence, for the caption on the wedge.
function sentence(text) {
  const flat = (paragraphs(text)[0] || '').replace(/\s+/g, ' ')
  const stop = flat.match(/^.{12,}?[.!?。！？](?=\s|$)/u)
  const line = stop ? stop[0] : flat
  return clip(line.replace(/[^\s]{23,}/gu, (w) => `${[...w].slice(0, 20).join('')}…`), 96)
}

// Blocks of text with the first 60 words up front; the remainder waits behind "read on".
function trim(blocks) {
  let left = WORDS
  let more = false
  const out = blocks.filter((b) => b.text).map((b) => {
    const words = b.text.split(/(\s+)/)
    let i = 0
    // a word is counted by its length too, so scripts without spaces are trimmed as well
    while (i < words.length && left > 0) {
      if (words[i].trim()) left -= Math.max(1, Math.round([...words[i]].length / 12))
      i++
    }
    const head = words.slice(0, i).join('')
    const rest = words.slice(i).join('')
    if (rest.trim()) more = true
    return { ...b, head, rest }
  })
  return { blocks: out, more }
}
const paras = (text, lead) => paragraphs(text).map((t, i) => ({ kind: 'p', text: t, lead: i === 0 ? lead : '' }))
const points = (list) => list.map((text) => ({ kind: 'li', text }))

// A name goes one word to a line. A double-barrelled word may break after its hyphen.
function nameLines(name) {
  const words = name.split(/\s+/).filter(Boolean)
  const parts = words.flatMap((w) => (em(w) > 4.6 ? w.match(/[^-‐–]+[-‐–]?/g) || [w] : [w]))
  const use = parts.length <= 4 ? parts : words
  return use.length <= 4 ? use.map((w) => [w]) : balance(use, 4)
}

function sloganLines(text) {
  const words = text.split(/\s+/).filter(Boolean)
  return balance(words, Math.min(words.length, words.length > 5 ? 3 : 2))
}

export function build(resume, settings) {
  const rtl = RTL.test(resume.basics.name)
  // left-to-right scraps on a right-to-left wall ("2 jobs", "2020–now") are kept in one piece
  const keep = (text) => (rtl && text ? `\u2066${text}\u2069` : text)
  const span = (x) => keep(period(x.startDate, x.endDate))
  const nth = (word, i, n) => (n > 1 ? `${word} ${i + 1} of ${n}` : word)
  const { basics, work, projects, skills, education, interests, extras } = resume
  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
  const asked = Array.isArray(settings?.sections) ? settings.sections.filter((x) => SECTIONS.includes(x)) : SECTIONS
  const wanted = [...new Set(asked.includes('about') ? asked : ['about', ...asked])] // the opening sheet always hangs
  const own = settings?.slogans && typeof settings.slogans === 'object' ? settings.slogans : {}
  const slogan = (key) => (typeof own[key] === 'string' && own[key].trim() ? own[key].trim().slice(0, 60) : SLOGANS[key])

  const links = [
    basics.email && { label: 'Email', loud: basics.email, plain: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', loud: plainUrl(basics.url), plain: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), loud: p.network || host(p.url), plain: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  for (const l of links) if (l.loud.length > 30) l.loud = l.label
  const hasContact = wanted.includes('contact') && links.length > 0

  const make = {
    about() {
      const now = work.find((w) => !w.endDate && (w.startDate || work.length === 1))
      const job = now ? [now.position, now.name].filter(Boolean).join(', ') : ''
      const label = basics.label
      const lines = nameLines(basics.name)
      const loudLabel = label && lines.length < 3 && label.length <= 30 ? label : ''
      const caption = sentence(basics.summary) || (loudLabel ? '' : clip(label, 96)) || job
      const where = place(basics.location)
      const text = trim(paras(basics.summary))
      const box = basics.summary || (label && caption !== label) || where ? { tag: where, title: label || job || basics.name, ...text } : null
      return [{ lines, label: loudLabel, caption, cue: 'Scroll', items: box ? [box] : [] }]
    },
    why() {
      const blocks = [...paras(extras.why), ...paras(extras.how, extras.why ? 'How: ' : ''), ...(hasContact ? [] : paras(extras.next, 'Next: '))]
      if (!blocks.length) return []
      return [{ cue: 'The reason', items: [{ tag: extras.why ? 'Why' : extras.how ? 'How' : 'Next', title: '', ...trim(blocks) }] }]
    },
    work() {
      return chunk(work.map((w, i) => ({
        no: i + 1,
        loud: w.position || w.name,
        small: w.position ? w.name : '',
        when: span(w),
        tag: nth('Job', i, work.length),
        title: w.position || w.name,
        meta: [w.position ? w.name : '', span(w)].filter(Boolean).join(' · '),
        href: w.url,
        ...trim([...paras(w.summary), ...points(w.highlights)]),
      })), PER_SHEET.work).map((items) => ({ rows: true, cue: count(work.length, 'job'), items }))
    },
    projects() {
      return chunk(projects.map((p, i) => ({
        no: i + 1,
        loud: p.name,
        when: span(p),
        tag: nth('Made', i, projects.length),
        title: p.name,
        meta: [span(p), ...p.keywords].filter(Boolean).join(' · '),
        href: p.url,
        ...trim([...paras(p.description), ...points(p.highlights)]),
      })), PER_SHEET.projects).map((items) => ({ rows: true, cue: count(projects.length, 'result'), items }))
    },
    skills() {
      const total = skills.reduce((n, g) => n + Math.max(1, g.keywords.length), 0)
      return chunk(skills.map((g, i) => ({
        no: i + 1,
        group: g.keywords.length ? g.name : '',
        words: g.keywords.length ? g.keywords : [g.name],
        loud: g.name,
        tag: nth('Rung', i, skills.length),
        title: g.name,
        ...trim(points(g.keywords)),
      })), PER_SHEET.skills).map((items) => ({ rows: true, cue: count(total, 'tool'), items }))
    },
    education() {
      return chunk(education.map((e, i) => ({
        no: i + 1,
        loud: e.institution,
        small: degree(e),
        when: span(e),
        tag: nth('School', i, education.length),
        title: degree(e) || e.institution,
        meta: [degree(e) ? e.institution : '', span(e)].filter(Boolean).join(' · '),
        href: e.url,
        ...trim([]),
      })), PER_SHEET.education).map((items) => ({ rows: true, cue: count(education.length, 'school'), items }))
    },
    outside() {
      const side = extras.sideProject
      const hobbies = interests.map((x) => (x.keywords.length ? `${x.name} (${x.keywords.join(', ')})` : x.name)).join(', ')
      const life = extras.outside || (hobbies && `${hobbies}.`)
      if (!life && !side.name) return []
      return [{
        cue: 'After hours',
        items: [{
          tag: life ? 'After hours' : 'Side project',
          title: '',
          ...trim([...paras(life), ...(side.name ? [{ kind: 'p', lead: 'On the side: ', text: [side.name, side.description].filter(Boolean).join('. ') }] : [])]),
          href: side.name ? side.url : '',
        }],
      }]
    },
    contact() {
      if (!links.length) return []
      return [{
        rows: true,
        cue: count(links.length, 'way in', 'ways in'),
        links: links.slice(0, LOUD_LINKS),
        items: [{ tag: place(basics.location), title: basics.name, ...trim(paras(extras.next, 'What comes next: ')), addresses: links }],
      }]
    },
  }

  const sheets = wanted.flatMap((key) => {
    const list = make[key]()
    return list.map((sheet, i) => ({
      key,
      id: `${key}-${i + 1}`,
      part: i + 1,
      parts: list.length,
      name: NAMES[key],
      ...(key === 'about' ? {} : { lines: sloganLines(slogan(key)) }),
      ...sheet,
      cue: keep(sheet.cue),
    }))
  })
  return { sheets, rtl }
}
