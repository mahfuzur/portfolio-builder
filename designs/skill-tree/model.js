// Turns a résumé into a tree. Pure: no window and no random numbers, so the build and the browser agree.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format.js'
import { GLYPHS, glyphFor, spare } from './glyphs.js'

export const SECTIONS = ['about', 'work', 'projects', 'education', 'side', 'contact']
export const LIMBS = 5 // areas; any more are gathered into one called "Other"
export const NODES = 9 // nodes on a limb; any more wait behind a "plus" node

/* ------------------------------------------------------------------ words */

const words = (t) => t.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}+#]+/gu) || []
const stem = (w) => (/^[a-z]{4,}s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w)
const key = (t) => words(t).map(stem).join(' ') || t.trim().toLowerCase()
const same = (a, b) => key(a) === key(b)
// "Grading and drainage" stands for itself and for each half
const halves = (t) => t.split(/\s+(?:and|&|\+)\s+|\s*[,/&]\s*/i).filter(Boolean).map(key)
const UNSPACED = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]/u

// Is this name written out in the text? Very short names ("Go", "R") must match their capitals as well.
function mentions(text, name) {
  if (!text || !name) return false
  if (/^[\x21-\x7e]{1,3}$/.test(name)) {
    const safe = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return name !== name.toLowerCase() && new RegExp(`(^|[^\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}+#])`, 'u').test(text)
  }
  if (UNSPACED.test(name)) return Array.from(name).length > 1 && text.includes(name)
  return ` ${words(text).map(stem).join(' ')} `.includes(` ${key(name)} `)
}

// "BSc in Landscape Architecture"
const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')

function sentence({ summary }) {
  const line = paragraphs(summary)[0] || ''
  const first = (line.match(/^.*?(?:[.!?؟](?=\s|$)|[。！？])/su) || [line])[0].trim()
  const c = Array.from(first)
  return c.length > 130 ? c.slice(0, 129).join('').replace(/\s+\S*$/, '') + '…' : first
}

const names = (v) => (Array.isArray(v) ? v : [v]).filter((x) => typeof x === 'string' && x.trim())
const record = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})

/* ------------------------------------------------------------------- tree */

export function build(resume, settings = {}) {
  const { basics, skills, interests, extras } = resume
  const show = Array.isArray(settings?.sections) ? SECTIONS.filter((x) => settings.sections.includes(x)) : SECTIONS
  const on = (part) => show.includes(part)

  // Everything a skill can have been used for, or learned at.
  const jobs = (on('work') ? resume.work : []).map((w, i) => ({
    id: `job-${i}`,
    kind: 'job',
    name: w.name,
    role: w.position,
    when: period(w.startDate, w.endDate),
    start: w.startDate,
    url: w.url,
    text: w.summary,
    points: w.highlights,
    lines: [w.position, w.summary, ...w.highlights],
  }))
  const projects = (on('projects') ? resume.projects : []).map((p, i) => ({
    id: `project-${i}`,
    kind: 'project',
    name: p.name,
    when: period(p.startDate, p.endDate),
    start: p.startDate,
    url: p.url,
    text: p.description,
    points: p.highlights,
    tags: p.keywords,
    lines: [p.name, p.description, ...p.highlights],
  }))
  const x = extras.sideProject
  if (on('side') && x.name) projects.push({ id: 'project-side', kind: 'project', side: true, name: x.name, when: '', start: '', url: x.url, text: x.description, points: [], tags: [], lines: [x.name, x.description] })
  const studies = (on('education') ? resume.education : []).map((e, i) => ({
    id: `study-${i}`,
    kind: 'study',
    name: e.institution,
    role: degree(e),
    when: period(e.startDate, e.endDate),
    start: e.startDate,
    url: e.url,
    text: '',
    points: [],
    lines: [degree(e)],
  }))
  const things = [...jobs, ...projects, ...studies]

  // a project and a job belong together when one is named in the other's text
  for (const p of projects) p.jobs = jobs.filter((j) => mentions(j.lines.join('. '), p.name) || mentions(p.lines.join('. '), j.name)).map((j) => j.id)

  /* The areas. A group with keywords is an area; a group without is a skill by itself. */
  let areas = skills.filter((g) => g.keywords.length).map((g) => ({ name: g.name, items: g.keywords.map((name) => ({ name, area: g.name })) }))
  const loose = skills.filter((g) => !g.keywords.length)
  if (loose.length) areas.push({ name: areas.length ? 'Other' : 'Skills', items: loose.map((g) => ({ name: g.name, area: '' })) })

  let from = 'skills'
  if (!areas.length && jobs.length) {
    // No skills given: each job title is a limb and its duties are the nodes, or the places where it was done.
    from = 'titles'
    for (const j of jobs) {
      const title = j.role || j.name
      let area = areas.find((a) => same(a.name, title))
      if (!area) areas.push((area = { name: title, items: [] }))
      const own = (name, quote) => area.items.push({ name, area: title, from: j.id, quote })
      if (j.points.length) j.points.forEach((t) => own(t, true))
      else own(j.name)
    }
  } else if (!areas.length && studies.length) {
    from = 'study'
    areas = [{ name: 'Study', items: studies.map((e) => ({ name: e.role || e.name, area: 'Study', from: e.id })) }]
  }
  if (areas.length > LIMBS) {
    const rest = areas.slice(LIMBS - 1)
    areas = [...areas.slice(0, LIMBS - 1), { name: 'Other', items: rest.flatMap((a) => a.items) }]
  }

  const ties = record(settings?.ties)
  const glyphs = Object.entries(record(settings?.glyphs)).filter(([, g]) => GLYPHS[g])
  const chosen = (name) => glyphs.find(([k]) => same(k, name))?.[1] || glyphFor(name)

  const limbs = areas.map((a, l) => {
    const glyph = chosen(a.name) || spare(l)
    const seen = new Set()
    const items = a.items.filter((it) => {
      const k = `${key(it.name)}|${it.from || ''}`
      return seen.has(k) ? false : seen.add(k)
    })
    const nodes = items.map((it, i) => {
      const uses = [] // { id, quote }
      const use = (t, quote = '') => uses.some((u) => u.id === t.id) || uses.push({ id: t.id, quote })
      if (it.from) use(things.find((t) => t.id === it.from))
      else
        for (const t of things) {
          const line = t.lines.find((text) => mentions(text, it.name))
          const tag = t.tags?.some((tag) => same(tag, it.name) || (halves(it.name).length > 1 && halves(it.name).includes(key(tag))))
          const tied = Object.entries(ties).some(([k, v]) => same(k, it.name) && names(v).some((n) => same(n, t.name)))
          if (line || tag || tied) use(t, line && (t.points.includes(line) || line === t.text) ? line : '')
        }
      uses.sort((p, q) => things.findIndex((t) => t.id === p.id) - things.findIndex((t) => t.id === q.id))
      const starts = (kind) => uses.map((u) => things.find((t) => t.id === u.id)).filter((t) => (t.kind === 'study') === kind && t.start).map((t) => t.start.slice(0, 4)).sort()
      const [learned, worked] = [starts(true), starts(false)]
      const studied = uses.some((u) => u.id.startsWith('study')) && !(learned[0] && worked[0] && worked[0] < learned[0])
      return { id: `skill-${l}-${i}`, kind: 'skill', name: it.name, area: it.area, limb: `limb-${l}`, glyph: chosen(it.name) || glyph, uses, studied, duty: Boolean(it.quote), parent: null, shared: [] }
    })
    let shown = nodes
    if (nodes.length > NODES) {
      const rest = nodes.slice(NODES - 1)
      const ids = [...new Set(rest.flatMap((n) => n.uses.map((u) => u.id)))]
      shown = [...nodes.slice(0, NODES - 1), { id: `plus-${l}`, kind: 'plus', name: `${rest.length} more`, limb: `limb-${l}`, uses: ids.map((id) => ({ id, quote: '' })), rest, parent: null, shared: [] }]
    }
    // A résumé does not say which skill led to which, so nothing here claims it. A node stands on another,
    // rather than straight on the limb, only when one job, project or course used both.
    const taken = new Set()
    for (const [i, n] of shown.entries()) {
      if (n.kind !== 'skill') continue
      const base = shown.slice(0, i).find((b) => !b.parent && !taken.has(b.id) && b.uses.some((u) => n.uses.some((v) => v.id === u.id)))
      if (!base) continue
      taken.add(base.id)
      n.parent = base.id
      n.shared = base.uses.filter((u) => n.uses.some((v) => v.id === u.id)).map((u) => u.id)
    }
    return { id: `limb-${l}`, kind: 'limb', name: a.name, glyph, nodes: shown }
  })

  // Each project hangs under one skill it used, as long as that skill has nothing hanging from it yet.
  const slot = new Map()
  const all = limbs.flatMap((l) => l.nodes)
  for (const p of projects) {
    const used = all.filter((n) => n.uses.some((u) => u.id === p.id))
    p.used = used.map((n) => n.id)
    const free = used.find((n) => !slot.has(n.id))
    p.home = free ? free.id : null
    if (free) slot.set(free.id, p.id)
  }

  const contact = !on('contact')
    ? []
    : [
        basics.email && ['Email', basics.email, `mailto:${basics.email}`],
        basics.url && ['Website', plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => [p.network || host(p.url), p.username || plainUrl(p.url), p.url]),
      ].filter(Boolean)

  const about = on('about')
  return {
    name: basics.name,
    initials: initials(basics.name),
    label: basics.label,
    where: place(basics.location),
    sentence: about ? sentence(basics) : '',
    about: about
      ? {
          summary: paragraphs(basics.summary),
          parts: [
            ['Why', paragraphs(extras.why)],
            ['How', paragraphs(extras.how)],
            ['Outside work', extras.outside ? paragraphs(extras.outside) : interests.length ? [interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': ')).join(', ')] : []],
            ['Next', paragraphs(extras.next)],
          ].filter(([, t]) => t.length),
        }
      : { summary: [], parts: [] },
    from,
    limbs,
    jobs,
    projects,
    studies,
    things: Object.fromEntries(things.map((t) => [t.id, t])),
    contact,
  }
}

export function initials(name) {
  const w = name.split(/[\s\-–]+/).filter((p) => /[\p{L}\p{N}]/u.test(p))
  const first = (t) => Array.from(t || '').find((c) => /[\p{L}\p{N}]/u.test(c)) || ''
  return (first(w[0]) + (w.length > 1 ? first(w[w.length - 1]) : '')).toUpperCase()
}

/* ------------------------------------------------------------------ labels */

const wide = (c) => (/[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60]/.test(c) ? 2 : 1)
const width = (t) => Array.from(t).reduce((n, c) => n + wide(c), 0)

// A name on at most `rows` lines of `max` characters. What does not fit is given in full on the plate.
export function wrap(text, max = 18, rows = 2) {
  const lines = ['']
  const tokens = text.split(/\s+/).flatMap((w) => {
    if (width(w) <= max + 3) return [[w, ' ']]
    // a word longer than a line is broken where it must be
    const parts = ['']
    for (const c of w) width(parts[parts.length - 1] + c) > max ? parts.push(c) : (parts[parts.length - 1] += c)
    return parts.map((p, i) => [p, i ? '' : ' '])
  })
  for (const [t, gap] of tokens) {
    const last = lines[lines.length - 1]
    if (!last) lines[lines.length - 1] = t
    else if (gap && width(last + gap + t) <= max) lines[lines.length - 1] = last + gap + t
    else lines.push(t)
  }
  if (lines.length <= rows) return lines
  const kept = lines.slice(0, rows)
  let last = kept[rows - 1]
  while (width(last) > max + 2) last = Array.from(last).slice(0, -1).join('')
  kept[rows - 1] = last.replace(/[\s,;:·&-]+$/, '') + '…'
  return kept
}
