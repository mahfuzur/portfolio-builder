// Turns a résumé into a page of small ads.
import { plainUrl, year } from '../../lib/format'
import { clip, count, firstSentence, looksEnglish, oneLine, stop, take, tokens, trimEnd } from './copy'

export const SECTIONS = ['work', 'projects', 'skills', 'education', 'personal']
const LONG = 60 // words in a long version before it is continued
const SHOWN = 6 // skills in a box before it has to be opened

const WORDS = {
  page: 'Classified Ads',
  work: 'Situations Held',
  projects: 'Work Done',
  skills: 'Skills Offered',
  education: 'Tuition',
  personal: 'Personal',
  hint: 'Press an ad to read more, its margin to ring it.',
  hintRing: 'Press the margin of an ad to ring it.',
  all: 'All',
  field: 'Find a word',
  hide: 'Hide others',
  ads: '{n} ads',
  matches: '{n} of {all} ads',
  shortlist: 'Shortlist',
  empty: 'Press the margin of an ad to ring it in red pen. Ringed ads are copied here.',
  copy: 'Copy address with rings',
  copied: 'Address copied',
  uncopied: 'Copy it from the address bar',
  clear: 'Rub out all',
  replies: 'Replies to',
  email: 'Email',
  website: 'Website',
  box: 'Box',
  now: 'now',
  cont: 'cont.',
  more: '{n} more words',
  others: '{n} more',
  why: 'Reason',
  how: 'Method',
  outside: 'Off duty',
  likes: 'Likes',
  next: 'Wanted',
  // read out, or shown only to somebody using the keyboard
  categories: 'Categories',
  ring: 'Ring in red pen: {ad}',
  rub: 'Rub out the ring round {ad}',
  keys: '↑ ↓ next ad. Enter opens it. R rings it. ← → its margin and box number.',
}

const COLORS = { sheet: '#eeeae0', ink: '#161616', rule: '#9a968c', dimmed: '#b9b5aa', pen: '#c2261d', highlighter: '#f5e663' }
const HEX = /^#(?:[\da-f]{3}|[\da-f]{6})$/i
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/g

// most of the letters decide, not the first one
const isRtl = (text) => (text.match(RTL) || []).length > text.replace(/[\s\d\p{P}]/gu, '').length / 2

export const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, k) => values[k])

// '16–'21
const shortYear = (d) => (d ? `’${year(d).slice(2)}` : '')
function shortPeriod(start, end, now, open) {
  const a = shortYear(start)
  const b = end ? shortYear(end) : open && start ? now : ''
  if (!a || !b) return a || b
  return a === b ? a : `${a}\u2060–\u2060${b}` // kept on one line
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const longDate = (d) => (d ? [MONTHS[Number(d.slice(5, 7)) - 1], year(d)].filter(Boolean).join(' ') : '')
function longPeriod(start, end, now, open) {
  const a = longDate(start)
  const b = end ? longDate(end) : open && start ? now : ''
  if (!a || !b) return a || b
  return a === b ? a : `${a} – ${b}`
}

// A box number is worked out from the ad's own words, not its place in the list, so an address with
// rings in it still points at the same ads after a new job is added at the top.
function boxNumber(text, taken) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0
  let n = h % 9000
  while (taken.has(n)) n = (n + 1) % 9000
  taken.add(n)
  return String(1000 + n)
}

// the red pen as a mouse pointer; a style sheet cannot colour it, so it is drawn here
const nib = (pen, ink) => {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28'><path d='M2 26l2.5-8L20 2.5l5.5 5.5L10 23.5z' fill='${pen}' stroke='${ink}'/><path d='M2 26l2.5-8 5.5 5.5z' fill='${ink}'/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

export function makeUp(resume, settings = {}) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const words = { ...WORDS }
  for (const [k, v] of Object.entries(settings.words || {})) if (k in WORDS && typeof v === 'string' && v.trim()) words[k] = v
  const colors = { ...COLORS }
  for (const [k, v] of Object.entries(settings.colors || {})) if (k in COLORS && HEX.test(v)) colors[k] = v
  const named = Array.isArray(settings.sections) ? settings.sections.filter((s, i, all) => SECTIONS.includes(s) && all.indexOf(s) === i) : null
  const sections = named || SECTIONS
  const own = settings.ads && typeof settings.ads === 'object' ? settings.ads : {}

  const prose = [
    basics.summary,
    extras.why,
    extras.how,
    extras.outside,
    ...work.flatMap((w) => [w.summary, ...w.highlights]),
    ...projects.flatMap((p) => [p.description, ...p.highlights]),
  ].join(' ')
  const english = typeof settings.abbreviate === 'boolean' ? settings.abbreviate : looksEnglish(prose)
  const cut = english ? clip : (t) => t

  const taken = new Set()

  // One ad. `gist` is the text its short version is cut from, `full` everything there is to say.
  const ad = ({ cat, name, open, run = false, facts = [], longFacts = facts, gist = '', full = '', url = '', star = false, items = null }) => {
    const box = boxNumber(`${cat}|${name}|${open}`, taken)
    const mine = typeof own[name] === 'string' ? oneLine(own[name]) : ''
    const [first] = firstSentence(gist)
    const short = mine ? { text: mine, rest: '' } : take(cut(first, run), 12)
    const told = stop(longFacts.filter(Boolean).join(', '))
    const body = [stop(mine), oneLine(full)].filter(Boolean).join(' ') // your own line is in the long version too, in case it was trimmed
    const budget = Math.max(30, LONG - count(open) - count(told))
    let long = take(body, budget, false)
    if (long.rest && count(long.rest) < 10) long = take(body, budget - 10, false) // never "2 more words"
    const opener = run ? open : stop(open)
    const plain = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
    // an ad that ends in three dots has more to say
    const unsaid = plain(cut(body, run)) !== plain(short.text)
    const line = short.text && unsaid && !mine ? `${short.text.replace(/[.\s]+$/, '')}…` : stop(short.text)
    const more = unsaid || plain(line) !== plain(body) || longFacts.join() !== facts.join()
    return {
      id: box,
      cat,
      name,
      open: opener,
      title: open,
      facts: stop(facts.filter(Boolean).join(', ')),
      text: line,
      long: { facts: told, body: long.text, rest: long.rest, left: count(long.rest) },
      more: items ? items.length > SHOWN : more,
      items,
      shown: SHOWN,
      url,
      star,
      dir: isRtl(body || (items || []).join('') || open) || isRtl(open) ? 'rtl' : 'ltr',
      find: [opener, told, facts.join(' '), line, body, ...(items || []), `${words.box} ${box}`, url && plainUrl(url)].join(' ').toLowerCase(),
    }
  }

  const sentences = (list) => list.filter(Boolean).map((t) => stop(oneLine(t))).join(' ')
  const hasMonth = (...dates) => dates.some((d) => d.length > 4)
  const dates = (x, open) => {
    const s = shortPeriod(x.startDate, x.endDate, words.now, open)
    return [s, hasMonth(x.startDate, x.endDate) ? longPeriod(x.startDate, x.endDate, words.now, open) : s]
  }

  const make = {
    work: () =>
      work.map((w) => {
        const [s, l] = dates(w, true)
        return ad({
          cat: 'work',
          name: w.name,
          open: w.position || w.name,
          facts: [w.position && w.name, s],
          longFacts: [w.position && w.name, l],
          gist: w.highlights[0] || w.summary,
          full: sentences([w.summary, ...w.highlights]),
          url: w.url,
          star: Boolean(w.startDate && !w.endDate),
        })
      }),
    projects: () =>
      projects.map((p) => {
        const [s, l] = dates(p, false)
        return ad({
          cat: 'projects',
          name: p.name,
          open: p.name,
          facts: [s],
          longFacts: [l],
          gist: p.description || p.highlights[0] || '',
          full: sentences([p.description, ...p.highlights, p.keywords.join(', ')]),
          url: p.url,
        })
      }),
    skills: () => skills.map((k) => ad({ cat: 'skills', name: k.name, open: k.name, items: k.keywords })),
    education: () =>
      education.map((e) => {
        const title = [e.studyType, e.area].filter(Boolean).join(' ')
        const end = e.endDate || e.startDate
        const span = longPeriod(e.startDate, e.endDate, words.now, false)
        return ad({
          cat: 'education',
          name: e.institution,
          open: title || e.institution,
          facts: [title && e.institution, shortYear(end)],
          longFacts: [title && e.institution, e.startDate && e.endDate ? span : shortYear(end)],
          url: e.url,
        })
      }),
    personal: () => {
      const out = []
      // The display ad prints the first sentence; the rest of the summary is a notice that opens on its own words.
      const rest = firstSentence(basics.summary)[1]
      if (rest) {
        const lead = take(rest, 4, false)
        const tail = lead.rest
        out.push(ad({ cat: 'personal', name: 'about', open: lead.text, run: true, gist: tail, full: tail }))
      }
      const notice = (key, text) => text && out.push(ad({ cat: 'personal', name: key, open: words[key], gist: text, full: sentences([text]) }))
      notice('why', extras.why)
      notice('how', extras.how)
      const side = extras.sideProject
      if (side.name) out.push(ad({ cat: 'personal', name: side.name, open: side.name, gist: side.description, full: sentences([side.description]), url: side.url }))
      notice('outside', extras.outside)
      notice('likes', interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)).join(', '))
      notice('next', extras.next)
      return out
    },
  }

  const categories = sections.map((key) => ({ key, title: words[key], ads: make[key]() })).filter((c) => c.ads.length)
  const ads = categories.flatMap((c) => c.ads)

  // two ads that open with the same words are told apart by the employer, school or project
  for (const a of ads) a.of = a.name !== a.title && a.cat !== 'personal' && ads.some((b) => b !== a && b.title === a.title) ? a.name : ''

  // what the owner has already ringed
  let ringed = []
  if (Array.isArray(settings.ringed)) ringed = ads.filter((a) => settings.ringed.includes(a.name)).map((a) => a.id)
  else if (settings.ringed === 'first' && ads.length) ringed = [ads[0].id]

  const links = []
  if (basics.email) links.push([words.email, basics.email, `mailto:${basics.email}`])
  if (basics.url) links.push([words.website, plainUrl(basics.url), basics.url])
  for (const p of basics.profiles) links.push([p.network, p.username || plainUrl(p.url), p.url])

  // with no summary the display ad says what the newest job says
  const [sentence] = firstSentence(basics.summary)
  const job = work[0]
  const line = sentence || (job ? stop([job.position, job.name].filter(Boolean).join(', ')) : '')

  const everything = [basics.name, basics.label, prose, ...ads.map((a) => a.open)].join('')
  const dir = ['ltr', 'rtl'].includes(settings.direction) ? settings.direction : isRtl(everything) ? 'rtl' : 'ltr'

  return { basics, words, colors, nib: nib(colors.pen, colors.ink), categories, ads, ringed, links, line, dir, jobs: work.length }
}

// The short version of an ad with only its first `n` words left.
export function shorten(ad, n) {
  const parts = [ad.open, ad.facts, ad.text]
  if (n == null) return parts
  let left = n
  let done = false
  return parts.map((part) => {
    if (done || !part) return ''
    const list = tokens(part)
    if (list.length <= left) {
      left -= list.length
      return part
    }
    done = true
    if (left < 1) return '…'
    return `${trimEnd(list.slice(0, left))}…`
  })
}
export const length = (ad) => [ad.open, ad.facts, ad.text].reduce((n, p) => n + tokens(p).length, 0)
