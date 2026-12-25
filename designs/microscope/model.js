// Turns a résumé into one tree of things to look at: slide > part > entry > detail.
// Every node knows its words. Where it lies on the slide is worked out in place.js.
import { host, paragraphs, period, place, plainUrl, slugify, year } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
export const POWERS = [4, 10, 40, 100]

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const LETTER = /\p{L}/gu
const count = (text, re) => (text.match(re) || []).length
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`
const join = (...list) => list.filter(Boolean).join(', ')

const p = (text) => paragraphs(text).map((t) => ({ kind: 'p', text: t }))
const link = (label, text, href) => ({ kind: 'link', label, text, href })
const visit = (url) => (url ? [link('', plainUrl(url), url)] : [])

// how long something lasted, in years; no dates, no opinion
function years(start, end) {
  if (!start) return 0
  const at = (d) => +d.slice(0, 4) + (d.length > 4 ? (+d.slice(5, 7) - 1) / 12 : 0)
  const to = end ? at(end) : new Date().getFullYear() + new Date().getMonth() / 12
  return Math.max(0.25, to - at(start))
}

// "2013–now" for a whole list of entries
function span(list) {
  const from = list.map((x) => year(x.startDate)).filter(Boolean).sort()[0]
  if (!from) return ''
  const open = list.some((x) => x.startDate && !x.endDate)
  const to = list.map((x) => year(x.endDate)).filter(Boolean).sort().pop()
  const last = open ? 'now' : to || from
  return from === last ? from : `${from}–${last}`
}

// the first words of a longer text, for the end of a leader line; the notes have it whole
const clip = (text, n = 26) => (text.length > n + 4 ? text.slice(0, n).replace(/[\s,.;:]+\S*$/, '') + '…' : text)

const detail = (shape, label, more = {}) => ({ kind: 'detail', shape, label: clip(label), title: label, kids: [], blocks: [], ...more })
const entry = (shape, title, more = {}) => ({ kind: 'entry', shape, title, label: title, kids: [], blocks: [], ...more })
// a highlight is its own title: it is read whole, in large type, at the highest power
const point = (text) => detail('body', text, { long: true })

// More than `max` things never share one field: the last ones go together into one that opens again.
function fold(kids, max, wrap) {
  if (kids.length <= max) return kids
  const rest = kids.slice(max - 1)
  return [...kids.slice(0, max - 1), wrap(rest, fold(rest, max, wrap))]
}

function about({ basics, interests, extras }) {
  const where = place(basics.location)
  const side = extras.sideProject
  const kids = [
    (basics.label || where) && detail('core', basics.label || where, { meta: basics.label ? where : '', core: true }),
    extras.why && detail('body', 'Why this work', { blocks: p(extras.why) }),
    extras.how && detail('body', 'Way of working', { blocks: p(extras.how) }),
    extras.next && detail('body', 'What comes next', { blocks: p(extras.next) }),
    extras.outside && detail('body', 'Outside work', { blocks: p(extras.outside) }),
    side.name && detail('link', side.name, { meta: 'Side project', blocks: [...p(side.description), ...visit(side.url)] }),
    ...interests.map((x) => detail('grain', x.name, { meta: join(...x.keywords) || 'Interest' })),
  ].filter(Boolean)
  if (!kids.length && !basics.summary) return null
  const cell = entry('cell', basics.name, {
    id: 'cell',
    label: 'About',
    meta: join(basics.label, where),
    blocks: p(basics.summary),
    kids: fold(kids, 12, more('grain')),
  })
  return { title: 'About', meta: '', kids: [cell], alone: true }
}

const more = (shape) => (rest, kids) =>
  entry(shape, `${rest.length} more`, { group: true, blocks: [], kids: kids.map((k) => ({ ...k, core: false })), many: rest.length })

function experience({ work }) {
  if (!work.length) return null
  const cells = work.map((w) => {
    const kids = [
      detail('core', w.position || w.name, { meta: join(w.position && w.name, period(w.startDate, w.endDate)), blocks: p(w.summary), core: true }),
      ...w.highlights.map(point),
      w.url && detail('link', host(w.url), { meta: 'Website', blocks: visit(w.url) }),
    ].filter(Boolean)
    return entry('cell', w.name, {
      meta: join(w.position, period(w.startDate, w.endDate)),
      blocks: p(w.summary),
      kids: fold(kids, 12, more('body')),
      years: years(w.startDate, w.endDate),
      text: [w.name, w.position, w.summary, ...w.highlights].join(' '),
    })
  })
  const dated = new Set(cells.map((c) => Math.round(c.years)))
  return {
    title: 'Experience',
    meta: join(many(work.length, 'job', 'jobs'), span(work)),
    hint: dated.size > 1 ? 'The larger the cell, the longer the stay.' : '',
    kids: colony(cells, 'jobs'),
    n: work.length,
  }
}

const colony = (cells, noun) =>
  fold(cells, 12, (rest, kids) => ({
    kind: 'part',
    group: true,
    shape: cells[0].shape,
    title: `${rest.length} earlier ${noun}`,
    label: `${rest.length} earlier`,
    meta: '',
    years: Math.max(...rest.map((c) => c.years || 0)) * 1.3,
    many: rest.length,
    blocks: [],
    kids,
  }))

function projects({ projects: list }) {
  if (!list.length) return null
  const rods = list.map((x) => {
    const [result, ...others] = x.highlights
    const kids = [
      detail('core', result || x.description || x.name, { long: true, core: true }),
      ...others.map(point),
      ...x.keywords.map((k) => detail('grain', k)),
      x.url && detail('link', host(x.url), { meta: 'See it', blocks: visit(x.url) }),
    ].filter(Boolean)
    return entry('rod', x.name, {
      meta: period(x.startDate, x.endDate),
      blocks: p(x.description),
      kids: fold(kids, 8, more('grain')),
      text: [x.name, x.description, ...x.highlights, ...x.keywords].join(' '),
    })
  })
  return {
    title: 'Projects',
    meta: join(many(list.length, 'project', 'projects'), span(list)),
    kids: colony(rods, 'projects'),
    n: list.length,
  }
}

function skills({ skills: list }) {
  if (!list.length) return null
  const clusters = list.map((g) =>
    entry('cluster', g.name, {
      meta: g.keywords.length ? many(g.keywords.length, 'skill', 'skills') : '',
      kids: fold((g.keywords.length ? g.keywords : [g.name]).map((k) => detail('grain', k, { skill: true })), 12, more('grain')),
    })
  )
  const grains = list.reduce((n, g) => n + g.keywords.length, 0)
  return {
    title: 'Skills',
    meta: grains ? `${many(grains, 'skill', 'skills')} in ${many(list.length, 'group', 'groups')}` : many(list.length, 'skill', 'skills'),
    kids: colony(clusters, 'groups').map((k) => (k.group ? { ...k, title: `${k.many} more groups`, label: `${k.many} more` } : k)),
    n: list.length,
  }
}

function education({ education: list }) {
  if (!list.length) return null
  const crystals = list.map((e) => {
    const degree = [e.studyType, e.area].filter(Boolean).join(' in ')
    const when = period(e.startDate, e.endDate)
    const kids = [
      detail('shard', e.institution, { meta: 'Place' }),
      e.area && detail('shard', e.area, { meta: 'Subject' }),
      e.studyType && detail('shard', e.studyType, { meta: 'Qualification' }),
      when && detail('shard', when, { meta: 'Years' }),
      e.url && detail('link', host(e.url), { meta: 'Website', blocks: visit(e.url) }),
    ].filter(Boolean)
    return entry('crystal', degree || e.institution, { meta: join(degree && e.institution, when), kids })
  })
  return {
    title: 'Education',
    meta: join(many(list.length, 'qualification', 'qualifications'), span(list)),
    kids: colony(crystals, 'qualifications'),
    n: list.length,
  }
}

function contact({ basics }) {
  const links = [
    basics.email && link('Email', basics.email, `mailto:${basics.email}`),
    basics.url && link('Website', plainUrl(basics.url), basics.url),
    ...basics.profiles.filter((x) => x.url).map((x) => link(x.network || host(x.url), x.username || plainUrl(x.url), x.url)),
  ].filter(Boolean)
  return links.length ? { title: 'Contact', meta: '', kids: [], blocks: links, paper: true } : null
}

const BUILD = { about, experience, projects, skills, education, contact }

// The sentence beside the disc: their own first sentence, or what they do, or the newest job.
function sentence({ basics, work }) {
  const first = (paragraphs(basics.summary)[0] || '').match(/^.+?[.!?。！？]+(?=\s|$)/u)?.[0] || paragraphs(basics.summary)[0] || ''
  if (first && first.length <= 160 && first.split(/\s+/).every((w) => w.length < 30)) return first
  const job = work[0]
  return basics.label || (job ? [job.position, job.name].filter(Boolean).join(', ') : place(basics.location))
}

export function model(resume, settings) {
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => BUILD[k]) : SECTIONS
  const parts = SECTIONS.filter((k) => wanted.includes(k))
    .map((k) => {
      const part = BUILD[k](resume)
      return part && { kind: 'part', id: k, part: k, label: part.title, blocks: [], ...part }
    })
    .filter(Boolean)

  const root = { kind: 'slide', id: '', key: '', title: 'On this slide', label: 'The whole slide', meta: '', blocks: [], kids: parts }
  const all = []
  const index = {}
  const walk = (node, parent, i) => {
    node.parent = parent
    node.i = i
    if (parent) {
      const base = node.id || (node.kind === 'detail' ? String(i + 1) : slugify(node.title)) || String(i + 1)
      let id = base
      for (let n = 2; parent.kids.slice(0, i).some((k) => k.id === id); n++) id = `${base}-${n}`
      node.id = id
      node.key = parent.key ? `${parent.key}/${id}` : id
      node.part = node.part || parent.part
      // a cluster is looked at with the same power as the field it lies in
      node.power = node.group ? parent.power : POWERS[POWERS.indexOf(parent.power) + 1]
    } else node.power = POWERS[0]
    all.push(node)
    index[node.key] = node
    node.kids.forEach((k, n) => walk(k, node, n))
  }
  walk(root, null, 0)

  // a skill points at the jobs and projects whose own words mention it
  const told = all.filter((n) => n.kind === 'entry' && n.text)
  for (const n of all) {
    if (!n.skill) continue
    const word = n.title.toLowerCase()
    const stem = word.length > 5 ? word.replace(/s$/, '') : word
    const re = new RegExp(`(^|[^\\p{L}\\p{N}])${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'iu')
    n.seen = told.filter((e) => re.test(e.text)).map((e) => e.key)
  }

  const text = [resume.basics.name, resume.basics.summary, resume.basics.label].join(' ')
  return {
    name: resume.basics.name,
    label: resume.basics.label,
    where: place(resume.basics.location),
    line: sentence(resume),
    root,
    all,
    index,
    rtl: count(text, RTL) > count(text, LETTER) / 2,
  }
}
