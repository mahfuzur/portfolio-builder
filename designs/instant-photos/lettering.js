// Fits a caption to a border without measuring in the browser, so the built page and the live one agree.

// Letter widths of the two pens in hundredths of the type size, from space to tilde.
const PENS = {
  marker: [37, 26, 49, 70, 49, 64, 60, 27, 36, 36, 67, 58, 20, 61, 23, 40, 69, 32, 65, 56, 58, 58, 50, 58, 54, 53, 24, 25, 63, 59, 63, 56, 73, 70, 69, 61, 59, 63, 58, 79, 70, 52, 67, 78, 63, 97, 68, 74, 64, 74, 65, 58, 61, 70, 58, 99, 62, 49, 66, 39, 35, 40, 52, 71, 75, 58, 57, 51, 50, 52, 46, 65, 58, 32, 53, 65, 53, 81, 56, 63, 52, 63, 54, 46, 48, 58, 49, 83, 51, 40, 55, 45, 33, 48, 58],
  hand: [50, 13, 23, 61, 59, 50, 48, 15, 32, 26, 56, 52, 12, 44, 14, 34, 39, 13, 44, 46, 56, 46, 45, 51, 36, 49, 19, 17, 50, 57, 42, 50, 105, 59, 55, 53, 62, 53, 47, 65, 46, 14, 46, 51, 60, 72, 57, 55, 54, 55, 56, 59, 66, 57, 58, 91, 50, 51, 53, 44, 45, 43, 41, 68, 17, 43, 46, 41, 39, 46, 37, 45, 49, 12, 11, 42, 12, 62, 46, 38, 46, 42, 40, 40, 23, 40, 42, 58, 40, 42, 46, 39, 15, 39, 39],
}
const WIDE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/
const JOINED = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/
// what the pens can write: Latin letters, common marks and typographic punctuation
const PEN = /^[\u0000-\u00ff\u0131\u0152\u0153\u2010-\u2027\u2030-\u203a\u20ac\u2122\s]*$/

export const byPen = (text) => PEN.test(String(text).normalize('NFC'))
export const isRtl = (text) => {
  const first = String(text).match(/\p{L}/u)
  return Boolean(first && JOINED.test(first[0]))
}

export function widthOf(text, pen = 'marker') {
  const known = byPen(text)
  let w = 0
  for (const ch of String(text)) {
    if (/\p{M}/u.test(ch)) continue
    const at = ch.normalize('NFD').codePointAt(0) - 32
    const v = PENS[pen][at]
    w += known ? (v ?? (at > 95 ? 60 : 50)) / 100 : WIDE.test(ch) ? 1.02 : JOINED.test(ch) ? 0.52 : ch === ' ' ? 0.3 : 0.66
  }
  return w || 0.5
}

// Cuts a text at a word when there is one near.
export function shorten(text, most) {
  const t = String(text).replace(/\s+/g, ' ').trim()
  const chars = [...t]
  if (chars.length <= most) return t
  const cut = chars.slice(0, most).join('')
  const at = cut.lastIndexOf(' ')
  return (at > most * 0.5 ? cut.slice(0, at) : cut).replace(/[\s,.;:–—-]+$/, '') + '…'
}

// Pieces a line may be broken between: words, the parts of hyphenated ones, single characters in scripts without
// spaces, and equal parts of a word too long for any border.
const pieces = (text) =>
  text.split(' ').flatMap((word) =>
    word.split(/(?<=[\p{L}\p{N}][-–/])/u).flatMap((t, i) => {
      const chars = [...t]
      if (chars.length > 5 && chars.some((c) => WIDE.test(c))) return chars.map((c, j) => ({ t: c, glue: j > 0 || i > 0 }))
      if (chars.length <= 20 || isRtl(t)) return [{ t, glue: i > 0 }]
      const size = Math.ceil(chars.length / Math.ceil(chars.length / 14))
      return Array.from({ length: Math.ceil(chars.length / size) }, (_, j) => ({ t: chars.slice(j * size, j * size + size).join(''), glue: j > 0 || i > 0 }))
    })
  )
const join = (list) => list.reduce((s, p) => s + (p.glue || !s ? '' : ' ') + p.t, '')

function split(list, lines, pen) {
  if (lines <= 1 || list.length <= 1) return [join(list)]
  let best
  let low = Infinity
  for (let i = 1; i < list.length; i++) {
    const set = [join(list.slice(0, i)), ...split(list.slice(i), lines - 1, pen)]
    const w = Math.max(...set.map((l) => widthOf(l, pen)))
    if (w < low) {
      low = w
      best = set
    }
  }
  return best
}

// The text on one line for as long as it stays larger than `min`, then on two or more. Sizes and widths are in em.
export function fit(text, { width, max, min, lines = 2, most = 46, pen = 'marker' }) {
  const t = shorten(text, most)
  const list = pieces(t)
  let out
  for (let k = 1; k <= lines; k++) {
    const set = split(list, k, pen)
    const size = Math.min(max, width / (Math.max(...set.map((l) => widthOf(l, pen))) * 1.03))
    if (!out || size > out.size * 1.04) out = { lines: set, size: Math.round(size * 100) / 100 }
    if (out.size >= min) break
  }
  return { ...out, round: !byPen(t), full: t === String(text).replace(/\s+/g, ' ').trim() ? '' : String(text) }
}
