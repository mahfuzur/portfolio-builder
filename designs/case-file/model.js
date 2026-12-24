// Turns a résumé into a file: which tabs are cut, and the leaves behind each. No DOM here.
// Everything a note, a chart or a cross-reference says is worked out from the résumé's own
// dates and words. What cannot be worked out is left off.
import { host, paragraphs, place, plainUrl } from '../../lib/format'

export const TABS = {
  subject: 'Subject',
  history: 'History',
  exhibits: 'Exhibits',
  capabilities: 'Capabilities',
  records: 'Records',
  contact: 'Contact',
}
export const KINDS = { plan: 'folded plan', ticket: 'ticket', swatch: 'swatch card', chart: 'small chart', tag: 'key tag' }
const PER_SPREAD = 4 // sleeves on a leaf
const PER_SHEET = 8 // jobs on a sheet, fewer when they are long
const SHEET_LINES = 32 // what a sheet holds, in typed lines
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const letterOf = (i) => (i < 26 ? '' : letterOf(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26))
const lines = (text, width) => (text ? Math.ceil(text.length / width) : 0)
const chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n))

// "Mar 2021" or "2021"
export const day = (d) => {
  const [y, m] = String(d || '').split('-')
  return m ? `${MONTHS[m - 1] || ''} ${y}`.trim() : y
}
const span = (a, b, open) => {
  if (!a) return day(b)
  if (!b) return open ? `${day(a)} to date` : `from ${day(a)}`
  return day(a) === day(b) ? day(a) : `${day(a)} to ${day(b)}`
}
// a date as a number of years; the end of a period counts to the end of its month or year
const at = (d, end) => {
  if (!d) return null
  const [y, m] = d.split('-').map(Number)
  return m ? y + (m - (end ? 0 : 1)) / 12 : y + (end ? 1 : 0)
}

// whether a text holds a name as whole words: "Arc" is not named by "search"
const names = (text, name) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(text)

export function initials(name) {
  const words = name.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w))
  const pick = words.length > 2 ? [words[0], words[words.length - 1]] : words
  return pick.map((w) => [...w.replace(/^[^\p{L}\p{N}]+/u, '')][0]).join('').toUpperCase()
}

// mostly Hebrew or Arabic letters: the file opens from the other side
const isRtl = (text) => {
  const all = text.match(/\p{L}/gu) || []
  const rtl = text.match(/[\u0590-\u08ff\ufb1d-\ufefc]/g) || []
  return rtl.length > all.length / 2
}

// fills sheets up to a number of lines, and up to `max` entries
function sheets(list, weigh, max, room = SHEET_LINES) {
  const out = []
  let used = Infinity
  for (const x of list) {
    const w = weigh(x)
    if (used + w > room || out[out.length - 1].length >= max) {
      out.push([])
      used = 0
    }
    out[out.length - 1].push(x)
    used += w
  }
  return out
}

function exhibitList({ projects, extras }, jobs, skills, kept) {
  const side = extras.sideProject
  const items = projects.map((p) => ({ ...p, own: false }))
  if (side.name) items.push({ ...side, highlights: [], keywords: [], startDate: '', endDate: '', own: true })

  const list = items.map((p, i) => ({
    ...p,
    i,
    letter: letterOf(i),
    when: span(p.startDate, p.endDate),
    from: at(p.startDate || p.endDate),
    to: at(p.endDate || p.startDate, true),
    refs: null,
  }))
  const dated = list.filter((x) => x.from !== null)

  // what each one is drawn as: the five objects in turn, a chart only where there are dates to chart
  const order = ['plan', 'ticket', 'swatch', 'chart', 'tag']
  let turn = 0
  for (const x of list) {
    if (order[turn % 5] === 'chart' && (x.from === null || dated.length < 2)) turn++
    x.kind = order[turn++ % 5]
    if (x.kind === 'chart') x.bars = dated.slice(0, 7).concat(dated.indexOf(x) > 6 ? [x] : []).map((d) => ({ years: d.to - d.from, on: d === x }))
  }

  // cross-references to the jobs: named in the job's own text, or else running at the same time
  for (const x of list) {
    if (x.own) continue
    const named = jobs.find((j) => names([j.summary, ...j.highlights].join(' '), x.name))
    if (named) x.refs = { job: named, named: true }
    else if (x.from !== null) {
      let most = 0
      for (const j of jobs) {
        if (j.from === null) continue
        const shared = Math.min(x.to, j.to ?? Infinity) - Math.max(x.from, j.from)
        if (shared > most) {
          most = shared
          x.refs = { job: j, named: false }
        }
      }
    }
    if (x.refs) x.refs.job.refs.push({ exhibit: x, named: x.refs.named })
  }

  // why it was kept: the first true thing nobody else's note has said
  const said = new Set()
  const allDated = dated.length > 1 && list.every((x) => x.own || x.from !== null)
  const only = (get) => {
    if (!allDated) return null // with a date missing, nobody can say which was first or longest
    const sorted = [...dated].sort((a, b) => get(b) - get(a))
    return get(sorted[0]) > get(sorted[1]) ? sorted[0] : null
  }
  const longest = only((x) => x.to - x.from)
  const earliest = only((x) => -x.from)
  const newest = only((x) => x.to)
  const uses = {}
  for (const x of list) for (const k of new Set(x.keywords)) uses[k] = (uses[k] || 0) + 1
  const able = skills.flatMap((g) => (g.keywords.length ? g.keywords : [g.name])).map((k) => k.toLowerCase())
  for (const x of list) {
    const sole = list.length > 1 && x.keywords.find((k) => uses[k] === 1)
    const shown = x.keywords.find((k) => able.includes(k.toLowerCase()))
    const facts = [
      x.own && ['own', 'A side project. Kept for completeness.'],
      x.refs?.named && ['named', `Kept: the History report names it, entry ${x.refs.job.n}.`],
      x === longest && ['long', 'Kept as the longest piece of work here.'],
      x === earliest && ['early', 'Kept as the earliest work on file.'],
      x === newest && ['new', 'Kept as the most recent work on file.'],
      shown && ['able', `Kept: it bears out "${shown}" under Capabilities.`],
      sole && ['sole', `Kept as the only item filed under "${sole}".`],
    ].filter(Boolean)
    const fact = facts.find(([k]) => !said.has(k)) || facts[0]
    if (fact) said.add(fact[0])
    const mine = kept && typeof kept[x.name] === 'string' ? kept[x.name].trim() : ''
    x.note = mine || fact?.[1] || `Item ${x.i + 1} of ${list.length}, kept in the order given.`
  }
  return list
}

export function buildFile(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const kept = settings?.kept && typeof settings.kept === 'object' ? settings.kept : {}

  const jobs = work.map((w, i) => ({
    ...w,
    n: i + 1,
    when: w.startDate ? [day(w.startDate), w.endDate ? `to ${day(w.endDate)}` : 'to date'] : w.endDate ? [`to ${day(w.endDate)}`] : [],
    from: at(w.startDate || w.endDate),
    to: w.endDate ? at(w.endDate, true) : null,
    refs: [],
  }))
  const contact = [
    basics.email && { route: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { route: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ route: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const has = {
    subject: true,
    history: jobs.length > 0,
    exhibits: projects.length > 0,
    capabilities: skills.length > 0,
    // interests are declared under Records, unless the Subject sheet needs them for its margin
    records: education.length > 0 || (interests.length > 0 && Boolean(extras.outside)),
    contact: contact.length > 0,
  }
  const wanted = Array.isArray(settings?.sections) ? settings.sections : Object.keys(TABS)
  const ids = Object.keys(TABS).filter((k) => has[k] && (k === 'subject' || wanted.includes(k)))
  const shown = (k) => ids.includes(k)
  // notes and references only point at sheets that are in the file
  const exhibits = exhibitList(resume, shown('history') ? jobs : [], shown('capabilities') ? skills : [], kept)

  const leaves = {
    subject: () => {
      const now = jobs.find((j) => !j.endDate)
      const sheet = {
        type: 'summary',
        name: basics.name,
        rows: [
          ['Occupation', basics.label],
          ['Base', place(basics.location)],
          ['Present post', now && [now.position, now.name].filter(Boolean).join(', ')],
        ].filter((r) => r[1]),
        remarks: paragraphs(basics.summary),
        reason: paragraphs(extras.why),
        // these belong under Capabilities and Contact; with nothing to file there they are noted here
        method: has.capabilities ? [] : paragraphs(extras.how),
        next: has.contact ? '' : extras.next,
        margin: extras.outside || interests.map((x) => x.name).join(', '),
      }
      const first = exhibits.slice(0, PER_SPREAD)
      if (shown('exhibits')) return [sheet, { type: 'sleeves', items: first }]
      const loose = has.exhibits ? [] : first // a side project with no projects to file it with
      return ids.length > 1 || loose.length ? [sheet, { type: 'contents', items: loose }] : [sheet]
    },
    history: () => {
      const all = sheets(
        jobs,
        (j) => 3 + lines(j.summary, 38) + j.highlights.reduce((n, h) => n + lines(h, 36), 0) + (j.refs.length ? 1.5 : 0),
        PER_SHEET
      ).map((entries, i, a) => ({ type: 'report', entries, sheet: i + 1, of: a.length }))
      const dated = jobs.filter((j) => j.from !== null)
      const held = shown('exhibits') ? exhibits.filter((x) => x.from !== null) : []
      // one bar on its own would be drawn to no scale at all
      if (dated.length && dated.length + held.length > 1) all.splice(1, 0, chart(dated, held))
      return all
    },
    exhibits: () =>
      chunk(exhibits, PER_SPREAD).flatMap((items, i, a) => [
        { type: 'register', items, total: exhibits.length, sheet: i + 1, of: a.length },
        { type: 'sleeves', items },
      ]),
    capabilities: () => {
      const all = sheets(skills, (g) => 2 + Math.max(1, Math.ceil(g.keywords.length / 2)) * 1.6, 99).map((groups, i, a) => ({
        type: 'form',
        groups,
        sheet: i + 1,
        of: a.length,
      }))
      const seen = new Map()
      if (shown('exhibits')) for (const x of exhibits) for (const k of new Set(x.keywords)) seen.set(k, [...(seen.get(k) || []), x])
      const method = paragraphs(extras.how)
      const cross = [...seen].slice(0, 12)
      if (method.length || cross.length) all.splice(1, 0, { type: 'method', method, cross })
      return all
    },
    records: () => {
      const all = chunk(education, 3).map((items, i, a) => ({ type: 'certificates', items, sheet: i + 1, of: a.length }))
      if (interests.length && extras.outside) all.splice(1, 0, { type: 'interests', items: interests })
      return all
    },
    contact: () => {
      const all = [{ type: 'routing', rows: contact }]
      if (extras.next || basics.email) all.push({ type: 'enquiry', name: basics.name, next: paragraphs(extras.next), email: basics.email })
      return all
    },
  }

  const sections = ids.map((id) => {
    const list = leaves[id]()
    if (list.length % 2) list.push({ type: 'tail' })
    return { id, label: TABS[id], spreads: chunk(list, 2), count: list.filter((l) => l.type !== 'tail').length }
  })
  return {
    sections,
    exhibits,
    // where the accounts are printed when there is no folder to work (no scripts, or on paper)
    accountsIn: shown('exhibits') ? 'exhibits' : has.exhibits ? '' : 'subject',
    name: basics.name,
    label: basics.label,
    initials: initials(basics.name),
    rtl: isRtl(`${basics.name} ${basics.summary}`),
    counts: { history: jobs.length, exhibits: exhibits.length, capabilities: skills.length, records: education.length || interests.length, contact: contact.length },
  }
}

// periods of service, drawn to scale between the first and last year on file
function chart(jobs, exhibits) {
  const rows = [
    ...jobs.map((j) => ({ mark: j.n, name: j.name, from: j.from, to: j.to, when: j.when.join(' ') })),
    ...exhibits.slice(0, 6).map((x) => ({ mark: x.letter, name: x.name, from: x.from, to: x.to, when: x.when, exhibit: true })),
  ]
  const first = Math.floor(Math.min(...rows.map((r) => r.from)))
  const last = Math.max(first + 1, Math.ceil(Math.max(...rows.map((r) => r.to ?? r.from + 1))))
  const step = [1, 2, 5, 10, 20, 50].find((s) => (last - first) / s <= 7) || 100
  const pct = (v) => ((v - first) / (last - first)) * 100
  const years = []
  for (let y = first; y <= last; y += step) years.push({ y, x: pct(y) })
  return {
    type: 'periods',
    years,
    rows: rows.map((r) => ({ ...r, open: r.to === null, x: pct(r.from), w: Math.max(1.5, pct(r.to ?? last) - pct(r.from)) })),
  }
}
