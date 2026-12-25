// Fits lettering to a card without measuring in the browser, so the built page and the live one agree.

// Chango's own letter widths, in hundredths of the type size, for the characters from space to tilde.
const WIDTHS = [
  40, 50, 60, 88, 81, 151, 102, 35, 53, 53, 63, 80, 37, 51, 37, 72, 88, 60, 85, 80, 90, 77, 86, 79, 81, 84, 37, 37, 76, 75, 70, 68, 152,
  108, 97, 82, 90, 84, 81, 88, 109, 54, 66, 105, 86, 112, 97, 104, 89, 108, 92, 81, 84, 89, 96, 142, 103, 96, 84, 52, 72, 52, 67, 75, 43,
  80, 81, 68, 83, 74, 61, 83, 86, 44, 46, 85, 44, 128, 86, 83, 81, 83, 66, 65, 66, 86, 77, 114, 81, 77, 68, 54, 35, 54, 85,
]
const WIDE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/ // Chinese, Japanese, Korean
const ARABIC = /[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufeff]/ // joined and narrow
const MARK = /\p{M}/u

export const isWide = (ch) => WIDE.test(ch)
export const isRtl = (text) => {
  const m = String(text).match(/[\p{L}]/u)
  return Boolean(m && /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(m[0]))
}
// more than a third of the letters are outside the Latin alphabet
export const isForeign = (text) => {
  const letters = String(text).match(/\p{L}/gu) || []
  return letters.filter((c) => !/\p{Script=Latin}/u.test(c)).length > letters.length / 3
}

export function widthOf(text) {
  let w = 0
  for (const ch of String(text)) {
    if (MARK.test(ch)) continue
    const plain = ch.normalize('NFD')[0]
    const n = WIDTHS[plain.charCodeAt(0) - 32]
    w += n ? n / 100 : isWide(ch) ? 1.02 : ARABIC.test(ch) ? 0.52 : 0.82
  }
  return w || 1
}

// The pieces a line may be broken between: words, single characters in scripts without spaces, and parts of very long words.
const LONG = 19
const pieces = (text) =>
  String(text)
    .split(/\s+/)
    .filter(Boolean)
    // a word with its own hyphens is broken at those
    .flatMap((word) => word.split(/(?<=[\p{L}\p{N}][-–/])/u).map((t, i) => ({ t, glue: i > 0 })))
    .flatMap((p) => {
      const chars = [...p.t]
      if (chars.some(isWide) && chars.length > 4) return chars.map((t, i) => ({ t, glue: i > 0 || p.glue }))
      if (chars.length <= LONG || isRtl(p.t)) return [p]
      const n = Math.ceil(chars.length / 6)
      const size = Math.ceil(chars.length / n)
      return Array.from({ length: n }, (_, i) => ({ t: chars.slice(i * size, i * size + size).join(''), glue: i > 0 || p.glue, cut: i < n - 1 })).filter((q) => q.t)
    })

const joined = (list) => list.reduce((s, p, i) => s + (p.glue || !s ? '' : ' ') + p.t + (p.cut && i === list.length - 1 && !/[-–/]$/.test(p.t) ? '-' : ''), '')

// Every way of setting the pieces on n lines, judged by its longest line.
function split(list, n) {
  if (n <= 1 || list.length <= 1) return [joined(list)]
  let best = null
  let bestW = Infinity
  for (let i = 1; i < list.length; i++) {
    const head = joined(list.slice(0, i))
    const rest = split(list.slice(i), n - 1)
    const w = Math.max(widthOf(head), ...rest.map(widthOf))
    if (w < bestW) {
      bestW = w
      best = [head, ...rest]
    }
  }
  return best
}

// Cuts a text that is too long for the lettering, at a word when there is one near.
function shorten(text, most) {
  const chars = [...text]
  if (chars.length <= most) return text
  const cut = chars.slice(0, most).join('')
  const at = cut.lastIndexOf(' ')
  return (at > most * 0.55 ? cut.slice(0, at) : cut).replace(/[\s,.;:–—-]+$/, '') + '…'
}

// One line while it stays larger than `min`; smaller first, then more lines.
export function fit(text, { width, max, min, lines = 2, most = 46 }) {
  const t = shorten(String(text).replace(/\s+/g, ' ').trim(), most)
  const list = pieces(t)
  let out
  for (let n = 1; n <= lines; n++) {
    const set = split(list, n)
    const size = Math.min(max, width / Math.max(...set.map(widthOf)))
    if (!out || size > out.size * 1.05) out = { lines: set, size }
    if (out.size >= min) break
  }
  return out
}
