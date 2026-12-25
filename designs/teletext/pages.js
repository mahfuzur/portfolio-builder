// Sets a résumé as numbered pages of forty columns by twenty-four rows.
// Row 0 is the header and row 23 the coloured prompts; a page fills rows 1 to 22.
// Everything here is counted in cells and rows, so nothing depends on how wide a letter comes out.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { BLUE, JOB_SCENES, MAGENTA, PROJECT_SCENES, hash } from './mosaic'

export const COLS = 40
const FULL = 38 // one empty column at each side
const LAST = 22
const ITEMS = 99

export const SECTIONS = {
  about: { n: 110, title: 'About', short: 'About' },
  experience: { n: 200, title: 'Experience', short: 'Jobs' },
  projects: { n: 300, title: 'Projects', short: 'Projects' },
  skills: { n: 400, title: 'Skills', short: 'Skills' },
  education: { n: 500, title: 'Education', short: 'Courses' },
  contact: { n: 600, title: 'Contact', short: 'Contact' },
}
const HEADINGS = { about: 'blue', experience: 'blue', projects: 'magenta', skills: 'blue', education: 'magenta', contact: 'blue' }

/* ---------- letters, words and lines ---------- */

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const ZERO = /^[\p{M}\u200b-\u200f\u2060\ufe0e\ufe0f]$/u
// scripts drawn wider than one cell: East Asian ones, emoji, and those of India and South-East Asia
export const WIDE = /[\u1100-\u115f\u2e80-\u303e\u3041-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff01-\uff60\uffe0-\uffe6\u{20000}-\u{3ffff}]|\p{Emoji_Presentation}/u
const BROAD = /[\u0900-\u0dff\u1000-\u109f\u1780-\u17ff]/
const LETTER = /\P{M}(?:\u200d\P{M}|[\p{M}\ufe0e\ufe0f])*/gu
const CLOSES = /^[、。，．！？：；」』）】〉》〕…ー]/

const letters = (t) => t.match(LETTER) || []
const wide = (l) => (WIDE.test(l) || BROAD.test(l) ? 2 : ZERO.test(l) ? 0 : 1)
export const cells = (t) => letters(t).reduce((n, l) => n + wide(l), 0)
const isRtl = (t) => RTL.test((String(t).match(/\p{L}/u) || [''])[0])

// where a line may break: at spaces, between East Asian characters, and in a link after its punctuation
function pieces(text) {
  const out = []
  for (const word of text.split(/\s+/).filter(Boolean)) {
    let parts = [word]
    if (/^[^\s]+\.[^\s]+[/@]|@/.test(word) || /\/.*\//.test(word)) parts = word.match(/[^/.\-_?&=@]*[/.\-_?&=@]+|[^/.\-_?&=@]+/g) || [word]
    else if (WIDE.test(word)) {
      parts = []
      for (const l of letters(word)) {
        const open = parts.length && !CLOSES.test(l) && (WIDE.test(l) || WIDE.test(parts[parts.length - 1].slice(-2)))
        if (!parts.length || open) parts.push(l)
        else parts[parts.length - 1] += l
      }
    }
    parts.forEach((p, i) => out.push([p, i === 0]))
  }
  return out
}

export function wrap(text, w) {
  const lines = []
  let line = ''
  let used = 0
  const push = () => {
    if (line) lines.push(line)
    line = ''
    used = 0
  }
  for (const [piece, spaced] of pieces(text)) {
    const n = cells(piece)
    const gap = line && spaced ? 1 : 0
    if (used + gap + n <= w) {
      line += (gap ? ' ' : '') + piece
      used += gap + n
      continue
    }
    push()
    // a word longer than a line is cut where the line ends
    for (const l of letters(piece)) {
      if (used + wide(l) > w) push()
      line += l
      used += wide(l)
    }
  }
  push()
  return lines
}

function short(text, w, max = 1) {
  const lines = wrap(text, w)
  if (lines.length <= max) return lines
  const end = letters(lines.slice(max - 1).join(' '))
  let last = ''
  let used = 0
  for (const l of end) {
    if (used + wide(l) > w - 1) break
    last += l
    used += wide(l)
  }
  // cut between words when that costs little
  const space = last.lastIndexOf(' ')
  if (space > last.length - 9 && space > last.length / 2) last = last.slice(0, space)
  return [...lines.slice(0, max - 1), last.replace(/[\s,;:.·–-]+$/, '') + '…']
}

const first = (text) => (String(text || '').match(/^[\s\S]*?[.!?。！？](?=\s|$)/) || [text || ''])[0].replace(/\s+/g, ' ').trim()

/* ---------- blocks: a tag, a height in rows, and lines placed in it ---------- */

const line = (t, r, { c = 1, w = FULL, k = 'white', ...more } = {}) => ({ t, r, c, w, k, rtl: isRtl(t), ...more })
const text = (tag, t, { c = 1, w = FULL, k = 'white', gap = 0, ...more } = {}) => {
  const rtl = isRtl(t)
  const lines = wrap(t, w).map((x, r) => ({ ...line(x, r, { c, w, k }), rtl }))
  return { tag, lines, h: lines.length, gap, ...more }
}
const head = (t, gap = 1) => text('h2', t, { k: 'yellow', gap, keep: true })
const para = (t, gap = 0) => text('p', t, { gap })
const paras = (t, gap = 0) => paragraphs(t).map((p, i) => para(p.replace(/\s+/g, ' '), i ? 1 : gap))
const point = (t, gap = 0) => {
  const b = text('li', t, { c: 3, w: FULL - 2, gap, list: true })
  b.lines[0].mark = 'yellow'
  return b
}
const linkTo = (label, url, shown, gap = 1) => {
  const lines = [line('►', 0, { w: 1, k: 'cyan', mute: true }), ...short(label, FULL - 2).map((t, r) => line(t, r, { c: 3, w: FULL - 2, k: 'yellow' }))]
  wrap(shown, FULL - 2).forEach((t, r) => lines.push({ ...line(t, r + 1, { c: 3, w: FULL - 2 }), rtl: false, tight: true }))
  return { tag: 'link', lines, h: 1 + wrap(shown, FULL - 2).length, gap, href: url, list: true, whole: true }
}
// a line of an index: number, name, and what is known about it, on two rows so a finger can hit it
const entry = (n, title, meta, more = [], gap = 0, { c = 1, w = FULL } = {}) => {
  const lines = []
  if (n) lines.push(line(String(n), 0, { c, w: 3, k: 'cyan' }))
  lines.push(line(short(title, w - 4)[0], 0, { c: c + 4, w: w - 4 }))
  if (meta) lines.push(line(short(meta, w - 4)[0], 1, { c: c + 4, w: w - 4, k: 'yellow' }))
  const from = meta ? 2 : 1
  more.forEach((t, i) => lines.push(line(t, from + i, { c: c + 4, w: w - 4 })))
  return { tag: 'entry', lines, h: Math.max(2, from + more.length), gap, page: n, c, w, list: true, whole: true }
}

// Pours blocks into sub-pages of `rows` rows. Paragraphs may run over; links and index lines may not.
function pour(blocks, rows) {
  const subs = [[]]
  let at = 0
  const turn = () => {
    subs.push([])
    at = 0
  }
  blocks.forEach((b, i) => {
    let gap = at ? b.gap : 0
    const next = blocks[i + 1]
    const need = b.whole ? b.h : b.keep ? b.h + (next ? next.gap + Math.min(4, next.h) : 0) : Math.min(2, b.h)
    if (at && at + gap + need > rows) {
      turn()
      gap = 0
    }
    let lines = b.lines
    let left = b.h
    while (left > 0) {
      const room = rows - at - gap
      const h = b.whole ? left : Math.min(left, room)
      subs[subs.length - 1].push({ ...b, row: at + gap, h, lines: h === left ? lines : lines.filter((l) => l.r < h) })
      at += gap + h
      left -= h
      if (left > 0) {
        lines = lines.filter((l) => l.r >= h).map((l) => ({ ...l, r: l.r - h }))
        turn()
        gap = 0
      }
    }
  })
  return subs
}
const height = (sub) => sub.reduce((n, b) => Math.max(n, b.row + b.h), 0)

/* ---------- a page: a picture with the title on it, one line of status, and the text ---------- */

function page(n, section, title, subs, picture) {
  const fits = cells(title) <= FULL - 2
  const rtl = isRtl(title)
  const lines = fits ? [title] : short(title, FULL, 3)
  const heading = lines.map((t, i) => ({ t, r: 1 + i, c: 1, w: FULL, k: 'yellow', rtl, tall: fits }))
  const under = fits ? 2 : lines.length
  // a short page gives its spare rows to the picture
  const used = subs.length > 1 ? 18 : height(subs[0])
  const spare = subs.length > 1 ? 0 : 18 - used
  const air = spare > 0 ? 1 : 0 // an empty row above the text, when there is one
  const band = 3 + Math.max(0, Math.min(10, spare - air - 1))
  return {
    n,
    section,
    title,
    heading,
    band,
    picture: { clear: fits ? (cells(title) + 2) * 2 : 80, under: under * 3 + 1, flip: rtl, seed: title, ...picture },
    strip: { c: rtl ? COLS - Math.max(...lines.map(cells)) - 2 : 0, w: Math.max(...lines.map(cells)) + 2, h: under },
    subs: subs.map((blocks) => blocks.map((b) => ({ ...b, row: b.row + band + 2 + air }))),
  }
}
const full = (title) => (cells(title) > FULL - 2 && wrap(title, FULL).length > 3 ? [head(title, 0)] : [])

/* ---------- the résumé ---------- */

const months = (d) => (d ? Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7) || 6) : 0)

export function service(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const side = extras.sideProject
  const things = [...projects, ...(side.name ? [{ name: side.name, description: side.description, url: side.url, highlights: [], keywords: [], side: true }] : [])]
  const contacts = [
    basics.email && ['Email', `mailto:${basics.email}`, basics.email],
    basics.url && ['Website', basics.url, plainUrl(basics.url)],
    ...basics.profiles.map((p) => [p.network || host(p.url), p.url, plainUrl(p.url)]),
  ].filter(Boolean)
  const away = extras.outside || interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)).join(', ')

  const has = {
    about: Boolean(basics.summary || extras.why || extras.how || away || extras.next),
    experience: work.length > 0,
    projects: things.length > 0,
    skills: skills.length > 0,
    education: education.length > 0,
    contact: contacts.length > 0,
  }
  const wanted = Array.isArray(settings?.sections) ? settings.sections : Object.keys(SECTIONS)
  const sections = Object.keys(SECTIONS).filter((k) => wanted.includes(k) && has[k])
  const ground = (k) => {
    const c = settings?.headings?.[k]
    return (c === 'blue' || c === 'magenta' ? c : HEADINGS[k]) === 'magenta' ? MAGENTA : BLUE
  }
  const pages = []

  // --- jobs: how long each lasted sets how tall its building is
  const dates = work.flatMap((w) => [w.startDate, w.endDate]).map(months)
  const newest = Math.max(0, ...dates)
  const spans = work.map((w) => (w.startDate ? Math.max(3, (w.endDate ? months(w.endDate) : newest + 12) - months(w.startDate)) : 0))
  const longest = Math.max(1, ...spans)
  const shares = [...spans.map((s, i) => (s ? s / longest : 0.45 + (hash(work[i].name) % 40) / 100))].reverse()

  // --- a list of items: roomy when it fits on one page, close when it does not
  const list = (items, base, facts) => {
    const roomy = items.map((x, i) => {
      const { title, meta, words } = facts(x)
      return entry(i < ITEMS ? base + i + 1 : null, title, meta, words ? short(first(words), FULL - 4, 2) : [], i ? 1 : 0)
    })
    const rows = roomy.reduce((n, b) => n + b.h + b.gap, 0)
    if (rows <= 18) return pour(roomy, 18)
    return pour(
      items.map((x, i) => {
        const { title, meta, words } = facts(x)
        return entry(i < ITEMS ? base + i + 1 : null, title, meta || (words && first(words)), [], 0)
      }),
      18
    )
  }
  const when = (x) => period(x.startDate, x.endDate)

  if (sections.includes('about')) {
    const blocks = [
      ...paras(basics.summary),
      ...(extras.why ? [head('Why I do it'), ...paras(extras.why)] : []),
      ...(extras.how ? [head('How I work'), ...paras(extras.how)] : []),
      ...(away ? [head('Away from work'), ...paras(away)] : []),
      ...(extras.next ? [head('What comes next'), ...paras(extras.next)] : []),
    ]
    pages.push(page(110, 'about', 'About', pour(blocks, 18), { scene: 'hills', ground: ground('about'), seed: basics.name }))
  }

  if (sections.includes('experience')) {
    const facts = (w) => ({ title: w.position || w.name, meta: [w.position && w.name, when(w)].filter(Boolean).join(', '), words: w.summary })
    pages.push(page(200, 'experience', 'Experience', list(work, 200, facts), { scene: 'town', shares, ground: ground('experience'), seed: basics.name }))
    const from = hash(work[0].name) % JOB_SCENES.length
    work.slice(0, ITEMS).forEach((w, i) => {
      const title = w.position || w.name
      const blocks = [
        ...full(title),
        ...(w.position ? [text('p', w.name, { k: 'yellow' })] : []),
        ...(when(w) ? [para(when(w))] : []),
        ...paras(w.summary, 1),
        ...w.highlights.map((h) => point(h, 1)),
        ...(w.url ? [linkTo('See', w.url, plainUrl(w.url))] : []),
      ]
      pages.push(page(201 + i, 'experience', title, pour(blocks, 18), { scene: JOB_SCENES[(from + i) % JOB_SCENES.length], ground: ground('experience'), seed: w.name + i }))
    })
  }

  if (sections.includes('projects')) {
    const kind = (p) => (p.side ? 'A side project' : p.keywords.join(', '))
    const about = (p) => [when(p), kind(p)].filter(Boolean).join(' · ')
    const facts = (p) => ({ title: p.name, meta: about(p), words: p.description })
    pages.push(page(300, 'projects', 'Projects', list(things, 300, facts), { scene: 'quilt', ground: ground('projects'), seed: things.map((p) => p.name).join() }))
    const from = hash(things[0].name) % PROJECT_SCENES.length
    things.slice(0, ITEMS).forEach((p, i) => {
      const blocks = [
        ...full(p.name),
        ...(kind(p) ? [text('p', kind(p), { k: 'yellow' })] : []),
        ...(when(p) ? [para(when(p))] : []),
        ...paras(p.description, 1),
        ...p.highlights.map((h) => point(h, 1)),
        ...(p.url ? [linkTo('See it', p.url, plainUrl(p.url))] : []),
      ]
      pages.push(page(301 + i, 'projects', p.name, pour(blocks, 18), { scene: PROJECT_SCENES[(from + i) % PROJECT_SCENES.length], ground: ground('projects'), seed: p.name + i }))
    })
  }

  // --- skills: two columns, each group in the shorter one
  if (sections.includes('skills')) {
    const w = 18
    const subs = [[]]
    let ends = [0, 0]
    const add = (title, words) => {
      const build = (list) => {
        const lines = short(title, w - 1, 2).map((t, r) => line(t, r, { w: w - 1, bar: true }))
        for (const k of list) wrap(k, w - 2).forEach((t, i) => lines.push(line(t, lines.length, { c: 3, w: w - 2, ...(i ? {} : { mark: 'on' }) })))
        return lines
      }
      let col = ends[0] <= ends[1] ? 0 : 1
      let gap = ends[col] ? 1 : 0
      let lines = build(words)
      if (ends[col] && ends[col] + gap + lines.length > 18) {
        col = ends.indexOf(0) >= 0 ? ends.indexOf(0) : -1
        if (col < 0) {
          subs.push([])
          ends = [0, 0]
          col = 0
        }
        gap = 0
      }
      let rest = []
      let take = words
      while (lines.length > 18) {
        rest = [take[take.length - 1], ...rest]
        take = take.slice(0, -1)
        lines = build(take)
      }
      const tint = ['cyan', 'yellow', 'green', 'red'][skills.findIndex((s) => s.name === title) % 4]
      const c = col ? 20 : 0
      subs[subs.length - 1].push({
        tag: 'group',
        tone: col,
        row: ends[col] + gap,
        h: lines.length,
        lines: lines.map((l) => ({ ...l, c: l.c + c, mark: l.mark && tint })),
      })
      ends[col] += gap + lines.length
      if (rest.length) add(title, rest)
    }
    skills.forEach((s) => add(s.name, s.keywords))
    pages.push(page(400, 'skills', 'Skills', subs, { scene: 'meters', groups: skills.map((s) => s.keywords.length), ground: ground('skills'), seed: basics.name }))
  }

  // --- education: a table of results
  if (sections.includes('education')) {
    const dated = education.some((e) => when(e))
    const c = dated ? 12 : 1
    const w = COLS - 1 - c
    const rows = education.map((e, i) => {
      const course = [e.studyType, e.area].filter(Boolean).join(', ')
      const lines = []
      if (when(e)) lines.push(line(when(e), 0, { w: 10 }))
      for (const [t, k] of [[course || e.institution, 'white'], [course && e.institution, 'yellow']]) if (t) wrap(t, w).forEach((x) => lines.push({ ...line(x, 0, { c, w, k }), r: lines.filter((l) => l.c === c).length }))
      if (e.url) lines.push(line('►', lines[lines.length - 1].r, { c: c - 2 > 0 ? c - 2 : 0, w: 1, k: 'cyan', mute: true }))
      const h = Math.max(...lines.map((l) => l.r)) + 1
      return { tag: e.url ? 'link' : 'li', href: e.url, lines, h: e.url ? Math.max(2, h) : h, gap: 1, list: true, whole: true }
    })
    const top = { tag: 'p', mute: true, h: 1, gap: 0, keep: true, lines: [...(dated ? [line('Years', 0, { w: 10, k: 'yellow' })] : []), line('Course and school', 0, { c, w, k: 'yellow' })] }
    pages.push(page(500, 'education', 'Education', pour([top, ...rows], 18), { scene: 'books', ground: ground('education'), seed: basics.name }))
  }

  const where = place(basics.location)
  if (sections.includes('contact')) {
    const blocks = [...(where ? [text('p', where, { k: 'white' })] : []), ...contacts.map(([k, url, shown]) => linkTo(k, url, shown))]
    pages.push(page(600, 'contact', 'Contact', pour(blocks, 18), { scene: 'letters', ground: ground('contact'), seed: basics.name }))
  }

  // --- the front page, set from the bottom up: index, then the words, then the picture takes the rest
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`
  const known = skills.reduce((n, s) => n + s.keywords.length, 0)
  const meta = {
    about: 'The long story',
    experience: count(work.length, 'job', 'jobs'),
    projects: count(things.length, 'project', 'projects'),
    skills: known ? count(known, 'skill', 'skills') : count(skills.length, 'group', 'groups'),
    education: count(education.length, 'course', 'courses'),
    contact: count(contacts.length, 'link', 'links'),
  }
  const down = Math.ceil(sections.length / 2)
  const start = LAST - down * 2
  const index = sections.map((k, i) => ({
    ...entry(SECTIONS[k].n, SECTIONS[k].title, meta[k], [], 0, { c: i < down ? 1 : 21, w: 18 }),
    row: start + (i % down) * 2,
  }))
  const now = work.find((w) => !w.endDate) || work[0]
  const label = basics.label || (now ? (now.position ? `${now.position}, ${now.name}` : now.name) : where)
  const says = first(basics.summary) || first(extras.why) || first(extras.how)
  const name = short(basics.name, FULL, 3)
  const big = name.length === 1 && cells(name[0]) <= FULL / 2 // room to double the width as well
  const under = label ? short(label, FULL, 2) : []
  const said = says ? short(says, FULL, 4) : []
  const T = name.length * 2 + under.length + said.length
  const band = Math.max(2, Math.min(13, start - 3 - T))
  const at = band + 2
  const sentence = { tag: 'p', row: at + name.length * 2 + under.length, h: said.length, lines: said.map((t, r) => ({ ...line(t, r), rtl: isRtl(says) })) }
  const front = {
    n: 100,
    section: 'front',
    title: basics.name,
    heading: name.map((t, i) => ({ t, r: at + i * 2, c: 1, w: FULL, k: 'yellow', rtl: isRtl(basics.name), tall: true, big })),
    band,
    picture: { scene: 'mast', towers: work.length + things.length + 2, ground: BLUE, seed: basics.name, clear: 0 },
    subs: [
      [
        ...(under.length ? [{ tag: 'p', row: at + name.length * 2, h: under.length, lines: under.map((t, r) => line(t, r, { k: 'yellow' })) }] : []),
        ...(said.length ? [sentence] : []),
        ...index,
      ],
    ],
    hint: true,
  }
  pages.unshift(front)

  // --- the four coloured prompts
  const contact = sections.includes('contact') ? { n: 600, label: 'Contact' } : null
  const to = (k) => (k ? { n: SECTIONS[k].n, label: SECTIONS[k].short } : null)
  const quick = ['experience', 'projects', 'about', 'skills', 'education'].filter((k) => sections.includes(k))
  for (const p of pages) {
    if (p.n === 100) p.fast = [to(quick[0]), to(quick[1]), to(quick[2]), contact]
    else {
      const base = SECTIONS[p.section].n
      const i = sections.indexOf(p.section)
      const exists = (n) => pages.some((x) => x.n === n)
      p.fast =
        p.n === base
          ? [to(sections[i - 1]), sections[i + 1] === 'contact' ? null : to(sections[i + 1]), { n: 100, label: 'Index' }, contact]
          : [p.n - 1 > base && { n: p.n - 1, label: 'Previous' }, exists(p.n + 1) && { n: p.n + 1, label: 'Next' }, { n: base, label: SECTIONS[p.section].short }, contact || { n: 100, label: 'Index' }]
    }
  }
  // the line under the picture: what kind of page this is, or how much is in it
  for (const p of pages) if (p.n !== 100) p.about = p.n === SECTIONS[p.section].n ? meta[p.section] : SECTIONS[p.section].title
  return { name: basics.name, sections, pages, meta, numbers: new Map(pages.map((p) => [p.n, p])) }
}

// What an unused number shows.
export function missing(n, { sections, meta }) {
  const near = [...sections].sort((a, b) => Math.abs(SECTIONS[a].n - n) - Math.abs(SECTIONS[b].n - n))
  const blocks = [
    para(`There is no page ${n}. These are on the air:`),
    entry(100, 'Front page', 'The index', [], 1),
    ...near.slice(0, 2).map((k) => entry(SECTIONS[k].n, SECTIONS[k].title, meta[k])),
  ]
  const p = page(n, 'none', 'Page not found', pour(blocks, 18), { scene: 'noise', ground: BLUE, seed: String(n) })
  return { ...p, fast: [null, null, { n: 100, label: 'Index' }, sections.includes('contact') ? { n: 600, label: 'Contact' } : null] }
}

