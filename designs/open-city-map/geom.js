// Small tools for flat shapes. A shape is a list of [x, y] corners, always convex, x to the right and y down.

// The same text always gives the same numbers, so a name always gives the same city.
export function randomFrom(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mix = (a, b, t) => a + (b - a) * t

// keeps the side of a line where nx * x + ny * y >= d
export function cut(poly, nx, ny, d) {
  const out = []
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const da = nx * a[0] + ny * a[1] - d
    const db = nx * b[0] + ny * b[1] - d
    if (da >= 0) out.push(a)
    if (da >= 0 !== db >= 0) {
      const t = da / (da - db)
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  }
  return out.length > 2 ? out : []
}

export function area(poly) {
  let s = 0
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    s += a[0] * b[1] - b[0] * a[1]
  }
  return s / 2
}

export function middle(poly) {
  let x = 0
  let y = 0
  let s = 0
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const c = a[0] * b[1] - b[0] * a[1]
    s += c
    x += (a[0] + b[0]) * c
    y += (a[1] + b[1]) * c
  }
  return Math.abs(s) < 1e-6 ? (poly[0] || [0, 0]) : [x / (3 * s), y / (3 * s)]
}

// corners in clockwise order on screen, so that the inside is always on the same hand
export const wind = (poly) => (area(poly) < 0 ? [...poly].reverse() : poly)

export function inset(poly, by) {
  const p = wind(poly)
  let out = p
  for (let i = 0; i < p.length && out.length; i++) {
    const a = p[i]
    const b = p[(i + 1) % p.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (len < 0.01) continue
    const nx = -(b[1] - a[1]) / len
    const ny = (b[0] - a[0]) / len
    out = cut(out, nx, ny, nx * a[0] + ny * a[1] + by)
  }
  return out
}

export function inside(poly, [x, y], by = 0) {
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % poly.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    if (((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / len < by) return false
  }
  return poly.length > 2
}

// how far a shape reaches along a direction
export function reach(poly, ux, uy) {
  let lo = Infinity
  let hi = -Infinity
  for (const [x, y] of poly) {
    const d = x * ux + y * uy
    if (d < lo) lo = d
    if (d > hi) hi = d
  }
  return [lo, hi]
}

// a rectangle around a point, turned by an angle
export function box(x, y, w, h, angle = 0) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([a, b]) => [x + (a * c - b * s) / 2, y + (a * s + b * c) / 2])
}

// Halves a shape again and again until the pieces are small enough. `gap` is half the width of the street
// left between two pieces; every cut is noted in `lines`, which is where street names can be written.
export function carve(poly, o, rnd, out = [], lines = null, depth = 0) {
  const size = Math.abs(area(poly))
  if (poly.length < 3 || size < o.size * 0.18) return out
  const c = Math.cos(o.angle)
  const s = Math.sin(o.angle)
  const [u0, u1] = reach(poly, c, s)
  const [v0, v1] = reach(poly, -s, c)
  const aspect = o.aspect || 1
  if (size < o.size * (1.25 + rnd() * 0.5) || depth > 14) {
    out.push(poly)
    return out
  }
  const alongU = (u1 - u0) / aspect > v1 - v0
  const turn = o.angle + (alongU ? 0 : Math.PI / 2) + (rnd() - 0.5) * 2 * (o.sway || 0)
  const nx = Math.cos(turn)
  const ny = Math.sin(turn)
  const [a, b] = reach(poly, nx, ny)
  const at = mix(a, b, 0.5 + (rnd() - 0.5) * 2 * (o.wobble || 0))
  const gap = depth < 2 && o.main ? o.main : o.gap
  if (lines) {
    const strip = cut(cut(poly, nx, ny, at - 0.5), -nx, -ny, -at - 0.5)
    if (strip.length) {
      const [p, q] = reach(strip, -ny, nx)
      lines.push({ a: [nx * at - ny * p, ny * at + nx * p], b: [nx * at - ny * q, ny * at + nx * q], long: q - p, wide: gap * 2 })
    }
  }
  carve(cut(poly, nx, ny, at + gap), o, rnd, out, lines, depth + 1)
  carve(cut(poly, -nx, -ny, -at + gap), o, rnd, out, lines, depth + 1)
  return out
}
