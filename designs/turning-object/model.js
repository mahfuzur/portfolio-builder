// Turns a résumé into sides. A part with nothing in it is not a side.
import { paragraphs, period, place, plainUrl, year } from '../../lib/format'
import { MOST_PLANES, MOST_STEPS } from './forms'

export const ALL = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const TITLES = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const COLORS = { space: '#e9e6e1', clay: '#c96f4a', shade: '#7d3f2a', ink: '#1e1c1a', highlight: '#f7f3ee', link: '#2c4bd8' }
const HEX = /^#[0-9a-f]{6}$/i
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const WIDE = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60]/g

const letters = (text) => text.match(/\p{L}/gu)?.length || 0
const long = (text) => Array.from(text).length + (text.match(WIDE)?.length || 0)

const LINE = 18 // the face fits two lines of this many characters

// The name in one or two lines, broken after a word or a hyphen; null when it does not fit.
export function linesOf(name) {
  if (long(name) <= 9) return [name]
  let best = null
  for (const m of name.matchAll(/\s+|(?<=\S-)(?=\S)/g)) {
    const pair = [name.slice(0, m.index), name.slice(m.index + m[0].length)]
    const most = Math.max(...pair.map(long))
    if (most <= LINE && (!best || most < best.most)) best = { pair, most }
  }
  if (best) return best.pair
  return long(name) <= LINE ? [name] : null
}

export function initialsOf(name) {
  const words = name.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w))
  const first = (w) => {
    const from = w.slice(w.search(/[\p{L}\p{N}]/u))
    const one = typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter().segment(from)][0]?.segment : Array.from(from)[0]
    return (one || '').toUpperCase()
  }
  return words.length > 1 ? first(words[0]) + first(words[words.length - 1]) : first(words[0] || name)
}

// the first sentence, and what is left
function opening(text) {
  const [head = '', ...rest] = paragraphs(text)
  const m = head.match(/^.+?[.!?\u3002\uff01\uff1f\u061f\u0964](?=\s|$|[^\x00-\x7f])/s)
  const one = (m ? m[0] : head).trim()
  if (one.length > 150) return { one: '', rest: [head, ...rest] }
  return { one, rest: [head.slice(one.length).trim(), ...rest].filter(Boolean) }
}

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const colors = { ...COLORS }
  for (const k of Object.keys(COLORS)) if (HEX.test(settings?.colors?.[k] || '')) colors[k] = settings.colors[k]
  const said = [basics.name, basics.summary, basics.label].join(' ')
  const dir = ['ltr', 'rtl'].includes(settings?.direction) ? settings.direction : (said.match(RTL)?.length || 0) > letters(said) / 2 ? 'rtl' : 'ltr'

  const { one, rest } = opening(basics.summary)
  const line = one || basics.label
  const also = [
    ['Why I do this', paragraphs(extras.why)],
    ['How I work', paragraphs(extras.how)],
    ['Outside work', extras.outside ? paragraphs(extras.outside) : interests.length ? [interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name)).join(', ')] : []],
    ['What comes next', paragraphs(extras.next)],
  ].filter(([, text]) => text.length)

  const lines = linesOf(basics.name)
  const facts = [line === basics.label ? '' : basics.label, place(basics.location)].filter(Boolean)
  const about = {
    lines: lines || [initialsOf(basics.name)],
    // on the face when it fits; in the column when it does not, or when the column would otherwise be bare
    named: Boolean(lines) && facts.length + rest.length + also.length > 0,
    line,
    facts,
    rest,
    also,
  }

  const merged = work.length > MOST_STEPS
  const jobs = work.map((w, i) => ({
    title: w.position || w.name,
    under: w.position ? w.name : '',
    dates: period(w.startDate, w.endDate),
    text: paragraphs(w.summary),
    points: w.highlights,
    url: w.url,
    part: merged ? Math.min(i, MOST_STEPS - 1) : i,
  }))
  const steps = jobs.slice(0, MOST_STEPS).map((j, i) => (merged && i === MOST_STEPS - 1 ? { mark: 'Earlier', merged: true } : { mark: year(work[i].startDate) || year(work[i].endDate) }))

  const things = projects.map((p) => ({ title: p.name, dates: period(p.startDate, p.endDate), text: paragraphs(p.description), points: p.highlights, words: p.keywords, url: p.url }))
  const own = extras.sideProject
  if (own.name) things.push({ title: own.name, dates: 'On the side', text: paragraphs(own.description), points: [], words: [], url: own.url })
  things.forEach((t, i) => (t.part = i < MOST_PLANES ? i : -1))

  const links = [
    basics.email && { kind: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { kind: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ kind: p.network, text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const parts = {
    about: { spec: { lines: about.lines }, about },
    experience: jobs.length && { spec: { steps }, entries: jobs, earlier: merged ? MOST_STEPS - 1 : -1 },
    projects: things.length && { spec: { planes: things.slice(0, MOST_PLANES).map((t) => t.title) }, entries: things, numbered: true },
    skills: skills.length && {
      spec: { flutes: skills.length },
      entries: skills.map((k, i) => ({ title: k.name, list: k.keywords, text: [], points: [], part: i })),
    },
    education: education.length && {
      spec: {},
      entries: education.map((e) => {
        const course = [e.studyType, e.area].filter(Boolean).join(', ')
        return { title: course || e.institution, under: course ? e.institution : '', dates: period(e.startDate, e.endDate), text: [], points: [], url: e.url, part: -1 }
      }),
    },
    contact: links.length && { spec: {}, links },
  }
  const wanted = Array.isArray(settings?.sections) ? settings.sections : ALL
  const sides = ALL.filter((k) => k === 'about' || (wanted.includes(k) && parts[k])).map((id) => ({ id, title: TITLES[id], ...parts[id], spec: { title: TITLES[id], ...parts[id].spec } }))
  // the name always has its side; the setting can only empty the words beside it
  if (!wanted.includes('about')) Object.assign(sides[0].about, { facts: [], rest: [], also: [], named: false })

  return { name: basics.name, colors, dir, sides, start: settings?.opening !== false }
}
