// Turns a résumé into regions. A region has at most six slots, and each slot holds
// the entries that appear in the reading panel when its cube is set.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { pickColors } from './palette'

export const REGIONS = {
  about: { name: 'Meadow', title: 'About', short: 'About', landmark: 'The house', paint: 'grass' },
  experience: { name: 'Terraced hill', title: 'Experience', short: 'Work', landmark: 'The hill', paint: 'earth' },
  projects: { name: 'Workshop grove', title: 'Projects', short: 'Projects', landmark: 'The grove', paint: 'leaf' },
  skills: { name: 'Ore ridge', title: 'Skills', short: 'Skills', landmark: 'The ridge', paint: 'stone' },
  education: { name: 'Stone ring', title: 'Education', short: 'Studies', landmark: 'The ring', paint: 'stoneHi' },
  contact: { name: 'Harbour', title: 'Contact', short: 'Contact', landmark: 'The jetty', paint: 'water' },
}
export const ORDER = Object.keys(REGIONS)

const MAX = 6 // cubes in one landmark
const TERRACES = 8
const HUTS = 9
const VEINS = 12
const STONES = 8

const entry = (e) => ({ title: '', sub: '', when: '', url: '', text: [], points: [], tags: [], rows: [], links: [], ...e })

// n things into at most six groups, the first groups being the smallest
export function groups(list, max = MAX) {
  const count = Math.min(max, list.length)
  const out = []
  let at = 0
  for (let k = 0; k < count; k++) {
    const size = Math.floor((list.length - at) / (count - k))
    out.push(list.slice(at, at + size))
    at += size
  }
  return out
}

// one place in the landmark for each thing; when there are too many, the last place holds the rest
const share = (list, places) => (list.length > places ? [...list.slice(0, places - 1).map((x) => [x]), list.slice(places - 1)] : list.map((x) => [x]))

function about({ basics, work, extras }, hasContact, hasRidge) {
  const now = work[0] && [work[0].position, work[0].name].filter(Boolean).join(', ')
  const where = place(basics.location)
  const lines = [
    (basics.label || now || where) && entry({ title: basics.label || now || where, sub: basics.label || now ? where : '' }),
    ...paragraphs(basics.summary).map((t) => entry({ text: [t] })),
    ...paragraphs(extras.why).map((t, i) => entry({ title: i ? '' : 'Why I do this', text: [t] })),
    !hasRidge && extras.how && entry({ title: 'How I work', text: paragraphs(extras.how) }),
    !hasContact && extras.next && entry({ title: 'What I want next', text: paragraphs(extras.next) }),
  ].filter(Boolean)
  return groups(lines).map((entries) => ({ entries }))
}

function experience({ work }) {
  if (!work.length) return null
  const job = (w) =>
    entry({
      title: w.position || w.name,
      sub: w.position ? w.name : '',
      when: period(w.startDate, w.endDate),
      url: w.url,
      text: paragraphs(w.summary),
      points: w.highlights,
    })
  const single = work.length > TERRACES ? work.slice(0, TERRACES - 1) : work
  const older = work.slice(single.length)
  // terrace 0 is the newest, at the top of the hill
  const terraces = single.map((w) => [job(w)])
  if (older.length)
    terraces.push([
      entry({
        title: 'Before that',
        rows: older.map((w) => ({ title: [w.position, w.name].filter(Boolean).join(', '), when: period(w.startDate, w.endDate), text: w.summary, points: w.highlights })),
      }),
    ])
  const index = terraces.map((_, i) => i)
  const slots = groups(index).map((marks) => ({ marks: marks.map((t) => ({ terrace: t, arm: 0 })), entries: marks.flatMap((t) => terraces[t]) }))
  // with only a few jobs, what was achieved in each gets a second marker of its own
  if (terraces.length <= 3) {
    for (let t = terraces.length - 1; t >= 0; t--) {
      const e = terraces[t][0]
      if (!e.points.length || !(e.text.length || e.when)) continue
      const points = e.points
      slots[t].entries = [entry({ ...e, points: [] })]
      slots.splice(t + 1, 0, { marks: [{ terrace: t, arm: 1 }], entries: [entry({ title: `At ${single[t].name}`, points })], of: t })
      // the splice moved nothing before t, so earlier terraces keep their index
    }
  }
  return { slots, terraces: terraces.length }
}

function projects({ projects: list }) {
  if (!list.length) return null
  const huts = list.length > HUTS ? list.slice(0, HUTS) : list
  const rest = list.slice(huts.length)
  const slots = groups(huts.map((_, i) => i)).map((hs) => ({
    huts: hs,
    entries: hs.map((i) => {
      const p = huts[i]
      return entry({ title: p.name, when: period(p.startDate, p.endDate), url: p.url, text: paragraphs(p.description), points: p.highlights, tags: p.keywords })
    }),
  }))
  if (rest.length) {
    // the signpost at the edge of the grove
    slots[slots.length - 1].entries.push(
      entry({ title: 'More projects', rows: rest.map((p) => ({ title: p.name, when: period(p.startDate, p.endDate), url: p.url, text: p.description, points: p.highlights })) })
    )
  }
  return { slots, huts: huts.length, more: rest.length }
}

function skills({ skills: list, extras }) {
  if (!list.length) return null
  const how = extras.how && entry({ title: 'How I work', text: paragraphs(extras.how) })
  const places = share(list, VEINS)
  const slots = groups(places.map((_, i) => i), how ? MAX - 1 : MAX).map((veins) => ({
    veins,
    entries: veins.flatMap((i) => places[i]).map((k) => entry({ title: k.name, tags: k.keywords })),
  }))
  if (how) slots.push({ veins: [], cairn: true, entries: [how] })
  return { slots, veins: places.length }
}

function education({ education: list }) {
  if (!list.length) return null
  const places = share(list, STONES)
  const slots = groups(places.map((_, i) => i)).map((stones) => ({
    stones,
    entries: stones.flatMap((i) => places[i]).map((e) => {
      const what = [e.studyType, e.area].filter(Boolean).join(', ')
      return entry({ title: what || e.institution, sub: what ? e.institution : '', when: period(e.startDate, e.endDate), url: e.url })
    }),
  }))
  return { slots, stones: places.length }
}

function contact({ basics, extras }) {
  const links = [
    basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.filter((p) => p.url).map((p) => ({ name: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)
  if (!links.length) return null
  const slots = [{ lamp: true, entries: [entry({ title: 'Where to find me', links })] }]
  if (extras.next) slots.push({ plank: true, entries: [entry({ title: 'What I want next', text: paragraphs(extras.next) })] })
  return { slots }
}

// Small things to dig up: interests, life outside work, a side project. At most three in a region.
function buried({ interests, extras }, count) {
  const side = extras.sideProject
  const finds = [
    (side.name || side.description) && entry({ title: side.name || 'A side project', sub: side.name ? 'A side project' : '', url: side.url, text: paragraphs(side.description) }),
    extras.outside && entry({ title: 'Away from work', text: paragraphs(extras.outside) }),
  ].filter(Boolean)
  const room = Math.max(1, count * 3 - finds.length)
  groups(interests, Math.min(room, 12)).forEach((g) =>
    finds.push(g.length === 1 ? entry({ title: g[0].name, sub: 'An interest', tags: g[0].keywords }) : entry({ title: 'Interests', tags: g.map((i) => i.name) }))
  )
  return finds
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/g
const LETTER = /\p{L}/gu
export const isRtl = (t) => (String(t).match(RTL) || []).length > (String(t).match(LETTER) || []).length / 2

// the first sentence, for the signboard
export function firstSentence(text, limit = 120) {
  const p = paragraphs(text)[0] || ''
  const s = (p.match(/^.*?[.!?。！？؟](?=\s|$)/su) || [p])[0].trim()
  if (s.length <= limit) return s
  const cut = s.slice(0, limit)
  return (cut.includes(' ') ? cut.replace(/\s+\S*$/, '') : cut) + '…'
}

// what fits on a painted board: no endless words, those are for the panel
const plain = (t) => t && t.split(/\s+/).every((w) => w.length <= 24)

export function makeModel(resume, settings) {
  const { basics } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => REGIONS[k]) : ORDER
  const use = wanted.length ? wanted : ORDER
  const con = use.includes('contact') ? contact(resume) : null
  const ore = use.includes('skills') ? skills(resume) : null
  const made = {
    about: { slots: about(resume, Boolean(con), Boolean(ore)) },
    experience: experience(resume),
    projects: projects(resume),
    skills: ore,
    education: education(resume),
    contact: con,
  }
  const regions = ORDER.filter((id) => id === 'about' || (use.includes(id) && made[id])).map((id) => ({
    id,
    ...REGIONS[id],
    ...made[id],
    slots: id === 'about' && !use.includes('about') ? [] : made[id].slots,
    finds: [],
  }))
  if (settings?.buried !== false) buried(resume, regions.length).forEach((f, i) => regions[i % regions.length].finds.push(f))
  return {
    name: basics.name,
    label: basics.label,
    where: place(basics.location),
    // letters in the longest piece of the name, to size it by
    longest: Math.max(...basics.name.split(/\s+|(?<=-)/).map((w) => w.length)),
    line: [firstSentence(basics.summary), firstSentence(basics.label, 80)].find(plain) || '',
    regions,
    finds: regions.reduce((n, r) => n + r.finds.length, 0),
    colors: pickColors(settings?.colors),
    rtl: isRtl(`${basics.name} ${basics.summary}`),
  }
}
