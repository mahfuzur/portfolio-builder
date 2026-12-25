// Turns a résumé into a notebook: parts, numbered pages, and the references between them.
import { paragraphs, period, place, plainUrl, slugify, host, year } from '../../lib/format'
import { pickSketches } from './sketches'
import { mark, termsOf } from './words'

const ALL = ['owner', 'experiments', 'log', 'methods', 'training', 'contacts']
const NAMES = {
  owner: ['Owner', 'Owner'],
  experiments: ['Experiments', 'Expts'],
  log: ['Log', 'Log'],
  methods: ['Methods', 'Methods'],
  training: ['Training', 'Training'],
  contacts: ['Contacts', 'Contact'],
}
const PAGE = 250 // words before "continued overleaf"
const PIECE = 110 // a paragraph longer than this may break inside

// Chinese and Japanese have no spaces: there, two characters count as a word
export const count = (t) => {
  const wide = (t.match(/[\u3040-\u30ff\u3400-\u9fff]/g) || []).length
  return Math.ceil(wide / 2) + (t.replace(/[\u3040-\u30ff\u3400-\u9fff]/g, ' ').match(/\S+/g) || []).length
}

const sentences = (t) =>
  String(t)
    .split(/(?<=[.!?…]["”’)]?)\s+(?=["“‘(]?[\p{Lu}\p{Lo}\p{N}])|(?<=[。！？])/u)
    .map((x) => x.trim())
    .filter(Boolean)

// Long paragraphs are cut between sentences; the pieces are joined again when they land on one page.
function pieces(text, tag = 'p') {
  if (count(text) <= PIECE) return [{ tag, text }]
  const out = []
  let now = []
  let n = 0
  const units = sentences(text).flatMap((x) => {
    if (count(x) <= PIECE) return [x]
    const w = x.split(/\s+/)
    if (w.length < 2) return [x]
    return Array.from({ length: Math.ceil(w.length / 60) }, (_, i) => w.slice(i * 60, i * 60 + 60).join(' '))
  })
  for (const x of units) {
    if (now.length && n + count(x) > PIECE / 2) {
      out.push(now.join(' '))
      now = []
      n = 0
    }
    now.push(x)
    n += count(x)
  }
  if (now.length) out.push(now.join(' '))
  return out.map((x, i) => ({ tag, text: x, joins: i > 0 }))
}
const prose = (text) => paragraphs(text).flatMap((p) => pieces(p))

// Lays entries out on pages of about 250 words. `head` is what an entry costs before its first word,
// `used` what is already taken on the first page.
function paginate(entries, { head = 28, used = 0 } = {}) {
  const pages = [{ entries: [], n: used }]
  const last = () => pages[pages.length - 1]
  const turn = () => pages.push({ entries: [], n: 0 })
  for (const e of entries) {
    const cost = head + e.pieces.reduce((n, p) => n + count(p.text), 0)
    if (last().entries.length && last().n + cost > PAGE) turn()
    if (last().n + cost <= PAGE) {
      last().entries.push(e)
      last().n += cost
      continue
    }
    let part = { ...e, pieces: [] }
    let n = last().n + head
    for (const p of e.pieces) {
      const c = count(p.text)
      if (part.pieces.length && n + c > PAGE) {
        last().entries.push({ ...part, more: true })
        last().more = true
        turn()
        last().from = true
        const before = part.pieces[part.pieces.length - 1].section
        part = { ...e, pieces: [], from: true, same: before === p.section }
        n = head
      }
      part.pieces.push(p)
      n += c
    }
    last().entries.push(part)
    last().n = n
  }
  return pages.filter((p) => p.entries.length)
}

const range = (items) => {
  const from = items.map((x) => x.startDate || x.endDate).filter(Boolean).sort()[0]
  if (!from) return ''
  const open = items.some((x) => x.startDate && !x.endDate)
  const to = items.map((x) => x.endDate).filter(Boolean).sort().pop()
  return period(from, open ? '' : to || from)
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const isRtl = (t) => (t.match(RTL) || []).length > (t.match(/\p{Script=Latin}/gu) || []).length

// The hand can only write what Kalam has letters for; anything else keeps to its own script's face.
export const inHand = (t) => !/[^\u0000-\u024f\u0900-\u097f\u2000-\u2bff]/.test(t)

// `now` is today as a year with a fraction, known only in the browser. Until then a job still running is
// drawn one year past the last date in the log; either way an arrow carries it on.
function chartOf(jobs, now) {
  const dated = jobs.filter((j) => j.startDate)
  if (dated.length < 2) return null
  const start = (j) => {
    const [y, m] = j.startDate.split('-')
    return +y + (m ? (+m - 1) / 12 : 0)
  }
  // a month counts to its end. A bare year is all that is known: 2010 to 2011 is drawn as one year, not two
  const end = (j) => {
    const [y, m] = j.endDate.split('-')
    if (m) return +y + +m / 12
    return +y + (year(j.startDate) === y ? 1 : j.startDate.includes('-') ? 0.5 : 0)
  }
  const from = Math.min(...dated.map((j) => +year(j.startDate)))
  const to = Math.max(...dated.map((j) => Math.ceil(j.endDate ? end(j) : start(j))), from + 1)
  const until = Math.max(now || to + 1, to) - from
  const years = dated.some((j) => !j.endDate) ? until : to - from
  const sorted = [...dated].sort((a, b) => a.startDate.localeCompare(b.startDate)).slice(-16)
  // The largest scale at which every bar has room for its name, before it or after it. Names are written
  // about half a square to the letter; past the last scale a name is cut short.
  const lay = (per) =>
    sorted.map((j) => {
      const a = (start(j) - from) / per
      const b = Math.max(j.endDate ? (end(j) - from) / per : years / per, a + 0.4)
      const need = [...j.name].reduce((n, c) => n + (/[\u2e80-\uffef]/.test(c) ? 1.05 : 0.48), 0.8)
      const after = 23 - b - (j.endDate ? 0 : 1)
      const fits = after >= need ? 'after' : a + 0.6 >= need ? 'before' : ''
      return { name: j.name, a, b, open: !j.endDate, side: fits || (after >= a ? 'after' : 'before'), fits: Boolean(fits) }
    })
  const scales = [0.5, 1, 2, 5, 10].filter((per) => years / per <= 22)
  const per = scales.find((x) => lay(x).every((r) => r.fits)) || scales[Math.min(1, scales.length - 1)] || 10
  const rows = lay(per)
  const wide = Math.ceil(years / per)
  const step = per === 0.5 ? 4 : wide > 12 ? 5 : 3
  const ticks = []
  for (let x = 0; x < wide; x += step) ticks.push({ x, text: String(from + x * per) })
  return { rows, wide, ticks, scale: per === 0.5 ? 'Two squares to the year' : per === 1 ? 'One square to the year' : `One square to ${per} years` }
}

export function notebook(resume, settings, now) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const chosen = Array.isArray(settings?.sections) ? settings.sections : ALL
  const order = ['owner', ...new Set(chosen.filter((k) => ALL.includes(k) && k !== 'owner'))]
  const wants = (k) => order.includes(k)
  const uses = settings?.uses && typeof settings.uses === 'object' ? settings.uses : {}

  // ── methods: one row for each keyword, or for the skill itself when it has none
  const taken = new Map()
  const unique = (text) => {
    const id = slugify(text) || 'x'
    const n = (taken.get(id) || 0) + 1
    taken.set(id, n)
    return n > 1 ? `${id}-${n}` : id
  }
  const groups = []
  if (wants('methods'))
    for (const k of skills) {
      const rows = (k.keywords.length ? k.keywords : [k.name]).map((name) => ({ id: unique(name), name, terms: termsOf(name), refs: [] }))
      const last = groups[groups.length - 1]
      if (!k.keywords.length && last && !last.name) last.rows.push(...rows)
      else groups.push({ name: k.keywords.length ? k.name : '', rows })
    }
  const methods = groups.flatMap((g) => g.rows)

  const drafts = {} // part -> pages, still without numbers

  // ── owner
  const summary = prose(basics.summary)
  const opening = sentences(summary[0]?.text || '')
  const newest = work[0]
  const role = basics.label || [newest?.position, newest?.name].filter(Boolean).join(', ')
  const rest = [
    ...(opening.length > 1 ? [{ tag: 'p', text: opening.slice(1).join(' ') }] : []),
    ...summary.slice(1),
  ]
  const note = []
  let n = 0
  while (rest.length && n + count(rest[0].text) <= 90) {
    n += count(rest[0].text)
    note.push(rest.shift())
  }
  const side = extras.sideProject
  const asides = [
    rest.length && { title: note.length ? 'About me, continued' : 'About me', pieces: rest },
    extras.why && { title: 'Why I do this', pieces: prose(extras.why) },
    (extras.outside || interests.length > 0) && {
      title: 'Away from the bench',
      pieces: prose(extras.outside || interests.map((i) => i.name).join(', ')),
    },
    side.name && { title: 'On the side', name: side.name, url: side.url, pieces: prose(side.description) },
    extras.next && { title: 'To try next', pieces: prose(extras.next) },
  ].filter(Boolean)
  const all = [...work, ...education, ...projects]
  const begun = all.map((x) => year(x.startDate || x.endDate)).filter(Boolean).sort()[0]
  drafts.owner = [
    {
      kind: 'title',
      subject: 'Owner',
      date: begun ? `from ${begun}` : '',
      lead: opening[0] || '',
      note,
      more: asides.length > 0 && rest.length > 0,
    },
    ...(asides.length ? paginate(asides, { head: 14 }).map((p) => ({ ...p, kind: 'asides', subject: 'Owner' })) : []),
  ]

  // ── experiments
  const sketchOf = pickSketches(projects, settings?.sketches)
  const experiments = projects.map((p, i) => {
    const out = []
    const put = (section, list) => out.push(...list.map((x) => ({ ...x, section })))
    const said = paragraphs(p.description)
    const named = uses[p.name]
    const method = [...p.keywords, ...(Array.isArray(named) ? named.filter((x) => typeof x === 'string' && !p.keywords.includes(x)) : [])]
    if (p.highlights.length) {
      const [aim, ...more] = said.flatMap(sentences)
      if (aim) put('Aim', pieces(aim))
      if (method.length) put('Method', [{ tag: 'p', text: method.join(', '), items: method }])
      if (more.length) put('Observations', pieces(more.join(' ')))
      put('Observations', p.highlights.slice(0, -1).flatMap((h) => pieces(h, 'li')))
      put('Conclusion', [{ tag: 'p', text: p.highlights[p.highlights.length - 1] }])
    } else {
      if (method.length) put('Method', [{ tag: 'p', text: method.join(', '), items: method }])
      put('Observations', prose(p.description))
    }
    return { no: i + 1, name: p.name, url: p.url, date: period(p.startDate || p.endDate, p.startDate ? p.endDate : p.endDate), pieces: out, sketch: sketchOf[i], id: `experiment-${i + 1}` }
  })
  if (wants('experiments') && experiments.length) {
    const pages = experiments.flatMap((e) =>
      (e.pieces.length ? paginate([e], { head: 60 }) : [{ entries: [e] }]).map((p) => ({ ...p, kind: 'experiment', subject: `Experiment ${e.no}`, date: e.date }))
    )
    const contents = []
    if (experiments.length > 6)
      for (let i = 0; i < experiments.length; i += 18)
        contents.push({ kind: 'contents', subject: 'Experiments', list: experiments.slice(i, i + 18), date: '' })
    drafts.experiments = [...contents, ...pages]
  }

  // ── log
  if (wants('log') && work.length) {
    const chart = chartOf(work, now)
    const entries = work.map((w, i) => ({
      id: `entry-${i + 1}`,
      title: w.position || w.name,
      at: w.position ? w.name : '',
      url: w.url,
      startDate: w.startDate,
      endDate: w.endDate,
      date: period(w.startDate || w.endDate, w.startDate ? w.endDate : w.endDate),
      pieces: [...prose(w.summary), ...w.highlights.flatMap((h) => pieces(h, 'li'))],
    }))
    drafts.log = paginate(entries, { used: chart ? 45 + chart.rows.length * 5 : 0 }).map((p, i) => ({
      ...p,
      kind: 'log',
      subject: 'Log',
      date: range(p.entries),
      chart: i === 0 ? chart : null,
    }))
  }

  // ── methods
  if (wants('methods') && (groups.length || extras.how)) {
    const pages = [{ kind: 'methods', subject: 'Methods', how: prose(extras.how), groups: [] }]
    let used = count(extras.how) / 14 + (extras.how ? 2 : 0)
    for (const g of groups) {
      let open = null
      g.rows.forEach((row, i) => {
        if (used + (open ? 1 : 2.5) > 22 && pages[pages.length - 1].groups.length) {
          pages.push({ kind: 'methods', subject: 'Methods', how: [], groups: [] })
          used = 0
          open = null
        }
        if (!open) {
          open = { name: g.name, from: i > 0, rows: [] }
          pages[pages.length - 1].groups.push(open)
          used += 1.5
        }
        open.rows.push(row)
        used += 1
      })
    }
    drafts.methods = pages
  }

  // ── training
  if (wants('training') && education.length) {
    const slips = education.map((e) => ({
      ...e,
      degree: [e.studyType, e.area].filter(Boolean).join(', '),
      date: period(e.startDate || e.endDate, e.endDate),
      tilt: 0,
    }))
    drafts.training = []
    for (let i = 0; i < slips.length; i += 4)
      drafts.training.push({ kind: 'training', subject: 'Training', date: range(slips.slice(i, i + 4)), slips: slips.slice(i, i + 4) })
  }

  // ── contacts, inside the back cover
  const links = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  if (wants('contacts') && links.length) drafts.contacts = [{ kind: 'contacts', links }]

  // ── numbers, then every reference that depends on them
  let no = 0
  const where = {} // anything with an address -> the part it is in
  const parts = order
    .filter((k) => drafts[k]?.length)
    .map((k) => {
      const pages = drafts[k].map((p) => (k === 'contacts' ? { ...p, id: 'back-cover' } : { ...p, no: ++no, id: `p-${no}` }))
      where[k] = k
      for (const p of pages) where[p.id] = k
      return { id: k, label: NAMES[k][0], short: NAMES[k][1], pages }
    })
  for (const [i, part] of parts.entries()) part.next = parts[i + 1] || null

  for (const part of parts) for (const p of part.pages) for (const g of p.groups || []) for (const row of g.rows) {
    row.page = p.no
    where[`method-${row.id}`] = 'methods'
  }
  const pageOf = {}
  const seen = new Map()
  // under Method, a word that is exactly the name of a skill is that skill, however common the word
  const known = (item, had) => {
    const m = methods.find((x) => x.name.toLowerCase() === item.toLowerCase())
    if (!m || had.has(m.id)) return mark(item, methods, had)
    had.add(m.id)
    return [{ text: item, method: m }]
  }
  for (const part of parts) {
    if (part.id !== 'experiments' && part.id !== 'log') continue
    for (const page of part.pages)
      for (const e of page.entries || []) {
        pageOf[e.id] ??= page.no
        where[e.id] = part.id
        const had = seen.get(e.id) || new Set()
        seen.set(e.id, had)
        e.pieces = e.pieces.map((piece) => {
          const bits = piece.items ? piece.items.flatMap((x, i) => [...(i ? [', '] : []), ...known(x, had)]) : mark(piece.text, methods, had)
          for (const b of bits) {
            if (typeof b === 'string') continue
            b.id = `use-${e.id}-${b.method.id}`
            b.method.refs.push({ page: page.no, id: b.id, name: e.name || e.title, kind: part.id })
            where[b.id] = part.id
          }
          return { ...piece, bits }
        })
      }
  }

  return {
    name: basics.name,
    role,
    place: place(basics.location),
    email: wants('contacts') ? basics.email : '',
    parts,
    where,
    pageOf,
    feeds: wants('methods') ? skills.slice(0, 3).map((k) => k.name) : [],
    made: drafts.experiments ? projects.length : 0,
    rtl: isRtl(`${basics.name} ${basics.summary}`),
  }
}
