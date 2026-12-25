// Turns a résumé into numbered releases. No browser or React code here.
import { host, paragraphs, place, plainUrl } from '../../lib/format'

export const KINDS = ['added', 'changed', 'fixed']
export const SECTIONS = ['unreleased', 'work', 'projects', 'skills', 'education', 'notes', 'contact']

const COLLAPSE_SPAN = 20 // a history this many years long is shortened
const COLLAPSE_AGE = 15 // releases older than this then share one tag per job

// First words that show what sort of sentence it is. Used only when the person has not said so.
const FIXED = new Set(
  'fixed repaired mended restored rebuilt solved resolved corrected cleared cured removed eliminated ended stopped prevented cut reduced lowered halved shortened recovered rescued saved reopened untangled closed'.split(' ')
)
const CHANGED = new Set(
  'changed moved switched became promoted turned converted transformed reorganised reorganized restructured redesigned replaced migrated transferred shifted renamed merged expanded'.split(' ')
)

const yearOf = (d) => (d ? Number(String(d).slice(0, 4)) : null)
const month = (d) => String(d || '').slice(0, 7)
const span = (a, b) => (a && b && yearOf(a) === yearOf(b) ? String(yearOf(a)) : a ? `${yearOf(a)}–${b ? yearOf(b) : 'now'}` : b ? month(b) : '')
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' in ')

// Lower case without accents, so "Zoe" finds "Zoë".
export const fold = (t) =>
  String(t || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

// For the word filter: " saltmarsh boardwalk 2021 2024 ", so that a word can be looked up by its beginning.
export const searchable = (t) => ` ${fold(t).replace(/[^\p{L}\p{M}\p{N}.+#]+/gu, ' ').trim()} `
export const terms = (query) => searchable(query).trim().split(' ').filter(Boolean)
const SPACELESS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Khmer}\p{Script=Lao}\p{Script=Myanmar}]/u
export const matches = (entry, kind, list) => (kind === 'all' || entry.kind === kind) && list.every((t) => entry.find.includes(SPACELESS.test(t) ? t : ` ${t}`))

// The stretches of a text that a filter word matches, as [text, isMatch] pairs.
export function marked(raw, list) {
  if (!list.length || !raw) return [[raw, false]]
  let plain = ''
  const from = []
  let i = 0
  for (const ch of raw) {
    const f = fold(ch)
    for (let k = 0; k < f.length; k++) from.push(i)
    plain += f
    i += ch.length
  }
  from.push(raw.length)
  const hit = new Array(raw.length).fill(false)
  for (const t of list)
    for (let at = plain.indexOf(t); at >= 0; at = plain.indexOf(t, at + t.length))
      if (SPACELESS.test(t) || !/[\p{L}\p{M}\p{N}]$/u.test(plain.slice(0, at))) hit.fill(true, from[at], from[at + t.length])
  const out = []
  for (let k = 0; k < raw.length; k++) {
    const last = out[out.length - 1]
    if (last && last[1] === hit[k]) last[0] += raw[k]
    else out.push([raw[k], hit[k]])
  }
  return out
}

const words = (t) => (fold(t).match(/[\p{L}\p{M}\p{N}+#]+/gu) || []).map((w) => (w.length > 3 ? w.replace(/s$/, '') : w))
const SMALL = new Set(['and', 'or', 'of', 'the', 'with', 'for', 'in', 'to', 'a'])

// Does this text name the skill? Short names such as "Go" must match exactly, capitals included.
function names(text, skill) {
  if (!skill.trim()) return false
  if (skill.length <= 3) return text.split(/[^\p{L}\p{M}\p{N}+#]+/u).includes(skill)
  const need = words(skill).filter((w) => !SMALL.has(w))
  if (!need.length) return false
  const have = new Set(words(text))
  return need.every((w) => have.has(w)) || (/[^\u0000-\u024f]/.test(skill) && fold(text).includes(fold(skill)))
}

// "Fixed: …", "2019: …", "Fixed 2019-04: …" at the start of a sentence, or the `tags` setting, which matches its beginning.
function readTag(raw, tags) {
  let text = raw.trim()
  let kind = ''
  let date = ''
  const take = (label) => {
    const m = String(label).trim().match(/^(added|changed|fixed)?\s*(\d{4}(?:-\d{2})?)?$/i)
    if (!m || (!m[1] && !m[2])) return false
    kind = (m[1] || '').toLowerCase()
    date = m[2] || ''
    return true
  }
  const lead = text.match(/^((?:added|changed|fixed)(?:\s+\d{4}(?:-\d{2})?)?|\d{4}(?:-\d{2})?)\s*:\s+/i)
  if (lead && take(lead[1])) text = text.slice(lead[0].length)
  else {
    const key = Object.keys(tags).find((k) => k && text.startsWith(k))
    if (key) take(tags[key])
  }
  return { text, kind, date, tagged: Boolean(kind || date) }
}

const guessed = (text) => {
  const first = fold(text).match(/^\p{L}+/u)?.[0]
  return FIXED.has(first) ? 'fixed' : CHANGED.has(first) ? 'changed' : ''
}

const RTL = /[\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}]/gu

export function buildModel(resume, settings = {}) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const want = Array.isArray(settings.sections) ? settings.sections : SECTIONS
  const on = (k) => want.includes(k)
  const isMap = (o) => o && typeof o === 'object' && !Array.isArray(o)
  const tags = isMap(settings.tags) ? settings.tags : {}
  const learned = isMap(settings.learned) ? settings.learned : {}
  const guess = settings.guessKinds !== false

  // ---- jobs, oldest first: each one is a major version
  let jobs = on('work') ? [...work].reverse() : []
  if (jobs.every((j) => j.startDate)) jobs = jobs.map((j, i) => [j, i]).sort((a, b) => a[0].startDate.slice(0, 7).localeCompare(b[0].startDate.slice(0, 7)) || a[1] - b[1]).map(([j]) => j)
  jobs = jobs.map((j, i) => ({ ...j, major: i + 1, from: yearOf(j.startDate) ?? yearOf(j.endDate), to: j.endDate ? yearOf(j.endDate) : Infinity }))

  const releases = new Map()
  const open = (major, year) => {
    const key = `${major}|${year ?? ''}`
    if (!releases.has(key)) releases.set(key, { major, year, entries: [], job: null, study: '' })
    return releases.get(key)
  }

  // The major version something belongs to: the newest job that had begun by then.
  // Within one year and without months, study is taken to come before the job and a project after it.
  const majorAt = (date, early) => {
    const y = yearOf(date)
    let found = 0
    for (const j of jobs) {
      if (!j.startDate) continue
      const sameYear = y === j.from
      const exact = sameYear && date.length > 4 && j.startDate.length > 4
      if (y > j.from || (exact && month(date) >= month(j.startDate)) || (sameYear && !exact && !early)) found = Math.max(found, j.major)
    }
    return found
  }

  const loose = [] // finished things nobody has dated

  // ---- education
  const running = []
  if (on('education'))
    for (const e of [...education].reverse()) {
      const what = degree(e)
      const at = e.institution
      if (!what && !at) continue
      const text = (verb, alone) => [{ t: what ? `${verb} ` : `${alone} ` }, { t: what || at, b: true, url: what ? '' : e.url }, ...(what && at ? [{ t: ' at ' }, { t: at, url: e.url }] : [])]
      if (e.startDate) {
        const r = open(majorAt(e.startDate, true), yearOf(e.startDate))
        r.entries.push({ kind: 'changed', date: month(e.startDate), text: text('Began', 'Began studying at'), ours: true, order: 1 })
        r.study = r.study || 'begin'
      }
      if (e.endDate) {
        const r = open(majorAt(e.endDate, true), yearOf(e.endDate))
        r.entries.push({ kind: 'added', date: span(e.startDate, e.endDate), text: text('Completed', 'Completed studies at'), ours: true, order: 1 })
        r.study = 'end'
      } else if (e.startDate) running.push({ label: 'In progress', date: `since ${month(e.startDate)}`, text: [{ t: what || at, b: true, url: what ? '' : e.url }, ...(what && at ? [{ t: ` at ${at}` }] : [])] })
      else loose.push({ kind: 'added', date: '', text: text('Completed', 'Studied at'), ours: true })
    }

  // ---- jobs and what was done in them
  for (const j of jobs) {
    const r = open(j.major, j.from)
    r.job = j
    const text = [
      { t: j.position ? 'Started as ' : 'Started at ' },
      ...(j.position ? [{ t: j.position, b: true }] : []),
      // a job without dates has its employer as the heading already
      ...(j.name && (j.from || !j.position || j.url) ? [...(j.position ? [{ t: ' at ' }] : []), { t: j.name, b: !j.position, url: j.url }] : []),
    ]
    if (j.position || j.name) r.entries.push({ kind: 'changed', date: j.startDate ? month(j.startDate) : j.endDate ? `until ${month(j.endDate)}` : '', text, ours: true, order: 0 })
    for (const h of j.highlights) {
      const tag = readTag(h, tags)
      if (!tag.text) continue
      // a year named in the sentence itself counts as its date, if the job was held then
      const said = tag.date || (tag.text.match(/\b(?:in|by|during|since)\s+((?:19|20)\d{2})\b/i) || [])[1] || ''
      const y = yearOf(said)
      const dated = y && j.startDate && y >= j.from && y <= j.to
      const home = dated ? open(j.major, y) : r
      home.entries.push({ kind: tag.kind || (guess && guessed(tag.text)) || 'added', date: dated ? said : span(j.startDate, j.endDate), text: [{ t: tag.text }], job: j.name, order: 2 })
    }
  }

  // ---- projects
  if (on('projects'))
    for (const p of projects) {
      const own = []
      const notes = []
      for (const h of p.highlights) {
        const tag = readTag(h, tags)
        const kind = tag.kind || (guess && guessed(tag.text)) || ''
        if (tag.text) (kind || tag.date ? own : notes).push({ ...tag, kind: kind || 'added' })
      }
      const when = span(p.startDate, p.endDate)
      const name = { t: p.name, b: true, url: p.url }
      if (p.startDate && !p.endDate) {
        running.push({ label: 'In progress', date: `since ${month(p.startDate)}`, text: [name, ...(p.description ? [{ t: `. ${p.description}` }] : [])], notes: p.highlights.map((h) => readTag(h, tags).text), extra: p.keywords })
        continue
      }
      const entry = { kind: 'added', date: when, text: p.name ? [name, ...(p.description ? [{ t: `. ${p.description}` }] : [])] : [{ t: p.description }], notes: notes.map((n) => n.text), extra: p.keywords, order: 3 }
      if (!p.name && !p.description) continue
      const list = p.endDate ? open(majorAt(p.endDate, false), yearOf(p.endDate)).entries : loose
      list.push(entry)
      for (const o of own) {
        const to = o.date ? open(majorAt(o.date, false), yearOf(o.date)).entries : list
        to.push({ kind: o.kind, date: o.date || when, text: [{ t: o.text }], from: p.name, order: 3 })
      }
    }

  // ---- version numbers: a new job bumps the first number, each further year the second
  let all = [...releases.values()].filter((r) => r.entries.length)
  const firstYear = Math.min(...all.filter((r) => r.major === 0).map((r) => r.year))
  for (const r of all) {
    const j = jobs[r.major - 1]
    r.minor = r.major === 0 ? 1 + r.year - firstYear : r.year == null ? 0 : Math.max(0, r.year - j.from)
    r.versions = [`${r.major}.${r.minor}`]
    r.title = r.year == null ? j.name || j.position || '' : String(r.year)
    r.ours = !r.job // the design's own words, which are English
    if (r.job) r.summary = r.job.summary
    else if (r.study) r.summary = r.study === 'end' ? 'Studies completed' : 'Studies begin'
    else if (r.major === 0) r.summary = work.length && on('work') ? 'Before the first job' : ''
    else if (r.year <= j.to && j.name) r.summary = `Year ${r.minor + 1} at ${j.name}`
    // the heading line names the employer, unless it had something else to say
    if (r.study && !r.job) for (const e of r.entries) e.from = e.from || e.job
    // a job without dates stands next to its neighbours in the list
    r.at = r.year ?? jobs.slice(0, r.major).reverse().find((x) => x.from)?.from ?? -Infinity
    r.entries = r.entries.map((e, i) => [e, i]).sort((a, b) => a[0].order - b[0].order || a[1] - b[1]).map(([e]) => e)
  }
  all.sort((a, b) => (a.at === b.at ? b.major - a.major : b.at - a.at))

  // ---- skills join the release that names them first, or the one the person chose
  if (on('skills')) {
    const oldest = [...all].reverse()
    const plain = (e) => [...e.text.map((x) => x.t), ...(e.notes || []), ...(e.extra || [])].join(' ')
    const at = new Map()
    const known = new Set()
    for (const k of skills.flatMap((g) => (g.keywords.length ? g.keywords : [g.name]))) {
      if (!k || known.has(fold(k))) continue
      known.add(fold(k))
      const said = learned[k]
      let r
      if (said) {
        const y = /^\d{4}$/.test(said) ? Number(said) : null
        r = y ? all.find((x) => x.year === y) : oldest.find((x) => x.job?.name === said) || oldest.find((x) => x.entries.some((e) => e.text.some((t) => t.b && t.t === said) || e.text.some((t) => t.t === said)))
      }
      r = r || oldest.find((x) => names([x.job?.summary, ...x.entries.map(plain)].join(' '), k))
      if (r) at.set(r, [...(at.get(r) || []), k])
    }
    for (const [r, list] of at) {
      const entry = { kind: 'added', skill: true, date: r.year ? String(r.year) : '', text: [{ t: list.join(', ') }] }
      // straight after what the job itself brought, so that it is not the first thing folded away
      const i = r.entries.findIndex((e) => e.order === 3)
      r.entries.splice(i < 0 ? r.entries.length : i, 0, entry)
    }
  }

  // ---- a long history: the oldest releases share one tag per job
  const years = all.map((r) => r.year).filter(Boolean)
  const newest = Math.max(...years)
  if (years.length && newest - Math.min(...years) >= COLLAPSE_SPAN) {
    const kept = []
    for (const r of all) {
      const into = r.year && r.year < newest - COLLAPSE_AGE && kept.find((k) => k.old && k.major === r.major)
      if (into) {
        into.versions = [`${r.major}.${r.minor}`, into.versions[into.versions.length - 1]]
        into.title = `${r.year}–${into.lastYear}`
        into.entries.push(...r.entries)
        into.ours = !r.job
        into.summary = r.job ? r.job.summary : r.major === 0 ? 'Before the first job' : into.summary
      } else {
        if (r.year && r.year < newest - COLLAPSE_AGE) Object.assign(r, { old: true, lastYear: r.year })
        kept.push(r)
      }
    }
    all = kept
  }

  for (const r of all) r.id = `v${r.versions[0].replace('.', '-')}`
  if (loose.length) all.push({ id: 'undated', versions: [], major: -1, title: 'Without a date', summary: '', entries: loose })

  // what the word filter looks through
  let n = 0
  for (const r of all)
    for (const e of r.entries) {
      e.id = n++
      e.find = searchable([r.title, r.versions.join(' '), jobs[r.major - 1]?.name, e.order === 0 && r.job?.summary, e.kind, e.skill && 'skill', e.date, e.from, ...e.text.map((x) => x.t), ...(e.notes || []), ...(e.extra || [])].filter(Boolean).join(' '))
    }

  // ---- above the line
  const contact = on('contact')
    ? [
        basics.email && ['Email', basics.email, `mailto:${basics.email}`],
        basics.url && ['Website', plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => [p.network || host(p.url), p.username || plainUrl(p.url), p.url]),
      ].filter(Boolean)
    : []
  const side = extras.sideProject
  if (side.name) running.push({ label: 'Side project', date: '', text: [{ t: side.name, b: true, url: side.url }, ...(side.description ? [{ t: `. ${side.description}` }] : [])] })
  const unreleased = on('unreleased') ? { next: paragraphs(extras.next), running } : { next: [], running: [] }

  const about = paragraphs(basics.summary)
  const outside = paragraphs(extras.outside)
  const notes = on('notes')
    ? [
        ['Why', paragraphs(extras.why)],
        ['How', paragraphs(extras.how)],
        ['Outside work', outside.length ? outside : interests.length ? [interests.map((i) => i.name).filter(Boolean).join(', ')] : []],
      ].filter(([, t]) => t.length && t[0])
    : []

  const sample = [basics.name, basics.label, basics.summary, ...work.map((w) => w.position + w.summary)].join(' ')
  const rtl = (sample.match(RTL) || []).length > (sample.match(/\p{L}/gu) || []).length / 2
  return {
    basics,
    where: place(basics.location),
    lead: about[0] || '',
    more: about.slice(1),
    unreleased,
    contact,
    releases: all,
    totals: Object.fromEntries(KINDS.map((k) => [k, all.reduce((t, r) => t + r.entries.filter((e) => e.kind === k).length, 0)])),
    skills: on('skills') ? skills.filter((g) => g.name || g.keywords.length) : [],
    notes,
    dir: ['ltr', 'rtl'].includes(settings.direction) ? settings.direction : rtl ? 'rtl' : 'ltr',
  }
}

const NOUN = { all: ['entry', 'entries'], added: ['addition', 'additions'], changed: ['change', 'changes'], fixed: ['fix', 'fixes'] }
export const countLine = (kind, entries, releases) => `${plural(entries, ...NOUN[kind])} across ${plural(releases, 'release')}`
