// Turns a résumé into a scroll: the title, then parts, each a landscape and a passage.
// A part with nothing in it has neither.
import { paragraphs, period, place, plainUrl, year } from '../../lib/format'

export const PARTS = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const TOLD = 12 // jobs with an entry of their own; the earliest beyond these share one

const count = (text, re) => (text.match(re) || []).length
const letters = (text) => count(text, /\p{L}/gu) || 1

// Which way the scroll unrolls, and whether the writing may stand upright.
function script(sample) {
  const all = letters(sample)
  const kana = count(sample, /[\p{Script=Hiragana}\p{Script=Katakana}]/gu)
  const hangul = count(sample, /\p{Script=Hangul}/gu)
  const han = count(sample, /\p{Script=Han}/gu)
  const upright = (kana + hangul + han) / all > 0.5
  return {
    rtl: count(sample, /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/g) / all > 0.5,
    upright,
    lang: !upright ? undefined : kana / all > 0.05 ? 'ja' : hangul / all > 0.2 ? 'ko' : 'zh',
  }
}

// The first sentence goes beside the name and what follows it opens the first passage. "Dr. A" is not a sentence.
function opening(summary) {
  const [first = '', ...rest] = paragraphs(summary)
  const m = first.match(/^(.{20,}?[.!?…؟](?=\s|$)|.{6,}?[。！？])\s*([\s\S]*)$/u)
  const line = m ? m[1] : first
  if (line.length > 200) return { line: '', rest: paragraphs(summary) }
  return { line, rest: [m ? m[2] : '', ...rest].filter(Boolean) }
}

// A short name is written in one column, a line for each word; a long one in two.
export function nameColumns(name) {
  const words = name.split(/\s+/).flatMap((w) => (w.length > 12 ? w.split(/(?<=[-–])/u) : [w])).filter(Boolean)
  const long = words.length > 2 || name.length > 22
  if (!long) return [words]
  if (words.length < 2) return [words]
  let best = 1
  let least = Infinity
  for (let i = 1; i < words.length; i++) {
    const uneven = Math.abs(words.slice(0, i).join('').length - words.slice(i).join('').length) + Math.abs(2 * i - words.length) * 2 + (/[-–]$/.test(words[i - 1]) ? 30 : 0) // a double surname stays together
    if (uneven <= least) [best, least] = [i, uneven]
  }
  return [words.slice(0, best), words.slice(best)]
}
const wideLetter = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u
// How wide a word is, in letters of ordinary width
export const breadth = (text) => [...text].reduce((n, c) => n + (wideLetter.test(c) ? 1.75 : /\p{M}/u.test(c) ? 0 : /[MWmw@]/.test(c) ? 1.4 : /[iljtfrI.' -]/.test(c) ? 0.66 : 1), 0)

// What is cut into the name's seal: the whole of a short Han, kana or Hangul name, otherwise the initials.
export function sealText(name) {
  const bare = [...name.replace(/[^\p{L}\p{N}\s-]/gu, '')]
  if (bare.filter((c) => wideLetter.test(c)).length / (bare.length || 1) > 0.5 && bare.length <= 4) return bare.filter((c) => c.trim())
  return name.split(/[\s-]+/).map((w) => [...w].find((c) => /[\p{L}\p{N}]/u.test(c))).filter(Boolean).slice(0, 4).map((c) => c.toUpperCase())
}

export function makeModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const { line, rest } = opening(basics.summary)
  const latest = work[0] ? [work[0].position, work[0].name].filter(Boolean).join(', ') : ''
  const title = {
    name: basics.name,
    line: line || basics.label || latest,
    label: line ? basics.label : '',
    place: place(basics.location),
  }

  const links = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || 'Profile', text: p.username && p.username.length < 40 ? p.username : plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const wanted = Array.isArray(settings?.sections) ? settings.sections : Object.keys(PARTS)
  const has = (k) => wanted.includes(k)
  const side = extras.sideProject.name ? { ...extras.sideProject, highlights: [], keywords: [], side: true } : null

  const papers = [
    rest.length && { text: rest },
    extras.why && { title: 'Why I do this', text: paragraphs(extras.why) },
    extras.how && { title: 'How I work', text: paragraphs(extras.how) },
    (extras.outside || interests.length) && {
      title: 'Outside work',
      text: paragraphs(extras.outside),
      list: interests.map((x) => (x.keywords.length ? `${x.name} (${x.keywords.join(', ')})` : x.name)),
    },
    extras.next && !(has('contact') && links.length) && { title: 'What I want next', text: paragraphs(extras.next) },
  ].filter(Boolean)

  const dated = (x) => (x.startDate || x.endDate ? period(x.startDate, x.endDate) : '')
  const jobs = work.map((w) => ({ ...w, title: w.position || w.name, by: w.position ? w.name : '', years: dated(w), year: year(w.startDate || w.endDate), current: Boolean(w.startDate && !w.endDate) }))
  const full = jobs.length > TOLD ? TOLD - 1 : jobs.length
  const early = jobs.slice(full)
  const span = early.flatMap((j) => [year(j.startDate), year(j.endDate)]).filter(Boolean).sort()

  // groups that are only a name share a column
  const bare = skills.filter((g) => !g.keywords.length)
  const groups = [...skills.filter((g) => g.keywords.length), ...(bare.length ? [{ name: '', keywords: bare.map((g) => g.name) }] : [])]
  // one tree to a column, and never more than six trees
  const per = Math.ceil(groups.length / 6)
  const columns = Array.from({ length: Math.ceil(groups.length / (per || 1)) }, (_, i) => groups.slice(i * per, (i + 1) * per))

  const works = [...projects, ...(side ? [side] : [])].map((p) => ({ ...p, years: dated(p) }))
  const data = {
    about: papers.length && { papers },
    experience: jobs.length && { jobs, told: jobs.slice(0, full), early: early.length ? { list: early, years: span.length ? [...new Set([span[0], span.at(-1)])].join('–') : '' } : null },
    projects: works.length && { works },
    skills: groups.length && { columns },
    education: education.length && {
      courses: education.map((e) => {
        const course = [e.studyType, e.area].filter(Boolean).join(', ')
        return { title: course || e.institution, by: course ? e.institution : '', years: dated(e), url: e.url }
      }),
    },
    contact: links.length && { links, next: paragraphs(extras.next) },
  }
  const parts = Object.keys(PARTS).filter((k) => has(k) && data[k]).map((k) => ({ kind: k, title: PARTS[k], ...data[k] }))
  const sample = [basics.name, basics.label, basics.summary, ...work.flatMap((w) => [w.name, w.position, w.summary]), ...projects.map((p) => p.description)].join(' ')
  return { title, parts, ...script(sample) }
}

// ---- colours ------------------------------------------------------------

const HEX = /^#[0-9a-f]{6}$/i
const COLOURS = { paper: '#ece2ca', ink: '#1b1a18', silk: '#3c4a59', seal: '#b7311e', table: '#211c17' }
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const light = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

// A colour is taken only if the writing stays readable with it.
export function palette(colors) {
  const c = { ...COLOURS }
  for (const k of Object.keys(c)) if (HEX.test(colors?.[k] || '')) c[k] = colors[k]
  if (contrast(c.paper, c.ink) < 7) [c.paper, c.ink] = [COLOURS.paper, COLOURS.ink]
  if (contrast(c.paper, c.seal) < 4) c.seal = contrast(c.paper, COLOURS.seal) < 4 ? c.ink : COLOURS.seal
  if (contrast(c.table, COLOURS.paper) < 7) c.table = COLOURS.table
  if (light(c.silk) > 0.3) c.silk = COLOURS.silk
  return { css: Object.fromEntries(Object.entries(c).map(([k, v]) => [`--${k}`, v])), table: c.table, brush: { paper: rgb(c.paper), ink: rgb(c.ink), seal: rgb(c.seal) } }
}
