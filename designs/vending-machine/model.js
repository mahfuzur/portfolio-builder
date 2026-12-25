// Turns a résumé into stock for the machine: which items there are, and which slot each one sits in.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

export const MAX_ROWS = 8
export const MIN_SHELVES = 4 // a machine with one row still has shelves under it, with bare spirals
const LETTERS = 'ABCDEFGH'
const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'contact']
const WORDS = {
  about: { row: 'About', one: 'note', many: 'notes' },
  work: { row: 'Jobs', one: 'job', many: 'jobs' },
  projects: { row: 'Projects', one: 'project', many: 'projects' },
  skills: { row: 'Skills', one: 'skill group', many: 'skill groups' },
  education: { row: 'Study', one: 'study', many: 'courses' },
}
// how wide a pack is for its height
const SHAPE = { about: ['box', 1.6], work: ['can', 1.08], projects: ['box', 1], skills: ['packet', 1.2], education: ['carton', 1] }
const BOXES = [0.9, 1.3, 1.08]

// plain colours: the pack, its one stripe, its lettering
export const PAINT = [
  ['#ffd23f', '#ff9f2e', '#101418'],
  ['#2b5bd0', '#173a94', '#ffffff'],
  ['#f4f7ee', '#ef8a80', '#101418'],
  ['#ff8a3d', '#ffd23f', '#2a1000'],
  ['#0d7c72', '#075048', '#ffffff'],
  ['#ffb7c5', '#f4f7ee', '#5c0f25'],
  ['#a8d94f', '#6fae2f', '#13260a'],
]

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const letters = (t) => (t.match(/\p{L}/gu) || []).length
export const isRtl = (t) => (t.match(RTL) || []).length > letters(t) / 2

// the first letter or digit, whatever the script
export const initialOf = (text) => {
  const c = Array.from(String(text || '').normalize('NFC')).find((x) => /[\p{L}\p{N}]/u.test(x))
  return c ? c.toLocaleUpperCase('en') : ''
}

const cut = (text, max) => {
  if (text.length <= max) return text
  const short = text.slice(0, max)
  const space = short.lastIndexOf(' ')
  return `${short.slice(0, space > max * 0.6 ? space : max).replace(/[\s,;:]+$/, '')}…`
}
const sentence = (text) => {
  const first = paragraphs(text)[0] || ''
  return (first.match(/^.*?[.!?。！？؟](?=\s|$)/su) || [first])[0]
}
// "2018 to 2021" for a screen reader
const spokenPeriod = (a, b) => {
  const from = year(a)
  const to = b ? year(b) : from ? 'now' : ''
  return !from ? to : from === to ? from : `${from} to ${to}`
}

// how many em wide a line of Anton capitals is, a little on the safe side
const EM = { I: 0.29, ' ': 0.23, '-': 0.34, "'": 0.24, '.': 0.25, J: 0.38, E: 0.43, F: 0.41, L: 0.41, T: 0.45, M: 0.66, W: 0.75 }
const emOf = (word) => Array.from(word.toUpperCase()).reduce((n, c) => n + (EM[c] ?? (/[\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(c) ? 1.05 : /\p{Script=Latin}|\p{N}/u.test(c) ? 0.515 : /\p{M}/u.test(c) ? 0 : 0.66)), 0)
// The name in em on one line, and on the best two lines.
export function nameWidths(name) {
  const words = name.split(/(?<=-)|\s+/).filter(Boolean)
  const join = (list) => list.reduce((t, w) => (t && !t.endsWith('-') ? `${t} ${w}` : t + w), '')
  let two = { em: emOf(name), lines: [name] }
  for (let i = 1; i < words.length; i++) {
    const lines = [join(words.slice(0, i)), join(words.slice(i))]
    const em = Math.max(...lines.map(emOf))
    if (em < two.em) two = { em, lines }
  }
  return { one: Math.max(1, emOf(name)), two: Math.max(1, two.em), lines: two.lines }
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const where = place(basics.location)
  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' ')

  const side = extras.sideProject.name ? extras.sideProject : null
  const outside = extras.outside || interests.map((i) => i.name).join(', ')
  const about = {
    label: basics.label,
    where,
    text: paragraphs(basics.summary),
    parts: [
      ['Why I do it', extras.why],
      ['How I work', extras.how],
      ['Outside work', outside],
      ['What I want next', extras.next],
    ].filter(([, t]) => t),
    side,
  }
  const hasAbout = Boolean(about.text.length || about.parts.length || side)

  const all = {
    about: hasAbout ? [{ title: basics.name, short: 'About', letter: basics.name, entry: about, said: [] }] : [],
    work: work.map((w) => ({
      title: w.name,
      short: w.name,
      sub: w.position,
      when: period(w.startDate, w.endDate),
      said: [w.position, spokenPeriod(w.startDate, w.endDate)],
      entry: w,
    })),
    projects: projects.map((p) => ({
      title: p.name,
      short: p.name,
      sub: p.keywords[0],
      when: period(p.startDate, p.endDate || (p.startDate && p.startDate)),
      said: [p.startDate || p.endDate ? spokenPeriod(p.startDate, p.endDate || p.startDate) : ''],
      entry: p,
    })),
    skills: skills.map((k) => ({ title: k.name, short: k.name, sub: k.keywords.join(', '), said: [], entry: k })),
    education: education.map((e) => ({
      title: degree(e) || e.institution,
      short: e.area || e.studyType || e.institution,
      sub: degree(e) ? e.institution : '',
      when: year(e.endDate) || year(e.startDate),
      said: [degree(e) ? e.institution : '', year(e.endDate) ? `finished ${year(e.endDate)}` : year(e.startDate) ? `started ${year(e.startDate)}` : ''],
      entry: e,
    })),
  }

  const wanted = Array.isArray(settings?.sections) ? [...new Set(settings.sections)].filter((k) => SECTIONS.includes(k)) : SECTIONS
  const groups = wanted
    .filter((k) => all[k]?.length)
    .map((k, g) => ({
      kind: k,
      word: WORDS[k].row,
      items: all[k].map((x, i) => ({
        ...x,
        id: `${k}-${i + 1}`,
        kind: k,
        pack: SHAPE[k][0],
        ratio: k === 'projects' ? BOXES[i % BOXES.length] : SHAPE[k][1],
        initial: initialOf(x.letter || x.short) || initialOf(WORDS[k].row),
        paint: (g * 3 + i * 2) % PAINT.length,
        stripe: (g + i) % 4,
        said: [k === 'about' ? `note, about ${x.title}` : `${WORDS[k].one}, ${x.title}`, ...x.said].filter(Boolean).join(', '),
      })),
    }))

  const contact = !wanted.includes('contact')
    ? []
    : [
        basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
  contact.forEach((c, i) => {
    c.id = `token-${i}`
    c.initial = initialOf(c.name) || '@'
    c.paint = [0, 2, 3, 6, 5][i % 5]
  })

  // the sticker: one sentence about the person, never made up
  const job = work[0]
  const sub = [basics.label, where].filter(Boolean)
  const note =
    (wanted.includes('about') && (sentence(basics.summary) || sentence(extras.why))) ||
    (wanted.includes('work') && !basics.label && job ? [job.position, job.name].filter(Boolean).join(', ') : '')

  return {
    name: basics.name,
    header: nameWidths(basics.name),
    label: basics.label,
    where,
    sub,
    sticker: cut(note, 150),
    groups,
    contact,
    // scripts Anton does not have are set in Noto Sans, whose lines need more height
    tall: /(?!\p{Script=Latin})\p{L}/u.test(basics.name),
    rtl: isRtl(basics.name + (basics.summary || basics.label)),
  }
}

// Puts the stock on the shelves. `most` is how many slots a row can hold: six, or four on a phone.
export function stock(m, most) {
  const need = m.groups.map((g) => Math.ceil(g.items.length / most))
  while (need.reduce((a, b) => a + b, 0) > MAX_ROWS) need[need.indexOf(Math.max(...need))]--

  const rows = []
  m.groups.forEach((g, n) => {
    const room = need[n] * most
    let items = g.items
    if (items.length > room) {
      const rest = items.slice(room - 1)
      const { many } = WORDS[g.kind]
      items = [
        ...items.slice(0, room - 1),
        {
          id: `${g.kind}-pack`,
          kind: g.kind,
          pack: 'multi',
          ratio: 1.3,
          title: `${rest.length} more ${many}`,
          short: `${rest.length} more`,
          initial: `+${rest.length}`,
          paint: rest[0].paint,
          stripe: 2,
          said: `multipack, ${rest.length} more ${many}`,
          rest,
        },
      ]
    }
    const each = Math.ceil(items.length / need[n])
    const cols = Math.max(3, each)
    for (let r = 0; r < need[n]; r++) {
      const letter = LETTERS[rows.length]
      rows.push({
        letter,
        kind: g.kind,
        word: g.word,
        cols,
        slots: items.slice(r * each, (r + 1) * each).map((item, i) => ({ code: `${letter}${i + 1}`, item, col: i })),
      })
    }
  })
  const shelves = Math.max(MIN_SHELVES, rows.length)
  // the sticker goes on the glass in front of the bare end of the top row, or on the door when that row is full
  const free = rows.length ? rows[0].cols - rows[0].slots.length : 3
  return { rows, shelves, most, free, slots: rows.flatMap((r) => r.slots) }
}
