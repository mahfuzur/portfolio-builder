// Turns a résumé into a tree: which period grows which branch, and what is written on every tag.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { mix, plant } from './tree'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { wall: '#ece7dc', glaze: '#5b6f73', bark: '#5a4636', foliage: '#4f7a4a', moss: '#a3b86c', ink: '#26221d' }
const SECTIONS = ['about', 'education', 'experience', 'projects', 'skills', 'aside', 'contact']
const WORDS = {
  about: 'About',
  why: 'Why',
  education: 'Education',
  experience: 'Experience',
  projects: 'Projects',
  otherProjects: 'More projects',
  periodProjects: 'Projects from this period',
  skills: 'Skills',
  how: 'How I work',
  aside: 'On the side',
  outside: 'Outside work',
  contact: 'Contact',
  next: 'What next',
  earlier: 'Earlier work',
  email: 'Email',
  website: 'Website',
  now: 'now',
  scroll: 'Scroll to grow the tree',
  finish: 'See it grown',
  scrollCalm: 'Scroll to read each branch',
  finishCalm: 'Go to the end',
  goTo: 'Go to',
}
export const BRANCHES = 8 // the tree stays small
const PADS = 3 // periods on one branch, at most
const TOOLS = 6 // tools laid on the bench
const TAG = 28 // characters on a tag

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/gu
const LETTER = /\p{L}/gu
const count = (text, re) => (text.match(re) || []).length
const clip = (text) => {
  const c = [...text]
  return c.length > TAG ? `${c.slice(0, TAG - 1).join('').trimEnd()}…` : text
}

// "I plant trees. Mostly oaks." -> ["I plant trees.", "Mostly oaks."]
function firstSentence(text, most) {
  const m = text.match(/^[\s\S]*?[.!?\u3002\u061f\u06d4\u0964\uff01\uff1f]+(?=\s|$|[\u3000-\u9fff])/u)
  const first = (m ? m[0] : text).trim()
  return first.length > most ? ['', text] : [first, text.slice(m ? m[0].length : text.length).trim()]
}

// Rough width of a word in ems, enough to size the lettering on the wooden label.
const ems = (word) => [...word].reduce((n, c) => n + (/[\u2e80-\uffdc]/u.test(c) ? 1.04 : /[A-ZMWmw]/.test(c) ? 0.8 : /[iljtfr.,' -]/.test(c) ? 0.38 : 0.6), 0)
const LINE = 1.12
function lettering(name, wide, high, biggest, worth) {
  const words = name.split(/(?<=[\s-])|(?<=[\u2e80-\uffdc])(?=[\u2e80-\uffdc])/u)
  const sizes = words.map((w) => ems(w))
  const longest = Math.max(...sizes.map((v, i) => v - (words[i].endsWith(' ') ? 0.34 : 0)))
  let best = { size: 0 }
  // every width at which the words would wrap differently
  for (let a = 0; a < Math.min(words.length, 12); a++) {
    for (let b = a + 1; b <= Math.min(words.length, 12); b++) {
      const w = Math.max(longest, sizes.slice(a, b).reduce((x, y) => x + y, 0))
      let lines = 1
      let run = 0
      for (const v of sizes) {
        if (run && run + v > w + 0.35) {
          lines++
          run = 0
        }
        run += v
      }
      const size = Math.min(biggest, wide / (w + 0.3), high / (lines * LINE))
      // a longer name widens the label first and takes another line only for clearly larger letters
      const score = size / Math.pow(worth, lines - 1)
      if (score > (best.score || 0)) best = { score, size, wide: w * 1.04 + 0.3 }
    }
  }
  return { size: Math.round(best.size * 10) / 10, wide: Math.round(best.wide * 100) / 100 }
}

// Which job a project grew on: the setting, then either one naming the other, then the only job whose dates hold it.
function jobOf(p, jobs, belongs) {
  const low = (t) => String(t || '').toLowerCase()
  const said = low(belongs[p.name])
  if (said) return jobs.findIndex((j) => low(j.name) === said)
  const own = low([p.description, ...p.highlights].join(' '))
  const named = jobs.map((j, i) => [i, (j.name.length > 2 && own.includes(low(j.name))) || (p.name.length > 2 && low([j.summary, ...j.highlights].join(' ')).includes(low(p.name)))]).filter(([, y]) => y)
  if (named.length === 1) return named[0][0]
  const from = p.startDate || p.endDate
  if (!from) return -1
  const to = p.endDate || '9999'
  // dates may be given to the year or to the day: compare what both have
  const before = (a, b) => {
    const n = Math.min(a.length, b.length)
    return a.slice(0, n) <= b.slice(0, n)
  }
  const inside = jobs.map((j, i) => [i, j.startDate && before(j.startDate, from) && (!j.endDate || (to !== '9999' && before(to, j.endDate)))]).filter(([, y]) => y)
  return inside.length === 1 ? inside[0][0] : -1
}

const oldestFirst = (list) => {
  const out = [...list].reverse()
  return out.every((x) => x.startDate) ? out.sort((a, b) => a.startDate.localeCompare(b.startDate)) : out
}

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const colors = { ...COLORS }
  for (const [k, v] of Object.entries(settings?.colors || {})) if (k in colors && HEX.test(v)) colors[k] = v.toLowerCase()
  const w = { ...WORDS }
  for (const [k, v] of Object.entries(settings?.words || {})) if (k in w && typeof v === 'string' && v.trim()) w[k] = v.trim()
  const own = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {})
  const shaped = own(settings?.shaped)
  const belongs = own(settings?.belongs)
  const show = Array.isArray(settings?.sections) ? SECTIONS.filter((x) => settings.sections.includes(x)) : SECTIONS
  const on = (id) => show.includes(id)

  const all = [basics.name, basics.label, basics.summary, ...work.map((x) => x.name + x.position)].join(' ')
  const auto = count(all, RTL) * 2 > count(all, LETTER) ? 'rtl' : 'ltr'
  const dir = ['ltr', 'rtl'].includes(settings?.direction) ? settings.direction : auto
  const mirror = dir === 'rtl' ? -1 : 1
  const when = (x) => period(x.startDate, x.endDate).replace(/now$/, w.now)

  // ---- the periods and what hangs on them
  const jobs = on('experience') ? oldestFirst(work) : []
  const titles = jobs.map((j) => j.position || j.name)
  const repeated = new Set(titles.filter((t, i) => titles.indexOf(t) !== i))
  const notes = (on('projects') ? projects : []).map((p) => ({ name: p.name, url: p.url, when: when(p), text: paragraphs(p.description), points: p.highlights, tags: p.keywords, job: jobOf(p, jobs, belongs) }))
  const cards = jobs.map((j, i) => {
    // the one line: your own words for it, or the first sentence the résumé gives about the job
    const said = typeof shaped[j.name] === 'string' ? shaped[j.name].trim() : ''
    const [line, rest] = said ? [said, j.summary] : firstSentence(j.summary, 220)
    return {
      title: j.position || j.name,
      org: j.position ? j.name : '',
      url: j.url,
      when: when(j),
      tag: clip(repeated.has(titles[i]) ? j.name : titles[i]),
      line,
      text: paragraphs(rest),
      points: j.highlights,
      projects: notes.filter((p) => p.job === i),
    }
  })
  // more than the tree can carry: the earliest share the first pad
  const over = cards.length - BRANCHES * PADS
  const first = over > 0 ? cards.slice(0, over + 1) : null
  const periods = first
    ? [
        {
          title: w.earlier,
          many: first,
          tag: clip(w.earlier),
          when: [first[0].when.split('–')[0], first[first.length - 1].when.split('–').pop()].filter(Boolean).join('–'),
          projects: first.flatMap((c) => c.projects),
        },
        ...cards.slice(over + 1),
      ]
    : cards
  const nb = Math.min(periods.length, BRANCHES)
  const branches = []
  let spare = periods.length - nb
  let next = 0
  for (let i = 0; i < nb; i++) {
    const extra = Math.min(PADS - 1, spare)
    spare -= extra
    branches.push(periods.slice(next, next + 1 + extra))
    next += 1 + extra
  }

  const study = on('education')
    ? oldestFirst(education).map((e) => {
        const course = [e.studyType, e.area].filter(Boolean).join(', ')
        return { title: course || e.institution, org: course ? e.institution : '', url: e.url, when: when(e) }
      })
    : []
  const loose = notes.filter((p) => p.job < 0)

  const tree = plant({ seed: basics.name, study: study.length > 0, branches: branches.map((b) => b.map((p) => ({ buds: p.projects.length }))), crownBuds: loose.length, mirror })

  // ---- the stations: every place a visitor stops, in the order the tree grows
  const [line, rest] = firstSentence(basics.summary, 200)
  const outside = extras.outside || interests.map((i) => i.name).join(', ')
  const contact = on('contact')
    ? [
        basics.email && [w.email, basics.email, `mailto:${basics.email}`],
        basics.url && [w.website, plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
      ].filter(Boolean)
    : []
  const stations = [{ id: 'intro', kind: 'intro', role: basics.label, where: place(basics.location), line }]
  const add = (s) => stations.push(s)

  const about = on('about') ? { text: paragraphs(rest), why: paragraphs(extras.why) } : { text: [], why: [] }
  if (about.text.length + about.why.length) add({ id: 'about', kind: 'about', side: mirror, ...about, trunk: 0.27, at: { x: 40 * mirror, y: -tree.H * 0.16 } })
  if (study.length) {
    const p = tree.low.pads[0]
    const years = study.map((e) => e.when).filter(Boolean)
    const span = years.length > 1 ? `${years[0].split('–')[0]}–${years[years.length - 1].split('–').pop()}` : years[0] || ''
    const only = study.length === 1 ? study[0].org || study[0].title : w.education
    add({ id: 'education', kind: 'education', side: tree.low.side, list: study, tag: clip(only), when: span, trunk: 0.345, limb: 'low', pad: 0, at: { x: p.cx, y: p.base }, hang: tree.low.point(0.3), edge: p.cx + tree.low.side * p.wide * 0.88 })
  }
  let number = study.length ? 1 : 0
  let index = 0
  branches.forEach((b, i) => {
    const l = tree.limbs[i]
    b.forEach((job, k) => {
      const to = i === nb - 1 ? 1 : l.s + 0.13 + (k / b.length) * 0.05
      const hang = b.length === 1 ? l.point(0.24) : l.point(0.2)
      const pad = l.pads[k]
      number++
      add({ id: `work-${index++}`, kind: 'work', side: l.side, job, tag: job.tag, when: job.when, number, share: b.length > 1 ? { first: number - k, last: number - k + b.length - 1, k } : null, trunk: to, limb: i, pad: k, at: { x: pad.cx, y: pad.base }, hang, edge: pad.cx + l.side * pad.wide * 0.88 })
    })
  })
  const last = () => stations[stations.length - 1].side || mirror
  if (loose.length) {
    const side = -last()
    add({ id: 'projects', kind: 'projects', side, list: loose, title: loose.length < notes.length ? w.otherProjects : w.projects, tag: loose.length < notes.length ? w.otherProjects : w.projects, crown: true, at: { x: tree.crown.cx + side * 40, y: tree.crown.base - 20 }, hang: { x: tree.crown.cx + side * tree.crown.wide * 0.8, y: tree.crown.base }, edge: tree.crown.cx + side * tree.crown.wide * 0.86 })
  }
  const how = on('about') ? paragraphs(extras.how) : []
  const groups = on('skills') ? skills : []
  if (groups.length || how.length) {
    add({ id: 'bench', kind: 'bench', side: -mirror, groups, how, tools: Math.min(groups.length, TOOLS), tag: groups.length ? w.skills : w.how, at: { x: -150 * mirror, y: 130 }, hang: { x: -205 * mirror, y: 146 }, low: true })
  }
  const side = extras.sideProject
  const aside = on('aside') && (side.name || outside) ? { project: side.name ? side : null, outside: paragraphs(outside) } : null
  if (aside) add({ id: 'aside', kind: 'aside', side: mirror, ...aside, tag: w.aside, at: { x: 230 * mirror, y: 90 }, hang: { x: 262 * mirror, y: 118 }, low: true })
  const hopes = on('about') || on('contact') ? paragraphs(extras.next) : []
  const newest = branches.length ? -tree.limbs[tree.limbs.length - 1].side : mirror
  add({ id: 'end', kind: 'end', side: newest, next: hopes, contact, tag: contact.length ? w.contact : hopes.length ? w.next : '', shoot: true, at: { x: tree.shootFrom.x, y: tree.shootFrom.y - 30 }, hang: { x: tree.shootFrom.x + newest * 34, y: tree.shootFrom.y - 72 }, edge: tree.shootFrom.x + newest * 12 })

  // whatever stands right after the last branch also fills the crown
  const open = stations.findIndex((s) => s.kind !== 'intro' && s.kind !== 'about' && s.kind !== 'education' && s.kind !== 'work')
  stations[open].crown = true

  const dark = mix(colors.foliage, colors.ink, 0.42)
  return {
    dir,
    mirror,
    words: w,
    colors,
    name: basics.name,
    // beside the seedling there is room for a wide label; on an upright screen it is narrower and the letters take more lines
    label: { wide: lettering(basics.name, 206, 74, 31, 1.5), upright: lettering(basics.name, 148, 104, 40, 1.12) },
    tree,
    stations,
    tools: groups.slice(0, TOOLS).map((g) => clip(g.name)),
    pot: Boolean(aside),
    study: study.length > 0,
    tones: { ...colors, dark, lit: mix(colors.foliage, colors.moss, 0.5) },
    vars: {
      '--wall': colors.wall,
      '--glaze': colors.glaze,
      '--bark': colors.bark,
      '--foliage': colors.foliage,
      '--moss': colors.moss,
      '--ink': colors.ink,
      '--quiet': mix(colors.ink, colors.wall, 0.26),
      '--paper': mix(colors.wall, '#ffffff', 0.58),
      '--edge': mix(colors.wall, colors.bark, 0.32),
      '--under': mix(colors.wall, colors.bark, 0.09),
      '--leafy': mix(colors.foliage, colors.ink, 0.3),
    },
  }
}
