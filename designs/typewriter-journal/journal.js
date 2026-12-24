// Turns a résumé into a journal: dated entries, oldest first, laid out on sheets.
//
// A paragraph is a list of runs. A run is { t: text, href?, red?, del? }.
import { host, paragraphs, place, plainUrl } from '../../lib/format'

export const SECTIONS = ['about', 'work', 'projects', 'education', 'skills', 'else', 'contact']
const SHEET = 30.5 // lines on one sheet, dates and gaps included
const FULL = 24 // lines of unbroken text on one sheet: about 220 words
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
export const isRtl = (t) => RTL.test(t)

export function longDate(date) {
  if (!date) return ''
  const [y, m, d] = date.split('-')
  return [d && Number(d), m && MONTHS[m - 1], y].filter(Boolean).join(' ')
}
const shortDate = (date) => {
  const [y, m] = date.split('-')
  return m ? `${MONTHS[m - 1].slice(0, 3)} ${y}` : y
}

// a full stop, when a sentence was left without one, in the scripts that end one with a dot
const dot = (t) => (/[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Hebrew}\p{Script=Arabic}\d)"'’”]$/u.test(t) ? `${t}.` : t)
const sentences = (t) => t.split(/(?<=[.!?]\s)|(?<=[。！？])/).filter(Boolean)
const lines = (t) => t.length / 58
const paraCost = (p) => 0.3 + Math.ceil(p.runs.reduce((n, r) => n + lines(r.t), 0))
const entryCost = (kind, paras) => (kind === 'about' ? 0.6 : kind === 'project' ? 4 : 2.5) + paras.reduce((n, p) => n + paraCost(p), 0)
const plain = (t) => ({ runs: [{ t }] })

// The last sentence of an entry is typed on the red half of the ribbon.
function redden(paras) {
  if (!paras.length) return paras
  const last = paras[paras.length - 1]
  const run = last.runs[last.runs.length - 1]
  if (run.red) return paras
  const parts = sentences(run.t)
  const tail = parts.pop()
  const runs = [...last.runs.slice(0, -1), ...(parts.length ? [{ ...run, t: parts.join('') }] : []), { ...run, t: tail, red: true }]
  return [...paras.slice(0, -1), { ...last, runs }]
}

// The body of a job, a school or a project: an opening line, what it was, what came of it.
function body(opening, text, highlights) {
  const [first, ...rest] = paragraphs(text)
  const paras = [{ runs: first ? [...opening, { t: ` ${dot(first)}` }] : opening }, ...rest.map((t) => plain(dot(t)))]
  const points = highlights.map(dot)
  const outcome = points.pop()
  if (points.length) paras.push(plain(points.join(' ')))
  if (outcome) paras.push({ runs: [{ t: outcome, red: true }] })
  return redden(paras.map((p) => ({ ...p, runs: p.runs.filter((r) => r.t.trim()) })))
}

// Undated items stay beside their dated neighbours in the résumé's own order.
// A project dated only by its year goes after the jobs begun that year, a job or a school before them.
function sortKeys(list, kind) {
  let key = ''
  const keys = []
  for (let i = list.length - 1; i >= 0; i--) {
    const d = list[i].startDate || list[i].endDate
    if (d) key = d.length === 4 && kind === 'project' ? `${d}-99` : d
    keys[i] = key || (kind === 'school' ? '0' : '9999')
  }
  return keys
}

function datedEntries(resume, on, english) {
  const { work, projects, education } = resume
  const started = (item, name) => [...(english ? [{ t: 'Started at ' }] : []), { t: name, href: item.url }, { t: '.' }]
  const until = (item) => (item.endDate && item.endDate !== item.startDate ? `until ${shortDate(item.endDate)}` : '')
  const collect = (list, kind, make) => {
    const keys = sortKeys(list, kind)
    // résumés list the newest first; a journal runs the other way
    return list.map((item, i) => ({ kind, key: keys[i], date: item.startDate || item.endDate, title: item.name || item.institution, ...make(item) })).reverse()
  }
  const all = [
    ...(on.has('education')
      ? collect(education, 'school', (e) => {
          const degree = [e.studyType, e.area].filter(Boolean).join(', ')
          return { note: e.startDate ? until(e) : '', paras: body([...started(e, e.institution), ...(degree ? [{ t: ` ${dot(degree)}` }] : [])], '', []) }
        })
      : []),
    ...(on.has('work')
      ? collect(work, 'job', (w) => ({
          open: Boolean(w.startDate && !w.endDate),
          note: w.startDate ? until(w) || (w.endDate ? '' : 'still here') : '',
          paras: body([...started(w, w.name), ...(w.position ? [{ t: ` ${dot(w.position)}` }] : [])], w.summary, w.highlights),
        }))
      : []),
    ...(on.has('projects')
      ? collect(projects, 'project', (p) => ({
          note: [p.keywords.join(', '), p.startDate ? until(p) : ''].filter(Boolean).join('; '),
          paras: body([{ t: p.name, href: p.url }, { t: '.' }], p.description, p.highlights),
        }))
      : []),
  ]
  const rank = { school: 0, job: 1, project: 2 }
  all.sort((a, b) => (a.key === b.key ? rank[a.kind] - rank[b.kind] : a.key < b.key ? -1 : 1))
  // the oldest ink has faded: school days before the first job, or else the first page of a long journal
  const job = all.findIndex((e) => e.kind === 'job')
  all.forEach((e, i) => {
    e.id = `entry-${i + 1}`
    e.faded = e.kind === 'school' && (job < 0 || i < job)
  })
  if (all.length > 3 && !all.some((e) => e.faded)) all[0].faded = true
  return all
}

// Cuts an entry that is longer than a sheet, between sentences.
function cut(paras, room) {
  const parts = [[]]
  let used = 0
  for (const p of paras) {
    let into = null
    for (const run of p.runs) {
      const pieces = sentences(run.t).flatMap((t) => (lines(t) > SHEET ? t.match(/[\s\S]{1,900}(?:\s|$)|[\s\S]{1,900}/g) : [t]))
      for (const t of pieces) {
        const n = lines(t)
        if (used && used + n > room) {
          parts.push([])
          used = 0
          room = FULL
          if (into) into = { runs: [], carried: true }
          if (into) parts[parts.length - 1].push(into)
        }
        if (!into) {
          into = { runs: [] }
          parts[parts.length - 1].push(into)
        }
        const last = into.runs[into.runs.length - 1]
        if (last && last.from === run) last.t += t
        else into.runs.push({ ...run, t, from: run })
        used += n
      }
    }
    used = Math.ceil(used) + 0.4
  }
  for (const part of parts) for (const p of part) p.runs = p.runs.map(({ from, ...r }) => r)
  return parts
}

// Where the person has given an earlier wording for a phrase, it is typed first and struck out.
function strike(paras, earlier, rtl) {
  return paras.map((p) => ({
    ...p,
    mixed: !rtl && p.runs.some((r) => isRtl(r.t)),
    runs: p.runs.flatMap((r) => {
      if (r.href) return [r]
      for (const { was, now } of earlier) {
        const at = r.t.indexOf(now)
        if (at >= 0) return [{ ...r, t: r.t.slice(0, at) }, { ...r, t: was, del: true }, { ...r, t: ` ${r.t.slice(at)}` }].filter((x) => x.t)
      }
      return [r]
    }),
  }))
}

export function initials(name) {
  const parts = name.split(/\s+/).filter(Boolean)
  if (!/^\p{L}/u.test(name) || /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(name)) return name
  const letter = (w) => `${[...w][0].toUpperCase()}.`
  return parts.slice(0, 4).map((w) => w.split('-').filter(Boolean).map(letter).join('-')).join(' ')
}

export function makeJournal(resume, settings) {
  const { basics, skills, interests, extras } = resume
  const on = new Set(Array.isArray(settings?.sections) ? settings.sections.filter((x) => SECTIONS.includes(x)) : SECTIONS)
  const earlier = (Array.isArray(settings?.earlier) ? settings.earlier : []).filter((e) => typeof e?.was === 'string' && typeof e?.now === 'string' && e.was.trim() && e.now.trim())
  const rtl = isRtl(basics.name) || isRtl(basics.summary.slice(0, 40))
  // the journal's own few words are English, so a right-to-left journal goes without them
  const english = !rtl

  const entries = datedEntries(resume, on, english)

  let about = []
  if (on.has('about')) {
    about = [...paragraphs(basics.summary), ...paragraphs(extras.why)].map((t) => plain(dot(t)))
    // it starts mid-thought
    if (about.length && english) about[0].runs[0].t = `...${about[0].runs[0].t}`
    if (about.length > 1 || (about[0] && sentences(about[0].runs[0].t).length > 1)) about = redden(about)
  }

  const how = on.has('skills') ? redden(paragraphs(extras.how).map((t) => plain(dot(t)))) : []
  const known = on.has('skills') ? skills : []

  const loose = []
  if (on.has('else')) {
    const away = extras.outside || interests.map((i) => i.name).join(', ')
    loose.push(...paragraphs(away).map((t) => plain(dot(t))))
    const side = extras.sideProject
    if (side.name)
      loose.push({ runs: [...(english ? [{ t: 'On the side: ' }] : []), { t: side.name, href: side.url }, { t: '.' }, ...(side.description ? [{ t: ` ${dot(side.description)}` }] : [])] })
    if (extras.next) loose.push({ runs: [{ t: `${english ? 'Next: ' : ''}${dot(extras.next)}`, red: true }] })
  }

  const contact = on.has('contact')
    ? [
        basics.email && ['Email', basics.email, `mailto:${basics.email}`],
        basics.url && ['Website', plainUrl(basics.url), basics.url],
        ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
      ].filter(Boolean)
    : []

  // the list of dates on the top sheet
  const open = entries.findLastIndex((e) => e.open)
  const mark = open >= 0 ? open : entries.length - 1
  const list = entries.map((e, i) => ({ id: e.id, date: e.date ? shortDate(e.date) : '', title: e.title, mark: i === mark && e.date ? (open >= 0 ? 'now' : 'latest') : '' }))
  if (known.length || how.length) list.push({ id: known.length ? 'skills' : 'how-i-work', date: '', title: known.length ? 'Without looking it up' : 'How I work' })
  if (loose.length) list.push({ id: 'everything-else', date: '', title: 'Everything else' })
  if (contact.length) list.push({ id: 'write-to-me', date: '', title: 'Write to me' })
  const dates = list.length > 1 ? list : []
  const widest = Math.max(4, ...dates.map((d) => d.date.length))
  const paired = dates.length > 12 && widest <= 4

  // lay it out on sheets
  const sheets = [{ blocks: [], used: 4.5 + (dates.length ? 1.3 + dates.length * (paired ? 0.5 : 1) : 0) }]
  const top = () => sheets[sheets.length - 1]
  const fresh = () => sheets.push({ blocks: [], used: 0 })
  const put = (block, cost) => {
    top().blocks.push(block)
    top().used += cost
  }
  const lay = (entry, { alone } = {}) => {
    const cost = entryCost(entry.kind, entry.paras)
    if (alone || (top().used && top().used + cost > SHEET && entry.kind !== 'about')) fresh()
    const room = entry.kind === 'about' ? Math.max(SHEET - top().used, 12) : SHEET
    const parts = cost > room ? cut(entry.paras, Math.min(room, FULL)) : [entry.paras]
    parts.forEach((paras, i) => {
      if (i) fresh()
      put({ ...entry, paras: strike(paras, earlier, rtl), part: i + 1, id: i ? `${entry.id}-${i + 1}` : entry.id }, entryCost(entry.kind, paras))
    })
  }
  if (about.length) lay({ kind: 'about', id: 'about', title: 'About', paras: about })
  entries.forEach((e, i) => lay(e, { alone: i === 0 && dates.length > 0 && sheets.length === 1 }))
  if (known.length) {
    // a long list of skills goes on over the next sheet
    const groups = [[]]
    let used = 2.5
    for (const k of known) {
      const n = 1 + Math.max(1, k.keywords.length)
      if (used + n > SHEET + 4 && groups[groups.length - 1].length) {
        groups.push([])
        used = 2.5
      }
      groups[groups.length - 1].push(k)
      used += n
    }
    groups.forEach((g, i) => {
      const last = i === groups.length - 1
      if (top().blocks.length || i) fresh()
      put({ kind: 'skills', id: i ? `skills-${i + 1}` : 'skills', part: i + 1, skills: g, paras: last ? strike(how, earlier, rtl) : [] }, last ? entryCost('skills', how) - 2.5 + used : SHEET)
    })
  } else if (how.length) {
    if (english) how[0].runs.unshift({ t: 'How I work: ' })
    lay({ kind: 'how', id: 'how-i-work', title: 'How I work', paras: how })
  }
  if (loose.length) lay({ kind: 'else', id: 'everything-else', title: 'Everything else', paras: loose })
  const sign = initials(basics.name)
  if (contact.length) {
    if (top().blocks.length) fresh()
    put({ kind: 'contact', id: 'write-to-me', title: 'Write to me', contact, sign, paras: [], part: 1 }, 0)
    top().letter = sheets.length > 1
  } else if (top().blocks.length) top().sign = sign

  return { name: basics.name, role: on.has('about') ? [basics.label, place(basics.location)].filter(Boolean) : [], dates, widest, paired, sheets, rtl, count: entries.length }
}
