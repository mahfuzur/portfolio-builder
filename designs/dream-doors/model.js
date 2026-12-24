import { host, paragraphs, period, place, plainUrl } from '../../lib/format'
import { sentence } from './fit'
import { KIT, RULES } from './things/kit'

export const SECTIONS = ['about', 'experience', 'skills', 'outside', 'projects', 'contact']
export const PANES = 9 // projects that get a window; the rest are listed as text

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/

function hash(text) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return (h ^ (h >>> 13)) >>> 0
}

// Hands out what stands behind each door and window: an object from the kit and
// the one rule it breaks. No object comes twice until all sixteen are out.
function dealer(asked) {
  const names = Object.keys(KIT)
  const wish = new Map(Object.entries(asked && typeof asked === 'object' ? asked : {}).map(([k, v]) => [k.toLowerCase(), v]))
  let used = new Set()
  let last = -1
  return (title, tags, text) => {
    if (used.size === names.length) used = new Set()
    const free = (n) => Object.hasOwn(KIT, n) && !used.has(n)
    let pick = wish.get(title.toLowerCase())
    if (!pick || !Object.hasOwn(KIT, pick)) {
      pick = tags.map((t) => t.toLowerCase()).find(free)
      for (const t of [...tags, title, text]) pick ??= names.find((n) => free(n) && KIT[n].tags.test(t))
      if (!pick) {
        const left = names.filter(free)
        pick = left[hash(title + text) % left.length]
      }
    }
    used.add(pick)
    const h = hash(title + text + pick)
    let rule = KIT[pick].alive ? 0 : h % RULES.length
    if (!KIT[pick].alive && rule === last) rule = (rule + 1 + (h % (RULES.length - 1))) % RULES.length
    last = rule
    const others = names.filter((n) => n !== pick)
    return { object: pick, rule: RULES[rule], other: others[h % others.length], tone: h % 6 }
  }
}

export function model(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : SECTIONS
  const on = (k) => wanted.includes(k)
  const rtl = RTL.test(basics.name) || (work.length > 0 && work.every((w) => RTL.test(w.name + w.position)))

  const paras = paragraphs(basics.summary)
  const [opening, left] = paras.length ? sentence(paras[0]) : ['', '']
  const where = place(basics.location)
  const line = opening || basics.label
  const role = [opening ? basics.label : '', where].filter(Boolean).join(', ')
  const rest = [left, ...paras.slice(1)].filter(Boolean)
  const why = paragraphs(extras.why)

  const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')
  const doors = [
    ...[...education].reverse().map((e) => ({ when: period(e.startDate, e.endDate), title: degree(e) || e.institution, at: degree(e) ? e.institution : '', url: e.url, points: [], tags: ['education'] })),
    ...[...work].reverse().map((w) => ({ when: period(w.startDate, w.endDate), title: w.position || w.name, at: w.position ? w.name : '', url: w.url, points: [w.summary, ...w.highlights].filter(Boolean), tags: [] })),
  ]
  const side = extras.sideProject
  const contact = [
    basics.email && { name: 'Email', detail: basics.email, href: `mailto:${basics.email}` },
    ...basics.profiles.map((p) => ({ name: p.network || host(p.url), detail: p.username || host(p.url), href: p.url })),
    basics.url && { name: 'Website', detail: plainUrl(basics.url), href: basics.url },
  ].filter(Boolean)

  const m = {
    rtl,
    name: basics.name,
    line,
    role,
    about: on('about') && (why.length || rest.length) ? { why, rest } : null,
    doors: on('experience') && doors.length ? doors : null,
    skills: on('skills') && (skills.length || extras.how || extras.next) ? { groups: skills, how: paragraphs(extras.how), next: paragraphs(extras.next) } : null,
    outside:
      on('outside') && (extras.outside || interests.length || side.name)
        ? { text: paragraphs(extras.outside), interests: interests.map((i) => i.name), side: side.name ? side : null }
        : null,
    windows: on('projects') && projects.length ? projects.map((p) => ({ ...p, when: period(p.startDate, p.endDate) })) : null,
    contact: on('contact') && contact.length ? contact : null,
  }

  const deal = dealer(settings?.objects)
  const onward = m.skills || m.outside || m.windows || m.contact
  m.doors?.forEach((d, i, all) => {
    // the last door is the way on, unless nothing follows
    if (i < all.length - 1 || !onward) d.room = deal(d.title, d.tags, `${d.at} ${d.points.join(' ')}`)
  })
  m.windows?.slice(0, PANES).forEach((p) => (p.room = deal(p.name, p.keywords, `${p.description} ${p.highlights.join(' ')}`)))
  return m
}
