// Turns a résumé into lengths of cloth. A part with nothing in it is not woven.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { band, dark, fringe, ink, plain, selvedge, sideBand, warp, wood } from './weave'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { wool: '#ece3d0', warp: '#cbbd9c', madder: '#a63f2c', indigo: '#263f6a', weld: '#c5982d', walnut: '#2d251f', wall: '#39302a' }
const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'notes', 'contact']
const WORDS = {
  about: 'About',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
  notes: 'Notes',
  contact: 'Contact',
  why: 'Why',
  how: 'How',
  outside: 'Outside work',
  next: 'What next',
  side: 'On the side',
  email: 'Email',
  website: 'Website',
  now: 'now',
  bands: 'Bands',
}
export const FULL = 15 // bands woven in full in one section; earlier ones are single stripes that open

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/gu
const LETTER = /\p{L}/gu
const count = (text, re) => (text.match(re) || []).length

// "I plant trees. Mostly oaks." -> ["I plant trees.", "Mostly oaks."]
function firstSentence(text) {
  const m = text.match(/^[\s\S]*?[.!?\u3002\u061f\u06d4\u0964\uff01\uff1f]+(?=\s|$|[\u3000-\u9fff])/u)
  const first = m ? m[0] : text
  return first.length > 210 ? ['', text] : [first.trim(), text.slice(first.length).trim()]
}

// The longest piece of a name that stays on one line, in letters: it sets the size of the lettering.
const longest = (name) => Math.max(...name.split(/[\s-]+/).map((w) => [...w].reduce((n, c) => n + (/[\u2e80-\uffdc]/u.test(c) ? 1.75 : 1), 0)), 1)

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const c = { ...COLORS }
  for (const [k, v] of Object.entries(settings?.colors || {})) if (k in c && HEX.test(v)) c[k] = v.toLowerCase()
  const w = { ...WORDS }
  for (const [k, v] of Object.entries(settings?.words || {})) if (k in w && typeof v === 'string' && v.trim()) w[k] = v.trim()
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS

  const all = [basics.name, basics.label, basics.summary, ...work.map((x) => x.name + x.position)].join(' ')
  const auto = count(all, RTL) * 2 > count(all, LETTER) ? 'rtl' : 'ltr'
  const dir = ['ltr', 'rtl'].includes(settings?.direction) ? settings.direction : auto

  // the yarn of each section, and what may be woven into it
  const yarn = {
    about: { main: c.madder, wool: c.wool, others: [c.walnut] },
    experience: { main: c.madder, wool: c.wool, others: [c.weld, c.walnut, c.indigo] },
    projects: { main: c.indigo, wool: c.wool, others: [c.weld, c.madder] },
    skills: { main: c.walnut, wool: c.wool, others: [c.madder] },
    education: { main: c.weld, wool: c.wool, others: [c.madder, c.indigo] },
    notes: { main: c.warp, wool: c.wool, others: [c.walnut] },
    contact: { main: c.walnut, wool: c.wool, others: [c.weld] },
  }
  const when = (x) => period(x.startDate, x.endDate).replace(/now$/, w.now)
  const field = (colour) => ({ colour, ground: plain(colour), ink: ink(colour, c.walnut, c.wool) })

  const [first, rest] = firstSentence(basics.summary)
  const heading = {
    name: basics.name,
    size: longest(basics.name),
    many: basics.name.length > 26,
    label: basics.label,
    where: place(basics.location),
    line: first,
    strip: band('letters', basics.name, '', yarn.about, { rows: 13 }),
  }

  const dyes = [c.madder, c.weld, c.indigo, c.walnut]
  const split = (list) => ({ full: list.slice(0, FULL), early: list.slice(FULL) })
  const parts = {
    about: () => {
      const text = paragraphs(rest)
      return text.length ? { text } : null
    },
    experience: () => {
      const list = work.map((x) => {
        const title = x.position || x.name
        return {
          title,
          org: x.position ? x.name : '',
          url: x.url,
          when: when(x),
          text: paragraphs(x.summary),
          points: x.highlights,
          top: band('letters', title, x.name, yarn.experience),
          foot: band('letters', title, x.name, yarn.experience, { rows: 5, guard: 1 }),
        }
      })
      return list.length ? split(list) : null
    },
    projects: () => {
      const list = projects.map((x) => ({
        title: x.name,
        org: '',
        url: x.url,
        link: true,
        when: when(x),
        text: paragraphs(x.description),
        points: x.highlights,
        tags: x.keywords,
        top: band('rings', x.name, '', yarn.projects),
        side: sideBand(x.name, yarn.projects),
      }))
      return list.length ? split(list) : null
    },
    skills: () => {
      const list = skills.map((x, i) => ({ ...x, field: field(dyes[i % dyes.length]) }))
      return list.length ? { list } : null
    },
    education: () => {
      const list = education.map((x) => {
        const course = [x.studyType, x.area].filter(Boolean).join(', ')
        const title = course || x.institution
        const strip = band('peaks', `${title} ${x.institution}`, '', yarn.education)
        return { title, org: course ? x.institution : '', url: x.url, when: when(x), text: [], points: [], top: strip, foot: strip }
      })
      return list.length ? split(list) : null
    },
    notes: () => {
      const side = extras.sideProject
      const list = [
        [w.why, paragraphs(extras.why)],
        [w.how, paragraphs(extras.how)],
        [w.outside, extras.outside ? paragraphs(extras.outside) : interests.length ? [interests.map((i) => i.name).join(', ')] : []],
        [w.next, paragraphs(extras.next)],
        [w.side, side.name ? paragraphs(side.description) : [], side],
      ]
        .filter(([, text, s]) => text.length || s?.name)
        .map(([title, text, s]) => ({ title, text, name: s?.name || '', url: s?.url || '' }))
      return list.length ? { list } : null
    },
    contact: () => {
      const list = [
        basics.email && [w.email, basics.email, `mailto:${basics.email}`],
        basics.url && [w.website, plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
      ].filter(Boolean)
      return list.length ? { list: list.map(([label, text, href], i) => ({ label, text, href, colour: dyes[i % 3] })) } : null
    },
  }

  const sections = SECTIONS.filter((id) => wanted.includes(id))
    .map((id) => {
      const part = parts[id]()
      if (!part) return null
      const kind = { experience: 'letters', projects: 'rings', skills: 'stripes', education: 'peaks', notes: 'blocks', contact: 'letters' }[id]
      const opener = kind && band(kind, w[id], id === 'skills' ? part.list.slice(0, 8).map((g) => g.field.colour) : basics.name, yarn[id], { scale: id === 'skills' ? 1 : 2 })
      return { id, title: w[id], colour: yarn[id].main, field: field(yarn[id].main), opener, ...part }
    })
    .filter(Boolean)

  // the ribbon: the heading first, then every section that was woven
  const ribbon = [{ id: 'heading', title: w.about, field: field(c.wool) }, ...sections.filter((x) => x.id !== 'about')].map(({ id, title, field }) => ({ id, title, field }))

  return {
    dir,
    words: w,
    colors: c,
    heading,
    sections,
    ribbon,
    skeins: [c.wool, ...new Set(sections.flatMap((x) => (x.id === 'skills' ? x.list.map((g) => g.field.colour) : [x.colour])))].filter((v, i, a) => a.indexOf(v) === i).slice(0, 5),
    last: band('letters', basics.name, 'end', yarn.contact),
    vars: {
      '--wool': c.wool,
      '--warp': c.warp,
      '--madder': c.madder,
      '--indigo': c.indigo,
      '--weld': c.weld,
      '--walnut': c.walnut,
      '--wall': c.wall,
      '--well': dark(c.wall, 0.34),
      '--w-wool': plain(c.wool, 0.075),
      '--w-name': plain(c.walnut, 0.4),
      '--w-edge': selvedge(basics.name),
      '--w-warp': warp(c.warp, 3),
      '--w-warp-wide': warp(c.warp, 4),
      '--w-fringe': fringe(c.warp, 3),
      '--w-fringe-wide': fringe(c.warp, 4),
      '--grain-x': wood('x', 3),
      '--grain-y': wood('y', 5),
    },
  }
}
