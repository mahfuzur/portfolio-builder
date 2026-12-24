// Setting large type by arithmetic: how wide a line is, and where to break it so it can be set as large as possible.

// Advance widths of DM Serif Display, in hundredths of an em, for the characters from space to tilde.
// They let the page be set during the build, before any font is loaded.
const WIDTHS = '22 33 43 56 53 87 72 22 37 37 43 54 30 33 30 34 50 35 53 53 54 53 53 49 50 53 30 30 54 54 54 51 88 65 60 60 65 56 54 66 69 30 43 65 54 79 65 67 57 67 63 52 63 65 63 92 61 59 56 34 34 34 54 53 40 52 58 49 57 51 34 53 58 28 28 58 29 87 58 55 58 57 44 44 36 57 53 78 57 54 47 34 27 34 54'
  .split(' ')
  .map((n) => n / 100)

export function roughWidth(text) {
  let w = 0
  for (const ch of String(text).normalize('NFD')) {
    const c = ch.codePointAt(0)
    if (c >= 0x300 && c < 0x370) continue // accents sit on the letter before
    w += WIDTHS[c - 32] ?? (c > 0x2e80 ? 1 : 0.62)
  }
  return w
}

// The same, measured with the faces the page really uses. `family` comes from a computed style.
export function measurer(family) {
  const ctx = document.createElement('canvas').getContext('2d')
  if (!ctx) return roughWidth
  ctx.font = `200px ${family}`
  const seen = new Map()
  return (text) => {
    if (!seen.has(text)) seen.set(text, ctx.measureText(text).width / 200)
    return seen.get(text)
  }
}

// The places a headline may break: after a space or a hyphen, and inside a word too long for any line.
const LONGEST = 18
function pieces(text) {
  return String(text)
    .trim()
    .split(/\s+|(?<=\p{L}[-‐–/])(?=\p{L}{3})/u)
    .flatMap((w) => {
      const chars = [...w]
      if (chars.length <= LONGEST) return [{ t: w }]
      const parts = Math.ceil(chars.length / LONGEST)
      const size = Math.ceil(chars.length / parts)
      return Array.from({ length: parts }, (_, i) => ({ t: chars.slice(i * size, (i + 1) * size).join('') }))
    })
    .filter((p) => p.t)
    .map((p) => p.t)
}

// Joins pieces back: no space after a hyphen that was broken at.
const join = (list, source) => {
  let out = ''
  for (const p of list) {
    const tight = out && source.includes(out + p)
    out += (out && !tight ? ' ' : '') + p
  }
  return out
}

// Breaks `text` into at most `max` lines so that, in a box `ratio` times as wide as it is high,
// the type comes out as large as it can. `bleed` is how much of a line may be cut off, in ems. Returns the lines and the width of the widest one in ems.
export function setLines(text, { ratio, max, leading, bleed = 0, width = roughWidth }) {
  const words = pieces(text)
  const source = String(text).trim().replace(/\s+/g, ' ')
  const n = words.length
  if (!n) return { lines: [], em: 1 }
  const line = (a, b) => join(words.slice(a, b), source)
  // best[k][j]: the narrowest possible widest line when the first j words take k lines
  const best = [Array(n + 1).fill(Infinity)]
  best[0][0] = 0
  const from = [[]]
  let pick = null
  for (let k = 1; k <= Math.min(max, n); k++) {
    best[k] = Array(n + 1).fill(Infinity)
    from[k] = []
    for (let j = k; j <= n; j++) {
      for (let i = k - 1; i < j; i++) {
        const w = Math.max(best[k - 1][i], width(line(i, j)))
        if (w < best[k][j] - 1e-6) {
          best[k][j] = w
          from[k][j] = i
        }
      }
    }
    const em = best[k][n]
    // the size it could be set at, in box heights
    const size = Math.min(ratio / (em - bleed), 1 / (k * leading))
    if (!pick || size > pick.size * 1.04) pick = { k, em, size }
  }
  const lines = []
  for (let k = pick.k, j = n; k > 0; k--) {
    const i = from[k][j]
    lines.unshift(line(i, j))
    j = i
  }
  return { lines, em: Math.max(0.6, ...lines.map((l) => width(l))) - bleed }
}
