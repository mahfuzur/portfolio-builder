// Turns a résumé and the settings into the run of scenes: which models there are, and what is printed
// in which region of each sheet. Regions are { x, y, w, h } in tenths of the sheet.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { BANDS, BOX, ENVELOPE, HOUSE } from './models'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'contact']
const HEX = /^#[0-9a-f]{6}$/i
const PAPERS = { ground: '#e9e7e2', paper: '#fbfaf6', vermilion: '#d9452b', indigo: '#2e4a7d', moss: '#6d8f4e', ink: '#33312e' }

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const mix = (a, b, t) => {
  const q = rgb(b)
  return `#${rgb(a).map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
}
const light = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05)
// the reverse of a sheet carries writing in the colour of the paper: darken it until that can be read
const deep = (hex, paper) => {
  let c = hex
  for (let t = 0.05; t < 1 && contrast(c, paper) < 5.2; t += 0.05) c = mix(hex, '#1d1b19', t)
  return c
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
const LETTER = /\p{L}/u
export const readsRight = (text) => RTL.test([...String(text)].find((c) => LETTER.test(c)) || '')

const groups = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n))
const sentence = (text) => (text.match(/^[\s\S]*?[.!?。！？](?=\s|$)/) || [text])[0].trim()
const box = (x, y, w, h) => ({ x, y, w, h })
const joined = (parts, by = ', ') => parts.filter(Boolean).join(by)

// one line for the years a list covers: "2013 to now"
const span = (list) => {
  const from = list.map((x) => x.startDate || x.endDate).filter(Boolean).map((d) => d.slice(0, 4)).sort()[0]
  if (!from) return ''
  const now = list.some((x) => x.startDate && !x.endDate)
  const to = now ? 'now' : list.map((x) => x.endDate || x.startDate).filter(Boolean).map((d) => d.slice(0, 4)).sort().pop()
  return from === to ? from : `${from} to ${to}`
}

// An entry is one thing a sheet says. `front` is what is printed on the open sheet, a list of [kind, text]
// for each of its regions. `back` is all of it, for the reverse. `more` says the reverse has something to add.
function about({ basics, extras, interests }) {
  const summary = paragraphs(basics.summary)
  const outside = extras.outside || joined(interests.map((i) => i.name))
  const said = summary[0] || basics.label || place(basics.location)
  const notes = [
    ['Why', extras.why],
    ['How', extras.how],
    ['Outside', outside],
    ['Next', extras.next],
  ].filter((n) => n[1])
  const at = [box(0.45, 0.4, 3.3, 2.5), box(6.25, 0.4, 3.3, 2.5), box(0.45, 7.1, 3.3, 2.5), box(6.25, 7.1, 3.3, 2.5)]
  return [
    {
      id: 'summary',
      parts: [{ box: box(2.07, 2.07, 5.86, 5.86), diamond: true, big: said ? 1.25 : 1.9, lines: [said ? ['text', said] : ['sole', basics.name]] }],
      more: summary.length > 1,
      back: { title: basics.name, sub: joined([basics.label, place(basics.location)]), text: summary },
    },
    ...notes.map(([title, text], i) => ({
      id: title.toLowerCase(),
      parts: [{ box: at[i], end: i % 2 === 1, low: i > 1, lines: [['name', title], ['text', text]] }],
      back: { title, text: paragraphs(text) },
    })),
  ]
}

function boat(jobs) {
  const said = jobs.some((j) => j.summary || j.highlights.length)
  const each = said ? Math.floor(6 / jobs.length) : 1
  return jobs.map((j, i) => {
    const band = (k) => box(1.05, BANDS[i * each + k], 7.9, BANDS[i * each + k + 1] - BANDS[i * each + k])
    const when = period(j.startDate, j.endDate)
    const rest = [j.summary, ...j.highlights].filter(Boolean).slice(0, each - 1)
    return {
      id: `job-${i}`,
      parts: [
        { box: band(0), row: true, big: 1.2, lines: [['name', j.name], ['when', when], ['role', j.position], ...(each === 1 ? [['text', j.summary]] : [])] },
        ...rest.map((text, k) => ({ box: band(k + 1), top: true, big: 1.2, lines: [['text', text]] })),
      ],
      more: j.highlights.length > Math.max(0, each - 2) || Boolean(j.url),
      back: { title: j.name, sub: joined([j.position, when]), text: paragraphs(j.summary), points: j.highlights, url: j.url },
    }
  })
}

const third = 10 / 3
const cell = (c, r) => box(c * third + 0.28, (r ? r * third : BOX.hem) + 0.2, third - 0.56, (r ? third : third - BOX.hem) - 0.4)
function crate(projects) {
  const n = projects.length
  // up to three projects take a column each: the name, what it is, what came of it
  const cols = n === 1 ? [1] : n === 2 ? [0, 2] : [0, 1, 2]
  return projects.map((p, i) => {
    const when = period(p.startDate, p.endDate)
    const extra = p.highlights[0] || joined(p.keywords)
    const wide = n <= 3
    const parts = wide
      ? [
          { box: cell(cols[i], 0), low: true, big: 1.15, lines: [['name', p.name], ['when', p.aside || when]] },
          { box: cell(cols[i], 1), big: 1.15, lines: [['text', p.description]] },
          { box: cell(cols[i], 2), big: 1.15, lines: [['text', extra]] },
        ].filter((x) => x.lines.some((l) => l[1]))
      : [{ box: cell(i % 3, Math.floor(i / 3)), big: 1.15, lines: [['name', p.name], ['when', p.aside || when], ['text', p.description]] }]
    return {
      id: `project-${i}`,
      parts,
      more: p.highlights.length > (wide ? 1 : 0) || p.keywords.length > 0 || Boolean(p.url),
      back: { title: p.name, sub: p.aside || when, text: paragraphs(p.description), points: p.highlights, tags: p.keywords, url: p.url },
    }
  })
}

function chooser(flaps) {
  const at = [box(0.55, 0.5, 4.1, 4.1), box(5.35, 0.5, 4.1, 4.1), box(0.55, 5.4, 4.1, 4.1), box(5.35, 5.4, 4.1, 4.1)]
  return flaps.map((f, i) => ({
    id: `flap-${i}`,
    parts: [{ box: at[i], low: i > 1, big: 1.3, lines: [['name', f.name], f.list ? ['list', f.list] : ['text', f.text]] }],
    more: Boolean(f.url),
    back: f.back || { title: f.name, points: f.list },
  }))
}

function house(schools) {
  const degree = (e) => joined([e.studyType, e.area], ' in ')
  const top = HOUSE.under
  const floor = (HOUSE.hem - top) / schools.length
  return schools.map((e, i) => {
    const when = period(e.startDate, e.endDate)
    const wall = box(1.5, top + floor * i, 7, floor)
    const detail = [['role', degree(e)], ['when', when]]
    return {
      id: `school-${i}`,
      parts: (i
        ? [{ box: wall, floor: true, lines: [['name', e.institution], ...detail] }]
        : [{ box: box(2, 2.35, 6, 2.5), low: true, middle: true, big: 1.6, lines: [['name', e.institution]] }, { box: wall, floor: schools.length > 1, middle: true, big: 1.3, lines: detail }]
      ).filter((x) => x.lines.some((l) => l[1])),
      more: Boolean(e.url),
      back: { title: e.institution, sub: joined([degree(e), when]), url: e.url },
    }
  })
}

function envelope(links, where) {
  const { side, flap, foot } = ENVELOPE
  const tall = (foot - flap) / Math.min(2, links.length)
  const small = 1.65
  return [
    where && { id: 'place', parts: [{ box: box(2.9, 1.15, 4.2, 1.85), low: true, middle: true, lines: [['role', where]] }] },
    ...links.map((l, i) => ({
      id: `link-${i}`,
      href: l.href,
      parts: [
        {
          box: i < 2 ? box(side + 0.25, flap + tall * i, 7.4 - 0.5, tall) : box(i % 2 ? 5.1 : side + 0.25, foot + small * Math.floor((i - 2) / 2), 3.35, small),
          middle: i < 2,
          big: 1.2,
          lines: [['when', l.name], [i < 2 ? 'name' : 'role', l.text]],
        },
      ],
    })),
  ].filter(Boolean)
}

export function scenes(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const colours = Object.fromEntries(Object.entries(PAPERS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k]) ? settings.colors[k] : v]))
  const { paper, ink, vermilion, indigo, moss } = colours
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const side = extras.sideProject

  // the chooser has four flaps; ones the skills leave free hold the side project and the interests
  const flaps = skills.map((k) => ({ name: k.name, list: k.keywords }))
  const free = () => flaps.length % 4 !== 0
  const spare = Boolean(side.name) && free() && wanted.includes('skills')
  if (spare) flaps.push({ name: 'On the side', text: joined([side.name, side.description], ': '), url: side.url, back: { title: side.name, sub: 'On the side', text: paragraphs(side.description), url: side.url } })
  if (extras.outside && interests.length && free()) flaps.push({ name: 'Interests', list: interests.map((i) => i.name) })

  const things = [...projects]
  if (side.name && !spare) things.push({ ...side, highlights: [], keywords: [], aside: 'On the side' })

  const links = [
    basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const make = {
    about: () => [{ model: 'crane', title: basics.name, sub: joined([basics.label, place(basics.location)]), colour: vermilion, entries: about(resume) }],
    work: () => groups(work, 6).map((g) => ({ model: 'boat', title: 'The boat', sub: joined(['Work', span(g)]), colour: indigo, entries: boat(g) })),
    projects: () => groups(things, 9).map((g) => ({ model: 'box', title: 'The box', sub: joined(['Projects', span(g)]), colour: moss, entries: crate(g) })),
    skills: () => groups(flaps, 4).map((g) => ({ model: 'chooser', title: 'The paper chooser', sub: 'Skills', colour: mix(vermilion, paper, 0.38), entries: chooser(g) })),
    education: () => groups(education, 3).map((g) => ({ model: 'house', title: 'The house', sub: joined(['Education', span(g)]), colour: mix(indigo, paper, 0.42), entries: house(g) })),
    contact: () => groups(links, 6).map((g) => ({ model: 'envelope', title: 'The envelope', sub: 'Contact', colour: mix(moss, ink, 0.42), entries: envelope(g, place(basics.location)) })),
  }
  // the crane is always there: it is the sheet with the name on it
  const order = [...new Set(['about', ...wanted.filter((k) => SECTIONS.includes(k))])]
  const list = order.flatMap((key) => {
    if (key === 'skills' && !skills.length) return []
    const got = make[key]()
    return got.map((s, i) => ({ ...s, key, id: i ? `${key}-${i + 1}` : key, nth: i + 1, count: got.length > 1 ? `${i + 1} of ${got.length}` : '', deep: deep(s.colour, paper) }))
  })
  if (!wanted.includes('about')) list[0].entries = list[0].entries.slice(0, 1)

  const first = paragraphs(basics.summary)[0]
  return {
    colours,
    list,
    nav: order.filter((k) => list.some((s) => s.key === k)),
    line: first ? sentence(first) : basics.label || place(basics.location),
    rtl: readsRight(basics.name),
  }
}
