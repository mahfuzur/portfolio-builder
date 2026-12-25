// Emblems: nested polygons, grown from a hash of the card's own title. The same words always give the same emblem.
export function seed(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}
export function dice(text) {
  let a = seed(text)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const TAU = Math.PI * 2
const at = (x, y, r, a) => `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`
export const polygon = (n, x, y, r, turn = 0, dent = 0) => {
  const out = []
  for (let i = 0; i < n; i++) {
    const a = turn - Math.PI / 2 + (i * TAU) / n
    out.push(at(x, y, r, a))
    if (dent) out.push(at(x, y, r * dent, a + Math.PI / n))
  }
  return out.join(' ')
}
// how much smaller a polygon must be to touch the one around it when turned by t
const shrink = (n, t) => Math.cos(Math.PI / n) / Math.cos(Math.PI / n - t)

// Tones: 0 deep, 1 the kind's colour, 2 pale, 3 card stock, 4 ink
const SCHEMES = [
  [1, 3, 0, 2],
  [3, 1, 0],
  [2, 1, 3, 0],
  [3, 0, 1, 2],
  [1, 2, 3],
  [3, 4, 1, 2],
]

function whirl(out, n, x, y, r, step, tones, { mirror = false, dent = 0, floor = 2.5 } = {}) {
  let turn = 0
  let dir = 1
  for (let i = 0; r > floor && i < 26; i++) {
    out.push([polygon(n, x, y, r, turn, dent), tones[i % tones.length]])
    if (mirror && i && i % 4 === 0) dir = -dir
    if (dent) {
      r *= Math.max(0.66, dent + 0.06)
      turn += Math.PI / n
    } else {
      r *= shrink(n, step)
      turn += step * dir
    }
  }
}

// Shapes for a 200 by 200 field, outermost first: [points, tone]
export function emblem(text, size = 50, whole = false) {
  const roll = dice(text)
  const n = 3 + Math.floor(roll() * 6)
  const step = (Math.PI / n) * (0.24 + roll() * 0.4)
  const tones = SCHEMES[Math.floor(roll() * SCHEMES.length)]
  const type = Math.floor(roll() * (whole ? 2 : 4)) // the wrapper always gets one whole figure
  const out = []
  // the ground: the same polygon, growing outwards past the edge
  let r = size / shrink(n, step)
  let turn = -step
  const ground = []
  while (r < 190 / Math.cos(Math.PI / n) && ground.length < 14) {
    ground.push([polygon(n, 100, 100, r, turn), ground.length % 2 ? 'a' : 'b'])
    r /= shrink(n, Math.max(step, 0.24))
    turn -= Math.max(step, 0.24)
  }
  out.push(...ground.reverse())
  if (type === 3) {
    const m = Math.max(4, n)
    const k = Math.max(5, n)
    const small = size * (k > 6 ? 0.32 : 0.4)
    for (let i = 0; i < k; i++) {
      const a = (i * TAU) / k - Math.PI / 2
      whirl(out, m, 100 + size * 0.76 * Math.cos(a), 100 + size * 0.76 * Math.sin(a), small, Math.min(step, (Math.PI / m) * 0.6), tones, { floor: 4 })
    }
    whirl(out, k, 100, 100, size * 0.46, (Math.PI / k) * 0.5, tones.slice(1), { mirror: true })
  } else if (type === 2) {
    whirl(out, Math.max(4, n), 100, 100, size * 1.04, step, tones, { dent: 0.56 + roll() * 0.18 })
  } else {
    whirl(out, n, 100, 100, n === 3 ? size * 1.15 : size, step, tones, { mirror: type === 1 })
  }
  return out
}

// Outlines only, for the marks let into the table.
export function outline(n, rings, step, r = 90) {
  const out = []
  let turn = 0
  for (let i = 0; i < rings; i++) {
    out.push(polygon(n, 100, 100, r, turn))
    r *= shrink(n, step)
    turn += step
  }
  return out
}

// A torn or pinked edge, as clip-path points across the full width.
export function edge(teeth, low, high, key = '') {
  const roll = dice(key)
  const out = []
  for (let i = 0; i <= teeth; i++) {
    const x = (i / teeth) * 100
    const y = i % 2 ? high : low
    out.push([key && i && i < teeth ? x + (roll() - 0.5) * (60 / teeth) : x, key ? y + (roll() - 0.5) * (low - high) * 0.9 : y])
  }
  return out
}
