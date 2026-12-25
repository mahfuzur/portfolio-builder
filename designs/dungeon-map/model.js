// Turns a résumé into chambers. A part with nothing in it gives no chamber.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

const SECTIONS = ['about', 'education', 'skills', 'work', 'projects', 'outside', 'contact']
const NAMES = {
  entrance: 'Entrance',
  library: 'The library',
  workshop: 'The workshop',
  gallery: 'The long gallery',
  cellars: 'The old cellars',
  court: 'The well court',
  gate: 'The far gate',
}
const MOST = 20 // chambers on one sheet; past this the oldest jobs share the cellars
const SIDE_ROOMS = 3 // to a job; further projects go to the gallery

export const isRtl = (t) => (t.match(/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g) || []).length * 2 > (t.match(/\p{L}/gu) || []).length

const words = (t) => t.split(/\s+/).filter(Boolean).length

// The first sentence. A full stop after a short run of letters is taken for an abbreviation.
function firstSentence(paragraph) {
  for (const m of paragraph.matchAll(/[.!?…]+["”’)]*\s+|[。！？]+/g)) {
    const end = m.index + m[0].length
    if (end > 24 || /[。！？]/.test(m[0])) return paragraph.slice(0, end).trim()
  }
  return paragraph
}

/* ---------- which job a project came from ---------- */

const start = (d) => (d ? `${d}-01`.slice(0, 7) : '')
const finish = (d) => (d ? (d.length === 4 ? `${d}-12` : d.slice(0, 7)) : '9999-12')
const months = (d) => +d.slice(0, 4) * 12 + +d.slice(5, 7)

function homeOf(project, jobs) {
  const said = (hay, needle) => needle.length > 3 && hay.toLowerCase().includes(needle.toLowerCase())
  const own = [project.description, ...project.highlights].join(' ')
  const named = jobs.findIndex((j) => said([j.summary, ...j.highlights].join(' '), project.name) || said(own, j.name))
  if (named >= 0) return named
  if (!project.startDate && !project.endDate) return -1
  // a project without a last date is counted by its first year, not as still going on
  const a = months(start(project.startDate || project.endDate))
  const b = months(finish(project.endDate || project.startDate))
  let best = -1
  let most = 0
  jobs.forEach((j, i) => {
    if (!j.startDate) return
    const shared = Math.min(b, months(finish(j.endDate))) - Math.max(a, months(start(j.startDate))) + 1
    if (shared > most) [best, most] = [i, shared]
  })
  return best
}

/* ---------- the chambers ---------- */

const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
// only a job without a last date is still going on
const years = (x, job) => (job || x.endDate ? period(x.startDate, x.endDate) : period(x.startDate, x.startDate))

function projectItem(p) {
  return { name: p.name, when: years(p), paras: paragraphs(p.description), points: p.highlights, tags: p.keywords, url: p.url }
}
function jobItem(j) {
  return { name: j.name, role: j.position, when: years(j, true), paras: paragraphs(j.summary), points: j.highlights, url: j.url }
}

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const on = (k) => wanted.includes(k)
  const names = { ...NAMES }
  for (const k of Object.keys(NAMES)) {
    const v = settings?.names?.[k]
    if (typeof v === 'string' && v.trim()) names[k] = v.trim()
  }

  const jobs = on('work') ? work : []
  const made = on('projects') ? projects : []
  const side = on('projects') && extras.sideProject.name ? extras.sideProject : null
  const outside = on('outside') ? paragraphs(extras.outside) : []
  const likes = on('outside') && !outside.length ? interests : []
  const links = on('contact')
    ? [
        basics.email && { kind: 'Email', text: basics.email, url: `mailto:${basics.email}` },
        basics.url && { kind: 'Website', text: plainUrl(basics.url), url: basics.url },
        ...basics.profiles.map((p) => ({ kind: p.network || host(p.url), text: p.username || plainUrl(p.url), url: p.url })),
      ].filter((x) => x && x.url)
    : []
  const next = on('about') ? paragraphs(extras.next) : []
  const how = on('about') ? paragraphs(extras.how) : []
  const groups = on('skills') ? skills : []
  const schools = on('education') ? education : []

  // jobs that keep a chamber of their own, and the projects off each
  const fixed = 1 + (schools.length > 0) + (groups.length > 0) + (outside.length + likes.length > 0) + Boolean(side) + (links.length + next.length > 0)
  const homes = made.map((p) => homeOf(p, jobs))
  let kept = jobs.length
  let sides
  let loose
  for (; ; kept--) {
    sides = jobs.map(() => [])
    loose = []
    made.forEach((p, i) => {
      const h = homes[i]
      if (h >= 0 && h < kept && sides[h].length < SIDE_ROOMS) sides[h].push(p)
      else loose.push(p)
    })
    const n = fixed + kept + (kept < jobs.length) + (loose.length > 0) + made.length - loose.length
    if (n <= MOST || kept === 0) break
  }

  const stems = []
  const name = basics.name
  const summary = on('about') ? paragraphs(basics.summary) : []
  const sentence = summary.length ? firstSentence(summary[0]) : ''
  const where = place(basics.location)
  const lines = [sentence.length <= 170 && basics.label.length <= 44 && basics.label, sentence.length <= 170 ? sentence : basics.label.slice(0, 170)].filter(Boolean)
  stems.push({
    kind: 'entrance',
    title: names.entrance,
    name,
    lines: lines.length ? lines : [where].filter(Boolean),
    entry: { when: where, paras: [...summary, ...(on('about') ? paragraphs(extras.why) : []), ...(groups.length ? [] : how)] },
  })
  if (schools.length)
    stems.push({
      kind: 'library',
      title: names.library,
      count: schools.length,
      sub: schools.length === 1 ? schools[0].institution : '',
      entry: { list: schools.map((e) => ({ name: e.institution, role: degree(e), when: years(e), url: e.url })) },
    })
  if (groups.length)
    stems.push({
      kind: 'workshop',
      title: names.workshop,
      racks: groups.map((g) => ({ name: g.name, pegs: g.keywords.length })),
      entry: { list: groups.map((g) => ({ name: g.name, line: g.keywords.join(', ') })), after: how },
    })
  jobs.slice(0, kept).forEach((j, i) => {
    const item = jobItem(j)
    stems.push({
      kind: 'job',
      title: j.name,
      when: item.when,
      words: words([j.position, j.summary, ...j.highlights].join(' ')),
      entry: { ...item, name: '' },
      sides: sides[i].map((p) => ({ kind: 'project', title: p.name, entry: { ...projectItem(p), name: '' } })),
    })
  })
  if (loose.length)
    stems.push({ kind: 'gallery', title: names.gallery, plinths: loose.map((p) => p.name), entry: { list: loose.map(projectItem) } })
  if (kept < jobs.length) {
    const old = jobs.slice(kept)
    const all = old.flatMap((j) => [j.startDate, j.endDate]).filter(Boolean).map((d) => d.slice(0, 4)).sort()
    stems.push({
      kind: 'cellars',
      title: names.cellars,
      when: all.length ? [...new Set([all[0], all.at(-1)])].join('–') : '',
      entry: { list: old.map(jobItem) },
    })
  }
  const aside = side && {
    kind: 'project',
    title: side.name,
    side: true,
    entry: { paras: paragraphs(side.description), url: side.url, role: 'Side project' },
  }
  if (outside.length || likes.length)
    stems.push({
      kind: 'court',
      title: names.court,
      entry: { paras: outside, list: likes.map((x) => ({ name: x.name, line: x.keywords.join(', ') })) },
      sides: aside ? [aside] : [],
    })
  else if (aside) stems.push(aside)
  if (links.length || next.length) stems.push({ kind: 'gate', title: names.gate, arms: links.map((l) => l.kind), entry: { links, next } })

  // numbered in the order they are met: a job, then its side rooms
  let no = 0
  let object = 0
  for (const stem of stems) {
    for (const c of [stem, ...(stem.sides || [])]) {
      c.no = ++no
      if (c !== stem) c.off = stem
      if (c.kind === 'project') c.object = object++
    }
  }
  const chambers = stems.flatMap((x) => [x, ...(x.sides || [])])

  const colors = {}
  for (const [k, v] of Object.entries(settings?.colors || {})) if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) colors[k] = v

  return {
    name,
    label: basics.label,
    stems,
    chambers,
    colors,
    seed: (typeof settings?.seed === 'string' && settings.seed.trim()) || name,
    rtl: isRtl([name, basics.label, basics.summary, ...chambers.slice(1).map((c) => (Object.values(names).includes(c.title) ? '' : c.title))].join(' ')),
  }
}
