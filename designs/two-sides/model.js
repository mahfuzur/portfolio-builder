// Turns a résumé into rows that face each other across the divide. Nothing here is guessed about the person:
// a thing stands beside years only when the résumé dates it, and two things are partners only when their dates meet.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'

const ROWS = 12 // rows shown before the earliest gather behind one button
export const LAYERS = {
  work: [['jobs', 'Jobs'], ['projects', 'Projects'], ['skills', 'Skills']],
  life: [['learning', 'Learning'], ['interests', 'Interests'], ['places', 'Places']],
}

// ---- dates ----
// A date as the months it can mean: "2013" is any month of 2013, "2013-08" is one.
const NOW = 9999 * 12
const month = (date, last) => {
  const [y, m] = String(date).split('-').map(Number)
  return y * 12 + (m ? m - 1 : last ? 11 : 0)
}
const span = (x) => {
  if (!x.startDate && !x.endDate) return null
  const from = month(x.startDate || x.endDate, false)
  const to = x.endDate ? month(x.endDate, true) : NOW
  return { from, to: Math.max(from, to) }
}
const yearOf = (m) => (m >= NOW ? 'now' : String(Math.floor(m / 12)))
const overlap = (a, b) => (a && b ? Math.min(a.to, b.to) - Math.max(a.from, b.from) + 1 : 0)
const shared = (a, b) => {
  const from = yearOf(Math.max(a.from, b.from))
  const to = yearOf(Math.min(a.to, b.to))
  return from === to ? from : `${from}–${to}`
}

// ---- words ----
const fold = (t) => t.toLowerCase().normalize('NFKC')
const stem = (t) => fold(t).trim().replace(/([^s])s$/, '$1')
const escape = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const SPACELESS = /[\u3040-\u30ff\u3400-\u9fff\u0e00-\u0e7f]/
// Is this name written in that text? Short names such as "CAD" or "R" have to match their capitals.
function names(text, name) {
  if (!text || !name) return false
  if (SPACELESS.test(name)) return text.includes(name)
  const short = [...name].length <= 3
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${escape(short ? name : stem(name))}${short ? '' : 's?'}(?![\\p{L}\\p{N}])`, 'u')
  return re.test(short ? text : fold(text))
}
// "Drainage" is one half of "Grading and drainage"
const halves = (name) => [name, ...name.split(/\s+(?:and|&)\s+|\s*\/\s*/i)].map(stem)

export function splitSentence(text) {
  const [first = '', ...rest] = paragraphs(text)
  const m = first.match(/^[\s\S]+?(?:[.!?…]+["'”’)]?(?=\s+[^\p{Ll}\s])|[。！？](?=.))/u)
  const lead = m ? m[0].trim() : first
  return { lead, rest: [first.slice(lead.length).trim(), ...rest].filter(Boolean) }
}

const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' ')

export function build(resume, settings) {
  const { basics, work, projects, skills, education, interests, extras } = resume
  const on = Array.isArray(settings?.layers) ? new Set(settings.layers) : null
  const allowed = (layer) => !on || on.has(layer)
  const { lead, rest } = splitSentence(basics.summary)

  // ---- the work side ----
  const jobs = (allowed('jobs') ? work : []).map((w, i) => ({
    id: `job-${i}`,
    side: 'work',
    layer: 'jobs',
    span: span(w),
    current: Boolean(w.startDate && !w.endDate),
    when: period(w.startDate, w.endDate),
    title: w.position || w.name,
    sub: w.position ? w.name : '',
    text: paragraphs(w.summary),
    points: w.highlights,
    url: w.url,
    raw: [w.name, w.position, w.summary, ...w.highlights].join('\n'),
    source: w,
    projects: [],
  }))
  const works = (allowed('projects') ? projects : []).map((p, i) => ({
    id: `project-${i}`,
    side: 'work',
    layer: 'projects',
    kind: 'Project',
    span: span(p),
    when: period(p.startDate, p.endDate),
    title: p.name,
    text: paragraphs(p.description),
    points: p.highlights,
    tags: p.keywords,
    url: p.url,
    raw: [p.name, p.description, ...p.highlights].join('\n'),
    source: p,
  }))

  // A project goes under a job when one names the other, or else under the job whose dates cover most of it.
  // The second kind says so, because the dates are all there is to go on.
  const loose = []
  for (const p of works) {
    const named = jobs.find((j) => names(j.raw, p.title) || names(p.raw, j.source.name))
    const dated = jobs
      .map((j) => [j, overlap(j.span, p.span)])
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1])[0]
    if (named) named.projects.push(p)
    else if (dated) {
      p.kind = 'Project in the same years'
      dated[0].projects.push(p)
    } else loose.push(p)
  }

  // Skills stand beside a job when its own words, or a project under it, name them.
  const groups = (allowed('skills') ? skills : []).map((g) => ({ name: g.keywords.length ? g.name : '', words: g.keywords.length ? g.keywords : [g.name] }))
  const used = (job) =>
    groups
      .map((g) => ({
        name: g.name,
        words: g.words.filter(
          (w) => names(job.raw, w) || job.projects.some((p) => names(p.raw, w) || p.tags.some((t) => halves(w).includes(stem(t))))
        ),
      }))
      .filter((g) => g.words.length)

  // ---- the life side ----
  const courses = (allowed('learning') ? education : []).map((e, i) => ({
    id: `learning-${i}`,
    side: 'life',
    layer: 'learning',
    kind: 'Learning',
    span: span(e),
    when: period(e.startDate, e.endDate),
    title: degree(e) || e.institution,
    sub: degree(e) ? e.institution : '',
    text: [],
    points: [],
    url: e.url,
  }))
  const aboutText = [...rest, ...paragraphs(extras.why)]
  const about = aboutText.length ? { id: 'about', side: 'life', layer: '', title: 'About me', text: aboutText, points: [], voice: true } : null

  const side = extras.sideProject
  const undatedLife = [
    ...courses.filter((c) => !c.span),
    allowed('interests') && extras.outside && { id: 'outside', side: 'life', layer: 'interests', title: 'Outside work', text: paragraphs(extras.outside), points: [], voice: true },
    allowed('interests') && interests.length && { id: 'interests', side: 'life', layer: 'interests', title: 'Interests', text: [], points: [], words: interests },
    allowed('interests') && side.name && { id: 'side', side: 'life', layer: 'interests', kind: 'Side project', title: side.name, text: paragraphs(side.description), points: [], url: side.url },
    allowed('places') && place(basics.location) && { id: 'place', side: 'life', layer: 'places', kind: 'Based in', title: place(basics.location), text: [], points: [] },
    extras.next && { id: 'next', side: 'life', layer: '', title: 'What I want next', text: paragraphs(extras.next), points: [], voice: true },
  ].filter(Boolean)
  const how = extras.how ? { id: 'how', side: 'work', layer: '', title: 'How I work', text: paragraphs(extras.how), points: [] } : null

  // ---- rows of years, newest first ----
  const row = (key, sp, more) => ({ key, span: sp, work: [], life: [], skills: [], ...more })
  const rows = jobs
    .filter((j) => j.span)
    .map((j) => row(j.id, j.span, { work: [j, ...j.projects], skills: used(j), job: j }))
  for (const p of loose.filter((p) => p.span)) rows.push(row(p.id, p.span, { work: [p] }))
  for (const c of courses.filter((c) => c.span)) {
    const best = rows
      .map((r) => [r, overlap(r.span, c.span)])
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1])[0]
    if (best) best[0].life.push(c)
    else rows.push(row(c.id, c.span, { life: [c] }))
  }
  rows.sort((a, b) => b.span.to - a.span.to || b.span.from - a.span.from)
  for (const r of rows) {
    const [a, b] = [yearOf(r.span.from), yearOf(r.span.to)]
    r.marks = a === b ? [a, ''] : [a, b]
    r.years = a === b ? a : `${a}–${b}`
  }

  // About is written in the present, so it faces the current role and that row is marked "right now", not with years.
  let undatedHow = how
  let headAbout = null
  if (about) {
    const now = rows.find((r) => r.job?.current)
    if (now) {
      rows.splice(rows.indexOf(now), 1)
      rows.unshift(now)
      now.life.unshift(about)
      now.marks = ['right', 'now']
      now.years = 'now'
    } else if (rows.length) {
      rows.unshift(row('about', null, { life: [about], work: how ? [how] : [], marks: ['', ''], years: '', quiet: true }))
      undatedHow = null
    } else headAbout = about
  }

  // ---- everything the résumé gives no dates for ----
  const undated = row('undated', null, {
    undated: true,
    marks: rows.length ? ['no', 'dates'] : ['', ''],
    years: '',
    life: [headAbout, ...undatedLife].filter(Boolean),
    work: [
      ...jobs.filter((j) => !j.span).flatMap((j) => [j, ...j.projects]),
      undatedHow,
      ...loose.filter((p) => !p.span),
      groups.length && { id: 'skills', side: 'work', layer: 'skills', title: 'Skills', text: [], points: [], groups },
    ].filter(Boolean),
  })

  const lifeCount = rows.reduce((n, r) => n + r.life.length, 0) + undated.life.length
  const workCount = rows.reduce((n, r) => n + r.work.length, 0) + undated.work.length
  const all = [...rows, undated].filter((r) => r.work.length + r.life.length)
  const items = all.flatMap((r) => [...r.work, ...r.life])

  // ---- partners: dated things whose dates meet ----
  const pairs = []
  const link = (a, b, label) => pairs.push({ a: a.id, b: b.id, label })
  for (const a of items.filter((x) => x.side === 'work' && x.span))
    for (const b of items.filter((x) => x.side === 'life' && x.span)) if (overlap(a.span, b.span) > 0) link(a, b, shared(a.span, b.span))
  const nowRow = rows.find((r) => r.marks[0] === 'right')
  if (nowRow) link(nowRow.job, about, 'now')
  const byId = Object.fromEntries(items.map((x) => [x.id, x]))
  for (const x of items) {
    x.partners = pairs
      .filter((p) => p.a === x.id || p.b === x.id)
      .map((p) => {
        const other = byId[p.a === x.id ? p.b : p.a]
        return { id: other.id, title: other.title, label: p.label }
      })
    x.dated = Boolean(x.span) || x.partners.length > 0
    x.chip = cut(x.layer === 'jobs' ? [x.title, x.sub].filter(Boolean).join(', ') : x.title)
  }

  // the first gap on a side is a sentence, the ones after it are short
  const told = { work: false, life: false }
  for (const r of all) {
    if (r.undated) continue
    for (const s of ['work', 'life']) {
      if (r[s].length || !(s === 'work' ? workCount : lifeCount)) continue
      // something of these years may stand in a neighbour's row, which it shares more time with
      const near = r.span && all.find((o) => o !== r && o[s].some((x) => overlap(x.span, r.span) > 0))
      if (near) {
        const x = near[s].find((x) => overlap(x.span, r.span) > 0)
        r[`${s}Gap`] = `See the row for ${near.years.replace('–', ' to ')}: ${x.title}, ${x.when}`
        continue
      }
      const thing = s === 'work' ? 'No work' : 'Nothing outside work'
      r[`${s}Gap`] = r.quiet ? 'No current role is given.' : told[s] ? 'Nothing given' : `${thing} is given for ${r.years.replace('–', ' to ')}.`
      told[s] = true
    }
  }

  const present = (s) =>
    LAYERS[s].filter(([k]) => items.some((x) => x.side === s && x.layer === k) || (k === 'skills' && all.some((r) => r.skills.length))).map(([k, label]) => ({ key: k, label }))

  const contact = [
    basics.url && { label: 'Website', text: plainUrl(basics.url), href: basics.url },
    ...basics.profiles.map((p) => ({ label: p.network || host(p.url), text: plainUrl(p.url), href: p.url })),
  ].filter(Boolean)

  const dated = all.filter((r) => !r.undated)
  const early = dated.slice(ROWS)
  return {
    name: basics.name,
    label: basics.label,
    lead,
    shown: dated.slice(0, ROWS),
    earlier: early,
    earlierYears: early.length ? `${yearOf(Math.min(...early.map((r) => r.span.from)))} to ${yearOf(Math.max(...early.map((r) => r.span.to)))}` : '',
    undated: all.find((r) => r.undated) || null,
    margin: all.some((r) => r.skills.length),
    hasWork: workCount > 0,
    hasLife: lifeCount > 0,
    layers: { work: present('work'), life: present('life') },
    // one or two things in all: they are set large and share one screen with the name
    short: items.length < 3 && all.length === 1,
    email: basics.email,
    contact,
  }
}

// ---- the name ----
// How wide a text sets, in ems of the display face. Rough, and on the generous side.
const wide = (text) =>
  [...text].reduce((n, c) => {
    if (/\p{M}/u.test(c)) return n
    if (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/.test(c)) return n + 1.02
    if (/[mwMW@]/.test(c)) return n + 0.88
    if (/[\p{Lu}]/u.test(c)) return n + 0.7
    if (/[iljftrI.,'’\- ]/.test(c)) return n + 0.36
    return n + 0.55
  }, 0)

// The name in as few lines as let it stand large: one or two on a wide screen, up to three on a phone,
// where a double-barrelled name may also break after its hyphen.
function breakName(name, max, most, hyphens) {
  let parts = name.split(/\s+/).filter(Boolean).map((w) => ({ w, gap: ' ' }))
  if (hyphens) parts = parts.flatMap(({ w, gap }) => w.split(/(?<=\p{L}{3}-)(?=\p{L}{3})/u).map((x, i) => ({ w: x, gap: i ? '' : gap })))
  const text = (a, b) => parts.slice(a, b).map((p, i) => (i ? p.gap : '') + p.w).join('')
  // the narrowest way to set the parts from `a` on in `n` lines
  const best = (a, n) => {
    if (n === 1 || a === parts.length - 1) return [text(a)]
    let found = null
    for (let b = a + 1; b < parts.length; b++) {
      const lines = [text(a, b), ...best(b, n - 1)]
      const w = Math.max(...lines.map(wide))
      if (!found || w < found.w) found = { lines, w }
    }
    return found.lines
  }
  let lines = [name]
  for (let n = 1; n <= most; n++) {
    lines = best(0, Math.min(n, parts.length))
    if (Math.max(...lines.map(wide)) <= max) break
  }
  return { lines, em: Math.max(...lines.map(wide), 1.2) }
}

export const setName = (name) => ({ wide: breakName(name, 8.4, 2, false), phone: breakName(name, 4, 3, true) })

// 24 characters at most, counted as a reader would, for the titles of the side that follows
export const cut = (text, n = 24) => {
  const chars = [...text]
  return chars.length > n ? `${chars.slice(0, n - 1).join('').trimEnd()}…` : text
}
