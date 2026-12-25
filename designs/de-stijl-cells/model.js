// Turns a résumé and the settings into what the composition needs.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { SECTIONS } from './layout'

const LABELS = { about: 'About', experience: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const COLORS = { field: '#f7f5ee', line: '#111111', red: '#d62a1e', blue: '#1b4a9c', yellow: '#f3c613', rest: '#dcdcd6' }
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i

// widths of Jost Bold capitals in hundredths of an em, so a name can be fitted without measuring it
const WIDTHS = { A: 74, B: 66, C: 70, D: 73, E: 60, F: 55, G: 81, H: 79, I: 32, J: 33, K: 70, L: 53, M: 89, N: 79, O: 82, P: 62, Q: 86, R: 65, S: 63, T: 56, U: 70, V: 74, W: 107, X: 69, Y: 66, Z: 62, ' ': 30, '-': 22, '.': 32, ',': 32, "'": 31, '&': 75 }
const CJK = /[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/
export const ems = (text) => {
  let n = 0
  for (const ch of String(text).toUpperCase().normalize('NFD').replace(/\p{M}/gu, '')) n += WIDTHS[ch] || (CJK.test(ch) ? 102 : 78)
  return n / 100
}

// The narrowest a name can be when set in at most n lines, in em. Lines break after spaces and hyphens.
function widest(name, n) {
  const parts = name.match(/[^\s-]+-?|-/g) || [name]
  const spaced = name.split(/\s+/).map((w) => (w.match(/[^-]+-?|-/g) || [w]).length)
  const gapAfter = new Set()
  spaced.reduce((sum, c) => (gapAfter.add(sum + c - 1), sum + c), 0)
  const width = (a, b) => {
    let w = 0
    for (let i = a; i < b; i++) w += ems(parts[i]) + (i < b - 1 && gapAfter.has(i) ? 0.3 : 0)
    return w
  }
  const split = (from, lines) => {
    if (lines === 1) return width(from, parts.length)
    let best = width(from, parts.length)
    for (let i = from + 1; i < parts.length; i++) best = Math.min(best, Math.max(width(from, i), split(i, lines - 1)))
    return best
  }
  // scripts written without spaces may break anywhere
  if (CJK.test(name) && parts.length === 1) return Math.ceil([...name].length / n) * 1.04
  // more than a dozen words would take too long to try every break
  if (parts.length > 14) return Math.max(ems(name) / n + 2, ...parts.map(ems))
  return split(0, n)
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g
const isRtl = (text) => (text.match(RTL) || []).length > text.replace(/[\s\d\p{P}]/gu, '').length / 2

// "One. Two." -> "One."
function firstSentence(text) {
  const line = text.replace(/\s+/g, ' ').trim()
  const m = line.match(/^.{20,}?(?:[.!?؟۔](?=\s|$)|[。！？])/u) || line.match(/^.+?[。！？]/u)
  return m ? m[0] : line
}

// black or white, whichever reads better on a colour
function ink(hex) {
  const h = hex.length === 4 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1)
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.0556 ? '#ffffff' : '#111111'
}

const size = (...texts) => texts.flat().join('').length / 400

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS

  const colors = { ...COLORS }
  for (const k in COLORS) if (HEX.test(settings?.colors?.[k])) colors[k] = settings.colors[k]
  const labels = { ...LABELS }
  for (const k in LABELS) {
    const own = settings?.labels?.[k]
    if (typeof own === 'string' && own.trim()) labels[k] = own.trim()
  }

  const text = paragraphs(basics.summary)
  const current = work[0] && !work[0].endDate ? [work[0].position, work[0].name].filter(Boolean).join(', ') : ''
  const line = basics.summary ? firstSentence(text[0]) : basics.label || current
  const where = place(basics.location)
  const notes = [
    ['Why I do this', paragraphs(extras.why)],
    ['How I work', paragraphs(extras.how)],
    ['Outside work', extras.outside ? paragraphs(extras.outside) : interests.length ? [interests.map((i) => i.name).join(', ')] : []],
    ['What I want next', paragraphs(extras.next)],
  ].filter(([, p]) => p.length)
  const side = extras.sideProject.name ? extras.sideProject : null
  const about = {
    title: basics.summary ? basics.label : '',
    where,
    text: text.length === 1 && text[0].replace(/\s+/g, ' ') === line ? [] : text,
    notes,
    side,
  }

  const links = [
    basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const jobs = work.map((w) => ({ ...w, when: period(w.startDate, w.endDate) }))
  const pieces = projects.map((p) => ({ ...p, when: period(p.startDate, p.endDate) }))
  const years = [...work.flatMap((w) => [w.startDate, w.endDate]), ...projects.map((p) => p.endDate)].filter(Boolean).map((d) => Number(d.slice(0, 4)))
  const span = work.some((w) => w.startDate) && years.length ? Math.max(...years) - Math.min(...years) : 0

  // how much each part holds: this is what draws the picture
  const raw = {
    experience: work.length ? work.reduce((n, w) => n + 1 + size(w.summary, w.highlights), 0) + span * 0.12 : 0,
    projects: projects.reduce((n, p) => n + 1 + size(p.description, p.highlights), 0),
    skills: skills.reduce((n, g) => n + 0.3 + g.keywords.length * 0.3, 0),
    education: education.length * 0.9,
    contact: links.length * 0.4,
  }
  const weights = {}
  for (const k in raw) weights[k] = wanted.includes(k) ? raw[k] : 0
  const has = {}
  for (const k in weights) has[k] = weights[k] > 0
  has.about = true

  const name = basics.name.trim()
  return {
    name,
    line,
    colors,
    inks: Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, ink(v)])),
    labels,
    weights,
    has,
    opens: { ...has, about: wanted.includes('about') && Boolean(about.title || where && basics.summary || about.text.length || notes.length || side) },
    rtl: isRtl(name),
    fit: [1, 2, 3].map((n) => Math.round(widest(name, n) * 103) / 100),
    longName: widest(name, 2) > 9,
    about,
    jobs,
    pieces,
    skills,
    schools: education.map((e) => ({ ...e, title: [e.studyType, e.area].filter(Boolean).join(', '), when: period(e.startDate, e.endDate) })),
    links,
    where,
  }
}
