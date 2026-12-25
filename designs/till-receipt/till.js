// Turns a résumé into the lines of a receipt. No drawing here.
import { host, paragraphs, period, place, plainUrl, year } from '../../lib/format'
import { put } from './words'

export const SECTIONS = ['education', 'message', 'work', 'projects', 'side', 'skills', 'how', 'outside', 'next', 'contact']

/* ---- time: the right column --------------------------------------------------------------- */

// Months since year 0.
export const monthNow = () => {
  const d = new Date()
  return d.getFullYear() * 12 + d.getMonth()
}

const at = (date) => {
  const [y, m] = String(date).split('-').map(Number)
  return { month: y * 12 + (m ? m - 1 : 0), exact: Boolean(m) }
}

// The stretch of months [from, to) a dated item covers, or null when that cannot be known.
// Months count both ends (June to June is 13 of them). Bare years are only subtracted, 2019 to 2021
// is two years, and the answer is kept to whole years because nothing finer is known.
function stretch({ startDate, endDate }, today) {
  if (!startDate) return null
  const a = at(startDate)
  const b = endDate ? at(endDate) : { month: today, exact: true }
  let length
  if (a.exact && b.exact) length = b.month - a.month + 1
  else length = Math.round(((endDate ? b.month : today - (today % 12)) - a.month) / 12) * 12
  return length < 0 ? null : [a.month, a.month + length]
}

const months = (s) => s[1] - s[0]

// Calendar time covered: a month two items share is counted once.
function covered(list) {
  let sum = 0
  let end = -Infinity
  for (const [a, b] of [...list].sort((p, q) => p[0] - q[0])) {
    if (b <= end) continue
    sum += b - Math.max(a, end)
    end = b
  }
  return sum
}

// 70 -> "5Y 10M", and the same in words.
export function length(n, w) {
  const y = Math.floor(n / 12)
  const m = n % 12
  if (!n) return { print: `<1${w.y}`, say: w.underYear }
  return {
    print: [y && y + w.y, m && m + w.m].filter(Boolean).join(' '),
    say: [y && (y === 1 ? w.year : put(w.years, y)), m && (m === 1 ? w.month : put(w.months, m))].filter(Boolean).join(' '),
  }
}

/* ---- text --------------------------------------------------------------------------------- */

const cells = (ch) => (/[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/.test(ch) ? 2 : 1)
const width = (text) => [...text].reduce((n, ch) => n + cells(ch), 0)

// Breaks a text into lines of at most `max` cells: at spaces, after hyphens, and inside a word only if it must.
function wrap(text, max) {
  const lines = ['']
  const parts = text.split(/\s+/).flatMap((word) => word.split(/(?<=[-‐–])/).map((p, i) => [p, i === 0]))
  let cut = false
  for (const [part, spaced] of parts) {
    const last = lines[lines.length - 1]
    const joined = last && spaced ? `${last} ${part}` : last + part
    if (width(joined) <= max) {
      lines[lines.length - 1] = joined
      continue
    }
    if (last) lines.push('')
    for (const ch of part) {
      if (width(lines[lines.length - 1] + ch) > max) {
        lines.push('')
        cut = true
      }
      lines[lines.length - 1] += ch
    }
  }
  return { lines, cut }
}

// The name, as large as a 32-character line allows: double width if it fits in two lines, else one and a half, else single.
// Every size is stretched to double height.
export function nameplate(name) {
  for (const size of [2, 1.5]) {
    const { lines, cut } = wrap(name, Math.floor(32 / size))
    if (!cut && lines.length <= 2) return { size, lines }
  }
  return { size: 1, lines: wrap(name, 32).lines }
}

// First sentence, and whatever follows it.
function sentence(text) {
  const hit = text.match(/^[\s\S]{12,}?[.!?。！？؟](?=\s|$)|^[^。！？]+[。！？]/)
  return hit ? [hit[0].trim(), text.slice(hit[0].length).trim()] : [text, '']
}

// Is this person's text mostly written right to left?
function rightToLeft(text) {
  const rtl = (text.match(/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g) || []).length
  const all = (text.match(/\p{L}/gu) || []).length
  return rtl * 2 > all
}

const degree = (e) => [e.studyType, e.area].filter(Boolean).join(' ')

/* ---- barcode: Code 128, set B ------------------------------------------------------------- */

// Letters outside plain Latin have no bars; a name with none that do gets no barcode.
export function barcode(name) {
  const plain = (t) => t.normalize('NFKD').replace(/[^\x20-\x7e]/g, '').replace(/\s+/g, ' ').trim()
  const whole = plain(name)
  if ([...name].filter((c) => /\p{L}/u.test(c)).length > 2 * whole.replace(/[^a-z]/gi, '').length || !whole) return null
  // The paper holds 24 characters with bars still about a pixel wide. A longer name is shortened the
  // way a person would do it: the middle goes first, then the first name, then half of a double surname.
  const parts = whole.split(' ')
  const first = parts[0]
  const last = parts[parts.length - 1]
  const half = last.split('-').pop()
  const tries = [whole, `${first} ${last}`, `${first[0]} ${last}`, `${first} ${half}`, `${first[0]} ${half}`, half]
  const text = tries.find((t) => t.length <= 24) || half.slice(0, 24)
  const START = 104
  const values = [...text].map((c) => c.charCodeAt(0) - 32)
  const check = values.reduce((sum, v, i) => sum + v * (i + 1), START) % 103
  // how the typeface maps the 107 patterns to characters
  const glyph = (v) => (v === 0 ? '\u00c2' : String.fromCharCode(v < 95 ? v + 32 : v + 100))
  // how large to set it, in cells: 29 cells wide whatever its length, and always 4.6 cells tall.
  // In this typeface a bar is 0.03 of the type size wide and the code stands 0.6 of it high.
  const size = 29 / ((values.length * 11 + 35) * 0.03)
  return { text, size: size.toFixed(3), tall: (4.6 / (size * 0.6)).toFixed(3), code: [START, ...values, check, 106].map(glyph).join('') }
}

/* ---- the receipt -------------------------------------------------------------------------- */

export function ring(resume, settings, w, today) {
  const { basics, extras } = resume
  const wanted = Array.isArray(settings?.sections) ? settings.sections : SECTIONS
  const on = (key) => wanted.includes(key)
  const pick = (key, value, empty) => (on(key) ? value : empty)

  // one human sentence where a shop prints its address; the rest is the message from staff
  const [first, rest] = sentence(paragraphs(basics.summary)[0] || '')
  const short = first && width(first) <= 128
  const tail = paragraphs(basics.summary).slice(1)
  const message = [...(short ? [rest, ...tail] : paragraphs(basics.summary)), ...paragraphs(extras.why)].filter(Boolean)

  const entry = (x) => ({ ...x, when: period(x.startDate, x.endDate), span: stretch(x, today) })
  const dept = (list) => {
    const items = list.map(entry)
    const known = items.length > 0 && items.every((x) => x.span)
    return { items, known, sum: known ? items.reduce((n, x) => n + months(x.span), 0) : null }
  }
  const work = dept(pick('work', resume.work, []))
  const projects = dept(pick('projects', resume.projects, []))

  // the total is calendar time, so what two lines share is taken off first, in plain sight
  const used = [work, projects].filter((d) => d.items.length)
  let total = null
  if (used.length && used.every((d) => d.known)) {
    const spans = used.flatMap((d) => d.items.map((x) => x.span))
    const once = covered(spans)
    total = { months: once, overlap: used.reduce((n, d) => n + d.sum, 0) - once }
  }

  const education = pick('education', resume.education, []).map((e) => ({
    title: degree(e) || e.institution,
    under: degree(e) ? e.institution : '',
    year: year(e.endDate) || year(e.startDate),
    url: e.url,
  }))
  const skills = pick('skills', resume.skills, [])
  const contact = pick(
    'contact',
    [
      basics.email && [w.email, basics.email, `mailto:${basics.email}`],
      basics.url && [w.website, plainUrl(basics.url), basics.url],
      ...basics.profiles.map((p) => [p.network || host(p.url), plainUrl(p.url), p.url]),
    ].filter(Boolean),
    []
  )
  const next = pick('next', extras.next, '')

  /* the Summary: one line for each section */
  const few = (names, n) => {
    const said = [...new Set(names)].slice(0, n)
    const rest = names.filter((x) => !said.includes(x)).length
    return said.join(', ') + (rest ? ` ${put(w.more, rest)}` : '')
  }
  const [last, ...earlier] = work.items
  const before = earlier.length && earlier.every((x) => x.span) ? covered(earlier.map((x) => x.span)) : null
  const summary = [
    last && {
      label: last.endDate ? w.lately : w.now,
      text: [last.position, last.name].filter(Boolean).join(', '),
      months: last.span ? months(last.span) : null,
    },
    earlier.length > 0 && { label: w.before, text: few(earlier.map((x) => x.name), 2), months: before },
    projects.items.length > 0 && { label: w.made, text: few(projects.items.map((x) => x.name), 2) },
    education.length > 0 && { label: w.learned, text: [education[0].title, education[0].under].filter(Boolean).join(', '), year: education[0].year },
    skills.length > 0 && { label: w.good, text: few(skills.map((x) => x.name), 4) },
    next && { label: w.then, text: sentence(next)[0] },
  ].filter(Boolean)

  return {
    name: basics.name,
    plate: nameplate(basics.name),
    label: basics.label,
    line: short ? first : '',
    where: place(basics.location),
    rtl: rightToLeft([basics.name, basics.label, basics.summary].join(' ')),
    message: pick('message', message, []),
    education,
    work,
    projects,
    side: on('side') && extras.sideProject.name ? extras.sideProject : null,
    total,
    skills,
    how: pick('how', paragraphs(extras.how), []),
    outside: pick('outside', extras.outside ? paragraphs(extras.outside) : [resume.interests.map((i) => i.name).join(', ')].filter(Boolean), []),
    next: paragraphs(next),
    contact,
    code: barcode(basics.name),
    summary,
  }
}

export const spanMonths = (x) => (x.span ? months(x.span) : null)
