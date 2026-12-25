// Turns a résumé into a line with stops on it. A part with nothing in it gets no stop.
import { paragraphs, period, place, plainUrl, year } from '../../lib/format'

export const CHAPTERS = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
export const SHEET = 9 // services on one sheet of the timetable
export const SHOWN = 18 // jobs with a line of their own
export const LOAD = 8 // cases on one trolley

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/g
const isRtl = (text) => (text.match(RTL) || []).length > text.replace(/[^\p{L}]/gu, '').length / 2

const cut = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size))

// The first sentence goes on the ticket and what follows it on the notice. "Dr. A" is not a sentence.
function opening(summary) {
  const [first = '', ...rest] = paragraphs(summary)
  const m = first.match(/^(.{20,}?[.!?…。！？؟](?=\s|$)|.{6,}?[。！？])\s*([\s\S]*)$/u)
  const line = m ? m[1] : first
  if (line.length > 240) return { line: '', rest: paragraphs(summary) }
  return { line, rest: [m ? m[2] : '', ...rest].filter(Boolean) }
}

export function makeModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const { line, rest } = opening(basics.summary)
  const latest = work[0] ? [work[0].position, work[0].name].filter(Boolean).join(', ') : ''
  const ticket = {
    name: basics.name,
    line: line || basics.label || latest,
    label: line ? basics.label : '',
    place: place(basics.location),
  }

  const links = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || 'Profile', text: p.url ? plainUrl(p.url) : p.username, href: p.url })),
  ].filter((l) => l && (l.href || l.text))

  const wanted = (Array.isArray(settings?.sections) ? settings.sections : Object.keys(CHAPTERS)).filter((k) => CHAPTERS[k])
  // the line always ends at the links
  const order = [...new Set(wanted.filter((k) => k !== 'contact')), ...(wanted.includes('contact') ? ['contact'] : [])]
  const calls = (k) => order.includes(k)

  const side = extras.sideProject?.name || extras.sideProject?.description ? extras.sideProject : null
  // a text whose own stop is missing is pinned up in the waiting room instead
  const papers = [
    rest.length && { text: rest },
    extras.why && { title: 'Why I do this', text: paragraphs(extras.why) },
    extras.how && !(calls('skills') && skills.length) && { title: 'How I work', text: paragraphs(extras.how) },
    (extras.outside || interests.length) && {
      title: 'Outside work',
      text: paragraphs(extras.outside),
      list: interests.map((x) => (x.keywords.length ? `${x.name} (${x.keywords.join(', ')})` : x.name)),
    },
    side && !(calls('projects') && projects.length) && { title: 'On the side', text: [side.name, ...paragraphs(side.description)].filter(Boolean), link: side.url },
    extras.next && !(calls('contact') && links.length) && { title: 'Next', text: paragraphs(extras.next) },
  ].filter(Boolean)

  const jobs = work.map((w) => ({ ...w, title: w.position || w.name, by: w.position ? w.name : '', years: period(w.startDate, w.endDate) }))
  const early = jobs.slice(SHOWN)
  const earlyYears = early.flatMap((j) => [year(j.startDate), year(j.endDate)]).filter(Boolean).sort()
  const earlier = early.length
    ? { years: earlyYears.length ? [...new Set([earlyYears[0], earlyYears.at(-1)])].join('–') : '', names: [...new Set(early.map((j) => j.name))].join(', ') }
    : null

  const cases = projects.map((p) => ({ ...p, years: p.startDate || p.endDate ? period(p.startDate, p.endDate) : '' }))
  const trolleys = cut(cases, LOAD)
  if (side && trolleys.length) trolleys.at(-1).push({ name: side.name || 'On the side', description: side.description, url: side.url, highlights: [], keywords: [], years: '', side: Boolean(side.name) })

  // a skill without keywords is a jar itself, and all of those share one shelf
  const bare = skills.filter((g) => !g.keywords.length).map((g) => g.name)
  const shelves = [...skills.filter((g) => g.keywords.length), ...(bare.length ? [{ name: '', keywords: bare }] : [])]

  const data = {
    about: papers.length && { papers },
    experience: jobs.length && { sheets: cut(jobs.slice(0, SHOWN), SHEET), earlier },
    projects: trolleys.length && { trolleys },
    skills: skills.length && { shelves, how: paragraphs(extras.how) },
    education: education.length && {
      courses: education.map((e) => {
        const course = [e.studyType, e.area].filter(Boolean).join(', ')
        return { title: course || e.institution, by: course ? e.institution : '', years: e.startDate || e.endDate ? period(e.startDate, e.endDate) : '', url: e.url }
      }),
    },
    contact: links.length && { links, next: paragraphs(extras.next) },
  }
  const stops = order.filter((k) => data[k]).map((k) => ({ kind: k, id: k, title: CHAPTERS[k], ...data[k] }))
  const sample = [basics.name, basics.label, basics.summary, ...work.flatMap((w) => [w.name, w.position])].join('')
  return { ticket, stops, rtl: isRtl(sample) }
}

// ---- colours ------------------------------------------------------------

const HEX = /^#[0-9a-f]{6}$/i
const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// The three colours a site owner may change. Lettering on the enamel turns dark if the enamel is pale.
export function paint(colors) {
  const style = {}
  if (HEX.test(colors?.lamp || '')) style['--lamp'] = colors.lamp
  if (HEX.test(colors?.ticket || '') && light(colors.ticket) > 0.4) style['--cream'] = colors.ticket
  if (HEX.test(colors?.enamel || '')) {
    style['--enamel'] = colors.enamel
    if (light(colors.enamel) > 0.26) style['--on-enamel'] = '#20212a'
  }
  return style
}
