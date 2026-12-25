// Turns a résumé into sets: what each one is called, the paper cards in it, and the pose each card comes in on.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { ABOUT_BEAT, ABOUT_START, BOOK_BEAT, BOOK_START, POST_LENGTH, RACK, RACK_BEAT, RACK_START, SHELF_BEAT, SHELF_START, STAIR_BEAT, STAIR_START } from './acting'

const FLIGHT = 6
const SHELF = 8
export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
const LETTER = /\p{L}/u
export const isRtl = (text) => {
  for (const c of text) if (LETTER.test(c)) return RTL.test(c)
  return false
}

const NARROW = /[ijlIftr.,'’()\-|]/
const WIDE = /[mwMW@]/
const FULL = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/
export const wide = (text) => {
  let w = 0
  for (const c of text) w += c === ' ' ? 0.26 : FULL.test(c) ? 1.02 : NARROW.test(c) ? 0.38 : WIDE.test(c) ? 0.92 : c !== c.toLowerCase() ? 0.7 : 0.58
  return w
}

// words into `rows` lines of about the same width; a word too long for a line is cut
function wrap(name, rows) {
  const words = name.split(/\s+/).filter(Boolean)
  const parts = words.length >= rows ? words : null
  if (!parts) {
    const chars = [...name]
    const per = Math.ceil(chars.length / rows)
    return Array.from({ length: Math.ceil(chars.length / per) }, (_, i) => chars.slice(i * per, (i + 1) * per).join('').trim())
  }
  let best = null
  const cut = (from, left, lines) => {
    if (left === 1) {
      const all = [...lines, parts.slice(from).join(' ')]
      const w = Math.max(...all.map(wide))
      if (!best || w < best.w) best = { w, all }
      return
    }
    for (let i = from + 1; i <= parts.length - left + 1; i++) cut(i, left - 1, [...lines, parts.slice(from, i).join(' ')])
  }
  if (parts.length > 14) {
    const per = Math.ceil(parts.length / rows)
    return Array.from({ length: Math.ceil(parts.length / per) }, (_, i) => parts.slice(i * per, (i + 1) * per).join(' '))
  }
  cut(0, rows, [])
  return best.all
}

// One line on a placard, then a wider placard, then two lines, then a banner along the back wall.
export function signFor(name) {
  const w = wide(name)
  const one = Math.min(82, 520 / w)
  if (one >= 56) {
    const size = one
    return { lines: [name], size, w: Math.max(300, w * size + 70), h: 142, banner: false }
  }
  const two = wrap(name, 2)
  const s2 = Math.min(66, 530 / Math.max(...two.map(wide)))
  if (two.length === 2 && s2 >= 40) return { lines: two, size: s2, w: Math.min(610, Math.max(...two.map(wide)) * s2 + 70), h: s2 * 2.3 + 50, banner: false }
  for (let rows = 2; ; rows++) {
    const lines = wrap(name, rows)
    const size = Math.min(48, 580 / Math.max(...lines.map(wide)))
    if ((size * lines.length * 1.16 <= 170 && size >= 34) || rows >= 6) {
      const fit = Math.min(size, 176 / (lines.length * 1.16))
      return { lines, size: fit, w: 640, h: fit * lines.length * 1.16 + 46, banner: true }
    }
  }
}

const join = (list, by = ', ') => list.filter(Boolean).join(by)

// the first sentence, when it is short enough to stand on a card alone
function splitLead(summary) {
  const all = paragraphs(summary)
  if (!all.length) return ['', []]
  const m = all[0].match(/^.{12,170}?[.!?。؟](?=\s|$)/su)
  if (m) return [m[0], [all[0].slice(m[0].length).trim(), ...all.slice(1)].filter(Boolean)]
  if (all[0].length <= 220) return [all[0], all.slice(1)]
  return ['', all]
}

const job = (w) => ({ h: w.position || w.name, sub: w.position ? w.name : '', url: w.url, when: period(w.startDate, w.endDate), paras: paragraphs(w.summary), points: w.highlights })
const made = (p) => ({ h: p.name, when: period(p.startDate, p.endDate), paras: paragraphs(p.description), points: p.highlights, tags: p.keywords, link: p.url })

export function buildSets(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const picked = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : []
  const wants = (k) => !picked.length || picked.includes(k)
  const sets = []
  const add = (kind, title, dot, cards, length, more) => sets.push({ kind, title, dot, cards, length, id: `clay-set-${sets.length + 1}`, ...more })

  // the opening
  {
    const [lead, rest] = splitLead(basics.summary)
    const where = place(basics.location)
    const side = extras.sideProject
    const cards = []
    if (wants('about')) {
      if (lead || basics.label || where) cards.push({ lead: lead || basics.label || where, sub: lead ? basics.label : '', when: lead || basics.label ? where : '' })
      if (rest.length) cards.push({ paras: rest })
      if (extras.why) cards.push({ h: 'Why I do this', paras: paragraphs(extras.why) })
      if (extras.how) cards.push({ h: 'How I work', paras: paragraphs(extras.how) })
      const outside = paragraphs(extras.outside)
      if (outside.length || interests.length)
        cards.push({ h: 'Outside work', paras: outside, tags: outside.length ? [] : interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)) })
      if (extras.next) cards.push({ h: 'What I want next', paras: paragraphs(extras.next) })
      if (side.name || side.description) cards.push({ h: side.name || 'On the side', sub: side.name ? 'A side project' : '', paras: paragraphs(side.description), link: side.url })
    }
    cards.forEach((c, i) => (c.cue = i ? ABOUT_START + i * ABOUT_BEAT : 0))
    add('about', '', 'About', cards, ABOUT_START + Math.max(1, cards.length) * ABOUT_BEAT, { sign: signFor(basics.name) })
  }

  // the staircase, climbed from the oldest job up. Six steps to a flight, two flights at most;
  // whatever is older than those twelve shares the landing.
  if (wants('experience') && work.length) {
    const old = [...work].reverse()
    const landing = old.length > 2 * FLIGHT ? old.splice(0, old.length - 2 * FLIGHT) : []
    const flights = old.length > FLIGHT ? [old.slice(0, Math.ceil(old.length / 2)), old.slice(Math.ceil(old.length / 2))] : [old]
    flights.forEach((jobs, f) => {
      const land = f === 0 ? landing : []
      const cards = jobs.map((w, i) => ({ ...job(w), step: i, cue: i || land.length ? STAIR_START + i * STAIR_BEAT + 2 : 0 }))
      if (land.length) cards.unshift({ h: 'Before that', list: [...land].reverse().map(job), cue: 0 })
      // the page lists the newest first, as the staircase has it: the top step is the top card
      cards.reverse()
      const title = flights.length === 1 ? 'Experience' : f ? 'Later jobs' : 'Earlier jobs'
      add('experience', title, title, cards, STAIR_START + jobs.length * STAIR_BEAT + 3, { steps: jobs.map((w) => String(w.startDate || w.endDate || '').slice(0, 4)), landing: land.length > 0 || f > 0 })
    })
  }

  if (wants('projects') && projects.length) {
    const cards = projects.slice(0, SHELF).map((p, i) => ({ ...made(p), object: i, cue: i ? SHELF_START + i * SHELF_BEAT + 5 : 0 }))
    const n = cards.length
    const rest = projects.slice(SHELF)
    if (rest.length) cards.push({ h: 'Also made', list: rest.map(made), cue: SHELF_START + n * SHELF_BEAT + 1 })
    add('projects', 'Projects', 'Projects', cards, SHELF_START + n * SHELF_BEAT + 4, { count: n })
  }

  if (wants('skills') && skills.length) {
    const cards = skills.map((k, i) => ({ h: k.name, tags: k.keywords, tool: i < RACK ? i : undefined, cue: i ? RACK_START + i * RACK_BEAT + 2 : 0 }))
    add('skills', 'Skills', 'Skills', cards, RACK_START + cards.length * RACK_BEAT - 1, { count: Math.min(RACK, cards.length), labels: skills.map((k) => k.name) })
  }

  if (wants('education') && education.length) {
    const list = education.map((e) => {
      const degree = join([e.studyType, e.area], ' in ')
      return { h: degree || e.institution, sub: degree ? e.institution : '', url: e.url, when: period(e.startDate, e.endDate), paras: [], points: [] }
    })
    add('education', 'Education', 'Education', [{ list, cue: 0 }], BOOK_START + Math.min(3, list.length) * BOOK_BEAT + 4, { count: list.length })
  }

  const links = [
    basics.email && { k: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { k: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.filter((p) => p.url || p.username).map((p) => ({ k: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  if (wants('contact') && links.length) add('contact', 'Contact', 'Contact', [{ links, cue: 0 }], POST_LENGTH, {})

  sets.forEach((x) => {
    // where a single click stops: when the next card is in and the figure has settled, and at the end
    const settle = x.kind === 'projects' ? 1 : 2
    x.marks = [...new Set([...x.cards.map((c) => c.cue).filter(Boolean).map((c) => Math.min(c + settle, x.length - 1)), x.length - 1])].sort((a, b) => a - b)
  })
  return sets
}
