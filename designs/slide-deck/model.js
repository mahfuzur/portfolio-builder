// Turns a résumé into a list of slides. Every slide has a kind, a title, up to three points, and notes
// that say in full what the points only headline. Nothing is added about the person: the words are theirs.
import { host, period, place, plainUrl, year } from '../../lib/format'

export const SECTIONS = ['about', 'work', 'projects', 'skills', 'education', 'contact']
const LABELS = { about: 'Who I am', work: 'Work', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Get in touch' }
const EACH = 10 // jobs or projects with a slide of their own; the rest share one
const LONG = 104 // characters a point may have on a slide
const RTL = /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/u
const CJK = /[\u1100-\u11ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]/

/* ---------- words ---------- */

// Sentences, without tripping over "1.2 km", "St. Ives" or "e.g. this".
export function sentences(text) {
  const out = []
  let from = 0
  const s = String(text || '').replace(/\s+/g, ' ').trim()
  const cut = (to) => {
    const t = s.slice(from, to).trim()
    if (t) out.push(t)
    from = to
  }
  for (const m of s.matchAll(/[.!?؟…]+["'”’)]*\s+|[。！？]+[」』）]*\s*/gu)) {
    const before = s.slice(from, m.index + 1)
    if (/(^|\s)(\p{Lu}\p{Ll}{0,2}|e\.g|i\.e|etc|vs|approx|no)\.$/u.test(before)) continue
    cut(m.index + m[0].length)
  }
  cut(s.length)
  return out
}

const letters = (t) => Array.from(t)
const full = (t) => (/[.!?؟…。！？]["'”’)」』）]*$/.test(t) ? t : t + (CJK.test(t.slice(-1)) ? '。' : '.'))
const bare = (t) => t.replace(/([^.])\.$/, '$1')

// The short form of a sentence for a slide: whole when it fits, otherwise cut at a pause or a word.
export function brief(sentence, max = LONG) {
  const t = bare(sentence)
  const all = letters(t)
  if (all.length <= max) return t
  const head = all.slice(0, max).join('')
  const pause = Math.max(head.lastIndexOf(', '), head.lastIndexOf('; '), head.lastIndexOf(': '), head.lastIndexOf('，'))
  if (pause > max * 0.55) return head.slice(0, pause) + ' …'
  const word = head.lastIndexOf(' ')
  return (word > max * 0.4 ? head.slice(0, word) : head) + ' …'
}

// How wide a line sets in Archivo at its widest and heaviest, in ems. Only used to choose a type size.
export const units = (text) =>
  letters(text).reduce((n, c) => n + (CJK.test(c) ? 1.02 : /[iljtfr.,'’|!: -]/.test(c) ? 0.45 : /[mwMW@]/.test(c) ? 1.08 : /\p{Lu}/u.test(c) ? 0.87 : 0.74), 0)
export const longest = (text) => Math.max(1, ...String(text).split(/\s+/).map(units))

// A name on two lines, as evenly as its words allow. A short name, or one without spaces, stays on one.
function nameLines(name) {
  const words = name.split(/\s+/)
  if (words.length < 2) return [name]
  let best = null
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    const w = Math.max(...pair.map(units))
    if (!best || w < best.w) best = { w, pair }
  }
  return best.pair
}

/* ---------- points and notes ---------- */

// `texts` in reading order, `picked` the indexes whose first sentence becomes a point.
// In the notes that sentence remembers its point, so the two can be matched on screen.
function tell(texts, picked) {
  const points = picked.map((i) => brief(sentences(texts[i])[0]))
  const notes = texts.flatMap((t, i) => sentences(t).map((x, k) => ({ t: full(x), p: k === 0 ? picked.indexOf(i) : -1 })))
  return { points, notes: notes.length ? [notes] : [] }
}
const say = (t) => [{ t: full(t), p: -1 }]
const joined = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`)
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`

/* ---------- time ---------- */

const at = (d) => {
  if (!d) return null
  const [y, m] = d.split('-').map(Number)
  return y + ((m || 1) - 1) / 12
}
// { from, to } in years; `to` is null for something that is still going on
function span(x, open) {
  const from = at(x.startDate)
  if (from === null) return null
  let to = at(x.endDate)
  if (to === null) return open ? { from, to: null } : { from, to: from + 1 }
  if (to <= from) to = from + 1
  else if (/-/.test(x.endDate)) to += 1 / 12
  return { from, to }
}

/* ---------- which jobs and projects mention a skill ---------- */

const STOP = new Set('and with the of for in to a an or on by at work working other general skills tools'.split(' '))
function stem(w) {
  let t = w
  for (let again = true; again; ) {
    const cut = t.replace(/(ings?|ers?|es|s|ed)$/, '')
    again = cut !== t && cut.length >= 4
    if (again) t = cut
  }
  return t
}
const tokens = (t) => String(t).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').match(/[\p{L}\p{N}+#]+/gu) || []
function mentions(terms, text) {
  const raw = tokens(text)
  const exact = new Set(raw)
  const stems = new Set(raw.map((w) => stem(w.toLowerCase())))
  return terms.some((term) => {
    if (CJK.test(term)) return text.includes(term)
    const words = tokens(term).filter((w) => !STOP.has(w.toLowerCase()))
    // short names such as "Go" or "CAD" must match letter for letter
    return words.length > 0 && words.every((w) => (w.length <= 3 ? exact.has(w) : stems.has(stem(w.toLowerCase()))))
  })
}

/* ---------- the deck ---------- */

export function deck(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (k) => wanted.includes(k)
  const labels = { ...LABELS }
  for (const k of SECTIONS) if (typeof settings?.labels?.[k] === 'string' && settings.labels[k].trim()) labels[k] = settings.labels[k].trim()

  const where = place(basics.location)
  const summary = sentences(basics.summary)
  const whyFirst = !summary.length && Boolean(extras.why)
  const now = work.find((w) => !w.endDate) || work[0]
  const line =
    summary[0] ||
    sentences(extras.why)[0] ||
    (!basics.label && now && [now.position, now.name].filter(Boolean).join(', ')) ||
    ''

  const parts = {} // section -> its slides

  /* who I am, how I work */
  if (on('about')) {
    const list = []
    const how = sentences(extras.how)
    const texts = [summary.slice(1).join(' '), whyFirst ? sentences(extras.why).slice(1).join(' ') : extras.why, how.length === 1 ? extras.how : '', extras.outside].filter(Boolean)
    const liked = interests.map((i) => (i.keywords.length ? `${i.name} (${i.keywords.join(', ')})` : i.name))
    if (!extras.outside && liked.length) texts.push(joined(liked))
    if (texts.length) {
      const told = tell(texts, texts.slice(0, 3).map((_, i) => i))
      if (extras.outside && liked.length) told.notes.push(say(`Interests: ${joined(liked)}`))
      list.push({ kind: 'who', title: labels.about, ...told })
    }
    if (how.length > 1) {
      const notes = [how.map((t, i) => ({ t: full(t), p: i < 3 ? i : -1 }))]
      list.push({ kind: 'how', title: 'How I work', points: how.slice(0, 3).map((t) => brief(t, 120)), notes })
    }
    parts.about = list
  }

  /* one slide a job */
  const spans = work.map((w) => span(w, true))
  const career = spans.filter(Boolean).length > 1
  if (on('work') && work.length) {
    const list = work.slice(0, EACH).map((w, i) => {
      const texts = [w.summary, ...w.highlights].filter(Boolean)
      // the summary is a point only when there is room beside the highlights
      const skip = w.summary && w.highlights.length >= 3 ? 1 : 0
      const told = tell(texts, texts.map((_, k) => k).slice(skip, skip + 3))
      const when = period(w.startDate, w.endDate)
      const title = w.position || w.name
      const place = w.position ? w.name : ''
      if (!told.notes.length) told.notes.push(say([title, place].filter(Boolean).join(', ') + (when ? `, ${when}` : '')))
      return { kind: 'job', title, place, when: w.startDate || w.endDate ? when : '', url: w.url, ...told, line: career && spans[i] ? { spans, i } : null }
    })
    if (work.length > EACH) list.push(older(work.slice(EACH).map((w) => ({ name: w.position || w.name, by: w.position ? w.name : '', when: w.startDate || w.endDate ? period(w.startDate, w.endDate) : '', text: [w.summary, ...w.highlights] })), 'Earlier work'))
    parts.work = list
  }

  /* one slide a project, the side project last */
  if (on('projects')) {
    const all = [...projects]
    const { sideProject } = extras
    const shown = all.slice(0, EACH).map((p) => project(p))
    if (all.length > EACH) shown.push(older(all.slice(EACH).map((p) => ({ name: p.name, by: '', when: p.startDate || p.endDate ? period(p.startDate, p.endDate) : '', text: [p.description, ...p.highlights] })), 'More projects'))
    if (sideProject.name) shown.push({ ...project({ ...sideProject, highlights: [], keywords: [] }), aside: 'On the side' })
    if (shown.length) parts.projects = shown
  }

  /* time spent in each skill area, or a plain list */
  if (on('skills') && skills.length) {
    const dated = [
      ...work.map((w, i) => ({ name: w.name, span: spans[i], text: [w.position, w.summary, ...w.highlights].join(' \n ') })),
      ...projects.map((p) => ({ name: p.name, span: p.startDate ? span(p, false) : null, text: [p.name, p.description, ...p.highlights, ...p.keywords].join(' \n ') })),
    ].filter((x) => x.span)
    const rows = skills.map((k) => {
      const given = Number(settings?.skillYears?.[k.name])
      const found = dated.filter((x) => mentions([k.name, ...k.keywords], x.text))
      return { name: k.name, keywords: k.keywords, spans: found.map((x) => x.span), given: given > 0 && given < 80 ? given : 0, from: [...new Set(found.map((x) => x.name))] }
    })
    const note = (r) => {
      const said = r.keywords.length ? [{ t: full(`${r.name}: ${joined(r.keywords)}`), p: -1 }] : say(r.name)
      if (r.from.length && !r.given) said.push({ t: full(`Counted from ${joined(r.from)}`), p: -1 })
      return said
    }
    let timed = rows.filter((r) => r.spans.length || r.given)
    let plain = rows.filter((r) => !timed.includes(r))
    // areas without a bar stay on the chart while there is room and something to print beside them
    if (timed.length && rows.length <= 5 && plain.every((r) => r.keywords.length)) [timed, plain] = [rows, []]
    parts.skills = [
      ...chunks(timed, 5).map((group) => ({ kind: 'chart', title: 'Time spent in each area', points: [], rows: group, every: timed, notes: group.map(note) })),
      ...chunks(plain, 6).map((group) => ({ kind: 'list', title: timed.length ? 'Other skills' : labels.skills, points: [], rows: group, notes: group.map(note) })),
    ]
  }

  /* education, oldest first */
  if (on('education') && education.length) {
    const past = [...education].reverse()
    if (past.every((e) => e.startDate)) past.sort((a, b) => a.startDate.localeCompare(b.startDate))
    const items = past.map((e) => {
      const degree = [e.studyType, e.area].filter(Boolean).join(', ')
      return { title: degree || e.institution, by: degree ? e.institution : '', from: year(e.startDate), to: e.endDate ? year(e.endDate) : e.startDate ? 'now' : '', url: e.url }
    })
    parts.education = chunks(items, 4).map((group) => ({
      kind: 'study',
      title: labels.education,
      points: [],
      items: group,
      notes: group.map((e) => say([e.title, e.by, e.from === e.to ? e.to : [e.from, e.to].filter(Boolean).join('–')].filter(Boolean).join(', '))),
    }))
  }

  const sections = SECTIONS.filter((k) => k !== 'contact' && parts[k]?.length).map((k) => ({ key: k, name: labels[k], size: parts[k].length }))
  const links = !on('contact')
    ? []
    : [
        basics.email && { name: 'Email', text: basics.email, href: `mailto:${basics.email}` },
        basics.url && { name: 'Website', text: plainUrl(basics.url), href: basics.url },
        ...basics.profiles.map((p) => ({ name: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
      ].filter(Boolean)

  const slides = []
  const add = (sec, name, list) => list.forEach((x, i) => slides.push({ ...x, sec, secName: name, first: i === 0 }))

  add('title', '', [
    {
      kind: 'title',
      title: basics.name,
      lines: nameLines(basics.name),
      label: basics.label,
      where,
      line: line && brief(line, 130),
      points: [],
      notes: summary.length ? [summary.map((t) => ({ t: full(t), p: -1 }))] : [say([basics.name, basics.label || line, where].filter(Boolean).join(', '))],
    },
  ])

  // one line is not an agenda
  if (sections.length > 1) {
    let n = 3
    const items = sections.map((x) => ({ ...x, n: (n += x.size) - x.size }))
    items.push({ key: 'contact', name: links.length ? labels.contact : 'Thank you', size: 1, n })
    const told = [
      parts.about?.length && 'who I am',
      parts.work && count(work.length, 'job', 'jobs'),
      parts.projects && count(projects.length + (extras.sideProject.name ? 1 : 0), 'project', 'projects'),
      parts.skills && count(skills.length, 'skill area', 'skill areas'),
      parts.education && 'where I studied',
      links.length > 0 && 'how to reach me',
    ].filter(Boolean)
    add('agenda', '', [{ kind: 'agenda', title: 'Agenda', items, points: [], notes: [say(`${count(n, 'slide', 'slides')}: ${joined(told)}`), say('The slides carry the headlines. The notes under each one say it in full')] }])
  }
  for (const x of sections) add(x.key, x.name, parts[x.key])

  const next = sentences(extras.next)
  const end = []
  if (next.length) end.push(next.map((t) => ({ t: full(t), p: -1 })))
  if (links.length) end.push(say(`You can reach me here: ${links.map((l) => `${l.name}, ${l.text}`).join('; ')}`))
  if (!end.length) end.push(say('That was the last slide'))
  add('contact', links.length ? labels.contact : '', [{ kind: 'thanks', title: 'Thank you', next: next.length ? brief(next[0], 130) : '', links, points: [], notes: end }])

  const years = [...work, ...projects, ...education].flatMap((x) => [at(x.startDate), at(x.endDate)]).filter((x) => x !== null)
  return { slides, name: basics.name, rtl: RTL.test(basics.name), latest: years.length ? Math.max(...years) : 0 }
}

function project(p) {
  const texts = [p.description, ...p.highlights].filter(Boolean)
  const told = tell(texts, texts.map((_, i) => i).slice(0, 3))
  if (p.keywords.length) told.notes.push(say(`Filed under ${joined(p.keywords)}`))
  if (!told.notes.length) told.notes.push(say(p.name))
  const when = p.startDate || p.endDate ? period(p.startDate, p.endDate || p.startDate) : ''
  return { kind: 'project', title: p.name, when, url: p.url, tags: p.keywords.slice(0, 3), ...told }
}

function older(items, title) {
  return {
    kind: 'older',
    title,
    points: [],
    items: items.slice(0, 8),
    more: Math.max(0, items.length - 8),
    notes: items.map((x) => [{ t: full([x.name, x.by, x.when].filter(Boolean).join(', ')), p: -1 }, ...x.text.filter(Boolean).flatMap((t) => sentences(t).map((y) => ({ t: full(y), p: -1 })))]),
  }
}

function chunks(list, size) {
  const out = []
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size))
  return out
}

// How many presses a slide takes before the next one. A single point is simply there.
export const presses = (slide) => (slide.kind === 'chart' ? 1 : slide.points.length > 1 ? slide.points.length : 0)

// Overlapping stretches of time joined into one, with the years they add up to.
export function merge(spans, now) {
  const list = spans.map((x) => ({ from: x.from, to: Math.max(x.to ?? now, x.from + 0.1) })).sort((a, b) => a.from - b.from)
  const out = []
  for (const x of list) {
    const last = out[out.length - 1]
    if (last && x.from <= last.to + 0.09) last.to = Math.max(last.to, x.to)
    else out.push({ ...x })
  }
  return { list: out, total: out.reduce((n, x) => n + x.to - x.from, 0) }
}
