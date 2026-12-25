// Turns a résumé into the things this chart can show. Nothing here looks at the screen or the clock,
// so the page built ahead of time and the page in the browser say the same.
import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['reader', 'ports', 'lights', 'explanation', 'directions', 'weather', 'islet', 'beyond', 'imprint']
const LEAF = 70 // words a note holds before it has to be turned over
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/

export const isRtl = (text) => RTL.test(String(text || '').replace(/[^\p{L}]/gu, '').slice(0, 1))
// letters the Fell types do not have
export const isForeign = (text) => /[^\u0000-\u00ff\u0131\u0152\u0153\u02c6\u02da\u02dc\u2000-\u206f\u20ac\u2122]/.test(String(text || ''))

const words = (t) => t.split(/\s+/).filter(Boolean).length

// A text longer than one leaf is cut at the ends of sentences, or between words if a sentence is that long.
function pieces(text) {
  if (words(text) <= LEAF) return [text]
  const out = []
  let cur = ''
  const flush = () => cur && (out.push(cur), (cur = ''))
  for (const part of text.match(/[^.!?。]+[.!?。]*\s*/g) || [text]) {
    const t = part.trim()
    if (!t) continue
    if (words(t) > LEAF) {
      flush()
      const w = t.split(/\s+/)
      for (let i = 0; i < w.length; i += LEAF) out.push(w.slice(i, i + LEAF).join(' '))
    } else if (cur && words(cur) + words(t) > LEAF) {
      flush()
      cur = t
    } else cur = cur ? `${cur} ${t}` : t
  }
  flush()
  return out
}

// Lays blocks of text out on leaves of about seventy words.
function leaves(blocks) {
  const flat = blocks.flatMap((b) => pieces(b.text).map((text) => ({ ...b, text })))
  const out = []
  let count = 0
  for (const b of flat) {
    const n = words(b.text)
    if (!out.length || count + n > LEAF) {
      out.push([])
      count = 0
    }
    out[out.length - 1].push(b)
    count += n
  }
  return out
}

const p = (text) => ({ kind: 'p', text })
const li = (text) => ({ kind: 'li', text })

const flat = (t) => ` ${t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `
const mentions = (hay, needle) => {
  const n = flat(needle)
  return n.trim().length > 3 && hay.includes(n)
}
// "Waterfronts" is found in "waterfront repair", "Drawing" in "drawings"
const stem = (w) => (w.length > 4 ? w.replace(/(ings?|es|s)$/, '') : w)
const stems = (t) => flat(t).trim().split(' ').filter(Boolean).map(stem)
const named = (hay, term) => {
  const t = stems(term)
  return t.length > 0 && t.join('').length > 1 && t.every((w) => hay.has(w))
}

const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')

export const yearsAt = (date, end) => {
  if (!date) return null
  const [y, m, d] = String(date).split('-').map(Number)
  return y + (m ? (m - 1) / 12 : end ? 0.5 : 0) + (d ? d / 365 : 0)
}

function overlap(a, b) {
  const s1 = yearsAt(a.startDate || a.endDate)
  const s2 = yearsAt(b.startDate || b.endDate)
  if (s1 === null || s2 === null) return 0
  const far = 9999
  // a year on its own covers that whole year
  const end = (x) => (x.endDate ? yearsAt(x.endDate) + (x.endDate.length === 4 ? 1 : 0.08) : far)
  const e1 = a.endDate ? end(a) : s1 + 1
  return Math.min(e1, end(b)) - Math.max(s1, s2)
}

export function buildModel(resume, settings) {
  const { basics, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)

  // Résumés list the newest first; a voyage is told from its start.
  let work = on('ports') ? [...resume.work].reverse() : []
  if (work.every((w) => w.startDate)) work = work.map((w, i) => [w, i]).sort((a, b) => a[0].startDate.localeCompare(b[0].startDate) || a[1] - b[1]).map((x) => x[0])

  const sentence = (basics.summary.match(/^[\s\S]*?[.!?。](?=\s|$)/) || [basics.summary])[0].trim()
  const dedication = sentence && sentence.length <= 170 ? sentence : ''
  const rest = dedication ? basics.summary.trim().slice(sentence.length).trim() : basics.summary

  const lights = (on('lights') ? projects : []).map((j) => {
    const text = flat([j.name, j.description, ...j.highlights].join(' '))
    let port = work.findIndex((w) => mentions(flat([w.summary, ...w.highlights].join(' ')), j.name) || mentions(text, w.name))
    if (port < 0) {
      let best = 0
      work.forEach((w, i) => {
        const o = overlap(j, w)
        if (o > best + 0.01) {
          best = o
          port = i
        }
      })
    }
    return {
      name: j.name,
      url: j.url,
      when: period(j.startDate, j.endDate),
      keywords: j.keywords,
      port,
      leaves: leaves([...paragraphs(j.description).map(p), ...j.highlights.map(li)]),
    }
  })

  const ports = work.map((w, i) => {
    const mine = lights.map((l, n) => (l.port === i ? n : -1)).filter((n) => n >= 0)
    const said = new Set(
      stems([w.position, w.summary, ...w.highlights, ...mine.flatMap((n) => [lights[n].name, ...lights[n].keywords, ...lights[n].leaves.flat().map((b) => b.text)])].join(' '))
    )
    return {
      name: w.name,
      url: w.url,
      title: w.position,
      when: period(w.startDate, w.endDate),
      start: w.startDate,
      end: w.endDate,
      lights: mine,
      skills: (on('explanation') ? skills : []).map((k, n) => ([k.name, ...k.keywords].some((t) => named(said, t)) ? n : -1)).filter((n) => n >= 0),
      leaves: leaves([...paragraphs(w.summary).map(p), ...w.highlights.map(li)]),
    }
  })

  const where = place(basics.location)
  const side = extras.sideProject
  const outside = on('weather') ? extras.outside : ''
  const waters = on('weather') ? interests.map((i) => i.name).slice(0, 6) : []

  return {
    name: basics.name,
    label: basics.label,
    dedication,
    where,
    rtl: isRtl(basics.name),
    home: {
      // the earliest school: that is where a voyage begins
      name: education[education.length - 1]?.institution || basics.location.city || 'Home Port',
      plain: !education.length && !basics.location.city,
      where,
      schools: education.map((e) => ({ name: e.institution, url: e.url, degree: degree(e), when: period(e.startDate, e.endDate) })),
    },
    ports,
    lights,
    reader: on('reader') ? [...paragraphs(rest), ...paragraphs(extras.why)] : [],
    skills: on('explanation') ? skills : [],
    explained: on('explanation'),
    directions: on('directions') ? leaves(paragraphs(extras.how).map(p)) : [],
    weather: leaves(paragraphs(outside).map(p)),
    waters,
    islet: on('islet') && side.name ? { name: side.name, url: side.url, leaves: leaves(paragraphs(side.description).map(p)) } : null,
    beyond: on('beyond') ? leaves(paragraphs(extras.next).map(p)) : [],
    links: on('imprint')
      ? [
          basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
          basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
          ...basics.profiles.map((x) => ({ name: x.network || host(x.url), text: x.username || plainUrl(x.url), href: x.url })),
        ].filter(Boolean)
      : [],
  }
}
