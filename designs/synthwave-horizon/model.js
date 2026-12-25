// Turns a résumé into a road: which horizons there are, and which boards stand at each.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const TITLES = {
  about: 'About',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
  contact: 'Contact',
}
export const DEFAULT_COLORS = {
  night: '#140a2b',
  magenta: '#ff3f81',
  yellow: '#ffd13b',
  grid: '#2ee0e6',
  dusk: '#7a2fbf',
  chrome: '#e8edf6',
}
const HEX = /^#[0-9a-f]{6}$/i
const MOST = 10 // boards at one horizon
const WORDS = 70 // words on one board

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const LETTER = /\p{L}/u
// The direction of a text is that of its first letter.
export const isRtl = (text) => {
  const first = [...String(text || '')].find((c) => LETTER.test(c))
  return Boolean(first && RTL.test(first))
}
export const dirOf = (text) => (isRtl(text) ? 'rtl' : 'ltr')
export const isLatin = (text) => ![...String(text || '')].some((c) => LETTER.test(c) && !/\p{Script=Latin}/u.test(c))

const count = (text) => text.split(/\s+/).filter(Boolean).length
const blocksOf = {
  text: (t) => paragraphs(t).map((p) => ({ p })),
  list: (items) => items.map((li) => ({ li })),
}

// The first seventy words of a board; the rest is read in the panel.
function cut(blocks) {
  const total = blocks.reduce((n, b) => n + count(b.p || b.li || ''), 0)
  if (total <= WORDS + 8) return { short: blocks, more: false }
  const short = []
  let left = WORDS
  for (const b of blocks) {
    if (left <= 0) break
    const text = b.p || b.li
    if (!text) {
      short.push(b)
      continue
    }
    const words = text.split(/\s+/)
    if (words.length <= left) short.push(b)
    else short.push({ [b.p ? 'p' : 'li']: words.slice(0, left).join(' ').replace(/[.,;:]$/, '') + '…' })
    left -= words.length
  }
  while (short.length && short[short.length - 1].h) short.pop()
  return { short, more: true }
}
const board = (b) => ({ sub: '', when: '', tags: [], link: null, blocks: [], ...b, ...cut(b.blocks || []) })

// At most ten boards: what does not fit shares the last one as a list, `row` saying how each is written.
function run(list, make, row, title) {
  if (list.length <= MOST) return list.map((x, i) => board(make(x, i)))
  const rest = list.slice(MOST - 1)
  return [...list.slice(0, MOST - 1).map((x, i) => board(make(x, i))), board({ kind: 'list', title, rows: rest.map(row) })]
}

// "First sentence. Second." -> "First sentence."
function firstSentence(text) {
  const p = paragraphs(text)[0] || ''
  const m = p.match(/^.+?(?:[.!?؟।](?=\s|$)|[。！？])/su)
  return (m ? m[0] : p).replace(/\s+/g, ' ').slice(0, 260)
}

const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
const link = (url) => (url ? { href: url, text: host(url) } : null)

export function makeModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const colors = { ...DEFAULT_COLORS }
  for (const k of Object.keys(colors)) if (HEX.test(settings?.colors?.[k] || '')) colors[k] = settings.colors[k]
  const wanted = new Set(Array.isArray(settings?.sections) ? settings.sections.filter((k) => TITLES[k]) : Object.keys(TITLES))

  const links = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const where = place(basics.location)
  const side = extras.sideProject
  const outside = extras.outside || interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': ')).join(' · ')
  const next = extras.next ? [{ h: 'What comes next' }, ...blocksOf.text(extras.next)] : []
  const nextAtEnd = wanted.has('contact') && links.length > 0

  const about = []
  if (basics.summary || basics.label || where)
    about.push(board({ kind: 'text', title: basics.label || where || basics.name, sub: basics.label ? where : '', blocks: blocksOf.text(basics.summary) }))
  const why = extras.why ? [{ h: 'Why I do this' }, ...blocksOf.text(extras.why)] : []
  const how = extras.how ? [{ h: 'How I work' }, ...blocksOf.text(extras.how)] : []
  const words = (bs) => bs.reduce((n, b) => n + count(b.p || ''), 0)
  const talk = (blocks) => blocks.length && about.push(board({ kind: 'text', title: blocks[0].h, blocks: blocks.slice(1) }))
  if (why.length && how.length && words(why) + words(how) <= WORDS) talk([...why, ...how])
  else {
    talk(why)
    talk(how)
  }
  const off = [...blocksOf.text(outside)]
  if (side.name) off.push({ h: side.name, href: side.url }, ...blocksOf.text(side.description))
  if (off.length) about.push(board({ kind: 'text', title: outside ? 'Away from work' : 'On the side', blocks: off }))
  if (!nextAtEnd) talk(next)

  const items = {
    about,
    experience: run(
      work,
      (w) => ({
        kind: 'job',
        title: w.position || w.name,
        sub: w.position ? w.name : '',
        when: period(w.startDate, w.endDate),
        blocks: [...blocksOf.text(w.summary), ...blocksOf.list(w.highlights)],
        link: link(w.url),
      }),
      (w) => ({ when: period(w.startDate, w.endDate), title: w.position || w.name, sub: w.position ? w.name : '', href: w.url }),
      'Earlier work'
    ),
    projects: run(
      projects,
      (p) => ({
        kind: 'project',
        title: p.name,
        when: period(p.startDate, p.endDate),
        blocks: [...blocksOf.text(p.description), ...blocksOf.list(p.highlights)],
        tags: p.keywords,
        link: link(p.url),
      }),
      (p) => ({ when: period(p.startDate, p.endDate), title: p.name, sub: p.description, href: p.url }),
      'More projects'
    ),
    skills: run(
      skills,
      (k) => ({ kind: 'skill', title: k.name, places: k.keywords }),
      (k) => ({ when: '', title: k.name, sub: k.keywords.join(', ') }),
      'More skills'
    ),
    education: run(
      education,
      (e) => ({
        kind: 'school',
        title: degree(e) || e.institution,
        sub: degree(e) ? e.institution : '',
        when: period(e.startDate, e.endDate),
        link: link(e.url),
      }),
      (e) => ({ when: period(e.startDate, e.endDate), title: degree(e) || e.institution, sub: degree(e) ? e.institution : '', href: e.url }),
      'Earlier studies'
    ),
    contact: links.length ? [board({ kind: 'contact', title: basics.name, links, blocks: next })] : [],
  }
  const sections = Object.keys(TITLES)
    .filter((id) => wanted.has(id) && items[id].length)
    .map((id) => ({ id, title: TITLES[id], items: items[id] }))

  const latest = work[0]
  const line = firstSentence(basics.summary) || basics.label || (latest ? [latest.position, latest.name].filter(Boolean).join(', ') : '')
  return {
    name: basics.name,
    line: count(line) > 32 ? line.split(/\s+/).slice(0, 30).join(' ').replace(/[.,;:]$/, '') + '…' : line,
    sections,
    colors,
    rtl: isRtl(basics.name) || isRtl(basics.summary),
    opening: settings?.opening !== false,
    evening: settings?.evening !== false,
  }
}
