// Turns a résumé into the scenes of this design. A part with nothing in it gets no scene.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
const DEFAULTS = {
  paper: '#fdf7ea',
  ink: '#2e1b10',
  orange: '#e2711d',
  brown: '#6b3a1e',
  mustard: '#e0a526',
  avocado: '#7a8b2e',
  cream: '#f3e3c3',
}
// the order the bands lie in, from one side of the ribbon to the other
export const BANDS = ['orange', 'brown', 'mustard', 'avocado', 'cream']
const PER_SCENE = 4
const WORDS = 80

// ---- colours ----
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const rgb = (hex) => {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
}
const light = (c) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
// Ink or cream, whichever reads better on this ground, pushed further until it reads well enough.
function readable(ground, ink, cream) {
  const g = rgb(ground)
  let c = contrast(rgb(ink), g) >= contrast(rgb(cream), g) ? rgb(ink) : rgb(cream)
  const end = light(c) < light(g) ? 0 : 255
  for (let i = 0; i < 20 && contrast(c, g) < 4.6; i++) c = c.map((v) => Math.round(v + (end - v) * 0.15))
  return `rgb(${c.join(' ')})`
}
export function palette(settings) {
  const given = settings?.colors || {}
  const c = {}
  for (const [k, v] of Object.entries(DEFAULTS)) c[k] = HEX.test(given[k]) ? given[k] : v
  const vars = {}
  for (const [k, v] of Object.entries(c)) vars[`--${k}`] = v
  for (const k of ['paper', ...BANDS]) vars[`--on-${k}`] = readable(c[k], c.ink, c.cream)
  return { colors: c, vars }
}

// ---- lettering ----
// Widths of the display face in hundredths of an em, so the name can be sized before any script runs.
const UPPER = [70, 76, 69, 77, 67, 63, 76, 83, 40, 59, 79, 65, 104, 73, 73, 68, 73, 76, 69, 76, 79, 73, 114, 81, 79, 73]
const LOWER = [65, 68, 54, 66, 56, 42, 64, 71, 37, 34, 70, 37, 105, 72, 66, 69, 68, 58, 59, 43, 69, 60, 93, 60, 62, 66]
const OTHER = { ' ': 20, '-': 57, '.': 30, "'": 26, '’': 30 }
export const isOther = (text) => /[^\u0000-\u024f\u1e00-\u1eff\u2000-\u206f]/.test(text)
const ems = (text) =>
  [...text.normalize('NFD')].reduce((n, ch) => {
    const c = ch.charCodeAt(0)
    if (c >= 65 && c <= 90) return n + UPPER[c - 65] / 100
    if (c >= 97 && c <= 122) return n + LOWER[c - 97] / 100
    if (OTHER[ch]) return n + OTHER[ch] / 100
    if (/\p{M}/u.test(ch)) return n
    if (/[\u2e80-\u9fff\uac00-\ud7af\u1100-\u11ff\uff00-\uffef]/.test(ch)) return n + 1
    return n + 0.74
  }, 0)

// Cuts pieces into at most `max` lines so that the longest line is as short as can be.
function cut(pieces, max) {
  const width = (a, b) => ems(pieces.slice(a, b).map((p) => p.text + (p.space ? ' ' : '')).join('').trim())
  let best = null
  const go = (from, left, breaks, longest) => {
    const whole = Math.max(longest, width(from, pieces.length))
    if (!best || whole < best.width - 0.4) best = { width: whole, breaks }
    if (left === 0) return
    for (let i = from + 1; i < pieces.length; i++) go(i, left - 1, [...breaks, i], Math.max(longest, width(from, i)))
  }
  go(0, Math.min(max, pieces.length) - 1, [], 0)
  return best
}

export function lettering(name) {
  const words = name.split(/\s+/).filter(Boolean).slice(0, 12)
  const whole = words.map((text) => ({ text, space: true }))
  // on a phone a double-barrelled name may also break after its hyphen
  const parts = words.flatMap((w) => {
    const bits = w.split(/(?<=[-‐–])(?=.)/)
    return bits.map((text, i) => ({ text, space: i === bits.length - 1 }))
  })
  const one = ems(name)
  const wide = one <= 8.4 ? { width: one, breaks: [] } : cut(whole, 2)
  const two = cut(whole, 2)
  const three = cut(parts, 3)
  const narrow = three.width < two.width * 0.78 ? { ...three, parts: true } : two
  // express both cuts in terms of the finer pieces
  const startOf = whole.map((_, w) => {
    let n = 0
    for (let i = 0; i < w; i++) n += words[i].split(/(?<=[-‐–])(?=.)/).length
    return n
  })
  const wideAt = new Set(wide.breaks.map((i) => startOf[i]))
  const narrowAt = new Set(narrow.parts ? narrow.breaks : narrow.breaks.map((i) => startOf[i]))
  return {
    pieces: parts.map((p, i) => ({ ...p, wide: wideAt.has(i), narrow: narrowAt.has(i) })),
    // a little more than the letters themselves, because they lean
    wide: Math.max(1.6, wide.width + 0.2).toFixed(2),
    narrow: Math.max(1.6, narrow.width + 0.2).toFixed(2),
    wideLines: wideAt.size + 1,
    narrowLines: narrowAt.size + 1,
  }
}

// ---- words ----
// Keeps the first `limit` words and hands back the rest. Scripts without spaces count two signs as a word.
export function capped(text, limit = WORDS) {
  const units = text.match(/[\u2e80-\u9fff\uff00-\uffef]{1,2}|[^\s\u2e80-\u9fff\uff00-\uffef]+|\s+/g) || []
  let words = 0
  for (let i = 0; i < units.length; i++) {
    if (!units[i].trim()) continue
    words++
    if (words > limit) return { shown: units.slice(0, i).join('').replace(/[\s.,;:，。、]+$/, ''), rest: units.slice(i).join('').trim(), words: limit }
  }
  return { shown: text, rest: '', words }
}
// One item's text: a lead and its points, 80 words in the open and the rest behind "More".
function item(lead, points) {
  const a = lead ? capped(lead) : { shown: '', rest: '', words: 0 }
  const out = { lead: a.shown, leadRest: a.rest, points: [], more: [] }
  let left = WORDS - a.words
  for (const p of points) {
    const n = capped(p, 10000).words
    if (!a.rest && !out.more.length && n <= left) {
      out.points.push(p)
      left -= n
    } else out.more.push(p)
  }
  return out
}
// The first sentence, when it is short enough to stand on its own.
function firstSentence(text) {
  const all = paragraphs(text)
  if (!all.length) return { first: '', rest: [] }
  const m = all[0].match(/^.+?[.!?。！？؟](?=\s|$|[^\x00-\u024f])/su)
  const first = m ? m[0] : all[0]
  if (capped(first, 32).rest) return { first: '', rest: all }
  return { first, rest: [all[0].slice(first.length).trim(), ...all.slice(1)].filter(Boolean) }
}

const groups = (list, n) => list.reduce((out, x, i) => (i % n ? out[out.length - 1].push(x) : out.push([x]), out), [])

export function scenes(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS

  const opening = firstSentence(basics.summary || extras.why)
  const about = {
    text: [...opening.rest, ...(basics.summary ? paragraphs(extras.why) : [])].map((p) => capped(p)),
    outside: extras.outside ? capped(extras.outside) : null,
    interests: interests.map((x) => [x.name, x.keywords.join(', ')].filter(Boolean).join(': ')),
  }
  const jobs = work.map((w) => ({
    title: w.position || w.name,
    at: w.position ? w.name : '',
    url: w.url,
    when: period(w.startDate, w.endDate),
    ...item(w.summary, w.highlights),
  }))
  const loops = projects.map((p) => ({
    title: p.name,
    url: p.url,
    when: period(p.startDate, p.endDate && p.startDate ? p.endDate : p.startDate || p.endDate),
    keywords: p.keywords,
    ...item(p.description, p.highlights),
  }))
  const side = extras.sideProject
  if (side.name) loops.push({ title: side.name, url: side.url, when: 'On the side', keywords: [], ...item(side.description, []) })

  const links = [
    basics.email && { label: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
  ].filter(Boolean)

  const parts = {
    about: about.text.length || about.outside || about.interests.length ? about : null,
    experience: jobs.length ? groups(jobs, PER_SCENE) : null,
    projects: loops.length ? groups(loops, PER_SCENE) : null,
    skills: skills.length || extras.how ? { groups: skills, how: extras.how ? capped(extras.how) : null } : null,
    education: education.length
      ? education.map((e) => ({
          course: [e.studyType, e.area].filter(Boolean).join(', ') || e.institution,
          at: e.studyType || e.area ? e.institution : '',
          url: e.url,
          when: period(e.startDate, e.endDate),
        }))
      : null,
    // the first link rides on the first band, the sixth joins it there
    contact: links.length || extras.next ? { rows: BANDS.map((b, i) => ({ band: b, links: links.filter((_, n) => n % 5 === i) })), any: links.length > 0, next: extras.next ? capped(extras.next) : null } : null,
  }
  for (const k of SECTIONS) if (!wanted.includes(k)) parts[k] = null

  return {
    hero: { name: basics.name, letters: lettering(basics.name), label: basics.label, place: place(basics.location), sentence: opening.first },
    ...parts,
  }
}

// Right-to-left when most of the letters that carry a direction do.
export function isRtl(resume) {
  const text = [resume.basics.name, resume.basics.label, resume.basics.summary].join(' ')
  const r = (text.match(/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g) || []).length
  const l = (text.match(/[A-Za-z\u00c0-\u024f\u0370-\u052f]/g) || []).length
  return r > l
}
