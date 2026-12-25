// Turns a résumé into finds: what lies in the square, which number its tag carries, and what the register
// says about it. Every word comes from the résumé; the drawings only take their number and order from it.
import { host, paragraphs, period as years, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const TITLES = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const IN_GROUND = 20 // finds of one kind that are buried; the rest lie ready in the tray

// "2016–2021" never breaks over two lines, nor turns round in a right-to-left one
const period = (a, b) => years(a, b) && `\u2066${years(a, b).replace('–', '\u2060–\u2060')}\u2069`

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const isRtl = (text) => {
  const letters = Array.from(text).filter((c) => /\p{L}/u.test(c))
  return letters.length > 0 && letters.filter((c) => RTL.test(c)).length > letters.length / 2
}

// a small repeatable random source: the same résumé always gives the same ground
export function dice(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const firstSentence = (text) => (text.replace(/\s+/g, ' ').trim().match(/^.*?(?:[.!?؟](?=\s|$)|[。！？]|$)/u) || [''])[0]

// Rock Salt only has the letters of western Europe. Anything else is written in the other hand as a whole,
// so that one word is never in two hands.
export const inRockSalt = (text) => /^[\u0020-\u007e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2026]*$/.test(text)

// How wide a line of chalk is, in ems.
const WIDE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/
const chalkWidth = (text, salt) =>
  Array.from(text).reduce((w, c) => {
    if (WIDE.test(c)) return w + 1.05
    if (!salt) return w + (/[ilj.,' ]/.test(c) ? 0.24 : /[mwMW]/.test(c) ? 0.68 : /\p{Lu}/u.test(c) ? 0.58 : 0.45)
    return w + (/[ilj.,'\- ]/.test(c) ? 0.46 : /[mwMW]/.test(c) ? 1.12 : /\p{Lu}/u.test(c) ? 0.98 : 0.76)
  }, 0)

// The name on at most three lines, broken where the longest line is shortest. Each choice is kept, and the
// slate takes the one that can be written largest.
function nameLines(name) {
  const salt = inRockSalt(name)
  const bits = name.split(/(?<=-)|\s+/).filter(Boolean)
  const join = (list) => list.reduce((t, b) => (t && !t.endsWith('-') ? `${t} ${b}` : t + b), '')
  const best = { 1: [join(bits)] }
  const width = (lines) => Math.max(...lines.map((l) => chalkWidth(l, salt)))
  for (let i = 1; i < bits.length; i++) {
    const two = [join(bits.slice(0, i)), join(bits.slice(i))]
    if (!best[2] || width(two) < width(best[2])) best[2] = two
    for (let j = i + 1; j < bits.length; j++) {
      const three = [join(bits.slice(0, i)), join(bits.slice(i, j)), join(bits.slice(j))]
      if (!best[3] || width(three) < width(best[3])) best[3] = three
    }
  }
  return { salt, options: Object.values(best).map((lines) => ({ lines, width: width(lines) })) }
}

const months = (date, end) => (date ? Number(date.slice(0, 4)) * 12 + (date.length > 4 ? Number(date.slice(5, 7)) - 1 : end ? 11 : 0) : null)
const names = (text, name) => {
  const w = name.trim().toLowerCase()
  if (Array.from(w).length < 3) return false
  return new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u').test(text.toLowerCase())
}

// Which bone a project lies beside: the job that names it or is named by it, or else the job that shares the
// most months with it. The register says which of the two it was, and nothing more.
function beside(project, work) {
  const words = [project.description, ...project.highlights].join(' ')
  const named = work.findIndex((w) => names([w.summary, ...w.highlights].join(' '), project.name) || names(words, w.name))
  if (named >= 0) return { job: named, why: 'named' }
  const a = months(project.startDate) ?? months(project.endDate)
  const b = months(project.endDate, true) ?? (project.startDate ? months(project.startDate, true) : null)
  if (a === null) return null
  let job = -1
  let most = 0
  work.forEach((w, i) => {
    if (!w.startDate) return
    const shared = Math.min(b, w.endDate ? months(w.endDate, true) : Infinity) - Math.max(a, months(w.startDate)) + 1
    if (shared > most) [most, job] = [shared, i]
  })
  return job < 0 ? null : { job, why: 'dates' }
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const on = (k) => wanted.includes(k)
  const finds = []
  const add = (find) => {
    finds.push({ ...find, id: finds.length, n: finds.length + 1 })
    return finds.length - 1
  }
  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
  const where = place(basics.location)
  const outside = extras.outside
    ? paragraphs(extras.outside)
    : interests.length
      ? [interests.map((x) => [x.name, x.keywords.length && `(${x.keywords.join(', ')})`].filter(Boolean).join(' ')).join(', ')]
      : []

  const about = [
    { text: paragraphs(basics.summary) },
    { head: 'Why', text: paragraphs(extras.why) },
    { head: 'How I work', text: paragraphs(extras.how) },
    { head: 'Away from work', text: outside },
    { head: 'Next', text: paragraphs(extras.next) },
  ].filter((x) => x.text.length)
  if (on('about') && about.length)
    add({ section: 'about', kind: 'coil', remains: 'small shell', title: basics.label || basics.name, sub: where, parts: about, points: [], clean: true })

  const jobIds = []
  if (on('experience'))
    work.forEach((w, i) => {
      jobIds.push(
        add({
          section: 'experience',
          kind: work.length === 1 ? 'longbone' : 'vertebra',
          remains: work.length === 1 ? 'long bone' : i === 0 ? 'vertebra at the head' : i === work.length - 1 ? 'last vertebra' : 'vertebra',
          order: i,
          title: w.position || w.name,
          sub: [w.position && w.name, period(w.startDate, w.endDate)].filter(Boolean).join(', '),
          url: w.url,
          parts: w.summary ? [{ text: paragraphs(w.summary) }] : [],
          points: w.highlights,
          ribs: Math.min(4, w.highlights.length),
          tray: i >= IN_GROUND,
        })
      )
    })

  if (on('projects')) {
    const kinds = ['ribbed', 'frond', 'turret', 'leaf']
    projects.forEach((p, i) => {
      const near = on('experience') ? beside(p, work) : null
      add({
        section: 'projects',
        kind: kinds[i % 4],
        remains: i % 2 ? 'leaf print' : 'shell',
        order: i,
        title: p.name,
        sub: period(p.startDate, p.endDate),
        url: p.url,
        parts: p.description ? [{ text: paragraphs(p.description) }] : [],
        points: p.highlights,
        words: p.keywords,
        beside: near && { find: jobIds[near.job], why: near.why },
        tray: i >= IN_GROUND,
      })
    })
    const side = extras.sideProject
    if (side.name)
      add({
        section: 'projects',
        kind: kinds[projects.length % 4],
        remains: projects.length % 2 ? 'leaf print' : 'shell',
        order: projects.length,
        title: side.name,
        sub: 'Side project',
        url: side.url,
        parts: side.description ? [{ text: paragraphs(side.description) }] : [],
        points: [],
        tray: projects.length >= IN_GROUND,
      })
  }

  const small = ['cockle', 'coil', 'turret', 'limpet', 'ribbed']
  const groups = []
  if (on('skills')) {
    let i = 0
    const loose = skills.filter((g) => !g.keywords.length).map((g) => g.name)
    const sets = [...skills.filter((g) => g.keywords.length).map((g) => ({ name: g.name, words: g.keywords })), ...(loose.length ? [{ name: '', words: loose }] : [])]
    sets.forEach((g, gi) => {
      groups.push({
        name: g.name,
        finds: g.words.map((word) =>
          add({ section: 'skills', kind: small[gi % small.length], remains: 'small shell', order: i, title: word, sub: g.name, parts: [], points: [], group: gi, small: true, tray: i++ >= IN_GROUND })
        ),
      })
    })
  }

  if (on('education'))
    education.forEach((e, i) =>
      add({
        section: 'education',
        kind: 'footprint',
        remains: 'footprint',
        order: i,
        title: degree(e) || e.institution,
        sub: [degree(e) && e.institution, period(e.startDate, e.endDate)].filter(Boolean).join(', '),
        url: e.url,
        parts: [],
        points: [],
        tray: i >= IN_GROUND,
      })
    )

  const links = on('contact')
    ? [
        basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []

  const sections = SECTIONS.map((key) => ({ key, title: TITLES[key], finds: finds.filter((f) => f.section === key) })).filter((x) => x.finds.length)
  const opening = firstSentence(basics.summary)
  const direction = settings?.direction
  return {
    name: basics.name,
    chalk: nameLines(basics.name),
    label: basics.label,
    where,
    line: (on('about') && opening) || basics.label || where,
    finds,
    sections,
    groups,
    links,
    rtl: direction === 'rtl' || (direction !== 'ltr' && isRtl(basics.name)),
    seed: basics.name,
  }
}
