// Turns a résumé into beds. Nothing here draws; it only decides what is planted where.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'more', 'contact']
const ROWS = 8 // rows in a bed
const CLUMPS = 30 // clumps in a herb bed
const VEG = ['tomato', 'cabbage', 'beans', 'squash', 'carrot', 'strawberry', 'beet', 'lettuce']
const BUSH = ['redcurrant', 'goldberry', 'cherry']
const HERB = ['thyme', 'chives', 'sage', 'lavender', 'parsley']

// A marker holds two lines of about fourteen characters. What does not fit is written out in the row's text.
function tooLong(text) {
  let lines = 1
  let room = 14
  for (const word of text.split(/\s+/)) {
    if (word.length > 14) return true
    if (word.length > room) {
      lines++
      room = 14
    }
    room -= word.length + 1
  }
  return lines > 2
}

// a date as a number of years; `fine` says whether it named a month
function when(date) {
  const m = String(date || '').match(/^(\d{4})(?:-(\d{2}))?/)
  return m ? { at: +m[1] + (m[2] ? (+m[2] - 1) / 12 : 0), fine: Boolean(m[2]) } : null
}

// Whole years something lasted, at least one. 0 when the résumé does not say.
export function years(start, end, now) {
  const a = when(start)
  if (!a) return 0
  const b = end ? when(end) : { at: now, fine: true }
  if (!b) return 0
  // "2021 to now" has no month to count from, so it counts whole calendar years
  const span = a.fine && b.fine ? b.at - a.at : Math.floor(b.at) - Math.floor(a.at)
  return Math.min(60, Math.max(1, Math.round(span)))
}

// Splits a list into as few beds as will hold it, as even as they can be.
function split(list, size) {
  const n = Math.ceil(list.length / size)
  const out = []
  for (let i = 0, at = 0; i < n; i++) {
    const take = Math.ceil((list.length - at) / (n - i))
    out.push(list.slice(at, at + take))
    at += take
  }
  return out
}

const COMPASS = { 2: ['north bed', 'south bed'], 3: ['north bed', 'middle bed', 'south bed'] }
const which = (i, n) => (n === 1 ? '' : COMPASS[n]?.[i] || `bed ${i + 1}`)

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
const LETTER = /\p{L}/u
export const isRtl = (text) => {
  const first = [...String(text)].find((c) => LETTER.test(c))
  return Boolean(first && RTL.test(first))
}

// The first sentence, when it is short enough to paint on a sign, and what is left of the text.
function firstSentence(text) {
  const [head = '', ...rest] = paragraphs(text)
  const m = head.match(/^.*?[.!?。！？؟](?=\s|$)/su)
  const line = m ? m[0] : head
  if (!line || line.length > 120) return { line: '', rest: paragraphs(text) }
  const tail = head.slice(line.length).trim()
  return { line, rest: tail ? [tail, ...rest] : rest }
}

export function model(resume, settings, now) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((x) => SECTIONS.includes(x)) : SECTIONS
  const on = (k) => wanted.length === 0 || wanted.includes(k)

  // about: the sign and the note
  const { line, rest } = on('about') ? firstSentence(basics.summary) : { line: '', rest: [] }
  const note = on('about') ? [...rest, ...paragraphs(extras.why), ...paragraphs(extras.how)] : []

  // experience: a row for each job
  const jobs = work.map((w, i) => {
    const mark = w.name || w.position
    const full = tooLong(mark) ? w.name : ''
    return {
      id: `w${i}`,
      crop: VEG[i % VEG.length],
      count: years(w.startDate, w.endDate, now),
      mark,
      sub: period(w.startDate, w.endDate),
      title: w.name ? w.position : '',
      lines: [full, w.summary].filter(Boolean),
      points: w.highlights,
      url: w.url,
    }
  })
  const work_ = on('work')
    ? split(jobs, ROWS).map((rows, i, all) => ({ id: `work${i}`, kind: 'work', name: 'Experience', part: which(i, all.length), rows }))
    : []

  // projects: a bush for each, and three fruits for every result it lists
  const bushes = projects.map((p, i) => ({
    id: `p${i}`,
    crop: BUSH[i % BUSH.length],
    count: 1,
    fruit: Math.min(15, 3 * Math.max(1, p.highlights.length)),
    mark: p.name,
    sub: period(p.startDate, p.endDate),
    title: tooLong(p.name) ? p.name : '',
    lines: [p.description].filter(Boolean),
    points: p.highlights,
    tags: p.keywords,
    url: p.url,
  }))
  const fruit = on('projects')
    ? split(bushes, ROWS).map((rows, i, all) => ({ id: `proj${i}`, kind: 'projects', name: 'Projects', part: which(i, all.length), rows }))
    : []

  // skills: a clump for each. A skill with nothing under it is a clump itself.
  const loose = skills.filter((k) => !k.keywords.length).map((k) => k.name)
  const groups = [
    ...(loose.length ? [{ name: '', clumps: loose }] : []),
    ...skills.filter((k) => k.keywords.length).map((k) => ({ name: k.name, clumps: k.keywords })),
  ].filter((g) => g.clumps.length)
  const herbBeds = []
  let room = 0
  let n = 0
  if (on('skills'))
    for (const g of groups) {
      const crop = HERB[n % HERB.length]
      let left = g.clumps
      let part = 0
      // a group goes whole into the next bed when it would not fit in what is left of this one
      if (left.length > room && left.length <= CLUMPS) room = 0
      while (left.length) {
        if (room === 0) {
          herbBeds.push([])
          room = CLUMPS
        }
        const here = left.slice(0, room)
        herbBeds[herbBeds.length - 1].push({ id: `s${n}-${part}`, crop, name: g.name, clumps: here })
        room -= here.length
        left = left.slice(here.length)
        part++
      }
      n++
    }
  const herbs = herbBeds.map((rows, i, all) => ({ id: `herb${i}`, kind: 'skills', name: 'Skills', part: which(i, all.length), rows }))

  // education: a seed tray for each
  const trays = education.map((e, i) => {
    const degree = [e.studyType, e.area].filter(Boolean).join(', ')
    const mark = e.institution || degree
    return {
      id: `e${i}`,
      crop: 'plug',
      count: years(e.startDate, e.endDate, now),
      mark,
      sub: period(e.startDate, e.endDate),
      title: e.institution ? degree : '',
      lines: tooLong(mark) ? [mark] : [],
      points: [],
      url: e.url,
    }
  })
  const house = on('education') && trays.length ? { id: 'house', kind: 'education', name: 'Education', part: '', rows: trays } : null

  // what a résumé has no part for: a border of marigolds
  const side = extras.sideProject || {}
  const outside = extras.outside || interests.map((x) => x.name).filter(Boolean).join(', ')
  const border = [
    outside && { mark: 'Outside work', lines: paragraphs(outside) },
    extras.next && { mark: 'What’s next', lines: paragraphs(extras.next) },
    (side.name || side.description) && { mark: 'Side project', title: side.name, lines: paragraphs(side.description), url: side.url },
  ]
    .filter(Boolean)
    .map((x, i) => ({ id: `m${i}`, crop: 'marigold', count: 1, sub: '', title: '', points: [], ...x }))
  const more = on('more') && border.length ? { id: 'more', kind: 'more', name: 'And more', part: '', rows: border } : null

  // contact: chalk on the shed door
  const links = on('contact')
    ? [
        basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles
          .filter((p) => p.url)
          .map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []

  const longest = Math.max(1, ...jobs.map((j) => j.count))
  return {
    rtl: isRtl(basics.name),
    name: basics.name,
    label: on('about') ? basics.label : '',
    where: on('about') ? place(basics.location) : '',
    line,
    note,
    work: work_,
    projects: fruit,
    herbs,
    clumps: groups.reduce((sum, g) => sum + g.clumps.length, 0),
    house,
    more,
    links,
    dated: jobs.some((j) => j.count > 0),
    // very long careers are planted closer together, all of them alike, so rows still compare
    dense: longest > 24 ? 3 : longest > 14 ? 2 : longest > 9 ? 1 : 0,
  }
}
