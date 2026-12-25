// The letters the beam can write. Each is a set of strokes on a grid six units tall, y upwards from the baseline.
// The beam never lifts: between two strokes it runs on fast, which leaves a much fainter line.

const GLYPHS = {
  A: [4.2, 'M0 0 L2.1 6 L4.2 0 M.7 2 L3.5 2'],
  B: [4, 'M0 0 L0 6 L2.2 6 C4.2 6 4.2 3.2 2.2 3.2 L0 3.2 M2.2 3.2 C4.6 3.2 4.6 0 2.2 0 L0 0'],
  C: [4, 'M4 4.7 C3.2 6.5 0 6.7 0 3 C0 -.7 3.2 -.5 4 1.3'],
  D: [4, 'M0 0 L0 6 L1.4 6 C4.9 6 4.9 0 1.4 0 L0 0'],
  E: [3.6, 'M3.6 6 L0 6 L0 0 L3.6 0 M0 3.1 L2.9 3.1'],
  F: [3.6, 'M0 0 L0 6 L3.6 6 M0 3.1 L2.9 3.1'],
  G: [4.1, 'M4 4.7 C3.2 6.5 0 6.7 0 3 C0 -.8 4.1 -.8 4.1 2.7 L2.4 2.7'],
  H: [4, 'M0 0 L0 6 M0 3.1 L4 3.1 M4 6 L4 0'],
  I: [0, 'M0 0 L0 6'],
  J: [3, 'M0 1.7 C0 -.6 3 -.6 3 1.8 L3 6'],
  K: [3.9, 'M0 0 L0 6 M3.7 6 L0 2.4 M1.3 3.6 L3.9 0'],
  L: [3.4, 'M0 6 L0 0 L3.4 0'],
  M: [4.8, 'M0 0 L0 6 L2.4 1.8 L4.8 6 L4.8 0'],
  N: [4, 'M0 0 L0 6 L4 0 L4 6'],
  O: [4.4, 'M2.2 6 C-.73 6 -.73 0 2.2 0 C5.13 0 5.13 6 2.2 6'],
  P: [3.8, 'M0 0 L0 6 L2.1 6 C4.4 6 4.4 2.7 2.1 2.7 L0 2.7'],
  Q: [4.4, 'M2.2 6 C-.73 6 -.73 0 2.2 0 C5.13 0 5.13 6 2.2 6 M2.7 1.7 L4.4 -.4'],
  R: [3.9, 'M0 0 L0 6 L2.1 6 C4.4 6 4.4 2.8 2.1 2.8 L0 2.8 M1.9 2.8 L3.9 0'],
  S: [3.9, 'M0 1.2 C.6 -.5 3.9 -.5 3.9 1.6 C3.9 3.6 .1 2.7 .1 4.5 C.1 6.4 3.1 6.5 3.7 5'],
  T: [4, 'M0 6 L4 6 M2 6 L2 0'],
  U: [4, 'M0 6 L0 2 C0 -.7 4 -.7 4 2 L4 6'],
  V: [4.2, 'M0 6 L2.1 0 L4.2 6'],
  W: [5.8, 'M0 6 L1.45 0 L2.9 4.7 L4.35 0 L5.8 6'],
  X: [4, 'M0 0 L4 6 M0 6 L4 0'],
  Y: [4, 'M0 6 L2 3 L4 6 M2 3 L2 0'],
  Z: [3.9, 'M0 6 L3.9 6 L0 0 L3.9 0'],
  Æ: [5.6, 'M0 0 L2.8 6 L5.6 6 M.95 2 L2.9 2 M2.9 6 L2.9 0 L5.6 0 M2.9 3.1 L5 3.1'],
  Ø: [4.4, 'M2.2 6 C-.73 6 -.73 0 2.2 0 C5.13 0 5.13 6 2.2 6 M.4 -.4 L4 6.4'],
  Ł: [3.4, 'M0 6 L0 0 L3.4 0 M-.8 2.4 L1.4 3.9'],
  Đ: [4, 'M0 0 L0 6 L1.4 6 C4.9 6 4.9 0 1.4 0 L0 0 M-.8 3.1 L1.4 3.1'],
  '-': [2.2, 'M0 2.9 L2.2 2.9'],
  "'": [0.4, 'M.4 6.2 L0 4.7'],
  '.': [0.3, 'M0 0 L.3 0'],
  ',': [0.4, 'M.4 .3 L0 -1'],
}
// marks above and below a letter, drawn from the letter's middle
const MARKS = {
  '\u0300': 'M-.8 8.2 L.4 7', // grave
  '\u0301': 'M-.4 7 L.8 8.2', // acute
  '\u0302': 'M-.9 7 L0 8.1 L.9 7', // circumflex
  '\u0303': 'M-1.1 7.2 C-.5 8.6 .5 6.4 1.1 7.8', // tilde
  '\u0304': 'M-1 7.5 L1 7.5', // macron
  '\u0306': 'M-.9 8.1 C-.6 6.7 .6 6.7 .9 8.1', // breve
  '\u0307': 'M-.12 7.4 L.12 7.4', // dot
  '\u0308': 'M-.95 7.4 L-.7 7.4 M.7 7.4 L.95 7.4', // two dots
  '\u030a': 'M0 8.5 C-.9 8.5 -.9 6.9 0 6.9 C.9 6.9 .9 8.5 0 8.5', // ring
  '\u030b': 'M-.9 7 L-.2 8.2 M.3 7 L1 8.2', // double acute
  '\u030c': 'M-.9 8.1 L0 7 L.9 8.1', // caron
  '\u0326': 'M.2 -.8 L-.1 -1.8', // comma below
  '\u0327': 'M0 0 L0 -.6 C1 -.7 .8 -1.9 -.5 -1.6', // cedilla
  '\u0328': 'M1.4 0 C.6 -.8 .9 -1.7 1.9 -1.4', // ogonek
}
const GAP = 1.55
const SPACE = 2.6
const ROW = 9.4 // from one baseline to the next

const parsed = new Map()
// a path of M, L and C commands as lists of points
function strokes(d) {
  if (parsed.has(d)) return parsed.get(d)
  const out = []
  let at = [0, 0]
  for (const [, cmd, rest] of d.matchAll(/([MLC])([^MLC]*)/g)) {
    const n = rest.trim().split(/\s+/).map(Number)
    if (cmd === 'M') out.push([(at = n)])
    // straight lines are cut up too, so that a letter can bend while it jumps into place
    else if (cmd === 'L') {
      const steps = Math.max(1, Math.round(Math.hypot(n[0] - at[0], n[1] - at[1]) / 0.75))
      for (let i = 1; i <= steps; i++) out.at(-1).push([at[0] + ((n[0] - at[0]) * i) / steps, at[1] + ((n[1] - at[1]) * i) / steps])
      at = n
    } else {
      for (let i = 1; i <= 14; i++) {
        const t = i / 14
        const u = 1 - t
        const b = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
        out.at(-1).push([0, 1].map((k) => b[0] * at[k] + b[1] * n[k] + b[2] * n[k + 2] + b[3] * n[k + 4]))
      }
      at = n.slice(4)
    }
  }
  parsed.set(d, out)
  return out
}

// "Zoë Ní" -> its letters, each with the marks that belong to it. Null when the beam has no shape for one of them.
function letters(text) {
  const out = []
  for (const ch of text.replace(/[\u2010-\u2015]/g, '-').replace(/[\u2018\u2019`\u02bc]/g, "'").toUpperCase().normalize('NFD')) {
    if (MARKS[ch] && out.length) {
      out.at(-1).marks.push(MARKS[ch])
      if ('\u0326\u0327\u0328'.includes(ch)) out.at(-1).low = true
    }
    else if (/\s/.test(ch)) out.push({ space: true, w: SPACE, marks: [] })
    else if (GLYPHS[ch]) out.push({ w: GLYPHS[ch][0], d: GLYPHS[ch][1], marks: [] })
    else return null
  }
  return out
}
const width = (row) => row.reduce((a, g) => a + g.w, 0) + GAP * Math.max(0, row.length - 1)

export const canWrite = (name) => Boolean(name.trim()) && letters(name) !== null

// The name set in one, two or three rows, whichever makes the letters largest in the box.
// Gives lists of [x, y] in pixels, in the order the beam draws them.
export function writeName(name, box) {
  // a row may end after a space or a hyphen
  const parts = name.trim().match(/[^\s-]+-?|-/g) || []
  const joins = []
  let at = 0
  for (const p of parts) {
    const i = name.trim().indexOf(p, at)
    joins.push(i > at ? ' ' : '')
    at = i + p.length
  }
  const row = (a, b) => letters(parts.slice(a, b).map((p, i) => (i ? joins[a + i] : '') + p).join(''))
  let best = null
  const consider = (cuts) => {
    const rows = cuts.slice(1).map((c, i) => row(cuts[i], c))
    const wide = Math.max(...rows.map(width))
    const tall = 6 + ROW * (rows.length - 1)
    const extra = rows[0].some((g) => g.marks.length) ? 2 : 0
    const low = rows.at(-1).some((g) => g.low) ? 2 : 0
    const k = Math.min(box.w / wide, box.h / (tall + extra + low), box.max / 6)
    // one row reads best, so a further row must earn its place
    const score = k * (1 - 0.12 * (rows.length - 1))
    if (!best || score > best.score) best = { rows, k, tall, score, extra, low }
  }
  const n = parts.length
  consider([0, n])
  for (let a = 1; a < n; a++) {
    consider([0, a, n])
    for (let b = a + 1; b < n; b++) consider([0, a, b, n])
  }
  const { rows, k, tall, extra, low } = best
  const out = []
  let base = box.y + (box.h + (tall + extra - low) * k) / 2 - ROW * k * (rows.length - 1)
  for (const r of rows) {
    let x = box.x + (box.w - width(r) * k) / 2
    for (const g of r) {
      if (!g.space) {
        for (const st of strokes(g.d)) out.push(st.map(([a, b]) => [x + a * k, base - b * k]))
        for (const m of g.marks) for (const st of strokes(m)) out.push(st.map(([a, b]) => [x + (g.w / 2 + a) * k, base - b * k]))
      }
      x += (g.w + GAP) * k
    }
    base += ROW * k
  }
  return out
}
