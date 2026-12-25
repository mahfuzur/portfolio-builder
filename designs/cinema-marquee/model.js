// Turns a résumé into a programme for the picture house: what stands on the board, which posters hang where,
// and what lies behind the doors. Anything empty is simply not there.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { balance, hash, isJoined, isRtl, pieces, upper, widthOf } from './letters'
import { ARTS, PAIRS } from './arts'

export const PARTS = ['about', 'work', 'projects', 'skills', 'education', 'contact']
export const ROW = 28 // letters on one rail of the board
export const RAILS = 3
const FRONT = 6 // cases on the front
const ALL = 12 // cases on the front and in the side passage together

const sentences = (text) => {
  const out = []
  for (const p of paragraphs(text)) {
    let held = ''
    for (const bit of p.replace(/\s+/g, ' ').match(/.+?(?:[.!?؟।…]+["'”’)]*(?=\s|$)|[。！？]+|$)/gu) || []) {
      held += bit
      // "Dr." and the like are not sentences: they wait for the rest
      if (held.trim().length < 8 && bit !== held) continue
      if (/^\S{1,3}\.$/.test(held.trim())) continue
      out.push(held.trim())
      held = ''
    }
    if (held.trim()) out.push(held.trim())
  }
  return out.filter(Boolean)
}

// Sets one sentence on the rails. When it is too long the last rail ends in three dots and the lobby card has the rest.
function set(sentence) {
  const text = upper(sentence).replace(/([^.])\.$/, '$1')
  const list = pieces(text, ROW)
  const len = (t) => Array.from(t).length
  for (let k = 1; k <= RAILS; k++) {
    const rows = balance(list, k, len)
    if (rows.every((r) => len(r) <= ROW)) return { text: sentence, rows, cut: false }
  }
  const rows = []
  let row = ''
  for (const p of list) {
    const next = row + (row && p.gap ? ' ' : '') + p.t
    if (len(next) <= (rows.length === RAILS - 1 ? ROW - 1 : ROW)) row = next
    else {
      rows.push(row)
      row = p.t
      if (rows.length === RAILS) break
    }
  }
  rows[RAILS - 1] = rows[RAILS - 1].replace(/[\s,;:.–-]+$/, '') + '…'
  return { text: sentence, rows, cut: true }
}

function boardLines(basics, extras, work, own) {
  const pick = []
  const add = (t) => {
    if (t && pick.length < RAILS && !pick.some((p) => p.text === t)) pick.push(set(t))
  }
  if (own.length) {
    own.forEach(add)
    return pick
  }
  const about = sentences(basics.summary)
  const first = [about[0], ...[extras.why, extras.how, extras.next, extras.outside].map((t) => sentences(t)[0]), ...about.slice(1)].filter(Boolean)
  const setWhole = first.filter((t) => !set(t).cut)
  const breakable = (t) => pieces(t, 999).every((p) => Array.from(p.t).length <= ROW)
  // the opening sentence comes first even when it has to be cut; after it, only sentences that stand whole
  if (first[0] && breakable(first[0])) add(first[0])
  setWhole.forEach(add)
  if (!pick.length) {
    const job = work[0]
    add([basics.label, place(basics.location)].filter(Boolean).join(', '))
    if (job) add([job.position, job.name].filter(Boolean).join(', '))
  }
  if (!pick.length) first.forEach(add)
  if (!pick.length) add('Welcome')
  return pick
}

// Breaks the name into rows of bulbs for a sign of a given width, and says how tall its capitals can stand.
function nameRows(name, wide, tallest, enough, most) {
  const list = pieces(name, 16)
  const measure = (t) => widthOf('poiret', t) + Array.from(t).length * 0.05
  let best = null
  for (let k = 1; k <= Math.min(most, list.length); k++) {
    const rows = balance(list, k, measure)
    const size = wide / Math.max(...rows.map(measure))
    const cap = Math.min(tallest, size * 0.75)
    if (!best || cap > best.cap * 1.12) best = { rows, cap }
    if (cap >= enough) break
  }
  return best
}

const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')

export function model(resume, settings) {
  const { basics, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : PARTS
  const on = (k) => wanted.includes(k)
  const work = on('work') ? resume.work : []
  const projects = on('projects') ? resume.projects : []
  const skills = on('skills') ? resume.skills.filter((k) => k.name || k.keywords.length) : []

  const jobs = work
    .filter((w) => w.position || w.name)
    .map((w) => ({
      kind: 'work',
      title: w.position || w.name,
      studio: w.position ? w.name : '',
      when: period(w.startDate, w.endDate),
      text: paragraphs(w.summary),
      points: w.highlights,
      keywords: [],
      url: w.url,
    }))
  const films = projects
    .filter((p) => p.name)
    .map((p) => ({
      kind: 'project',
      title: p.name,
      studio: p.keywords.slice(0, 2).join(' & '),
      when: period(p.startDate, p.endDate),
      text: paragraphs(p.description),
      points: p.highlights,
      keywords: p.keywords,
      url: p.url,
    }))

  // Hang the posters: jobs to the left, projects to the right, three a side.
  // Room left over on one side is filled from what is still waiting, newest first.
  const first = jobs.length ? jobs : films
  const second = jobs.length ? films : []
  const left = first.slice(0, 3)
  const right = second.slice(0, 3)
  const waiting = [...first.slice(3), ...second.slice(3)]
  while (waiting.length && left.length + right.length < FRONT) (left.length < 3 ? left : right).push(waiting.shift())
  // one list only: share it out over both sides
  if (!right.length && left.length > 1) right.push(...left.splice(Math.ceil(left.length / 2)))
  // the passage takes the next three of each, then whatever there is
  const later = waiting.filter((f) => f.kind === 'work')
  const others = waiting.filter((f) => f.kind === 'project')
  const passage = [...later.splice(0, 3), ...others.splice(0, 3)]
  while (passage.length < ALL - FRONT && later.length + others.length) passage.push((later.length ? later : others).shift())
  const rest = [...later, ...others]
  const features = [...left, ...right, ...passage, ...rest]

  // A title seeds its picture and its two colours. On the front no picture is used twice.
  let usedArts = []
  let lastPair = -1
  features.forEach((f, i) => {
    if (i % FRONT === 0) usedArts = []
    const h = hash(f.title + '/' + f.studio)
    let art = h % ARTS.length
    while (usedArts.includes(art)) art = (art + 1) % ARTS.length
    usedArts.push(art)
    let pair = (h >>> 8) % PAIRS.length
    while (pair === lastPair || (lastPair >= 0 && PAIRS[pair][0] === PAIRS[lastPair][0])) pair = (pair + 1) % PAIRS.length
    lastPair = pair
    Object.assign(f, { id: i, art, pair, flip: (h >>> 16) % 2 === 1, vary: ((h >>> 20) % 100) / 100 })
    // the credits are the person's skills: each poster on the wall gives one group, in turn
    const groups = skills.map((k) => ({ name: k.keywords.length ? k.name : '', words: k.keywords.length ? k.keywords : [k.name] }))
    const own = f.keywords.length ? [{ name: '', words: f.keywords }] : []
    f.credits = groups.length ? [groups[i % groups.length]] : own
    f.allCredits = groups.length ? groups : own
  })

  const own = Array.isArray(settings?.board) ? settings.board.filter((t) => typeof t === 'string' && t.trim()).map((t) => t.trim()) : []
  const board = boardLines(on('about') ? basics : { ...basics, summary: '' }, on('about') ? extras : {}, work, own)

  const lobby = on('about')
    ? {
        about: paragraphs(basics.summary),
        why: paragraphs(extras.why),
        how: paragraphs(extras.how),
        outside: extras.outside ? paragraphs(extras.outside) : resume.interests.length ? [resume.interests.map((i) => i.name).join(', ')] : [],
        next: paragraphs(extras.next),
        side: extras.sideProject.name || extras.sideProject.description ? extras.sideProject : null,
      }
    : { about: [], why: [], how: [], outside: [], next: [], side: null }
  const school = on('education')
    ? resume.education.filter((e) => e.institution || degree(e)).map((e) => ({ name: e.institution || degree(e), what: e.institution ? degree(e) : '', when: period(e.startDate, e.endDate), url: e.url }))
    : []
  const contact = on('contact')
    ? [
        basics.email && { kind: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { kind: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.filter((p) => p.url).map((p) => ({ kind: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []

  const name = isJoined(basics.name) ? basics.name : upper(basics.name)
  return {
    name: basics.name,
    letters: name,
    joined: isJoined(basics.name),
    rtl: isRtl(basics.name),
    wide: nameRows(name, 900, 96, 54, 2),
    narrow: nameRows(name, 326, 66, 46, 4),
    strip: [basics.label, place(basics.location)].filter(Boolean),
    board,
    left,
    right,
    passage,
    rest,
    features,
    skills,
    lobby,
    // the doors open when there is something behind them
    inside: Boolean(lobby.about.length || lobby.why.length || lobby.how.length || lobby.outside.length || lobby.next.length || lobby.side || rest.length || school.length > 2),
    school,
    contact,
  }
}
