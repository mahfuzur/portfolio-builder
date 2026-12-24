// Every number on the page is worked out here, from dates and counts in the résumé and nothing else.
// Time is counted in whole months: 2021-03 is 2021 * 12 + 2.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const parse = (date) => {
  const [y, m] = String(date).split('-').map(Number)
  return { year: y, month: m || 0 }
}

// "2021-03" -> "Mar 2021", "2021" -> "2021"
export const printDate = (date) => {
  if (!date) return ''
  const { year, month } = parse(date)
  return month ? `${MONTHS[month - 1]} ${year}` : String(year)
}

// The latest date the résumé itself mentions. Open posts are counted to this until the reader's own date is known.
export function latestDate(resume) {
  const all = [...resume.work, ...resume.projects, ...resume.education].flatMap((x) => [x.startDate, x.endDate]).filter(Boolean)
  return all.sort((a, b) => parse(a).year * 12 + parse(a).month - parse(b).year * 12 - parse(b).month).pop() || ''
}

// From the first month (a) to the end of the last one (b). When either date is only a year the span is inexact:
// it is counted up to the January of its last year (c), so it never claims time that may not have been there,
// and it is printed without a decimal.
// `least` marks an open post counted before the reader's date is known: it has run at least this long.
// Null when there is no start date.
export function span(item, today, live = true) {
  if (!item.startDate) return null
  const from = parse(item.startDate)
  const to = parse(item.endDate || today || item.startDate)
  const a = from.year * 12 + (from.month ? from.month - 1 : 0)
  const b = Math.max(a, to.year * 12 + to.month)
  const exact = Boolean(from.month && to.month)
  const c = exact ? b : Math.max(a, to.year * 12)
  return { a, b, c, months: c - a, exact, firstYear: from.year, lastYear: Math.max(from.year, to.year), open: !item.endDate, least: !item.endDate && !live }
}

// Months covered by any of the spans. Time that overlaps is counted once.
export function covered(spans) {
  let total = 0
  let end = -Infinity
  for (const { a, c } of [...spans].sort((x, y) => x.a - y.a)) {
    if (c > end) {
      total += c - Math.max(a, end)
      end = c
    }
  }
  return total
}

// "5.8" for exact spans, "5" for spans known only by year, "<1" for less than a year of those
export const inYears = ({ months, exact, least }) => {
  if (least) return `${Math.floor(months / 12)}+`
  if (exact) return Math.max(0.1, months / 12).toFixed(1)
  return months < 12 ? '<1' : String(Math.floor(months / 12))
}

const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

// "5 years 10 months"
export function inWords({ least, ...rest }) {
  return least ? `at least ${inWords(rest)}` : words(rest)
}
function words({ months, exact }) {
  const y = Math.floor(months / 12)
  const m = months % 12
  if (!exact) return y ? count(y, 'year') : 'under a year'
  return [y && count(y, 'year'), m && count(m, 'month')].filter(Boolean).join(' ')
}

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
export const inLetters = (n) => WORDS[n] || String(n)
export const capital = (t) => t.charAt(0).toUpperCase() + t.slice(1)

export const decadesOf = (s) => {
  const out = []
  if (s) for (let d = Math.floor(s.firstYear / 10) * 10; d <= s.lastYear; d += 10) out.push(d)
  return out
}

// One axis for every range bar on the page, with four labelled years at most
export function makeAxis(spans) {
  if (!spans.length) return null
  const lo = Math.floor(Math.min(...spans.map((s) => s.a)) / 12)
  const hi = Math.max(lo + 1, Math.ceil(Math.max(...spans.map((s) => s.b)) / 12))
  const step = [1, 2, 5, 10, 20, 50].find((n) => (hi - lo) / n <= 4) || 100
  const ticks = []
  for (let y = Math.ceil(lo / step) * step; y <= hi; y += step) ticks.push(y)
  const at = (month) => ((month - lo * 12) / ((hi - lo) * 12)) * 100
  return { lo, hi, ticks: ticks.map((y) => ({ year: y, at: at(y * 12) })), at }
}
