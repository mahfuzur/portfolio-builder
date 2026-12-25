// Turns a résumé into channels. A channel has items in the order the trace shows them, each with a place along
// the trace (in years when the résumé gives dates, otherwise simply one after another) and what the readout says.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const PARTS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const NAMES = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()
const text = (t) => ({ kind: 'text', t })
const list = (items) => ({ kind: 'list', items })
const link = (url) => ({ kind: 'link', t: plainUrl(url), url })
const pair = (k, t) => ({ kind: 'pair', k, t })

// A date as a number of years. A bare year could be any day in it, so it stands in the middle.
function moment(date, end) {
  const m = /^(\d{4})(?:-(\d{2}))?/.exec(date || '')
  if (!m) return null
  return m[2] ? { at: +m[1] + (+m[2] - (end ? 0 : 1)) / 12, bare: false, year: +m[1] } : { at: +m[1] + 0.5, bare: true, year: +m[1] }
}
export const today = () => {
  const d = new Date()
  return d.getFullYear() + d.getMonth() / 12 + d.getDate() / 365
}
// the latest date the résumé mentions: stands in for today until the page is open in a browser
export function lastDate(resume) {
  const all = [...resume.work, ...resume.projects, ...resume.education].flatMap((x) => [moment(x.startDate), moment(x.endDate, true)]).filter(Boolean)
  return all.length ? Math.max(...all.map((x) => x.at)) + 1 : 0
}

// start and end of one entry in years, or null without a date
function span(x, now) {
  let a = moment(x.startDate)
  let b = moment(x.endDate, true)
  if (!a && !b) return null
  if (!a) a = { ...b, at: b.at - 0.5 }
  const open = !b
  if (open) b = { at: Math.max(now, a.at), bare: false, year: Math.floor(now) }
  if (a.bare && b.bare && a.year === b.year) return { s: a.year + 0.25, e: a.year + 0.75, open, sb: true, eb: true }
  return { s: a.at, e: Math.max(b.at, a.at + 0.12), open, sb: a.bare, eb: b.bare }
}

// Oldest first. Résumés list the newest first, so entries without dates are simply turned round.
function inTime(entries, now) {
  const all = entries.map((x, i) => ({ x, i, at: span(x, now) })).reverse()
  const dated = all.filter((o) => o.at).sort((a, b) => a.at.s - b.at.s || a.at.e - b.at.e)
  return { dated, undated: all.filter((o) => !o.at) }
}

// Places items along the trace. Those without a date follow behind the dated ones, a step apart.
function along(dated, undated, make) {
  const items = dated.map((o) => ({ ...make(o.x), s: o.at.s, e: o.at.e, open: o.at.open, dated: true, from: o.x }))
  let from = 0
  let to = 0
  let unit = 1
  let known = null
  if (items.length) {
    from = Math.min(...items.map((i) => i.s))
    to = Math.max(...items.map((i) => i.e))
    known = [from, to]
    unit = Math.max(0.6, (to - from) / 9)
    if (undated.length) to += unit * 0.7
  }
  for (const o of undated) {
    items.push({ ...make(o.x), s: to, e: to + unit, open: false, dated: false, from: o.x })
    to += unit
  }
  const pad = (to - from) * 0.045
  return { items, from: from - pad, to: to + pad, known }
}

const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' ')
const stem = (w) => w.toLowerCase().replace(/s$/, '')
const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// is this skill written, as whole words, in an entry's own text? "Waterfront" and "Waterfronts" count as one
function names(entry, skill) {
  const own = [entry.position, entry.summary, entry.description, ...(entry.highlights || []), ...(entry.keywords || [])].filter(Boolean).join(' \n ')
  if (skill.length < 4) return new RegExp(`(^|[^\\p{L}\\p{N}])${escape(skill)}(?![\\p{L}\\p{N}+#])`, 'u').test(own)
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escape(stem(skill))}s?(?![\\p{L}\\p{N}])`, 'iu').test(own)
}

function about(resume) {
  const { basics, extras, interests, work } = resume
  const items = []
  const add = (tag, title, short, full, meta = '') => items.push({ tag, title, meta, short, full })
  // the first sentence is the title, the rest of that paragraph comes with the next turn of DETAIL, then everything
  const note = (tag, body, before = [], after = []) => {
    const [first = '', ...rest] = paragraphs(body)
    const cut = /^(.{12,150}?[.!?。])\s+(\S.*)$/su.exec(first)
    add(tag, cut ? cut[1] : first, [...before, ...(cut ? [text(cut[2])] : [])], [...rest.map(text), ...after])
  }
  const where = place(basics.location)
  const who = [basics.label, where].filter(Boolean).join(', ')
  const newest = work[0] ? [work[0].position, work[0].name].filter(Boolean).join(', ') : ''
  if (basics.summary) note('WHO', basics.summary, who ? [text(who)] : [])
  else add('WHO', basics.label || newest || basics.name, basics.label && where ? [text(where)] : [], [])
  if (extras.why) note('WHY', extras.why)
  if (extras.how) note('HOW', extras.how)
  const free = interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)).filter(Boolean)
  if (extras.outside) note('AWAY', extras.outside, [], free.length ? [list(free)] : [])
  else if (free.length) add('AWAY', free.join(', '), [], [])
  if (extras.next) note('NEXT', extras.next)
  const side = extras.sideProject
  if (side?.name) add('SIDE', side.name, [side.description && text(side.description), side.url && link(side.url)].filter(Boolean), [], 'Side project')
  return items
}
const TAGS = { WHY: 'Why', HOW: 'How I work', AWAY: 'Outside work', NEXT: 'What next' }

// one place after another, with a wider step between groups
function row(items, step = () => 0) {
  let at = 0
  items.forEach((it, i) => {
    at += i ? step(items[i - 1], it) : 0
    it.s = at
    it.e = at += 1
  })
  return { items, from: 0, to: at || 1, known: null }
}

export function model(resume, settings, now) {
  const { basics, work, projects, skills, education } = resume
  const asked = Array.isArray(settings?.sections) ? PARTS.filter((p) => settings.sections.includes(p)) : PARTS
  // the name has to be somewhere, so the first channel is always there
  const on = asked.includes('about') ? asked : ['about', ...asked]
  const built = {}

  built.about = row(about(resume).map((it) => ({ ...it, meta: it.meta || TAGS[it.tag] || '' })))

  // ---- experience
  if (work.length) {
    const { dated, undated } = inTime(work, now)
    // One job ended and the next began in the same year or month: that is one step, not a gap and not two at once.
    for (let i = 0; i + 1 < dated.length; i++) {
      const a = dated[i].at
      const b = dated[i + 1].at
      const near = a.eb || b.sb ? Math.floor(a.e) === Math.floor(b.s) : Math.abs(a.e - b.s) < 0.1
      if (!near || a.open || b.s <= a.s + 0.1) continue
      if (a.eb) a.e = b.s
      else if (b.e > a.e + 0.1) b.s = a.e
    }
    built.experience = along(dated, undated, (w) => ({
      title: w.position || w.name,
      meta: [w.position && w.name, period(w.startDate, w.endDate)].filter(Boolean).join(', '),
      label: w.name || w.position,
      short: w.summary ? paragraphs(w.summary).slice(0, 1).map(text) : w.highlights.length ? [list(w.highlights.slice(0, 1))] : [],
      full: [...paragraphs(w.summary).slice(1).map(text), ...(w.highlights.length ? [list(w.summary ? w.highlights : w.highlights.slice(1))] : []), ...(w.url ? [link(w.url)] : [])].filter(
        (b) => b.kind !== 'list' || b.items.length
      ),
      ripples: [],
    }))
    // Ripples: a project whose dates fall, at least half of them, in a job's years. "belongs" in the settings decides over dates.
    const jobs = built.experience.items
    for (const p of on.includes('projects') ? projects : []) {
      const told = Object.entries(settings?.belongs || {}).find(([k]) => same(k, p.name))?.[1]
      const at = span(p, now)
      const share = (j) => (at && j.dated ? Math.min(j.e, at.e) - Math.max(j.s, at.s) : 0)
      const job = told ? jobs.find((j) => same(j.from.name, String(told))) : at && jobs.filter((j) => share(j) >= (at.e - at.s) / 2).sort((a, b) => share(b) - share(a) || b.s - a.s)[0]
      if (!job) continue
      const both = share(job) > 0
      job.ripples.push({ name: p.name, told: Boolean(told), u: both ? (Math.max(job.s, at.s) + Math.min(job.e, at.e)) / 2 : null })
    }
    for (const j of jobs) {
      j.ripples.forEach((r, i) => (r.u ??= j.s + ((j.e - j.s) * (i + 1)) / (j.ripples.length + 1)))
      j.ripples.sort((a, b) => a.u - b.u)
      const told = j.ripples.filter((r) => r.told).map((r) => r.name)
      const dates = j.ripples.filter((r) => !r.told).map((r) => r.name)
      if (told.length) j.full.push(pair('Projects', told.join(', ')))
      if (dates.length) j.full.push(pair('Projects dated in these years', dates.join(', ')))
    }
  }

  // ---- projects
  if (projects.length) {
    const { dated, undated } = inTime(projects, now)
    built.projects = along(dated, undated, (p) => ({
      title: p.name,
      meta: period(p.startDate, p.endDate),
      label: p.name,
      short: p.description ? paragraphs(p.description).slice(0, 1).map(text) : p.highlights.length ? [list(p.highlights.slice(0, 1))] : [],
      full: [
        ...paragraphs(p.description).slice(1).map(text),
        ...((p.description ? p.highlights : p.highlights.slice(1)).length ? [list(p.description ? p.highlights : p.highlights.slice(1))] : []),
        ...(p.keywords.length ? [pair('Keywords', p.keywords.join(', '))] : []),
        ...(p.url ? [link(p.url)] : []),
      ],
    }))
  }

  // ---- skills
  const peaks = skills.flatMap((g, n) => {
    const words = g.keywords.filter(Boolean)
    if (!words.length) return g.name ? [{ title: g.name, group: n, groupName: '', others: [] }] : []
    return words.map((k) => ({ title: k, group: n, groupName: g.name, others: words.filter((w) => w !== k) }))
  })
  if (peaks.length) {
    built.skills = row(
      peaks.map((k) => {
        const used = [
          ...(on.includes('experience') ? work : []).filter((w) => names(w, k.title)).map((w) => w.name || w.position),
          ...(on.includes('projects') ? projects : []).filter((p) => names(p, k.title)).map((p) => p.name),
        ]
        return {
          title: k.title,
          meta: k.groupName,
          label: k.title,
          group: k.group,
          groupName: k.groupName,
          short: k.others.length ? [pair('In the same group', k.others.join(', '))] : [],
          full: used.length ? [pair('Named in', [...new Set(used)].join(', '))] : [],
        }
      }),
      (a, b) => (a.group === b.group ? 0 : 0.7)
    )
  }

  // ---- education
  if (education.length) {
    const { dated, undated } = inTime(education, now)
    built.education = along(dated, undated, (e) => ({
      title: degree(e) || e.institution,
      meta: period(e.startDate, e.endDate),
      label: degree(e) ? e.institution : '',
      done: Boolean(e.endDate) || !e.startDate,
      short: degree(e) && e.institution ? [text(e.institution)] : [],
      full: e.url ? [link(e.url)] : [],
    }))
  }

  // ---- contact
  const links = [
    basics.email && ['Email', basics.email, `mailto:${basics.email}`],
    basics.url && ['Website', plainUrl(basics.url), basics.url],
    ...basics.profiles.filter((p) => p.url).map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
  ].filter(Boolean)
  if (links.length) built.contact = row(links.map(([k, t, url]) => ({ title: t, meta: k, label: k, url, short: [], full: [] })))

  return on
    .filter((id) => built[id]?.items.length)
    .map((id, i) => ({ id, no: i + 1, name: NAMES[id], ...built[id] }))
    .map((ch) => ({ ...ch, start: ['experience', 'projects', 'education'].includes(ch.id) ? ch.items.length - 1 : 0 }))
}

// ---- the window: which part of the trace is across the screen
export const STOPS = 5 // positions of the TIME knob, from the whole trace to one item

const alone = {
  experience: (it) => (it.e - it.s) * 1.24,
  projects: (it) => Math.max(0.5, it.e - it.s) * 1.5,
  education: (it) => (it.e - it.s) * 1.45,
}
// where the cursor stands on an item
export const spot = (ch, it) => (ch.id === 'projects' ? (it.dated ? it.s : (it.s + it.e) / 2) : ch.id === 'education' ? it.e : (it.s + it.e) / 2)

export function windowOf(ch, index, stop) {
  const it = ch.items[index]
  const whole = ch.to - ch.from
  const one = Math.min(whole, it.dated ? alone[ch.id](it) : (it.e - it.s) * (ch.from < 0 || ch.known ? 1.2 : 1))
  const w = whole * (one / whole) ** (stop / (STOPS - 1))
  let c = (it.s + it.e) / 2
  if (ch.id === 'projects' && it.dated) c = it.s + w * 0.22
  if (ch.id === 'education') c = it.e - w * 0.28
  c = Math.min(ch.to - w / 2, Math.max(ch.from + w / 2, c))
  return { c, w, x: spot(ch, it) }
}

const COUNTED = { about: 'notes', experience: 'jobs', projects: 'projects', skills: 'skills', education: 'courses', contact: 'links' }
// "13 years across, 1.3 a division", or "4 of 9 skills" when the résumé gives no dates
export function across(ch, view) {
  const a = view.c - view.w / 2
  const b = a + view.w
  if (ch.known) {
    const y = Math.min(b, ch.known[1]) - Math.max(a, ch.known[0])
    if (y <= 0.05) return 'no dates here'
    const n = y < 2 ? `${Math.max(1, Math.round(y * 12))} months` : `${y < 10 ? y.toFixed(1).replace('.0', '') : Math.round(y)} years`
    return `${n.replace(/^1 (month|year)s$/, '1 $1')} across`
  }
  const n = ch.items.filter((i) => (i.s + i.e) / 2 > a && (i.s + i.e) / 2 < b).length
  return `${n} of ${ch.items.length} ${ch.items.length === 1 ? COUNTED[ch.id].replace(/s$/, '') : COUNTED[ch.id]}`
}
