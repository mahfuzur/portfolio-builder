// The shapes tracks take. A track is a string of dots: [x, y, radius, x, y, radius, …] from its vertex outwards.

// one kind of spiral for each skill group: which way it curls, how often, how wide, how close its dots
const SPIRALS = [
  { hand: -1, turns: 3.1, wide: 1, tight: 0.13, gap: 3.1, dot: 1.05 },
  { hand: 1, turns: 2.1, wide: 1.2, tight: 0.2, gap: 4.2, dot: 1.3 },
  { hand: -1, turns: 4.6, wide: 0.86, tight: 0.12, gap: 2.4, dot: 0.8 },
  { hand: 1, turns: 3.2, wide: 1.02, tight: 0.14, gap: 2.9, dot: 1.05, beat: 9 },
  { hand: -1, turns: 1.5, wide: 1.35, tight: 0.3, gap: 3.6, dot: 1.2 },
  { hand: 1, turns: 4.2, wide: 0.8, tight: 0.2, gap: 3.9, dot: 1.3 },
]
export const spiral = (group) => {
  const s = SPIRALS[group % SPIRALS.length]
  return group >= SPIRALS.length && Math.floor(group / SPIRALS.length) % 2 ? { ...s, hand: -s.hand } : s
}

const DOTS = { arc: [2.7, 1.1], topic: [3.6, 1], v: [2.5, 1.2], faint: [3, 0.85], beam: [2.3, 1.35], study: [3.4, 1.1] }

// Walks a path of small steps and drops a dot every `gap`. `turn(s)` is the bend per pixel at distance s.
function walk({ angle, length, turn, gap, dot, beat, rand, x = 0, y = 0 }) {
  const out = []
  let a = angle
  let next = 0
  let n = 0
  for (let s = 0; s < length; s++) {
    if (s >= next) {
      n++
      const skip = beat ? n % beat > beat * 0.62 : rand() < 0.05
      if (!skip) out.push(x + (rand() - 0.5) * 0.7, y + (rand() - 0.5) * 0.7, dot * (0.72 + rand() * 0.5))
      next = s + gap * (0.75 + rand() * 0.5)
    }
    x += Math.cos(a)
    y += Math.sin(a)
    a += turn(s)
  }
  return out
}

// `angle` in radians from the beam, down is positive. `reach` is how far the spray goes.
export function track(kind, { angle, reach, bend = 0, rand, group = 0, run: part = 0.6 }) {
  if (kind === 'spiral') {
    const t = spiral(group)
    const run = reach * part * (0.96 + rand() * 0.08)
    const r0 = reach * 0.125 * t.wide
    const total = Math.PI * 2 * t.turns
    // the radius shrinks evenly with the angle turned, so the loops nest and stop at a point
    const lengths = []
    let len = 0
    for (let p = 0; p < total; p += 0.05) {
      len += Math.max(1, r0 * Math.pow(t.tight, p / total)) * 0.05
      lengths.push(len)
    }
    let i = 0
    const turn = (s) => {
      if (s < run) return (t.hand * 0.35) / run
      while (i < lengths.length - 1 && lengths[i] < s - run) i++
      return t.hand / Math.max(1.6, r0 * Math.pow(t.tight, (i * 0.05) / total))
    }
    return walk({ angle: angle - t.hand * 0.3, length: run + len, turn, gap: t.gap, dot: t.dot, beat: t.beat, rand })
  }
  const [gap, dot] = DOTS[kind]
  const length = reach
  return walk({ angle, length, turn: () => bend / length, gap, dot, rand })
}

// a straight line of dots, for the beam and the tracks at its source
export function line(kind, x0, x1, y, rand, drift = 0) {
  const [gap, dot] = DOTS[kind]
  const out = []
  for (let x = x0; x < x1; x += gap * (0.75 + rand() * 0.5))
    if (rand() > 0.04) out.push(x, y + drift * ((x - x0) / (x1 - x0)) ** 2 + (rand() - 0.5) * 0.9, dot * (0.7 + rand() * 0.55))
  return out
}

// a small drawing of a kind of track for the key: an SVG path in a 44 by 28 box, to be stroked with round dots
export function glyph(kind) {
  if (kind === 'v') return { d: 'M7 14Q24 10 38 4M7 14Q24 18 38 24', gap: 3.2, dot: 2 }
  if (kind === 'topic') return { d: 'M4 20L40 8', gap: 3.8, dot: 1.9 }
  if (kind === 'arc') return { d: 'M4 24Q16 7 40 6', gap: 3.2, dot: 2 }
  const t = spiral(+kind.slice(5))
  const total = Math.PI * 2 * t.turns
  const r0 = 9.5 * Math.min(1.12, t.wide)
  let a = 0
  let x = 6
  let y = t.hand < 0 ? 24 : 4
  let d = `M${x} ${y}L${(x = 25)} ${y}`
  for (let p = 0; p < total; p += 0.3) {
    const r = Math.max(1.2, r0 * Math.pow(t.tight, p / total))
    x += Math.cos(a) * r * 0.3
    y += Math.sin(a) * r * 0.3
    a += t.hand * 0.3
    d += `L${x.toFixed(1)} ${y.toFixed(1)}`
  }
  return { d, gap: Math.max(2, t.gap * 0.72), dot: Math.min(2.2, 1.5 * t.dot), beat: t.beat }
}
