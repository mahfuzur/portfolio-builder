// Turns a résumé into a book: sections behind tabs, and in each section the leaves to step through.
// A leaf is one open spread. Whatever is empty in the résumé makes no leaf, and an empty section no tab.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = [
  { id: 'introduction', tab: 'Introduction', short: 'Intro' },
  { id: 'habitats', tab: 'Habitats' },
  { id: 'specimens', tab: 'Specimens' },
  { id: 'marks', tab: 'Marks' },
  { id: 'origins', tab: 'Origins' },
  { id: 'sightings', tab: 'Sightings' },
]
const MARKS = 5 // field marks on one plate
const LIST_FROM = 6 // a section with more plates than this opens on a checklist
export const DOTS = 12 // and with more than this the dots become "Plate 13 of 20"

// ---- time ----
const months = (date, end) => {
  if (!date) return null
  const [y, m] = date.split('-').map(Number)
  return y * 12 + (m ? m - 1 + (end ? 1 : 0) : 0)
}
// how long something lasted, in months. A year alone means "about".
export function lasted(item, now) {
  const from = months(item.startDate)
  const to = item.endDate ? months(item.endDate, true) : item.current ? months(now) : null
  if (from === null || to === null) return null
  const rough = item.startDate.length < 5 || (item.endDate || now).length < 5
  return { months: Math.max(1, rough ? Math.max(12, to - from) : to - from), rough }
}
export function inWords({ months: n, rough }) {
  const y = Math.floor(n / 12)
  const m = n % 12
  const years = y ? `${y} year${y > 1 ? 's' : ''}` : ''
  if (rough) return `about ${years || 'a year'}`
  return [years, m ? `${m} month${m > 1 ? 's' : ''}` : ''].filter(Boolean).join(' ')
}
const UNITS = [
  [1, '1 month'],
  [3, '3 months'],
  [6, '6 months'],
  [12, '1 year'],
  [24, '2 years'],
  [60, '5 years'],
  [120, '10 years'],
]
// the longest round measure that still fits under the plate
export function scaleBar(size, months, most = 124) {
  const per = size / months
  const fits = UNITS.filter(([n]) => n * per <= most)
  const [n, text] = fits[fits.length - 1] || UNITS[0]
  const w = n * per
  return w > most ? null : { w, text }
}
const years = (n) => n / 12
// longer stays grow larger, but a short one can still be seen
export const share = (span) => (span ? 0.64 + 0.36 * Math.min(1, Math.log(1 + years(span.months)) / Math.log(9)) : 0.9)

export function latest(resume) {
  const all = [...resume.work, ...resume.projects, ...resume.education].flatMap((x) => [x.startDate, x.endDate]).filter(Boolean)
  return all.sort().pop() || '2000'
}
const overlap = (a, b) => {
  if (!a.startDate || !b.startDate) return false
  const end = (x) => (x.endDate ? months(x.endDate, true) + (x.endDate.length < 5 ? 11 : 0) : x.current ? Infinity : months(x.startDate) + 12)
  return months(a.startDate) < end(b) && months(b.startDate) < end(a)
}

// ---- how much paper a text takes ----
// Worked out from the letters, not measured, so the pages are made during the build and are the same
// everywhere. If a guess is short, the page simply grows.
const COLUMN = 448
const wide = (text, size) => {
  let n = 0
  for (const c of text) n += /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/.test(c) ? 1 : 0.4
  return n * size
}
const lines = (text, size = 19, column = COLUMN) => Math.max(1, Math.ceil((wide(text, size) * 1.04) / column))
const LINE = 27
const PAGE = 590

// takes as many whole sentences (or words, for a sentence that never ends) as there are lines for
function split(words, room) {
  const text = words.replace(/\s+/g, ' ')
  if (lines(text) <= room) return [text, '']
  for (const pieces of [text.split(/(?<=[.!?])(?=\s)|(?<=[。！？])/u), text.split(/(?=\s)/u), [...text]]) {
    let out = ''
    for (const p of pieces) {
      if (lines(out + p) > room) break
      out += p
    }
    if (out.trim()) return [out.trim(), text.slice(out.length).trim()]
  }
  return [text, '']
}

const blockHeight = (b) => {
  if (b.kind === 'head') return 46
  if (b.kind === 'text') return lines(b.text) * LINE + 12
  if (b.kind === 'point') return lines(b.text, 19, COLUMN - 26) * LINE + 8
  return lines(b.text) * LINE + 60
}
// pours blocks into pages. Only running text is ever broken over two of them.
function pour(blocks, first, rest) {
  const pages = [[]]
  let room = first
  const queue = [...blocks]
  while (queue.length) {
    const b = queue.shift()
    const h = blockHeight(b)
    // a heading never stands alone at the foot of a page
    const need = b.kind === 'head' ? h + Math.min(80, queue.length ? blockHeight(queue[0]) : 0) : h
    if (need <= room) {
      pages[pages.length - 1].push(b)
      room -= h
      continue
    }
    if (b.kind === 'text' && room > LINE * 3) {
      const [now, later] = split(b.text, Math.floor((room - 12) / LINE))
      if (now && later) {
        pages[pages.length - 1].push({ ...b, text: now })
        queue.unshift({ ...b, text: later })
        pages.push([])
        room = rest
        continue
      }
    }
    if (pages[pages.length - 1].length === 0 && pages.length > 1) {
      // longer than a page of its own
      const [now, later] = b.kind === 'text' ? split(b.text, Math.floor(rest / LINE)) : [b.text, '']
      pages[pages.length - 1].push({ ...b, text: now })
      if (later) queue.unshift({ ...b, text: later })
      if (!queue.length) break
    } else queue.unshift(b)
    pages.push([])
    room = rest
  }
  const full = pages.filter((p) => p.length)
  // a line or two left over is not worth a page: the one before it grows a little instead
  if (full.length > 1 && full[full.length - 1].reduce((n, b) => n + blockHeight(b), 0) <= 130) full[full.length - 2].push(...full.pop())
  return full
}
// two pages to a spread
function spreads(pages, base) {
  const out = []
  for (let i = 0; i < pages.length; i += 2) out.push({ ...base, type: 'more', left: pages[i], right: pages[i + 1] || null })
  return out
}

// ---- the notes beside a plate ----
function plate(section, i, item) {
  const { title, text, points } = item
  const marks = points.slice(0, MARKS)
  const extra = points.slice(MARKS)
  const used =
    lines(title, 40, COLUMN * 1.06) * 42 + 30 + (item.where || item.when ? 62 : 0) + (item.seen ? lines(item.seen) * LINE + 34 : 0) + (marks.length ? 44 : 0) + marks.reduce((n, m) => n + lines(m, 19, COLUMN - 46) * LINE + 13, 0)
  const room = Math.max(LINE * 4, PAGE - used)
  const paras = paragraphs(text).map((t) => ({ kind: 'text', text: t }))
  const notes = [...paras]
  const [first, ...others] = notes.length ? pour(notes, room, PAGE) : [[]]
  const after = [...others.flat(), ...(extra.length ? [{ kind: 'head', text: 'Also noted' }, ...extra.map((t) => ({ kind: 'point', text: t }))] : [])]
  const left = PAGE - used - (first || []).reduce((n, b) => n + blockHeight(b), 0)
  return {
    ...item,
    type: 'plate',
    section,
    nth: i + 1,
    key: `${section}-${i + 1}`,
    marks,
    text: first || [],
    more: after.length > 0,
    left,
    after: after.length ? spreads(pour(after, PAGE, PAGE), { section, nth: i + 1, title }) : [],
  }
}

const firstSentence = (text) => (text.match(/^[\s\S]*?[.!?。！？](?=\s|$|[\u2e80-\ua4cf])/u) || [text])[0].trim()
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
export const isRtl = (text) => {
  const letters = [...text].filter((c) => /\p{L}/u.test(c))
  return letters.length > 0 && letters.filter((c) => RTL.test(c)).length > letters.length / 2
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const known = SECTIONS.map((s) => s.id)
  const asked = Array.isArray(settings?.sections) ? settings.sections.filter((id) => known.includes(id)) : known
  const wanted = (id) => id === 'introduction' || asked.includes(id)

  const jobs = work.map((w) => ({
    kind: 'leaf',
    words: [w.position, w.name].filter(Boolean).join(' '),
    title: w.position || w.name,
    where: w.position ? w.name : '',
    url: w.url,
    when: period(w.startDate, w.endDate),
    startDate: w.startDate,
    endDate: w.endDate,
    current: Boolean(w.startDate && !w.endDate),
    text: w.summary,
    points: w.highlights,
    seen: '',
  }))
  const things = projects.map((p) => ({
    kind: 'shell',
    words: p.name,
    title: p.name,
    where: p.url ? plainUrl(p.url) : '',
    url: p.url,
    // a project with no end date may be over: nothing is said about "now"
    when: p.endDate || !p.startDate ? period(p.startDate, p.endDate) : p.startDate.slice(0, 4),
    startDate: p.startDate,
    endDate: p.endDate,
    text: p.description,
    points: p.highlights,
    seen: p.keywords.join(', '),
  }))
  const side = extras.sideProject
  if (side.name) things.push({ kind: 'shell', words: side.name, title: side.name, where: side.url ? plainUrl(side.url) : '', url: side.url, when: '', startDate: '', endDate: '', text: side.description, points: [], seen: '', aside: true })
  const schools = education.map((e) => {
    const degree = [e.studyType, e.area].filter(Boolean).join(' in ')
    return {
      kind: 'seed',
      words: [e.studyType, e.area, e.institution].filter(Boolean).join(' '),
      title: degree || e.institution,
      where: degree ? e.institution : '',
      url: e.url,
      when: e.startDate && !e.endDate ? `since ${e.startDate.slice(0, 4)}` : period(e.startDate, e.endDate),
      startDate: e.startDate,
      endDate: e.endDate,
      text: '',
      points: [],
      seen: '',
    }
  })

  const plates = {
    habitats: jobs.map((x, i) => plate('habitats', i, x)),
    specimens: things.map((x, i) => plate('specimens', i, x)),
    origins: schools.map((x, i) => plate('origins', i, x)),
  }
  const shown = Object.fromEntries(Object.entries(plates).filter(([id, list]) => wanted(id) && list.length))

  // under a plate with paper to spare: what else belongs to the same years, or else what is next to it
  const all = Object.values(shown).flat()
  for (const p of all) {
    if (p.left < 170) continue
    let near = []
    let say = ''
    if (p.section === 'origins') {
      const after = (shown.habitats || []).filter((j) => j.startDate && (p.endDate || p.startDate) && months(j.startDate) >= months(p.endDate || p.startDate))
      near = after.slice(-1)
      say = 'What came next'
    } else {
      near = (shown[p.section === 'habitats' ? 'specimens' : 'habitats'] || []).filter((o) => overlap(p, o))
      say = 'Seen in the same years'
    }
    if (!near.length) {
      const list = shown[p.section]
      near = [list[p.nth - 2], list[p.nth]].filter(Boolean)
      say = 'On the plates nearby'
    }
    if (near.length) p.near = { say, plates: near.slice(0, 2) }
  }

  const section = (id) => {
    const list = shown[id]
    if (!list) return []
    const leaves = list.flatMap((p) => [p, ...p.after.map((a, i) => ({ ...a, key: `${p.key}-more${i ? i + 1 : ''}`, of: p.key }))])
    return list.length > LIST_FROM ? [{ type: 'list', section: id, key: `${id}-list`, plates: list }, ...leaves] : leaves
  }

  // feathers: a family stays on one page while it fits there
  const feathers = []
  if (wanted('marks')) {
    let page = []
    const close = () => {
      if (page.length) feathers.push(page)
      page = []
    }
    for (const s of skills) {
      const words = s.keywords.length ? s.keywords : [s.name]
      if (words.length <= 9 && page.length + words.length > 9) close()
      words.forEach((word) => {
        if (page.length === 9) close()
        page.push({ word, family: s.name, alone: !s.keywords.length })
      })
    }
    close()
  }
  const marks = feathers.map((items, i) => {
    const groups = []
    for (const [n, it] of items.entries()) {
      const g = groups[groups.length - 1]
      if (g && (g.name === it.family || (g.loose && it.alone))) g.items.push([n, it.word])
      else groups.push({ name: it.alone ? '' : it.family, loose: it.alone, items: [[n, it.word]] })
    }
    const named = groups.map((g) => g.name).filter(Boolean)
    const title = named.length === 0 ? 'Feathers' : named.length < 3 ? named.join(' and ') : `${named.slice(0, -1).join(', ')} and ${named[named.length - 1]}`
    return { type: 'feathers', section: 'marks', key: `marks-${i + 1}`, nth: i + 1, items, groups, title }
  })
  if (marks.length > LIST_FROM) marks.unshift({ type: 'list', section: 'marks', key: 'marks-list', plates: [...marks] })

  const contacts = [
    basics.email && { say: 'Email', text: basics.email, url: `mailto:${basics.email}` },
    basics.url && { say: 'Website', text: plainUrl(basics.url), url: basics.url },
    ...basics.profiles.map((p) => ({ say: p.network || host(p.url), text: p.username || plainUrl(p.url), url: p.url })),
  ].filter(Boolean)
  const sightings = wanted('sightings') && contacts.length ? [{ type: 'sightings', section: 'sightings', key: 'sightings-1', nth: 1, contacts, email: basics.email }] : []

  const leaves = { habitats: section('habitats'), specimens: section('specimens'), marks, origins: section('origins'), sightings }

  // the front: one sentence in handwriting, everything else about the person on the pages after it
  const opening = firstSentence(basics.summary)
  const quote = opening.length <= 260 ? opening : ''
  const rest = quote ? basics.summary.slice(basics.summary.indexOf(opening) + opening.length).trim() : basics.summary
  const about = []
  const add = (head, text) => {
    if (!text) return
    if (head) about.push({ kind: 'head', text: head })
    about.push(...paragraphs(text).map((t) => ({ kind: 'text', text: t })))
  }
  add('', rest)
  add('Why', extras.why)
  add('How', extras.how)
  add('Away from the field', extras.outside || interests.map((i) => i.name).join(', '))
  add('Next', extras.next)
  const kinds = {
    leaf: shown.habitats?.[0],
    shell: shown.specimens?.[0],
    feather: feathers[0]?.[0],
    seed: shown.origins?.[0],
  }
  const lead = (work[0] && [work[0].position, work[0].name].filter(Boolean).join(', ')) || ''
  const pages = about.length ? pour(about, PAGE + 40, PAGE) : []
  const front = {
    type: 'front',
    section: 'introduction',
    key: 'introduction-1',
    nth: 1,
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    lead: basics.label ? '' : lead,
    quote,
  }
  const how = { type: 'how', section: 'introduction', key: 'introduction-2', nth: 2, kinds, about: pages[0] || null, title: 'How to use this guide', scaled: all.some((p) => p.startDate && (p.endDate || p.current)), numbered: all.some((p) => p.marks.length) || sightings.length > 0 }
  leaves.introduction = [front, how, ...spreads(pages.slice(1), { section: 'introduction', nth: 2, title: 'The keeper of this guide' }).map((x, i) => ({ ...x, key: `introduction-2-more${i ? i + 1 : ''}`, of: 'introduction-2' }))]

  const order = ['introduction', ...(Array.isArray(settings?.sections) ? [...new Set(asked)].filter((id) => id !== 'introduction') : known.slice(1))]
  const sections = order.map((id) => ({ ...SECTIONS.find((s) => s.id === id), leaves: leaves[id] })).filter((s) => s.leaves.length)
  front.contents = sections.slice(1).map((s) => {
    const n = s.id === 'marks' ? feathers.flat().length : s.leaves.filter((l) => l.type === 'plate').length
    const what = { habitats: ['plate', 'plates'], specimens: ['plate', 'plates'], marks: ['feather', 'feathers'], origins: ['seed', 'seeds'] }[s.id]
    return { id: s.id, tab: s.tab, note: what ? `${n} ${what[n === 1 ? 0 : 1]}` : `${contacts.length} way${contacts.length === 1 ? '' : 's'} to report one` }
  })
  return { sections, rtl: isRtl(basics.name) }
}
