// Turns a résumé into a numbered set of cards. Nothing here is made up:
// every number is counted from the résumé or measured in months.
import { paragraphs, period, place, plainUrl, year } from '../../lib/format'
import { dice } from './emblem'

export const KINDS = ['title', 'study', 'role', 'work', 'skill', 'contact']
const LABELS = {
  title: ['Title', 'Title'],
  study: ['Study', 'Studies'],
  role: ['Role', 'Roles'],
  work: ['Work', 'Works'],
  skill: ['Skill', 'Skills'],
  contact: ['Contact', 'Contact'],
}
const SECTIONS = ['education', 'experience', 'projects', 'skills', 'contact']

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
const LETTER = /\p{L}/u
export const isRtl = (text) => RTL.test([...String(text || '')].find((c) => LETTER.test(c)) || '')
export const dirOf = (text) => (isRtl(text) ? 'rtl' : 'ltr')

const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`

// The first sentence, for the wrapper.
export const sentence = (text) => {
  const line = (paragraphs(text)[0] || '').replace(/\s+/g, ' ')
  return line.match(/^.*?[.!?。！？؟](?=\s|$)/)?.[0] || line
}

// ── time ──────────────────────────────────────────────────────────────────────
const parts = (date) => {
  const [y, m] = String(date).split('-').map(Number)
  return { y, m: m || 0 }
}
// Months between two dates. With a month on both sides the count includes the last one;
// with a year alone it can only be "about". Null when it cannot be told.
export function months(start, end) {
  if (!start || !end) return null
  const a = parts(start)
  const b = parts(end)
  const exact = Boolean(a.m && b.m)
  const n = (b.y - a.y) * 12 + (exact ? b.m - a.m + 1 : (b.m || 1) - (a.m || 1))
  return n > 0 ? { n, exact } : null
}
export const spoken = (time) => `${time.exact ? '' : 'about '}${count(time.n, 'month')}`

// ── which skills a role or a work names ───────────────────────────────────────
const NO_SPACES = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0e00-\u0e7f]/
const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
function finder(skill) {
  // "Grading and drainage" is named by either half; "Waterfronts" by "waterfront"
  const names = [skill, ...skill.split(/\s+(?:and|&)\s+|\s*\/\s*/i)].map((t) => t.trim()).filter(Boolean)
  const tests = names.map((t) => {
    if (NO_SPACES.test(t)) return new RegExp(escape(t), 'u')
    const stem = t.length > 4 ? t.replace(/s$/i, '') : t
    return new RegExp(`(?<![\\p{L}\\p{N}])${escape(stem)}${stem.length > 3 ? 's?' : ''}(?![\\p{L}\\p{N}+#])`, t.length > 3 ? 'iu' : 'u')
  })
  return (text) => tests.some((r) => r.test(text))
}

// ── settings ──────────────────────────────────────────────────────────────────
const names = (settings) => {
  const out = {}
  for (const k of KINDS) {
    const own = settings?.labels?.[k]
    out[k] = Array.isArray(own) && own.length === 2 && own.every((t) => typeof t === 'string' && t.trim()) ? own : LABELS[k]
  }
  return out
}

export function buildSet(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const labels = names(settings)
  const asked = Array.isArray(settings?.sections) ? settings.sections.filter((x) => SECTIONS.includes(x)) : SECTIONS
  const sections = [...new Set(asked)]
  const oldestFirst = (list) => [...list].reverse()
  const cards = []
  const add = (card) => cards.push({ sub: '', blurb: '', facts: [], back: [], url: '', start: '', end: '', text: '', ...card })

  // the title card: the person's own account, in their own words
  const away = [extras.outside, interests.length ? interests.map((i) => [i.name, i.keywords.join(', ')].filter(Boolean).join(': ')).join(' · ') : ''].filter(Boolean)
  add({
    id: 'title',
    kind: 'title',
    title: basics.name,
    sub: basics.label,
    back: [
      { text: paragraphs(basics.summary) },
      { head: 'Why', text: paragraphs(extras.why) },
      { head: 'How', text: paragraphs(extras.how) },
      { head: 'Outside work', text: away },
      { head: 'Next', text: paragraphs(extras.next) },
    ],
  })

  const make = {
    education: () =>
      oldestFirst(education).forEach((e, i) => {
        const what = [e.studyType, e.area].filter(Boolean).join(', ')
        add({ id: `study-${i}`, kind: 'study', title: e.area || e.studyType || e.institution, sub: what ? e.institution : '', start: e.startDate, end: e.endDate, url: e.url, back: [{ text: [[what, e.institution].filter(Boolean).join(' at ')] }] })
      }),
    experience: () =>
      oldestFirst(work).forEach((w, i) =>
        add({ id: `role-${i}`, kind: 'role', title: w.position || w.name, sub: w.position ? w.name : '', start: w.startDate, end: w.endDate, open: Boolean(w.startDate && !w.endDate), url: w.url, results: w.highlights.length, text: [w.position, w.summary, ...w.highlights].join('\n'), back: [{ text: paragraphs(w.summary) }, { head: 'What came of it', items: w.highlights }] })
      ),
    projects: () => {
      oldestFirst(projects).forEach((p, i) =>
        add({ id: `work-${i}`, kind: 'work', title: p.name, blurb: p.description, start: p.startDate, end: p.endDate, url: p.url, results: p.highlights.length, used: p.keywords.length, text: [p.name, p.description, ...p.highlights, ...p.keywords].join('\n'), back: [{ text: paragraphs(p.description) }, { head: 'What it achieved', items: p.highlights }, { head: 'Skills it used', text: p.keywords.length ? [p.keywords.join(', ')] : [] }] })
      )
      const side = extras.sideProject
      if (side.name) add({ id: 'work-side', kind: 'work', title: side.name, sub: 'Side project', blurb: side.description, url: side.url, text: [side.name, side.description].join('\n'), back: [{ text: paragraphs(side.description) }] })
    },
    skills: () => skills.forEach((k, i) => add({ id: `skill-${i}`, kind: 'skill', title: k.name, keywords: k.keywords, back: [{ items: k.keywords }] })),
    contact: () => {
      const links = [
        basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ name: p.network, text: p.username || plainUrl(p.url), href: p.url })),
      ].filter(Boolean)
      if (links.length) add({ id: 'contact', kind: 'contact', title: 'Get in touch', links, back: [{ links }] })
    },
  }
  sections.forEach((name) => make[name]())

  const total = cards.length
  const wide = Math.max(2, String(total).length)
  cards.forEach((c, i) => {
    c.at = i
    c.no = String(i + 1).padStart(wide, '0')
    c.of = String(total).padStart(wide, '0')
    c.label = labels[c.kind][0]
    c.lean = Math.round((dice(c.id)() - 0.5) * 28) / 10 // how crookedly it lands
    c.dir = dirOf(c.title)
    c.years = c.start || c.end ? period(c.start, c.end || (c.kind === 'role' ? '' : c.start)) : ''
  })

  // skills against the roles and works that name them, both ways
  const story = cards.filter((c) => c.kind === 'role' || c.kind === 'work')
  for (const c of cards.filter((x) => x.kind === 'skill')) {
    const finders = (c.keywords.length ? c.keywords : [c.title]).map((k) => [k, finder(k)])
    c.on = []
    for (const other of story) {
      const found = finders.filter(([, test]) => test(other.text)).map(([k]) => k)
      if (!found.length) continue
      c.on.push(other)
      other.named = [...(other.named || []), ...found.map((k) => ({ k, no: c.no }))]
    }
    if (c.on.length) c.back.push({ head: 'Named on these cards', items: c.on.map((o) => `${o.no}  ${o.title}${o.sub && o.kind === 'role' ? `, ${o.sub}` : ''}`) })
  }
  for (const c of story) if (c.kind === 'role' && c.named) c.back.push({ head: 'Skills it names', items: c.named.map((x) => `${x.k} (card ${x.no})`) })

  // a role or work with nothing more to tell still says so in facts
  const years = cards.flatMap((c) => [year(c.start), year(c.end)]).filter(Boolean).sort()
  cards.forEach((c) => {
    const f = c.facts
    if (c.kind === 'title') {
      f.push(['In this set', count(total, 'card')])
      if (years.length) f.push(['Since', years[0]])
      if (place(basics.location)) f.push(['Based in', place(basics.location)])
    } else if (c.kind === 'skill') {
      if (c.keywords.length) f.push(['Skills', String(c.keywords.length)], ['Among them', c.keywords[0]])
      if (c.on.length) f.push(['Named on', c.on.length > 4 ? count(c.on.length, 'card') : c.on.map((o) => o.no).join(', ')])
    } else if (c.kind === 'contact') {
      f.push(['Links', String(c.links.length)])
      f.push([c.links[0].name, c.links[0].text])
    } else {
      if (c.start) f.push(['Began', year(c.start)])
      else if (c.end) f.push([c.kind === 'study' ? 'Finished' : 'Ended', year(c.end)])
      if (c.used) f.push(['Skills used', String(c.used)])
      else if (c.named) f.push(['Skills named', String(c.named.length)])
      else if (c.results) f.push(['On the back', count(c.results, 'result')])
      else if (c.kind === 'study' && c.start && c.end) f.push(['Finished', year(c.end)])
    }
    c.back = c.back.filter((b) => b.text?.length || b.items?.length || b.links?.length)
    // nothing to tell: say what is known in one plain line
    if (!c.back.length) {
      if (c.kind === 'title') c.back.push({ text: [`${c.title}, in ${count(total, 'card')}.`] })
      else if (c.kind === 'role' && c.sub) c.back.push({ text: [`${c.title} at ${c.sub}${c.years ? `, ${c.years}` : ''}.`] })
      else c.back.push({ text: [`${c.title}${c.years ? `, ${c.years}` : ''}.`] })
    }
  })

  // foil: up to three cards the person picked, by title, by employer, or "title" and "contact"
  const picks = (Array.isArray(settings?.highlights) ? settings.highlights : []).filter((t) => typeof t === 'string' && t.trim()).map((t) => t.trim().toLowerCase())
  let foil = 0
  for (const p of picks) {
    const hit = cards.find((c) => !c.foil && ((c.id === p && (p === 'title' || p === 'contact')) || c.title.toLowerCase() === p || (c.kind === 'role' && c.sub.toLowerCase() === p)))
    if (hit && foil < 3) {
      hit.foil = true
      foil++
    }
  }

  const kinds = KINDS.map((k) => ({ kind: k, one: labels[k][0], many: labels[k][1], n: cards.filter((c) => c.kind === k).length })).filter((k) => k.n)
  return { cards, total, kinds, slogan: sentence(basics.summary) || sentence(extras.why) || sentence(extras.how), rtl: isRtl(basics.name) }
}

// Time bars all share one scale: the longest role, or the longest of anything if that is longer.
export function measure(cards, now) {
  const time = new Map()
  for (const c of cards) {
    if (c.kind === 'title' || c.kind === 'skill' || c.kind === 'contact') continue
    const t = months(c.start, c.end || (c.open ? now : ''))
    if (t) time.set(c.id, t)
  }
  const longest = Math.max(0, ...[...time.values()].map((t) => t.n))
  return { time, longest, step: longest > 180 ? 60 : 12 }
}

// ── fitting text without measuring it ─────────────────────────────────────────
const wideOf = (c) => (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uff60]/.test(c) ? 1.02 : /[ijltf.,:;'|!()[\]-]/.test(c) ? 0.31 : /[mwMW@]/.test(c) ? 0.88 : /\p{Lu}/u.test(c) ? 0.68 : c === ' ' ? 0.25 : 0.56)
const widthOf = (t) => [...t].reduce((n, c) => n + wideOf(c), 0)
// The largest size (in em) at which the text takes at most `lines` lines of `width` em.
export function fit(text, width, lines, max, min) {
  const words = String(text).split(/(?<=-)|\s+/).filter(Boolean).flatMap((w) => (/[\u2e80-\u9fff\uac00-\ud7af]/.test(w) ? [...w] : [w]))
  for (let size = max; size > min; size -= 0.1) {
    const room = width / size
    let used = 0
    let n = 1
    let ok = true
    for (const w of words) {
      const x = widthOf(w)
      if (x > room) ok = false
      if (used && used + 0.25 + x > room) {
        n++
        used = x
      } else used += (used ? 0.25 : 0) + x
    }
    if (ok && n <= lines) return Math.round(size * 10) / 10
  }
  return min
}
