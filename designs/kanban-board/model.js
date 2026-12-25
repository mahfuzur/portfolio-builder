// Turns a résumé into cards, and cards into columns. No drawing and no browser here.
import { host, paragraphs, period, place, plainUrl, slugify, year } from '../../lib/format'

export const SHOWN = 8 // cards a column shows before "show older"
export const LABELS = 4 // labels on a folded card before the plus count
const PARTS = ['about', 'work', 'projects', 'side', 'education', 'contact', 'next']

// ---------- which label belongs to which skill ----------

// Words too common to prove anything when they stand beside a better one.
const COMMON = new Set('and the for with of in to a an design development management engineering working work skills people systems'.split(' '))
const words = (text) =>
  String(text || '')
    .split(/[^\p{L}\p{N}+#.]+/u)
    .map((w) => w.replace(/^\.+|\.+$/g, ''))
    .filter(Boolean)
// "Waterfronts" and "waterfront", "Drawings" and "drawing" are the same word here. Words of
// three letters or fewer must match exactly, so that a skill called Go is not found in "go".
const stem = (w) => {
  if (w.length <= 3) return `=${w}`
  const low = w.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  const cut = low.replace(/(ings?|ers?|ed|e?s)$/, '')
  return cut.length >= 4 ? cut : low
}
const stems = (text) => words(text).map(stem)
// "Grading and drainage" is two things, and either one counts.
const pieces = (skill) => skill.split(/\s*(?:[,/&]|\band\b)\s*/i).filter(Boolean)
const spaceless = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0e00-\u0e7f]/

function mentions(text, skill) {
  if (spaceless.test(skill)) return text.includes(skill)
  const have = stems(text)
  const set = new Set(have)
  return pieces(skill).some((piece) => {
    const all = words(piece)
    const telling = all.filter((w) => !COMMON.has(w.toLowerCase())).map(stem)
    if (telling.length) return telling.every((t) => set.has(t))
    const run = all.map(stem).join(' ')
    return Boolean(run) && ` ${have.join(' ')} `.includes(` ${run} `)
  })
}
const same = (a, b) => stems(a).join(' ') === stems(b).join(' ')

function labeller(skills, projects, fixed) {
  const known = skills.flatMap((k, area) => k.keywords.map((name) => ({ name, area })))
  const place = (name) => {
    const hit = known.find((k) => same(k.name, name)) || known.find((k) => pieces(k.name).some((p) => same(p, name)))
    if (hit) return { name, area: hit.area }
    return { name, area: skills.findIndex((k) => same(k.name, name)) }
  }
  const tidy = (list) => list.filter((l, i) => list.findIndex((o) => same(o.name, l.name)) === i)
  const found = (text) => {
    const hits = known.filter((k) => mentions(text, k.name))
    // the name of a whole area counts only when nothing more exact in it was found
    skills.forEach((k, area) => {
      if (!hits.some((h) => h.area === area) && mentions(text, k.name)) hits.push({ name: k.name, area })
    })
    return hits
  }
  const own = (p) => [...p.keywords.map(place), ...found([p.name, p.description, ...p.highlights].join(' '))]
  return (kind, item) => {
    const set = fixed[item.name || item.institution]
    if (Array.isArray(set)) return tidy(set.filter((x) => typeof x === 'string' && x.trim()).map(place))
    if (kind === 'project') return tidy(own(item))
    if (kind === 'study') return tidy(found([item.studyType, item.area].join(' ')))
    const text = [item.position, item.summary, ...item.highlights].join(' ')
    // a job that names one of the projects used what the project used
    const made = projects.filter((p) => p.name.length > 3 && text.includes(p.name))
    return tidy([...found(text), ...made.flatMap(own)])
  }
}

// ---------- order ----------

const pad = (date, end) => (date.length === 4 ? `${date}-${end ? '12' : '01'}` : date.slice(0, 7))
const newest = (a, b) =>
  pad(b.end || b.start, Boolean(b.end)).localeCompare(pad(a.end || a.start, Boolean(a.end))) || (b.start || '').localeCompare(a.start || '')

// Dated cards newest first. Cards without a date have no place of their own, so they are
// spread evenly among the rest in the order the résumé gives them.
function inOrder(cards) {
  const dated = cards.filter((c) => c.start || c.end).sort(newest)
  const rest = ['work', 'project', 'study'].map((k) => cards.filter((c) => !(c.start || c.end) && c.kind === k))
  return [dated, ...rest]
    .flatMap((list) => list.map((card, i) => ({ card, at: (i + 0.5) / list.length })))
    .sort((a, b) => a.at - b.at)
    .map((x) => x.card)
}

// ---------- cards ----------

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g

export function model(resume, settings = {}) {
  const { basics, extras } = resume
  const wanted = Array.isArray(settings.sections) ? settings.sections.filter((x) => PARTS.includes(x)) : PARTS
  const on = (part) => wanted.includes(part)
  const work = on('work') ? resume.work : []
  const projects = on('projects') ? resume.projects : []
  const education = on('education') ? resume.education : []
  const fixed = settings.labels && typeof settings.labels === 'object' ? settings.labels : {}
  const labelsOf = labeller(resume.skills, projects, fixed)

  const ids = new Set()
  const idFor = (prefix, name) => {
    const base = `${prefix}-${slugify(name).slice(0, 60) || 'card'}`
    let id = base
    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`
    ids.add(id)
    return id
  }
  const undated = work.every((w) => !w.startDate && !w.endDate)

  const jobs = work.map((w, i) => ({
    id: idFor('job', w.name),
    kind: 'work',
    tag: 'Job',
    title: w.position || w.name,
    sub: w.position ? w.name : '',
    story: { text: paragraphs(w.summary), points: w.highlights, url: w.url },
    start: w.startDate,
    end: w.endDate,
    when: w.startDate || w.endDate ? period(w.startDate, w.endDate) : '',
    // no end date means it is still going, unless no job has any date: then only the first can be
    now: !w.endDate && (!undated || i === 0),
    labels: labelsOf('work', w),
  }))
  const made = projects.map((p) => ({
    id: idFor('project', p.name),
    kind: 'project',
    tag: 'Project',
    title: p.name,
    face: paragraphs(p.description),
    story: { text: [], points: p.highlights, url: p.url },
    start: p.startDate,
    end: p.endDate,
    when: p.startDate || p.endDate ? period(p.startDate, p.endDate) : '',
    now: Boolean(p.startDate && !p.endDate),
    labels: labelsOf('project', p),
  }))
  const side = extras.sideProject
  if (on('side') && side.name)
    made.push({
      id: idFor('side', side.name),
      kind: 'project',
      tag: 'Side project',
      side: true,
      title: side.name,
      face: paragraphs(side.description),
      story: { text: [], points: [], url: side.url },
      start: '',
      end: '',
      when: '',
      now: true,
      labels: labelsOf('project', { name: side.name, description: side.description, highlights: [], keywords: [] }),
    })
  const study = education.map((e) => {
    const degree = [e.studyType, e.area].filter(Boolean).join(', ')
    return {
      id: idFor('study', e.institution),
      kind: 'study',
      tag: 'Study',
      title: degree || e.institution,
      sub: degree ? e.institution : '',
      story: { text: [], points: [], url: e.url },
      start: e.startDate,
      end: e.endDate,
      when: e.startDate || e.endDate ? period(e.startDate, e.endDate) : '',
      now: Boolean(e.startDate && !e.endDate),
      labels: labelsOf('study', e),
    }
  })

  const mine = []
  const summary = paragraphs(basics.summary)
  const why = paragraphs(extras.why)
  const outside = paragraphs(extras.outside || resume.interests.map((i) => i.name).join(', '))
  const how = paragraphs(extras.how)
  if (on('about') && (summary.length || why.length || how.length || outside.length)) {
    // the first part there is goes on the face of the card, the rest unfolds
    const parts = [['', summary], ['Why I do it', why], ['How I work', how], ['Away from work', outside]].filter(([, t]) => t.length)
    mine.push({ id: 'about', kind: 'self', tag: 'Pinned', title: summary.length ? 'About me' : parts[0][0], face: parts[0][1], more: parts.slice(1) })
  }
  const links = [
    basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  if (on('contact') && links.length) mine.push({ id: 'contact', kind: 'self', tag: 'Contact', title: 'How to reach me', links })
  if (on('next') && extras.next) mine.push({ id: 'next', kind: 'self', tag: 'Next', title: 'What I hope to do', face: paragraphs(extras.next) })
  for (const c of mine) Object.assign(c, { labels: [], start: '', end: '', when: '', story: { text: [], points: [], url: '' } })

  const dated = [...inOrder([...jobs, ...made.filter((c) => !c.side)]), ...made.filter((c) => c.side)]
  const past = dated.filter((c) => !c.now)
  const current = dated.filter((c) => c.now)
  const school = inOrder(study)

  // numbers run from the oldest card to the newest
  const line = [
    ...[...school.filter((c) => !c.now)].reverse(),
    ...[...past].reverse(),
    ...[...school.filter((c) => c.now)].reverse(),
    ...[...current].reverse(),
  ]
  line.forEach((c, i) => (c.no = String(i + 1).padStart(2, '0')))
  const cards = Object.fromEntries([...line, ...mine].map((c) => [c.id, c]))

  // ---------- the three ways to hang the board ----------
  const id = (c) => c.id
  const self = (name) => (cards[name] ? [name] : [])
  const words4 = settings.headings && typeof settings.headings === 'object' ? settings.headings : {}
  const heading = (key, plain) => (typeof words4[key] === 'string' && words4[key].trim() ? words4[key].trim() : plain)

  const views = {
    time: {
      name: 'Time',
      columns: [
        { id: 'then', title: heading('then', 'Then'), cards: [...past, ...school.filter((c) => !c.now)].map(id) },
        { id: 'now', title: heading('now', 'Now'), cards: [...self('about'), ...[...current, ...school.filter((c) => c.now)].map(id)] },
        { id: 'next', title: heading('next', 'Next'), cards: [...self('contact'), ...self('next')] },
      ],
    },
  }
  const personal = [...self('about'), ...self('contact'), ...self('next')]
  const kinds = [
    { id: 'work', title: 'Work', cards: dated.filter((c) => c.kind === 'work').map(id) },
    { id: 'projects', title: 'Projects', cards: dated.filter((c) => c.kind === 'project').map(id) },
    { id: 'study', title: 'Study', cards: school.map(id) },
  ].filter((c) => c.cards.length)
  if (kinds.length > 1) views.kind = { name: 'Kind', columns: [...kinds, { id: 'person', title: 'About', cards: personal }].filter((c) => c.cards.length) }

  // a card with labels from several areas hangs under the one it has most of; when two are
  // level, under the one with fewer cards, so that no area stands empty beside a full one
  const areas = resume.skills.map((k, i) => ({ id: i, name: k.name, keywords: k.keywords }))
  const all = [...dated, ...school]
  const held = areas.map(() => 0)
  const homes = {}
  const settle = (card, level) => {
    const score = areas.map((a) => card.labels.filter((l) => l.area === a.id).length)
    const best = Math.max(0, ...score)
    const close = best ? areas.map((a) => a.id).filter((i) => score[i] === best) : []
    if (close.length > 1 && !level) return
    const to = close.length ? close.reduce((a, b) => (held[b] < held[a] ? b : a)) : -1
    homes[card.id] = to
    if (to >= 0) held[to]++
  }
  for (const c of all) settle(c, false)
  for (const c of all) if (homes[c.id] === undefined) settle(c, true)
  const home = (card) => homes[card.id]
  const bySkill = areas.map((a) => ({ id: `area-${a.id}`, title: a.name, cards: all.filter((c) => home(c) === a.id).map(id) })).filter((c) => c.cards.length)
  if (bySkill.length) {
    const rest = [...self('about'), ...all.filter((c) => home(c) < 0).map(id), ...self('contact'), ...self('next')]
    views.skill = { name: 'Skill', columns: [...bySkill, { id: 'else', title: 'Everything else', cards: rest }].filter((c) => c.cards.length) }
  }

  // the legend: skill areas, or the projects' own keywords when the résumé lists no skills
  let legend = areas
  if (!areas.length) {
    const count = new Map()
    for (const c of all) for (const l of c.labels) count.set(l.name.toLowerCase(), { name: l.name, n: (count.get(l.name.toLowerCase())?.n || 0) + 1 })
    legend = [...count.values()].sort((a, b) => b.n - a.n).slice(0, 8).map((x, i) => ({ id: i, name: x.name, keywords: [] }))
    for (const c of all) for (const l of c.labels) l.area = legend.findIndex((a) => a.name.toLowerCase() === l.name.toLowerCase())
  }
  legend = legend.map((a) => ({ ...a, count: all.filter((c) => c.labels.some((l) => l.area === a.id)).length }))

  const letters = `${basics.name} ${basics.label} ${basics.summary}`
  const rtl = (letters.match(RTL) || []).length > (letters.match(/\p{L}/gu) || []).length / 2
  const direction = ['ltr', 'rtl'].includes(settings.direction) ? settings.direction : rtl ? 'rtl' : 'ltr'

  return {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    links,
    cards,
    deal: [...line.map(id), ...personal],
    views,
    legend,
    picksTitle: heading('picks', 'Your picks'),
    direction,
  }
}

// "2009–2024" over a column: from the oldest start to the newest end of what hangs in it.
export function span(cards) {
  const dated = cards.filter((c) => c.start || c.end)
  if (!dated.length) return ''
  const from = dated.map((c) => year(c.start || c.end)).sort()[0]
  const going = dated.some((c) => c.now && !c.end)
  const to = dated.map((c) => year(c.end || c.start)).sort().pop()
  return going ? `since ${from}` : from === to ? from : `${from}–${to}`
}

export const keyOf = (name) => `kanban-board:${slugify(name) || 'board'}`
