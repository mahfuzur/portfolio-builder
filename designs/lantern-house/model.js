import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

// Turns a résumé into rooms. A part with nothing in it is a room that was never built.

export const ROOMS = ['about', 'education', 'experience', 'projects', 'skills', 'outside', 'contact']
const MOST_ROOMS = 10 // jobs that get a room of their own; earlier ones share the cellar
const MOST_OBJECTS = 9 // projects that stand on a shelf; the rest are in the drawer

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
// what the old book face can draw
const FELL = /^[\u0020-\u007e\u00a0-\u00ff\u2010-\u201fŒœŠšŽžŸ]*$/
const WIDE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/

export const isRtl = (text) => RTL.test(text)
export const face = (text) => (FELL.test(text) ? 'fell' : 'noto')

// A steady number for a text, so the same résumé always gives the same house.
export function hash(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return (h ^ (h >>> 13)) >>> 0
}

// About how wide a text is, in ems of the display face.
const ems = (text) => Array.from(text).reduce((n, c) => n + (WIDE.test(c) ? 1 : /[MWmw]/.test(c) ? 0.8 : /\p{Lu}/u.test(c) ? 0.66 : /[iljt.,'’ -]/.test(c) ? 0.28 : 0.45), 0)

// The name on two lines, broken where the longer line is shortest.
function nameLines(name) {
  const words = name.split(/\s+/)
  let best = [name]
  if (words.length > 1) {
    let least = Infinity
    for (let i = 1; i < words.length; i++) {
      const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
      const w = Math.max(...pair.map(ems))
      if (w < least) {
        least = w
        best = pair
      }
    }
  }
  const lines = best.map(ems)
  // the second line steps in when there is room for it
  const step = lines[1] && lines[1] < 6 ? 0.9 : 0
  // on a phone the name may also break after a hyphen
  const pieces = name.split(/\s+|(?<=-)/).filter(Boolean)
  return {
    lines: best,
    step,
    wide: Math.max(lines[0], (lines[1] || 0) + step),
    narrow: Math.max(...pieces.map(ems)),
    total: lines.reduce((a, b) => a + b, 0),
  }
}

// First thing said under the name: the opening paragraph, or its first sentence when it is long.
function opening(summary) {
  const [first, ...rest] = paragraphs(summary)
  if (!first) return { statement: '', rest: [] }
  if (first.length <= 230) return { statement: first, rest }
  const end = first.slice(24).search(/[.!?。！？؟।](\s|$)/)
  if (end < 0 || end + 25 > 320) return { statement: '', rest: [first, ...rest] }
  const cut = end + 25
  return { statement: first.slice(0, cut), rest: [first.slice(cut).trim(), ...rest].filter(Boolean) }
}

// Furniture for a job: a tag from the settings, then words in its title, then whatever comes next.
export const PIECES = ['desk', 'counter', 'workbench', 'table', 'easel', 'sink']
const WORDS = [
  ['table', /\b(principal|director|head|chief|lead|manager|founder|partner|president|teacher|professor|lecturer|tutor|coordinator|organi[sz]er|producer)\b/i],
  ['sink', /\b(chef|cook|baker|pastry|kitchen|nurse|doctor|dentist|vet|midwife|surgeon|chemist|scientist|laboratory|cleaner|hairdresser|gardener|florist)\b/i],
  ['counter', /\b(sales|shop|store|retail|cashier|barista|bartender|waiter|waitress|receptionist|clerk|pharmacist|librarian|support|service|host|agent)\b/i],
  ['workbench', /\b(carpenter|joiner|mechanic|mechanical|electrician|plumber|maker|technician|builder|smith|craft\w*|workshop|hardware|repair\w*|model ?maker|potter|tailor)\b/i],
  ['desk', /\b(architect|developer|programmer|software|engineer|writer|editor|journalist|analyst|accountant|lawyer|translator|research\w*|student|intern|assistant|administrator|planner|consultant)\b/i],
  ['easel', /\b(design\w*|artist|illustrat\w*|painter|photograph\w*|creative|animator|curator|stylist)\b/i],
]
function furnish(jobs, tags) {
  const used = []
  return jobs.map((job, i) => {
    let piece = PIECES.includes(tags[job.name]) ? tags[job.name] : ''
    // two rooms in a row never get the same furniture unless the settings ask for it
    const lately = used.slice(-2)
    if (!piece) piece = WORDS.filter(([, re]) => re.test(job.position)).map(([p]) => p).find((p) => !lately.includes(p))
    for (let k = 0; !piece; k++) {
      const next = PIECES[(i + k) % PIECES.length]
      if (!lately.includes(next)) piece = next
    }
    used.push(piece)
    return piece
  })
}

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : ROOMS
  const want = (k) => wanted.includes(k)

  const { statement, rest } = opening(basics.summary)

  // oldest first: the light starts at the front door and climbs
  const jobs = [...work].reverse().map((w) => ({ ...w, when: period(w.startDate, w.endDate) }))
  const cut = Math.max(0, jobs.length - MOST_ROOMS)
  const upstairs = jobs.slice(cut)
  const pieces = furnish(upstairs, settings?.rooms && typeof settings.rooms === 'object' ? settings.rooms : {})

  // an object for each project, no two alike
  const taken = new Set()
  const shelves = projects.slice(0, MOST_OBJECTS).map((p) => {
    let k = hash(p.name) % MOST_OBJECTS
    while (taken.has(k)) k = (k + 1) % MOST_OBJECTS
    taken.add(k)
    return { ...p, object: k, when: period(p.startDate, p.endDate) }
  })

  const contact = [
    basics.email && ['Email', basics.email, `mailto:${basics.email}`],
    basics.url && ['Website', plainUrl(basics.url), basics.url],
    ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
  ].filter(Boolean)

  const m = {
    basics,
    rtl: isRtl(basics.name) || isRtl(basics.summary),
    name: { ...nameLines(basics.name), rtl: isRtl(basics.name), face: face(basics.name) },
    where: place(basics.location),
    statement: want('about') ? statement : '',
    about: want('about') ? { more: rest, why: paragraphs(extras.why) } : { more: [], why: [] },
    schools: want('education')
      ? education.map((e) => {
          const degree = [e.studyType, e.area].filter(Boolean).join(' in ')
          return { title: degree || e.institution, at: degree ? e.institution : '', url: e.url, when: period(e.startDate, e.endDate) }
        })
      : [],
    house: want('experience') ? upstairs.map((j, i) => ({ ...j, piece: pieces[i] })) : [],
    cellar: want('experience') ? jobs.slice(0, cut) : [],
    how: want('projects') ? paragraphs(extras.how) : [],
    shelves: want('projects') ? shelves : [],
    drawer: want('projects') ? projects.slice(MOST_OBJECTS).map((p) => ({ ...p, when: period(p.startDate, p.endDate) })) : [],
    side: want('projects') && extras.sideProject.name ? extras.sideProject : null,
    skills: want('skills') ? skills : [],
    outside: want('outside') ? paragraphs(extras.outside) : [],
    interests: want('outside') ? interests : [],
    next: want('contact') ? paragraphs(extras.next) : [],
    contact: want('contact') ? contact : [],
  }

  const cottage = m.house.length === 1
  // what stands, in the order it is walked through: id, the room, the plain word for it
  m.rooms = [
    m.about.more.length + m.about.why.length > 0 && ['about', 'The hall', 'About'],
    m.schools.length > 0 && ['education', 'The first room', 'Education'],
    m.house.length > 0 && ['experience', cottage ? 'The cottage' : 'The house', 'Experience'],
    (m.shelves.length > 0 || m.how.length > 0 || m.side) && ['projects', 'The study', m.shelves.length || m.side ? 'Projects' : 'How I work'],
    m.skills.length > 0 && ['skills', 'The attic window', 'Skills'],
    m.outside.length + m.interests.length > 0 && ['outside', 'The fireside', 'Outside work'],
    m.contact.length + m.next.length > 0 && ['contact', 'The porch', m.contact.length ? 'Contact' : 'What comes next'],
  ].filter(Boolean)
  return m
}
