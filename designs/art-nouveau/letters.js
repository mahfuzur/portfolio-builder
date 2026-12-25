// Lettering is fitted when the page is built, so nothing jumps when the fonts arrive. These are the widths of the
// characters from space to ~ in Federo, in thousandths of the type size.
const FEDERO = [234, 253, 383, 602, 521, 853, 606, 208, 269, 269, 451, 584, 220, 374, 215, 541, 611, 314, 493, 506, 551, 521, 550, 462, 558, 549, 215, 252, 491, 584, 491, 448, 781, 648, 644, 752, 767, 591, 583, 786, 729, 291, 355, 609, 520, 854, 725, 850, 638, 850, 652, 500, 507, 731, 655, 880, 611, 540, 571, 352, 480, 351, 600, 428, 222, 492, 556, 436, 556, 466, 265, 556, 509, 230, 230, 468, 230, 760, 510, 545, 556, 556, 355, 356, 268, 509, 457, 587, 422, 436, 410, 285, 223, 285, 553]

// Federo has the letters of western Europe and no others. A word that needs one it lacks is set whole in the text
// face, so that no word mixes two hands.
export const inFedero = (t) => /^[\u0020-\u007e\u00a0-\u00ff\u2010-\u2026]*$/.test(String(t).normalize('NFC'))

export function width(text) {
  let sum = 0
  for (const c of String(text).normalize('NFD').replace(/\p{M}/gu, '').replace(/[–—]/g, '-')) {
    const n = c.codePointAt(0)
    if (FEDERO[n - 32]) sum += FEDERO[n - 32] / 1000
    else if (n > 0x2e80) sum += 1.02
    else sum += /\p{Lu}/u.test(c) ? 0.8 : 0.6
  }
  return Math.max(0.3, sum)
}

// Every way of setting these pieces on exactly n lines, in order.
function splits(parts, n) {
  if (n === 1) return [[parts]]
  const out = []
  for (let i = 1; i <= parts.length - n + 1; i++) for (const rest of splits(parts.slice(i), n - 1)) out.push([parts.slice(0, i), ...rest])
  return out
}

// "Aurelio Vandersteen-Kowalczyk" -> pieces a line may end after
const pieces = (name) => name.split(/\s+/).flatMap((w) => w.split(/(?<=-)(?=.)/).map((p, i, all) => ({ t: p, gap: i === all.length - 1 })))
const join = (ps) => ps.map((p) => p.t + (p.gap ? ' ' : '')).join('').trim()

const WIDE = 196 // half the width inside the halo, at most
const LEAD = 0.94

// Letters a name inside the halo: its lines, the type size, and the two half-measures of the space it needs. A short
// name gets a circle. A long one gets three lines, and the circle stretches to an oval.
export function letterName(name) {
  let ps = pieces(name)
  // a single endless word has to be cut somewhere
  ps = ps.flatMap((p) => (width(p.t) <= 11 ? [p] : p.t.match(/.{1,14}/gu).map((t, i, all) => ({ t, gap: i === all.length - 1 && p.gap }))))
  // very many short words are taken two at a time, so there are not too many ways to try
  while (ps.length > 8) ps = ps.reduce((out, p, i) => (i % 2 ? [...out.slice(0, -1), { t: join([out.at(-1), p]), gap: p.gap }] : [...out, p]), [])
  let best = null
  const most = ps.length > 6 ? 5 : ps.length > 4 ? 4 : 3
  for (let n = 1; n <= Math.min(most, ps.length); n++) {
    for (const split of splits(ps, n)) {
      const lines = split.map(join)
      const w = lines.map(width)
      for (const oval of [1, 1.12, 1.26]) {
        const a = WIDE
        const b = WIDE * oval
        let size = 112
        const fits = (f) => lines.every((_, i) => {
          const y = Math.abs((i - (n - 1) / 2) * LEAD * f) + f * 0.34
          return ((w[i] * f) / 2 / a) ** 2 + (y / b) ** 2 <= 0.86
        })
        while (size > 20 && !fits(size)) size -= 2
        const score = size * (oval === 1 ? 1.16 : oval < 1.2 ? 1.06 : 1) * (n > 3 ? 0.92 : 1)
        if (!best || score > best.score) best = { score, lines, size, a, b }
      }
    }
  }
  return best
}

// How wide a round medallion must be to hold a few words, and at what size.
export function medallion(text) {
  const words = String(text).split(/\s+/)
  const longest = Math.max(...words.map(width))
  for (const d of [102, 114, 126, 138, 150]) {
    const size = 18
    const lines = []
    for (const w of words) {
      const last = lines[lines.length - 1]
      if (last && width(`${last} ${w}`) * size < d - 26) lines[lines.length - 1] = `${last} ${w}`
      else lines.push(w)
    }
    const ok = lines.every((l, i) => {
      const y = Math.abs(i - (lines.length - 1) / 2) * size * 1.1 + size * 0.4
      return Math.hypot((width(l) * size) / 2, y) < d / 2 - 9
    })
    if (ok) return { d, size }
  }
  // one very long word gets a ring of its own size
  const d = Math.max(150, Math.min(196, Math.round(longest * 15 + 28)))
  return { d, size: Math.max(12, Math.min(17, (d - 30) / longest)) }
}
