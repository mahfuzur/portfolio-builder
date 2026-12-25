// How much handwriting fits on a square of paper. All sizes are shares of the note's side,
// so a note says the same thing on a phone and on a desktop.

// letters the two handwritten faces do not have
const OTHER = /[^\u0000-\u00ff\u2010-\u201f\u2022\u2026\u20ac\u2122\u2190-\u2193]/
export const foreign = (t) => OTHER.test(t)

const em = (c) => (/[\u2e80-\uffdc]/.test(c) ? 2 : foreign(c) ? 1.25 : c === ' ' || /[iljtf.,'!:;]/.test(c) ? 0.62 : /[mwMW@]/.test(c) ? 1.45 : /[A-Z]/.test(c) ? 1.2 : 1)
const wide = (t) => [...t].reduce((n, c) => n + em(c), 0)

// lines a text takes when a line holds `per` average letters
export function linesOf(text, per) {
  if (!text) return 0
  let lines = 1
  let x = 0
  for (const word of text.split(/\s+/)) {
    let w = wide(word)
    if (x && x + 0.62 + w > per) {
      lines++
      x = 0
    }
    while (w > per) {
      lines++
      w -= per
    }
    x += (x ? 0.62 : 0) + w
  }
  return lines
}

// the three sizes of writing on a note
export const SIZES = [0.158, 0.13, 0.107]
const LETTER = 0.445
const WIDTH = 0.84

// parts: [text, scale]. Finds the largest of the three sizes at which all parts fit in `room`.
export function pickSize(parts, room) {
  for (const f of SIZES) {
    let h = 0
    let broken = false
    for (const [t, scale] of parts) {
      if (!t) continue
      const per = WIDTH / (f * scale * LETTER)
      h += linesOf(t, per) * f * scale * 1.1 + 0.02
      if (f > SIZES[2] && t.split(/\s+/).some((w) => wide(w) > per)) broken = true
    }
    if (h <= room && !broken) return { f, fits: true }
  }
  return { f: SIZES[2], fits: false }
}

// Splits a text at the last point where `fits` still says yes: after a sentence if possible, else after a word, else inside one.
export function take(text, fits, force = false) {
  if (!text) return ['', '']
  if (fits(text)) return [text, '']
  const ends = [...text.matchAll(/[.!?。！？]+(?=\s|$)/g)].map((m) => m.index + m[0].length)
  for (const at of ends.reverse()) {
    const a = text.slice(0, at)
    if (at < text.length && fits(a)) return [a, text.slice(at).trim()]
  }
  if (!force) return ['', text]
  const words = text.split(' ')
  for (let n = words.length - 1; n > 0; n--) {
    const a = words.slice(0, n).join(' ').replace(/[,;:]$/, '') + '…'
    if (fits(a)) return [a, words.slice(n).join(' ')]
  }
  const letters = [...text]
  for (let n = letters.length - 1; n > 1; n--) {
    const a = letters.slice(0, n).join('') + '…'
    if (fits(a)) return [a, letters.slice(n).join('')]
  }
  return [text, '']
}
