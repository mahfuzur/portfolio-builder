// Seeded chance and the few shapes the chart is built from. The same résumé always draws the same chart.

export function seeded(text) {
  let h = 2166136261
  for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const TAU = Math.PI * 2
export const f1 = (n) => Math.round(n * 10) / 10
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const hits = (a, b, pad = 0) => a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad
// distance from a point to a box, 0 inside it
export const toBox = (p, b) => Math.hypot(Math.max(b.x - p.x, 0, p.x - b.x - b.w), Math.max(b.y - p.y, 0, p.y - b.y - b.h))

// A coast: a circle pulled about by waves of several lengths, so it gets capes, bays and a long axis.
export function makeCoast(rng, x, y, r, rough = 1) {
  const waves = [
    [2, 0.17],
    [3, 0.12],
    [4, 0.05],
    [5, 0.075],
    [8, 0.045],
    [13, 0.03],
    [21, 0.016],
    [34, 0.009],
  ].map(([k, a]) => [k, a * rough * (0.7 + rng() * 0.6), rng() * TAU])
  const warp = [0.22 * rng(), rng() * TAU]
  const raw = (t) => {
    const w = t + warp[0] * Math.sin(3 * t + warp[1])
    return waves.reduce((n, [k, a, ph]) => n + a * Math.sin(k * w + ph), 1)
  }
  let area = 0
  for (let i = 0; i < 360; i++) area += raw((i / 360) * TAU) ** 2 / 360
  const scale = r / Math.sqrt(area)
  const rho = (t) => raw(t) * scale
  const n = Math.round(clamp(r * 2.4, 60, 420))
  const pts = []
  let max = 0
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU
    const d = rho(t) + (rng() - 0.5) * 1.6
    max = Math.max(max, d)
    pts.push([x + Math.cos(t) * d, y + Math.sin(t) * d])
  }
  const at = (t, off = 0) => ({ x: x + Math.cos(t) * (rho(t) + off), y: y + Math.sin(t) * (rho(t) + off) })
  // how far a point is outside the coast (negative inland)
  const off = (px, py) => {
    const d = Math.hypot(px - x, py - y)
    return d > max + 60 ? d - max : d - rho(Math.atan2(py - y, px - x))
  }
  return { x, y, r, max, rho, at, off, pts, d: 'M' + pts.map(([a, b]) => `${f1(a)} ${f1(b)}`).join('L') + 'Z' }
}

// Short strokes from the coast out to sea, leaning towards the level as an engraver's do.
export function hatch(rng, coast) {
  let d = ''
  const { pts } = coast
  const n = pts.length
  let len = 9
  for (let i = 0; i < n; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % n]
    const span = Math.hypot(b[0] - a[0], b[1] - a[1])
    let nx = (b[1] - a[1]) / (span || 1)
    let ny = -(b[0] - a[0]) / (span || 1)
    ny *= 0.42
    const m = Math.hypot(nx, ny) || 1
    nx /= m
    ny /= m
    const steps = Math.max(1, Math.round(span / 3.1))
    for (let k = 0; k < steps; k++) {
      const t = (k + 0.5) / steps
      len = clamp(len + (rng() - 0.5) * 4, 5, 14)
      const x = a[0] + (b[0] - a[0]) * t + nx * 1.6
      const y = a[1] + (b[1] - a[1]) * t + ny * 1.6
      d += `M${f1(x)} ${f1(y)}l${f1(nx * len)} ${f1(ny * len)}`
    }
  }
  return d
}

// Little mounds in profile, lit from the left.
export function hill(rng, x, y, s) {
  const w = s * (0.95 + rng() * 0.3)
  const h = s * (0.95 + rng() * 0.45)
  const lean = (rng() - 0.5) * s * 0.3
  const shape = `M${f1(x - w)} ${f1(y)}C${f1(x - w * 0.55)} ${f1(y - h * 0.35)} ${f1(x + lean - w * 0.35)} ${f1(y - h)} ${f1(x + lean)} ${f1(y - h)}C${f1(x + lean + w * 0.35)} ${f1(y - h)} ${f1(x + w * 0.6)} ${f1(y - h * 0.3)} ${f1(x + w)} ${f1(y)}`
  let shade = ''
  for (let i = 0; i < 6; i++) {
    const t = i / 6
    const sx = x + lean + w * (0.06 + t * 0.62)
    const sy = y - h * (0.93 - t * 0.72)
    shade += `M${f1(sx)} ${f1(sy)}q${f1(w * 0.06)} ${f1(h * 0.2)} ${f1(-w * 0.02 + t * 2)} ${f1(h * (0.5 - t * 0.32))}`
  }
  return { y, shape, shade }
}

// A course from a to b that keeps its gentle bow but goes round whatever stands in the way.
export function course(a, b, bow, circles, boxes) {
  const n = 56
  const dx = b.x - a.x
  const dy = b.y - a.y
  const pts = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const k = Math.sin(t * Math.PI) * bow + Math.sin(t * TAU) * bow * 0.35
    pts.push({ x: a.x + dx * t - dy * k, y: a.y + dy * t + dx * k })
  }
  const lean = pts.map((p, i) => (i && i < n ? { x: p.x - (pts[i - 1].x + pts[i + 1].x) / 2, y: p.y - (pts[i - 1].y + pts[i + 1].y) / 2 } : null))
  for (let round = 0; round < 420; round++) {
    for (let i = 1; i < n; i++) {
      const p = pts[i]
      p.x = (pts[i - 1].x + pts[i + 1].x) / 2 + lean[i].x
      p.y = (pts[i - 1].y + pts[i + 1].y) / 2 + lean[i].y
      for (const c of circles) {
        const d = dist(p, c)
        if (d < c.r) {
          const k = c.r / (d || 1)
          p.x = c.x + (p.x - c.x) * k
          p.y = c.y + (p.y - c.y) * k
        }
      }
      for (const q of boxes) {
        const l = p.x - q.x
        const r = q.x + q.w - p.x
        const t = p.y - q.y
        const u = q.y + q.h - p.y
        if (l > 0 && r > 0 && t > 0 && u > 0) {
          const m = Math.min(l, r, t, u)
          if (m === l) p.x = q.x
          else if (m === r) p.x = q.x + q.w
          else if (m === t) p.y = q.y
          else p.y = q.y + q.h
        }
      }
    }
  }
  return pts
}

export function lengths(pts) {
  const s = [0]
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + dist(pts[i - 1], pts[i]))
  return s
}

// The point and heading at distance d along a line of points.
export function along(pts, s, d) {
  const end = s[s.length - 1]
  const t = clamp(d, 0, end)
  let lo = 0
  let hi = s.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (s[mid] <= t) lo = mid
    else hi = mid
  }
  const a = pts[lo]
  const b = pts[hi] || a
  const k = (t - s[lo]) / (s[hi] - s[lo] || 1)
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, angle: Math.atan2(b.y - a.y, b.x - a.x) }
}
