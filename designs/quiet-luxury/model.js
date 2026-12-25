// Turns a résumé and the settings into a list of scenes. No drawing and no browser here.
import { paragraphs, period, place } from '../../lib/format'
import { fit } from './fit'
import { KINDS } from './plates'

const COLORS = { field: '#f8f5f0', ink: '#1c1a18', stone: '#b9b0a3', shadow: '#e6e0d6', clay: '#8c6a52' }
const SECTIONS = ['about', 'experience', 'projects', 'skills', 'extras', 'education', 'contact']
export const WORDS = {
  also: 'Also',
  experience: 'Experience',
  projects: 'Projects',
  sideProject: 'Side project',
  skills: 'Skills',
  why: 'Why',
  how: 'How',
  outside: 'Outside',
  education: 'Education',
  next: 'Next',
  contact: 'Contact',
  email: 'Email',
  website: 'Website',
  visit: 'Visit',
  more: 'continue',
  less: 'less',
  scenes: 'Scenes',
}
const MAX_JOBS = 4
const MAX_PROJECTS = 5
const MAX_WORDS = 60 // in one scene, before "continue"
const MAX_PARTS = 4

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const CJK = '\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff'

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)

// a small steady number from a text: the same title always gives the same plate
export function hash(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  h ^= h >>> 15
  h = Math.imul(h, 2246822507)
  return (h ^ (h >>> 13)) >>> 0
}

export function readSettings(settings) {
  const given = isObject(settings) ? settings : {}
  const colors = { ...COLORS }
  if (isObject(given.colors)) {
    for (const k of Object.keys(COLORS)) if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(given.colors[k] || '')) colors[k] = given.colors[k]
  }
  const words = { ...WORDS }
  if (isObject(given.words)) {
    for (const k of Object.keys(WORDS)) if (typeof given.words[k] === 'string' && given.words[k].trim()) words[k] = given.words[k].trim()
  }
  return {
    colors,
    words,
    sections: Array.isArray(given.sections) ? SECTIONS.filter((k) => given.sections.includes(k)) : SECTIONS,
    plates: isObject(given.plates) ? given.plates : {},
    direction: ['ltr', 'rtl'].includes(given.direction) ? given.direction : 'auto',
  }
}

// Whitespace separates most scripts' words; in Chinese, Japanese and Korean two signs count as one word.
const UNIT = new RegExp(`[${CJK}]|[^\\s${CJK}]+\\s*|\\s+`, 'g')
const weight = (unit) => (new RegExp(`[${CJK}]`).test(unit) ? 0.5 : unit.trim() ? 1 : 0)

// Holds a scene to 60 words and four parts. What is over is kept, behind "continue".
function hold(parts) {
  let left = MAX_WORDS
  return parts.map((part, i) => {
    if (i >= MAX_PARTS || left < 1) return { ...part, rest: true }
    const units = part.text.match(UNIT) || []
    const before = left
    let n = 0
    while (n < units.length && left - weight(units[n]) >= 0) left -= weight(units[n++])
    if (n === units.length) return part
    left = 0
    // with enough said already, a part is kept whole for later rather than broken off
    return n && before > MAX_WORDS / 2 ? { ...part, text: units.slice(0, n).join('').trimEnd(), tail: units.slice(n).join('') } : { ...part, rest: true }
  })
}

const texts = (...list) => list.flat().filter(Boolean).map((text) => ({ text }))
const join = (list, by = ', ') => list.filter(Boolean).join(by)

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const { sections, words, plates } = settings
  const shows = (k) => sections.includes(k)
  const scenes = []
  const add = (s) => scenes.push({ parts: [], ...s })

  // the name is always there; "about" only decides whether anything is said beside it
  const about = shows('about')
  const [first = '', ...paras] = paragraphs(basics.summary)
  const sentence = first.match(/^[\s\S]*?[.!?…。！？]+(?=\s|$)|^[\s\S]*?[。！？]/)?.[0] || first
  add({
    kind: 'about',
    id: 'about',
    nav: basics.name,
    title: basics.name,
    label: about ? [basics.label, place(basics.location)].filter(Boolean) : [],
    parts: about ? hold(texts(sentence, first.slice(sentence.length).trim(), paras)) : [],
  })

  const jobs = shows('experience') ? work : []
  for (const [i, w] of jobs.slice(0, MAX_JOBS).entries()) {
    add({
      kind: 'job',
      id: `experience-${i + 1}`,
      nav: w.name,
      title: w.position || w.name,
      label: [w.position && w.name, period(w.startDate, w.endDate)].filter(Boolean),
      parts: hold(texts(w.summary, w.highlights)),
      url: w.url,
      urlName: w.name,
    })
  }

  const side = shows('extras') && extras.sideProject.name ? { ...extras.sideProject, side: true, highlights: [], keywords: [] } : null
  const made = [...(shows('projects') ? projects : []), side].filter(Boolean)
  for (const [i, p] of made.slice(0, MAX_PROJECTS).entries()) {
    add({
      kind: 'project',
      id: `project-${i + 1}`,
      nav: p.name,
      title: p.name,
      label: [p.side && words.sideProject, period(p.startDate, p.endDate)].filter(Boolean),
      // one result line; the others and the keywords wait behind "continue"
      parts: [
        ...hold(texts(p.description, p.highlights[0])),
        ...texts(p.highlights.slice(1), p.keywords.join(', ')).map((x) => ({ ...x, rest: true })),
      ],
      url: p.url,
      urlName: p.name,
    })
  }

  const lists = [
    { name: words.experience, items: jobs.slice(MAX_JOBS).map((w) => ({ text: join([w.position, w.name]), when: period(w.startDate, w.endDate), url: w.url })) },
    { name: words.projects, items: made.slice(MAX_PROJECTS).map((p) => ({ text: p.name, when: period(p.startDate, p.endDate), url: p.url })) },
  ].filter((l) => l.items.length)
  if (lists.length) add({ kind: 'also', id: 'also', title: words.also, lists })

  if (shows('skills') && skills.length)
    add({ kind: 'skills', id: 'skills', title: words.skills, rows: skills.map((k) => ({ name: k.name, words: k.keywords })) })

  if (shows('extras')) {
    const said = [
      [words.why, extras.why],
      [words.how, extras.how],
      [words.outside, extras.outside || interests.map((i) => i.name).join(', ')],
    ].filter(([, t]) => t)
    if (said.length) {
      // the first of them is the headline, the others are named where they begin
      const parts = said.flatMap(([name, t], i) => paragraphs(t).map((text, n) => ({ text, name: i && !n ? name : '' })))
      add({ kind: 'said', id: 'approach', title: said[0][0], parts: hold(parts) })
    }
  }

  if (shows('education') && education.length)
    add({
      kind: 'education',
      id: 'education',
      title: words.education,
      schools: education.map((e) => ({
        title: join([e.studyType, e.area], ' ') || e.institution,
        school: e.studyType || e.area ? e.institution : '',
        when: period(e.startDate, e.endDate),
        url: e.url,
      })),
    })

  const links = [
    basics.email && { text: words.email, note: basics.email, url: `mailto:${basics.email}` },
    basics.url && { text: words.website, url: basics.url },
    ...basics.profiles.map((p) => ({ text: p.network || p.username, note: p.username, url: p.url })),
  ].filter(Boolean)
  const next = shows('extras') ? extras.next : ''
  if ((shows('contact') && links.length) || next)
    add({
      kind: 'contact',
      id: 'contact',
      nav: words.contact,
      title: next || words.contact,
      label: next ? [words.next] : [],
      links: shows('contact') ? links : [],
    })

  // plates: chosen by the title's own number, but no form returns until all have been seen
  let pool = []
  let last = ''
  for (const s of scenes) {
    s.nav = s.nav || s.title
    s.size = fit(s.title, s.kind)
    s.seed = hash(`${s.title} ${s.label?.[0] || ''}`)
    if (['also', 'education', 'contact'].includes(s.kind)) continue
    if (!pool.length) pool = KINDS.filter((k) => k !== last)
    const asked = [plates[s.title], plates[s.nav], plates[s.id]].find((k) => KINDS.includes(k))
    s.plate = asked || pool[s.seed % pool.length]
    pool = pool.filter((k) => k !== s.plate)
    last = s.plate
  }

  const all = [basics.name, basics.summary, ...work.map((w) => w.position + w.name + w.summary), ...projects.map((p) => p.name + p.description)].join('')
  const rtl = (all.match(RTL) || []).length > all.replace(/[^\p{L}]/gu, '').length / 2
  return { scenes, dir: settings.direction === 'auto' ? (rtl ? 'rtl' : 'ltr') : settings.direction }
}
