// Turns a résumé into a tower: which levels it has, how high each one is, and what hangs there.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const PARTS = ['about', 'experience', 'projects', 'skills', 'education', 'contact']
export const JOBS_SHOWN = 8
export const SHOPS_SHOWN = 12
const HEX = /^#[0-9a-f]{6}$/i

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
export const isRtl = (text) => RTL.test(String(text || '').replace(/[^\p{L}]/gu, '').slice(0, 1))
// scripts whose letters join or combine: these light a word at a time, never a letter at a time
const JOINED = /[\u0600-\u08ff\u0900-\u0dff\u0e00-\u109f\u1780-\u17ff\ufb50-\ufdff\ufe70-\ufefc]/
export const isJoined = (text) => JOINED.test(text)

// how wide a letter is in the sign face, in ems. Close enough to size a sign before any font has loaded.
const wide = (ch) => {
  if (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/.test(ch)) return 1.04
  if (/[ilIj.,'’|!:;]/.test(ch)) return 0.32
  if (/[mwMW@%—]/.test(ch)) return 0.92
  if (/[frt\-() ]/.test(ch)) return 0.42
  if (/\p{Lu}|\d/u.test(ch)) return 0.68
  return 0.62
}
export const ems = (text) => [...text].reduce((n, ch) => n + wide(ch), 0)

// Breaks words into at most `most` lines so that the longest line is as short as it can be.
function balance(words, most) {
  let best = { cuts: [], em: words.reduce((n, w) => n + w.em, 0) }
  const measure = (cuts) => {
    let longest = 0
    let from = 0
    for (const c of [...cuts, words.length]) {
      longest = Math.max(longest, words.slice(from, c).reduce((n, w) => n + w.em, 0))
      from = c
    }
    return longest
  }
  const walk = (cuts, start) => {
    const em = measure(cuts)
    // one more line has to earn its place
    if (cuts.length > best.cuts.length ? em < best.em * 0.86 : em < best.em) best = { cuts, em }
    if (cuts.length < most - 1) for (let i = start; i < words.length; i++) walk([...cuts, i], i + 1)
  }
  walk([], 1)
  return best
}

function nameSign(name) {
  // a double name may break after its hyphen
  const words = name
    .split(/\s+/)
    .flatMap((w) => w.split(/(?<=\p{L}{3}-)(?=\p{L}{3})/u).map((text, i, all) => ({ text, space: i === all.length - 1 })))
    .slice(0, 12)
    .map((w) => ({ ...w, em: ems(w.text) + (w.space ? 0.3 : 0) }))
  const total = words.reduce((n, w) => n + w.em, 0)
  const broad = total <= 10.5 ? { cuts: [], em: total } : balance(words, 2)
  const narrow = balance(words, 3)
  return { words, broad, narrow }
}

// The first sentence goes on the small board under the name; the rest is told on the long one.
function opening(summary) {
  const [first = '', ...rest] = paragraphs(summary)
  const m = first.match(/^.{12,170}?[.!?。؟](?=\s|$)/su)
  const sentence = m ? m[0] : first.length <= 170 ? first : ''
  const left = first.slice(sentence.length).trim()
  return { sentence, rest: [left, ...rest].filter(Boolean) }
}

// Words the city wears on its far signs: the person's own trades and skills, short enough to stack.
function cityWords({ skills, projects, work, basics }) {
  const all = [...skills.flatMap((k) => k.keywords), ...projects.flatMap((p) => p.keywords), ...skills.map((k) => k.name), ...work.map((w) => w.position), basics.label]
  return [...new Set(all.map((t) => t.trim()))].filter((t) => t.length > 1 && t.length <= 15).slice(0, 14)
}

export function tower(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : PARTS
  const on = (k) => wanted.includes(k)

  const { sentence, rest } = opening(basics.summary)
  const account = [...rest, ...paragraphs(extras.why)]
  const outside = paragraphs(extras.outside)
  const asides = [
    ['How I work', paragraphs(extras.how)],
    ['Away from work', outside.length ? outside : interests.length ? [interests.map((i) => i.name).join(', ')] : []],
    ['What comes next', paragraphs(extras.next)],
  ].filter(([, t]) => t.length)

  const shops = projects.map((p) => ({ ...p, when: period(p.startDate, p.endDate), link: plainUrl(p.url) }))
  if (extras.sideProject.name) shops.push({ ...extras.sideProject, highlights: [], keywords: [], when: '', link: plainUrl(extras.sideProject.url), side: true })

  // skills given without any keywords are signs themselves, on one stall with no name
  const stalls = skills.some((k) => k.keywords.length) ? skills : skills.length ? [{ name: '', keywords: skills.map((k) => k.name) }] : []

  const doors = education.map((e) => {
    const degree = [e.studyType, e.area].filter(Boolean).join(', ')
    return { ...e, degree, when: period(e.startDate, e.endDate) }
  })
  const jobs = work.map((w) => ({
    ...w,
    from: w.startDate ? w.startDate.slice(0, 4) : '',
    to: w.endDate ? w.endDate.slice(0, 4) : w.startDate ? 'now' : '',
  }))
  const links = [
    basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  // from the pavement up: every level stands as many storeys above the last as it needs
  const up = [
    on('contact') && links.length && { id: 'contact', name: 'Contact', rise: 0 },
    on('education') && doors.length && { id: 'education', name: 'Education', rise: 1 },
    on('skills') && stalls.length && { id: 'skills', name: 'Skills', rise: 3 + Math.min(doors.length, 4) },
    on('projects') && shops.length && { id: 'projects', name: 'Projects', rise: 4 + Math.min(stalls.length, 8) * 2 },
    on('experience') && jobs.length && { id: 'experience', name: 'Experience', rise: 5 + Math.min(shops.length, 10) },
    { id: 'roof', name: 'Rooftop', rise: 6 + Math.min(jobs.length, JOBS_SHOWN) * 2 },
  ].filter(Boolean)
  let storey = 0
  const levels = up.map((l) => ({ ...l, storey: (storey += l.rise) })).reverse()

  const colors = settings?.colors || {}
  return {
    basics,
    levels,
    has: (id) => levels.some((l) => l.id === id),
    sign: nameSign(basics.name),
    rtl: isRtl(basics.name),
    where: place(basics.location),
    sentence: on('about') ? sentence : '',
    account: on('about') ? account : [],
    asides: on('about') ? asides : [],
    jobs,
    shops,
    stalls,
    doors,
    links,
    words: settings?.cityWords === false ? [] : cityWords(resume),
    first: HEX.test(colors.first || '') ? colors.first : '#ff2e88',
    second: HEX.test(colors.second || '') ? colors.second : '#ffd319',
    rain: typeof settings?.rain === 'number' && settings.rain >= 0 && settings.rain <= 1 ? settings.rain : 1,
    glitch: settings?.glitch !== false,
  }
}

export const storeyName = (n) => (n > 0 ? String(n) : 'G')
