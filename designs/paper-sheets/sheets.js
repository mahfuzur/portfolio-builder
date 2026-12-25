// Turns a résumé into sheets. A section with nothing in it gets no sheet.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const INK = '#1b1f33'
const PILE = ['experience', 'projects', 'skills', 'education']
const LABELS = {
  about: 'About',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
  contact: 'Get in touch',
}
const COLORS = {
  table: '#e9ecee',
  experience: '#3a3f96',
  projects: '#0e8574',
  skills: '#f5b21f',
  contact: '#ff5a4d',
}

function light(hex) {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
// white type where it is readable, dark type everywhere else
const onWhite = (hex) => 1.05 / (light(hex) + 0.05) >= 4.5
const inkOn = (hex) => (onWhite(hex) ? '#ffffff' : INK)

const list = (items) => items.filter(Boolean)
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`

// "2013–now" over a whole list
function span(items) {
  const starts = list(items.map((x) => year(x.startDate || x.endDate))).sort()
  if (!starts.length) return ''
  const open = items.some((x) => x.startDate && !x.endDate)
  const ends = list(items.map((x) => year(x.endDate || x.startDate))).sort()
  const last = open ? 'now' : ends[ends.length - 1]
  return starts[0] === last ? last : `${starts[0]}–${last}`
}

function sentence(text) {
  const first = paragraphs(text)[0] || ''
  const hit = first.match(/^.+?[.!?。！？؟।](?=\s|$)/su)
  return (hit ? hit[0] : first).replace(/\s+/g, ' ')
}

// How wide the widest unbreakable piece of a text is, and the whole of it, in ems of Lexend.
// Lets the name be set as large as its longest word allows.
const WIDE = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/u
const ems = (t) => [...t].reduce((n, c) => n + (WIDE.test(c) ? 1.02 : /[MWmw@]/.test(c) ? 0.92 : /\p{Lu}/u.test(c) ? 0.72 : /[ilj.,'I]/.test(c) ? 0.32 : 0.62), 0)
export function measure(text) {
  const pieces = String(text).split(/\s+|(?<=-)/u).flatMap((p) => (WIDE.test(p) ? [...p] : [p]))
  return { widest: Math.max(1, ...pieces.map(ems)), whole: ems(String(text)) }
}

export const isRtl = (text) => /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/u.test(text)

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const said = (key) => (typeof settings?.labels?.[key] === 'string' && settings.labels[key].trim()) || LABELS[key]
  const colors = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v]))
  const tone = (hex) => ({ '--paper': hex, '--ink': inkOn(hex), '--soft': inkOn(hex), '--accent': inkOn(hex) })
  const white = (hex) => ({ '--paper': '#ffffff', '--ink': INK, '--soft': '#50566b', '--accent': onWhite(hex) ? hex : INK })

  // about: a paragraph, three short facts, and the longer answers as smaller sheets
  const now = work.find((w) => !w.endDate)
  const who = [basics.label, place(basics.location)]
  const facts = list([
    who.some(Boolean) && ['What and where', list(who).join(', ')],
    now && ['Now', [now.position, now.name].filter(Boolean).join(', ')],
    interests.length > 0 && ['Away from work', interests.map((i) => i.name).join(', ')],
  ])
  const answers = [
    ['Why I do this', extras.why],
    ['How I work', extras.how],
    ['Away from work', extras.outside],
    ['What comes next', extras.next],
  ]
    .filter(([, text]) => text)
    .map(([title, text], i) => ({ key: `a${i}`, title, text, tone: tone(colors[PILE[i % 3]]) }))
  const about = { text: paragraphs(basics.summary), facts, answers }
  const line = sentence(basics.summary) || basics.label

  const jobs = work.map((w, i) => ({
    key: `j${i}`,
    title: w.position || w.name,
    under: w.position ? w.name : '',
    when: period(w.startDate, w.endDate),
    start: w.startDate,
    end: w.endDate,
    text: paragraphs(w.summary),
    points: w.highlights,
    url: w.url,
    opens: Boolean(w.summary || w.highlights.length || w.url),
    tone: white(colors.experience),
  }))

  const side = extras.sideProject
  const cards = [
    ...projects.map((p) => ({ ...p, when: period(p.startDate, p.endDate) })),
    ...(side.name ? [{ ...side, when: 'Side project', highlights: [], keywords: [] }] : []),
  ].map((p, i) => ({
    key: `p${i}`,
    title: p.name,
    under: '',
    when: p.when,
    text: paragraphs(p.description),
    points: p.highlights,
    keywords: p.keywords,
    url: p.url,
    opens: Boolean(p.highlights.length || p.keywords.length || p.url || p.description.length > 130),
    tone: white(colors.projects),
  }))

  const groups = skills.filter((k) => k.keywords.length)
  const loose = skills.filter((k) => !k.keywords.length).map((k) => k.name)
  const chips = [...groups, ...(loose.length ? [{ name: '', keywords: loose }] : [])]
  const chipCount = chips.reduce((n, g) => n + g.keywords.length, 0)

  const schools = education.map((e) => {
    const degree = list([e.studyType, e.area]).join(' in ')
    return { title: degree || e.institution, under: degree ? e.institution : '', when: period(e.startDate, e.endDate), url: e.url }
  })

  const links = list([
    basics.email && { kind: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { kind: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ kind: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ])

  const made = {
    experience: jobs.length > 0 && {
      tone: tone(colors.experience),
      note: span(work) || count(jobs.length, 'job', 'jobs'),
      face: { big: [jobs[0].title], small: jobs[0].under, when: jobs[0].when },
      jobs,
    },
    projects: cards.length > 0 && {
      tone: tone(colors.projects),
      note: count(cards.length, 'project', 'projects'),
      face: { big: cards.slice(0, 3).map((c) => c.title) },
      cards,
    },
    skills: chipCount > 0 && {
      tone: tone(colors.skills),
      note: count(chipCount, 'skill', 'skills'),
      face: { big: (groups.length ? groups.map((g) => g.name) : loose).slice(0, 4) },
      groups: chips,
    },
    education: schools.length > 0 && {
      tone: white(colors.experience),
      band: { '--band': colors.experience, '--band-ink': inkOn(colors.experience) },
      note: span(education),
      face: { big: [schools[0].title], small: schools[0].under, when: schools[0].when },
      schools,
    },
  }
  const wanted = Array.isArray(settings?.sections) ? settings.sections : [...PILE, 'contact']
  const sheets = [
    { id: 'about', label: said('about'), note: basics.name, tone: white(colors.experience), about, opens: Boolean(about.text.length || facts.length || answers.length) },
    ...[...new Set(wanted)].filter((k) => PILE.includes(k) && made[k]).map((k) => ({ id: k, label: said(k), opens: true, ...made[k] })),
  ]
  const contact = wanted.includes('contact') && links.length > 0 && { id: 'contact', label: said('contact'), tone: tone(colors.contact), links }

  return { name: basics.name, line, sheets, contact, table: colors.table, rtl: isRtl(basics.name) }
}
