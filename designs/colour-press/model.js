// Splits a résumé over three printing plates, and works out how large the name can be set.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const INKS = ['blue', 'red', 'green']
// first load and "print all": the name's ink is always the last through the press
export const PRESS_ORDER = ['green', 'red', 'blue']

// which ink prints which part, in the order the parts are read
export const PARTS = {
  about: 'blue',
  experience: 'red',
  projects: 'green',
  skills: 'green',
  education: 'red',
  notes: 'blue',
  contact: 'blue',
}
const SHORT = { about: 'about', experience: 'jobs', projects: 'projects', skills: 'skills', education: 'school', notes: 'notes', contact: 'contact' }
const FULL_JOBS = 10 // earlier ones are set as single lines
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/

// "One. Two." -> ["One.", "Two."]
function cutFirst(text) {
  const [head = '', ...others] = paragraphs(text)
  const hit = head.match(/^[\s\S]+?[.!?؟。！？]+(?=\s|$)|^[\s\S]+?[。！？]/)
  const first = hit ? hit[0].trim() : head
  return [first, [head.slice(hit ? hit[0].length : head.length).trim(), ...others].filter(Boolean)]
}

// roughly how wide a character is in the heavy cut, in ems
function charWidth(c) {
  if (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/.test(c)) return 1
  if (/[\u0300-\u036f\u064b-\u065f]/.test(c)) return 0
  if (/[iljIt.,'’:;!|()-]/.test(c)) return 0.36
  if (/[frs ]/.test(c)) return 0.46
  if (/[mwMW]/.test(c)) return 0.9
  if (/\p{Lu}/u.test(c)) return 0.69
  return 0.6
}
const widthOf = (text) => [...text].reduce((n, c) => n + charWidth(c), 0)

// The name on at most three lines, broken at spaces and after hyphens so that its longest line is as short as it can be.
export function setName(name) {
  const bits = name.trim().split(/(?<=-)(?=\S)|\s+/).filter(Boolean)
  const joins = [] // is there a space between bit i and bit i + 1?
  let at = 0
  const flat = name.trim().replace(/\s+/g, ' ')
  bits.forEach((b, i) => {
    at += b.length
    joins[i] = flat[at] === ' '
    if (joins[i]) at++
  })
  const line = (a, b) => bits.slice(a, b).reduce((t, x, i) => t + x + (joins[a + i] && a + i < b - 1 ? ' ' : ''), '')
  const n = bits.length
  let best = null
  const tryCut = (cuts) => {
    const edge = [0, ...cuts, n]
    const lines = edge.slice(0, -1).map((a, i) => line(a, edge[i + 1]))
    const wide = Math.max(...lines.map(widthOf))
    if (!best || wide < best.wide - 0.01) best = { lines, wide }
  }
  tryCut([])
  for (let i = 1; i < n; i++) {
    tryCut([i])
    for (let j = i + 1; j < n; j++) tryCut([i, j])
  }
  return best
}

export function buildModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : Object.keys(PARTS)

  const where = place(basics.location)
  const [first, rest] = cutFirst(basics.summary)
  const latest = work[0] ? [work[0].position, work[0].name].filter(Boolean).join(', ') : ''
  const opening = first || basics.label || latest
  const about = {
    strip: [opening === basics.label ? '' : basics.label, where].filter(Boolean),
    opening,
    text: [...rest, ...paragraphs(extras.why)],
  }

  const jobs = work.map((w) => ({
    when: period(w.startDate, w.endDate),
    title: w.position || w.name,
    where: w.position ? w.name : '',
    url: w.url,
    text: paragraphs(w.summary),
    points: w.highlights,
  }))

  const blocks = projects.map((p, i) => ({
    no: String(i + 1),
    title: p.name,
    url: p.url,
    text: p.description,
    points: p.highlights,
    foot: [period(p.startDate, p.endDate), ...p.keywords].filter(Boolean),
  }))
  const side = extras.sideProject
  if (side.name || side.description)
    blocks.push({ no: '+', title: side.name || 'On the side', url: side.url, text: side.description, points: [], foot: side.name ? ['On the side'] : [] })

  const words = skills
    .map((k) => (k.keywords.length ? { group: k.name, words: k.keywords } : { group: '', words: [k.name] }))
    .filter((k) => k.words.some(Boolean))

  const schools = education.map((e) => ({
    title: [e.studyType, e.area].filter(Boolean).join(', ') || e.institution,
    where: e.studyType || e.area ? e.institution : '',
    when: period(e.startDate, e.endDate),
    url: e.url,
  }))

  const notes = [
    ['How I work', paragraphs(extras.how)],
    ['Outside work', extras.outside ? paragraphs(extras.outside) : interests.length ? [interests.map((i) => i.name).join(', ')] : []],
    ['What next', paragraphs(extras.next)],
  ].filter(([, t]) => t.length)

  const links = [
    basics.email && ['Email', basics.email, `mailto:${basics.email}`],
    basics.url && ['Website', plainUrl(basics.url), basics.url],
    ...basics.profiles.filter((p) => p.url).map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
  ].filter(Boolean)

  const full = { about: true, experience: jobs.length, projects: blocks.length, skills: words.length, education: schools.length, notes: notes.length, contact: links.length }
  const has = Object.fromEntries(Object.keys(PARTS).map((k) => [k, Boolean(full[k]) && (k === 'about' || wanted.includes(k))]))

  // a plate with nothing on it is never made
  const plates = INKS.filter((ink) => Object.keys(PARTS).some((k) => has[k] && PARTS[k] === ink)).map((ink) => ({
    ink,
    holds: Object.keys(PARTS).filter((k) => has[k] && PARTS[k] === ink).map((k) => SHORT[k]),
  }))

  const asked = settings?.direction
  return {
    name: basics.name,
    set: setName(basics.name),
    rtl: asked === 'rtl' || (asked !== 'ltr' && RTL.test(basics.name)),
    about: has.about && wanted.includes('about') ? about : { ...about, text: [] },
    jobs: jobs.slice(0, FULL_JOBS),
    older: jobs.slice(FULL_JOBS),
    blocks,
    words,
    schools,
    notes,
    links,
    has,
    plates,
  }
}
