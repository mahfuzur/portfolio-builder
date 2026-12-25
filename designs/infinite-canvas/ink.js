// The marker pen: every line on the board, worked out from its corners and a seed, so the same board is always drawn the same way.

export function seeded(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f = (n) => Math.round(n)

// a smooth line through points (Catmull-Rom, written as Béziers)
export function smooth(pts) {
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] || p2
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`
  }
  return d
}

// A box drawn in one go, corners rounded, its end running a little past its beginning.
export function box(r, { round, shake, step, seed }) {
  const rnd = seeded(seed)
  const { x, y, w, h } = r
  const c = Math.min(round, w / 2, h / 2)
  const sides = [
    [x + c, y, x + w - c, y],
    [x + w, y + c, x + w, y + h - c],
    [x + w - c, y + h, x + c, y + h],
    [x, y + h - c, x, y + c],
  ]
  const pts = []
  for (const [ax, ay, bx, by] of sides) {
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step))
    for (let i = 0; i <= n; i++) pts.push([ax + ((bx - ax) * i) / n + (rnd() - 0.5) * shake, ay + ((by - ay) * i) / n + (rnd() - 0.5) * shake])
  }
  // past the start
  const run = Math.min(step * 0.8, w * 0.3)
  pts.push([x + c + shake * 0.4, y - shake * 0.7], [x + c + run, y - shake * 1.1])
  return smooth(pts)
}

// A loop thrown round some words. `square` 2 is an ellipse; more is boxier.
export function loop(r, { shake, seed, square = 2.8, turns = 1.07 }) {
  const rnd = seeded(seed)
  const cx = r.x + r.w / 2
  const cy = r.y + r.h / 2
  const start = -2.3 + rnd() * 0.5
  const n = 26
  const lean = (rnd() - 0.5) * 0.5
  const pts = []
  for (let i = 0; i <= n; i++) {
    const a = start + (i / n) * Math.PI * 2 * turns
    const out = 1 + (i / n) * 0.035 - 0.015
    const c = Math.cos(a)
    const s = Math.sin(a)
    const px = Math.sign(c) * Math.abs(c) ** (2 / square)
    const py = Math.sign(s) * Math.abs(s) ** (2 / square)
    pts.push([cx + (r.w / 2) * px * out + py * lean * shake + (rnd() - 0.5) * shake, cy + (r.h / 2) * py * out + (rnd() - 0.5) * shake])
  }
  return smooth(pts)
}

const spanOf = (pts) => pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0)

// The same line as an arm draws it: a point every `step`, each a little off, so a short line bends once and a long one wanders.
export function waver(pts, { shake, step, seed }) {
  const rnd = seeded(seed)
  const long = spanOf(pts)
  const n = Math.max(3, Math.round(long / step))
  const most = Math.min(shake, long * 0.07)
  return Array.from({ length: n + 1 }, (_, i) => {
    const p = at(pts, i / n)
    return i === 0 || i === n ? p : [p[0] + (rnd() - 0.5) * most, p[1] + (rnd() - 0.5) * most]
  })
}

// two short strokes at the end of a line
export function head(pts, size) {
  const tip = pts[pts.length - 1]
  const back = pts[pts.length - 2]
  const a = Math.atan2(tip[1] - back[1], tip[0] - back[0])
  const wing = (turn) => [tip[0] - Math.cos(a + turn) * size, tip[1] - Math.sin(a + turn) * size]
  const l = wing(0.52)
  const r = wing(-0.46)
  return `M${f(l[0])} ${f(l[1])}L${f(tip[0])} ${f(tip[1])}L${f(r[0])} ${f(r[1])}`
}

// sample a cubic Bézier into points
export function cubic(a, c1, c2, b, n = 14) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    const u = 1 - t
    return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * b[k])
  })
}

// the point a share `t` of the way along a line
export function at(pts, t) {
  const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]))
  let left = len.reduce((a, b) => a + b, 0) * t
  for (let i = 0; i < len.length; i++) {
    if (left <= len[i] && len[i]) return [pts[i][0] + ((pts[i + 1][0] - pts[i][0]) * left) / len[i], pts[i][1] + ((pts[i + 1][1] - pts[i][1]) * left) / len[i]]
    left -= len[i]
  }
  return pts[pts.length - 1]
}
