// Turns a résumé into what the sheet records: one decision to a move, oldest first.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'
import { MOVES } from './game'

const SECTIONS = ['about', 'education', 'work', 'projects', 'skills', 'contact']
const PIECES = ['K', 'Q', 'R', 'B', 'N', 'P']
export const SIGNS = { '!': 'a decision to be proud of', '?': 'a mistake', '!?': 'a gamble' }

const KINDS = {
  education: 'A course begun',
  work: 'A post accepted',
  projects: 'A project launched',
  side: 'A project on the side',
}
const ORDER = Object.keys(KINDS)

const list = (v) => (Array.isArray(v) ? v : [])
const record = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
const text = (v) => (typeof v === 'string' ? v.trim() : '')

// The first sentence, and what is left. A full stop after a short run of letters is taken for an
// abbreviation and passed over.
function firstSentence(paragraph) {
  for (const m of paragraph.matchAll(/[.!?…]+["”’)]*\s+|[。！？]+/g)) {
    const end = m.index + m[0].length
    if (end > 24 || /[。！？]/.test(m[0])) return [paragraph.slice(0, end).trim(), paragraph.slice(end).trim()]
  }
  return [paragraph, '']
}

// The person's own marks, from the settings: a sign, or a sign with a line of explanation. The key
// is the name of a job, project or school, alone or with its position or first year after a comma.
function markOf(item, marks) {
  const keys = [...item.aliases.map((a) => `${item.name}, ${a}`), item.name]
  const found = keys.map((k) => marks[k]).find((v) => v !== undefined)
  const sign = text(typeof found === 'string' ? found : record(found).sign).replace('?!', '!?')
  return { sign: Object.hasOwn(SIGNS, sign) ? sign : '', note: text(record(found).note) }
}

// "202103" for a start in March 2021. A bare year counts as its beginning, but a project's as its
// end, so a project follows the job it was most likely done in.
function sortKey(item) {
  const date = item.start || item.end
  return date && year(date) + (date.slice(5, 7) || (item.kind === 'projects' ? '99' : '00'))
}

function inOrder(groups) {
  const before = []
  const dated = []
  const after = []
  for (const group of groups) {
    const items = [...group].reverse().map((item) => ({ ...item, key: sortKey(item) }))
    // without a single date there is only the résumé's own order: studies and jobs, then projects
    if (!items.some((x) => x.key)) (items[0]?.kind === 'projects' ? after : before).push(...items)
    else {
      // an undated entry stays beside its older neighbour
      const first = items.find((x) => x.key).key
      items.forEach((x, i) => (x.key ||= items[i - 1]?.key || first))
      dated.push(...items)
    }
  }
  dated.sort((a, b) => a.key.localeCompare(b.key) || ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))
  return [...before, ...dated, ...after]
}

// One entry to a move. When there are more entries than moves, the oldest share.
function intoMoves(items) {
  const n = Math.min(items.length, MOVES)
  const spare = items.length - n
  let i = 0
  return [...Array(n).keys()].map((k) => items.slice(i, (i += 1 + Math.floor(spare / n) + (k < spare % n ? 1 : 0))))
}

const isRtl = (t) => (t.match(/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g) || []).length * 2 > (t.match(/\p{L}/gu) || []).length

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const on = (k) => wanted.includes(k)
  const marks = record(settings?.marks)

  const make = (kind, x) => {
    const y = year(x.startDate || x.endDate)
    const item = {
      kind,
      name: x.name || x.institution,
      aliases: [x.position, [x.studyType, x.area].filter(Boolean).join(' in '), y].filter(Boolean),
      title: x.name || x.institution,
      at: '',
      did: KINDS[kind],
      when: period(x.startDate, x.endDate),
      start: x.startDate || '',
      end: x.endDate || '',
      words: paragraphs(x.summary || x.description),
      points: list(x.highlights),
      tags: list(x.keywords),
      url: x.url || '',
    }
    const lead = kind === 'work' ? x.position : kind === 'education' ? item.aliases.filter((a) => a !== y)[0] : ''
    if (lead) {
      item.title = lead
      item.at = item.name
    }
    // only a job without a last date is still going on
    if (kind !== 'work' && !x.endDate) item.when = y
    return { ...item, ...markOf(item, marks) }
  }

  const items = inOrder([
    on('education') ? education.map((x) => make('education', x)) : [],
    on('work') ? work.map((x) => make('work', x)) : [],
    on('projects') ? projects.map((x) => make('projects', x)) : [],
  ])
  if (on('projects') && extras.sideProject.name) items.push(make('side', extras.sideProject))

  const moves = intoMoves(items).map((group) => {
    const years = group.flatMap((x) => [year(x.start), year(x.end)]).filter(Boolean).sort()
    return {
      items: group,
      when: group.length === 1 ? group[0].when : [...new Set([years[0], years.at(-1)])].filter(Boolean).join('–'),
      sign: group.find((x) => x.sign)?.sign || '',
      project: group.some((x) => x.kind === 'projects' || x.kind === 'side'),
    }
  })

  const [opening, ...rest] = paragraphs(basics.summary)
  const [occasion, remainder] = on('about') && opening ? firstSentence(opening) : ['', '']
  const outside = extras.outside || interests.map((i) => i.name).join(', ')
  const note = on('about') ? [remainder, ...rest, ...paragraphs(extras.why), ...paragraphs(extras.how), ...paragraphs(outside)].filter(Boolean) : []

  // six kinds of piece; past six areas, the pawns share what is left
  const areas = on('skills') ? skills : []
  const pieces = areas.slice(0, 6).map((k, i) => ({ type: PIECES[i], areas: i === 5 ? areas.slice(5) : [k] }))

  const links = on('contact')
    ? [
        basics.email && ['Email', basics.email, `mailto:${basics.email}`],
        basics.url && ['Website', plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => [p.network || host(p.url), p.username || plainUrl(p.url), p.url]),
      ].filter(Boolean)
    : []

  return {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    black: text(settings?.black) || 'Circumstance',
    occasion,
    note,
    moves,
    pieces,
    links,
    next: on('about') ? paragraphs(extras.next) : [],
    signs: Object.keys(SIGNS).filter((k) => items.some((x) => x.sign === k)),
    projects: moves.some((x) => x.project),
    rtl: isRtl([basics.name, basics.label, basics.summary, ...items.map((x) => `${x.title} ${x.at}`)].join(' ')),
  }
}
