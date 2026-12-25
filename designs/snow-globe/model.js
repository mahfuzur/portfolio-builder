// Turns a résumé into stops. A stop is one miniature in the globe and the words on its tag.
// A chapter with many entries has several stops: five buildings, five made objects or six boards at a time.
import { paragraphs, period, place, plainUrl } from '../../lib/format'
import { mix, contrast } from './colour'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'contact']
const LABELS = { about: 'About', work: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const COLORS = { room: '#22313f', snow: '#f4f8fb', wood: '#7a4e2d', brass: '#c9a24a', roof: '#b8403a', pine: '#2f5d4a' }
const HEX = /^#[0-9a-f]{6}$/i
const SIZE = { work: 5, projects: 5, skills: 6 }

// the first strong letter of a text decides which way it runs
export const isRtl = (text) => /^[^\p{L}]*[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}]/u.test(text)

export const hash = (text) => {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}

// The first sentence, set large, and whatever the summary says after it.
function opening(summary) {
  const all = paragraphs(summary)
  if (!all.length) return ['', []]
  const cut = all[0].match(/^[\s\S]*?[.!?…。！？؟]+(?=\s|$|[^\x00-\x7f])/)
  const first = (cut ? cut[0] : all[0]).trim()
  // too long to be set large: the whole text is ordinary text
  if (first.length > 190) return ['', all]
  const rest = cut ? all[0].slice(cut[0].length).trim() : ''
  return [first, [rest, ...all.slice(1)].filter(Boolean)]
}

const link = (url, text) => (url ? [{ href: url, text: text || plainUrl(url) }] : [])
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

function entriesOf({ basics, work, projects, skills, education, extras }) {
  const side = extras.sideProject
  return {
    work: work.map((w) => ({
      title: w.position || w.name,
      sub: w.position ? w.name : '',
      meta: period(w.startDate, w.endDate),
      paras: paragraphs(w.summary),
      points: w.highlights,
      links: link(w.url),
      // a job with no dates at all says nothing about being current
      now: Boolean(w.startDate && !w.endDate),
    })),
    projects: [
      ...projects.map((p) => ({
        title: p.name,
        meta: period(p.startDate, p.endDate),
        paras: paragraphs(p.description),
        points: p.highlights,
        tags: p.keywords,
        links: link(p.url),
      })),
      ...(side.name ? [{ title: side.name, meta: 'Side project', paras: paragraphs(side.description), links: link(side.url) }] : []),
    ],
    skills: skills.map((k) => ({ title: k.name, tags: k.keywords })),
    education: education.map((e) => ({
      title: [e.studyType, e.area].filter(Boolean).join(', ') || e.institution,
      sub: e.studyType || e.area ? e.institution : '',
      meta: period(e.startDate, e.endDate),
      links: link(e.url),
    })),
    contact: [
      basics.email && { title: 'Email', links: [{ href: `mailto:${basics.email}`, text: basics.email }] },
      basics.url && { title: 'Website', links: link(basics.url) },
      ...basics.profiles.filter((p) => p.url).map((p) => ({ title: p.network || 'Profile', links: link(p.url, p.username) })),
    ].filter(Boolean),
  }
}

// what a screen reader is told is standing in the globe
const SCENE = {
  about: () => 'a small house with one lit window among three pines',
  more: () => 'a garden gate standing open, with a bench beside the path',
  work: (n) => `a street with ${plural(n, 'small building', 'small buildings')}`,
  projects: (n) => `a workbench under an awning with ${plural(n, 'small made object', 'small made objects')} on it`,
  skills: (n) => `a signpost at a crossroads with ${plural(n, 'board', 'boards')}`,
  education: () => 'a schoolhouse with a bell and two bare trees',
  contact: () => 'a postbox under a lamp-post',
}
const NOUN = { work: 'Jobs', projects: 'Projects', skills: 'Skill groups' }

export function model(resume, settings) {
  const { basics, extras, interests } = resume
  const set = settings || {}
  const listed = Array.isArray(set.sections) ? [...new Set(set.sections)].filter((x) => SECTIONS.includes(x)) : []
  const order = listed.length ? listed : SECTIONS
  const word = (k) => (typeof set.labels?.[k] === 'string' && set.labels[k].trim()) || LABELS[k]
  const where = place(basics.location)
  const entries = entriesOf(resume)
  const fill = (e, i, k) => ({ sub: '', meta: '', paras: [], points: [], tags: [], links: [], ...e, n: i, seed: hash(`${k} ${e.title} ${i}`) })

  const [lead, rest] = opening(basics.summary)
  const outside = extras.outside || interests.map((x) => x.name + (x.keywords.length ? ` (${x.keywords.join(', ')})` : '')).join(', ')
  const notes = [
    { head: 'Why I do this', paras: paragraphs(extras.why) },
    { head: 'How I work', paras: paragraphs(extras.how) },
    { head: 'Away from work', paras: paragraphs(outside) },
    { head: 'What comes next', paras: paragraphs(extras.next) },
  ].filter((x) => x.paras.length)

  const about = []
  if (lead || rest.length || basics.label || where) about.push({ kind: 'about', title: basics.label || word('about'), where, lead, paras: rest })
  if (notes.length) about.push({ kind: 'more', title: about.length ? 'More about me' : word('about'), notes })

  const chapters = []
  for (const id of order) {
    let stops = []
    if (id === 'about') stops = about
    else if (entries[id].length) {
      const all = entries[id].map((e, i) => fill(e, i, id))
      const size = SIZE[id] || all.length
      for (let i = 0; i < all.length; i += size) {
        const part = all.slice(i, i + size)
        const stretch = part.length > 1 ? `${i + 1}–${i + part.length}` : `${i + 1}`
        stops.push({ kind: id, title: word(id), entries: part, where: id === 'contact' ? where : '', range: all.length > size ? `${NOUN[id]} ${stretch} of ${all.length}` : '' })
      }
    }
    if (stops.length) chapters.push({ id, word: word(id), stops })
  }
  // a résumé that is only a name still gets the house
  if (!chapters.length) chapters.push({ id: 'about', word: basics.name, stops: [{ kind: 'about', title: basics.name, where: '', lead: '', paras: [] }] })

  let at = 0
  for (const c of chapters) {
    c.first = at
    for (const s of c.stops) Object.assign(s, { chapter: c.id, index: at++, entries: s.entries || [], alt: SCENE[s.kind](s.entries?.length || 0) })
  }

  const colors = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(set.colors?.[k]) ? set.colors[k].toLowerCase() : v]))
  // words are snow on room and room on snow; the name is dark on brass
  if (contrast(colors.room, colors.snow) < 7) Object.assign(colors, { room: COLORS.room, snow: COLORS.snow })
  if (contrast(colors.brass, '#2a1c08') < 4.5) colors.brass = COLORS.brass

  const between = (v, lo, hi, d) => (Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v) : d)
  const long = [...basics.name].length
  return {
    name: basics.name,
    // the plaque widens, then steps down, then takes two lines
    size: long <= 16 ? 'short' : long <= 24 ? 'medium' : long <= 34 ? 'long' : 'double',
    chapters,
    stops: chapters.flatMap((c) => c.stops),
    rtl: isRtl(basics.name),
    colors,
    flakes: { wide: between(set.flakes?.wide, 50, 1200, 600), phone: between(set.flakes?.phone, 50, 600, 250) },
    hold: between(set.hold, 500, 3000, 1000),
    vars: {
      '--room': colors.room,
      '--snow': colors.snow,
      '--wood': colors.wood,
      '--brass': colors.brass,
      '--roof': colors.roof,
      '--night': mix(colors.room, '#060a0f', 0.45),
      '--wall': mix(colors.room, '#5f7f9a', 0.24),
      '--desk': mix(mix(colors.wood, colors.room, 0.62), '#0a0f15', 0.3),
      '--desk-lo': mix(mix(colors.wood, colors.room, 0.7), '#0a0f15', 0.62),
      '--quiet': mix(colors.room, colors.snow, 0.24),
      '--line': mix(colors.snow, colors.room, 0.18),
      '--shade': mix(colors.snow, colors.room, 0.07),
      '--brass-hi': mix(colors.brass, '#fff6d8', 0.55),
      '--brass-lo': mix(colors.brass, '#2a1c08', 0.45),
    },
  }
}
