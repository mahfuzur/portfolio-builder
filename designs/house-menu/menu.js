// Turns a résumé into courses. Everything printed as a statement about the person comes from
// the résumé; only the names of the courses and of the small opening dishes are the card's own.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

export const SECTIONS = ['begin', 'mains', 'sides', 'specials', 'cellar', 'finish', 'offmenu']

export const WORDS = {
  begin: 'To Begin',
  mains: 'Mains',
  sides: 'Sides',
  specials: 'Today’s Specials',
  cellar: 'The Cellar',
  finish: 'To Finish',
  // the plain word under each course, so nobody has to guess
  beginNote: 'about',
  mainsNote: 'experience',
  sidesNote: 'skills',
  specialsNote: 'projects',
  cellarNote: 'education',
  finishNote: 'contact',
  // the opening dishes
  house: 'The House',
  reason: 'The Reason',
  method: 'The Method',
  season: 'Coming into season',
  afterHours: 'After hours',
  also: 'Also served',
  alsoSides: 'Also at the table',
  laid: 'Laid down in',
  ready: 'ready in',
  maturing: 'still maturing',
  email: 'Email',
  website: 'Website',
  offmenu: 'Off the menu',
  hint: 'A few things are not printed. They show in the light.',
}

const MAINS = 6 // dishes before the rest are gathered under "Also served"
const SPECIALS = 6
const GROUPS = 4
const MOST = 45 // words in a description

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
const LETTER = /\p{L}/u
const IDEOGRAPH = '\\u3040-\\u30ff\\u3400-\\u9fff\\uac00-\\ud7af\\uf900-\\ufaff'

// the direction of a text, by its first letter
export const dirOf = (text) => {
  for (const ch of String(text || '')) if (LETTER.test(ch)) return RTL.test(ch) ? 'rtl' : 'ltr'
  return undefined
}

export function sentences(text) {
  const out = []
  const end = /[.!?…]["”’)]*\s+(?=["“‘(]?[\p{Lu}\p{Lo}\d])|[。！？]\s*/gu
  let from = 0
  let hit
  while ((hit = end.exec(text))) {
    out.push(text.slice(from, hit.index + hit[0].length).trim())
    from = hit.index + hit[0].length
  }
  if (from < text.length) out.push(text.slice(from).trim())
  return out.filter(Boolean)
}

// Two ideographs count as one word, so a text without spaces is held to the same length.
const units = (text) => text.match(new RegExp(`[${IDEOGRAPH}]|[^\\s${IDEOGRAPH}]+`, 'gu')) || []
const ideograph = new RegExp(`[${IDEOGRAPH}]`)
const count = (text) => units(text).reduce((n, u) => n + (ideograph.test(u) ? 0.5 : 1), 0)

function cut(text, most) {
  const word = new RegExp(`[${IDEOGRAPH}]|[^\\s${IDEOGRAPH}]+`, 'gu')
  let n = 0
  let hit
  while ((hit = word.exec(text))) {
    n += ideograph.test(hit[0]) ? 0.5 : 1
    if (n > most) return text.slice(0, hit.index).replace(/[\s,;:.–-]+$/, '') + '…'
  }
  return text
}

// Whole sentences and whole highlights, as many as 45 words hold.
function describe(...parts) {
  const all = parts
    .flat()
    .flatMap((p) => sentences(p.replace(/\s+/g, ' ')))
    .map((p) => (/[.!?…。！？:;,"”’)]$/.test(p) ? p : `${p}.`))
  const out = []
  let n = 0
  for (const line of all) {
    const more = count(line)
    if (n + more > MOST) break
    out.push(line)
    n += more
  }
  if (!out.length && all.length) return cut(all[0], MOST)
  return out.join(' ')
}

const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' ')

function vintage(e, words) {
  const a = year(e.startDate)
  const b = year(e.endDate)
  if (a && b && a !== b) return `${words.laid} ${a}, ${words.ready} ${b}.`
  if (a && !b) return `${words.laid} ${a}, ${words.maturing}.`
  return ''
}

export function setMenu(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const own = settings?.words && typeof settings.words === 'object' ? settings.words : {}
  const words = Object.fromEntries(Object.entries(WORDS).map(([k, v]) => [k, typeof own[k] === 'string' && (own[k].trim() || k.endsWith('Note')) ? own[k].trim() : v]))
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const show = (k) => wanted.includes(k)

  const [first = '', ...rest] = sentences(paragraphs(basics.summary).join(' ').replace(/\s+/g, ' '))
  const where = place(basics.location)

  const begin = show('begin')
    ? [
        { name: words.house, text: describe(rest) },
        { name: words.reason, text: describe(extras.why) },
        { name: words.method, text: describe(extras.how) },
      ].filter((d) => d.text)
    : []

  const jobs = show('mains') ? work : []
  const mains = jobs.slice(0, MAINS).map((w) => ({
    name: w.position || w.name,
    place: w.position ? w.name : '',
    years: period(w.startDate, w.endDate),
    text: describe(w.summary, w.highlights),
    url: w.url,
  }))
  const alsoMains = jobs.slice(MAINS).map((w) => ({ name: [w.position, w.name].filter(Boolean).join(', '), years: period(w.startDate, w.endDate), url: w.url }))
  const season = show('mains') || show('begin') ? describe(extras.next) : ''

  const made = show('specials') ? projects : []
  const specials = made.slice(0, SPECIALS).map((p) => ({
    name: p.name,
    text: describe(p.description, p.highlights),
    garnish: [period(p.startDate, p.endDate), ...p.keywords].filter(Boolean),
    url: p.url,
  }))
  const alsoSpecials = made.slice(SPECIALS).map((p) => ({ name: p.name, years: period(p.startDate, p.endDate), text: describe(p.description), url: p.url }))
  const side = extras.sideProject
  if (show('specials') && side.name) specials.push({ label: words.afterHours, name: side.name, text: describe(side.description), garnish: [], url: side.url })

  const groups = show('sides') ? skills.filter((g) => g.keywords.length) : []
  const bare = show('sides') ? skills.filter((g) => !g.keywords.length).map((g) => g.name) : []
  const sides = groups.slice(0, GROUPS)
  const alsoSides = groups.slice(GROUPS)

  const cellar = show('cellar')
    ? education.map((e) => ({
        year: year(e.endDate) || year(e.startDate),
        name: degree(e) || e.institution,
        place: degree(e) ? e.institution : '',
        text: vintage(e, words),
        url: e.url,
      }))
    : []

  const finish = show('finish')
    ? [
        basics.email && { name: words.email, text: basics.email, url: `mailto:${basics.email}` },
        basics.url && { name: words.website, text: plainUrl(basics.url), url: basics.url },
        ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), url: p.url })),
      ].filter(Boolean)
    : []

  // Which panels the card has. An empty one is left out and the card closes up.
  const left = begin.length + sides.length + bare.length + alsoSides.length > 0
  const centre = mains.length > 0 || Boolean(season)
  const right = specials.length + cellar.length + finish.length > 0

  // Off-menu lines are pressed into quiet spots: the foot of each panel, then beside the name.
  const pressed = { foot: [] }
  if (show('offmenu')) {
    const lines = interests.map((i) => (i.keywords.length ? `${i.name}: ${i.keywords.join(', ')}` : i.name))
    // beside the name there is only room on the widest card, and for a line or two
    const head = left && centre && right && Boolean(basics.label || where)
    const spots = [left && 'left', right && 'right', head && 'headEnd', centre && 'centre', head && 'headStart'].filter(Boolean)
    for (const line of lines) {
      const i = spots.findIndex((spot) => !spot.startsWith('head') || line.length <= 32)
      if (i < 0) pressed.foot.push(line)
      else pressed[spots.splice(i, 1)[0]] = line
    }
    if (extras.outside) pressed.foot.push(describe(extras.outside))
  }

  return {
    words,
    name: basics.name,
    sentence: first ? cut(first, MOST) : '',
    title: [basics.label, where].filter(Boolean),
    begin,
    mains,
    alsoMains,
    season,
    specials,
    alsoSpecials,
    sides,
    bare,
    alsoSides,
    cellar,
    finish,
    pressed,
    panels: { left, centre, right },
    hasPressed: pressed.foot.length > 0 || Object.keys(pressed).length > 1,
  }
}

// ---- the name at the head -------------------------------------------------------------

// Widths of Italiana's capitals, in hundredths of an em.
const WIDE = { A: 62, B: 57, C: 62, D: 62, E: 53, F: 50, G: 65, H: 59, I: 32, J: 29, K: 60, L: 48, M: 79, N: 59, O: 72, P: 57, Q: 72, R: 60, S: 52, T: 49, U: 63, V: 59, W: 85, X: 55, Y: 53, Z: 55, ' ': 30, "'": 10, '’': 10, '-': 40, '.': 11, ',': 9 }
export const TRACK = 0.075 // letter-spacing, em
const ROOM = { 3: 940, 2: 640, 1: 440, tablet: 640, phone: 300 }
const STEPS = { 3: [92, 74, 58], 2: [72, 58, 46], 1: [64, 56, 48], tablet: [72, 58, 46], phone: [46, 38, 32] }

const ems = (text) =>
  [...text.toLocaleUpperCase()].reduce((n, ch) => {
    const base = ch.normalize('NFD')[0]
    return n + (WIDE[base] ?? (ideograph.test(ch) ? 100 : 66)) / 100 + TRACK
  }, 0)

// The largest of three sizes at which the name stays on one line. If none does it wraps, at the
// smallest, which steps down again only when a single word is wider than the card.
function step(name, key) {
  const size = STEPS[key].find((px) => ems(name) * px <= ROOM[key])
  if (size) return size
  const longest = Math.max(...name.split(/[\s-]+/).map(ems))
  return Math.max(20, Math.min(STEPS[key][2], Math.floor(ROOM[key] / longest)))
}

export function headline(name, panels) {
  return {
    wide: step(name, Math.max(1, panels)),
    tablet: panels > 1 ? step(name, 'tablet') : step(name, 1),
    phone: step(name, 'phone'),
    // Italiana covers Western European letters only; other names are set whole in the text face
    plain: [...name].every((ch) => ch.codePointAt(0) < 256 || ch === '’'),
  }
}
