// Turns a résumé into a box of tapes. Every tape is
//   { id, no, kind, title, role, years, line, pen, sides: [{ letter, about, tracks }] }
// and a track is { hand, print, joined, tag, href, links }: a short line in handwriting and the rest in print under it.
// `joined` says the print carries on the same sentence or text.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'contact']
export const PER_LAYER = 9
export const IN_BOX = PER_LAYER * 2
const PER_SIDE = 6
const HAND = 60 // letters that fit on a handwritten line

const chars = (t) => [...t].length
const sentences = (t) => (String(t || '').match(/[^.!?。！？؟]+(?:[.!?。！？؟]+["'”’)]*(?=\s|$|[^\x00-\x7f])|[.!?。！？؟]+(?=\S)[^.!?。！？؟]*)*[.!?。！？؟]*/gu) || []).map((x) => x.trim()).filter(Boolean)

// Cuts a text where a hand would lift: after its first sentence, at a comma, or between two words.
export function write(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim()
  if (chars(t) <= HAND) return { hand: t, print: '' }
  const first = sentences(t)[0] || t
  if (chars(first) <= HAND) return { joined: true, hand: first, print: t.slice(first.length).trim() }
  const letters = [...first]
  const most = Math.min(HAND, letters.length - 14) // never leave a single word behind
  let cut = -1
  for (let i = 22; i < most; i++) if (/[,;:،、，]/.test(letters[i])) cut = i + 1
  if (cut < 0) for (const m of first.matchAll(/ (?=(?:so|with|by|and|that|which|for|in|on|from|to|than) )/g)) if (m.index >= 24 && m.index <= most) cut = m.index
  if (cut < 0) for (let i = 12; i <= most; i++) if (letters[i] === ' ') cut = i
  if (cut < 0) cut = HAND
  const hand = letters.slice(0, cut).join('').trim()
  return { joined: true, hand, print: t.slice(letters.slice(0, cut).join('').length).trim() }
}

// Six tracks to a side. What does not fit is printed small under the sixth.
function fit(tracks) {
  if (tracks.length <= PER_SIDE) return tracks
  const last = tracks[PER_SIDE - 1]
  const more = tracks.slice(PER_SIDE).map((t) => [t.hand, t.print].filter(Boolean).join(' '))
  return [...tracks.slice(0, PER_SIDE - 1), { ...last, print: [last.print, ...more].filter(Boolean).join(' · '), links: tracks.slice(PER_SIDE - 1).flatMap((t) => t.links || []) }]
}

// years inside a sentence keep their order in scripts written from the right
const span = (a, b) => (period(a, b) ? `\u2066${period(a, b)}\u2069` : '')
const linkOf = (url) => (url ? [{ href: url, text: plainUrl(url) }] : [])
const stem = (w) => (/[^s]s$/.test(w) && w.length > 3 ? w.slice(0, -1) : w)
const words = (t) => (String(t || '').toLowerCase().match(/[\p{L}\p{N}+#]+/gu) || []).map(stem)

// A skill is on a tape when the tape's own text uses its last word ("Physical models": "Drawings, models and surveys").
const uses = (bag, skill) => {
  const w = words(skill)
  return w.length > 0 && bag.has(w[w.length - 1])
}

const start = (x) => String(x.startDate || '').slice(0, 7)
const end = (x) => (x.endDate ? String(x.endDate).slice(0, 7) : '9999')
const pad = (d, tail) => (d.length === 4 ? `${d}-${tail}` : d)
const within = (p, w) => {
  if (!p.startDate || !w.startDate) return false
  const a = pad(start(p), '12') // a bare year may fall anywhere in that year, so it is read kindly
  const b = p.endDate ? pad(end(p), '01') : a
  return a >= pad(start(w), '01') && b <= pad(end(w), '12')
}

function projectTracks(p) {
  const when = span(p.startDate, p.endDate)
  const facts = [when, p.keywords.join(', ')].filter(Boolean).join('. ')
  return { hand: p.name || host(p.url), print: [p.description, facts].filter(Boolean).join(' '), links: linkOf(p.url), notes: p.highlights }
}

// Each highlight gets a line of its own while the side has room, and joins its project's print when it has not.
function lay(projects) {
  const list = projects.map(projectTracks)
  const open = list.length + list.reduce((n, t) => n + t.notes.length, 0) <= PER_SIDE
  return list.flatMap(({ notes, ...t }) =>
    open ? [t, ...notes.map(write)] : [{ ...t, print: [t.print, ...notes.map((n) => (/[.!?]$/.test(n) ? n : `${n}.`))].filter(Boolean).join(' ') }]
  )
}

export function makeTapes(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((x) => SECTIONS.includes(x)) : SECTIONS
  const on = (k) => wanted.includes(k)
  const pens = ['ink', 'red', 'dark']
  const tapes = []

  // --- the tape made to explain all the rest
  const current = work[0]
  const who = [
    basics.label && { ...write(basics.label), then: place(basics.location) },
    ...paragraphs(basics.summary).map(write),
    extras.why && { ...write(paragraphs(extras.why).join(' ')), tag: 'why' },
    extras.how && { ...write(paragraphs(extras.how).join(' ')), tag: 'how' },
    extras.next && { ...write(paragraphs(extras.next).join(' ')), tag: 'next' },
  ].filter(Boolean).map(({ then, ...t }) => (then ? { ...t, print: [t.print, then].filter(Boolean).join('. '), joined: Boolean(t.print) } : t))
  if (!who.length && current) who.push({ hand: current.position || current.name, print: current.position ? current.name : '' })
  if (!who.length) who.push({ hand: basics.name, print: place(basics.location) })
  const away = [
    ...paragraphs(extras.outside).flatMap(sentences).map(write),
    ...interests.map((i) => ({ hand: i.name, print: i.keywords.join(', ') })),
  ].filter((t) => t.hand)
  tapes.push({
    kind: 'me',
    title: basics.name,
    role: basics.label,
    years: '',
    line: on('about') ? sentences(paragraphs(basics.summary)[0])[0] || basics.label || '' : basics.label,
    pen: 'ink',
    sides: on('about') ? [{ about: 'who I am', tracks: who }, { about: 'away from work', tracks: away }] : [{ about: 'who I am', tracks: [{ hand: basics.label || basics.name, print: place(basics.location) }] }],
  })

  // --- a tape for each job, with the projects that belong to it on the back
  const own = work.map(() => [])
  const loose = []
  for (const p of on('projects') ? projects : []) {
    const name = p.name.toLowerCase()
    let home = on('work') ? work.findIndex((w) => name.length > 3 && [w.summary, ...w.highlights].join(' ').toLowerCase().includes(name)) : -1
    const named = home >= 0
    if (home < 0 && on('work')) {
      const fits = work.map((w, i) => i).filter((i) => within(p, work[i]))
      if (fits.length === 1) home = fits[0]
    }
    if (home >= 0) own[home].push({ ...p, named })
    else loose.push(p)
  }
  const keywords = skills.flatMap((k) => (k.keywords.length ? k.keywords : [k.name]))
  if (on('work'))
    work.forEach((w, i) => {
      const said = sentences(w.summary).map(write)
      const did = w.highlights.map(write)
      const made = lay(own[i])
      const role = { hand: w.position || w.name, print: [w.position && w.name, span(w.startDate, w.endDate)].filter(Boolean).join(', '), links: linkOf(w.url) }
      const a = { about: 'what the job was', tracks: [role, ...said] }
      let b = { about: own[i].every((p) => p.named) ? 'what came out of it' : 'made in those years', tracks: made }
      if (made.length) a.tracks.push(...did)
      else if (did.length) b = { about: 'what came out of it', tracks: did }
      else {
        const bag = new Set(words([w.position, w.summary].join(' ')))
        b = { about: 'what I learned', tracks: on('skills') ? [...new Set(keywords.filter((k) => uses(bag, k)))].map((k) => ({ hand: k, print: '' })) : [] }
      }
      tapes.push({ kind: 'job', title: w.name || w.position, role: w.name ? w.position : '', years: period(w.startDate, w.endDate), pen: pens[(i + 1) % 3], sides: [a, b] })
    })

  // --- the red tape: projects that belong to no job, and the side project
  if (on('projects')) {
    const side = extras.sideProject
    const single = lay(loose)
    if (side.name) single.push({ hand: side.name, print: side.description, links: linkOf(side.url), tag: loose.length ? 'side project' : '' })
    const size = PER_SIDE * 2
    for (let v = 0; v * size < single.length; v++) {
      const part = single.slice(v * size, v * size + size)
      const title = loose.length ? 'Projects' : side.name
      tapes.push({
        kind: 'project',
        title: single.length > size ? `${title} ${v + 1}` : title,
        role: loose.length ? '' : 'side project',
        years: '',
        pen: 'dark',
        sides: [{ about: loose.length ? 'things I made' : 'made on the side', tracks: part.slice(0, PER_SIDE) }, { about: 'and these too', tracks: part.slice(PER_SIDE) }],
      })
    }
  }

  // --- a blank one with room for an answer
  const links = [
    basics.email && { hand: basics.email, print: 'Email', href: `mailto:${basics.email}` },
    basics.url && { hand: plainUrl(basics.url), print: 'Website', href: basics.url },
    ...basics.profiles.map((p) => ({ hand: p.username && p.network ? p.network : plainUrl(p.url), print: p.username && p.network ? p.username : p.network, href: p.url })),
  ].filter(Boolean)
  if (on('contact') && links.length) tapes.push({ kind: 'blank', title: 'Say hello', role: '', years: '', pen: 'red', sides: [{ about: 'where to find me', tracks: links.slice(0, 6) }, { about: 'and also here', tracks: links.slice(6) }] })

  // --- the oldest tapes, at the bottom
  if (on('education'))
    education.forEach((e) => {
      const what = [e.studyType, e.area].filter(Boolean).join(', ')
      const name = e.institution || what
      tapes.push({
        kind: 'school',
        title: name,
        role: e.institution ? what : '',
        years: period(e.startDate, e.endDate),
        pen: 'dark',
        sides: [{ about: 'what I studied', tracks: [{ hand: e.area || what || name, print: [e.area && e.studyType, e.institution, span(e.startDate, e.endDate)].filter(Boolean).join(', '), links: linkOf(e.url) }] }],
      })
    })

  const done = tapes.map((t, i) => ({
    ...t,
    id: i,
    no: i + 1,
    sides: t.sides.filter((x) => x.tracks.length).map((x, k) => ({ letter: 'AB'[k], about: x.about, tracks: x === t.sides[0] || t.kind !== 'blank' ? fit(x.tracks) : x.tracks })),
  }))
  return { tapes: done, layers: layer(done), skills: on('skills') ? sheet(skills, done) : [] }
}

// Nine to a layer. The tape on top stays on top, and the specials keep it company; schools go to the bottom.
function layer(tapes) {
  if (tapes.length <= PER_LAYER) return [tapes.map((t) => t.id)]
  const jobs = tapes.filter((t) => t.kind === 'job')
  const extra = tapes.filter((t) => t.kind === 'project').slice(0, 2).concat(tapes.filter((t) => t.kind === 'blank'))
  const top = [tapes[0], ...jobs.slice(0, PER_LAYER - 1 - extra.length), ...extra]
  const rest = tapes.filter((t) => !top.includes(t))
  // a school is the oldest tape there is, so it keeps its place in the box when old jobs have to give way
  const school = rest.filter((t) => t.kind === 'school').slice(0, 3)
  const others = rest.filter((t) => !school.includes(t))
  const low = [...others.slice(0, PER_LAYER - school.length), ...school]
  const left = rest.filter((t) => !low.includes(t))
  return [top, low, left].map((l) => l.map((t) => t.id)).filter((l) => l.length)
}

// The skills, each with the numbers of the tapes whose text uses it.
function sheet(skills, tapes) {
  const bags = tapes
    .filter((t) => t.kind === 'job' || t.kind === 'project' || t.kind === 'school')
    .map((t) => [t, new Set(words(t.kind === 'school' ? t.role : [t.role, ...t.sides.flatMap((x) => x.tracks.flatMap((k) => [k.hand, k.print]))].join(' ')))])
  const on = (k) => bags.filter(([, bag]) => uses(bag, k)).map(([t]) => t.id)
  return skills.filter((k) => k.name || k.keywords.length).map((k) => ({ name: k.name, on: k.keywords.length ? [] : on(k.name), items: k.keywords.map((w) => ({ name: w, on: on(w) })) }))
}
