// Turns a résumé into a rack of cards: what is on each card, which face it hangs on, and in which pocket.
import { host, place, plainUrl, year } from '../../lib/format'
import { SCENES, TIMES, seedOf } from './scenes'
import { isForeign, isRtl, isWide } from './lettering'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'contact']
export const WORDS = 60 // what fits on the back of a postcard
const MOST = 430 // and in letters, for very long words
const FACE = 6
const MIN_FACES = 3
const MAX_FACES = 8
const SHEET = 12 // stamps to a sheet

const clean = (t) => String(t || '').replace(/\s+/g, ' ').trim()
const sentences = (t) => clean(t).split(/(?<=[.!?…])\s+|(?<=[。！？])/).filter(Boolean)
const stop = (t) => (/[\p{L}\p{N})"”’]$/u.test(t) ? t + '.' : t)
// two Chinese or Japanese characters count as a word
const words = (t) => clean(t).split(' ').reduce((n, w) => n + Math.max(1, Math.ceil([...w].filter(isWide).length / 2)), 0)

// Whole sentences until the card is full. Only a first sentence too long for any card is cut.
function write(...parts) {
  const all = parts.flat().flatMap((p) => sentences(stop(clean(p))))
  let out = ''
  for (const s of all) {
    const next = out ? `${out} ${s}` : s
    if (words(next) > WORDS || next.length > MOST) break
    out = next
  }
  if (out || !all.length) return out
  let cut = ''
  for (const w of all[0].split(' ')) {
    const next = cut ? `${cut} ${w}` : w
    if (words(next) > WORDS - 1 || next.length > MOST) break
    cut = next
  }
  return (cut || [...all[0]].slice(0, WORDS).join('')).replace(/[\s,;:]+$/, '') + '…'
}

// ---- dates

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const month = (d) => MONTHS[Number(String(d).slice(5, 7)) - 1] || ''
const longDate = (d) => [month(d), year(d)].filter(Boolean).join(' ')
const markDate = (d) => [Number(String(d).slice(8, 10)) || '', month(d).slice(0, 3), year(d)].filter(Boolean).join(' ')

function span(start, end) {
  if (!start) return end ? longDate(end) : ''
  if (!end) return `${longDate(start)} to now`
  const [a, b] = [longDate(start), longDate(end)]
  return a === b ? a : `${a} to ${b}`
}
function mark(start, end) {
  if (!start) return end ? [markDate(end)] : []
  const [a, b] = [markDate(start), end ? markDate(end) : 'now']
  return a === b ? [a] : [a, `to ${b}`]
}

// "I worked here as a designer": only for a job the résumé says nothing else about
function asA(position) {
  const plain = /^\p{Lu}[\p{Ll}\s-]*$/u.test(position) && /\p{Script=Latin}/u.test(position) && position.split(' ').length < 4 && !/ of /.test(position)
  if (!plain) return position
  const p = position[0].toLowerCase() + position.slice(1)
  return `${/^[aeiou]/.test(p) ? 'an' : 'a'} ${p}`
}

const link = (url, text) => ({ text: text || plainUrl(url), href: url })
const byName = (map, name) => {
  if (!map || typeof map !== 'object' || Array.isArray(map)) return undefined
  const key = Object.keys(map).find((k) => clean(k).toLowerCase() === clean(name).toLowerCase())
  return key === undefined ? undefined : map[key]
}

// ---- the picture on the front: the kind of place, from the words of the résumé

function painter(settings) {
  const used = {}
  let recent = [] // the last three views, so that no two alike hang side by side or one above the other
  let turn = 0
  return (name, strong, weak = '') => {
    const seed = seedOf(`${name}|${turn}`)
    const told = byName(settings?.scenes, name)
    let scene = SCENES[told] ? told : ''
    if (!scene) {
      const plain = (t) => ` ${String(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `
      const a = plain(strong)
      const b = plain(weak)
      const keys = Object.keys(SCENES)
      // words decide first; a view already on the rack has to earn its second showing
      const score = (k, i) => {
        const hit = SCENES[k].words
        const said = hit.reduce((n, w) => n + (a.includes(` ${w}`) ? 4 : 0) + (b.includes(` ${w}`) ? 1.5 : 0), 0)
        return said - (used[k] || 0) * 3 - (recent.includes(k) ? 20 : 0) + ((seed + i * 7) % keys.length) / keys.length / 2
      }
      scene = keys.map((k, i) => [score(k, i), k]).sort((x, y) => y[0] - x[0])[0][1]
    }
    used[scene] = (used[scene] || 0) + 1
    recent = [scene, ...recent].slice(0, 3)
    const time = TIMES[(seed + turn++) % TIMES.length]
    return { scene, time, seed }
  }
}

// ---- the cards

function cardsOf(resume, settings, sections) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const on = (k) => sections.includes(k)
  const paint = painter(settings)
  const where = place(basics.location)
  const own = (name, auto) => {
    const m = byName(settings?.messages, name)
    return typeof m === 'string' && clean(m) ? write(m) : auto
  }
  const card = (kind, name, rest) => {
    const message = own(name, rest.message || '')
    return { kind, name, dates: '', mark: [], address: [], ...rest, message, rtl: isRtl(message || name), foreign: isForeign(message) }
  }

  const summary = sentences(basics.summary)
  const from = [basics.name, basics.label, where].filter(Boolean).map((text) => ({ text }))
  const home = []
  if (on('about')) {
    const away = extras.outside || (interests.length ? `Away from work: ${interests.map((i) => i.name).filter(Boolean).join(', ')}.` : '')
    const rest = summary.slice(1).join(' ')
    const message = write(rest, away) || write(basics.summary)
    if (message || where) {
      home.push(card('about', basics.location.city || 'Home', { greet: true, message, address: from, ...paint('home', 'home', where) }))
    }
  }

  const jobs = !on('work')
    ? []
    : work.map((w) => {
        const name = clean(w.name || w.position) || 'Work'
        const dates = span(w.startDate, w.endDate)
        const plain = w.position ? `I ${w.endDate ? 'worked' : 'work'} here as ${asA(w.position)}` : ''
        return card('work', name, {
          greet: true,
          dates,
          years: [year(w.startDate), w.endDate ? year(w.endDate) : 'now'],
          mark: mark(w.startDate, w.endDate),
          message: write(w.summary, w.highlights) || write(plain),
          address: [w.name && w.position && { text: w.position }, dates && { text: dates }, w.url && link(w.url)].filter(Boolean),
          ...paint(name, `${w.name} ${w.position}`, `${w.summary} ${w.highlights.join(' ')}`),
        })
      })

  const after = []
  if (on('about')) {
    if (extras.how || extras.why)
      after.push(card('about', extras.how ? 'How I work' : 'Why I do it', { message: write(extras.why, extras.how), address: from, ...paint('how', 'workshop', extras.how) }))
    if (extras.next) after.push(card('about', 'Next stop', { message: write(extras.next), address: from, ...paint('next', 'rail', extras.next) }))
  }

  const pieces = !on('projects')
    ? []
    : projects.map((p, i) => {
        const name = clean(p.name) || 'Untitled'
        const dates = p.startDate || p.endDate ? span(p.startDate, p.endDate) : ''
        return card('project', name, {
          ground: i,
          dates,
          mark: mark(p.startDate, p.endDate),
          message: write(p.description, p.highlights) || 'I made this one.',
          address: [p.keywords.length > 0 && { text: p.keywords.slice(0, 4).join(', ') }, dates && { text: dates }, p.url && link(p.url)].filter(Boolean),
          ...paint(name, name, `${p.description} ${p.keywords.join(' ')}`),
        })
      })
  const side = extras.sideProject
  if (on('projects') && side.name) {
    pieces.push(
      card('project', clean(side.name), {
        ground: pieces.length,
        message: write(side.description) || 'I make this one in my own time.',
        address: [{ text: 'A side project' }, side.url && link(side.url)].filter(Boolean),
        ...paint(side.name, side.name, side.description),
      })
    )
  }

  const last = []
  if (on('skills')) {
    const stamps = skills.flatMap((g, i) => (g.keywords.length ? g.keywords.map((k) => ({ text: clean(k), group: clean(g.name), hue: i })) : [{ text: clean(g.name), group: '', hue: i }])).filter((s) => s.text)
    for (let i = 0; i < stamps.length; i += SHEET) {
      last.push({ kind: 'skills', name: i ? 'More skills' : 'Skills', dates: '', mark: [], address: [], message: '', stamps: stamps.slice(i, i + SHEET), seed: i })
    }
  }
  if (on('education')) {
    for (const e of education) {
      const name = clean(e.institution || e.area || e.studyType) || 'School'
      const what = [e.studyType, e.area].filter(Boolean).join(' in ')
      const dates = e.startDate || e.endDate ? span(e.startDate, e.endDate) : ''
      last.push(
        card('education', name, {
          greet: true,
          dates,
          mark: e.endDate ? [markDate(e.endDate)] : e.startDate ? [`since ${year(e.startDate)}`] : [],
          message: write(
            e.endDate
              ? [e.area ? `I studied ${e.area} here` : 'I studied here', e.studyType ? `What I took home: ${e.studyType}` : '']
              : [e.area ? `I am studying ${e.area} here` : 'I am studying here', e.studyType ? `What I am here for: ${e.studyType}` : '']
          ),
          address: [e.institution && what && { text: what }, dates && { text: dates }, e.url && link(e.url)].filter(Boolean),
          ...paint(name, 'school', `${e.institution} ${e.area}`),
        })
      )
    }
  }

  let reply = null
  const lines = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.filter((p) => p.url).map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  if (on('contact') && lines.length) reply = { kind: 'contact', name: 'Write back', dates: '', mark: [], message: '', address: lines, email: basics.email, to: basics.name, seed: 3 }

  return { home, jobs, after, pieces, last, reply }
}

// When there are more cards than pockets, the oldest share one card that lists them.
function fold(list, room, name) {
  if (list.length <= room) return list
  const keep = list.slice(0, room - 1)
  const rest = list.slice(room - 1)
  const first = rest[0]
  return [...keep, { ...first, name, greet: false, dates: '', mark: [], message: '', foreign: false, rtl: false, address: [], list: rest.map((c) => ({ text: c.name, dates: c.dates, href: c.address.find((a) => a.href)?.href })) }]
}

// Views the résumé's own cards do not show come first. Five and twelve share no factor, so each comes round once before any is repeated.
function spare(i, cards) {
  const all = Object.keys(SCENES).map((_, k, list) => list[(k * 5 + 1) % list.length])
  const shown = new Set(cards.map((c) => c.scene))
  const keys = [...all.filter((k) => !shown.has(k)), ...all.filter((k) => shown.has(k))]
  return { kind: 'spare', scene: keys[i % keys.length], time: TIMES[(i * 2 + Math.floor(i / keys.length)) % TIMES.length], seed: 100 + i }
}

const KINDS = { about: 'Home', work: 'Work', project: 'Projects', skills: 'Skills', education: 'Study', contact: 'Write back' }
const nameFace = (cards) => [...new Set(cards.map((c) => KINDS[c.kind]).filter(Boolean))].join(', ') || 'Greetings'

export function build(resume, settings) {
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const sections = [...new Set(wanted)].filter((k) => SECTIONS.includes(k))
  const all = cardsOf(resume, settings, sections)

  let faces
  let caps = { jobs: 99, pieces: 99 }
  for (;;) {
    const jobs = fold(all.jobs, caps.jobs, 'Earlier work')
    const pieces = fold(all.pieces, caps.pieces, 'More projects')
    // the first group is the person and their jobs, then what they made, then the rest
    let groups = [[...all.home, ...jobs, ...all.after], pieces, [...all.last, ...(all.reply ? [all.reply] : [])]].filter((g) => g.length)
    // a short group moves into the free pockets of the one before it
    groups = groups.reduce((out, g) => {
      const prev = out[out.length - 1]
      const free = prev ? (FACE - (prev.length % FACE)) % FACE : 0
      if (prev && (g.length <= free || prev.length + g.length <= FACE)) prev.push(...g)
      else out.push([...g])
      return out
    }, [])
    faces = groups.reduce((n, g) => n + Math.ceil(g.length / FACE), 0)
    if (faces <= MAX_FACES || (jobs.length < 3 && pieces.length < 3)) {
      let n = 0
      const slots = []
      const taken = groups.flat()
      groups.forEach((g, i) => {
        const end = i === groups.length - 1
        const mail = end && all.reply ? g.pop() : null
        slots.push(...g)
        while ((slots.length + (mail ? 1 : 0)) % FACE || (end && slots.length + (mail ? 1 : 0) < MIN_FACES * FACE)) slots.push(spare(n++, taken))
        if (mail) slots.push(mail)
      })
      while (slots.length < MIN_FACES * FACE) slots.push(spare(n++, taken))
      const cards = slots.map((c, i) => ({ ...c, id: `c${i}` }))
      return { cards, wide: tell(chunk(cards, 6)), narrow: tell(thin(chunk(cards, 3))), sign: signOf(resume, settings) }
    }
    if (jobs.length >= pieces.length) caps = { ...caps, jobs: jobs.length - 1 }
    else caps = { ...caps, pieces: pieces.length - 1 }
  }
}

const face = (cards) => ({ cards, title: nameFace(cards) })
const chunk = (cards, n) => Array.from({ length: Math.ceil(cards.length / n) }, (_, i) => face(cards.slice(i * n, i * n + n)))
// on a phone a stop with nothing but views is left out, down to three stops
const thin = (stops) => {
  const out = [...stops]
  for (let i = out.length - 1; i >= 0 && out.length > MIN_FACES; i--) if (out[i].cards.every((c) => c.kind === 'spare')) out.splice(i, 1)
  return out
}

// two faces with one name are told apart by their years, or by a number
const tell = (stops) =>
  stops.map((f, i) => {
    const same = stops.filter((g) => g.title === f.title)
    if (same.length < 2) return f
    const jobs = f.cards.filter((c) => c.kind === 'work' && c.years?.[0])
    if (jobs.length) return { ...f, title: `Work, ${jobs[jobs.length - 1].years[0]} to ${jobs[0].years[1]}` }
    return { ...f, title: `${f.title} ${stops.slice(0, i + 1).filter((g) => g.title === f.title).length}` }
  })

function signOf({ basics }, settings) {
  const told = clean(settings?.sentence)
  let line = told || sentences(basics.summary)[0] || ''
  if (line.length > 120) line = line.slice(0, 118).replace(/\s+\S*$/, '').replace(/[\s,;:]+$/, '') + '…'
  const label = basics.label.length > 64 ? basics.label.slice(0, 62).replace(/\s+\S*$/, '') + '…' : basics.label
  return { name: basics.name, line, small: [label, basics.location.city].filter(Boolean).join(' · ') }
}
