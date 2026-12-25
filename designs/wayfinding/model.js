// Turns a résumé into zones, gates and the lines of the sign. Nothing here touches the browser.
import { paragraphs, period, place, plainUrl, host } from '../../lib/format'
import { GROUP_PICTOGRAMS } from './Glyphs'

const LETTERS = { about: 'A', experience: 'B', projects: 'C', skills: 'D', education: 'E', contact: '' }
const HEADINGS = {
  about: 'About',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
  contact: 'Contact',
}
const PER_LINE = 9 // a line of the sign stands for nine gates at most
const YELLOW = '#ffd21f'
const FIELDS = { experience: '#0b5fd6', projects: '#0f8a4b', skills: '#e2491d', education: '#ffffff', contact: '#111111' }

const isText = (v) => typeof v === 'string' && v.trim() !== ''
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

// ---- colour ----
const long = (hex) => (hex.length === 4 ? '#' + [...hex.slice(1)].map((c) => c + c).join('') : hex)
const luminance = (hex) =>
  [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
    const c = parseInt(long(hex).slice(1 + i * 2, 3 + i * 2), 16) / 255
    return sum + weight * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  }, 0)
// white or sign black, whichever reads better on this colour
const inkOn = (hex) => {
  const l = luminance(hex)
  return 1.05 / (l + 0.05) >= (l + 0.05) / (luminance('#111111') + 0.05) ? '#ffffff' : '#111111'
}

// ---- text ----
// A rough width of a text in ems of the heavy face, so a line can be sized before it is measured.
const ems = (text) =>
  [...String(text)].reduce((w, c) => {
    if (/[\u1100-\u11ff\u2e80-\ud7af\uf900-\ufaff\uff00-\uffef]/.test(c)) return w + 1.02
    if (/[ilj.,:;'’|!]/.test(c)) return w + 0.31
    if (/[ftr()\-\s]/.test(c)) return w + 0.4
    if (/[mwMW]/.test(c)) return w + 0.9
    if (/\p{Lu}/u.test(c)) return w + 0.68
    return w + 0.6
  }, 0)
export const width = (text) => Math.max(1, ems(text)).toFixed(2)
export const longestWord = (text) => Math.max(1, ...String(text).split(/[\s-]+/).map(ems)).toFixed(2)

// Half minutes at 220 words a minute, never less than one half. Scripts without spaces count two signs as a word.
function halves(...parts) {
  const text = parts.flat().filter(Boolean).join(' ')
  const dense = (text.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g) || []).length
  const words = text.replace(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g, ' ').split(/\s+/).filter(Boolean).length + dense / 2
  return Math.max(1, Math.round(words / 110))
}
export const minutes = (n) => `${n / 2} min`
export const minutesSpoken = (n) => (n === 1 ? 'half a minute to read' : n === 2 ? '1 minute to read' : `${n / 2} minutes to read`)

// The first sentence stands alone on the sign; what is left is the paragraph below it.
function split(summary) {
  const [first = '', ...rest] = paragraphs(summary)
  const hit = first.match(/^[\s\S]+?(?:[.!?؟।](?=\s)|[。！？])/)
  const sentence = hit ? hit[0] : first
  return { sentence, rest: [first.slice(sentence.length).trim(), ...rest].filter(Boolean) }
}

// The first letter that has a direction decides which way the whole sign runs.
function readsRightToLeft(text) {
  const c = text.match(/\p{L}/u)?.[0]
  return Boolean(c && /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/.test(c))
}

// ---- which job a project belongs to ----
const same = (a, b) => {
  const n = Math.min(a.length, b.length)
  return [a.slice(0, n), b.slice(0, n)]
}
const notBefore = (a, b) => {
  const [x, y] = same(a, b)
  return x >= y
}
function within(p, job) {
  if (!p.startDate || !job.startDate || !notBefore(p.startDate, job.startDate)) return false
  if (!job.endDate) return true
  return notBefore(job.endDate, p.endDate || p.startDate)
}
const names = (text, name) => {
  if (name.length < 4) return false
  const safe = name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?<![\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}])`, 'u').test(text.toLowerCase())
}
function jobOf(p, work, chosen) {
  if (chosen === false) return null
  if (isText(chosen)) {
    const i = work.findIndex((w) => w.name === chosen)
    return i < 0 ? null : { job: i, why: 'told' }
  }
  const said = [p.description, ...p.highlights].join(' ')
  const named = work.findIndex((w) => names([w.summary, ...w.highlights].join(' '), p.name) || names(said, w.name))
  if (named >= 0) return { job: named, why: 'named' }
  // the years only settle it when they fit one job and no other
  const fits = work.map((w, i) => (within(p, w) ? i : -1)).filter((i) => i >= 0)
  return fits.length === 1 ? { job: fits[0], why: 'years' } : null
}

// Every skill group gets a pictogram of its own, by its name where that says enough.
function pictogramsFor(skills, chosen) {
  const used = new Set()
  const all = Object.keys(GROUP_PICTOGRAMS)
  const picks = skills.map((k) => (all.includes(chosen?.[k.name]) ? chosen[k.name] : null))
  picks.forEach((p) => p && used.add(p))
  const take = (i, p) => {
    picks[i] = p
    used.add(p)
  }
  skills.forEach((k, i) => {
    const hit = !picks[i] && all.find((p) => !used.has(p) && GROUP_PICTOGRAMS[p].test(k.name))
    if (hit) take(i, hit)
  })
  skills.forEach((k, i) => {
    if (!picks[i]) take(i, all.find((p) => !used.has(p)) || all[i % all.length])
  })
  return picks
}

export function build(resume, settings = {}) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const { sentence, rest } = split(basics.summary)
  const outside = extras.outside || interests.map((i) => i.name).join(', ')
  const notes = [
    ['Why I do this', extras.why],
    ['How I work', extras.how],
    ['Away from work', outside],
    ['Where next', extras.next],
  ].filter(([, text]) => text)
  const side = extras.sideProject

  const contact = [
    basics.email && { kind: 'envelope', name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { kind: 'globe', name: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ kind: 'badge', name: p.network || host(p.url), text: p.username || plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const raw = {
    about: [
      {
        title: basics.name,
        second: basics.label,
        sentence,
        rest,
        notes,
        label: basics.label,
        where: place(basics.location),
        read: halves(basics.name, basics.label, basics.summary, ...notes.flat()),
      },
    ],
    experience: work.map((w) => ({
      title: w.position || w.name,
      second: w.position ? w.name : '',
      when: period(w.startDate, w.endDate),
      plates: [...paragraphs(w.summary), ...w.highlights],
      url: w.url,
      read: halves(w.position, w.name, w.summary, w.highlights),
    })),
    projects: [
      ...projects.map((p) => ({
        title: p.name,
        second: p.keywords.join(', '),
        when: period(p.startDate, p.endDate),
        plates: [...paragraphs(p.description), ...p.highlights],
        url: p.url,
        job: jobOf(p, work, settings.projectJobs?.[p.name]),
        read: halves(p.name, p.description, p.highlights, p.keywords),
      })),
      ...(side.name
        ? [{ title: side.name, second: 'Side project', when: '', plates: paragraphs(side.description), url: side.url, read: halves(side.name, side.description) }]
        : []),
    ],
    skills: skills.length
      ? [{ groups: skills.map((k, i) => ({ ...k, pictogram: pictogramsFor(skills, settings.pictograms)[i] })), read: halves(skills.flatMap((k) => [k.name, ...k.keywords])) }]
      : [],
    education: education.map((e) => {
      const degree = [e.studyType, e.area].filter(Boolean).join(', ')
      return {
        title: degree || e.institution,
        second: degree ? e.institution : '',
        when: period(e.startDate, e.endDate),
        plates: [],
        url: e.url,
        read: halves(degree, e.institution),
      }
    }),
    contact: contact.length ? [{ contact, read: halves(contact.flatMap((c) => [c.name, c.text])) }] : [],
  }

  const wanted = Array.isArray(settings.sections) && settings.sections.some((k) => k in LETTERS) ? settings.sections : Object.keys(LETTERS)
  // the sign is always lettered in black, so a colour too dark for that is ignored
  const sign = HEX.test(settings.colors?.sign || '') && inkOn(settings.colors.sign) === '#111111' ? settings.colors.sign : YELLOW
  const gates = []
  const zones = Object.keys(LETTERS)
    // gate A always stands: it is where the name is
    .filter((key) => raw[key].length && (key === 'about' || wanted.includes(key)))
    .map((key) => {
      const letter = LETTERS[key]
      const list = raw[key]
      const title = isText(settings.headings?.[key]) ? settings.headings[key].trim() : HEADINGS[key]
      const pick = settings.colors?.[key]
      const field = key === 'about' ? sign : key in FIELDS && HEX.test(pick || '') ? pick : FIELDS[key]
      const zone = { key, letter, title, field, ink: inkOn(field) }
      zone.gates = list.map((g, i) => {
        const code = list.length > 1 ? `${letter}${i + 1}` : letter
        const gate = { ...g, zone: key, code, id: letter ? `gate-${code.toLowerCase()}` : 'information', index: gates.length, nth: i + 1, of: list.length }
        gate.title = gate.title || title
        gates.push(gate)
        return gate
      })
      return zone
    })

  const secondLine = (z) => {
    if (isText(settings.secondLines?.[z.key])) return settings.secondLines[z.key].trim()
    if (z.key === 'about') return basics.name
    if (z.key === 'skills') return skills.map((k) => k.name).join(', ')
    if (z.key === 'contact') return 'Information point'
    return z.gates.length === 1 ? z.gates[0].second || z.gates[0].title : ''
  }
  const lines = zones.flatMap((z) => {
    const out = []
    for (let i = 0; i < z.gates.length; i += PER_LINE) {
      const part = z.gates.slice(i, i + PER_LINE)
      const split = z.gates.length > PER_LINE
      const a = part[0].nth
      const b = part[part.length - 1].nth
      out.push({
        id: `${z.key}-${i}`,
        zone: z,
        gates: part,
        code: split ? `${z.letter}${a}${b > a ? `–${b}` : ''}` : z.letter,
        title: z.title,
        second: (split && b > a && `Gates ${a} to ${b}`) || secondLine(z) || (part.length > 1 ? `${part.length} gates` : part[0].title),
      })
    }
    return out
  })

  // the signs between a project and the job it belongs to, in both directions
  const jobs = zones.find((z) => z.key === 'experience')?.gates || []
  const made = zones.find((z) => z.key === 'projects')?.gates || []
  const NOTE = { named: 'The job that goes with it', told: 'The job that goes with it', years: 'The job in the same years' }
  const BACK = { named: 'A project from this job', told: 'A project from this job', years: 'A project in the same years' }
  for (const g of made) {
    const to = g.job && jobs[g.job.job]
    if (!to) continue
    g.signs = [{ to: to.index, code: to.code, title: to.second || to.title, note: NOTE[g.job.why] }]
    to.signs = [...(to.signs || []), { to: g.index, code: g.code, title: g.title, note: BACK[g.job.why] }]
  }

  const rtl = settings.direction === 'rtl' || (settings.direction !== 'ltr' && readsRightToLeft(`${basics.name} ${basics.summary}`))
  return { name: basics.name, zones, gates, lines, sign, rtl }
}

// Which way a sign points, in degrees clockwise from straight up, by how many places off the goal is.
// Later: across, then slanting down, then down. Earlier: across the other way, slanting up, then up.
export function heading(steps) {
  const far = Math.abs(steps)
  if (steps > 0) return far === 1 ? 90 : far < 4 ? 135 : 180
  return far === 1 ? 270 : far < 4 ? 315 : 0
}
