// Turns a résumé into a building: which rooms there are, what number each has, and where its key hangs.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'contact']
const RACK = 24 // keys on the rack; older ones go in the drawer
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
const LATIN = /^[\p{Script=Latin}\p{M}\p{P}\p{Zs}]+$/u

const join = (...parts) => parts.filter(Boolean).join(', ')
const two = (n) => String(n).padStart(2, '0')
// 0 -> "", 1 -> "a", 27 -> "aa"
const letters = (n) => (n > 0 ? letters(Math.floor((n - 1) / 26)) + String.fromCharCode(97 + ((n - 1) % 26)) : '')

// a date as a count of months; a year alone means its January, or its December at the end of a period
const month = (date, last) => {
  if (!date) return null
  const [y, m] = date.split('-').map(Number)
  return y * 12 + (m ? m - 1 : last ? 11 : 0)
}

// whether a text has a name in it, as whole words
function names(text, name) {
  const needle = name.trim().toLowerCase()
  if (needle.length < 4) return false
  const hay = text.toLowerCase()
  const inside = /[\p{L}\p{N}]/u
  for (let at = hay.indexOf(needle); at >= 0; at = hay.indexOf(needle, at + 1)) {
    if (!inside.test(hay[at - 1] || ' ') && !inside.test(hay[at + needle.length] || ' ')) return true
  }
  return false
}

// The job a project's number repeats: the one the owner chose in the settings, else one that names the project
// or is named by it, else the job it shares most months with.
function jobOf(project, jobs, chosen) {
  const said = chosen[project.name]
  if (said === null || said === '') return null
  if (typeof said === 'string') {
    const hit = jobs.find((j) => j.name === said)
    if (hit) return { job: hit, by: 'name' }
  }
  const about = [project.name, project.description, ...project.highlights].join('\n')
  const named = jobs.find((j) => names([j.summary, ...j.highlights].join('\n'), project.name) || names(about, j.name))
  if (named) return { job: named, by: 'name' }
  const from = month(project.startDate)
  if (from === null) return null
  const to = month(project.endDate, true) ?? from + 11
  let best = null
  let most = 0
  for (const j of jobs) {
    const a = month(j.startDate)
    if (a === null) continue
    const shared = Math.min(to, month(j.endDate, true) ?? Infinity) - Math.max(from, a) + 1
    if (shared > most) {
      most = shared
      best = j
    }
  }
  return best && { job: best, by: 'years' }
}

// the first sentence, for the remarks column
const sentence = (text) => (paragraphs(text)[0] || '').replace(/\s+/g, ' ').match(/^.+?[.!?。！？](?=\s|$)|^.+$/)?.[0] || ''

// The largest letters, in percent of the page's width, that set a name on one ruled line, or on two when one
// would make them small.
function fit(text, letter, most, enough) {
  const one = 98 / ([...text].length * letter)
  if (one >= enough) return Math.min(most, one)
  const parts = text.split(/\s+/).flatMap((w, i) => w.split(/(?<=-)/).map((t, k) => ({ len: [...t].length * letter, gap: i && !k ? letter * 0.7 : 0 })))
  for (let size = most; size > 6; size -= 0.5) {
    let rows = 1
    let x = 0
    for (const p of parts) {
      if (x && x + (p.gap + p.len) * size > 98) {
        rows++
        x = 0
      }
      x += (x ? p.gap : 0) * size + p.len * size
      if (p.len * size > 98) rows = 99
    }
    if (rows <= 2) return size
  }
  return 6
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const asked = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const show = (k) => asked.includes(k)
  const chosen = settings?.rooms && typeof settings.rooms === 'object' && !Array.isArray(settings.rooms) ? settings.rooms : {}

  // first floor: 101 is the oldest job
  const jobs = (show('work') ? work : []).map((w, i, all) => {
    const nn = two(all.length - i)
    const title = w.position || w.name
    const sub = w.position ? w.name : ''
    return {
      kind: 'work',
      floor: 1,
      nn,
      no: `1${nn}`,
      title,
      sub,
      slip: w.name,
      when: period(w.startDate, w.endDate),
      text: paragraphs(w.summary),
      points: w.highlights,
      tags: [],
      url: w.url,
      since: month(w.startDate),
      raw: w,
      up: [],
    }
  })

  // second floor: a project takes the last digits of its job, and the next one from that job gets a letter
  const things = show('projects') ? projects.map((p) => ({ ...p })) : []
  if (show('projects') && extras.sideProject.name)
    things.push({ ...extras.sideProject, highlights: [], keywords: [], startDate: '', endDate: '', side: true })
  const upstairs = things.map((p) => {
    const from = jobOf(p, jobs.map((j) => j.raw), chosen)
    return {
      kind: 'project',
      floor: 2,
      title: p.name,
      sub: p.side ? 'Side project' : '',
      slip: p.name,
      when: period(p.startDate, p.endDate),
      text: paragraphs(p.description),
      points: p.highlights,
      tags: p.keywords,
      url: p.url,
      since: month(p.startDate),
      by: from?.by,
      job: from ? jobs.find((j) => j.raw === from.job) : null,
      up: [],
    }
  })
  const used = {}
  let free = Math.max(50, jobs.length + 1)
  for (const r of [...upstairs].reverse()) {
    if (r.job) {
      const n = used[r.job.nn] || 0
      used[r.job.nn] = n + 1
      r.no = `2${r.job.nn}${letters(n)}`
      r.nn = r.job.nn
      r.nth = n
      r.job.up.push(r)
    } else {
      r.nn = two(free++)
      r.nth = 0
      r.no = `2${r.nn}`
    }
  }
  upstairs.sort((a, b) => Number(b.nn) - Number(a.nn) || b.nth - a.nth)

  const degree = (e) => join(e.studyType, e.area)
  const ground = []
  const schools = show('education') ? education : []
  if (schools.length)
    ground.push({
      kind: 'study',
      floor: 0,
      no: '001',
      title: schools.length === 1 ? degree(schools[0]) || schools[0].institution : 'Education',
      sub: schools.length === 1 && degree(schools[0]) ? schools[0].institution : '',
      when: schools.length === 1 ? period(schools[0].startDate, schools[0].endDate) : '',
      url: schools.length === 1 ? schools[0].url : '',
      slip: 'Education',
      list:
        schools.length === 1
          ? []
          : schools.map((e) => ({ title: degree(e) || e.institution, sub: degree(e) ? e.institution : '', when: period(e.startDate, e.endDate), url: e.url })),
      text: [],
      points: [],
      tags: [],
      up: [],
    })
  const groups = show('skills') ? skills : []
  if (groups.length) ground.push({ kind: 'luggage', floor: 0, no: '', title: 'Skills', sub: '', slip: 'Skills', when: '', groups, text: [], points: [], tags: [], up: [] })

  // the order a visitor would walk the building in
  const building = [...ground, ...[...jobs].reverse(), ...[...upstairs].reverse()]
  building.forEach((r, i) => {
    r.id = r.kind === 'luggage' ? 'luggage' : `room-${r.no}`
    r.name = r.kind === 'luggage' ? 'Luggage room' : `Room ${r.no}`
    r.label = `${r.name}: ${r.kind === 'luggage' ? 'skills' : join(r.title, r.sub)}`
    r.along = building.length > 1 ? i / (building.length - 1) : 0.6
  })

  // the rack, newest first from the lamp; the oldest keys leave it when there are too many
  const hung = { work: [...jobs], project: [...upstairs] }
  const drawer = []
  while (hung.work.length + hung.project.length + ground.length > RACK) {
    const a = hung.work.at(-1)
    const b = hung.project.at(-1)
    const dated = a?.since != null && b?.since != null
    const from = !b || (a && (dated ? a.since <= b.since : hung.work.length >= hung.project.length)) ? 'work' : 'project'
    drawer.unshift(hung[from].pop())
  }
  const rack = [...hung.work, ...hung.project, ...ground.filter((r) => r.kind === 'luggage'), ...ground.filter((r) => r.kind === 'study')]

  const outside = extras.outside || interests.map((x) => (x.keywords.length ? `${x.name} (${x.keywords.join(', ')})` : x.name)).join(', ')
  const about = show('about')
    ? [
        ['', basics.summary],
        ['Why', extras.why],
        ['How I work', extras.how],
        ['Outside work', outside],
        ['What’s next', extras.next],
      ]
        .map(([head, text]) => ({ head, text: paragraphs(text) }))
        .filter((p) => p.text.length)
    : []

  const contact = show('contact')
    ? [
        basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.filter((p) => p.url).map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
    : []

  // the signature: a plain face for long names and for scripts the hand does not have
  const plain = [...basics.name].length > 28 || !LATIN.test(basics.name)
  const wide = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff]/.test(basics.name)
  return {
    name: basics.name,
    plain,
    fit: plain ? fit(basics.name, wide ? 1 : 0.54, 15, 11) : fit(basics.name, 0.41, 24, 14),
    under: join(basics.label, place(basics.location)),
    remark: show('about') ? sentence(basics.summary || extras.why || extras.how) : '',
    about,
    contact,
    building,
    rack,
    drawer,
    floors: [
      upstairs.length && ['2', 'Projects'],
      jobs.length && ['1', 'Work'],
      ground.length && ['G', [schools.length && 'Education', groups.length && 'skills'].filter(Boolean).join(', ').replace(/^s/, 'S')],
    ].filter(Boolean),
    dir: RTL.test(basics.name) ? 'rtl' : 'ltr',
  }
}

// Colours from the settings. One that would make the words on it hard to read is ignored.
const HEX = /^#[0-9a-f]{6}$/i
const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
// dark ones carry cream letters, light ones carry ink
const LIMITS = { wall: [0, 0.05], wood: [0, 0.075], door: [0, 0.09], brass: [0.28, 1], lamp: [0.6, 1], paper: [0.6, 1] }
export function colors(settings) {
  const given = settings?.colors && typeof settings.colors === 'object' ? settings.colors : {}
  const style = {}
  for (const [k, [low, high]] of Object.entries(LIMITS)) {
    const v = given[k]
    if (typeof v === 'string' && HEX.test(v) && light(v) >= low && light(v) <= high) style[`--${k}`] = v
  }
  return style
}
