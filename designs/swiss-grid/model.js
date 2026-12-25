// Turns a résumé into the numbered page this design sets. No window here: it runs during the build.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const FIGURES = 9 // three rows of three modules; later projects are plain rows

const TITLES = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const two = (n) => String(n).padStart(2, '0')

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
// the direction of the first letter decides, as browsers do for dir="auto"
export const isRtl = (text) => RTL.test((String(text).match(/\p{L}/u) || [''])[0])

// The first sentence, and what is left. A full stop after an initial or a common short form does not end one.
const SHORT = /(?:^|[\s(])(?:\p{Lu}|Dr|Mr|Mrs|Ms|Prof|St|No|Inc|Ltd|Co|vs|approx|e\.g|i\.e|etc)\.$/u
export function firstSentence(text) {
  const ends = /[.!?؟।]+["'”’)]*(?=\s|$)|[。！？]+[”’」』）]*/gu
  let m
  while ((m = ends.exec(text))) {
    const end = m.index + m[0].length
    if (!SHORT.test(text.slice(0, end))) return [text.slice(0, end), text.slice(end).trim()]
  }
  return [text, '']
}

// Joins pieces into one paragraph, closing a piece that has no full stop of its own.
const join = (parts) => {
  const list = parts.filter(Boolean)
  return list.map((t, i) => (i < list.length - 1 && /[\p{L}\p{N})]$/u.test(t) ? `${t}.` : t)).join(' ')
}

// Lists are lower case, but CAD stays CAD and JavaScript stays JavaScript.
const lower = (text) =>
  text
    .split(/(\s+)/)
    .map((w) => ((w.match(/\p{Lu}/gu) || []).length > 1 || /\d/.test(w) ? w : w.toLowerCase()))
    .join('')

// Roughly how wide a word is in bold, in ems. A name steps down until its longest word fits the columns it has.
const em = (word) => {
  let w = 0
  for (const c of word) w += /[ijlI.,'’|]/.test(c) ? 0.31 : /[frt-]/.test(c) ? 0.42 : /[mwMW]/.test(c) ? 0.89 : /\p{Lu}/u.test(c) ? 0.7 : /[\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(c) ? 1 : 0.6
  return w
}
// Ideographs may break anywhere, so each stands alone.
const pieces = (name) => name.split(/\s+|(?<=-)|(?<=[\u2e80-\u9fff])/u).filter(Boolean)
export function nameSteps(name) {
  const longest = Math.max(...pieces(name).map(em))
  return { desk: longest <= 6.5 ? 96 : longest <= 9.8 ? 64 : 44, tablet: longest <= 4.15 ? 64 : 44 }
}

// The empty space Inter Tight Bold leaves before a capital, in ems. Pulling a word back by it
// puts the letter's edge, not its box, on the line of the column.
const BEARINGS = { BDEFHIKLMNPRUÉÈÊËÍÎÏÑÚÜ: 0.047, CGOQÇÓÖÔØ: 0.034, Z: 0.038, ST: 0.021, X: 0.013, AJVWYÅÄÁÀÂ: 0.005 }
export const bearing = (word) => Object.entries(BEARINGS).find(([letters]) => letters.includes(word[0]))?.[1] || 0

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const now = work[0]
  const nowText = now ? [now.position, now.name].filter(Boolean).join(', ') : ''
  const [first, ...later] = paragraphs(basics.summary)
  const [sentence, rest] = firstSentence(first || '')

  // The sentence beside the name: the person's own, or the plainest thing the résumé can say.
  const lead = sentence || basics.label || nowText
  const where = place(basics.location)
  const facts = [
    { head: lead === basics.label ? '' : basics.label, lines: [where] },
    lead === nowText ? {} : { head: now?.position || now?.name, lines: now ? [now.position && now.name, period(now.startDate, now.endDate)] : [] },
  ]
    .map((f) => ({ head: f.head || '', lines: (f.lines || []).filter(Boolean) }))
    .filter((f) => f.head || f.lines.length)

  // the mark keeps a right-to-left sentence right-to-left behind an English word
  const next = extras.next && `${isRtl(extras.next) ? '\u200f' : ''}Next: ${extras.next}`
  const about = [
    join([rest, ...later]),
    join([...paragraphs(extras.why), ...paragraphs(extras.how)]),
    join([...paragraphs(extras.outside || interests.map((i) => i.name).join(', ')), next]),
  ].filter(Boolean)

  const side = extras.sideProject
  const works = projects.map((p) => ({ ...p, when: period(p.startDate, p.endDate) }))
  if (side.name) works.push({ name: side.name, description: side.description, url: side.url, highlights: [], keywords: [], when: '', note: 'Side project' })
  const seen = new Map()
  for (const p of works) {
    // two projects with one name are still two figures
    const n = (seen.get(p.name) || 0) + 1
    seen.set(p.name, n)
    p.seed = n > 1 ? `${p.name} ${n}` : p.name
  }

  const rows = {
    about,
    experience: work.map((w) => ({
      when: period(w.startDate, w.endDate),
      head: w.position || w.name,
      sub: w.position ? w.name : '',
      url: w.url,
      text: paragraphs(w.summary),
      points: w.highlights,
    })),
    projects: works,
    skills: skills.map((k) => ({ name: k.name, list: k.keywords.map(lower) })),
    education: education.map((e) => {
      const degree = [e.studyType, e.area].filter(Boolean).join(' ')
      return { when: period(e.startDate, e.endDate), head: degree || e.institution, sub: degree ? e.institution : '', url: e.url, text: [], points: [] }
    }),
    contact: [
      basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
      basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
      ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
    ].filter(Boolean),
  }

  const wanted = Array.isArray(settings?.sections) ? [...new Set(settings.sections)] : Object.keys(TITLES)
  const sections = wanted
    .filter((id) => Object.hasOwn(TITLES, id) && rows[id].length)
    .map((id, i) => ({ id, no: two(i + 1), title: TITLES[id], rows: rows[id] }))

  return { name: basics.name, rtl: isRtl(basics.name), tall: !/^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\P{L}]+$/u.test(basics.name), steps: nameSteps(basics.name), lead, facts, sections }
}
