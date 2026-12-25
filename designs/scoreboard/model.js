// Turns a résumé into what hangs on the board: the name, the message line and one entry for each tab.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

export const PARTS = ['seasons', 'squad', 'academy', 'cup-runs', 'ticket-office']
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

// the letters the dot face has: Latin, with its accents, and common punctuation
export const inDots = (text) => /^[\u0020-\u007e\u00a0-\u017f\u2010-\u2015\u2018-\u201e\u2022\u2026\u20ac\u2122]*$/.test(text)
export const isRtl = (text) => {
  const strong = String(text).match(/[\p{L}]/u)
  return Boolean(strong && /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(strong[0]))
}

// "First sentence. The rest" -> ["First sentence.", "The rest"]. Very short starts ("Hi.") take the next one along.
function firstSentence(text) {
  const m = text.match(/^[\s\S]{12,}?(?:[.!?…]["”’)]?(?=\s)|[。！？])/)
  return m ? [m[0].trim(), text.slice(m[0].length).trim()] : [text, '']
}

// months since year 0, for comparing dates written with and without a month
const from = (d) => +d.slice(0, 4) * 12 + (d.length > 4 ? +d.slice(5, 7) - 1 : 0)
const until = (d) => +d.slice(0, 4) * 12 + (d.length > 4 ? +d.slice(5, 7) : 12)

// Which season a project belongs to. A season whose own text names the project has it; otherwise
// it goes to the season its dates share the most months with. Each project is counted once, or not at all.
function seasonOf(project, work) {
  const name = project.name.toLowerCase()
  const named = work.findIndex((w) => name.length > 3 && [w.summary, ...w.highlights].some((t) => t.toLowerCase().includes(name)))
  if (named >= 0) return named
  const start = project.startDate || project.endDate
  if (!start) return -1
  const a = from(start)
  const b = until(project.endDate || project.startDate)
  let best = -1
  let most = 0
  work.forEach((w, i) => {
    if (!w.startDate) return
    const shared = Math.min(b, w.endDate ? until(w.endDate) : Infinity) - Math.max(a, from(w.startDate))
    if (shared > 0 && shared >= most) [best, most] = [i, shared]
  })
  return best
}

// first and last year over a list of dated entries, or nothing
function span(items) {
  const years = items.flatMap((x) => [year(x.startDate), year(x.endDate)]).filter(Boolean).map(Number)
  return years.length ? { from: Math.min(...years), to: Math.max(...years) } : {}
}
// a project without an end date is dated by its start alone: only a job is taken to be running still
const when = (x) => (x.endDate ? period(x.startDate, x.endDate) : year(x.startDate))

export function model(resume, settings) {
  const { basics, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => PARTS.includes(k)) : PARTS
  const shows = (k) => wanted.includes(k)

  // oldest first; the résumé lists the newest first
  const work = [...resume.work].reverse()
  if (work.every((w) => w.startDate)) work.sort((a, b) => from(a.startDate) - from(b.startDate))

  const about = paragraphs(basics.summary)
  const [opening, more] = about.length ? firstSentence(about[0]) : ['', '']
  const where = place(basics.location)
  const newest = work[work.length - 1]
  const job = newest ? [newest.position, newest.name].filter(Boolean).join(', ') : ''
  const message = opening || basics.label || job || where
  const crest = [message !== basics.label && basics.label, message !== where && where].filter(Boolean)

  const side = extras.sideProject.name ? extras.sideProject : null
  const outside = extras.outside || interests.map((i) => i.name).join(', ')
  const names = skills.reduce((n, g) => n + (g.keywords.length || 1), 0)
  const links = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const tabs = []
  const seasons = shows('seasons') ? work : []
  const linked = projects.map((p) => seasonOf(p, work))
  seasons.forEach((w, i) => {
    const longRole = w.position.length > 44
    tabs.push({
      id: `season-${i + 1}`,
      kind: 'season',
      plate: year(w.startDate) || year(w.endDate),
      name: w.name,
      period: period(w.startDate, w.endDate),
      url: w.url,
      from: w.startDate ? +year(w.startDate) : undefined,
      to: w.endDate ? +year(w.endDate) : w.startDate ? 'now' : undefined,
      role: longRole ? '' : w.position,
      longRole: longRole ? w.position : '',
      position: w.position,
      summary: paragraphs(w.summary),
      points: w.highlights,
      played: projects.map((p, n) => ({ name: p.name, when: when(p), n })).filter((p) => linked[p.n] === i),
    })
  })
  for (const t of tabs) if (t.played.length) t.count = { n: t.played.length, label: 'Appearances', hint: t.played.length > 1 ? 'projects in this season' : 'project in this season' }

  const spare = [] // what has no tab of its own to stand on; it joins the notes
  const strip = (tab, title, text) => {
    if (!text) return
    // a short text goes on the strip, a long one into the panel above it, where there is room to read on
    if (tab && text.length <= 420) tab.strip = { title, text: paragraphs(text) }
    else if (tab) tab.notes = [{ title, text: paragraphs(text) }]
    else spare.push({ title, text: paragraphs(text) })
  }
  const add = (part, on, tab) => {
    if (!on || !shows(part)) return null
    tabs.push({ id: part, kind: part, ...tab })
    return tabs[tabs.length - 1]
  }
  const squad = add('squad', skills.length, { name: 'Squad', count: { n: names, label: 'Names', hint: 'skills on the team sheet' } })
  const academy = add('academy', education.length, {
    name: 'Academy',
    ...span(education),
    count: education.length > 1 && { n: education.length, label: 'Entries', hint: 'places of study' },
    schools: education.map((e) => ({ ...e, study: [e.studyType, e.area].filter(Boolean).join(' in '), when: when(e) })),
  })
  const cups = add('cup-runs', projects.length || side, {
    name: 'Cup Runs',
    ...span(projects),
    count: projects.length > 0 && { n: projects.length, label: 'Fixtures', hint: projects.length > 1 ? 'projects' : 'project' },
    fixtures: projects.map((p) => ({ ...p, when: when(p) })),
    side,
  })
  const tickets = add('ticket-office', links.length, {
    name: 'Ticket Office',
    count: { n: links.length, label: 'Turnstiles', hint: links.length > 1 ? 'ways in' : 'way in' },
    links,
  })
  strip(squad, 'Training', extras.how)
  strip(cups, 'Next fixture', extras.next)
  strip(academy || tickets, 'Off season', outside)
  if (tickets && !tickets.strip && where) tickets.strip = { title: 'Home ground', text: [where] }

  const notes = [{ title: 'Manager’s notes', text: [more, ...about.slice(1), ...paragraphs(extras.why)].filter(Boolean) }, ...spare].filter((n) => n.text.length)
  if (!seasons.length && notes.length) tabs.unshift({ id: 'notes', kind: 'notes', name: 'Notes' })

  const open = seasons.length ? (settings?.opensOn === 'first' ? 0 : seasons.length - 1) : 0
  if (tabs[open]) tabs[open].notes = [...notes, ...(tabs[open].notes || [])]

  const colors = {}
  if (HEX.test(settings?.colors?.dot || '')) colors['--dot'] = settings.colors.dot
  if (HEX.test(settings?.colors?.paint || '')) colors['--paint'] = settings.colors.paint

  return { name: basics.name, message, crest, tabs, open, seasons: tabs.slice(0, seasons.length), skills: shows('squad') ? skills : [], rtl: isRtl(basics.name), colors }
}

// ---- how large the name can be lit ----

// rows a text takes when each holds at most `max` letters, breaking after spaces and hyphens as a browser does
function rows(text, max) {
  const out = ['']
  for (const bit of text.match(/[^\s-]+-?|-|\s+/g) || []) {
    const line = out[out.length - 1]
    if ((line + bit).trimEnd().length <= max) out[out.length - 1] = line + bit
    else if (bit.trim()) out.push(bit)
  }
  return out.map((r) => r.trimEnd())
}
// [letters in the longest row, rows]: one row while its dots stay at least `good` wide, then two, three and four
function longest(name, width, good, least) {
  const text = name.toUpperCase()
  const cap = Math.floor(width / least / 6)
  const word = Math.min(cap, Math.max(...text.split(/[\s]+|(?<=-)/).map((w) => w.length)))
  let best = [word, rows(text, word).length]
  for (let n = 1; n <= 4; n++) {
    let max = word
    while (rows(text, max).length > n && max < cap) max++
    if (rows(text, max).length > n) continue
    best = [Math.max(...rows(text, max).map((r) => Math.min(r.length, cap))), n]
    if (width / (best[0] * 6 + 3) >= good) return best
  }
  return best
}
export function nameSizes(name) {
  const [wide, high] = longest(name, 1100, 7, 4)
  return { '--n-wide': wide, '--n-high': high, '--n-mid': longest(name, 740, 6, 3)[0], '--n-slim': longest(name, 350, 3.4, 2)[0] }
}
