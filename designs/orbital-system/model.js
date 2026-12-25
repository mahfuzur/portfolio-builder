import { host, paragraphs, period, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'education', 'experience', 'skills', 'projects', 'outside', 'contact']
export const LIMIT = 120 // words printed on a surface before "read on"
const MOONS = 8 // moons that orbit on their own; the rest share one ring
const ROCKS = 40 // rocks in the belt

const COLORS = {
  space: '#0b1026',
  star: '#f5c95b',
  orbit: '#3a4a7a',
  text: '#e8ebf5',
  experience: '#c9643f',
  projects: '#4fb3a5',
}
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

const rgb = (hex) => {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1)
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}
export const mix = (a, b, t) => {
  const [x, y] = [rgb(a), rgb(b)]
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
export const alpha = (hex, a) => `rgba(${rgb(hex).join(',')},${a})`
const lum = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}
// the ink that reads best on a ground
const inkOn = (ground, a, b) => (contrast(ground, a) >= contrast(ground, b) ? a : b)

// scripts that join their letters, stack them or run right to left are never set on a curve
const NO_CURVE = /[\u0590-\u109f\u1780-\u18af\ufb1d-\ufdff\ufe70-\ufefc]/
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/
export const bends = (t) => !NO_CURVE.test(t)
export const isRtl = (t) => RTL.test(t)

// ---- words. A letter of a script written without spaces counts as half a word.
const TOKEN = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]|[^\s\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]+/g
const cost = (tok) => (/^[\u3040-\u9fff\uac00-\ud7af]$/.test(tok) ? 0.5 : 1)
export const words = (text) => (String(text || '').match(TOKEN) || []).reduce((n, t) => n + cost(t), 0)

// Keeps the first `limit` words of a list of blocks. Returns the blocks and whether anything was left out.
export function clamp(blocks, limit = LIMIT) {
  let left = limit
  const out = []
  for (const b of blocks) {
    if (left <= 0) return { blocks: out, cut: true }
    if (b.list) {
      const list = []
      for (const t of b.list) {
        if (left <= 0) break
        list.push(t)
        left -= words(t)
      }
      out.push({ ...b, list })
      if (list.length < b.list.length) return { blocks: out, cut: true }
      continue
    }
    const n = words(b.text)
    // a few words over are let through rather than cut off
    if (n <= left + 12) {
      out.push(b)
      left -= n
      continue
    }
    let end = 0
    for (const m of b.text.matchAll(TOKEN)) {
      left -= cost(m[0])
      end = m.index + m[0].length
      if (left <= 0) break
    }
    out.push({ ...b, text: `${b.text.slice(0, end)}…` })
    return { blocks: out, cut: true }
  }
  return { blocks: out, cut: false }
}

const firstSentence = (text) => {
  const p = paragraphs(text)[0] || ''
  const m = p.match(/^.+?[.!?。؟…](?=\s|$)|^.+?[。！？]/)
  return m ? m[0] : p
}

export function seeded(text) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const itemWords = (it) => words(it.title) + words(it.sub) + it.blocks.reduce((n, b) => n + (b.list ? b.list.reduce((m, t) => m + words(t), 0) : words(b.text)), 0)
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const paras = (text) => paragraphs(text).map((p) => ({ text: p }))

// more items than can orbit: the last place is taken by a ring that holds all the others
function gather(items, word) {
  if (items.length <= MOONS + 1) return items
  const rest = items.slice(MOONS)
  return [...items.slice(0, MOONS), { title: `${rest.length} more`, name: `${rest.length} more ${word}`, sub: '', when: '', blocks: [], rest }]
}

export function makeModel(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const given = settings?.colors || {}
  const pick = (k, d) => (HEX.test(given[k] || '') ? given[k] : d)
  const c = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, pick(k, v)]))
  c.education = pick('education', mix(c.orbit, c.text, 0.68))
  c.skills = pick('skills', mix(c.orbit, c.text, 0.42))
  c.outside = pick('outside', mix(c.star, c.text, 0.5))
  c.contact = pick('contact', mix(c.text, c.star, 0.12))

  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const pace = Number.isFinite(settings?.pace) ? Math.min(3, Math.max(0, settings.pace)) : 1

  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(', ')
  const about = [
    ...paras(basics.summary),
    ...paras(extras.why).map((b, i) => (i ? b : { ...b, label: 'Why' })),
    ...paras(extras.how).map((b, i) => (i ? b : { ...b, label: 'How' })),
    ...paras(extras.next).map((b, i) => (i ? b : { ...b, label: 'Next' })),
  ]
  const list = (x) => (x.length ? [{ list: x }] : [])
  const jobs = work.map((w) => ({
    title: w.position || w.name,
    name: w.name,
    sub: w.position ? w.name : '',
    when: period(w.startDate, w.endDate),
    url: w.url,
    blocks: [...paras(w.summary), ...list(w.highlights)],
  }))
  const works = projects.map((p) => ({
    title: p.name,
    name: p.name,
    sub: '',
    when: period(p.startDate, p.endDate),
    url: p.url,
    tags: p.keywords,
    blocks: [...paras(p.description), ...list(p.highlights)],
  }))
  const studies = education.map((e) => ({
    title: degree(e) || e.institution,
    name: e.institution,
    sub: degree(e) ? e.institution : '',
    when: period(e.startDate, e.endDate),
    url: e.url,
    blocks: [],
  }))
  const areas = skills.map((k) => ({ title: k.name, name: k.name, sub: '', when: '', blocks: [], rocks: k.keywords }))
  const hobbies = interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name))
  const away = [
    (extras.outside || hobbies.length > 0) && { title: 'Away from work', name: 'Away from work', sub: '', when: '', blocks: [...paras(extras.outside), ...list(hobbies)] },
    extras.sideProject.name && { title: extras.sideProject.name, name: 'Side project', sub: 'Side project', when: '', url: extras.sideProject.url, blocks: paras(extras.sideProject.description) },
  ].filter(Boolean)
  const links = [
    basics.email && { title: 'Email', text: basics.email, href: `mailto:${basics.email}` },
    basics.url && { title: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ title: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const years = (items) => {
    const all = items.flatMap((x) => x.when.split('–')).filter(Boolean)
    if (!all.length) return ''
    const nums = all.filter((x) => x !== 'now').sort()
    const to = all.includes('now') ? 'now' : nums[nums.length - 1]
    return nums[0] && nums[0] !== to ? `${nums[0]}–${to}` : to
  }
  const facts = (n, items) => [n, years(items)].filter(Boolean).join(', ')

  const bodies = [
    { id: 'education', kind: 'crater', label: 'Education', items: gather(studies, 'courses'), all: studies, note: facts(plural(studies.length, 'crater'), studies) },
    { id: 'experience', kind: 'planet', label: 'Experience', items: gather(jobs, 'jobs'), all: jobs, note: facts(plural(jobs.length, 'moon'), jobs) },
    {
      id: 'skills',
      kind: 'belt',
      label: 'Skills',
      items: gather(areas, 'areas'),
      all: areas,
    },
    { id: 'projects', kind: 'ringed', label: 'Projects', items: works, all: works, note: `One ring, ${plural(works.length, 'segment')}` },
    { id: 'outside', kind: 'planet', label: 'Outside work', short: 'Outside', items: away, all: away, note: plural(away.length, 'moon') },
    { id: 'contact', kind: 'comet', label: 'Contact', items: [], all: [], links, note: `A tail of ${plural(links.length, 'link')}` },
  ]
    .filter((b) => wanted.includes(b.id) && (b.id === 'contact' ? links.length : b.all.length))
    .map((b) => ({ ...b, color: c[b.id], ink: inkOn(c[b.id], c.space, c.text), words: b.all.reduce((n, it) => n + itemWords(it), 0) }))

  // a planet's size follows the amount written about it
  const weighed = bodies.filter((b) => b.kind !== 'belt' && b.kind !== 'comet')
  const most = Math.max(40, ...weighed.map((b) => b.words))
  for (const b of weighed) b.size = Math.max(0.36, Math.sqrt(b.words / most))

  // the belt: clumps by area, one skill a rock, forty at most
  const belt = bodies.find((b) => b.kind === 'belt')
  if (belt) {
    const rnd = seeded(`${basics.name} belt`)
    const full = areas.map((a) => (a.rocks.length ? a.rocks : [a.name]))
    // when there are too many, every area gives up its last ones first
    const keep = full.map(() => 0)
    for (let n = 0, more = true; more && n < ROCKS; ) {
      more = false
      for (let i = 0; i < full.length && n < ROCKS; i++)
        if (keep[i] < full[i].length) {
          keep[i]++
          n++
          more = true
        }
    }
    const total = keep.reduce((a, b) => a + b, 0)
    const gap = 0.32
    let at = 0
    const every = full.reduce((n, names) => n + names.length, 0)
    belt.note = every > total ? `${total} rocks for ${every} skills` : plural(total, 'rock')
    belt.clumps = full.map((names, i) => {
      const share = ((2 * Math.PI - gap * full.filter((_, j) => keep[j]).length) * keep[i]) / total
      const step = Math.min(share / Math.max(1, keep[i]), 0.2)
      const start = at + (share - step * keep[i]) / 2
      at += share + gap
      return names.slice(0, keep[i]).map((name, j) => ({
        name,
        area: Math.min(i, belt.items.length - 1),
        angle: start + step * (j + 0.5) + (rnd() - 0.5) * step * 0.3,
        off: (j % 2 ? 1 : -1) * (0.35 + rnd() * 0.55),
        size: 0.75 + rnd() * 0.5,
        shape: rockShape(rnd),
        turn: rnd() * 6.28,
      }))
    })
  }
  const comet = bodies.find((b) => b.kind === 'comet')
  if (comet) comet.shape = rockShape(seeded(`${basics.name} comet`))

  const sentence = [firstSentence(basics.summary), basics.label, firstSentence(extras.why)].find((t) => t && t.length <= 110 && Math.max(...t.split(/\s+/).map((w) => w.length)) < 28) || basics.label
  const star = {
    id: 'about',
    kind: 'star',
    label: 'About',
    color: c.star,
    ink: inkOn(c.star, c.space, c.text),
    facts: [basics.label, place(basics.location)].filter(Boolean),
    blocks: about,
    note: 'The star itself',
  }
  const hasAbout = wanted.includes('about') && about.length + star.facts.length > 0
  return { name: basics.name, sentence: sentence || '', star, hasAbout, bodies, colors: c, pace, rtl: isRtl(basics.name) }
}

// corners of a rock, as distances from its middle
function rockShape(rnd) {
  const n = 9
  return Array.from({ length: n }, (_, i) => ({ a: ((i + (rnd() - 0.5) * 0.5) / n) * Math.PI * 2, r: 0.78 + rnd() * 0.3 }))
}
