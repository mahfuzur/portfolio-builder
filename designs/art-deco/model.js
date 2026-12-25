// Turns a résumé into a programme: an ordered list of scenes. A part with nothing in it has no scene.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

export const COLORS = {
  background: '#0e0d0c',
  line: '#c9a24a',
  pale: '#ead9a6',
  panel: '#0f3b34',
  text: '#f3ecdc',
  shadow: '#7d6229',
}
const SECTIONS = ['about', 'education', 'experience', 'projects', 'skills', 'contact']
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const ACTS = 5 // acts at most
const PER_ACT = 3 // jobs to an act once there are more jobs than acts
const WORDS = 90 // to a paragraph
const COUNT = ['One', 'Two', 'Three', 'Four', 'Five']
export const ROMAN = ['I', 'II', 'III', 'IV', 'V']

export function palette(settings) {
  const given = settings?.colors || {}
  return Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(given[k]) ? given[k] : v]))
}

// Ninety words at most, ending on a whole sentence when one ends late enough.
export function cap(text) {
  const words = String(text || '').trim().split(/\s+/)
  if (words.length <= WORDS) return words.join(' ')
  const cut = words.slice(0, WORDS).join(' ')
  const end = Math.max(...['. ', '! ', '? ', '。'].map((m) => cut.lastIndexOf(m)))
  return end > cut.length * 0.6 ? cut.slice(0, end + 1) : `${cut.replace(/[\s,;:.–-]+$/, '')}…`
}
const capped = (text) => paragraphs(text).map(cap)

// The first sentence, and what is left. A sentence too long for a title card stays with the rest.
function opening(text) {
  const all = paragraphs(text)
  if (!all.length) return ['', []]
  const m = all[0].match(/^[\s\S]*?[.!?。！？]+(?=\s|$)/)
  const first = (m ? m[0] : all[0]).trim()
  if (first.length > 190) return ['', all.map(cap)]
  const left = all[0].slice(first.length).trim()
  return [first, [left, ...all.slice(1)].filter(Boolean).map(cap)]
}

// The years a group of jobs covers.
function span(jobs) {
  const starts = jobs.map((j) => year(j.startDate)).filter(Boolean).sort()
  const dated = jobs.filter((j) => j.startDate || j.endDate)
  if (!dated.length) return ''
  const ends = dated.map((j) => year(j.endDate)).filter(Boolean).sort()
  const now = dated.some((j) => j.startDate && !j.endDate)
  return period(starts[0] || ends[0], now ? '' : ends[ends.length - 1] || starts[starts.length - 1])
}

const job = (w) => ({
  title: w.position || w.name,
  house: w.position ? w.name : '',
  url: w.url,
  years: period(w.startDate, w.endDate),
  text: capped(w.summary),
  points: w.highlights.map(cap),
})

function acts(work, newestFirst) {
  const jobs = work.filter((w) => w.position || w.name)
  const single = jobs.length <= ACTS
  // newest first here; the newest act is always a full one
  const size = single ? 1 : PER_ACT
  const groups = []
  for (let i = 0; i < jobs.length && groups.length < ACTS; i += size) groups.push(jobs.slice(i, i + size))
  const earlier = jobs.slice(ACTS * size)
  const turn = (list) => (newestFirst ? list : [...list].reverse())
  return turn(groups).map((g, i, all) => {
    const oldest = newestFirst ? i === all.length - 1 : i === 0
    return {
      id: `act-${i + 1}`,
      kind: 'act',
      act: i,
      mark: ROMAN[i],
      label: `Act ${COUNT[i]}`,
      years: span(g),
      about: g.length === 1 ? job(g[0]).title : '',
      jobs: turn(g).map(job),
      earlier: oldest && earlier.length ? { years: span(earlier), jobs: turn(earlier).map(job), first: !newestFirst } : null,
    }
  })
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const on = (k) => wanted.includes(k)

  const [sentence, rest] = on('about') ? opening(basics.summary) : ['', []]
  const training = on('education')
    ? education
        .map((e) => ({
          course: [e.studyType, e.area].filter(Boolean).join(', '),
          place: e.institution,
          url: e.url,
          years: period(e.startDate, e.endDate),
        }))
        .filter((e) => e.course || e.place)
    : []

  const scenes = [
    {
      id: 'prologue',
      kind: 'prologue',
      label: 'Prologue',
      name: basics.name,
      role: basics.label,
      where: place(basics.location),
      sentence,
      account: on('about') ? [...rest, ...capped(extras.why)] : [],
      training,
    },
  ]
  if (on('experience')) scenes.push(...acts(work, settings?.order === 'newest'))

  const side = extras.sideProject?.name
    ? { name: extras.sideProject.name, line: cap(extras.sideProject.description), url: extras.sideProject.url, years: '' }
    : null
  const pieces = projects
    .filter((p) => p.name || p.description)
    .map((p) => ({ name: p.name || cap(p.description), line: p.name ? cap(p.description) : '', url: p.url, years: period(p.startDate, p.endDate) }))
  const outside = capped(extras.outside)
  if (on('projects') && (pieces.length || side)) {
    scenes.push({
      id: 'interlude',
      kind: 'interlude',
      label: 'Interlude',
      // with no projects the side project takes the stage itself
      pieces: pieces.length ? pieces : [side],
      side: pieces.length ? side : null,
      outside,
    })
  } else if (on('about')) scenes[0].account.push(...outside)

  const cast = skills.filter((k) => k.name)
  const how = capped(extras.how)
  if (on('skills') && cast.length) scenes.push({ id: 'company', kind: 'company', label: 'The Company', cast, how })
  else if (on('about')) scenes[0].account.push(...how)

  const finale = {
    id: 'finale',
    kind: 'finale',
    label: 'Finale',
    next: capped(extras.next),
    links: [
      basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
      basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
      ...basics.profiles
        .filter((p) => p.url)
        .map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
    ].filter(Boolean),
  }
  if (on('contact') && (finale.next.length || finale.links.length)) scenes.push(finale)
  return scenes
}

// How a title in this script should be set: capitals, or weight and spacing, or weight alone.
export function script(text) {
  const t = String(text || '')
  if (/[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Devanagari}\p{Script=Bengali}]/u.test(t)) return 'joined'
  if (/\p{L}/u.test(t) && !/[\p{Lu}\p{Ll}]/u.test(t)) return 'uncased'
  return undefined
}
