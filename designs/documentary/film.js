// Cuts a film from a résumé: chapters, and in each chapter cues (one caption, quote or object
// at a time) with a still and a length. The transcript is written from the same list, so it
// holds everything, including what the film leaves out.
import { period, place, host } from '../../lib/format'
import { objectFor } from './stills'

export const SECTIONS = ['about', 'education', 'experience', 'projects', 'skills', 'outside', 'next', 'contact']
const LONGEST = 360 // seconds
const JOBS = 8 // jobs with a chapter of their own; older ones pass in a montage
const WORDS = 28 // the most words in one quote

const DENSE = /[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]|[\ud840-\ud87f][\udc00-\udfff]/g
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/g
const LETTER = /\p{L}/gu
const count = (text, re) => (text.match(re) || []).length

export const isRtl = (text) => count(text, RTL) * 2 > count(text, LETTER)
// slanting suits Latin, Greek and Cyrillic letters only
export const upright = (text) => count(text, /[^\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\P{L}]/gu) * 4 > count(text, LETTER)

// How much there is to read. Scripts without spaces between words are counted by character.
function words(text) {
  const dense = count(text, DENSE)
  const rest = text.replace(DENSE, ' ').split(/\s+/).filter(Boolean)
  return dense / 2 + rest.reduce((sum, w) => sum + Math.max(1, w.length / 12), 0)
}

export function clip(text, most = 60) {
  const all = [...text]
  if (all.length <= most) return text
  const cut = all.slice(0, most - 1).join('')
  const at = cut.lastIndexOf(' ')
  return `${(at > most * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,;:.–-]+$/, '')}…`
}

const paras = (text) => String(text || '').split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean)
const sentences = (text) => text.match(/[^.!?。！？؟।]+(?:[.!?。！？؟।]+["'”’)\]]*(?=\s|$|[^\x00-\u024f])|[.!?](?=\S)|$)/g)?.reduce((out, part) => {
    // a full stop inside "1.2 km" does not end a sentence
    // and neither does one after an initial, or one with a small letter behind it ("e.g. this")
    if (out.length && (/\b\p{Lu}\.$/u.test(out[out.length - 1]) || /^\s+\p{Ll}/u.test(part))) out[out.length - 1] += part
    else if (out.length && !/^\s/.test(part) && /[.!?]$/.test(out[out.length - 1]) && /[\x21-\u024f]$/.test(out[out.length - 1])) out[out.length - 1] += part
    else out.push(part)
    return out
  }, []).map((x) => x.trim()).filter(Boolean) || []

// One paragraph into pieces of at most 28 words. Nothing is reworded: pieces joined give the paragraph back.
function pieces(text) {
  const out = []
  for (const sentence of sentences(text)) {
    let rest = sentence
    while (words(rest) > WORDS) {
      const spaced = count(rest, DENSE) * 2 < rest.length
      const units = spaced ? rest.split(/(?<=\s)/) : [...rest]
      let head = ''
      let good = ''
      for (const u of units) {
        if (words(head + u) > WORDS) break
        head += u
        if (/[,;:–—、，；]\s*$/.test(head) && words(head) > WORDS * 0.45) good = head
      }
      const take = good || head || units[0]
      if (take.length >= rest.length) break
      out.push({ text: take.trim(), whole: false, on: true, back: rest !== sentence })
      rest = rest.slice(take.length).trim()
    }
    const last = out[out.length - 1]
    if (last?.whole && words(`${last.text} ${rest}`) <= WORDS) last.text += (text.includes(`${last.text} ${rest}`) ? ' ' : '') + rest
    else out.push({ text: rest, whole: rest === sentence, back: rest !== sentence })
  }
  // `on` and `back` say that the sentence runs on after this piece, or began before it
  return out
}

const span = (from, to) => {
  const at = (d, end) => {
    const [y, m] = d.split('-').map(Number)
    return y * 12 + (m ? m - 1 : end ? 11 : 0)
  }
  return from ? [at(from), to ? at(to, true) : 9999 * 12] : null
}

// Which job a project belongs beside: the one whose years it shares most of.
function jobFor(project, work) {
  const p = span(project.startDate || project.endDate, project.endDate || project.startDate)
  if (!p) return -1
  let best = -1
  let most = 0
  work.forEach((w, i) => {
    const j = span(w.startDate, w.endDate)
    if (!j) return
    const shared = Math.min(p[1], j[1]) - Math.max(p[0], j[0]) + 1
    if (shared > most) [best, most] = [i, shared]
  })
  return best
}

const join = (list, by = ', ') => list.filter(Boolean).join(by)

export const TITLES = {
  about: 'What do you do?',
  why: 'Why this work?',
  education: 'Where did you study?',
  montage: 'The early years',
  projects: 'From the archive',
  skills: 'How do you work?',
  outside: 'And outside work?',
  next: 'What comes next?',
  contact: 'Credits',
}

export function cutFilm(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (key) => wanted.includes(key)
  const title = (key) => (typeof settings?.titles?.[key] === 'string' && settings.titles[key].trim()) || TITLES[key]
  const pace = settings?.pace >= 80 && settings?.pace <= 320 ? settings.pace : 190
  const read = (text, least = 3.4) => Math.max(least, 1.7 + (words(text) * 60) / pace)

  const role = clip(basics.label)
  const home = place(basics.location)
  const chapters = []
  const chapter = (id, name, extra) => {
    const c = { id, title: name, cues: [], ...extra }
    chapters.push(c)
    return c
  }
  // `answer` is what opens beside a cue when the visitor stops on it
  const quotes = (c, text, still, answer, most = 3) => {
    let shown = 0
    paras(text).forEach((p) =>
      pieces(p).forEach((q) => {
        c.cues.push({ kind: 'quote', ...q, still, answer, cut: shown >= most, dur: read(q.text, 4.6), rank: shown })
        shown++
      })
    )
  }

  /* the opening */
  const lines = paras(basics.summary).flatMap(sentences)
  const sayIt = lines.length > 1 && [...lines[0]].length <= 96
  const newest = work[0] ? join([work[0].position, work[0].name]) : ''
  const second = sayIt ? lines[0] : role || clip(newest) || home
  const opening = { scene: 'landscape', seed: `${home || basics.name} opening`, water: true, key: 'opening' }
  chapter('opening', '').cues.push({ kind: 'lower', a: basics.name, b: second, full: second === role ? basics.label : second, corner: second === home ? '' : home, still: opening, dur: read(`${basics.name} ${second}`, 9) })

  /* about: the summary, then the reason */
  if (on('about') && (basics.summary || extras.why)) {
    if (basics.summary) {
      const c = chapter('about', title('about'))
      const still = { scene: 'room', seed: `${basics.name} room`, key: 'room' }
      const answer = { title: c.title, paragraphs: paras(basics.summary) }
      c.cues.push({ kind: 'title', a: c.title, b: join([role, sayIt || !role ? '' : home]), full: basics.label, still, dur: 4 })
      // the sentence already read out in the opening is not read out twice
      const [p1, ...others] = paras(basics.summary)
      const left = sayIt ? p1.slice(p1.indexOf(lines[0]) + lines[0].length).trim() : p1
      quotes(c, [left, ...others].filter(Boolean).join('\n\n'), still, answer)
    }
    if (extras.why) {
      const c = chapter('why', title('why'))
      const still = { scene: 'landscape', seed: `${basics.name} why`, water: false, front: 'tree', key: 'why' }
      c.cues.push({ kind: 'title', a: c.title, still, dur: 3.2 })
      quotes(c, extras.why, still, { title: c.title, paragraphs: paras(extras.why) })
    }
  }

  /* education, oldest first */
  if (on('education') && education.length) {
    const c = chapter('education', title('education'))
    const kinds = ['hall', 'columns']
    ;[...education].reverse().forEach((e, i) => {
      const course = join([e.studyType, e.area], ' ')
      c.cues.push({
        kind: 'lower',
        a: e.institution,
        b: join([clip(course), period(e.startDate, e.endDate)]),
        full: join([course, period(e.startDate, e.endDate)]),
        still: { scene: 'building', kind: kinds[i % 2], seed: `${e.institution} school`, key: `school${i}` },
        url: e.url,
        dur: read(`${e.institution} ${course}`, 5),
      })
    })
  }

  /* projects: laid into the chapter of the job whose years they share */
  let objects = 0
  const insert = (c, p, kind) => {
    const years = p.startDate || p.endDate ? period(p.startDate, p.endDate) : ''
    const [{ text: first, on: runs } = { text: '' }, ...more] = paras(p.description).flatMap(pieces)
    const n = objects++
    const still = { scene: 'object', kind: objectFor(n), seed: `${p.name} ${n}`, key: `object${n}` }
    const answer = { title: p.name, paragraphs: paras(p.description), points: p.highlights || [], note: (p.keywords || []).join(', '), url: p.url, quoted: true }
    c.cues.push({ kind: 'insert', a: p.name, b: first, on: runs, years: kind || years, still, answer, note: answer.note, url: p.url, dur: read(`${p.name} ${first}`, 4.4) })
    for (const q of [...more, ...answer.points.flatMap(pieces)]) c.cues.push({ kind: 'quote', ...q, still, answer, cut: true, dur: 0 })
  }
  const homes = projects.map((p) => (on('experience') ? jobFor(p, work.slice(0, JOBS)) : -1))

  /* experience, oldest first */
  if (on('experience') && work.length) {
    const places = [
      { scene: 'street' },
      { scene: 'building', kind: 'works' },
      { scene: 'room', flip: true },
      { scene: 'street', dusk: true },
      { scene: 'landscape', flip: true, water: true, front: 'jetty' },
      { scene: 'building', kind: 'columns', dusk: true },
      { scene: 'room', dusk: true },
      { scene: 'building', kind: 'works', dusk: true, flip: true },
    ]
    const older = work.slice(JOBS).reverse()
    if (older.length) {
      const c = chapter('montage', title('montage'), { years: period(older[0].startDate || '', older[older.length - 1].endDate || older[older.length - 1].startDate || '') })
      older.forEach((w, i) => {
        const text = join([w.position, period(w.startDate, w.endDate)])
        c.cues.push({ kind: 'lower', a: w.name, b: join([clip(w.position), period(w.startDate, w.endDate)]), full: text, still: { ...places[(i + 3) % places.length], seed: `${w.name} ${i} early`, key: `early${i}` }, url: w.url, dur: 3, montage: true })
        for (const q of [...paras(w.summary).flatMap(pieces), ...w.highlights.flatMap(pieces)]) c.cues.push({ kind: 'quote', ...q, cut: true, dur: 0 })
      })
    }
    work.slice(0, JOBS).reverse().forEach((w, i, all) => {
      const years = w.startDate || w.endDate ? period(w.startDate, w.endDate) : ''
      const c = chapter(`job${i}`, w.name, { years, job: true, url: w.url })
      const base = places[i % places.length]
      const still = { ...base, seed: `${w.name} ${i}`, key: `job${i}` }
      const said = [...paras(w.summary), ...w.highlights]
      c.cues.push({ kind: 'lower', a: w.name, b: join([clip(w.position), years]), full: w.position || years, still, dur: read(`${w.name} ${w.position}`, 5) })
      if (said.length) {
        // the quotes get a still of their own
        const inside = [{ scene: 'room' }, { scene: 'map', stops: i + 1 + older.length }, { scene: 'landscape', water: i % 2 === 1, front: 'tree' }][i % 3]
        const second = { ...inside, flip: i % 2 === 0, dusk: i % 4 === 2, seed: `${w.name} ${i} inside`, key: `job${i}b` }
        quotes(c, said.join('\n\n'), second, { title: w.name, paragraphs: paras(w.summary), points: w.highlights }, all.length > 5 ? 2 : 3)
      }
      if (on('projects')) projects.map((p, k) => [p, homes[k]]).filter(([, k]) => k === all.length - 1 - i).reverse().forEach(([p]) => insert(c, p))
    })
  }
  if (on('projects')) {
    const loose = projects.filter((_, k) => homes[k] < 0)
    if (loose.length) {
      const c = chapter('projects', title('projects'))
      loose.forEach((p) => insert(c, p))
    }
  }

  /* skills: one slow move along a table */
  if (on('skills') && (skills.length || extras.how)) {
    const c = chapter('skills', title('skills'))
    const still = { scene: 'table', seed: `${basics.name} table`, key: 'table', move: true }
    c.cues.push({ kind: 'title', a: c.title, still, dur: 3.2 })
    if (extras.how) quotes(c, extras.how, still, { title: c.title, paragraphs: paras(extras.how) })
    skills.forEach((k) => c.cues.push({ kind: 'skill', a: k.name, items: k.keywords, still, dur: read(`${k.name} ${k.keywords.join(' ')}`, 3.6) }))
  }

  /* life outside work, and the side project */
  if (on('outside') && (extras.outside || interests.length || extras.sideProject.name)) {
    const c = chapter('outside', title('outside'))
    const still = { scene: 'landscape', seed: `${basics.name} outside`, water: true, front: 'jetty', dusk: true, flip: true, key: 'outside' }
    if (extras.outside || interests.length) c.cues.push({ kind: 'title', a: c.title, still, dur: 3.2 })
    if (extras.outside) quotes(c, extras.outside, still, { title: c.title, paragraphs: paras(extras.outside), note: interests.map((i) => i.name).join(', ') }, 2)
    if (interests.length) {
      const items = interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name))
      c.cues.push({ kind: 'skill', a: '', items, still, cut: Boolean(extras.outside), dur: read(items.join(' '), 3.6) })
    }
    if (extras.sideProject.name) insert(c, extras.sideProject, 'Side project')
  }

  if (on('next') && extras.next) {
    const c = chapter('next', title('next'))
    const still = { scene: 'map', stops: Math.max(1, work.length), on: true, seed: `${basics.name} next`, key: 'next' }
    c.cues.push({ kind: 'title', a: c.title, still, dur: 3.2 })
    quotes(c, extras.next, still, { title: c.title, paragraphs: paras(extras.next) })
  }

  /* credits, then the end card */
  const contact = !on('contact')
    ? []
    : [
        basics.email && { name: basics.email, kind: 'Email', href: `mailto:${basics.email}` },
        basics.url && { name: host(basics.url), kind: 'Website', href: basics.url },
        ...basics.profiles.map((p) => ({ name: p.network || host(p.url), kind: p.username, href: p.url })),
      ].filter(Boolean)
  const end = chapter('end', title('contact'), { contact })
  const last = { ...opening, dusk: true, seed: opening.seed, key: 'end' }
  const cast = on('experience') ? work.slice(0, 6).map((w) => [clip(w.position, 44), clip(w.name, 44)]) : []
  if (on('education')) cast.push(...education.slice(0, 2).map((e) => [clip(join([e.studyType, e.area], ' '), 44), clip(e.institution, 44)]))
  if (cast.length) end.cues.push({ kind: 'credits', a: basics.name, rows: cast, still: last, dur: Math.min(12, read(cast.flat().join(' '), 5)) })
  end.cues.push({ kind: 'end', a: basics.name, b: role && role !== second ? role : '', links: contact, still: last, dur: 6 })

  /* the length: over six minutes, the last quotes of each chapter are left out until it fits */
  const all = chapters.flatMap((c) => c.cues)
  const firsts = new Set(chapters.map((c) => c.cues[0]))
  const running = () => all.reduce((sum, q) => sum + (q.cut ? 0 : q.dur), 0)
  for (const [kind, rank] of [['quote', 2], ['quote', 1], ['insert', 0], ['skill', 0]])
    for (let i = all.length - 1; i >= 0 && running() > LONGEST; i--) if (all[i].kind === kind && !all[i].cut && (all[i].rank || 0) >= rank && all[i].rank !== 0 && !firsts.has(all[i])) all[i].cut = true
  const over = running() / LONGEST
  if (over > 1) all.forEach((q) => (q.dur = Math.max(1.5, q.dur / over)))

  /* number everything */
  const cues = []
  let t = 0
  chapters.forEach((c, k) => {
    c.start = t
    c.cues.forEach((q, j) => {
      q.id = `${c.id}-${j}`
      q.chapter = k
      if (q.cut) return
      q.i = cues.length
      q.start = t
      t += q.dur
      cues.push(q)
    })
    c.dur = t - c.start
    c.first = c.cues.find((q) => !q.cut).i
    c.still = c.cues.find((q) => q.still).still
  })
  // how long each still stays up, which is how long it takes to push in
  cues.forEach((q, i) => {
    if (i && cues[i - 1].still.key === q.still.key) return
    let j = i
    let up = 0
    while (j < cues.length && cues[j].still.key === q.still.key) up += cues[j++].dur
    for (let k = i; k < j; k++) {
      cues[k].from = q.start
      cues[k].up = up
    }
  })
  // stopping on a cue opens the full answer only when there is more of it than was shown
  cues.forEach((q) => {
    if (!q.answer) return
    const a = q.answer
    const whole = join([...a.paragraphs, ...(a.points || [])], ' ')
    q.more = whole !== (q.kind === 'quote' ? q.text : q.b) || Boolean(a.url && q.kind === 'insert')
  })
  // in right-to-left scripts the words stand on the right, so every still is turned round
  const rtl = isRtl(`${basics.name} ${basics.summary} ${basics.label}`)
  if (rtl) for (const still of new Set(cues.map((q) => q.still))) still.flip = !still.flip
  return { chapters, cues, length: t, role, home, contact, rtl }
}

export const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`
