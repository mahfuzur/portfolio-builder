// Turns a résumé into a row of boxes. A part with nothing in it gets no box.
// Every box holds items, front to back; an item has a short text in the scene and a card on the mat.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

export const PARTS = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
export const HOUSES = 6 // sheets in the street; from the seventh job on the last one is shared
export const LANTERNS = 12 // after that, the moon
export const TREES = 7
export const STEPS = 5
export const BOATS = 6

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/g
const letters = (text) => text.replace(/[^\p{L}]/gu, '')
const isRtl = (text) => (text.match(RTL) || []).length > letters(text).length / 2

// The first sentence is for the banner. One too long to string across a box stays on the mat.
function opening(summary) {
  const [first = '', ...rest] = paragraphs(summary)
  const m = first.match(/^(.{20,}?[.!?…](?=\s|$)|.{6,}?[。！？؟])\s*([\s\S]*)$/u)
  const said = m ? m[1] : first
  if (said.length > 150) return { said: '', rest: paragraphs(summary) }
  return { said, rest: [m ? m[2] : '', ...rest].filter(Boolean) }
}

const span = (x) => (x.startDate || x.endDate ? period(x.startDate, x.endDate) : '')
function yearsOf(list) {
  const all = list.flatMap((x) => [year(x.startDate), year(x.endDate)]).filter(Boolean).sort()
  return all.length ? [...new Set([all[0], all.at(-1)])].join('–') : ''
}
const lineOf = (title, by, years) => ({ title, by, years })

export function makeModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : Object.keys(PARTS)
  const order = [...new Set(wanted)].filter((k) => PARTS[k])
  const on = (k) => order.includes(k)

  const links = [
    basics.email && { title: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { title: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ title: p.network || 'Profile', text: p.username || host(p.url), full: plainUrl(p.url), href: p.url })),
  ].filter((l) => l && l.href)

  const { said, rest } = opening(basics.summary)
  const latest = work[0] ? [work[0].position, work[0].name].filter(Boolean).join(', ') : ''
  const where = place(basics.location)
  const side = extras.sideProject?.name ? extras.sideProject : null
  const lanternless = !(on('projects') && projects.length)
  const nameless = said || (rest.length ? '' : basics.label || latest)

  const notes = [
    extras.why && { title: 'Why I do this', text: paragraphs(extras.why) },
    extras.how && { title: 'How I work', text: paragraphs(extras.how) },
    (extras.outside || interests.length > 0) && {
      title: 'Away from work',
      text: paragraphs(extras.outside),
      points: interests.map((x) => (x.keywords.length ? `${x.name}: ${x.keywords.join(', ')}` : x.name)),
      inline: true,
    },
    side && lanternless && { title: 'On the side', name: side.name, text: paragraphs(side.description), href: side.url },
    extras.next && !(on('contact') && links.length) && { title: 'What comes next', text: paragraphs(extras.next) },
  ].filter(Boolean)

  const job = (w) => ({ ...lineOf(w.position || w.name, w.position ? w.name : '', span(w)), href: w.url, text: paragraphs(w.summary), points: w.highlights })
  const course = (e) => {
    const what = [e.studyType, e.area].filter(Boolean).join(', ')
    return { ...lineOf(what || e.institution, what ? e.institution : '', span(e)), href: e.url }
  }
  // keeps `max` items, the last of them standing for all that are left
  const fold = (list, max, make, title) => {
    if (list.length <= max) return list.map(make)
    const left = list.slice(max - 1)
    return [...list.slice(0, max - 1).map(make), { title, by: '', years: yearsOf(left), list: left.map(make), shared: true }]
  }

  const lanterns = [
    ...projects.map((p) => ({ ...lineOf(p.name, '', span(p)), href: p.url, text: paragraphs(p.description), points: p.highlights, words: p.keywords })),
    ...(side ? [{ ...lineOf(side.name, 'On the side', ''), href: side.url, own: true, text: paragraphs(side.description) }] : []),
  ]

  const items = {
    about: notes,
    experience: fold(work, HOUSES, job, 'Earlier'),
    projects:
      lanterns.length > LANTERNS
        ? [...lanterns.slice(0, LANTERNS), { title: 'More projects', by: '', years: '', list: lanterns.slice(LANTERNS), moon: true, shared: true }]
        : lanterns,
    skills: fold(skills, TREES, (g) => ({ title: g.name, words: g.keywords }), 'More skills'),
    education: fold(education, STEPS, course, 'Earlier'),
    contact: links,
  }

  const boxes = order
    .filter((k) => k !== 'about' && items[k].length && (k !== 'projects' || projects.length))
    .map((k) => ({ id: k, title: PARTS[k], items: items[k] }))
  const contact = boxes.find((b) => b.id === 'contact')
  if (contact) contact.next = paragraphs(extras.next)

  // the first box is always there, since it carries the name
  const about = on('about')
  boxes.unshift({
    id: 'about',
    title: PARTS.about,
    first: true,
    name: basics.name,
    // lettering is cut through the mat only where the paper would hold together
    cut: !/[^\p{Script=Latin}\p{M}\p{P}\p{Z}\p{N}]/u.test(basics.name),
    banner: nameless,
    label: nameless === basics.label ? '' : basics.label,
    where,
    story: about ? rest : [],
    items: about ? notes : [],
  })

  const sample = [basics.name, basics.label, basics.summary, ...work.flatMap((w) => [w.name, w.position])].join('')
  return { boxes, rtl: isRtl(sample) }
}

// ---- colours ------------------------------------------------------------

const HEX = /^#[0-9a-f]{6}$/i
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const mix = (a, b, t) => {
  const [x, y] = [rgb(a), rgb(b)]
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
}
const light = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const PAPER = '#f6f0e4'
const SHADOW = '#2c1f17'
const NIGHT = '#22304b'

// The three colours a site owner may change, and the sheets of paper as each lamp lights them, front to back.
export function paint(colors) {
  const good = (v, fallback, ok = () => true) => (HEX.test(v || '') && ok(v) ? v : fallback)
  // a lamp too dark to shine, or a frame and wall too pale for the cream lettering on them, are left alone
  const lamp = good(colors?.lamp, '#ffc56d', (v) => light(v) > 0.3)
  const frame = good(colors?.frame, '#3c2b21', (v) => light(v) < 0.18)
  const wall = good(colors?.wall, NIGHT, (v) => light(v) < 0.18)
  const deep = mix(lamp, '#9a4d14', 0.62)
  const warm = [SHADOW, '#4b3223', '#74502f', '#a37446', mix('#c99a62', lamp, 0.15), mix('#d8b98b', lamp, 0.55)]
  const sheets = {
    about: { tones: warm, sky: [mix(lamp, '#ffffff', 0.35), lamp, mix(lamp, deep, 0.6)] },
    experience: { tones: ['#2c1f17', '#503325', '#7d4f31', '#a96f42', '#c98f57', mix('#d3a673', lamp, 0.3)], sky: [mix(lamp, '#ffffff', 0.45), mix(lamp, '#f0935a', 0.25), mix(deep, lamp, 0.35)] },
    projects: { tones: ['#141a29', '#1b2438', '#26334d', '#33425f', '#435373', '#5b6680'], sky: [mix(lamp, '#5b6680', 0.45), '#3a4a6b', NIGHT] },
    skills: { tones: [SHADOW, '#4a3a25', '#6d5a37', '#93794c', '#b89b69', mix('#d8b98b', PAPER, 0.35)], sky: [PAPER, mix(PAPER, lamp, 0.4), mix('#d8b98b', lamp, 0.5)] },
    education: { tones: [SHADOW, '#553c2a', '#83603f', '#ac855a', '#c9a473', mix('#d8b98b', PAPER, 0.25)], sky: [PAPER, mix(PAPER, lamp, 0.65), mix(lamp, '#c98f57', 0.35)] },
    contact: { tones: ['#1a2236', '#2a3854', '#465470', '#6d6f7d', '#9d8778', mix('#c9a07a', lamp, 0.3)], sky: [mix(lamp, '#ffffff', 0.25), mix(lamp, '#d8895a', 0.35), mix(NIGHT, '#d8895a', 0.35)] },
  }
  return { sheets, lamp, style: { '--lamp': lamp, '--deep': deep, '--frame': frame, '--wall': wall } }
}
