// Turns a résumé into sections. A section is one model; its parts are listed in the order
// they are pressed in, and each part carries the lines the leaflet prints for it.
import { paragraphs, period, place, plainUrl, year } from '../../lib/format'
import { pickColors } from './colors'
import { shapesFor } from './shapes'

export const STOREYS = 12
export const DECK = 10
const COURSES = 6

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`
const INFO = {
  about: { title: 'About', thing: 'house', blurb: (n) => (n === 1 ? 'A small house, in one brick' : `A small house of ${count(n, 'brick', 'bricks')}`) },
  experience: { title: 'Experience', thing: 'tower', blurb: (n) => (n === 1 ? 'A hut of one storey' : `A tower of ${n} storeys`) },
  projects: { title: 'Projects', thing: 'bridge', blurb: (n) => `A bridge of ${count(n, 'span', 'spans')}` },
  skills: { title: 'Skills', thing: 'wall', blurb: (n) => `A striped wall of ${count(n, 'brick', 'bricks')}` },
  education: { title: 'Education', thing: 'arch', blurb: (n) => `An arch, ${count(n, 'course', 'courses')} high` },
  contact: { title: 'Contact', thing: 'letterbox', blurb: (n) => (n === 1 ? 'A letterbox, in one brick' : `A letterbox of ${count(n, 'brick', 'bricks')}`) },
}
export const ORDER = Object.keys(INFO)

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
export const isRtl = (t) => (String(t).match(RTL) || []).length > (String(t).match(/\p{L}/gu) || []).length / 2

const entry = (e) => ({ title: '', sub: '', when: '', url: '', text: [], points: [], tags: [], links: [], ...e })
const part = (entries, more) => ({ entries: [entries].flat(), mark: '', group: '', heading: '', ...more })

// "One. Two. Three" -> ["One.", "Two. Three"]
function firstSentence(text) {
  const m = text.match(/^[\s\S]*?[.!?。！？؟](?=\s|$|[^\x00-\x7f])/)
  const first = m ? m[0] : text
  return [first.trim(), text.slice(first.length).trim()]
}

function about({ extras, interests }, rest, nextToo) {
  const likes = interests.map((i) => i.name)
  const last = [
    (extras.outside || likes.length) && entry({ title: 'Outside work', text: paragraphs(extras.outside), tags: likes }),
    nextToo && extras.next && entry({ title: 'What I want next', text: paragraphs(extras.next) }),
  ].filter(Boolean)
  return [
    rest.length && part(entry({ title: 'Who I am', text: rest })),
    extras.why && part(entry({ title: 'Why I do this', text: paragraphs(extras.why) })),
    extras.how && part(entry({ title: 'How I work', text: paragraphs(extras.how) })),
    last.length && part(last),
  ].filter(Boolean)
}

function experience({ work }) {
  const job = (w) =>
    entry({
      title: w.position || w.name,
      sub: w.position ? w.name : '',
      when: period(w.startDate, w.endDate),
      url: w.url,
      text: paragraphs(w.summary),
      points: w.highlights,
    })
  const oldestFirst = [...work].reverse()
  const early = oldestFirst.length > STOREYS ? oldestFirst.length - STOREYS + 1 : 0
  return [
    ...(early ? [part(oldestFirst.slice(0, early).reverse().map(job), { mark: 'earlier', heading: 'Earlier', tall: true })] : []),
    ...oldestFirst.slice(early).map((w) => part(job(w), { mark: period(w.startDate, w.endDate) })),
  ]
}

function projects({ projects: list, extras }) {
  const spans = list.map((p) =>
    entry({
      title: p.name,
      when: period(p.startDate, p.endDate),
      url: p.url,
      text: paragraphs(p.description),
      points: p.highlights,
      tags: p.keywords,
    })
  )
  const side = extras.sideProject
  if (side?.name) spans.push(entry({ title: side.name, sub: 'Side project', url: side.url, text: paragraphs(side.description) }))
  const most = DECK * 2
  const out = spans.slice(0, spans.length > most ? most - 1 : most).map((e) => part(e))
  if (spans.length > most) out.push(part(spans.slice(most - 1), { heading: 'And more' }))
  return out.map((p, i) => ({ ...p, mark: String(i + 1) }))
}

function skills({ skills: groups }) {
  const PER = 6 // bricks in one course at most
  const ROWS = 12
  const chunk = (list, n) => list.reduce((out, x, i) => (i % n ? out[out.length - 1].push(x) : out.push([x]), out), [])
  const all = groups.map((g) => ({ name: g.name, items: g.keywords }))
  const kept = all.length > 24 ? [...all.slice(0, 23), { name: '', items: all.slice(23).flatMap((g) => [g.name, ...g.items]) }] : all
  // with very many skills a brick stands for two or more of them
  let size = 1
  const rows = () => kept.reduce((n, g) => n + Math.max(1, Math.ceil(g.items.length / size / PER)), 0)
  const least = Math.max(ROWS, kept.length)
  while (rows() > least) size++
  return kept.flatMap((g, band) => {
    if (!g.items.length) return [part(entry({ title: g.name }), { mark: g.name, band })]
    return chunk(g.items, size).map((names) =>
      part(
        names.map((title) => entry({ title })),
        { mark: names.length === 1 ? names[0] : '', group: g.name, band }
      )
    )
  })
}

function education({ education: list }) {
  const school = (e) => {
    const what = [e.studyType, e.area].filter(Boolean).join(', ')
    return entry({ title: what || e.institution, sub: what ? e.institution : '', when: period(e.startDate, e.endDate || e.startDate), url: e.url })
  }
  const oldestFirst = [...list].reverse()
  const early = oldestFirst.length > COURSES ? oldestFirst.length - COURSES + 1 : 0
  return [
    ...(early ? [part(oldestFirst.slice(0, early).reverse().map(school), { mark: 'earlier', heading: 'Earlier' })] : []),
    ...oldestFirst.slice(early).map((e) => part(school(e), { mark: year(e.endDate || e.startDate) })),
  ]
}

function contact({ basics, extras }) {
  const links = basics.profiles
    .filter((p) => p.url || p.username)
    .map((p) => ({ label: p.network || 'Profile', text: p.username || plainUrl(p.url), href: p.url }))
  const ways = [
    basics.email && part(entry({ title: 'Email', links: [{ label: '', text: basics.email, href: `mailto:${basics.email}` }] })),
    basics.url && part(entry({ title: 'Website', links: [{ label: '', text: plainUrl(basics.url), href: basics.url }] })),
    links.length && part(entry({ title: 'Elsewhere', links })),
  ].filter(Boolean)
  if (!ways.length) return []
  return [extras.next && part(entry({ title: 'What I want next', text: paragraphs(extras.next) })), ...ways].filter(Boolean)
}

export function makeModel(resume, settings) {
  const { basics } = resume
  const colors = pickColors(settings)
  const wanted = Array.isArray(settings?.sections) ? ORDER.filter((k) => settings.sections.includes(k)) : ORDER
  const [first, ...others] = paragraphs(basics.summary)
  const [line, more] = firstSentence(first || '')
  const hasContact = wanted.includes('contact') && contact(resume).length > 0
  const makers = { about: () => about(resume, [more, ...others].filter(Boolean), !hasContact), experience: () => experience(resume), projects: () => projects(resume), skills: () => skills(resume), education: () => education(resume), contact: () => contact(resume) }
  const rtl = isRtl(basics.name)
  const sections = wanted
    .map((key) => ({ key, parts: makers[key]() }))
    .filter((x) => x.parts.length)
    .map(({ key, parts }, i) => {
      const shapes = shapesFor(key, parts, rtl)
      return {
        key,
        number: i + 1,
        title: INFO[key].title,
        thing: INFO[key].thing,
        blurb: INFO[key].blurb(parts.length),
        newestOnTop: key === 'experience' || key === 'education',
        parts: parts.map((p, n) => ({ ...p, number: n + 1, shapes: shapes[n].shapes, color: shapes[n].color })),
      }
    })
  return {
    name: basics.name,
    label: basics.label,
    place: place(basics.location),
    line,
    email: basics.email,
    rtl,
    colors,
    sections,
    start: settings?.start === 'built' ? 'built' : 'loose',
  }
}
