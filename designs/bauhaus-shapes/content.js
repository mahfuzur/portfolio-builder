// Turns a résumé into shapes. A shape has faces: the things it says, one for each way it can be turned level.
// A face holds what is printed on the shape (`print`) and what its panel says (`head`, `sub`, `blocks`, `list`).
import { host, paragraphs, period as years, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'contact']
const COLOURS = { sheet: '#f0e9d8', red: '#d62828', blue: '#1d4e9e', yellow: '#f2b705', black: '#141414', grey: '#b9b4a6' }
const HEX = /^#[0-9a-f]{6}$/i

const WORDS = 90 // the most a panel says before "read on"
const SIDES = 8 // the most sides the polygon of jobs grows to
const TRIANGLES = 5
const BARS = 5
const LINKS = 6

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
const LETTER = /\p{L}/u
export const dirOf = (text) => {
  const first = [...String(text || '')].find((c) => LETTER.test(c))
  return first ? (RTL.test(first) ? 'rtl' : 'ltr') : undefined
}
// the two years of a period stay on one line
const period = (a, b) => years(a, b).replace('–', '\u2060–\u2060')
const joined = (parts, by = ', ') => parts.filter(Boolean).join(by)
const sentence = (text) => (text.match(/^[\s\S]*?[.!?。！？؟](?=\s|$)/) || [text])[0].trim()

// Splits the running text of one face after WORDS words. `rest` stays in the page behind "read on".
// Scripts written without spaces count two characters to a word.
const TOKEN = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]|[^\s\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]+\s*|\s+/g
function cap(blocks) {
  let left = WORDS
  return blocks.map((b) => {
    if (left <= 0) return { ...b, text: '', rest: b.text }
    let at = 0
    for (const t of b.text.match(TOKEN) || []) {
      if (left <= 0) break
      left -= /[\u3040-\u9fff\uac00-\ud7af]/.test(t[0]) ? 0.5 : t.trim() ? 1 : 0
      at += t.length
    }
    // a handful of words too many is not worth a button
    const over = b.text.slice(at)
    if (over.length < 40) return { ...b, rest: '' }
    return { ...b, text: b.text.slice(0, at).trimEnd(), rest: over.trimStart() }
  })
}
const face = (f) => {
  const blocks = cap([...(f.paras || []).map((text) => ({ kind: 'p', text })), ...(f.points || []).map((text) => ({ kind: 'li', text }))])
  const list = f.list || []
  return { sub: '', href: '', tags: [], ...f, blocks, list, more: blocks.some((b) => b.rest) || list.some((l) => l.text) }
}
const groups = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n))
const degree = (e) => joined([e.studyType, e.area], ' in ')

function about({ basics, extras, interests }) {
  const outside = paragraphs(extras.outside)
  const likes = interests.map((i) => joined([i.name, i.keywords.length ? `(${i.keywords.join(', ')})` : ''], ' '))
  const faces = [
    basics.summary && { print: 'about', head: 'about', sub: joined([basics.label, place(basics.location)]), paras: paragraphs(basics.summary) },
    extras.why && { print: 'why', head: 'why', paras: paragraphs(extras.why) },
    extras.how && { print: 'how', head: 'how', paras: paragraphs(extras.how) },
    (outside.length || likes.length) && { print: 'outside', head: 'outside work', paras: outside, tags: likes },
    extras.next && { print: 'next', head: 'next', paras: paragraphs(extras.next) },
  ].filter(Boolean)
  if (!faces.length) return []
  return [{ id: 'about', kind: 'circle', name: 'about', small: basics.label, faces: faces.map(face) }]
}

function work({ work: jobs }) {
  if (!jobs.length) return []
  const many = jobs.length > SIDES
  const shown = many ? jobs.slice(0, SIDES - 1) : jobs
  const older = jobs.slice(shown.length)
  const faces = shown.map((j) => {
    const when = period(j.startDate, j.endDate)
    return { print: j.position || j.name, under: joined([j.position && j.name, when]), brief: (j.position && j.name) || when, head: j.position || j.name, sub: joined([j.position && j.name, when]), href: j.url, paras: paragraphs(j.summary), points: j.highlights }
  })
  if (many)
    faces.push({
      print: 'earlier',
      under: `${older.length} more`,
      head: 'earlier',
      list: older.map((j) => ({ title: joined([j.position, j.name]), sub: period(j.startDate, j.endDate), href: j.url, text: joined([j.summary, ...j.highlights], ' ') })),
    })
  return [{ id: 'work', kind: 'poly', name: 'work', sides: Math.max(4, faces.length), faces: faces.map(face) }]
}

function projects({ projects: list, extras }) {
  const side = extras.sideProject
  const all = list.map((p) => ({ ...p, when: period(p.startDate, p.endDate) }))
  if (side.name) all.push({ ...side, highlights: [], keywords: [], when: 'on the side' })
  const room = TRIANGLES * 3
  const shown = all.length > room ? all.slice(0, room - 1) : all
  const rest = all.slice(shown.length)
  const faces = shown.map((p) => ({ print: p.name, under: p.when, head: p.name, sub: p.when, href: p.url, paras: paragraphs(p.description), points: p.highlights, tags: p.keywords }))
  if (rest.length) faces.push({ print: 'and more', under: `${rest.length} projects`, head: 'and more', list: rest.map((p) => ({ title: p.name, sub: p.when, href: p.url, text: joined([p.description, ...p.highlights], ' ') })) })
  return groups(faces, 3).map((g, i) => ({
    id: i ? `projects-${i + 1}` : 'projects',
    kind: 'tri',
    name: faces.length > 3 ? (g.length > 1 ? `projects ${i * 3 + 1} to ${i * 3 + g.length}` : `project ${i * 3 + 1}`) : 'projects',
    sides: 3,
    faces: g.map(face),
  }))
}

function skills({ skills: list }) {
  const shown = list.length > BARS ? list.slice(0, BARS - 1) : list
  const rest = list.slice(shown.length)
  const bars = shown.map((k) => ({ print: k.name, head: k.name, list: k.keywords.map((title) => ({ title })) }))
  if (rest.length) bars.push({ print: 'and more', head: 'and more', list: rest.map((k) => ({ title: k.name, sub: k.keywords.join(', ') })) })
  return bars.map((f, i) => ({ id: `skills-${i + 1}`, kind: 'bar', name: `skills: ${f.print}`, faces: [face({ ...f, plain: true })] }))
}

function education({ education: list }) {
  if (!list.length) return []
  const [e] = list
  const only = list.length === 1
  const f = {
    print: e.institution,
    under: period(e.startDate, e.endDate),
    head: only ? e.institution : 'education',
    sub: only ? joined([degree(e), period(e.startDate, e.endDate)]) : '',
    href: only ? e.url : '',
    list: only ? [] : list.map((x) => ({ title: x.institution, sub: joined([degree(x), period(x.startDate, x.endDate)]), href: x.url })),
  }
  return [{ id: 'education', kind: 'half', name: 'education', faces: [face(f)] }]
}

function contact({ basics }) {
  const links = [
    basics.email && { print: 'email', address: basics.email, link: `mailto:${basics.email}` },
    basics.url && { print: 'website', address: plainUrl(basics.url), link: basics.url },
    ...basics.profiles.map((p) => ({ print: p.network || host(p.url), address: p.username || plainUrl(p.url), link: p.url })),
  ].filter(Boolean)
  if (!links.length) return []
  const shown = links.length > LINKS ? links.slice(0, LINKS - 1) : links
  const rest = links.slice(shown.length)
  const faces = shown.map((l) => ({ ...l, head: l.print }))
  if (rest.length) faces.push({ print: 'and more', head: 'and more', list: rest.map((l) => ({ title: l.print, sub: l.address, href: l.link })) })
  return [{ id: 'contact', kind: 'ring', name: 'contact', faces: faces.map(face) }]
}

const MAKE = { about, work, projects, skills, education, contact }

export function model(resume, settings) {
  const { basics } = resume
  const wanted = Array.isArray(settings?.sections) ? SECTIONS.filter((k) => settings.sections.includes(k)) : SECTIONS
  const shapes = wanted.flatMap((k) => MAKE[k](resume).map((s, i) => ({ ...s, section: i || k === 'about' ? '' : k })))
  const colours = Object.fromEntries(Object.entries(COLOURS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k]) ? settings.colors[k] : v]))
  const first = [basics.summary, resume.extras.why, resume.extras.how].flatMap(paragraphs)[0]
  return {
    name: basics.name,
    caption: [basics.label, place(basics.location)].filter(Boolean),
    line: first ? sentence(first) : '',
    rtl: dirOf(basics.name) === 'rtl',
    still: settings?.opening === 'still',
    shapes,
    colours,
  }
}
