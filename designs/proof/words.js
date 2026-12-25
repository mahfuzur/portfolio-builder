// Plain text work: numbers in words, dates in sentences, and which words of a text name a skill.

const SMALL = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export const numeral = (n) => SMALL[n] || String(n)
export const count = (n, one, many = `${one}s`) => `${numeral(n)} ${n === 1 ? one : many}`
export const andList = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`)

// The way a text runs, by most of its letters.
export const runs = (t) => {
  const back = (t.match(/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/g) || []).length
  return back && back >= (t.match(/[A-Za-z\u00c0-\u024f]/g) || []).length ? 'rtl' : 'ltr'
}
// Scripts that have an italic. Terms in any other script are underlined instead.
export const slants = (t) => !/[^\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Common}\p{Script=Inherited}]/u.test(t)

const END = /[.!?…。！？؟]["'”’)\]]*$/
export const stop = (t) => (!t || END.test(t) ? t : `${t}.`)
export const unstop = (t) => t.replace(/[.。]$/, '')

export function sentences(text) {
  const out = []
  const re = /[.!?…؟]+["'”’)\]]*\s+|[。！？]+\s*/g
  let from = 0
  for (let m; (m = re.exec(text)); ) {
    out.push(text.slice(from, m.index + m[0].length).trim())
    from = m.index + m[0].length
  }
  if (from < text.length) out.push(text.slice(from).trim())
  return out.filter(Boolean)
}

// --- dates ---

const NB = '\u00a0' // keeps a date on one line
// "2016-09" -> "September 2016"
export function when(date) {
  const [y, m] = String(date || '').split('-')
  return m ? `${MONTHS[Number(m) - 1] || ''}${NB}${y}`.trim() : y
}
// "2016 to 2021", "since 2021", "2019", "until 2020"
export function span(start, end) {
  if (!start) return end ? `until ${when(end)}` : ''
  if (!end) return `since ${when(start)}`
  return when(start) === when(end) ? when(start) : `${when(start)} to${exact(end) ? ' ' : NB}${when(end)}`
}
// The same, as it stands inside a sentence: "from 2016 to 2021", "in 2019"
export function during(start, end) {
  const s = span(start, end)
  if (!s || !start || !end) return s
  return when(start) === when(end) ? `in ${s}` : `from ${s}`
}

const month = (d, last) => {
  const [y, m] = d.split('-').map(Number)
  return y * 12 + (m ? m - 1 : last ? 11 : 0)
}
const exact = (d) => /-/.test(d)
// earliest and latest possible start, earliest and latest possible end
function bounds({ startDate, endDate }) {
  if (!startDate) return null
  return [month(startDate), month(startDate, true), endDate ? month(endDate) : Infinity, endDate ? month(endDate, true) : Infinity]
}
// Both are true only when they hold however a bare year is read.
export function within(a, b) {
  const p = bounds(a)
  const q = bounds(b)
  return Boolean(p && q && p[0] >= q[1] && p[3] <= q[2])
}
export function overlaps(a, b) {
  const p = bounds(a)
  const q = bounds(b)
  if (!p || !q) return false
  if (within(a, b) || within(b, a)) return true
  return p[1] <= p[2] && q[1] <= q[2] && Math.max(p[1], q[1]) <= Math.min(p[2], q[2])
}
// "four years and six months", only when both ends name a month
export function duration({ startDate, endDate }) {
  if (!exact(startDate) || !exact(endDate)) return ''
  const n = month(endDate) - month(startDate) + 1
  if (n < 1) return ''
  const y = Math.floor(n / 12)
  const m = n % 12
  return [y && count(y, 'year'), m && count(m, 'month')].filter(Boolean).join(' and ')
}
// How the start of one entry stands to the end of an earlier one.
export function meets(startDate, endDate) {
  if (!startDate || !endDate) return ''
  if (exact(startDate) && exact(endDate)) {
    const n = month(startDate) - month(endDate)
    return n === 1 ? 'the month after' : n === 0 ? 'the month in which' : ''
  }
  return startDate.slice(0, 4) === endDate.slice(0, 4) ? 'the year in which' : ''
}
// "from August 2013 to the present", when every entry says when it began
export function range(list) {
  if (!list.length || list.some((x) => !x.startDate)) return ''
  const first = list.reduce((a, x) => (month(x.startDate) < month(a) ? x.startDate : a), list[0].startDate)
  if (list.some((x) => !x.endDate)) return `from ${when(first)} to the present`
  const last = list.reduce((a, x) => (month(x.endDate, true) > month(a, true) ? x.endDate : a), list[0].endDate)
  return when(first) === when(last) ? `in ${when(first)}` : `from ${when(first)} to${exact(last) ? ' ' : NB}${when(last)}`
}

// --- terms ---

// Words too common to say that a skill was used.
const COMMON = new Set('about build commun creat data design develop engineer gener good hand learn manag open peopl plan plann play process product program project public servic site skill softwar solut spac support system team test time tool using water work'.split(' '))
const stem = (w) => {
  const s = w.replace(/(ings?|ed|ers?|es|s)$/, '')
  return (s.length >= 4 ? s : w).replace(/e$/, '')
}
const WORD = /[\p{L}\p{M}\p{N}]+/gu
const letter = /[\p{L}\p{M}\p{N}]/u

// Where `name` stands in `text` as whole words, or -1.
export function find(text, name) {
  for (let i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + 1)) {
    if (!letter.test(text[i - 1] || ' ') && !letter.test(text[i + name.length] || ' ')) return i
  }
  return -1
}

// skills -> a function that splits a text into [{ text, skill }], where skill is the
// index of the area a term belongs to. Endings are ignored: "Planting" finds "planted".
export function terms(skills) {
  const stems = new Map()
  const phrases = []
  skills.forEach((s, i) => {
    for (const k of s.keywords.length ? s.keywords : [s.name]) {
      phrases.push([k, i])
      for (const w of k.toLowerCase().match(WORD) || []) {
        const r = stem(w)
        if (w.length >= 5 && !COMMON.has(r) && !stems.has(r)) stems.set(r, i)
      }
    }
  })
  phrases.sort((a, b) => b[0].length - a[0].length)
  return (text) => {
    const marks = []
    const free = (a, b) => marks.every((m) => b <= m[0] || a >= m[1])
    const low = text.toLowerCase()
    for (const [k, i] of phrases) {
      const at = k.length < 4 ? find(text, k) : low.length === text.length ? find(low, k.toLowerCase()) : find(text, k)
      if (at >= 0 && free(at, at + k.length)) marks.push([at, at + k.length, i])
    }
    for (const m of text.matchAll(WORD)) {
      const i = m[0].length >= 5 ? stems.get(stem(m[0].toLowerCase())) : undefined
      if (i !== undefined && free(m.index, m.index + m[0].length)) marks.push([m.index, m.index + m[0].length, i])
    }
    marks.sort((a, b) => a[0] - b[0])
    const out = []
    let from = 0
    for (const [a, b, skill] of marks) {
      if (a > from) out.push({ text: text.slice(from, a) })
      out.push({ text: text.slice(a, b), skill })
      from = b
    }
    if (from < text.length) out.push({ text: text.slice(from) })
    return out
  }
}
