// Turns a résumé into five to ten tiles. A part with nothing in it gets no tile.
import { host, paragraphs, period, plainUrl } from '../../lib/format'
import { fill, pack } from './pack'

export const WIDTHS = { 4: 'desktop', 3: 'tablet', 2: 'phone' }
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['ground', 'ink', 'butter', 'mint', 'lavender', 'blush']
const TONE = {
  about: 'butter',
  work: 'lavender',
  skills: 'mint',
  contact: 'dark',
  'project-1': 'blush',
  location: 'butter',
  'project-2': 'butter',
  'project-3': 'mint',
  education: 'lavender',
  more: 'blush',
}
// the person's own layout when design.json does not say: desktop, tablet, phone
const SIZES = {
  about: ['2x2', '2x2', '2x2'],
  work: ['2x1', '1x2', '2x1'],
  skills: ['1x2', '1x2', '1x2'],
  contact: ['1x1', '1x1', '1x1'],
  'project-1': ['2x1', '2x1', '2x1'],
  location: ['1x1', '1x1', '1x1'],
  'project-2': ['1x1', '2x1', '1x1'],
  'project-3': ['1x1', '1x1', '1x1'],
  education: ['1x1', '1x1', '1x1'],
  more: ['1x1', '2x1', '1x1'],
}

export const hash = (text) => {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}

const first = (word) => [...word.replace(/^[^\p{L}\p{N}]+/u, '')][0] || ''
export function initials(name) {
  const words = name.split(/\s+/).map(first).filter(Boolean)
  return (words.length > 1 ? [words[0], words[words.length - 1]] : words).map((c) => c.toUpperCase())
}

// The opening sentence of a text, and whether anything follows it.
export function opening(text) {
  const [p = '', ...rest] = paragraphs(text)
  const m = p.match(/^.{12,}?[.!?。！？](?=\s|$|[^\x00-\x7f])/su)
  const line = m ? m[0] : p
  return { line, more: rest.length > 0 || line.length < p.length }
}

// How wide a word runs in Bricolage Grotesque Bold, in ems, guessed a little on the generous side.
const run = (text) =>
  [...text].reduce((n, c) => {
    if (/\p{M}/u.test(c)) return n
    if (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/.test(c)) return n + 1.02
    if (/[ilj.,'’|!:;]/.test(c)) return n + 0.29
    if (/[frt\s-]/.test(c)) return n + 0.4
    if (/[mwMW]/.test(c)) return n + 0.92
    return n + (c === c.toLowerCase() && c !== c.toUpperCase() ? 0.565 : 0.7)
  }, 0)

// Every way worth trying to set the name: on one line, two or three, broken at spaces and hyphens.
// Each comes as its lines and the width of the widest in ems; the stylesheet picks the size.
export function nameLines(name) {
  const bits = name.trim().split(/\s+|(?<=\p{L}-)(?=\p{L})/u)
  const joined = (a, b) => bits.slice(a, b).reduce((s, w) => (s && !s.endsWith('-') ? `${s} ${w}` : s + w), '')
  const best = (n) => {
    if (n > bits.length) return null
    let win = null
    const walk = (from, left, lines) => {
      if (left === 1) {
        const all = [...lines, joined(from, bits.length)]
        const em = Math.max(...all.map(run))
        if (!win || em < win.em) win = { lines: all, em }
        return
      }
      for (let i = from + 1; i <= bits.length - left + 1; i++) walk(i, left - 1, [...lines, joined(from, i)])
    }
    walk(0, n, [])
    return win
  }
  const whole = run(name)
  if (bits.length > 9) return { lines: [name], em: 14, whole, loose: true }
  const [one, two, three] = [best(1), best(2), best(3)]
  if (!two) return { ...one, whole }
  return { ...(three && two.em > 9.5 ? three : two), whole }
}

// Years keep running left to right inside a right-to-left line.
const years = (start, end) => {
  const p = period(start, end)
  return p && `\u2066${p}\u2069`
}

// a school as a title, the kind of degree and the place, without saying anything twice
function school(e) {
  const title = e.area || e.studyType || e.institution
  return {
    title,
    kind: e.area ? e.studyType : '',
    at: title === e.institution ? '' : e.institution,
    url: e.url,
    when: years(e.startDate, e.endDate),
  }
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const side = extras.sideProject
  const links = [
    basics.email && { kind: 'email', label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { kind: 'site', label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles
      .filter((p) => p.url)
      .map((p) => ({ kind: 'profile', label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const away = extras.outside || interests.map((i) => i.name).filter(Boolean).join(', ')
  const notes = [
    ['Why I do it', extras.why],
    ['How I work', extras.how],
    ['Away from work', away],
    ['What I want next', extras.next],
  ].filter(([, text]) => text.trim())

  const areas = skills
    .map((k) => (k.keywords.length ? { name: k.name, tags: k.keywords } : { name: '', tags: [k.name] }))
    .filter((k) => k.tags.some(Boolean))
  // one tag from each area in turn, so that the first five speak for all of them
  const tags = []
  for (let i = 0; i < Math.max(0, ...areas.map((a) => a.tags.length)); i++) for (const a of areas) if (a.tags[i]) tags.push(a.tags[i])

  const shown = projects.slice(0, 3).map((p) => ({ ...p, when: years(p.startDate, p.endDate) }))
  const rest = [
    ...projects.slice(3).map((p) => ({ name: p.name, text: p.description, url: p.url, when: years(p.startDate, p.endDate) })),
    ...(side.name ? [{ name: side.name, text: side.description, url: side.url, when: 'Side project' }] : []),
  ]
  // three different pictograms for up to three projects, always the same ones for the same names
  const marks = []
  for (const p of shown) {
    let m = hash(p.name) % 8
    while (marks.includes(m)) m = (m + 1) % 8
    marks.push(m)
  }

  const about = opening(basics.summary)
  const parts = {
    about: { kind: 'about', title: basics.name, deep: about.more || notes.length > 0 || about.line.length > 90, text: paragraphs(basics.summary), line: about.line, notes },
    work: work.length > 0 && {
      kind: 'work',
      title: 'Experience',
      deep: work.length > 6 || work.some((w) => w.summary || w.highlights.length),
      jobs: work.map((w) => ({ ...w, role: w.position || w.name, at: w.position ? w.name : '', when: years(w.startDate, w.endDate) })),
    },
    skills: tags.length > 0 && { kind: 'skills', title: 'Skills', deep: tags.length > 5, areas, tags },
    contact: links.length > 0 && { kind: 'contact', title: 'Contact', deep: true, links },
    location: Boolean(basics.location.city) && {
      kind: 'location',
      title: basics.location.city,
      deep: false,
      region: basics.location.region || basics.location.countryCode,
      country: basics.location.countryCode,
      zone: settings?.timeZones?.[basics.location.city],
    },
    education: education.length > 0 && {
      kind: 'education',
      title: school(education[0]).title,
      deep: education.length > 1 || Boolean(education[0].url || education[0].startDate || education[0].endDate),
      schools: education.map(school),
    },
    more: rest.length > 0 && { kind: 'more', title: 'More work', deep: true, items: rest },
  }
  shown.forEach((p, i) => {
    parts[`project-${i + 1}`] = { kind: 'project', title: p.name, mark: marks[i], deep: Boolean(p.description || p.highlights.length || p.url), project: p }
  })

  // which tiles there are, their order and their sizes: design.json first, then the table above
  const given = Array.isArray(settings?.tiles) ? settings.tiles : []
  const wanted = given.filter((t, i) => t && SIZES[t.tile] && given.findIndex((o) => o?.tile === t.tile) === i)
  if (!wanted.length) wanted.push(...Object.keys(SIZES).map((tile) => ({ tile })))
  if (!wanted.some((t) => t.tile === 'about')) wanted.unshift({ tile: 'about' }) // the name is always there
  const tiles = wanted.filter((t) => parts[t.tile]).map((t) => ({ id: t.tile, tone: TONE[t.tile], ...parts[t.tile] }))

  // what "more" adds even when every line of a tile fits
  for (const t of tiles) t.more = t.deep && t.kind !== 'skills' && t.kind !== 'contact'

  const name = nameLines(basics.name)
  const long = name.em > 5.5 // too long for a tile one column wide
  const layouts = {}
  for (const cols of [4, 3, 2]) {
    const list = wanted
      .filter((t) => parts[t.tile])
      .map((t) => {
        const size = t[WIDTHS[cols]]
        const [w, h] = (/^[12]x[12]$/.test(size) ? size : SIZES[t.tile][4 - cols]).split('x').map(Number)
        return { id: t.tile, w: t.tile === 'about' && long ? 2 : w, h }
      })
    layouts[cols] = pack(list, cols)
  }
  const drawn = Object.fromEntries([4, 3, 2].map((cols) => [cols, fill(layouts[cols], cols)]))

  const colors = {}
  for (const c of COLORS) if (HEX.test(settings?.colors?.[c] || '')) colors[`--${c}`] = settings.colors[c]

  const letter = basics.name.match(/\p{L}/u)?.[0] || ''
  return {
    who: basics.name,
    name,
    long,
    initials: initials(basics.name),
    label: basics.label,
    tiles,
    ids: tiles.map((t) => t.id),
    layouts,
    drawn,
    colors,
    dir: /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(letter) ? 'rtl' : 'ltr',
    key: `bento-grid:${hash(basics.name + tiles.map((t) => t.id + t.title).join())}`,
  }
}

// The clock of a place, only when it is certain: the zone named in design.json, or the single zone
// of the country, or the country's zone that carries the city's own name.
export function zoneOf({ zone, country, title }) {
  const works = (z) => {
    try {
      new Intl.DateTimeFormat('en', { timeZone: z })
      return Boolean(z)
    } catch {
      return false
    }
  }
  if (zone) return works(zone) ? zone : null
  if (!/^[a-z]{2}$/i.test(country || '')) return null
  try {
    const l = new Intl.Locale('und', { region: country.toUpperCase() })
    const zones = l.getTimeZones?.() || l.timeZones || []
    if (zones.length === 1) return zones[0]
    const own = title.toLowerCase().replace(/\s+/g, '_')
    return zones.find((z) => z.toLowerCase().endsWith(`/${own}`)) || null
  } catch {
    return null
  }
}
