// Turns a résumé into an issue of a magazine: a list of stories, each made of blocks,
// and the arithmetic that divides a story over as many spreads as it needs.
import { paragraphs, period, place, plainUrl, slugify, year } from '../../lib/format'

export const SECTIONS = ['about', 'work', 'projects', 'sideProject', 'skills', 'education', 'contact']
const FEATURES = 6 // the newest jobs get a spread each; the rest share one list
export const WORDS = 170 // a spread never holds more than this

// Letters of right-to-left scripts: Hebrew, Arabic and their neighbours.
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
export const isRtl = (text) => (text.match(RTL) || []).length > (text.match(/\p{L}/gu) || []).length / 2

const sentences = (text) => (String(text || '').replace(/\s+/g, ' ').match(/[^.!?。！？]+(?:[.!?。！？]+["”’)]*(?=\s|$|[^\s.\d])|[.!?](?=\S)[^.!?]*|$)/g) || []).map((x) => x.trim()).filter(Boolean)
const quotable = (t) => t.length >= 30 && t.length <= 170 && !t.split(' ').some((w) => w.length > 22)

// The pull quote. A short "why" is printed whole and only here; otherwise a sentence is lifted from the letter.
function pullQuote(why, summary, how) {
  if (quotable(why.replace(/\s+/g, ' '))) return { text: why.replace(/\s+/g, ' '), whole: true }
  for (const source of [why, summary, how]) {
    const list = sentences(source)
    const one = list.find(quotable) || list.slice(0, -1).map((x, i) => `${x} ${list[i + 1]}`).find(quotable)
    if (one) return { text: one, whole: false }
  }
  return null
}

const p = (text) => paragraphs(text).map((x) => ({ t: 'p', text: x.replace(/\s*\n\s*/g, ' ') }))
const notes = (list) => list.map((text) => ({ t: 'li', text }))

export function firstYear(resume) {
  const of = (list) => list.map((x) => Number(year(x.startDate))).filter((y) => y > 1900)
  const jobs = of(resume.work)
  const all = jobs.length ? jobs : of(resume.projects)
  return all.length ? Math.min(...all) : null
}

const SOUTH = new Set(['AR', 'AU', 'BO', 'BR', 'CL', 'FJ', 'LS', 'MG', 'MZ', 'NA', 'NZ', 'PE', 'PY', 'SZ', 'UY', 'ZA', 'ZW'])
export function seasonOf(date, countryCode) {
  const names = ['Winter', 'Spring', 'Summer', 'Autumn']
  const i = Math.floor(((date.getMonth() + 1) % 12) / 3)
  return `${names[(i + (SOUTH.has(String(countryCode).toUpperCase()) ? 2 : 0)) % 4]} ${date.getFullYear()}`
}

export function makeIssue(resume, wanted) {
  const has = (key) => wanted.includes(key)
  const { basics, work, projects, skills, education, interests, extras } = resume
  const used = new Set(['cover', 'contents', 'back-cover'])
  const idFor = (text, fallback) => {
    const stem = slugify(text) || fallback
    let id = stem
    for (let i = 2; used.has(id); i++) id = `${stem}-no-${i}`
    used.add(id)
    return id
  }

  const stories = []
  const next = has('about') ? extras.next.trim() : ''
  const nextIsLine = next && next.length <= 130

  // the letter
  if (has('about')) {
    const quote = pullQuote(extras.why, basics.summary, extras.how)
    const blocks = [
      ...p(basics.summary),
      ...(quote?.whole ? [] : p(extras.why)),
      ...(extras.how ? [{ t: 'h', text: 'How I work' }, ...p(extras.how)] : []),
      ...(extras.outside ? [{ t: 'h', text: 'Off duty' }, ...p(extras.outside)] : []),
      ...(next && !nextIsLine ? [{ t: 'h', text: 'What comes next' }, ...p(next)] : []),
    ]
    if (blocks.length || quote) {
      blocks.push({ t: 'sign', name: basics.name, label: basics.label })
      stories.push({
        id: idFor('letter', 'letter'),
        kind: 'letter',
        section: 'Letter',
        title: 'Editor’s letter',
        quote: quote?.text || '',
        caption: [place(basics.location), ...interests.map((x) => x.name)].filter(Boolean),
        blocks,
      })
    }
  }

  // the features, newest first
  const jobs = has('work') ? work.filter((j) => j.name || j.position) : []
  // six features and one lonely line under "Previously" would be silly: seven jobs are seven features
  const cut = jobs.length === FEATURES + 1 ? jobs.length : FEATURES
  jobs.slice(0, cut).forEach((job, i) => {
    const title = job.name || job.position
    stories.push({
      id: idFor(title, 'feature'),
      kind: 'feature',
      section: 'Feature',
      title,
      stand: job.name ? job.position : '',
      when: period(job.startDate, job.endDate),
      caption: [period(job.startDate, job.endDate)].filter(Boolean),
      link: job.url,
      variant: i % 3,
      blocks: [...p(job.summary), ...notes(job.highlights)],
    })
  })
  const older = jobs.slice(cut)
  if (older.length) {
    stories.push({
      id: idFor('previously', 'previously'),
      kind: 'previously',
      section: 'Feature',
      title: 'Previously',
      when: period(older.at(-1).startDate, older[0].endDate || older[0].startDate),
      caption: [],
      variant: 0,
      blocks: older.map((j) => ({ t: 'job', name: j.name || j.position, position: j.name ? j.position : '', when: period(j.startDate, j.endDate), summary: j.summary, url: j.url })),
    })
  }

  // the portfolio
  const show = (x, section) => {
    stories.push({
      id: idFor(x.name, 'portfolio'),
      kind: 'portfolio',
      section,
      title: x.name,
      when: period(x.startDate, x.endDate),
      caption: [period(x.startDate, x.endDate), ...(x.keywords || [])].filter(Boolean),
      link: x.url,
      blocks: [...p(x.description), ...notes(x.highlights || [])],
    })
  }
  if (has('projects')) projects.filter((x) => x.name).forEach((x) => show(x, 'Portfolio'))
  if (has('sideProject') && extras.sideProject.name) show(extras.sideProject, 'On the side')

  // the index
  const groups = has('skills') ? skills.filter((x) => x.name || x.keywords.length) : []
  if (groups.length) {
    stories.push({
      id: idFor('index', 'index'),
      kind: 'index',
      section: 'Index',
      title: 'Index',
      caption: [],
      blocks: groups.flatMap((g, i) => (g.keywords.length ? g.keywords : [g.name]).map((text, k) => ({ t: 'skill', text, label: k === 0 && g.keywords.length ? g.name : '', weight: i % 3 }))),
    })
  }

  // the back cover
  const links = has('contact')
    ? [
        basics.email && { what: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { what: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.filter((x) => x.url).map((x) => ({ what: x.network || 'Profile', text: x.username || plainUrl(x.url), href: x.url })),
      ].filter(Boolean)
    : []
  const back = {
    id: 'back-cover',
    kind: 'back',
    section: 'Back cover',
    title: nextIsLine ? next : links.length ? 'Letters to the editor' : 'The end',
    kicker: nextIsLine ? 'In the next issue' : '',
    listed: links.length ? 'Letters to the editor' : 'The end',
    caption: [],
    links,
    blocks: [],
  }

  const schools = has('education') ? education.filter((x) => x.institution || x.area || x.studyType).map((x) => ({ t: 'school', study: [x.studyType, x.area].filter(Boolean).join(', '), school: x.institution, when: period(x.startDate, x.endDate), url: x.url })) : []
  const contents = {
    id: 'contents',
    kind: 'contents',
    section: 'Contents',
    title: 'Contents',
    caption: [],
    schools: schools.length <= 3 ? schools : [],
    blocks: [...[...stories, back].map((x) => ({ t: 'entry', to: x.id, section: x.section, title: x.listed || x.title, when: x.when || '' })), ...(schools.length > 3 ? schools : [])],
  }

  // three things worth putting on the front
  const teasers = [
    stories.find((x) => x.kind === 'feature'),
    ...stories.filter((x) => x.kind === 'portfolio' && x.section === 'Portfolio').slice(0, 1),
    stories.find((x) => x.section === 'On the side'),
    stories.find((x) => x.kind === 'letter'),
    ...stories.filter((x) => x.kind === 'feature').slice(1, 2),
    stories.find((x) => x.kind === 'index'),
  ]
    .filter(Boolean)
    .slice(0, 3)
    .map((x) => ({ to: x.id, title: x.title, line: x.kind === 'feature' ? x.stand : x.section }))
  const [opening = ''] = has('about') ? sentences(basics.summary) : []

  return {
    stories: [{ id: 'cover', kind: 'cover', section: 'Cover', title: basics.name, caption: [], teasers, blocks: [] }, contents, ...stories, back],
    name: basics.name,
    label: basics.label,
    opening: opening || '',
    rtl: isRtl(`${basics.name} ${basics.label} ${basics.summary}`),
  }
}

/* ---- dividing a story over spreads ----
   A position in a story is [block, word]. A page runs from one position to the next. */

// Words with the space before them. Chinese and Japanese are written without spaces, so there each character is one.
const WORD = /\s*(?:[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]|[^\s\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]+)/gu
const flows = (b) => b?.t === 'p' || b?.t === 'li'
export const wordsOf = (b) => (flows(b) ? b.text.match(WORD) || [] : [])
const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])

function wordsLeft(blocks, [b, w]) {
  let n = -w
  for (let i = b; i < blocks.length; i++) n += wordsOf(blocks[i]).length
  return n
}

function advance(blocks, [b, w], count) {
  while (b < blocks.length) {
    const here = wordsOf(blocks[b]).length - w
    if (count < here) return [b, w + count]
    count -= here
    b++
    w = 0
    if (count === 0 && wordsOf(blocks[b]).length) return [b, 0]
  }
  return [b, 0]
}

// A cut that leaves no crosshead at the foot of a page and no handful of words on the next.
export function tidy(blocks, from, cut) {
  let [b, w] = cut
  if (b < blocks.length && w > 0) {
    const all = wordsOf(blocks[b]).length
    const start = from[0] === b ? from[1] : 0
    if (all - w < 10) w = Math.max(start + 1, all - 10)
    if (w - start < 12 && from[0] !== b) w = 0
  }
  // a signature does not travel alone
  if (blocks[b]?.t === 'sign' && b - 1 > from[0] && wordsOf(blocks[b - 1]).length) b--
  while (w === 0 && b - 1 > from[0] && blocks[b - 1]?.t === 'h') b--
  return before(from, [b, w]) ? [b, w] : cut
}

// `ends` holds the places where measuring found a page to be full.
export function paginate(blocks, ends = []) {
  const pages = []
  let from = [0, 0]
  while (from[0] < blocks.length && pages.length < 60) {
    let to = [blocks.length, 0]
    if (wordsLeft(blocks, from) > WORDS) to = tidy(blocks, from, advance(blocks, from, WORDS))
    const end = ends[pages.length]
    if (end && before(end, to) && before(from, end)) to = end
    pages.push({ from, to })
    from = to
  }
  return pages.length ? pages : [{ from: [0, 0], to: [0, 0] }]
}

export function slice(blocks, { from, to }) {
  const out = []
  for (let b = from[0]; b < blocks.length && (b < to[0] || (b === to[0] && to[1] > 0)); b++) {
    const start = b === from[0] ? from[1] : 0
    const block = blocks[b]
    if (!flows(block)) out.push({ ...block, b, start: 0 })
    else out.push({ ...block, b, start, text: wordsOf(block).slice(start, b === to[0] ? to[1] : undefined).join('').trimStart() })
  }
  return out
}
