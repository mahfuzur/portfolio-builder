// Small helpers for the paper's own sentences. Everything here is plain text work.

const SMALL = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export const numeral = (n) => SMALL[n] || String(n)
export const count = (n, one, many = `${one}s`) => `${numeral(n)} ${n === 1 ? one : many}`
export const upper = (t) => t.charAt(0).toUpperCase() + t.slice(1)
export const andList = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`)

const END = /[.!?…。！？؟]["'”’)\]]*$/
// The way a text runs, by most of its letters.
export const runs = (t) => {
  const back = (t.match(/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g) || []).length
  return back && back >= (t.match(/[A-Za-z\u00c0-\u024f]/g) || []).length ? 'rtl' : 'ltr'
}
// A year after a right-to-left word would be drawn on its wrong side without this mark.
export const closed = (t) => (runs(t) === 'rtl' ? `${t}\u200e` : t)
export const stop = (t) => (!t || END.test(t) ? t : `${t}.`)

// "2016-09" -> "September 2016"
export function when(date) {
  if (!date) return ''
  const [y, m] = date.split('-')
  return m ? `${MONTHS[Number(m) - 1] || ''} ${y}`.trim() : y
}

// "September 2016 to February 2021", "March 2021 to present", "until 2020"
export function span(start, end) {
  if (!start) return end ? `until ${when(end)}` : ''
  if (!end) return `${when(start)} to present`
  return when(start) === when(end) ? when(start) : `${when(start)} to ${when(end)}`
}

const MINOR = new Set(['a', 'an', 'and', 'as', 'at', 'by', 'for', 'from', 'in', 'of', 'on', 'or', 'the', 'to', 'with'])
// Capitals as a title takes them. A word that already has a capital is left alone.
export const titleCase = (text) =>
  text
    .split(' ')
    .map((w, i) => (w !== w.toLowerCase() || (i && MINOR.has(w)) ? w : w.replace(/(^|-)(\p{L})/gu, (_, a, b) => a + b.toUpperCase())))
    .join(' ')

const WIDE = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/g
export const wordCount = (t) => {
  const wide = (t.match(WIDE) || []).length
  return t.replace(WIDE, ' ').split(/\s+/).filter(Boolean).length + Math.ceil(wide / 2)
}

export function sentences(text) {
  const out = []
  const re = /[.!?…؟]+["'”’)\]]*\s+|[。！？]+\s*/g
  let from = 0
  for (let m; (m = re.exec(text)); ) {
    out.push(text.slice(from, m.index + m[0].length))
    from = m.index + m[0].length
  }
  if (from < text.length) out.push(text.slice(from))
  return out
}

// Splits a text at the last sentence that ends within `limit` words. When the first
// sentence alone is longer, it is cut between two words.
export function cut(text, limit) {
  const all = sentences(text)
  let n = 0
  let used = 0
  while (n < all.length && used + wordCount(all[n]) <= limit) used += wordCount(all[n++])
  if (n) return [all.slice(0, n).join('').trim(), all.slice(n).join('').trim()]
  const words = text.split(/\s+/)
  if (words.length > 1) return [`${words.slice(0, limit).join(' ')} …`, `… ${words.slice(limit).join(' ')}`]
  return [`${text.slice(0, limit * 2)}…`, `…${text.slice(limit * 2)}`]
}

// --- dates as ranges, in months since year 0 ---

const month = (d, last) => {
  const [y, m] = d.split('-').map(Number)
  return y * 12 + (m ? m - 1 : last ? 11 : 0)
}
// [earliest and latest possible start, earliest and latest possible end]
function bounds({ startDate, endDate }) {
  if (!startDate) return null
  return [month(startDate), month(startDate, true), endDate ? month(endDate) : Infinity, endDate ? month(endDate, true) : Infinity]
}
// True only when the two overlap however a bare year is read.
export function overlaps(a, b) {
  const p = bounds(a)
  const q = bounds(b)
  if (!p || !q) return false
  const inside = (x, y) => x[0] >= y[1] && x[3] <= y[2]
  const solid = (x) => x[1] <= x[2]
  if (inside(p, q) || inside(q, p)) return true
  return solid(p) && solid(q) && Math.max(p[1], q[1]) <= Math.min(p[2], q[2])
}
// "four years and six months", only when both ends give a month
export function duration({ startDate, endDate }) {
  if (!/-/.test(startDate) || !/-/.test(endDate)) return ''
  const n = month(endDate) - month(startDate) + 1
  if (n < 1) return ''
  const y = Math.floor(n / 12)
  const m = n % 12
  return [y && count(y, 'year'), m && count(m, 'month')].filter(Boolean).join(' and ')
}

// --- does a text name a skill? ---

const COMMON = new Set('about build commun creat data design develop engineer gener good hand learn manag open peopl plan play process product program project public servic site skill softwar solut spac support system team test time tool using water work'.split(' '))
const stem = (w) => {
  const s = w.replace(/(ings?|ed|ers?|es|s)$/, '')
  return (s.length >= 4 ? s : w).replace(/e$/, '')
}
const stems = (t) => new Set((t.toLowerCase().match(/[\p{L}\p{M}]{5,}/gu) || []).map(stem).filter((w) => !COMMON.has(w)))
const letter = /[\p{L}\p{N}]/u

// Where `name` stands in `text` as whole words, or -1.
export function find(text, name) {
  for (let i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + 1)) {
    if (!letter.test(text[i - 1] || ' ') && !letter.test(text[i + name.length] || ' ')) return i
  }
  return -1
}
export function names(text, skill) {
  const exact = skill.length < 4 ? find(text, skill) : find(text.toLowerCase(), skill.toLowerCase())
  if (exact >= 0) return true
  const have = stems(text)
  return [...stems(skill)].some((w) => have.has(w))
}
