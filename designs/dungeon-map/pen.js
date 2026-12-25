// The hand that draws: seeded chance, a slight wobble, and strokes as lists of points.

export function hash(text) {
  let h = 2166136261
  for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619)
  return h >>> 0
}

export function chance(seed) {
  let a = hash(seed)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// smooth noise over the sheet, -1 to 1. Lines that meet at a point are moved alike, so they still meet.
export function field(seed) {
  const s = hash(seed)
  const at = (x, y) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ s
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return (((h ^ (h >>> 16)) >>> 0) / 4294967296) * 2 - 1
  }
  return (x, y, size) => {
    const [fx, fy] = [x / size, y / size]
    const [ix, iy] = [Math.floor(fx), Math.floor(fy)]
    const [u, v] = [fx - ix, fy - iy].map((t) => t * t * (3 - 2 * t))
    const top = at(ix, iy) * (1 - u) + at(ix + 1, iy) * u
    const low = at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u
    return top * (1 - v) + low * v
  }
}

// a ruler-less hand: points every few pixels, each a little off
export function wobbler(seed) {
  const nx = field(`${seed}/x`)
  const ny = field(`${seed}/y`)
  return (points, size = 1, every = 9) => {
    const out = []
    const put = (x, y) => out.push([x + (nx(x, y, 46) * 1.5 + nx(x, y, 13) * 0.45) * size, y + (ny(x, y, 46) * 1.5 + ny(x, y, 13) * 0.45) * size])
    points.forEach(([x, y], i) => {
      if (i) {
        const [px, py] = points[i - 1]
        const n = Math.floor(Math.sqrt((x - px) ** 2 + (y - py) ** 2) / every)
        for (let k = 1; k < n; k++) put(px + ((x - px) * k) / n, py + ((y - py) * k) / n)
      }
      put(x, y)
    })
    return out
  }
}

export const lengthOf = (line) => {
  let sum = 0
  for (let i = 1; i < line.length; i++) sum += Math.sqrt((line[i][0] - line[i - 1][0]) ** 2 + (line[i][1] - line[i - 1][1]) ** 2)
  return sum
}

const n1 = (v) => Math.round(v * 10) / 10
// the path of some strokes. With `reach`, only as far as the pen has got.
export function pathOf(lines, reach = Infinity) {
  let d = ''
  for (const line of lines) {
    if (reach <= 0) break
    let [x, y] = line[0]
    d += `M${n1(x)} ${n1(y)}`
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i]
      const step = reach === Infinity ? 0 : Math.sqrt((a - x) ** 2 + (b - y) ** 2)
      if (step > reach) {
        d += `L${n1(x + ((a - x) * reach) / step)} ${n1(y + ((b - y) * reach) / step)}`
        return d
      }
      reach -= step
      d += `L${n1(a)} ${n1(b)}`
      ;[x, y] = [a, b]
    }
  }
  return d
}

/* ---------- shapes, as points ---------- */

export const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]

export function arc(cx, cy, rx, ry = rx, from = 0, to = Math.PI * 2, n = 0) {
  const steps = n || Math.max(6, Math.ceil((Math.abs(to - from) * Math.max(rx, ry)) / 5))
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]
  })
}

// a smooth line through a few points
export function curve(p, n = 6) {
  const out = [p[0]]
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[i - 1] || p[i], p[i], p[i + 1], p[i + 2] || p[i + 1]]
    for (let k = 1; k <= n; k++) {
      const t = k / n
      out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)))
    }
  }
  return out
}
