// How wide each letter is, so titles, the name and the board can be fitted before any font has loaded
// and the page comes out of the build already composed. Hundredths of the font size, from space to ~.
const table = (t) => t.split(' ').map((n) => n / 100)
const WIDTHS = {
  // the skeleton the bulbs follow
  poiret: table(
    '35 23 28 67 51 69 70 18 33 33 31 34 14 39 14 65 86 24 64 59 49 65 63 54 57 63 24 24 41 41 41 65 88 81 39 70 53 37 37 69 73 19 47 57 36 92 73 87 39 87 41 50 42 60 79 102 48 52 43 22 65 22 33 36 21 57 57 48 57 50 25 57 51 18 24 39 25 75 52 55 57 57 35 34 24 50 49 68 43 50 36 26 18 26 53'
  ),
  // the letter-board and the credits
  staatliches: table(
    '15 20 39 47 38 68 50 21 33 33 35 44 20 30 20 30 50 21 44 44 45 43 46 44 45 45 20 20 43 44 43 44 54 43 46 45 47 42 42 45 48 21 44 47 40 54 46 46 46 47 48 44 40 46 43 63 40 40 41 33 30 33 37 55 29 43 46 45 47 42 42 45 48 21 44 47 40 54 46 46 47 47 48 44 40 46 43 63 40 40 41 41 20 41 48'
  ),
  // the poster titles
  limelight: table(
    '22 41 43 46 56 78 69 21 46 46 37 50 33 36 33 33 66 48 61 63 72 61 68 60 67 67 33 33 46 50 46 45 94 66 73 70 77 58 57 79 71 40 56 71 54 94 75 82 74 80 73 58 60 77 62 96 64 64 58 45 33 45 46 43 28 69 74 55 73 63 41 58 73 37 39 64 37 108 73 64 74 73 47 50 47 73 52 80 53 52 55 46 22 46 59'
  ),
}

const WIDE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60\u{20000}-\u{3ffff}\u{1f000}-\u{1faff}]/u
const MARK = /\p{M}/u

// The width of a text in font sizes. Letters the tables do not have get a generous guess.
export function widthOf(font, text) {
  let sum = 0
  for (const ch of String(text).normalize('NFD')) {
    const n = ch.codePointAt(0) - 32
    if (n >= 0 && n < 95) sum += WIDTHS[font][n]
    else if (WIDE.test(ch)) sum += 1
    else if (!MARK.test(ch)) sum += font === 'limelight' ? 0.88 : 0.68
  }
  return sum
}

export const upper = (t) => String(t || '').toLocaleUpperCase('en')

// Scripts whose letters join, or change shape beside each other: these are never taken apart.
const JOINED = /[\u0600-\u06ff\u0700-\u074f\u0750-\u077f\u07c0-\u07ff\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff\u0900-\u0dff\u0e00-\u0fff\u1000-\u109f\u1780-\u17ff\u1800-\u18af]/
export const isJoined = (t) => JOINED.test(t)
export const isRtl = (t) => /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/u.test(t)

// The pieces a line may be broken between: words, the halves of a hyphenated word,
// single characters of scripts written without spaces, and slices of a word too long for any line.
export function pieces(text, longest = 28) {
  const out = []
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    let first = true
    for (const half of word.match(/[^-‐–/]+[-‐–/]*|[-‐–/]+/g) || []) {
      const bits = WIDE.test(half) ? half.match(/[\p{L}\p{N}][^\p{L}\p{N}]*|[^\p{L}\p{N}]+/gu) : [half]
      for (const bit of bits) {
        const chars = Array.from(bit)
        const slice = Math.ceil(chars.length / Math.ceil(chars.length / longest)) // even slices, no stray end
        for (let i = 0; i < chars.length; i += slice) {
          out.push({ t: chars.slice(i, i + slice).join(''), gap: first && out.length > 0 })
          first = false
        }
      }
    }
  }
  return out
}

const join = (list) => list.map((p, i) => (i && p.gap ? ' ' : '') + p.t).join('')

// Splits pieces into exactly k lines so that the widest line is as narrow as it can be.
export function balance(list, k, measure) {
  const n = list.length
  if (k >= n) return list.map((p) => p.t)
  const w = (a, b) => measure(join(list.slice(a, b)))
  const best = Array.from({ length: k + 1 }, () => Array(n + 1).fill(Infinity))
  const cut = Array.from({ length: k + 1 }, () => Array(n + 1).fill(0))
  best[0][0] = 0
  for (let l = 1; l <= k; l++)
    for (let b = l; b <= n; b++)
      for (let a = l - 1; a < b; a++) {
        const v = Math.max(best[l - 1][a], w(a, b))
        if (v < best[l][b] - 1e-9) {
          best[l][b] = v
          cut[l][b] = a
        }
      }
  const lines = []
  for (let l = k, b = n; l > 0; l--) {
    const a = cut[l][b]
    lines.unshift(join(list.slice(a, b)))
    b = a
  }
  return lines
}

// A small steady random source, so the same résumé always builds the same front.
export function hash(text) {
  let h = 2166136261
  for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619)
  h ^= h >>> 13
  h = Math.imul(h, 0x5bd1e995)
  return (h ^ (h >>> 15)) >>> 0
}
export function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
