// Scissors. Everything here turns a list of corners into the outline of a piece of paper
// cut by hand: long edges get a few extra corners, each a hair off the line.

// a small repeatable stream of random numbers, so the build and the browser cut the same shapes
export function dice(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const n1 = (v) => Math.round(v * 10) / 10

// corners -> path. `off` is how unsteady the hand is, `step` how long a single snip may be.
export function snip(points, rnd, off = 0.9, step = 38) {
  const out = []
  points.forEach(([x, y], i) => {
    const [x2, y2] = points[(i + 1) % points.length]
    const len = Math.hypot(x2 - x, y2 - y)
    const n = Math.max(1, Math.round(len / step))
    for (let k = 0; k < n; k++) {
      const t = k / n
      const j = off * (k ? 1 : 0.5)
      out.push(`${n1(x + (x2 - x) * t + (rnd() - 0.5) * 2 * j)} ${n1(y + (y2 - y) * t + (rnd() - 0.5) * 2 * j)}`)
    }
  })
  return `M${out.join('L')}Z`
}

export const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]

export const line = (...pts) => `M${pts.map(([x, y]) => `${n1(x)} ${n1(y)}`).join('L')}`

// a string hanging between two points
export const sag = ([x1, y1], [x2, y2], drop = 8) => `M${n1(x1)} ${n1(y1)}Q${n1((x1 + x2) / 2)} ${n1((y1 + y2) / 2 + drop)} ${n1(x2)} ${n1(y2)}`

// ground: from x0 to x1, its upper edge given by f(x), its lower edge at `floor`
export function land(x0, x1, floor, f, rnd, n = 18) {
  const pts = []
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n
    pts.push([x, f(x) + (i && i < n ? (rnd() - 0.5) * 3 : 0)])
  }
  return snip([...pts, [x1, floor], [x0, floor]], rnd, 0.7, 60)
}

// a round crown, cut in short straight snips with a notch here and there
export function crown(cx, cy, rx, ry, rnd, lobes = 15) {
  const pts = []
  for (let i = 0; i < lobes * 2; i++) {
    const a = (i / (lobes * 2)) * Math.PI * 2
    const r = (i % 2 ? 0.93 : 1.02) + (rnd() - 0.5) * 0.09
    pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r])
  }
  return snip(pts, rnd, 0.4, 80)
}

export const disc = (cx, cy, r, rnd, n = 22) =>
  snip(Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * r, cy + Math.sin((i / n) * Math.PI * 2) * r]), rnd, 0.4, 200)

export function pine(x, foot, h, w, rnd) {
  const tiers = 4
  const left = []
  const right = []
  for (let i = 0; i < tiers; i++) {
    const y = foot - h + (h * 0.86 * (i + 1)) / tiers
    const half = (w / 2) * (0.4 + (0.6 * (i + 1)) / tiers)
    left.unshift([x - half * 0.45, y - 1], [x - half, y])
    right.push([x + half, y], [x + half * 0.45, y - 1])
  }
  return snip([[x, foot - h], ...right, [x + w * 0.05, foot - h * 0.14], [x + w * 0.05, foot + 6], [x - w * 0.05, foot + 6], [x - w * 0.05, foot - h * 0.14], ...left], rnd, 0.6, 70)
}

export const poplar = (x, foot, h, w, rnd) => [
  snip(box(x - w * 0.07, foot - h * 0.3, w * 0.14, h * 0.3 + 8), rnd, 0.4),
  crown(x, foot - h * 0.56, w / 2, h * 0.44, rnd, 12),
]

export const bushy = (x, foot, h, w, rnd) => [
  snip([[x - w * 0.05, foot - h * 0.5], [x + w * 0.05, foot - h * 0.5], [x + w * 0.07, foot + 8], [x - w * 0.07, foot + 8]], rnd, 0.5),
  crown(x, foot - h * 0.64, w / 2, h * 0.36, rnd),
]

// blades of grass along the front of a sheet
export function grass(x0, x1, y, h, rnd, gap = 9) {
  const pts = []
  for (let x = x0; x < x1; x += gap * (0.6 + rnd() * 0.8)) {
    const t = h * (0.35 + rnd() * 0.65)
    pts.push([x, y], [x + gap * 0.3 + (rnd() - 0.5) * gap, y - t], [x + gap * 0.5, y])
  }
  return snip([...pts, [x1, y], [x1, y + 14], [x0, y + 14]], rnd, 0.2, 400)
}

// a row of houses between x0 and x1 standing on `foot`: one outline, and the windows in it
export function row(x0, x1, foot, tall, wide, rnd) {
  const top = []
  const panes = []
  let x = x0
  while (x < x1 - 1) {
    let w = wide * (0.8 + rnd() * 0.5)
    if (x1 - (x + w) < wide * 0.55) w = x1 - x
    const h = tall * (0.76 + rnd() * 0.24)
    const peak = foot - h
    const rh = Math.min(h * 0.28, w * 0.85) // no roof is so steep that it turns into a spike
    const wall = peak + rh
    const kind = Math.floor(rnd() * 5)
    const at = (f, y) => [x + w * f, y]
    if (kind === 0) top.push(at(0, wall), at(0.5, peak), at(1, wall))
    else if (kind === 1) top.push(at(0, wall), at(0, wall - 5), at(0.18, peak), at(0.82, peak), at(1, wall - 5), at(1, wall))
    else if (kind === 2) top.push(at(0, wall), at(0.16, wall), at(0.16, wall - rh * 0.36), at(0.32, wall - rh * 0.36), at(0.32, wall - rh * 0.71), at(0.5, peak), at(0.68, wall - rh * 0.71), at(0.68, wall - rh * 0.36), at(0.84, wall - rh * 0.36), at(0.84, wall), at(1, wall))
    else if (kind === 3) top.push(at(0, wall - rh * 0.2), at(0.2, wall - rh * 0.2 - 1), at(0.2, peak - rh * 0.14), at(0.32, peak - rh * 0.14), at(0.32, peak + rh * 0.36), at(0.55, peak), at(1, wall))
    else top.push(at(0, wall), at(0.45, peak), at(0.6, peak + rh * 0.3), at(0.6, peak - rh * 0.18), at(0.74, peak - rh * 0.18), at(0.74, peak + rh * 0.6), at(1, wall))
    const cols = Math.max(1, Math.round(w / (wide * 0.42)))
    const rows = Math.max(1, Math.round((h * 0.6) / (wide * 0.5)))
    const pw = Math.min(w / cols / 2.3, wide * 0.2)
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const px = x + (w * (c + 0.5)) / cols - pw / 2
        const py = wall + h * 0.07 + ((h * 0.62) / rows) * r
        panes.push({ d: snip(box(px, py, pw, pw * 1.35), rnd, 0.5), lit: rnd() < 0.46, x: px + pw / 2, y: py + pw * 0.65 })
      }
    x += w
  }
  return { d: snip([[x0, foot + 40], ...top, [x1, foot + 40]], rnd, 0.8, 46), panes }
}
