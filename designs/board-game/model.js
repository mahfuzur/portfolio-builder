// Turns a résumé into the squares of the board, in the order the token meets them.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

export const SECTIONS = ['about', 'education', 'work', 'projects', 'skills', 'chance', 'contact']
const MOST_STARS = 40
const MOST_CHANCE = 8

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const LETTER = /\p{L}/gu
export const isRtl = (text) => {
  const all = (text.match(LETTER) || []).length
  return all > 0 && (text.match(RTL) || []).length > all / 2
}

// The first sentence of a text, for the line on the box lid.
export function firstSentence(text) {
  const first = paragraphs(text)[0] || ''
  const m = first.match(/^.+?[.!?。！？؟]+(?=\s|$|[^\x00-\x7f])/u)
  return (m ? m[0] : first).trim()
}

const sentences = (text) =>
  paragraphs(text)
    .flatMap((p) => p.match(/[^.!?。！？؟]+(?:[.!?。！？؟]+["'”’)]*|$)(?=\s|$|[^\x00-\x7f])/gu) || [p])
    .map((t) => t.trim())
    .filter(Boolean)

// Lists come newest first. Oldest first here; by date when every item has one.
function oldestFirst(list) {
  const turned = [...list].reverse()
  const from = (x) => x.startDate || x.endDate
  return turned.every(from) ? turned.sort((a, b) => from(a).localeCompare(from(b))) : turned
}

// `count` places spread evenly over 0..size-1
const spread = (count, size) => Array.from({ length: count }, (_, i) => Math.floor(((i + 0.5) * size) / count))

export function buildModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)

  const study = !on('education')
    ? []
    : oldestFirst(education).map((e) => {
        const degree = [e.studyType, e.area].filter(Boolean).join(' in ')
        return {
          kind: 'study',
          title: degree || e.institution,
          sub: degree ? e.institution : '',
          when: period(e.startDate, e.endDate),
          short: year(e.endDate || e.startDate),
          url: e.url,
        }
      })

  const jobs = !on('work')
    ? []
    : oldestFirst(work).map((w) => ({
        kind: 'job',
        start: w.startDate,
        title: w.position || w.name,
        sub: w.position ? w.name : '',
        when: period(w.startDate, w.endDate),
        short: year(w.startDate || w.endDate),
        text: paragraphs(w.summary),
        points: w.highlights,
        url: w.url,
      }))

  const made = !on('projects')
    ? []
    : oldestFirst(projects).map((p) => ({
        kind: 'project',
        start: p.startDate || p.endDate,
        title: p.name,
        when: period(p.startDate, p.endDate),
        short: year(p.startDate || p.endDate),
        text: paragraphs(p.description),
        points: p.highlights,
        tags: p.keywords,
        url: p.url,
      }))
  if (on('projects') && extras.sideProject.name)
    made.push({
      kind: 'project',
      side: true,
      title: extras.sideProject.name,
      text: paragraphs(extras.sideProject.description),
      url: extras.sideProject.url,
    })

  // A project stands after the last job that had begun when it started. Without dates nobody can say, so it goes last.
  const dated = jobs.length > 0 && jobs.every((j) => j.start)
  const after = jobs.map(() => [])
  const early = []
  const last = []
  for (const p of made) {
    if (!p.start || !dated) last.push(p)
    else {
      let at = -1
      jobs.forEach((j, i) => {
        const n = Math.min(p.start.length, j.start.length)
        if (p.start.slice(0, n) >= j.start.slice(0, n)) at = i
      })
      ;(at < 0 ? early : after[at]).push(p)
    }
  }
  const items = [...study, ...early, ...jobs.flatMap((j, i) => [j, ...after[i]]), ...last]

  // At most forty starred squares: past that the oldest share the first one.
  let stars = items.map((x) => ({ type: 'star', kind: x.kind, title: x.title, short: x.short, entries: [x] }))
  if (stars.length > MOST_STARS) {
    const shared = items.slice(0, items.length - MOST_STARS + 1)
    const years = shared.map((x) => x.short).filter(Boolean).sort()
    const count = (k) => shared.filter((x) => x.kind === k).length
    const kind = ['job', 'project', 'study'].sort((a, b) => count(b) - count(a))[0]
    stars = [
      { type: 'star', kind, title: `The first ${shared.length}`, short: years.length ? [...new Set([years[0], years.at(-1)])].join('–') : '', entries: shared },
      ...stars.slice(shared.length),
    ]
  }

  // squares are told apart on the board: two jobs with one title show their employers instead
  stars.forEach((x) => {
    const twin = stars.some((y) => y !== x && y.title === x.title)
    x.face = (twin && x.entries.length === 1 && x.entries[0].sub) || x.title
  })

  // Tools: every skill is a labelled token, dealt out over the job squares in the résumé's own order.
  const areas = !on('skills') ? [] : skills.map((k, a) => ({ name: k.name, tools: (k.keywords.length ? k.keywords : [k.name]).map((t) => ({ name: t, area: a })) }))
  const tools = areas.flatMap((a) => a.tools)
  tools.forEach((t, i) => (t.id = i))
  const hands = ['job', 'project', 'study'].map((k) => stars.filter((x) => x.entries.some((e) => e.kind === k))).find((l) => l.length) || []
  const start = {
    type: 'start',
    title: 'Start',
    about: on('about') ? [...paragraphs(basics.summary), ...paragraphs(extras.why)] : [],
    how: on('about') ? paragraphs(extras.how) : [],
    where: place(basics.location),
    label: basics.label,
  }
  if (hands.length) hands.forEach((x, i) => (x.tools = tools.slice(Math.round((i * tools.length) / hands.length), Math.round(((i + 1) * tools.length) / hands.length))))
  else start.tools = tools

  const home = {
    type: 'home',
    title: 'Home',
    next: on('about') ? paragraphs(extras.next) : [],
    links: !on('contact')
      ? []
      : [
          basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
          basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
          ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
        ].filter(Boolean),
  }

  // Chance cards: the life outside work.
  const deck = !on('chance')
    ? []
    : [
        ...sentences(extras.outside).map((text) => ({ text })),
        ...interests.map((i) => ({ title: i.name, text: i.keywords.join(', ') })),
      ]

  // The path between: one to three plain squares in every gap, more on a very short track.
  const gaps = stars.length + 1
  const plain = (i) => {
    if (stars.length === 0) return 7
    if (stars.length === 1) return 4 + (i % 2)
    if (stars.length < 4) return 3
    if (stars.length < 14) return 2 + (i % 2)
    if (stars.length < 24) return 1 + (i % 2)
    return 1
  }
  const luck = new Set(spread(Math.min(deck.length, MOST_CHANCE, Math.ceil(gaps / 2)), gaps))
  const squares = [start]
  for (let i = 0; i < gaps; i++) {
    const n = plain(i)
    for (let k = 0; k < n; k++) squares.push(luck.has(i) && k === (n >> 1) ? { type: 'chance', title: 'Chance' } : { type: 'plain', title: 'Path' })
    squares.push(i < stars.length ? stars[i] : home)
  }
  // plain squares take the three colours in turn, never the colour of the square before them
  const inks = ['teal', 'coral', 'mustard']
  const INK = { job: 'teal', project: 'coral', study: 'mustard' }
  let turn = 0
  squares.forEach((q, i) => {
    q.i = i
    if (q.type === 'star') q.ink = INK[q.kind]
    if (q.type === 'plain') {
      const beside = [squares[i - 1]?.ink, squares[i + 1]?.type === 'star' ? INK[squares[i + 1].kind] : '']
      do turn++
      while (beside.includes(inks[turn % 3]))
      q.ink = inks[turn % 3]
    }
  })

  return {
    name: basics.name,
    label: basics.label,
    line: on('about') ? firstSentence(basics.summary || extras.why) : '',
    rtl: isRtl(basics.name + basics.summary + work.map((w) => w.position + w.name).join('')),
    squares,
    deck,
    areas,
    tools,
    kinds: ['study', 'job', 'project'].filter((k) => items.some((x) => x.kind === k)),
  }
}
