// Turns a résumé into the things in the room: sheets, bottles, the framed print and the box label.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'
import { JOB_PICTURES, PROJECT_PICTURES, hash, picture } from './pictures'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'contact']
const LINE = 8 // sheets on one cord; there are two cords, and the rest go in the folder
const RTL = /[\u0590-\u08ff\ufb1d-\ufefc]/
const FACE = 40 // words a print carries on its face

const words = (text) => String(text).split(/\s+/).filter(Boolean)
const join = (...parts) => parts.filter(Boolean).join(', ')

// The start of a text for the face: whole sentences, at most forty words. Empty when even the first is longer.
function opening(text) {
  let out = ''
  for (const part of String(text).match(/[^.!?。！？]+[.!?。！？]*["”’)]*\s*/g) || []) {
    if (words(out + part).length > FACE || (out + part).length > 260) break
    out += part
  }
  return out.trim()
}

// How wide a text is, in parts of its height. A to Z are measured from the title face; the rest is close enough.
const CAPS = [47, 51, 45, 51, 40, 40, 50, 54, 27, 40, 49, 37, 69, 54, 52, 49, 52, 52, 46, 42, 53, 46, 72, 45, 46, 42]
const SMALL = [45, 48, 42, 48, 45, 30, 48, 49, 25, 25, 46, 25, 74, 49, 46, 48, 48, 38, 40, 32, 49, 42, 65, 44, 43, 34]
const letter = (c) => {
  const plain = c.normalize('NFD')[0]
  if (/[A-Z]/.test(plain)) return CAPS[plain.charCodeAt(0) - 65]
  if (/[a-z]/.test(plain)) return SMALL[plain.charCodeAt(0) - 97]
  if (/[.,'’]/.test(c)) return 27
  return /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\uffef]/.test(c) ? 100 : 54
}
const wide = (text) => [...text].reduce((n, c) => n + letter(c), 0) / 100

// The largest letters (in percent of the print's width) that set a title in at most `lines` lines.
export function fit(text, { box = 82, most = 15, least = 6.4, lines = 4 } = {}) {
  // a hyphen is a place to break as well
  const list = words(text).flatMap((w) => w.split(/(?<=[-/])(?=\S)/)).map(wide)
  for (let size = most; size > least; size -= 0.4) {
    let rows = 1
    let x = 0
    for (const w of list) {
      const len = w * size
      if (x && x + 0.22 * size + len > box) {
        rows++
        x = 0
      }
      x += (x ? 0.22 * size : 0) + len
      if (len > box) rows = 99
    }
    if (rows <= lines) return Math.round(size * 10) / 10
  }
  return least
}

const spell = (start, end) => {
  const a = Number(year(start))
  if (!a) return 2
  // a job that is still going counts as three years, because the page never asks what year it is now
  const b = Number(year(end)) || a + 3
  return Math.max(1, Math.min(12, b - a))
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const asked = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const show = (k) => asked.includes(k)
  const chosen = settings?.pictures && typeof settings.pictures === 'object' ? settings.pictures : {}
  const pic = (list, name, i, amount) => {
    const kind = list.includes(chosen[name]) ? chosen[name] : list[(i + hash(basics.name)) % list.length]
    return picture(kind, `${name} ${i}`, amount)
  }

  // the name print
  const first = opening(basics.summary)
  const sentence = first.match(/^.+?[.!?。！？](?=\s|$)/)?.[0] || first
  const where = place(basics.location)
  const shout = basics.name.toUpperCase() // the name is set in capitals
  const longName = basics.name.length > 18 || Math.max(...words(shout).map(wide)) > 5
  const dates = [...work, ...education, ...projects].map((x) => Number(year(x.startDate))).filter(Boolean)
  const ends = [...work, ...education, ...projects].map((x) => Number(year(x.endDate))).filter(Boolean)
  const years = dates.length ? Math.max(...dates, ...ends) - Math.min(...dates) + 1 : 6
  const part = (head, text, link) => (text ? [{ head, paras: paragraphs(text), link }] : [])
  const about = show('about')
  const parts = about
    ? [
        ...part('', basics.summary),
        ...part('Why', extras.why),
        ...part('How I work', extras.how),
        ...part('Outside work', extras.outside || interests.map((x) => (x.keywords.length ? `${x.name} (${x.keywords.join(', ')})` : x.name)).join(', ')),
        ...part('What’s next', extras.next),
      ]
    : []
  const name = {
    id: 'name',
    kind: 'name',
    wide: longName,
    title: basics.name,
    size: fit(shout, { most: longName ? 18 : 29, least: 6, lines: longName ? 3 : 4 }),
    label: join(basics.name, basics.label),
    pencil: about && sentence && sentence.length <= 120 ? sentence : basics.label || where,
    sub: join(basics.label, where),
    note: '',
    parts: parts.length === 1 && parts[0].paras.join(' ') === sentence && sentence.length <= 120 ? [] : parts,
    points: [],
    tags: [],
    pic: picture(longName ? 'night-wide' : 'night', basics.name, years),
    photo: basics.image,
  }

  const face = (text, points) => {
    const start = opening(text)
    const whole = paragraphs(text).join(' ').replace(/\s+/g, ' ')
    return { note: start, more: start.replace(/\s+/g, ' ') !== whole || points.length > 0 }
  }
  const jobs = (show('work') ? work : []).map((w, i) => {
    const { note, more } = face(w.summary, w.highlights)
    const title = w.position || w.name
    const sub = w.position ? w.name : ''
    const when = period(w.startDate, w.endDate)
    return {
      id: `job-${i}`,
      kind: 'job',
      title,
      size: fit(title, { most: 14.5 }),
      label: join(title, sub, when),
      pencil: join(sub, when),
      sub,
      when,
      note,
      parts: more ? part('', w.summary) : [],
      points: w.highlights,
      tags: [],
      url: w.url,
      pic: pic(JOB_PICTURES, w.name, i, spell(w.startDate, w.endDate)),
    }
  })
  const things = show('projects') ? projects.map((p) => ({ ...p })) : []
  if (show('projects') && extras.sideProject.name) things.push({ ...extras.sideProject, highlights: [], keywords: [], side: true })
  const cards = things.map((p, i) => {
    const { note, more } = face(p.description, [...p.highlights, ...p.keywords])
    const when = p.side ? 'Side project' : period(p.startDate, p.endDate)
    return {
      id: `project-${i}`,
      kind: 'project',
      wide: true,
      title: p.name,
      size: fit(p.name, { most: 12, least: 5.6, lines: 2 }),
      label: join(p.name, when),
      pencil: when,
      sub: '',
      when,
      note,
      parts: more ? part('', p.description) : [],
      points: p.highlights,
      tags: p.keywords,
      url: p.url,
      pic: pic(PROJECT_PICTURES, p.name, i, p.highlights.length + p.keywords.length),
    }
  })

  // projects are pegged between the jobs
  const mixed = []
  for (let i = 0; i < Math.max(jobs.length, cards.length); i++) mixed.push(...[jobs[i], cards[i]].filter(Boolean))
  const pegged = mixed.slice(0, LINE * 2 - 1)
  const lines = [[name, ...pegged.slice(0, LINE - 1)], pegged.slice(LINE - 1)].filter((l) => l.length)
  const folder = mixed.slice(LINE * 2 - 1)

  const degree = (e) => join(e.studyType, e.area)
  const schools = (show('education') ? education : []).map((e) => ({
    title: degree(e) || e.institution,
    sub: degree(e) ? e.institution : '',
    when: period(e.startDate, e.endDate),
    url: e.url,
  }))

  const contact = show('contact')
    ? [
        basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []

  return {
    name,
    lines,
    folder,
    sheets: [name, ...mixed],
    hasJobs: jobs.length > 0,
    hasCards: cards.length > 0,
    bottles: (show('skills') ? skills : []).filter((k) => k.name),
    schools,
    frame: schools.length ? picture('books', schools[0].title, 4) : '',
    contact,
    dir: RTL.test(basics.name) ? 'rtl' : 'ltr',
  }
}
