// How large each slogan can be cut. Everything is worked out from a table of letter widths, not measured in the
// browser, so the page is already the right size when it arrives and stays that way without scripts.
//
// Lengths are in sheet units: a desktop sheet is 128 x 84 of them, a tablet sheet 82 x 116, a phone sheet 39 x 76.
// The stylesheet decides how many pixels a unit is.

const LETTERS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&-.,'’–/·?!:()+@"
const WIDTHS = [23, 49, 48, 47, 49, 41, 40, 48, 50, 23, 47, 47, 40, 75, 50, 49, 47, 49, 48, 46, 40, 47, 47, 71, 48, 45, 41, 49, 33, 49, 49, 49, 49, 49, 49, 49, 49, 52, 31, 23, 24, 21, 23, 31, 41, 23, 49, 23, 24, 29, 29, 36, 80]
const EM = Object.fromEntries([...LETTERS].map((c, i) => [c, WIDTHS[i] / 100]))

// Width of a text in Anton capitals, in ems. Other scripts are set in another face, so they get a safe average.
export function em(text) {
  let sum = 0
  for (const c of String(text).toUpperCase().normalize('NFD')) {
    if (/\p{M}/u.test(c)) continue
    if (EM[c]) sum += EM[c]
    else if (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]|[\u{20000}-\u{3ffff}]/u.test(c)) sum += 1.02
    else if (/[\u0900-\u0dff]/.test(c)) sum += 0.8
    else sum += 0.66
  }
  return sum
}

export const LEAD = 0.97 // height of one slogan line, in ems: capitals almost touching

const rad = Math.PI / 180
export const TIERS = {
  d: { a: 20 * rad, w: 128, h: 84 },
  t: { a: 20 * rad, w: 82, h: 116 },
  p: { a: 12 * rad, w: 39, h: 76 },
}

// The largest size at which a block of leaning lines stays inside its part of the sheet.
//   lines    [{ w, s }] width and extra indent in ems, from the top line down
//   at       { x, y } where the block's top left corner is pinned
//   xmax     how far right a line may reach, ymin how near the top, qmax how deep the block may be
export function cut(lines, tier, { x, y, xmax, ymin = 1.6, qmax, max = 40 }) {
  const { a } = TIERS[tier]
  let f = Math.min(max, qmax / (lines.length * LEAD))
  lines.forEach(({ w, s = 0 }, j) => {
    f = Math.min(f, (xmax - x) / ((w + s) * Math.cos(a) + 0.9 * Math.sin(a))) // the lower corner leans furthest out
    const climb = (w + s) * Math.sin(a) - (j * LEAD) / Math.cos(a)
    if (climb > 0) f = Math.min(f, (y - ymin) / climb)
  })
  return Math.max(f, 1.2)
}

// One fitted size per width, as custom properties for the stylesheet to choose from.
export const sizes = (d, t, p, key = 'f') => ({ [`--${key}d`]: +d.toFixed(3), [`--${key}t`]: +t.toFixed(3), [`--${key}p`]: +p.toFixed(3) })

// Splits words into n lines, in order, so that the widest line is as narrow as it can be.
export function balance(words, n) {
  if (n <= 1 || words.length <= 1) return [words]
  let best = null
  for (let i = 1; i <= words.length - n + 1; i++) {
    const cutHere = [words.slice(0, i), ...balance(words.slice(i), n - 1)]
    const widest = Math.max(...cutHere.map((l) => em(l.join(' '))))
    if (!best || widest < best.widest - 0.001) best = { widest, lines: cutHere }
  }
  return best.lines
}
