// Turns a résumé into a filed catalogue: drawers of cards, each card with a call mark and tracings to other cards.
// Nothing here is made up. A tracing is drawn only from words, names and dates the résumé itself contains.
import { host, paragraphs, period, place, plainUrl, slugify, year } from '../../lib/format'

const WORDS = 60 // what one card holds
const TRACINGS = 4 // cards named after "See also"
const PER_DRAWER = { work: 8, projects: 8, study: 8, about: 10, enquiries: 8, skills: 14 }

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'study', 'enquiries']
const LABELS = { about: 'About', work: 'Work', projects: 'Projects', skills: 'Skills', study: 'Study', enquiries: 'Enquiries' }
const CLASS = { about: 'A', work: 'W', projects: 'P', skills: 'K', study: 'S', enquiries: 'E' }

const WIDE = /[\u1100-\u11ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]/g
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/g

export const isRtl = (text) => {
  const letters = text.match(/\p{L}/gu) || []
  return (text.match(RTL) || []).length > letters.length / 2
}

// How much room a text takes, in words. Scripts without spaces and very long words count by length.
const weigh = (text) =>
  text
    .split(/\s+/)
    .filter(Boolean)
    .reduce((n, w) => {
      const wide = (w.match(WIDE) || []).length
      return n + wide * 0.6 + (wide === w.length ? 0 : Math.max(1, (w.length - wide) / 10))
    }, 0)

const sentences = (text) =>
  text
    .replace(/([.!?…])\s+/g, '$1\u0000')
    .replace(/([。！？])/g, '$1\u0000')
    .split('\u0000')
    .map((t) => t.trim())
    .filter(Boolean)

// one sentence longer than a whole card is cut between words, or between letters where there are no spaces
function pieces(text) {
  return sentences(text).flatMap((line) => {
    if (weigh(line) <= WORDS) return [line]
    const units = /\s/.test(line) ? line.split(/\s+/).map((w) => w + ' ') : Array.from(line)
    const out = ['']
    for (const u of units) {
      if (out.at(-1) && weigh(out.at(-1) + u) > WORDS) out.push('')
      out[out.length - 1] += u
    }
    return out.map((t) => t.trim())
  })
}

// Deals a card's lines out over as many cards as they need.
function deal(lines) {
  const cards = [[]]
  let used = 0
  lines.forEach((line, from) => {
    for (const text of pieces(line.text)) {
      const w = weigh(text)
      if (used && used + w > WORDS) {
        cards.push([])
        used = 0
      }
      const last = cards.at(-1).at(-1)
      if (last?.from === from) last.text += (/[。！？]$/.test(last.text) ? '' : ' ') + text
      else cards.at(-1).push({ ...line, text, from })
      used += w
    }
  })
  return cards
}

// "Port Halden Trust" -> "POR"
const cutter = (text) => {
  const letters = Array.from(text.replace(/^(the|an?)\s+/i, '').replace(/[^\p{L}\p{N}]/gu, ''))
  return letters.slice(0, 3).join('').toUpperCase()
}
function callMark(section, name, start, end) {
  const a = year(start) || year(end)
  const b = !year(start) ? '' : end ? year(end) : 'now'
  return [[CLASS[section], a].filter(Boolean).join(' '), b && b !== a ? `–${b}` : '', cutter(name)].filter(Boolean)
}

// ---- finding which cards belong together ----

const COMMON = new Set(
  'a an and the of for in on at to by with from into as or is it its my our we i you your that this these than then more most all any new old one two three work works design designer project person people site space public system tool skill general other use using team lead senior junior head service company studio group data manage management development develop'.split(' ')
)
const stem = (w) => w.replace(/ies$/, 'y').replace(/(?<=.{4})(ing|ed)$/, '').replace(/(?<=.{3})s$/, '')
const tokens = (text) => slugify(text).split('-').filter(Boolean).map(stem)
const keyTokens = (term) => tokens(term).filter((t) => !COMMON.has(t))

// How much of this skill's name a text speaks of, from 0 to 1.
function speaksOf(term, text) {
  if (term.search(WIDE) >= 0) return text.includes(term) ? 1 : 0
  const want = keyTokens(term)
  if (!want.length || want.every((t) => t.length < 3)) return 0
  const have = new Set(tokens(text))
  return want.filter((t) => have.has(t)).length / want.length
}
const names = (text, name) => name.length > 2 && ` ${slugify(text)} `.replace(/-/g, ' ').includes(` ${slugify(name).replace(/-/g, ' ')} `)

const span = (x) => (x.startDate ? [Number(year(x.startDate)), Number(year(x.endDate) || 9999)] : x.endDate ? [Number(year(x.endDate)), Number(year(x.endDate))] : null)
const overlap = (a, b) => (a && b ? Math.min(a[1], b[1], 2200) - Math.max(a[0], b[0]) : -1)

const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`

export function firstSentence(resume) {
  const from = resume.basics.summary || resume.extras.why || resume.extras.how
  const line = sentences(paragraphs(from)[0] || '')[0] || ''
  return line.length > 170 ? line.slice(0, 170).replace(/\s+\S*$/, '') + '…' : line
}

export function catalogue(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const label = (k) => (typeof settings?.labels?.[k] === 'string' && settings.labels[k].trim()) || LABELS[k]
  const picked = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const sections = [...new Set(picked)].filter((k) => SECTIONS.includes(k))

  const entries = {} // section -> entries in filing order; an entry becomes one card, or several
  const links = new Map() // entry id -> Map(other id -> how strongly)
  const tie = (a, b, w) => {
    if (!a || !b || a === b) return
    for (const [x, y] of [[a, b], [b, a]]) {
      if (!links.has(x)) links.set(x, new Map())
      links.get(x).set(y, Math.max(w, links.get(x).get(y) || 0))
    }
  }
  const p = (text) => paragraphs(text).map((t) => ({ kind: 'p', text: t }))
  const li = (list) => list.map((t) => ({ kind: 'li', text: t }))
  const link = (url) => (url ? { href: url, text: plainUrl(url) } : null)

  // About: the main entry under the person's name, how they work, life outside it
  const surname = basics.name.split(/\s+/).at(-1)
  const likes = interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)).join('; ')
  const side = extras.sideProject
  const main = [...p(basics.summary), ...p(extras.why)]
  entries.about = [
    (main.length > 0 || basics.label || place(basics.location)) && {
      id: 'main',
      heading: basics.name,
      cut: surname,
      sub: [basics.label, place(basics.location)].filter(Boolean),
      lines: main,
    },
    (extras.how || extras.next) && {
      id: 'how',
      heading: extras.how ? 'How I work' : 'What comes next',
      sub: [],
      lines: [...p(extras.how), ...p(extras.next).map((x, i) => (extras.how && !i ? { ...x, lead: 'Next' } : x))],
    },
    (extras.outside || likes) && {
      id: 'outside',
      heading: 'Outside work',
      sub: [],
      lines: [...p(extras.outside), ...(likes ? [{ kind: 'p', lead: 'Interests', text: `${likes}.` }] : [])],
    },
  ].filter(Boolean)

  entries.work = work.map((w, i) => ({
    id: `work-${i}`,
    heading: w.name,
    start: w.startDate,
    end: w.endDate,
    sub: [w.position, period(w.startDate, w.endDate)].filter(Boolean),
    lines: [...p(w.summary), ...li(w.highlights)],
    link: link(w.url),
    text: [w.name, w.position, w.summary, ...w.highlights].join('. '),
    said: [...sentences(w.summary), ...w.highlights],
    span: span(w),
  }))

  entries.projects = [
    ...projects.map((x, i) => ({
      id: `project-${i}`,
      heading: x.name,
      start: x.startDate || x.endDate,
      end: x.endDate || x.startDate, // a project with one date is not taken to be still going
      sub: [period(x.startDate || x.endDate, x.endDate || x.startDate), x.keywords.join('; ')].filter(Boolean),
      lines: [...p(x.description), ...li(x.highlights)],
      link: link(x.url),
      text: [x.name, x.description, ...x.highlights, ...x.keywords].join('. '),
      keys: x.keywords.map((k) => k.toLowerCase()),
      said: [...sentences(x.description), ...x.highlights],
      span: span({ startDate: x.startDate || x.endDate, endDate: x.endDate || x.startDate }),
    })),
    side.name && {
      id: 'side',
      heading: side.name,
      sub: ['Side project'],
      lines: p(side.description),
      link: link(side.url),
      text: `${side.name}. ${side.description}`,
      said: sentences(side.description),
    },
  ]
    .filter(Boolean)
    .sort((a, b) => a.heading.localeCompare(b.heading))

  entries.study = education.map((e, i) => ({
    id: `study-${i}`,
    heading: degree(e) || e.institution,
    start: e.startDate,
    end: e.endDate,
    cut: e.institution,
    // like an imprint: where, then when
    sub: [[degree(e) && e.institution, period(e.startDate, e.endDate)].filter(Boolean).join(', ')].filter(Boolean),
    lines: [],
    link: link(e.url),
    text: `${degree(e)}. ${e.institution}`,
    span: span(e),
  }))

  const slip = (id, by, at, href) => ({ id, heading: by, slip: true, sub: [], lines: [], link: { href, text: at } })
  entries.enquiries = [
    basics.email && slip('email', 'Email', basics.email, `mailto:${basics.email}`),
    basics.url && slip('site', 'Website', plainUrl(basics.url), basics.url),
    ...basics.profiles.filter((x) => x.url).map((x, i) => slip(`profile-${i}`, x.network || host(x.url), plainUrl(x.url), x.url)),
  ].filter(Boolean)

  const shown = (k) => (sections.includes(k) ? entries[k] || [] : [])
  const deeds = [...shown('work'), ...shown('projects')]

  // Skills: a guide with a raised tab for each group, a card behind it for each skill
  entries.skills = skills.flatMap((g, i) => {
    const guide = { id: `skill-${i}`, group: i, guide: true, heading: g.name, sub: [], lines: [], terms: g.keywords.length ? [] : [g.name] }
    if (g.keywords.length) guide.lines = [{ kind: 'p', text: `${count(g.keywords.length, 'card', 'cards')} filed behind this guide.` }]
    return [
      guide,
      ...g.keywords.map((k, j) => ({ id: `skill-${i}-${j}`, group: i, heading: k, sub: [`Filed under ${g.name}`], lines: [], terms: [k] })),
    ]
  })
  for (const s of shown('skills')) {
    const same = entries.skills.filter((t) => t.group === s.group && !t.guide)
    if (s.guide) same.forEach((t) => tie(s.id, t.id, 3))
    else if (same.length > 1) {
      const at = same.indexOf(s)
      tie(s.id, same[(at + 1) % same.length].id, 2)
    }
    const [term] = s.terms
    if (!term) continue
    const heard = deeds.map((d) => [Math.max(speaksOf(term, d.text), d.keys?.includes(term.toLowerCase()) ? 1 : 0), d])
    const best = Math.max(0, ...heard.map(([n]) => n))
    // a card that names the whole skill counts; one that names half of it only when nothing names more
    if (best >= 0.5) for (const [n, d] of heard) if (n === best) tie(s.id, d.id, 6)
    // the résumé's own words for where the skill was used
    for (const [n, d] of best === 1 ? heard : []) {
      const line = n === 1 && !s.lines.length && d.said.find((t) => speaksOf(term, t) === 1)
      if (line) s.lines = [{ kind: 'p', text: `“${line}”` }, { kind: 'p', text: d.heading, lead: 'From' }]
    }
    const others = same.filter((t) => t !== s).map((t) => t.heading)
    if (!s.lines.length && others.length) s.lines = [{ kind: 'p', lead: 'With', text: others.slice(0, 6).join('; ') }]
  }

  // which employer a project belongs to: named in either text, or else the job held at the time
  for (const x of shown('projects')) {
    if (x.id === 'side') {
      if (shown('about').some((e) => e.id === 'outside')) tie(x.id, 'outside', 9)
      continue
    }
    const jobs = shown('work')
    const named = jobs.filter((j) => names(x.text, j.heading) || names(j.text, x.heading))
    named.forEach((j) => tie(x.id, j.id, 9))
    if (!named.length && x.span) {
      const held = jobs.map((j) => [overlap(x.span, j.span), j]).filter(([n]) => n >= 0).sort((a, b) => b[0] - a[0])[0]
      if (held) tie(x.id, held[1].id, 8)
    }
  }
  shown('work').forEach((j, i, all) => i && tie(j.id, all[i - 1].id, 4))
  for (const e of shown('study')) {
    const after = shown('work').filter((j) => j.span && e.span && j.span[0] >= Math.min(e.span[1], 2200)).at(-1)
    if (after) tie(e.id, after.id, 7)
  }
  if (shown('about').length) {
    const hub = shown('about')[0].id
    shown('about').forEach((x) => tie(hub, x.id, 5))
    const first = [shown('work')[0], shown('projects').find((x) => x.id === 'project-0'), shown('skills')[0], shown('study')[0]].filter(Boolean)
    first.forEach((x, i) => tie(hub, x.id, i < 1 ? 7 : 3))
    // a card with nowhere else to go leads back to the main entry
    for (const k of sections) for (const x of shown(k)) if (!links.has(x.id)) links.set(x.id, new Map([[hub, 1]]))
    for (const x of shown('enquiries')) links.set(x.id, new Map([[hub, 2]]))
  }

  // ---- filing ----

  const file = (section, entry) => {
    const dealt = deal(entry.lines)
    const heading = entry.heading
    const near = [...(links.get(entry.id) || [])].sort((a, b) => b[1] - a[1]).slice(0, entry.guide ? 8 : TRACINGS)
    return dealt.map((lines, n) => ({
      id: n ? `${entry.id}.${n + 1}` : entry.id,
      section,
      heading,
      mark: callMark(section, entry.cut || heading, entry.start, entry.end),
      sub: n ? [] : entry.sub,
      lines,
      link: n === dealt.length - 1 ? entry.link : null,
      see: near.map(([id]) => id),
      guide: Boolean(entry.guide),
      group: entry.group,
      slip: Boolean(entry.slip),
      part: dealt.length > 1 ? n + 1 : 0,
      parts: dealt.length,
      rtl: isRtl([heading, ...entry.sub, ...entry.lines.map((l) => l.text)].join(' ')),
      entry: { start: entry.start, end: entry.end },
    }))
  }

  // stacks that must stay together: one entry with its continuations
  const stacks = {}
  for (const k of sections) if (entries[k]?.length) stacks[k] = entries[k].map((e) => file(k, e))
  // and a guide with the skills behind it
  if (stacks.skills) stacks.skills = skills.map((_, i) => stacks.skills.filter((s) => s[0].group === i).flat())

  const size = (list) => list.reduce((n, s) => n + s.length, 0)
  const split = (list, n) => {
    const out = []
    let rest = list
    for (let left = n; left > 0; left--) {
      const aim = size(rest) / left
      const take = []
      while (rest.length > left - 1 && (!take.length || size(take) + rest[0].length / 2 <= aim)) {
        take.push(rest[0])
        rest = rest.slice(1)
      }
      out.push(take)
    }
    return out
  }
  const parts = {}
  for (const k in stacks) parts[k] = Math.min(stacks[k].length, Math.ceil(size(stacks[k]) / PER_DRAWER[k]))

  // A cabinet divides well into four, six, nine or twelve. Where that only needs a full drawer halved, halve it.
  const NEAT = [1, 2, 3, 4, 6, 9, 12]
  const total = () => Object.values(parts).reduce((a, b) => a + b, 0)
  const before = { ...parts }
  while (!NEAT.includes(total()) && total() < 12) {
    const k = ['work', 'projects', 'skills'].filter((x) => parts[x] && size(stacks[x]) / (parts[x] + 1) >= 2.5).sort((a, b) => size(stacks[b]) / parts[b] - size(stacks[a]) / parts[a])[0]
    if (!k) {
      Object.assign(parts, before)
      break
    }
    parts[k]++
  }

  const initial = (c) => Array.from(c.heading.replace(/^[^\p{L}\p{N}]+/u, ''))[0]?.toUpperCase() || ''
  const range = (a, b) => (a && b && a !== b ? `${a} to ${b}` : a || b)
  const note = (k, cards) => {
    if (k === 'work' || k === 'study') {
      const froms = cards.map((c) => year(c.entry.start || c.entry.end)).filter(Boolean).sort()
      const open = cards.some((c) => c.entry.start && !c.entry.end)
      const tos = cards.map((c) => year(c.entry.end || c.entry.start)).filter(Boolean).sort()
      if (froms.length) return range(froms[0], open ? 'now' : tos.at(-1))
    }
    if (k === 'projects' && cards.length > 1) {
      const r = range(initial(cards[0]), initial(cards.at(-1)))
      if (r.length > 1) return r
    }
    if (k === 'skills' && parts[k] > 1) {
      const guides = cards.filter((c) => c.guide)
      // a drawer part can hold only the tail of one long skill group, with no guide card of its own
      if (guides.length) return range(guides[0].heading, guides.at(-1).heading)
    }
    return k === 'enquiries' ? count(cards.length, 'slip', 'slips') : count(cards.length, 'card', 'cards')
  }

  const drawers = Object.keys(stacks).flatMap((k) =>
    split(stacks[k], parts[k]).map((list, i) => {
      const cards = list.flat()
      return { id: `${k}-${i + 1}`, section: k, title: label(k), note: note(k, cards), cards }
    })
  )

  const where = new Map()
  drawers.forEach((d, di) => d.cards.forEach((c, ci) => where.set(c.id, { d: di, c: ci, heading: c.heading })))
  for (const d of drawers) for (const c of d.cards) c.see = c.see.filter((id) => where.has(id)).map((id) => ({ id, heading: where.get(id).heading }))

  return { drawers, where }
}

// How many drawers stand in a row, and how wide each is, in twelfths. A short last row gets wider drawers.
export function rows(n, cols) {
  const c = Math.min(n, cols)
  const last = n % c
  return Array.from({ length: n }, (_, i) => (last && i >= n - last ? 12 / last : 12 / c))
}
export const columns = (n) => (n <= 4 ? n : n === 5 || n === 6 || n === 9 ? 3 : 4)
