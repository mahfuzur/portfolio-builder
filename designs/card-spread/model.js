// Turns a résumé into a deck: the person's own card, and one card for each role or part.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { FIGURE_NAMES } from './figures'
import { ROLES, SECTION_COLORS, finds, pattern } from './roles'

export const PLACES = 9 // cards the arc holds
const MOST_ROLES = 9
const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'contact']
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['felt', 'ivory', 'ink', 'vermilion', 'gold', 'teal']
const INKS = ['vermilion', 'gold', 'teal']

const LABELS = {
  leader: 'The Leader',
  maker: 'The Maker',
  fixer: 'The Fixer',
  teacher: 'The Teacher',
  listener: 'The Listener',
  examiner: 'The Examiner',
  designer: 'The Designer',
  improver: 'The Improver',
  keeper: 'The Keeper',
  writer: 'The Writer',
  organiser: 'The Organiser',
  worker: 'The Worker',
  student: 'The Student',
  craft: 'The Craft',
  messenger: 'The Messenger',

  says: 'Here because the résumé says {words}.',
  named: 'These entries were put on this card by name.',
  restWork: 'Jobs no other card holds.',
  restProjects: 'Projects no other card holds are here too.',
  onlyProjects: 'Projects no other card holds.',
  everyJob: 'Every job in the résumé.',
  everyProject: 'Every project in the résumé.',
  studied: 'Where the learning was done.',
  skilled: 'Each set of skills has its own mark. A mark is filled in on every card whose entries name one of its skills.',
  reach: 'Where to send a message.',

  job: 'job',
  jobs: 'jobs',
  project: 'project',
  projects: 'projects',
  both: 'jobs & projects',
  school: 'place',
  schools: 'places',
  set: 'set of skills',
  sets: 'sets of skills',
  way: 'link',
  ways: 'links',

  why: 'Why',
  how: 'How I work',
  outside: 'Outside work',
  next: 'What next',
  side: 'Side project',
  email: 'Email',
  website: 'Website',

  whole: 'In full',
  also: 'Also on',
  names: 'Skills named here',
  told: 'Told in full on {card}.',
  deal: 'Deal a card',
  dealAll: 'Deal them all',
  gather: 'Gather and shuffle',
  all: 'Lay out every card',
  table: 'Back to the table',
  touch: 'Get in touch',
  turn: 'Turn over',
  put: 'Put it back',
  before: 'Card before',
  after: 'Next card',
  read: 'Read about {name}',
  left: '{n} in the deck',
  empty: 'All dealt',
  hint: 'Tap the deck, or press D. Choose a card to turn it over.',
  hintTouch: 'Tap the deck to deal. Tap a card to turn it over.',
  shared: '{name} is also on {cards}.',
  dealt: '{card}, dealt.',
  gathered: 'Gathered and shuffled.',
  deck: 'Every card, face and back',
}

export const say = (text, values) => text.replace(/\{(\w+)\}/g, (whole, k) => (k in values ? values[k] : whole))

const sentences = (text) =>
  paragraphs(text)
    .flatMap((p) => p.split(/(?<=[.!?。！？])\s+/u))
    .map((x) => x.trim())
    .filter(Boolean)
export const firstSentence = (text) => sentences(text)[0] || ''

// A quoted text with its word marked, shortened at whole words when it is very long.
function quote(text, find) {
  if (!find) return null
  let before = text.slice(0, find.at)
  let after = text.slice(find.at + find.word.length)
  if (text.length > 210) {
    if (before.length > 90) before = '… ' + before.slice(-80).replace(/^\S*\s+/, '')
    if (after.length > 120) after = after.slice(0, 110).replace(/\s+\S*$/, '') + ' …'
  }
  return { text, before, word: find.word, after, cut: before.length + find.word.length + after.length !== text.length }
}

const norm = (s) => s.trim().toLowerCase()
const list = (words) => words.map((w) => `“${w}”`).join(', ')

function entriesOf(work, projects, s, t) {
  const jobs = work.map((w, i) => ({
    id: `w${i}`,
    kind: 'work',
    name: w.name,
    sub: w.position,
    when: period(w.startDate, w.endDate),
    url: w.url,
    paras: paragraphs(w.summary),
    points: w.highlights,
    keywords: [],
    // looked through in this order, so that a card quotes a deed before it quotes a job title
    pieces: [...w.highlights, ...sentences(w.summary), w.position].filter(Boolean),
  }))
  const made = projects.map((p, i) => ({
    id: `p${i}`,
    kind: 'projects',
    name: p.name,
    sub: '',
    when: period(p.startDate, p.endDate),
    url: p.url,
    paras: paragraphs(p.description),
    points: p.highlights,
    keywords: p.keywords,
    pieces: [...sentences(p.description), ...p.highlights].filter(Boolean),
  }))
  if (s?.name)
    made.push({
      id: 'side',
      kind: 'projects',
      name: s.name,
      sub: t.side,
      when: '',
      url: s.url,
      paras: paragraphs(s.description),
      points: [],
      keywords: [],
      pieces: sentences(s.description),
    })
  return [...jobs, ...made]
}

// The owner's own roles from the settings, checked: anything that is not usable is passed over.
function ownRoles(given) {
  if (!Array.isArray(given)) return []
  return given
    .map((r, i) => {
      if (!r || typeof r !== 'object' || typeof r.title !== 'string' || !r.title.trim()) return null
      const texts = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim()) : [])
      return {
        key: `own${i}`,
        title: r.title.trim(),
        color: INKS.includes(r.color) ? r.color : null,
        figure: FIGURE_NAMES.includes(r.figure) ? r.figure : null,
        words: texts(r.words),
        entries: texts(r.entries).map(norm),
      }
    })
    .filter((r) => r && (r.words.length || r.entries.length))
}

// Gathers what a role rests on. A role nothing rests on is not a card.
function collect(role, entries) {
  const re = role.words.length ? pattern(role.words) : null
  const words = []
  const held = []
  for (const e of entries) {
    let best = null
    if (re)
      for (const text of e.pieces) {
        const found = finds(text, re, role.not)
        for (const f of found) if (!words.includes(norm(f.word))) words.push(norm(f.word))
        if (found.length && !best) best = quote(text, found[0])
      }
    if (best || role.entries?.includes(norm(e.name))) held.push({ ...e, quote: best })
  }
  return { held, words }
}

export function model(raw, settings = {}) {
  const wanted = Array.isArray(settings.sections) ? SECTIONS.filter((k) => settings.sections.includes(k)) : SECTIONS
  const has = (k) => wanted.includes(k)
  const t = { ...LABELS }
  if (settings.labels && typeof settings.labels === 'object')
    for (const [k, v] of Object.entries(settings.labels)) if (k in LABELS && typeof v === 'string' && v.trim()) t[k] = v.trim()

  const { basics, extras } = raw
  const skills = has('skills') ? raw.skills : []
  const entries = entriesOf(has('work') ? raw.work : [], has('projects') ? raw.projects : [], has('projects') ? extras.sideProject : null, t)

  // Skill groups and their marks. A group is "named" by a card when one of its skills, or its own name, stands in an entry.
  const suits = skills.map((g, i) => {
    const parts = [g.name, ...g.keywords.flatMap((k) => [k, ...k.split(/\s*(?:,|&|\/|\band\b)\s*/i)])].map((x) => x.trim()).filter((x) => x.length > 1)
    const whole = [...new Set(parts.flatMap((x) => (/^[a-z ]+[^s\s]s$/i.test(x) ? [x, x.slice(0, -1)] : [x])))]
    return { mark: i % 8, dark: Math.floor(i / 8) % 2 === 0, name: g.name, keywords: g.keywords, re: whole.length ? pattern(whole) : null }
  })
  const named = (held) => {
    const text = held.map((e) => [...e.pieces, ...e.keywords].join('\n')).join('\n')
    return suits.flatMap((s, i) => (s.re && text.search(s.re) >= 0 ? [i] : []))
  }

  const count = (held) => {
    const jobs = held.filter((e) => e.kind === 'work').length
    const n = held.length
    if (jobs === n) return [n, n === 1 ? t.job : t.jobs]
    if (!jobs) return [n, n === 1 ? t.project : t.projects]
    return [n, t.both]
  }
  const entryCard = (key, title, figure, color, held, words, lines) => {
    const [number, unit] = count(held)
    return { key, title, figure, color, number, unit, words, lines, entries: held, suits: named(held) }
  }

  const cards = []
  if (settings.deck !== 'sections') {
    const without = Array.isArray(settings.without) ? settings.without : []
    const own = ownRoles(settings.roles)
    const taken = own.map((r) => norm(r.title))
    const built = ROLES.filter((r) => !without.includes(r.key) && !taken.includes(norm(t[r.key]))).map((r) => ({ ...r, title: t[r.key], figure: r.key }))
    let found = [...own, ...built].map((r) => ({ ...r, ...collect(r, entries) })).filter((r) => r.held.length)
    // with more than nine, the ones with the most behind them stay; the owner's own always do
    if (found.length > MOST_ROLES) {
      const keep = [...found].sort((a, b) => b.key.startsWith('own') - a.key.startsWith('own') || b.held.length - a.held.length).slice(0, MOST_ROLES)
      found = found.filter((r) => keep.includes(r))
    }
    // An owner's role without a figure takes that of the built-in role it replaces, or one no other card is using.
    for (const [i, r] of found.entries()) {
      const same = ROLES.find((x) => norm(t[x.key]) === norm(r.title))
      if (!r.figure) r.figure = same && !found.some((x) => x.figure === same.key) ? same.key : ROLES.map((x) => x.key).find((k) => !found.some((x) => x.figure === k)) || 'worker'
      if (!r.color) r.color = same?.color || INKS[i % 3]
    }
    for (const r of found) {
      const lines = [r.words.length ? say(t.says, { words: list(r.words) }) : t.named]
      cards.push(entryCard(r.key, r.title, r.figure, r.color, r.held, r.words.length ? r.words : r.held.map((e) => e.name), lines))
    }
  }

  // Whatever no role claimed. Every job and every project is on at least one card.
  const claimed = new Set(cards.flatMap((c) => c.entries.map((e) => e.id)))
  const byRole = cards.length > 0
  const loose = (kind) => entries.filter((e) => e.kind === kind && !claimed.has(e.id)).map((e) => ({ ...e, quote: null }))
  const looseJobs = loose('work')
  const looseProjects = loose('projects')
  if (looseJobs.length) {
    const words = looseJobs.map((e) => e.sub || e.name)
    cards.push(entryCard('worker', t.worker, 'worker', SECTION_COLORS.worker, looseJobs, [...new Set(words)], [byRole ? t.restWork : t.everyJob]))
  }
  if (looseProjects.length) {
    const i = cards.findIndex((c) => c.key === 'maker')
    if (i >= 0) {
      const c = cards[i]
      cards[i] = entryCard('maker', c.title, c.figure, c.color, [...c.entries, ...looseProjects], c.words, [...c.lines, t.restProjects])
    } else {
      const words = looseProjects.map((e) => e.name)
      cards.push(entryCard('maker', t.maker, 'maker', SECTION_COLORS.maker, looseProjects, [...new Set(words)], [byRole ? t.onlyProjects : t.everyProject]))
    }
  }

  // Which cards hold which entry, so that a back can point at the other sides of the same job.
  const where = new Map()
  for (const c of cards) for (const e of c.entries) where.set(e.id, [...(where.get(e.id) || []), c.key])
  for (const c of cards)
    c.entries = c.entries.map((e) => ({
      ...e,
      on: where.get(e.id).filter((k) => k !== c.key),
      first: where.get(e.id)[0] === c.key ? null : where.get(e.id)[0],
      // whether the entry says more than the sentence quoted from it
      more: Boolean(e.quote && (e.quote.cut || e.keywords.length || e.pieces.some((x) => x !== e.sub && x !== e.quote.text))),
    }))

  const studies = has('education') ? raw.education : []
  if (studies.length) {
    const items = studies.map((e) => ({
      name: [e.studyType, e.area].filter(Boolean).join(', ') || e.institution,
      sub: e.studyType || e.area ? e.institution : '',
      when: period(e.startDate, e.endDate),
      url: e.url,
    }))
    cards.push({ key: 'student', title: t.student, figure: 'student', color: SECTION_COLORS.student, number: items.length, unit: items.length === 1 ? t.school : t.schools, words: [...new Set(studies.map((e) => e.area || e.studyType || e.institution))], lines: [t.studied], items, suits: [] })
  }
  if (skills.length)
    cards.push({ key: 'craft', title: t.craft, figure: 'craft', color: SECTION_COLORS.craft, number: skills.length, unit: skills.length === 1 ? t.set : t.sets, words: skills.map((g) => g.name), lines: [t.skilled], sets: suits, suits: suits.map((x, i) => i) })

  const links = has('contact')
    ? [
        basics.email && { label: t.email, text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { label: t.website, text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []
  if (links.length)
    cards.push({ key: 'messenger', title: t.messenger, figure: 'messenger', color: SECTION_COLORS.messenger, number: links.length, unit: links.length === 1 ? t.way : t.ways, words: [...new Set(links.map((l) => l.label))], lines: [t.reach], links, suits: [] })

  const about = has('about')
  const interests = about ? raw.interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)) : []
  const person = {
    key: 'person',
    title: basics.name,
    label: basics.label,
    where: place(basics.location),
    line: about ? firstSentence(basics.summary) || firstSentence(extras.why) || firstSentence(extras.how) : '',
    summary: about ? paragraphs(basics.summary) : [],
    notes: about
      ? [
          [t.why, paragraphs(extras.why)],
          [t.how, paragraphs(extras.how)],
          [t.outside, [...paragraphs(extras.outside), ...(interests.length ? [interests.join(' · ')] : [])]],
          [t.next, paragraphs(extras.next)],
        ].filter(([, p]) => p.length)
      : [],
  }
  person.back = Boolean(person.summary.length || person.notes.length || person.label || person.where)

  // A back with much on it is laid flat, wide and scrolling, instead of standing.
  for (const c of cards) {
    const n = (c.entries || c.items || c.sets || c.links).length
    c.long = n > 4 || (c.sets ? c.sets.flatMap((x) => x.keywords).join('').length > 260 : false)
  }
  person.long = [...person.summary, ...person.notes.flatMap(([, p]) => p)].join('').length > 520

  const style = {}
  const given = settings.colors && typeof settings.colors === 'object' ? settings.colors : {}
  for (const k of COLORS) if (typeof given[k] === 'string' && HEX.test(given[k])) style[`--${k}`] = given[k]

  const opening = Number.isInteger(settings.openingDeal) ? Math.min(PLACES, Math.max(0, settings.openingDeal)) : 3
  return {
    person,
    cards,
    byKey: Object.fromEntries(cards.map((c) => [c.key, c])),
    suits,
    t,
    style,
    // something is always left in the deck for the visitor to deal
    opening: Math.min(opening, Math.floor(cards.length / 2)),
    shuffle: settings.shuffle !== false,
    rtl: /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/u.test(basics.name),
  }
}
