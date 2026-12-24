// Turns a résumé into a bound book: a list of spreads, each with a left and a right
// page. A part with nothing in it is never bound in. How much fits on a page is worked
// out here from the length of the words, so the same book is made at build time and in
// the browser; whatever does not fit goes on to the next page.
import { host, paragraphs, period as years, place, plainUrl, slugify } from '../../lib/format'
import { hash } from './rough'
import { SKETCH_NAMES, pickSketch } from './library'
import { VIEW_NAMES } from './scenes'
import { lettering } from './lettering'
import { slotOf } from './route'

export const SECTIONS = ['about', 'route', 'projects', 'skills', 'contact']
const CW = 472 // writing width of a page
const CH = 690 // writing height of a page
const FULL = 8 // projects that get a spread of their own
const STOPS = 10 // stops on the route before the earliest are run together

// ---------- how long is a piece of writing ----------
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const OTHER = /[^\u0000-\u024f\u1e00-\u1eff\u2000-\u206f\u20a0-\u20bf\u2100-\u214f\u0300-\u036f]/
const WIDE = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7ff\uf900-\ufaff\uff00-\uff60\u{1f300}-\u{1faff}\u{20000}-\u{3ffff}]/u
// how a text can be written: in both handwriting faces, only in the marker one, or in neither
export const script = (text) => (OTHER.test(text) ? 'other' : /[^\u0000-\u007e\u00b7\u2013\u2014\u2018-\u201d\u2026\u2066-\u2069]/.test(text) ? 'latin' : '')

// width of every plain letter from space to ~, two digits each, in hundredths of the type size
const LETTERS = {
  hand: '4012254333743413252643431340132633144739404232353231131344414236745050425141424936153258445743325151755444415150464173405541355824393835404329413817203915574033413935404334385042337338162940',
  note: '2827266342624525312841432437203236193930463830343236303045404535494642343641395045213044446146444146454049434265464252343235374815363436363537344124294121624240384036344141405738414736243655',
  plain: '2829306559927316303049612136213965415558615960516260212155635548786361656757556969395163548269715972615956695986625861323934553724535749565431565525254926855555575735473354466848454634243456',
}
const WIDTHS = Object.fromEntries(Object.entries(LETTERS).map(([k, v]) => [k, v.match(/../g).map((n) => n / 100)]))
const wide = (text, face) => {
  // text the pen cannot write is set in the marker face, a little smaller
  const kind = face === 'note' ? script(text) : ''
  const table = WIDTHS[kind === 'latin' ? 'hand' : face]
  let n = 0
  for (const ch of text) n += table[ch.charCodeAt(0) - 32] ?? (WIDE.test(ch) ? 1 : 0.56)
  return n * (kind === 'other' && face !== 'plain' ? 0.8 : 1)
}
function rows(text, face, size, width) {
  // a hair less than the real width, so rounding never costs a line
  width *= 0.998
  let n = 1
  let x = 0
  const space = WIDTHS[face][0] * size
  for (const word of text.split(/\s+/)) {
    let w = wide(word, face) * size
    if (x && x + space + w > width) {
      n++
      x = 0
    }
    while (w > width) {
      n++
      w -= width
    }
    x += (x ? space : 0) + w
  }
  return n
}
const isNote = (text, width = CW) => rows(text, 'note', 28, width) <= 3

// height of each kind of block. The numbers match the stylesheet.
const HEIGHT = {
  title: (b) => rows(b.text, 'hand', 46, CW) * 47 + 36,
  head: (b) => rows(b.text, 'hand', 32, CW) * 34 + 30,
  when: (b) => rows(b.text, 'note', 26, CW) * 27 + 10,
  text: (b) => (isNote(b.text) ? rows(b.text, 'note', 28, CW) * 32 + 16 : rows(b.text, 'plain', 17, CW) * 26.4 + 14),
  point: (b) => rows(b.text, 'plain', 17, CW - 34) * 25.5 + 10,
  line: (b) => rows(b.text, 'plain', 17, CW) * 26.4 + 4,
  tags: (b) => rows(b.items.join('    '), 'note', 25, CW - 30) * 36 + 16,
  link: (b) => rows(b.text, 'note', 28, CW) * 32 + 28,
  sticky: (b) => rows(b.text, 'note', 26, 290) * 28 + 110,
  card: (b) => 120 + rows(b.name, 'hand', 34, 390) * 36 + (b.text ? rows(b.text, 'plain', 17, 390) * 26.4 + 14 : 0) + (b.url ? 50 : 0),
  row: (b) => Math.max(96, rows(b.name, 'hand', 28, 350) * 30 + 6 + (b.when ? 26 : 0) + (b.text ? Math.min(3, rows(b.text, 'plain', 16, 350)) * 24 : 0) + (b.url ? 44 : 0)) + 20,
  skill: (b) => rows(b.name, 'hand', 32, CW - 26) * 34 + 8 + (b.items.length ? rows(b.items.join(', '), 'note', 28, CW - 26) * 32 : 0) + 24,
}

// The part of a paragraph that fills n lines, broken after a sentence if there is one near the end
function cut(text, n) {
  const words = text.split(/\s+/)
  let take = 0
  while (take < words.length && rows(words.slice(0, take + 1).join(' '), 'plain', 17, CW) <= n) take++
  if (take < 1) take = 1
  for (let i = take; i > take * 0.6; i--)
    if (/[.!?。؟]$/.test(words[i - 1])) {
      take = i
      break
    }
  return [words.slice(0, take).join(' '), words.slice(take).join(' ')]
}

// Fills pages with blocks. `used` is what the first page has already spent.
function flow(blocks, used = 0) {
  const pages = [[]]
  let y = used
  const next = () => {
    pages.push([])
    y = 0
  }
  const queue = [...blocks]
  while (queue.length) {
    const b = queue.shift()
    const h = HEIGHT[b.k](b)
    const page = pages[pages.length - 1]
    // a heading does not stay behind on its own
    const after = b.k === 'title' || b.k === 'head' || (b.k === 'when' && queue.length) ? 84 : 0
    if (y + h + after <= CH) {
      page.push(b.k === 'text' ? { ...b, note: isNote(b.text) } : b)
      y += h
    } else if (b.k === 'text' && !isNote(b.text) && CH - y > 120) {
      const [a, rest] = cut(b.text, Math.floor((CH - y - 14) / 26.4))
      page.push({ ...b, text: a })
      if (rest) queue.unshift({ ...b, text: rest })
      next()
    } else if (!page.length) {
      // taller than any page: it goes in anyway, and the page is written smaller
      if (b.k === 'text') {
        const [a, rest] = cut(b.text, Math.floor((CH - 14) / 26.4))
        page.push({ ...b, text: a })
        if (rest) queue.unshift({ ...b, text: rest })
      } else page.push(b)
      if (queue.length) next()
    } else {
      queue.unshift(b)
      next()
    }
  }
  return pages.filter((p, i) => p.length || !i)
}

const list = (texts) => texts.filter(Boolean)
const dots = (...texts) => list(texts).join(' · ')
const short = (text, max) => {
  if (text.length <= max) return text
  const at = text.slice(0, max + 1).lastIndexOf(' ')
  return at > 3 ? text.slice(0, at).replace(/\s+\S{1,2}$/, '') : `${text.slice(0, max - 1)}…`
}

export function bind(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const seed = hash(basics.name)
  const letters = `${basics.name} ${basics.label} ${basics.summary}`
  const rtl = (letters.match(RTL) || []).length > (letters.match(/[a-z]/gi) || []).length
  // the pen face draws a long dash down on the line, so years get a short one; and years
  // read left to right whatever is written around them
  const isolate = (t) => (rtl && t ? `\u2066${t}\u2069` : t)
  const period = (a, b) => isolate(years(a, b).replace('–', '-'))
  const spreads = []
  let blanks = 0
  const blank = () => ({ kind: 'blank', start: blanks, first: blanks++ === 0 })
  // binds any number of pages in, two by two
  const add = (id, tab, title, pages) => {
    for (let i = 0; i < pages.length; i += 2) {
      const at = i ? `${id}-${i / 2 + 1}` : id
      const L = pages[i]
      const R = pages[i + 1] || blank()
      spreads.push({ id: at, tab: i ? '+' : tab, title: i ? `${title}, continued` : title, L: { ...L, id: `${at}-l` }, R: { ...R, id: `${at}-r`, over: i + 2 < pages.length } })
    }
  }

  // ---------- the opening ----------
  const words = `${basics.location.city} ${basics.location.region} ${basics.label} ${basics.summary}`.toLowerCase()
  const near = /\b(port|harbou?r|coast\w*|bay|beach|sea\w*|island|waterfronts?|marine|ocean)\b/.test(words) ? 'sea' : /\b(mount\w*|hills?|valley|alpine|farm\w*|forest\w*|rural)\b/.test(words) ? 'hills' : null
  const view = VIEW_NAMES.includes(settings?.window) ? settings.window : near || VIEW_NAMES[seed % VIEW_NAMES.length]
  const drawn = lettering(basics.name)
  let room = CH - 57 - (drawn ? drawn.height + 24 : 150) - 6
  if (basics.label) room -= rows(basics.label, 'note', 30, CW) * 33 + 6
  if (place(basics.location)) room -= 48
  const hello = []
  const rest = []
  const said = []
  for (const para of paragraphs(basics.summary)) {
    if (rows(para, 'note', 30, CW) <= 3) said.push(para)
    else {
      // the first sentence in handwriting, what follows in type
      const m = para.match(/^.{12,150}?[.!?。؟](?=\s|$)/)
      if (m && !said.length && rows(m[0], 'note', 30, CW) <= 3) said.push(m[0], para.slice(m[0].length).trim())
      else said.push(para)
    }
  }
  for (const text of said.filter(Boolean)) {
    const note = rows(text, 'note', 30, CW) <= 3
    const h = note ? rows(text, 'note', 30, CW) * 35 + 14 : rows(text, 'plain', 17, CW) * 26.4 + 14
    if (!rest.length && h <= room) {
      hello.push({ note, text })
      room -= h
    } else if (!rest.length && room > 100) {
      const [a, b] = cut(text, Math.floor((room - 14) / 26.4))
      hello.push({ note: false, text: a })
      if (b) rest.push(b)
      room = 0
    } else rest.push(text)
  }
  spreads.push({
    id: 'hello',
    tab: 'Hello',
    title: 'First page',
    L: { id: 'hello-l', kind: 'desk', view },
    R: { id: 'hello-r', kind: 'title', name: basics.name, drawn, label: basics.label, where: place(basics.location), hello, over: rest.length > 0 },
  })

  const aside = (card) => {
    if (!card) return
    const sketch = pickSketch([card.name, card.text])
    add('side', 'Aside', 'On the side', [{ kind: 'drawing', sketch, seed: hash(card.name) }, { kind: 'flow', roomy: true, blocks: [card] }])
  }
  const build = {
    // ---------- how and why ----------
    about() {
      const outside = extras.outside || interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)).join(', ')
      const side = extras.sideProject
      const how = paragraphs(extras.how).map((text) => ({ k: 'text', text }))
      const card = side.name ? { k: 'card', name: side.name, text: side.description, url: side.url } : null
      const right = [
        ...(rest.length ? [{ k: 'head', text: 'As I was saying' }, ...rest.map((text) => ({ k: 'text', text }))] : []),
        ...(extras.why ? [{ k: 'head', text: 'Why I do it' }, ...paragraphs(extras.why).map((text) => ({ k: 'text', text }))] : []),
        ...(outside ? [{ k: 'head', text: 'Away from the desk' }, ...paragraphs(outside).map((text) => ({ k: 'text', text }))] : []),
        ...(extras.next ? [{ k: 'sticky', text: extras.next }] : []),
      ]
      if (!how.length && !right.length) return aside(card)
      const title = how.length ? 'How I work' : 'About me'
      // under the plan there is room for this much writing
      const [first, ...more] = flow([{ k: 'title', text: title }, ...(how.length ? how : right)], 316)
      const pages = [{ kind: 'plan', blocks: first }]
      const words = [...more.flat(), ...(how.length ? right : [])]
      const alone = words.length ? flow(words) : []
      // the side project goes on the same page when there is room, and gets a spread when there is not
      const together = card ? flow([...words, card]) : alone
      const fits = together.length <= Math.max(1, alone.length)
      ;(fits ? together : alone).forEach((blocks) => pages.push({ kind: 'flow', blocks }))
      add('about', how.length ? 'How' : 'About', title, pages)
      if (!fits) aside(card)
    },

    // ---------- the route ----------
    route() {
      const degree = (e) => list([e.studyType, e.area]).join(' in ')
      const used = new Set()
      let stops = [
        ...[...education].reverse().map((e) => ({ school: true, start: e.startDate, end: e.endDate, dated: Boolean(e.startDate || e.endDate), when: period(e.startDate, e.endDate), title: degree(e) || e.institution, sub: degree(e) ? e.institution : '', url: e.url, text: '', points: [] })),
        ...[...work].reverse().map((w) => ({ start: w.startDate, end: w.endDate, dated: Boolean(w.startDate || w.endDate), when: period(w.startDate, w.endDate), title: w.position || w.name, sub: w.position ? w.name : '', url: w.url, text: w.summary, points: w.highlights })),
      ]
      if (!stops.length) return
      if (stops.every((x) => x.start)) stops = stops.map((x, i) => [x, i]).sort(([a, i], [b, j]) => a.start.localeCompare(b.start) || i - j).map(([x]) => x)
      let early = []
      if (stops.length > STOPS) {
        // where it all began stays on the map; the rest of the early ones become one stretch
        const school = stops[0].school ? stops[0] : null
        const others = school ? stops.slice(1) : stops
        const keep = STOPS - 1 - (school ? 1 : 0)
        early = others.slice(0, -keep)
        const dates = [...early.map((x) => x.start), ...early.map((x) => x.end)].filter(Boolean).map((d) => d.slice(0, 4)).sort()
        const span = dates.length ? (dates[0] === dates[dates.length - 1] ? dates[0] : isolate(`${dates[0]}-${dates[dates.length - 1]}`)) : ''
        stops = [...(school ? [school] : []), { stretch: true, when: span, title: `${early.length} earlier stops`, sub: '', text: '', points: [] }, ...others.slice(-keep)]
      }
      const left = Math.ceil(stops.length / 2)
      const overleaf = []
      stops = stops.map((x, i) => {
        const side = i < left ? 'L' : 'R'
        const slot = slotOf(side === 'L' ? left : stops.length - left, side)
        const tight = slot < 150
        const limit = Math.min(slot - 44, 240)
        let h = tight ? rows(dots(x.when, x.sub), 'note', 24, 330) * 25 + rows(x.title, 'hand', 27, 330) * 28 : (x.when ? 27 : 0) + rows(x.title, 'hand', 31, 330) * 33 + (x.sub ? rows(x.sub, 'plain', 17, 330) * 25 : 0)
        const textH = x.text ? rows(x.text, 'plain', 16, 330) * 24 + 6 : 0
        const showText = Boolean(x.text) && h + textH <= limit
        if (showText) h += textH
        const pointsH = x.points.reduce((n, t) => n + rows(t, 'plain', 16, 310) * 24 + 4, 0)
        const showPoints = x.points.length > 0 && (showText || !x.text) && h + pointsH <= limit
        if (!x.stretch && ((x.text && !showText) || (x.points.length && !showPoints)))
          overleaf.push({ k: 'head', text: x.title }, ...(dots(x.when, x.sub) ? [{ k: 'when', text: dots(x.when, x.sub) }] : []), ...(showText || !x.text ? [] : paragraphs(x.text).map((text) => ({ k: 'text', text }))), ...x.points.map((text) => ({ k: 'point', text })))
        let sketch = null
        if (!x.school && !x.stretch) {
          sketch = pickSketch([x.sub || x.title, x.title, x.text], used)
          if (sketch) used.add(sketch)
        }
        return { ...x, tight, showText, showPoints, sketch, seed: hash(`${x.title}${x.sub}${i}`) }
      })
      if (early.length) {
        const lines = early.flatMap((x) => [{ k: 'line', text: dots(x.when, x.title, x.sub) }, ...paragraphs(x.text).map((text) => ({ k: 'text', text })), ...x.points.map((text) => ({ k: 'point', text }))])
        overleaf.unshift({ k: 'head', text: 'Where the dots began' }, ...lines)
      }
      add('route', 'Route', 'How I got here', [
        { kind: 'route', side: 'L', first: 0, stops: stops.slice(0, left), total: stops.length },
        { kind: 'route', side: 'R', first: left, stops: stops.slice(left), total: stops.length },
      ])
      if (overleaf.length) {
        spreads[spreads.length - 1].R.over = true
        add('route-notes', 'Notes', 'Along the way', flow([{ k: 'title', text: 'Along the way' }, ...overleaf]).map((blocks) => ({ kind: 'flow', blocks })))
      }
    },

    // ---------- the work ----------
    projects() {
      const used = new Set()
      const named = settings?.sketches && typeof settings.sketches === 'object' ? settings.sketches : {}
      const items = projects.map((p, i) => {
        const id = slugify(p.name) || 'project'
        const asked = named[p.name] || named[id]
        const sketch = SKETCH_NAMES.includes(asked) ? asked : pickSketch([p.name, p.keywords.join(' '), p.description], used)
        if (sketch) used.add(sketch)
        return { ...p, id: `work-${i + 1}-${id}`, n: i + 1, when: period(p.startDate, p.endDate), sketch, seed: hash(`${p.name}${i}`) }
      })
      const own = items.length > FULL ? items.slice(0, FULL) : items
      const others = items.slice(own.length)
      own.forEach((p) => {
        const blocks = [
          { k: 'title', text: p.name },
          ...(p.when ? [{ k: 'when', text: p.when }] : []),
          ...paragraphs(p.description).map((text) => ({ k: 'text', text })),
          ...p.highlights.map((text) => ({ k: 'point', text })),
          ...(p.keywords.length ? [{ k: 'tags', items: p.keywords }] : []),
          ...(p.url ? [{ k: 'link', text: `See it at ${host(p.url)}`, url: p.url }] : []),
        ]
        const [first, ...more] = flow(blocks, 34)
        add(p.id, String(p.n), p.name, [{ kind: 'drawing', sketch: p.sketch, seed: p.seed }, { kind: 'flow', roomy: true, blocks: first }, ...more.map((b) => ({ kind: 'flow', blocks: b }))])
      })
      if (others.length) {
        const blocks = [{ k: 'title', text: 'And the rest' }, ...others.map((p) => ({ k: 'row', name: p.name, when: p.when, text: p.description, url: p.url, sketch: p.sketch, seed: p.seed }))]
        add('work-index', 'More', 'More of the work', flow(blocks).map((b) => ({ kind: 'flow', blocks: b })))
      }
    },

    // ---------- the pencils ----------
    skills() {
      if (!skills.length) return
      const most = Math.max(1, ...skills.map((k) => k.keywords.length))
      const colours = ['blue', 'red', 'ink', 'yellow', 'soft']
      const kinds = skills.map((k, i) => {
        // more kinds of a thing, longer pencil; and no two quite the same
        const label = Math.min(30, 330 / Math.max(1, wide(k.name, 'note')))
        return { ...k, i, colour: colours[i % colours.length], label: Math.max(15, Math.round(label)), tall: 400 + Math.round((k.keywords.length / most) * 200) + ((i * 41) % 5) * 12 }
      })
      const pages = []
      for (let i = 0; i < kinds.length; i += 6) {
        const some = kinds.slice(i, i + 6)
        const [first, ...more] = flow([{ k: 'title', text: 'The pencils I use' }, ...some.map((k) => ({ k: 'skill', i: k.i, name: k.name, items: k.keywords, colour: k.colour }))], 34)
        pages.push({ kind: 'pencils', kinds: some }, { kind: 'flow', roomy: true, blocks: first }, ...more.map((b) => ({ kind: 'flow', blocks: b })))
        if (more.length % 2) pages.push(blank())
      }
      add('skills', 'Pencils', 'The pencils I use', pages)
    },

    // ---------- the last spread ----------
    contact() {
      const links = [
        basics.email && ['Email', basics.email, `mailto:${basics.email}`],
        basics.url && ['Website', plainUrl(basics.url), basics.url],
        ...basics.profiles.filter((p) => p.url).map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
      ].filter(Boolean)
      if (!links.length) return
      const main = links.slice(0, 7).map(([label, text, url]) => ({ label, text, url, size: Math.round(Math.max(20, Math.min(34, 450 / Math.max(1, wide(text, 'note'))))) }))
      const gap = main.length > 1 ? Math.min(108, 430 / (main.length - 1)) : 0
      const ys = main.map((_, i) => Math.round(226 + i * gap))
      const more = links.slice(7).map(([label, text, url]) => ({ k: 'link', text: `${label}: ${text}`, url }))
      add('contact', basics.email ? 'Write' : 'Find', basics.email ? 'Write to me' : 'Where to find me', [
        { kind: 'tangle', y: ys[0] },
        { kind: 'links', title: basics.email ? 'Write to me' : 'Where to find me', links: main, ys },
        ...(more.length ? flow(more).map((blocks) => ({ kind: 'flow', blocks })) : []),
      ])
    },
  }

  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const shown = [...new Set(wanted)].filter((k) => SECTIONS.includes(k))
  // the end of a long summary has to go somewhere, even in a book without an about spread
  if (rest.length && !shown.includes('about')) add('summary', '+', 'First page, continued', flow(rest.map((text) => ({ k: 'text', text }))).map((blocks) => ({ kind: 'flow', blocks })))
  shown.forEach((k) => build[k]())
  // with few pages the tabs are tall enough for a project's name
  if (spreads.length < 9) spreads.forEach((sp) => /^\d+$/.test(sp.tab) && (sp.tab = short(projects[sp.tab - 1].name, 10)))
  return { spreads, rtl }
}
