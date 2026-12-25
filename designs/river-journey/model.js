// Turns a résumé into the reaches of a river, oldest first. Nothing here reads the clock: a job that has not ended
// runs to the newest date found anywhere in the résumé, so the page is the same on any day it is built.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

const HEX = /^#[0-9a-f]{6}$/i
const COLORS = { land: '#eef0e4', river: '#3d7ea6', deep: '#1f4f6e', bank: '#7d9b6a', sand: '#d8c7a0', ink: '#22302d' }
export const SECTIONS = ['about', 'education', 'experience', 'projects', 'notes', 'skills', 'contact']
const WORDS = {
  spring: 'The spring',
  about: 'About',
  why: 'Why',
  education: 'Education',
  experience: 'Experience',
  projects: 'Projects',
  stream: 'Side stream',
  named: 'Named in the words about {name}.',
  years: 'From the same years as {name}.',
  loose: 'The résumé ties these to no job, so they join here.',
  notes: 'Quiet water',
  how: 'How I work',
  outside: 'Outside work',
  side: 'On the side',
  skills: 'Skills',
  contact: 'Contact',
  next: 'What next',
  email: 'Email',
  website: 'Website',
  now: 'now',
  stages: 'Skip to a bend of the river',
  key: 'The river widens with the years worked, and keeps its width where the résumé gives no dates. Its bends make room for the words. Neither rates anything. The country around it is invented.',
  touch: 'Touch the water.',
}
export const BENDS = 10 // jobs beyond this many share bends, the oldest first
const LOOSE = 4 // projects tied to no job, at most this many to a bend
const FULL = 22 // years at which the channel reaches its full width

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/gu
const count = (text, re) => (text.match(re) || []).length

// Spaced small capitals only suit scripts that have capitals, and that the label face can draw.
export const plain = (text) => /[^\u0000-\u024f\u1e00-\u1eff\u2000-\u214f\s]/u.test(text)

// "I plant trees. Mostly oaks." -> ["I plant trees.", "Mostly oaks."]
function firstSentence(text) {
  const m = text.match(/^[\s\S]*?[.!?\u3002\u061f\u06d4\u0964\uff01\uff1f]+(?=\s|$|[\u3000-\u9fff])/u)
  const first = m ? m[0] : text
  return first.length > 210 ? ['', text] : [first.trim(), text.slice(first.length).trim()]
}

// The longest piece of a name that must stay on one line, in letters: it sets the size of the lettering.
const longest = (name) => Math.max(...name.split(/[\s-]+/).map((w) => [...w].reduce((n, c) => n + (/[\u2e80-\uffdc]/u.test(c) ? 1.9 : 1), 0)), 1)

// A date as a number of years. A date given only as a year is taken as the middle of that year.
const at = (date, end) => {
  if (!date) return null
  const [y, m, d] = String(date).split('-').map(Number)
  return m ? y + (m - 1 + (d ? d / 31 : end ? 1 : 0)) / 12 : y + 0.5
}
// The first and last moment a date can mean: for asking whether two things share any time.
const early = (date) => (/^\d{4}$/.test(date) ? +date : at(date))
const late = (date) => (/^\d{4}$/.test(date) ? +date + 1 : at(date, true))

const fold = (t) => ` ${String(t).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `
const says = (text, name) => {
  const n = fold(name)
  if (n.trim().length < 3) return false
  // scripts written without spaces are looked for inside the text, all others as whole words
  return fold(text).includes(/[\u3040-\u9fff\u0e00-\u0e7f]/u.test(n) ? n.trim() : n)
}

// Oldest first. When any entry has no date the order of the résumé is kept, turned round.
const oldestFirst = (list, date) => {
  const turned = [...list].reverse()
  if (turned.some((x) => date(x) === null)) return turned
  return turned.map((x, i) => [x, i]).sort((a, b) => date(a[0]) - date(b[0]) || a[1] - b[1]).map((x) => x[0])
}
const begun = (x) => at(x.startDate) ?? at(x.endDate, true)

// How many years of work lie before a moment. Two jobs at once count once.
function counter(jobs) {
  const spans = jobs.filter((j) => j.from !== null && j.to !== null && j.to > j.from).map((j) => [j.from, j.to]).sort((a, b) => a[0] - b[0])
  const joined = []
  for (const [a, b] of spans) {
    const last = joined[joined.length - 1]
    if (last && a <= last[1]) last[1] = Math.max(last[1], b)
    else joined.push([a, b])
  }
  return (t) => joined.reduce((n, [a, b]) => n + Math.max(0, Math.min(t, b) - a), 0)
}

// cuts a list into n runs of nearly equal length, the longer ones first
function share(list, n) {
  const out = []
  let i = 0
  for (let k = 0; k < n; k++) {
    const size = Math.floor(list.length / n) + (k < list.length % n ? 1 : 0)
    out.push(list.slice(i, (i += size)))
  }
  return out
}

export function build(resume, settings) {
  const { basics, extras, interests } = resume
  const colors = { ...COLORS }
  for (const [k, v] of Object.entries(settings?.colors || {})) if (k in colors && HEX.test(v)) colors[k] = v.toLowerCase()
  const w = { ...WORDS }
  for (const [k, v] of Object.entries(settings?.words || {})) if (k in w && typeof v === 'string' && v.trim()) w[k] = v.trim()
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)

  const all = [basics.name, basics.label, basics.summary, ...resume.work.map((x) => x.name + x.position)].join(' ')
  const auto = count(all, RTL) * 2 > count(all, /\p{L}/gu) ? 'rtl' : 'ltr'
  const dir = ['ltr', 'rtl'].includes(settings?.direction) ? settings.direction : auto
  const when = (x) => period(x.startDate, x.endDate).replace(/now$/, w.now)

  /* ---------- time ---------- */

  const dates = [...resume.work, ...resume.projects, ...resume.education].flatMap((x) => [at(x.startDate), at(x.endDate, true)]).filter((n) => n !== null)
  const newest = dates.length ? Math.max(...dates) : null
  const jobs = oldestFirst(on('experience') ? resume.work : [], begun).map((x) => ({
    kind: 'job',
    title: x.name,
    position: x.position,
    url: x.url,
    when: when(x),
    text: paragraphs(x.summary),
    points: x.highlights,
    told: [x.summary, ...x.highlights].join(' \n '),
    from: at(x.startDate),
    to: x.endDate ? at(x.endDate, true) : x.startDate ? newest : null,
    a: x.startDate ? early(x.startDate) : x.endDate ? early(x.endDate) : null,
    b: x.endDate ? late(x.endDate) : x.startDate ? newest : null,
    startDate: x.startDate,
    endDate: x.endDate,
    streams: [],
  }))
  const worked = counter(jobs)
  const total = newest === null ? 0 : worked(newest)
  const scale = Math.max(FULL, total)
  let sofar = 0
  for (const j of jobs) {
    // undated, a job claims no time: the river keeps the width it has
    j.f0 = j.from === null ? sofar : Math.max(sofar, worked(j.from) / scale)
    j.f1 = j.to === null ? j.f0 : Math.max(j.f0, worked(j.to) / scale)
    sofar = j.f1
  }

  const schools = oldestFirst(on('education') ? resume.education : [], begun).map((x) => {
    const course = [x.studyType, x.area].filter(Boolean).join(', ')
    return {
      kind: 'school',
      title: x.institution,
      position: course,
      url: x.url,
      when: when(x),
      text: [],
      points: [],
      told: '',
      a: x.startDate ? early(x.startDate) : x.endDate ? early(x.endDate) : null,
      b: x.endDate ? late(x.endDate) : x.startDate ? newest : null,
      streams: [],
    }
  })

  /* ---------- side streams ---------- */

  // A project joins the job whose own words name it; or else the job, or the time of study, it shares most of its
  // years with, and then the page says that it is only that; or else it is tied to nothing and joins lower down.
  const loose = []
  for (const p of oldestFirst(on('projects') ? resume.projects : [], begun)) {
    const stream = { title: p.name, url: p.url, when: when(p), text: paragraphs(p.description), points: p.highlights, tags: p.keywords, claim: null }
    let to = [...jobs].reverse().find((j) => says(j.told, p.name))
    if (to) stream.claim = [w.named, to.title]
    else if (p.startDate || p.endDate) {
      const a = early(p.startDate || p.endDate)
      const b = p.endDate ? late(p.endDate) : Math.max(newest, a)
      let most = 0
      for (const j of [...schools, ...jobs]) {
        if (j.a === null) continue
        const shared = Math.min(b, j.b) - Math.max(a, j.a)
        if (shared > 0.001 && shared >= most) [most, to] = [shared, j]
      }
      if (to) stream.claim = [w.years, to.title]
    }
    if (to) to.streams.push(stream)
    else loose.push(stream)
  }

  /* ---------- the reaches, from source to sea ---------- */

  const [first, rest] = firstSentence(basics.summary)
  const runs = []
  const add = (id, f0, f1, more) => runs.push({ id, f0, f1, ...more })

  const about = on('about') ? paragraphs(rest) : []
  const why = on('about') ? paragraphs(extras.why) : []
  if (about.length || why.length) add('about', 0, 0, { type: 'about', title: w.about, text: about, why })
  if (schools.length) add('education', 0, 0, { type: 'items', title: w.education, items: schools })
  if (jobs.length) {
    share(jobs, Math.min(BENDS, jobs.length)).forEach((items, i) => {
      const last = items[items.length - 1]
      const dated = items.every((x) => x.when)
      add(`bend-${i + 1}`, items[0].f0, last.f1, {
        type: 'items',
        title: i === 0 ? w.experience : '',
        stop: items.map((x) => x.title).join(', '),
        items,
        years: dated ? (items.length > 1 ? period(items[0].startDate || items[0].endDate, last.endDate).replace(/now$/, w.now) : last.when) : '',
      })
    })
  }
  if (loose.length)
    share(loose, Math.ceil(loose.length / LOOSE)).forEach((streams, i) =>
      add(i ? `projects-${i + 1}` : 'projects', sofar, sofar, { type: 'streams', title: i ? '' : w.projects, stop: i ? streams.map((x) => x.title).join(', ') : w.projects, note: i || !jobs.length ? '' : w.loose, streams })
    )
  if (on('notes')) {
    const outside = extras.outside ? paragraphs(extras.outside) : interests.length ? [interests.map((x) => x.name).join(', ')] : []
    const side = extras.sideProject
    const list = [
      [w.how, paragraphs(extras.how)],
      [w.outside, outside],
    ].filter(([, text]) => text.length).map(([title, text]) => ({ title, text }))
    const pond = side.name ? { title: side.name, url: side.url, text: paragraphs(side.description) } : null
    if (list.length || pond) add('notes', sofar, sofar, { type: 'notes', title: w.notes, list, pond })
  }
  const skills = on('skills') ? resume.skills : []

  const contact = on('contact')
    ? [
        basics.email && [w.email, basics.email, `mailto:${basics.email}`],
        basics.url && [w.website, plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
      ].filter(Boolean).map(([label, text, href]) => ({ label, text, href }))
    : []

  const next = on('notes') || on('contact') ? paragraphs(extras.next) : []
  const stops = [
    { id: 'spring', title: w.spring },
    ...runs.map((r) => ({ id: r.id, title: r.stop || r.title })),
    skills.length && { id: 'skills', title: w.skills },
    (contact.length || next.length) && { id: 'contact', title: contact.length ? w.contact : w.next },
  ].filter(Boolean)

  return {
    dir,
    colors,
    words: w,
    seed: all,
    leaf: settings?.leaf !== false,
    spring: { name: basics.name, size: longest(basics.name), long: basics.name.length > 24, label: basics.label, where: place(basics.location), line: on('about') ? first : '' },
    runs,
    f: sofar,
    skills,
    contact,
    next,
    stops,
  }
}
