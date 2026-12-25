// Turns a résumé into a day: which hours have a chapter, and what each one says.
// Which hour holds which part is only a way of putting the page in order. It says nothing about the person.
import { paragraphs, period, place, plainUrl } from '../../lib/format'

const SECTIONS = ['about', 'education', 'experience', 'projects', 'skills', 'contact']
const HOURS = {
  6: ['6 am', 'Six in the morning'],
  9: ['9 am', 'Nine in the morning'],
  11: ['11 am', 'Eleven in the morning'],
  12: ['Noon', 'Noon'],
  13: ['1 pm', 'One in the afternoon'],
  15: ['3 pm', 'Three in the afternoon'],
  18: ['6 pm', 'Six in the evening'],
  22: ['10 pm', 'Ten at night'],
}
export const TOWERS = 6 // jobs that fit into one noon

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
const LETTER = /\p{L}/u
export const isRtl = (text) => RTL.test([...text].find((c) => LETTER.test(c)) || '')

const WIDE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/
const width = (text) => [...text].reduce((n, c) => n + (WIDE.test(c) ? 1.02 : /[mwMW]/.test(c) ? 0.82 : /[ilj.,'’ \-]/.test(c) ? 0.3 : c !== c.toLowerCase() ? 0.66 : 0.51), 0)

// The largest size at which the name takes three lines at most and no word is broken. One line is worth some size.
export function nameSize(name, room, largest) {
  const words = name.split(/(?<=-)|\s+/).filter(Boolean).map(width)
  const whole = Math.floor(room / (words.reduce((n, w) => n + w, 0) + 0.27 * (words.length - 1)))
  if (whole >= largest * 0.72) return Math.min(whole, largest)
  for (let size = largest; size > 22; size -= 2) {
    let lines = 1
    let line = 0
    let fits = true
    for (const w of words) {
      if (w * size > room) fits = false
      if (line && (line + 0.27 + w) * size > room) {
        lines++
        line = w
      } else line += w + (line ? 0.27 : 0)
    }
    if (fits && lines <= 3) return size
  }
  return 22
}

const segments = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null
const letters = (text) => (segments ? [...segments.segment(text)].map((x) => x.segment) : [...text])

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((x) => SECTIONS.includes(x)) : SECTIONS
  const shows = (key) => wanted.includes(key)

  const text = basics.summary
  const first = text.match(/^[^\n]+?[.!?。！？]+(?=\s|$)/)?.[0] || (/\n/.test(text) ? '' : text)
  const lede = first.length <= 170 ? first : ''
  const stops = []
  const add = (hour, id, title, more) => stops.push({ hour, id, title, short: HOURS[hour][0], spoken: HOURS[hour][1], ...more })

  add(6, 'about', 'About', {
    kind: 'about',
    clouds: [],
    lede: shows('about') ? lede : '',
    text: shows('about') ? [...paragraphs(lede ? text.slice(lede.length) : text), ...paragraphs(extras.why)] : [],
  })

  if (shows('education') && education.length)
    add(9, 'education', 'Education', {
      kind: 'list',
      cloud: 'small',
      items: education.map((e) => {
        const degree = [e.studyType, e.area].filter(Boolean).join(', ')
        return { title: degree || e.institution, by: degree ? e.institution : '', when: period(e.startDate, e.endDate), url: e.url, text: [], points: [], label: e.institution, seed: e.institution, heads: 2 }
      }),
    })

  const jobs = work.map((w) => ({
    title: w.position || w.name,
    by: w.position ? w.name : '',
    when: period(w.startDate, w.endDate),
    url: w.url,
    text: paragraphs(w.summary),
    points: w.highlights,
    label: w.name,
    // one top for each line there is to read, five at most
    heads: Math.min(5, Math.max(1, paragraphs(w.summary).length + w.highlights.length)),
    seed: `${w.name} ${w.position}`,
  }))
  const parts = !shows('experience') || !jobs.length ? [] : jobs.length <= TOWERS ? [jobs] : [0, 1, 2].map((i) => jobs.slice(Math.ceil((i * jobs.length) / 3), Math.ceil(((i + 1) * jobs.length) / 3)))
  parts.forEach((items, i) => {
    const before = parts.slice(0, i).reduce((n, p) => n + p.length, 0)
    add(parts.length > 1 ? [11, 12, 13][i] : 12, i ? `experience-${i + 1}` : 'experience', 'Experience', { kind: 'pick', cloud: 'tower', items, before, total: jobs.length, one: 'job', part: parts.length > 1 ? `, part ${i + 1} of 3` : '' })
  })

  const made = projects.map((p) => ({
    title: p.name,
    by: p.keywords.join(', '),
    when: period(p.startDate, p.endDate),
    url: p.url,
    text: paragraphs(p.description),
    points: p.highlights,
    label: p.name,
    seed: p.name,
  }))
  const side = extras.sideProject
  if (side.name) made.push({ title: side.name, by: 'Side project', when: '', url: side.url, text: paragraphs(side.description), points: [], label: side.name, seed: side.name })
  if (shows('projects') && made.length)
    add(15, 'projects', 'Projects', {
      kind: 'pick',
      cloud: 'row',
      items: made.map((p) => ({ ...p, letters: letters(p.title).slice(0, 32).map((c) => /\S/.test(c)) })),
      before: 0,
      total: made.length,
      one: 'project',
      part: '',
    })

  const how = paragraphs(extras.how)
  if (shows('skills') && (skills.length || how.length))
    add(18, 'skills', 'Skills', {
      kind: 'list',
      cloud: 'streak',
      items: skills.map((k) => ({ title: k.name, by: '', when: '', text: k.keywords.length ? [k.keywords.join(', ')] : [], points: [], label: k.name, seed: k.name, parts: Math.min(6, Math.max(1, k.keywords.length)) })),
      notes: how.length ? [['How I work', how]] : [],
    })

  const links = [
    basics.email && { kind: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { kind: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ kind: p.network, text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  const outside = paragraphs(extras.outside || interests.map((i) => i.name).join(', '))
  const next = paragraphs(extras.next)
  if (shows('contact') && (links.length || outside.length || next.length))
    add(22, 'contact', links.length ? 'Contact' : 'After hours', {
      kind: 'contact',
      clouds: [],
      links,
      notes: [next.length && ['What I want next', next], outside.length && ['Outside work', outside]].filter(Boolean),
    })

  // Where the hours sit on the arc. Every hour of the plain day keeps its place even when nothing happens at it,
  // so the sun always crosses the whole sky; eleven and one are only there when noon is too full.
  const marks = [6, 9, ...(parts.length > 1 ? [11] : []), 12, ...(parts.length > 1 ? [13] : []), 15, 18, 22]
  const at = (hour) => marks.indexOf(hour) / (marks.length - 1)
  for (const s of stops) s.u = at(s.hour)

  return {
    name: basics.name,
    line: [basics.label, place(basics.location)].filter(Boolean),
    rtl: isRtl(basics.name),
    size: { wide: nameSize(basics.name, 536, 92), narrow: nameSize(basics.name, 336, 62) },
    stops,
    marks,
    set: at(18), // the sun goes down here
    step: 1 / (marks.length - 1),
  }
}

// the hour at a place on the arc, from 0 to 1
export function hourAt(marks, u) {
  const x = Math.min(1, Math.max(0, u)) * (marks.length - 1)
  const i = Math.min(marks.length - 2, Math.floor(x))
  return marks[i] + (marks[i + 1] - marks[i]) * (x - i)
}
