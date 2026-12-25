// Turns a résumé into channels, programmes and cards. No drawing here, and no browser.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const STOPS = 12 // the knob takes no more than this
const CARDS = 8 // cards in one programme, its title card included
const WORDS = 24 // words on one card
const LETTERS = 170 // and letters, for long words and scripts written without spaces
const LABELS = 6 // names round one diagram
const LINES = 4 // links in one address
const FRONTS = 6 // buildings to choose from, in objects.jsx

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'talk', 'contact']
export const EMBLEMS = ['initials', 'cup', 'bird', 'leaf', 'key', 'kite', 'house']

const TITLES = {
  about: 'Test Card',
  work: 'The Work Report',
  projects: 'On the Stand',
  skills: 'Lesson Hour',
  education: 'The Long Reel',
  talk: 'A Chair Each',
  contact: 'Closedown',
}
const PLAIN = {
  about: 'About',
  work: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
  talk: 'In conversation',
  contact: 'Contact',
}
const COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
export const inWords = (n) => COUNT[n] || String(n)

const WIDE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u
const JOINED = /[\p{Script=Arabic}\p{Script=Syriac}]/u

// ---- captions ----

const tokens = (text) => text.split(/\s+/).filter(Boolean)
// a very long word counts as several, and so does a run of letters written without spaces
const heft = (token) => (WIDE.test(token) ? Math.ceil([...token].length / 2) : Math.max(1, Math.ceil(token.length / 14)))
const words = (text) => tokens(text).reduce((n, t) => n + heft(t), 0)
const fits = (text) => words(text) <= WORDS && text.length <= LETTERS
const sentences = (text) =>
  text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?؟।]["'”’)]*)\s+|(?<=[。！？])/u)
    .map((t) => t.trim())
    .filter(Boolean)

// One sentence too long for a card: cut into even pieces, at a comma where one is near.
function cut(sentence) {
  const spaced = !WIDE.test(sentence) || tokens(sentence).length > 6
  const units = spaced ? tokens(sentence) : [...sentence]
  const glue = spaced ? ' ' : ''
  const size = spaced ? heft : () => 0.5
  const total = units.reduce((n, u) => n + size(u), 0)
  const pieces = Math.max(2, Math.ceil(total / (WORDS - 4)), Math.ceil(sentence.length / (LETTERS - 30)))
  const each = total / pieces
  const out = []
  let line = []
  let weight = 0
  units.forEach((u, i) => {
    const next = [...line, u].join(glue)
    if (line.length && !fits(next)) {
      out.push(line.join(glue))
      line = []
      weight = 0
    }
    line.push(u)
    weight += size(u)
    const pause = /[,;:،、，；]$/.test(u)
    const weak = spaced && u.length < 4 // a line does not end on "a" or "the"
    if (i < units.length - 1 && ((pause && weight >= each - 5) || (!weak && weight >= each) || weight >= each + 3)) {
      out.push(line.join(glue))
      line = []
      weight = 0
    }
  })
  if (line.length) out.push(line.join(glue))
  return out.map((t, i) => (i < out.length - 1 ? t + (spaced ? CUT : CUT + CUT) : t))
}

// A sentence cut in two carries an invisible mark where it was cut, so that print can mend it.
const CUT = '\u2060'
export function mend(texts) {
  const out = []
  let open = ''
  for (const t of texts) {
    const text = open + t.replace(/\u2060/g, '')
    open = t.endsWith(CUT) ? text + (t.endsWith(CUT + CUT) ? '' : ' ') : ''
    if (!open) out.push(text)
  }
  if (open) out.push(open.trim())
  return out
}

// A text as captions of 24 words at most, whole sentences kept together where they fit.
export function captions(text) {
  const out = []
  for (const p of paragraphs(text)) {
    let line = ''
    for (const piece of sentences(p).flatMap((x) => (fits(x) ? [x] : cut(x)))) {
      const next = line ? `${line} ${piece}` : piece
      if (line && !fits(next)) {
        out.push(line)
        line = piece
      } else line = next
    }
    if (line) out.push(line)
  }
  return out
}

// Several short texts, each its own line, shared out over cards.
function lines(texts) {
  const out = []
  for (const t of texts.flatMap(captions)) {
    const last = out[out.length - 1]
    if (last && fits([...last, t].join(' '))) last.push(t)
    else out.push([t])
  }
  return out
}

// ---- names ----

export function initials(name) {
  const parts = tokens(name.replace(/["“”().,]/g, ' '))
  const first = (w) => {
    const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter().segment(w)].map((x) => x.segment) : [...w]
    return seg.find((c) => /[\p{L}\p{N}]/u.test(c)) || ''
  }
  const picked = parts.length > 1 ? [first(parts[0]), first(parts[parts.length - 1])] : [first(parts[0] || '')]
  const text = picked.filter(Boolean).map((c) => c.toLocaleUpperCase('en'))
  return JOINED.test(text.join('')) ? text.slice(0, 1).join('') : text.join('')
}

// a number from a text, always the same one: it picks a drawing
export function seed(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return (h >>> 0) % 9973
}

// ---- sharing cards out over stops ----

// Items are lists of cards that belong together. One longer than a programme is cut.
const whole = (items, room) =>
  items.flatMap((cards) => {
    const out = []
    for (let i = 0; i < cards.length; i += room) out.push(cards.slice(i, i + room))
    return out
  })

function fill(items, room) {
  const parts = []
  let n = 0
  for (const item of items) {
    if (!parts.length || n + item.length > room) {
      parts.push([])
      n = 0
    }
    parts[parts.length - 1].push(item)
    n += item.length
  }
  return parts
}

// the same number of parts, but as even as they can be
function even(items, room) {
  const least = fill(items, room).length
  let r = room
  while (r > 1 && Math.max(...items.map((i) => i.length)) < r && fill(items, r - 1).length === least) r--
  return fill(items, r)
}

const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1)
const some = (list, n = 3) => list.slice(0, n).join(', ') + (list.length > n ? ` and ${list.length - n} more` : '')

export function buildModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)
  const named = settings?.programmes && typeof settings.programmes === 'object' ? settings.programmes : {}
  const title = (k) => (typeof named[k] === 'string' && named[k].trim() ? named[k].trim() : TITLES[k])
  const where = place(basics.location)
  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')

  // the one line under the name: the first sentence, or the nearest thing there is
  const now = work[0] ? [work[0].position, work[0].name].filter(Boolean).join(', ') : ''
  const opening = on('about') ? sentences(paragraphs(basics.summary)[0] || '')[0] || '' : ''
  const short = opening.length <= 150 && fits(opening)
  const line = (short && opening) || basics.label || (on('work') && now) || where
  // a sentence already on the test card is not said again on the next one
  const rest = short && opening ? basics.summary.trim().slice(opening.length).trim() : basics.summary

  const programmes = []
  const add = (kind, items, billing) => {
    items.forEach((cards, i) => cards.forEach((c) => (c.item = i))) // print puts an item's cards back together
    if (items.length) programmes.push({ kind, items, billing })
  }

  add(
    'about',
    [
      [{ type: 'test', name: basics.name, line }],
      ...(on('about') ? captions(rest).map((text) => [{ type: 'station', text, label: [basics.label === line ? '' : basics.label, where].filter(Boolean) }]) : []),
    ],
    basics.label || now || where
  )

  // one employer always has the same building, and two that follow each other never share one
  let before = null
  const fronts = work.map((w) => {
    if (before?.name !== w.name) {
      const pick = seed(w.name)
      before = { name: w.name, front: pick % FRONTS === before?.front % FRONTS ? pick + 1 : pick }
    }
    return before.front
  })

  if (on('work'))
    add(
      'work',
      work.map((w, i) => {
        const base = { title: w.position || w.name, by: w.position ? w.name : '', when: period(w.startDate, w.endDate), url: w.url, seed: fronts[i], tint: i }
        return [{ type: 'headline', ...base }, ...lines([w.summary, ...w.highlights].filter(Boolean)).map((text) => ({ type: 'report', ...base, name: w.name, text }))]
      }),
      some([...new Set(work.map((w) => w.name))])
    )

  if (on('projects')) {
    const shown = projects.map((p) => ({ ...p, when: period(p.startDate, p.endDate) }))
    if (extras.sideProject.name) shown.push({ ...extras.sideProject, highlights: [], keywords: ['Side project'], when: '' })
    add(
      'projects',
      shown.map((p, i) => {
        const base = { name: p.name, when: p.when, tags: p.keywords, url: p.url, model: i, tint: i }
        const [first = [], ...more] = [...captions(p.description).map((t) => [t]), ...lines(p.highlights)]
        return [{ type: 'stand', ...base, text: first }, ...more.map((text) => ({ type: 'stand', ...base, text, again: true }))]
      }),
      some(shown.map((p) => p.name))
    )
  }

  if (on('skills'))
    add(
      'skills',
      skills.map((k, i) => {
        const cards = []
        for (let j = 0; j < Math.max(1, k.keywords.length); j += LABELS) cards.push({ type: 'diagram', name: k.name, labels: k.keywords.slice(j, j + LABELS), again: j > 0, shape: i, from: j })
        return cards
      }),
      some(skills.map((k) => k.name))
    )

  if (on('education'))
    add(
      'education',
      education.map((e, i) => [{ type: 'certificate', title: degree(e) || e.institution, by: degree(e) ? e.institution : '', when: period(e.startDate, e.endDate), url: e.url, tint: i, holder: basics.name }]),
      some(education.map((e) => degree(e) || e.institution))
    )

  if (on('talk')) {
    const asked = [
      ['Why this work?', extras.why, 'why'],
      ['How do you go about it?', extras.how, 'how'],
      ['And away from work?', extras.outside || interests.map((i) => i.name).join(', '), 'the rest of life'],
      ['What comes next?', extras.next, 'what comes next'],
    ].filter(([, a]) => a)
    const billing = asked.map(([, , b]) => b).join(', ')
    add('talk', asked.map(([q, a, short]) => captions(a).map((text, i) => ({ type: 'answer', ask: q, short, text, again: i > 0 }))), capital(billing))
  }

  if (on('contact')) {
    const links = [
      basics.email && ['Email', basics.email, `mailto:${basics.email}`],
      basics.url && ['Website', plainUrl(basics.url), basics.url],
      ...basics.profiles.map((p) => [p.network || host(p.url), p.username || plainUrl(p.url), p.url]),
    ].filter(Boolean)
    const cards = []
    for (let i = 0; i < links.length; i += LINES) cards.push([{ type: 'address', name: basics.name, where, links: links.slice(i, i + LINES), again: i > 0 }])
    add('contact', cards, 'Where to write')
  }

  // one stop each to begin with; the longest programmes then lose their last parts until all fit
  const room = (kind) => (kind === 'about' || kind === 'contact' ? CARDS : CARDS - 1)
  for (const p of programmes) {
    p.items = whole(p.items, room(p.kind))
    p.parts = even(p.items, room(p.kind))
    p.left = []
  }
  let over = programmes.reduce((n, p) => n + p.parts.length, 0) - STOPS
  while (over-- > 0) {
    const longest = programmes.reduce((a, b) => (b.parts.length > a.parts.length ? b : a))
    const keep = longest.parts.length - 1
    const packed = fill(longest.items, room(longest.kind))
    longest.parts = packed.slice(0, keep)
    longest.left = packed.slice(keep).flat()
  }

  const channels = programmes.flatMap((p) =>
    p.parts.map((items, i) => {
      const many = p.parts.length > 1
      const part = many ? `Part ${inWords(i + 1)}` : ''
      const cards = items.flat()
      const opener = { type: 'title', kind: p.kind, title: title(p.kind), plain: PLAIN[p.kind], part }
      return {
        kind: p.kind,
        title: title(p.kind),
        plain: PLAIN[p.kind],
        part,
        billing: many && p.kind !== 'about' ? capital(some([...new Set(items.map((it) => it[0].name || it[0].by || it[0].title || it[0].short))].filter(Boolean))) : p.billing,
        cards: p.kind === 'about' || p.kind === 'contact' ? cards : [opener, ...cards],
      }
    })
  )
  channels.forEach((c, i) => (c.n = i + 1))

  const printed = programmes.filter((p) => p.left.length).map((p) => ({ plain: PLAIN[p.kind], count: p.left.length, cards: p.left.flat() }))
  const emblem = EMBLEMS.includes(settings?.emblem) ? settings.emblem : 'initials'
  return { name: basics.name, line, letters: initials(basics.name), emblem, channels, printed }
}
