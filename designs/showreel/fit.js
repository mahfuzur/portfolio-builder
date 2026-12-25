// Fits lettering to the frame before the page is ever drawn, so the first paint is
// already right and nothing has to be measured in the browser.

// Advance widths of Syne ExtraBold, in hundredths of an em.
const CAPS = {
  A: 116, B: 114, C: 132, D: 130, E: 114, F: 113, G: 134, H: 128, I: 42, J: 100, K: 122, L: 94, M: 158, N: 130, O: 133, P: 118, Q: 133,
  R: 123, S: 106, T: 110, U: 129, V: 116, W: 188, X: 114, Y: 107, Z: 120, 0: 107, 1: 53, 2: 100, 3: 106, 4: 109, 5: 102, 6: 113, 7: 115,
  8: 108, 9: 116, '&': 122, '-': 59, '.': 35, ',': 30, '/': 62, "'": 30, '’': 30, '(': 41, ')': 41, '+': 78, ':': 35, '!': 39, '?': 86, ' ': 31,
}
const LOWER = {
  a: 106, b: 110, c: 99, d: 110, e: 99, f: 67, g: 97, h: 101, i: 36, j: 36, k: 94, l: 36, m: 165, n: 100, o: 102, p: 106, q: 110, r: 56,
  s: 84, t: 63, u: 100, v: 92, w: 146, x: 98, y: 93, z: 90,
}
const TRACK = 4 // titles are set four hundredths tight

const bare = (c) => c.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
function advance(c) {
  const b = bare(c)
  const known = CAPS[b] ?? LOWER[b]
  if (known) return known
  if (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/.test(c)) return 106
  return /\p{M}/u.test(c) ? 0 : 88
}
export const ems = (text) => [...text].reduce((n, c) => n + advance(c) - TRACK, 0) / 100

// The three crops of the frame: 2.39 to 1, square, and four by five upright.
export const CROPS = ['w', 's', 't']
const ASPECT = { w: 2.39, s: 1, t: 0.8 }

// Where a word may be broken: at spaces, after a hyphen, and inside anything far too long for a line.
function pieces(text) {
  const out = []
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const parts = word.split(/(?<=[-/–])/).flatMap((p) => ([...p].length > 18 ? p.match(/.{1,12}/gu) : [p]))
    parts.forEach((t, i) => out.push({ t, space: i === 0 && out.length > 0 }))
  }
  // a very long title keeps its first fourteen pieces apart and ties the others together in pairs
  while (out.length > 14) {
    const i = out.reduce((best, p, n) => (n > 0 && ems(p.t) + ems(out[n - 1].t) < ems(out[best].t) + ems(out[best - 1].t) ? n : best), 1)
    out.splice(i - 1, 2, { t: out[i - 1].t + (out[i].space ? ' ' : '') + out[i].t, space: out[i - 1].space })
  }
  return out
}

// Best way to set `parts` on at most `max` lines in a box W by H (in frame widths).
function best(parts, W, H, lh, max, stretch) {
  let top = null
  const gaps = parts.length - 1
  for (let mask = 0; mask < 1 << gaps; mask++) {
    let lines = 1
    let run = ems(parts[0].t)
    let widest = 0
    for (let i = 1; i < parts.length; i++) {
      if (mask & (1 << (i - 1))) {
        widest = Math.max(widest, run)
        run = ems(parts[i].t)
        lines++
      } else run += ems(parts[i].t) + (parts[i].space ? 0.27 : 0)
    }
    if (lines > max) continue
    widest = Math.max(widest, run)
    const size = Math.min(W / widest, H / (lines * lh))
    const k = Math.min(stretch, H / (lines * lh * size))
    const score = size * Math.sqrt(k)
    if (!top || score > top.score * 1.001) top = { score, mask, em: widest, lines, k }
  }
  return top
}

// box: { w: [W, H, lines, stretch], s: …, t: … } with W and H as shares of the frame.
export function fitTitle(raw, box) {
  const text = raw.toLocaleUpperCase('en')
  const latin = !/[^\u0000-\u024f\u2000-\u206f]/.test(text)
  const lh = !latin ? 1.08 : /[À-ÖØ-Ý\u0100-\u024f]/.test(text) ? 0.94 : 0.76
  const parts = pieces(text)
  const long = [...text].length > 40
  const style = { '--lh': lh }
  const breaks = parts.map(() => '')
  for (const c of CROPS) {
    const [W, H, lines, stretch] = box[c]
    const max = long && c === 'w' ? 2 : long ? lines + 2 : lines
    const b = best(parts, W, H / ASPECT[c], lh, max, latin ? stretch : 1)
    style[`--${c}e`] = +b.em.toFixed(2)
    style[`--${c}n`] = b.lines
    style[`--${c}k`] = +b.k.toFixed(3)
    parts.forEach((_, i) => i && b.mask & (1 << (i - 1)) && (breaks[i] += c))
  }
  return { parts: parts.map((p, i) => ({ ...p, br: breaks[i] })), style, latin }
}

// One size at which all rows of running text fit a box. Returned as a share of the frame's width.
export function fitRows(rows, box) {
  const style = {}
  for (const c of CROPS) {
    const [W, H, gap, cap] = box[c]
    let size = cap
    for (; size > 0.018; size *= 0.96) {
      const room = W / size
      let lines = 0
      for (const row of rows) {
        let x = 0
        lines++
        for (const word of row.split(/\s+/)) {
          const w = ems(word) + 0.02 * word.length
          if (x && x + 0.31 + w > room) {
            lines++
            x = 0
          }
          x += (x ? 0.31 : 0) + w
          if (x > room) {
            lines += Math.floor(x / room)
            x %= room
          }
        }
      }
      if (lines * size * 1.08 + rows.length * gap <= H / ASPECT[c]) break
    }
    style[`--${c}z`] = +size.toFixed(4)
  }
  return style
}
