// Turns a résumé into a running order of scenes. Plain data in, plain data out: nothing here draws.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

const CARD = 120 // a title card holds two lines of sixty characters
const PARTS = ['about', 'skills', 'work', 'projects', 'outside', 'contact']
const PLACES = ['corner', 'stairs', 'platform', 'quay', 'lift', 'roof', 'cafe', 'viaduct']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
export const isRtl = (text) => {
  const letters = String(text || '').match(/\p{L}/gu) || []
  return letters.length > 0 && (String(text).match(RTL) || []).length > letters.length / 2
}

// ---- the narrator -------------------------------------------------------

const sentences = (text) =>
  String(text || '')
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?…])\s+(?=[^\p{Ll}])|(?<=[。！？])/u)
    .map((x) => x.trim())
    .filter(Boolean)

// One long sentence goes over several cards, broken after a comma where there is one.
function breakUp(sentence) {
  const out = []
  let rest = sentence
  while (rest.length > CARD + 12) {
    const head = rest.slice(0, CARD)
    const clause = Math.max(head.lastIndexOf(', '), head.lastIndexOf('; '), head.lastIndexOf(': '))
    const space = head.lastIndexOf(' ')
    const at = clause > 50 ? clause + 1 : space > 20 ? space : CARD
    out.push(rest.slice(0, at).trim())
    rest = rest.slice(at).trim()
  }
  return [...out, rest]
}

// The cards needed to say a text, or nothing when it would take more than `most`.
function cards(text, most) {
  const out = []
  for (const para of paragraphs(text)) {
    let card = ''
    for (const piece of sentences(para).flatMap(breakUp)) {
      if (card && card.length + piece.length + 1 > CARD) {
        out.push(card)
        card = piece
      } else card = card ? `${card}${/[。！？]$/.test(card) ? '' : ' '}${piece}` : piece
    }
    if (card) out.push(card)
  }
  return out.length <= most ? out : []
}

// ---- dates --------------------------------------------------------------

const when = (date) => {
  const [y, m] = String(date || '').split('-')
  return m && MONTHS[+m - 1] ? `${MONTHS[+m - 1]} ${y}` : y
}
const span = (start, end) => {
  if (!start) return when(end)
  const b = end ? when(end) : 'now'
  return when(start) === b ? b : `${when(start)} to ${b}`
}

// What the narrator says about a job that has no words of its own: its name and its dates, nothing else.
function caseLine(job, i) {
  const who = job.name || job.position
  const [a, b] = [job.startDate, job.endDate].map((d) => String(d || '').slice(0, 4))
  if (!who) return 'The name on this file was left blank.'
  if (!a) return b ? `${who}. It ran until ${b}.` : `The name on the file is ${who}.`
  if (!b) return `${who}, since ${a}. This one is still open.`
  if (a === b) return `${who}, ${a}. It opened and closed inside the year.`
  return [`From ${a} to ${b} it was ${who}.`, `${who}. It opened in ${a} and closed in ${b}.`, `${a}. The name on the file was ${who}. It ran to ${b}.`][i % 3]
}

const row = (label, value, more) => (value && value.length ? { label, value, ...more } : null)

function caseCard(job, spoken) {
  return [
    row('Who asked', job.name, { href: job.url }),
    row('As', job.position),
    row('When', span(job.startDate, job.endDate)),
    row('The task', spoken ? '' : paragraphs(job.summary)),
    row('What happened', job.highlights),
    // a job with a start and no end is current; with no dates at all there is nothing to say
    row('How it ended', job.endDate ? `Closed in ${when(job.endDate)}.` : job.startDate ? 'Still open.' : ''),
  ].filter(Boolean)
}

const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')

// Things that carry words are shown four at a time, or fewer when the words grow too long.
function lots(list, words, room) {
  const out = []
  let size = 0
  for (const x of list) {
    const n = words(x).length
    if (!out.length || out.at(-1).length === 4 || size + n > room) {
      out.push([])
      size = 0
    }
    out.at(-1).push(x)
    size += n
  }
  return out
}


// ---- the running order --------------------------------------------------

export function script(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((x) => PARTS.includes(x)) : PARTS
  const shows = (part) => wanted.includes(part)
  const most = Number.isInteger(settings?.cases) && settings.cases >= 1 && settings.cases <= 8 ? settings.cases : 8

  const scenes = []
  const add = (scene) => scenes.push({ lines: [], ...scene })

  // The door. The first paragraph of the summary, or who the person is in one line.
  const [first = '', ...others] = paragraphs(basics.summary)
  const opening = shows('about') ? cards(first, 3) : []
  const where = place(basics.location)
  const latest = work[0] ? [work[0].position, work[0].name].filter(Boolean).join(', ') : ''
  const plainly = [basics.label, where].filter(Boolean).join(', ') || latest
  add({
    kind: 'door',
    set: 'door',
    title: basics.name,
    label: basics.label,
    note: opening.length ? [basics.label, where].filter(Boolean).join(', ') : '',
    lines: opening.length ? opening : plainly ? [plainly] : [],
    drawing: 'A corridor at night. At its end, an office door with a lit pane of frosted glass and a name lettered on it.',
  })

  if (shows('about')) {
    // with no tools to lay on a desk, how the work is done is said here instead
    const atDesk = shows('skills') && skills.length > 0
    const left = [...(opening.length ? [] : [first]), ...others, extras.why, atDesk ? '' : extras.how].filter(Boolean).join('\n\n')
    const lines = cards(left, 4)
    const statement = lines.length ? [] : paragraphs(left)
    if (left || education.length)
      add({
        kind: 'wall',
        set: 'office',
        title: 'The office',
        lines: lines.length ? lines : [[education.length && 'What hangs on the wall', statement.length && 'what was put down on paper'].filter(Boolean).join(', and ') + '.'].map((x) => x[0].toUpperCase() + x.slice(1)),
        frames: lots(
          education.map((e) => ({ title: degree(e) || e.institution, from: degree(e) ? e.institution : '', when: period(e.startDate, e.endDate), url: e.url })),
          (e) => e.title + e.from,
          230
        ),
        card: statement.length ? { tag: 'Statement', rows: [{ label: 'In full', value: statement }] } : null,
        drawing: 'An office wall in the dark. The shadow of a window blind lies across it, and the shadow of somebody standing at the window.',
      })
  }

  if (shows('skills') && skills.length) {
    const lines = cards(extras.how, 4)
    const statement = extras.how && !lines.length ? paragraphs(extras.how) : []
    add({
      kind: 'desk',
      set: 'desk',
      title: 'Tools of the trade',
      lines: lines.length ? lines : ['Tools of the trade, laid out under the lamp.'],
      desks: lots(skills, (g) => g.name + g.keywords.join(', '), 360),
      card: statement.length ? { tag: 'Method', rows: [{ label: 'In full', value: statement }] } : null,
      drawing: 'A desk from above, with a blotter and a lamp.',
    })
  }

  if (shows('work')) {
    const total = work.length
    const own = work.slice(0, most)
    const older = work.slice(most)
    own.forEach((job, i) => {
      const lines = cards(job.summary, 2)
      add({
        kind: 'case',
        set: PLACES[i],
        left: i % 2 === 1,
        title: `Case ${total - i}`,
        name: job.name || job.position,
        note: [job.name || job.position, period(job.startDate, job.endDate)].filter(Boolean).join(', '),
        lines: lines.length ? lines : [caseLine(job, i)],
        card: { tag: `Case ${total - i}`, rows: caseCard(job, lines.length > 0) },
        drawing: DRAWINGS[PLACES[i]],
      })
    })
    if (older.length)
      add({
        kind: 'cabinet',
        set: 'cabinet',
        title: older.length === 1 ? 'An older case' : 'Older cases',
        items: older.map((job, i) => {
          const lines = cards(job.summary, 1)
          const no = total - most - i
          return {
            no,
            name: job.name || job.position || `Case ${no}`,
            when: period(job.startDate, job.endDate),
            line: lines[0] || caseLine(job, i),
            card: { tag: `Case ${no}`, rows: caseCard(job, lines.length > 0) },
          }
        }),
        drawing: 'A filing cabinet under a hanging lamp. Each drawer holds one older case.',
      })
  }

  if (shows('projects')) {
    const side = extras.sideProject
    const list = [...projects, ...(side.name ? [{ highlights: [], keywords: [], ...side, side: true }] : [])]
    if (list.length)
      add({
        kind: 'records',
        set: 'records',
        title: 'The records room',
        items: list.map((p, i) => {
          const lines = cards(p.description, 1)
          const years = period(p.startDate, p.startDate || p.endDate ? p.endDate : '')
          return {
            no: i + 1,
            name: p.name || `Item ${i + 1}`,
            when: p.startDate || p.endDate ? years : '',
            line: lines[0] || (list.length > 1 ? `Item ${i + 1} of ${list.length} on the shelf.` : 'One item on the shelf.'),
            card: {
              tag: p.side ? 'Side project' : list.length > 1 ? `Item ${i + 1} of ${list.length}` : 'The item',
              rows: [
                row('Marked', p.name || `Item ${i + 1}`),
                row('When', p.startDate || p.endDate ? span(p.startDate, p.endDate) : ''),
                row('What it is', lines.length ? '' : paragraphs(p.description)),
                row('What happened', p.highlights),
                row('Filed under', p.keywords.join(', ')),
              ].filter(Boolean),
              link: p.url ? { href: p.url, text: plainUrl(p.url) } : null,
            },
          }
        }),
        drawing: 'A records room with steel shelves. Each project is an object on the shelf with a tag tied to it.',
      })
  }

  if (shows('outside') && (extras.outside || interests.length)) {
    const lines = cards(extras.outside, 3)
    const names = interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': '))
    const statement = extras.outside && !lines.length ? paragraphs(extras.outside) : []
    const rows = [row('In full', statement), row(statement.length || lines.length ? 'Also noted' : 'Noted', names)].filter(Boolean)
    add({
      kind: 'window',
      set: 'window',
      title: 'Off the clock',
      lines: lines.length ? lines : ['Off the clock.'],
      card: rows.length ? { tag: 'Off the clock', rows } : null,
      drawing: 'The office window with the blind drawn up. Rain runs down the glass and the city is out of focus behind it.',
    })
  }

  const links = shows('contact')
    ? [
        basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.filter((p) => p.url).map((p) => ({ label: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []
  const next = cards(extras.next, 3)
  add({
    kind: 'last',
    set: 'last',
    title: links.length ? 'The calling card' : 'The last scene',
    lines: next.length ? next : [links.length ? 'A card came under the door.' : 'That is the whole file.'],
    note: next.length ? 'What comes next' : '',
    calling: { name: basics.name, label: basics.label, links },
    drawing: 'The office door again, from the inside. The lamp is out, the corridor is lit, and a card has been pushed under the door.',
  })

  // How much scrolling each scene takes, in screens, and where its beats fall.
  let at = 0
  scenes.forEach((x, i) => {
    x.id = `scene-${i + 1}`
    x.no = i + 1
    x.beats = Math.max(1, x.lines.length, x.items?.length || 0, x.frames?.length || 0, x.desks?.length || 0)
    x.step = x.kind === 'case' ? (x.beats === 1 ? 1.45 : 0.95) : x.items ? 0.9 : x.kind === 'door' ? 0.75 : 0.85
    x.start = at
    x.len = LEAD + x.beats * x.step
    at += x.len
  })
  return { scenes, length: at, rtl: isRtl(basics.name) }
}

export const LEAD = 0.25

const DRAWINGS = {
  corner: 'A street corner in the rain, under one street lamp.',
  stairs: 'A stairwell seen from the top floor, winding down to a single bulb.',
  platform: 'A station platform at night with a train standing at it.',
  quay: 'A quayside with a crane and the lit portholes of a moored ship.',
  lift: 'A lift lobby. One of the lifts has just arrived.',
  roof: 'Rooftops, with a water tank on stilts and a lit skylight.',
  cafe: 'A small café, still open, seen from across the street.',
  viaduct: 'The arches of a viaduct, one behind the other, with a light at the far end.',
}
