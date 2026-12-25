// Turns a résumé into the series: which prints there are, and what each one has to say, step by step.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six']
const SECTIONS = {
  about: ['About', 'The bridge at dawn'],
  experience: ['Experience', 'Travellers at noon'],
  projects: ['Projects', 'Market day by the bridge'],
  skills: ['Skills', 'The bridge in rain'],
  education: ['Education', 'The bridge under snow'],
  contact: ['Contact', 'The bridge by moonlight'],
}
const FULL = 20 // items with a step of their own; the rest share the last one
const WORDS = 80
const LETTERS = 500 // the same limit for scripts that put no spaces between words
const WIDE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u

const words = (t) => t.split(/\s+/).filter(Boolean).length
const size = (t) => [...t].reduce((n, c) => n + (WIDE.test(c) ? 2.6 : 1), 0)
const fits = (t) => words(t) <= WORDS && size(t) <= LETTERS

// a paragraph too long for the panel, cut at the ends of its sentences, or between words when a sentence is that long
function cutUp(text) {
  if (fits(text)) return [text]
  const out = []
  let line = ''
  const take = (bit) => {
    if (line && !fits(line + bit)) {
      out.push(line.trim())
      line = bit
    } else line += bit
  }
  for (const s of text.match(/[^.!?。！？؟।]+(?:[.!?。！？؟।]+["'”’»)]*|$)\s*/g) || [text]) {
    if (fits(s)) take(s)
    else for (const w of s.match(/\S{1,150}\s*/gu) || []) take(w)
  }
  if (line.trim()) out.push(line.trim())
  return out
}

// One item becomes one step, or a few when there is more to say than the panel holds.
function steps(item) {
  const bits = [
    ...(item.text || []).flatMap(cutUp).map((t) => ({ t })),
    ...(item.points || []).flatMap(cutUp).map((t) => ({ t, point: true })),
  ]
  const pages = [[]]
  let used = ''
  for (const b of bits) {
    if (used && !fits(`${used} ${b.t}`)) {
      pages.push([])
      used = ''
    }
    pages[pages.length - 1].push(b)
    used += ` ${b.t}`
  }
  return pages.map((body, i) => ({
    title: item.title,
    meta: item.meta,
    when: item.when,
    lead: item.lead && i === 0,
    more: i > 0,
    body,
    // what closes an item belongs on its last page
    tail: i === pages.length - 1 ? item.tail : undefined,
    link: i === pages.length - 1 ? item.link : undefined,
  }))
}

const groups = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n))

// Skill groups stand side by side, three columns to a step. A long group takes two or three of them, and one longer
// than that goes on in the next step. Skills that are only names are put together in a list of their own.
const TALL = 7
function racks(skills) {
  const loose = skills.filter((k) => !k.keywords.length).map((k) => k.name)
  const all = [...skills.filter((k) => k.keywords.length), ...(loose.length ? [{ name: '', keywords: loose }] : [])]
  const cut = all.flatMap((g) => groups(g.keywords, TALL * 3).map((keywords, i) => ({ name: g.name, more: i > 0, keywords, wide: Math.ceil(keywords.length / TALL) })))
  const out = []
  let room = 0
  for (const g of cut) {
    if (g.wide > room) {
      out.push([])
      room = 3
    }
    out[out.length - 1].push(g)
    room -= g.wide
  }
  return out
}

const link = (url, text) => (url ? { href: url, text: text || plainUrl(url) } : undefined)

function listed(items) {
  const out = items.slice(0, FULL).flatMap((item, i) => steps(item).map((s) => ({ ...s, item: i })))
  const rest = items.slice(FULL)
  if (rest.length) out.push({ title: 'And before that', rows: rest.map((r) => ({ name: r.title, note: [r.meta, r.when].filter(Boolean).join(', '), link: r.link })), item: FULL })
  return out
}

// up to four characters: the first letter of each word of the name, or a short name whole where words are not spaced
export function initials(name) {
  const cut = (t) => (Intl.Segmenter ? [...new Intl.Segmenter().segment(t)].map((x) => x.segment) : [...t]).filter((c) => /[\p{L}\p{N}]/u.test(c))
  const parts = name.split(/[\s\-‐·・.]+/).map(cut).filter((p) => p.length)
  if (parts.length === 1 && /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(name)) return parts[0].slice(0, 4)
  return parts.slice(0, 4).map((p) => p[0].toLocaleUpperCase())
}

// how long a text runs, in ems, near enough to fit a name into its panel before any script has run
export const run = (t) => [...t].reduce((n, c) => n + (WIDE.test(c) ? 1.04 : /[mwMW@]/.test(c) ? 0.94 : /[iljtfr.,' ’-]/.test(c) ? 0.4 : /\p{Lu}/u.test(c) ? 0.72 : /\p{M}/u.test(c) ? 0 : /[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(c) ? 0.47 : 0.585), 0)

// a long name goes down two columns, broken where the halves come out most even
export function columns(name) {
  if (run(name) <= 11.5) return [name]
  const parts = name.match(/[^\s-]+-?|\s+/g).filter((p) => p.trim())
  let best = [name]
  let most = run(name)
  let at = ''
  for (let i = 0; i < parts.length - 1; i++) {
    at += (at && !at.endsWith('-') ? ' ' : '') + parts[i]
    const rest = parts.slice(i + 1).reduce((a, p) => a + (a && !a.endsWith('-') ? ' ' : '') + p, '')
    const m = Math.max(run(at), run(rest))
    if (m < most) [best, most] = [[at, rest], m]
  }
  return best
}

const count = (text, re) => (text.match(re) || []).length

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const side = extras.sideProject || {}
  const where = place(basics.location)

  const summary = paragraphs(basics.summary)
  const about = [
    (summary.length > 0 || basics.label || where) && { title: basics.label || where, meta: basics.label ? where : '', text: summary, lead: true },
    extras.why && { title: 'Why this work', text: paragraphs(extras.why) },
    extras.how && { title: 'How I work', text: paragraphs(extras.how) },
    (extras.outside || interests.length > 0) && { title: 'Away from work', text: paragraphs(extras.outside), tail: interests.map((i) => i.name).filter(Boolean).join(', ') },
    extras.next && { title: 'What comes next', text: paragraphs(extras.next) },
  ].filter(Boolean)

  const jobs = work.map((w) => ({
    title: w.position || w.name,
    meta: w.position ? w.name : '',
    when: period(w.startDate, w.endDate),
    text: paragraphs(w.summary),
    points: w.highlights,
    link: link(w.url),
  }))
  const made = projects.map((p) => ({
    title: p.name,
    when: period(p.startDate, p.endDate),
    text: paragraphs(p.description),
    points: p.highlights,
    tail: p.keywords.join(', '),
    link: link(p.url),
  }))
  if (side.name) made.push({ title: side.name, meta: 'Side project', text: paragraphs(side.description), link: link(side.url) })

  const known = skills.filter((k) => k.name || k.keywords.length)
  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
  const schools = education.map((e) => ({ year: period(e.startDate, e.endDate), name: degree(e) || e.institution, note: degree(e) ? e.institution : '', link: link(e.url) }))
  const links = [
    basics.email && { kind: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { kind: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.filter((p) => p.url).map((p) => ({ kind: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const all = {
    about: listed(about),
    experience: listed(jobs),
    projects: listed(made),
    skills: racks(known).map((g) => ({ columns: g })),
    education: groups(schools, 4).map((g) => ({ years: g })),
    contact: groups(links, 6).map((g) => ({ links: g })),
  }

  const wanted = Array.isArray(settings?.sections) ? settings.sections : Object.keys(SECTIONS)
  const keys = ['about', ...new Set(wanted)].filter((k, i) => SECTIONS[k] && (i === 0 || (k !== 'about' && all[k].length)))
  const views = keys.map((key, i) => {
    const own = settings?.titles?.[key]
    const title = typeof own === 'string' && own.trim() ? own.trim() : SECTIONS[key][1]
    return { key, section: SECTIONS[key][0], title, number: `view ${NUMBERS[i + 1]} of ${NUMBERS[keys.length]}`, steps: all[key], count: key === 'projects' ? made.length : all[key].length }
  })

  const said = [basics.name, basics.label, basics.summary, ...work.flatMap((w) => [w.name, w.position, w.summary]), ...projects.flatMap((p) => [p.name, p.description])].join(' ')
  const rtl = count(said, /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/gu) > count(said, /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Han}]/gu)

  const own = typeof settings?.seal === 'string' ? [...settings.seal.trim()].slice(0, 4) : []
  // hardly a word in any view: on a phone the pictures may then have the room
  const brief = views.every((v) => v.steps.every((x) => spoken(x).length < 90))
  return { name: basics.name, views, rtl, brief, seal: own.length ? own : initials(basics.name) }
}

// a step as one plain sentence run, for the screen reader
export function spoken(step) {
  if (!step) return ''
  const list = (rows, f) => rows.map(f).filter(Boolean).join('. ')
  return [
    step.title,
    step.meta,
    step.when,
    step.body?.map((b) => b.t).join(' '),
    step.tail,
    step.rows && list(step.rows, (r) => [r.name, r.note].filter(Boolean).join(', ')),
    step.columns && list(step.columns, (g) => [g.name, g.keywords.join(', ')].filter(Boolean).join(': ')),
    step.years && list(step.years, (r) => [r.year, r.name, r.note].filter(Boolean).join(', ')),
    step.links && list(step.links, (l) => `${l.kind}: ${l.text}`),
  ]
    .filter(Boolean)
    .join('. ')
}
