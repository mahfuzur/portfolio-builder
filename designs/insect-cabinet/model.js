// Turns a résumé into a cabinet: which drawers there are, what is pinned in each, and what its labels say.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'
import { beetle, dragonfly, hash, moth, MOTIF_NAMES, SCHEMES } from './specimens'

export const FULL = 24 // specimens a tray holds
const SHORT = 40 // characters a pin label holds
export const PARTS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const TITLES = { experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const isRtl = (text) => {
  const letters = Array.from(text).filter((c) => /\p{L}/u.test(c))
  return letters.length > 0 && letters.filter((c) => RTL.test(c)).length > letters.length / 2
}

export function shorten(text, most = SHORT) {
  const all = Array.from(String(text).replace(/\s+/g, ' ').trim())
  if (all.length <= most) return all.join('')
  const cut = all.slice(0, most - 1).join('')
  const word = cut.replace(/\s+\S*$/, '') // at a word, unless that would lose too much
  return (word.length > most * 0.6 ? word : cut).replace(/[\s,;:.]+$/, '') + '…'
}
const firstSentence = (text) => (text.replace(/\s+/g, ' ').trim().match(/^.*?(?:[.!?؟](?=\s|$)|[。！？]|$)/u) || [''])[0]
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`

// How wide a name is, in letters: the longest piece that must stay on one line when it is set on two at most.
function measure(name) {
  const w = (t) => Array.from(t).reduce((sum, c) => sum + (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(c) ? 1.75 : /[mwMW@]/.test(c) ? 1.4 : /[il.,'\s]/.test(c) ? 0.55 : /\p{Lu}/u.test(c) ? 1.25 : 1), 0)
  const all = w(name)
  const pieces = name.split(/(?<=[\s-])/)
  let two = all
  for (let i = 1; i < pieces.length; i++) two = Math.min(two, Math.max(w(pieces.slice(0, i).join('').trim()), w(pieces.slice(i).join(''))))
  return { one: Math.max(4, all), two: Math.max(4, two) }
}

// "2020-06" as a number of months. A bare year begins in January and ends in December.
const months = (date, end) => (date ? Number(year(date)) * 12 + (date.length > 4 ? Number(date.slice(5, 7)) - 1 : end ? 11 : 0) : null)
const has = (text, words) => {
  const w = words.trim().toLowerCase().replace(/s$/, '')
  if (Array.from(w).length < 3) return false
  return new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:e?s)?(?![\\p{L}\\p{N}])`, 'u').test(text.toLowerCase())
}

// Which job a project's pattern comes from: one that names it or is named by it, or else the job that shares
// the most months with it. This decides the drawing only. The labels never claim it.
function parentOf(project, work) {
  const words = [project.description, ...project.highlights].join(' ')
  const named = work.find((w) => has([w.summary, ...w.highlights].join(' '), project.name) || has(words, w.name))
  if (named) return named.name
  const a = months(project.startDate) ?? months(project.endDate)
  const b = months(project.endDate, true) ?? months(project.startDate, true)
  if (a === null) return null
  let best = null
  let most = 0
  for (const w of work) {
    if (!w.startDate) continue
    const shared = Math.min(b, w.endDate ? months(w.endDate, true) : Infinity) - Math.max(a, months(w.startDate)) + 1
    if (shared > most) [most, best] = [shared, w.name]
  }
  return best
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? [...new Set(settings.sections)].filter((k) => PARTS.includes(k)) : PARTS
  const title = (k) => {
    const own = settings?.labels?.[k]
    return typeof own === 'string' && own.trim() ? own.trim() : TITLES[k]
  }

  // Each employer, each project without one, each skill group gets a pattern and a set of colours of its own.
  const coats = new Map()
  const taken = new Set()
  const coat = (key) => {
    if (coats.has(key)) return coats.get(key)
    const scheme = coats.size % SCHEMES.length
    let m = hash(key) % MOTIF_NAMES.length
    // the neighbours should not wear the same pattern in other colours, nor two the same coat
    const recent = [...coats.values()].slice(-5).map((c) => c.motif)
    for (let i = 0; i < MOTIF_NAMES.length && (taken.has(`${m}-${scheme}`) || recent.includes(MOTIF_NAMES[m])); i++) m = (m + 1) % MOTIF_NAMES.length
    taken.add(`${m}-${scheme}`)
    const it = { motif: MOTIF_NAMES[m], scheme }
    coats.set(key, it)
    return it
  }
  const drawings = [] // what the page draws once and then uses wherever it is needed
  const seen = new Map()
  const draw = (kind, words, key) => {
    const n = (seen.get(kind + words) || 0) + 1
    seen.set(kind + words, n)
    const id = `ic-${drawings.length}`
    const make = { beetle, moth, dragonfly, mite: beetle }[kind]
    const it = { id, kind, ...make({ title: n > 1 ? `${words} ${n}` : words, ...coat(key), small: kind === 'mite' }) }
    drawings.push(it)
    return { id, kind, pin: it.pin }
  }

  // jobs of one employer stand together, where the newest of them stands
  const employers = [...new Set(work.map((w) => w.name))]
  const jobs = employers.flatMap((name) =>
    work.filter((w) => w.name === name).map((w) => ({
      family: `job ${name}`,
      what: w.position || w.name,
      whatMore: w.highlights.length ? paragraphs(w.summary) : [],
      where: [w.position && w.name, period(w.startDate, w.endDate)].filter(Boolean),
      url: w.url,
      results: w.highlights,
      notes: w.highlights.length ? [] : paragraphs(w.summary),
      words: [w.position, w.summary, ...w.highlights].join(' '),
      drawing: draw('beetle', `${w.position} ${w.name}`, `job ${name}`),
    }))
  )

  const things = projects.map((p, i) => {
    const parent = parentOf(p, work)
    return { p, family: parent ? `job ${parent}` : `project ${i} ${p.name}`, order: parent ? employers.indexOf(parent) : employers.length }
  })
  const moths = things
    .map((x, i) => ({ ...x, i }))
    .sort((a, b) => a.order - b.order || a.i - b.i)
    .map(({ p, family }) => ({
      family,
      what: p.name,
      whatMore: paragraphs(p.description),
      where: [period(p.startDate, p.endDate), p.keywords.join(', ')].filter(Boolean),
      url: p.url,
      results: p.highlights,
      notes: [],
      words: [p.name, p.description, ...p.highlights, ...p.keywords].join(' '),
      drawing: draw('moth', p.name, family),
    }))
  const side = extras.sideProject
  if (side.name)
    moths.push({
      family: `side ${side.name}`,
      what: side.name,
      whatMore: paragraphs(side.description),
      where: ['Side project'],
      url: side.url,
      results: [],
      notes: [],
      words: '',
      drawing: draw('moth', side.name, `side ${side.name}`),
    })

  // a group without keywords is a specimen itself; all of those share one row without a heading
  const groups = [
    ...skills.filter((k) => k.keywords.length).map((k) => ({ name: k.name, list: k.keywords })),
    ...[skills.filter((k) => !k.keywords.length).map((k) => k.name)].filter((l) => l.length).map((list) => ({ name: '', list })),
  ]
  const small = groups.flatMap((g, gi) =>
    g.list.map((word) => ({
      family: `skills ${gi}`,
      group: gi,
      groupName: g.name,
      what: word,
      whatMore: [],
      where: [g.name].filter(Boolean),
      url: '',
      results: [],
      notes: [],
      words: '',
      skill: word,
      drawing: draw('mite', word, `skills ${gi}`),
    }))
  )

  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
  const studies = education.map((e) => ({
    family: `study ${e.institution}`,
    what: degree(e) || e.institution,
    whatMore: [],
    where: [degree(e) && e.institution, period(e.startDate, e.endDate)].filter(Boolean),
    url: e.url,
    results: [],
    notes: [],
    words: '',
    drawing: draw('dragonfly', `${degree(e)} ${e.institution}`, `study ${e.institution}`),
  }))

  const span = (list) => {
    const starts = list.map((x) => year(x.startDate)).filter(Boolean).sort()
    if (!starts.length) return ''
    const open = list.some((x) => x.startDate && !x.endDate)
    const ends = list.map((x) => year(x.endDate)).filter(Boolean).sort()
    return period(starts[0], open ? '' : ends[ends.length - 1])
  }
  const shared = moths.some((x) => x.family.startsWith('job '))
  const several = employers.length < work.length
  const all = {
    experience: { kind: 'beetle', items: jobs, count: count(jobs.length, 'beetle', 'beetles'), when: span(work), note: jobs.length === 1 ? 'One beetle, for one job.' : several ? 'One beetle for each job. Those with the same pattern had the same employer.' : 'One beetle for each job, with a pattern for each employer.' },
    projects: { kind: 'moth', items: moths, count: count(moths.length, 'moth', 'moths'), when: span(projects), note: moths.length === 1 ? 'One moth, for one project.' : shared ? 'One moth for each project, in the pattern of the job it goes with.' : 'One moth for each project.' },
    skills: { kind: 'mite', items: small, count: count(small.length, 'small beetle', 'small beetles'), when: groups.length > 1 ? `${groups.length} series` : '', note: groups.length > 1 ? 'One series for each kind of skill.' : 'All in one series.' },
    education: { kind: 'dragonfly', items: studies, count: count(studies.length, 'dragonfly', 'dragonflies'), when: span(education), note: studies.length === 1 ? 'One dragonfly, for one course of study.' : 'One dragonfly for each course of study.' },
  }

  const contact = [
    basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const drawers = wanted.flatMap((key) => {
    if (key === 'about') return []
    if (key === 'contact') return contact.length ? [{ id: 'contact', key, title: title(key), numeral: '', kind: 'slip', count: 'Loan slip', when: '', items: [], contact, next: extras.next }] : []
    const d = all[key]
    if (!d.items.length) return []
    const trays = Math.ceil(d.items.length / FULL)
    return Array.from({ length: trays }, (_, i) => {
      const items = d.items.slice(i * FULL, (i + 1) * FULL)
      return { ...d, items, id: i ? `${key}-${i + 1}` : key, key, title: title(key), numeral: trays > 1 ? ROMAN[i] || String(i + 1) : '', when: trays > 1 ? '' : d.when, count: trays > 1 ? `${i * FULL + 1} to ${i * FULL + items.length} of ${d.items.length}` : d.count }
    })
  })

  // where each specimen is, and which others wear its pattern or speak of it
  const homes = drawers.flatMap((d) => d.items.map((item, i) => ({ item, to: d.id, i })))
  for (const { item } of homes) {
    const kin = item.skill
      ? homes.filter((h) => h.item.words && has(h.item.words, item.skill))
      : homes.filter((h) => h.item !== item && h.item.family === item.family)
    item.kin = kin.slice(0, 6).map((h) => ({ to: h.to, i: h.i, what: h.item.what, where: h.item.drawing.kind === 'beetle' ? h.item.where[0] : '', drawing: h.item.drawing }))
    // a skill's row already says where it belongs, so its pin holds one label
    const pinned = item.skill ? [item.what] : [item.what, item.where.join(', '), item.results[0] || item.notes[0] || item.whatMore[0]]
    item.tiny = pinned.filter(Boolean).map((t) => shorten(t).replace(/(\d)–(?=\d|now)/g, '$1\u2060–\u2060'))
    item.spoken = [item.what, ...item.whatMore, item.where.join(', '), ...item.results, ...item.notes].filter(Boolean).map((t) => t.replace(/[.。]$/, '')).join('. ')
  }

  // the propped card: one sentence on the front, everything else on the back
  const back = [
    { text: paragraphs(basics.summary) },
    { head: 'Why', text: paragraphs(extras.why) },
    { head: 'How I work', text: paragraphs(extras.how) },
    { head: 'Away from work', text: extras.outside ? paragraphs(extras.outside) : interests.length ? [interests.map((x) => [x.name, x.keywords.length && `(${x.keywords.join(', ')})`].filter(Boolean).join(' ')).join(', ')] : [] },
    // the loan drawer keeps a place for this; without that drawer it goes on the card
    { head: 'What comes next', text: drawers.some((d) => d.key === 'contact') ? [] : paragraphs(extras.next) },
  ].filter((x) => x.text.length)
  const front = shorten(firstSentence(back[0]?.text[0] || ''), 150)
  const only = back.length === 1 && back[0].text.length === 1 && back[0].text[0].replace(/\s+/g, ' ') === front
  const card = wanted.includes('about') && back.length ? { front, back: only ? null : back } : null

  return {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    size: measure(basics.name),
    rtl: isRtl(basics.name),
    drawers,
    card,
    drawings,
    paper: [moth({ title: basics.name, motif: 'banded', scheme: 0 }).edge, beetle({ title: basics.name, motif: 'banded', scheme: 0 }).edge],
    ghost: moth({ title: `room for ${basics.name}`, motif: 'banded', scheme: 0 }).edge,
  }
}
