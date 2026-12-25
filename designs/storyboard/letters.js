// Fitting a name into a 16:9 frame without measuring it in a browser, so the page looks right before scripts run.
// Widths of Cabin Sketch Bold in hundredths of its size.
const WIDE = { A: 56, B: 59, C: 57, D: 67, E: 52, F: 50, G: 63, H: 71, I: 28, J: 28, K: 60, L: 48, M: 79, N: 66, O: 71, P: 57, Q: 71, R: 58, S: 56, T: 54, U: 67, V: 63, W: 92, X: 61, Y: 58, Z: 54, '-': 44, '.': 24, "'": 19, '’': 24, ',': 22, ' ': 24 }
const full = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/
export const latin = (t) => !/[^\u0000-\u024f\u2000-\u206f]/.test(t)

function width(text) {
  let n = 0
  for (const c of text) {
    const base = c.normalize('NFD')[0]
    n += WIDE[c] ?? WIDE[base] ?? (full.test(c) ? 104 : 72)
  }
  return n / 100
}

export const capitals = (t) => t.toUpperCase()

// every way to break the pieces into `n` lines; names are short, so this stays small
function breaks(pieces, n) {
  if (n === 1) return [[pieces]]
  const out = []
  for (let i = 1; i <= pieces.length - n + 1; i++) for (const rest of breaks(pieces.slice(i), n - 1)) out.push([pieces.slice(0, i), ...rest])
  return out
}
const join = (pieces) => pieces.reduce((a, b) => (a && !a.endsWith('-') ? `${a} ${b}` : a + b), '')

const LEAD = 0.8 // from line to line, in sizes
export function fit(text, boxWide, boxHigh) {
  const pieces = capitals(text)
    .split(' ')
    .flatMap((w) => w.split(/(?<=-)(?=.)/))
    .filter(Boolean)
    .slice(0, 12)
  let best = { size: 0, lines: [capitals(text)] }
  for (let n = 1; n <= Math.min(4, pieces.length); n++)
    for (const cut of breaks(pieces, n)) {
      const lines = cut.map(join)
      const size = Math.min(boxWide / Math.max(...lines.map(width)), boxHigh / (LEAD * n - 0.12))
      if (size > best.size) best = { size, lines }
    }
  return { ...best, widths: best.lines.map(width) }
}
// where the lines stand, in a frame of 1600 by 900 (or its upper part, for a word over a drawing)
export function lay(f, size, middle = 450) {
  const lead = LEAD * size
  const cap = 0.635 * size
  const top = middle - (lead * (f.lines.length - 1) + cap) / 2
  return f.lines.map((text, i) => ({ text, y: Math.round(top + cap + lead * i), cap, half: (f.widths[i] * size) / 2 }))
}
