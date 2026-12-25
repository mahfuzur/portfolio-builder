// A small gouache box: flat shapes with a hand's wobble, and strokes from a brush that is running dry.
// Everything is seeded, so the server and the browser paint the same picture.
const r1 = (n) => Math.round(n * 10) / 10

export function dice(seed) {
  let h = 2166136261
  for (const ch of String(seed)) h = Math.imul(h ^ ch.codePointAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}

const path = (pts) => `M${pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}Z`

// A flat shape cut by hand: long edges drift a little on their way.
export function flat(pts, seed = 1, amp = 1.1, step = 26) {
  const rnd = dice(seed)
  const out = []
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.min(40, Math.max(1, Math.round(len / step)))
    for (let k = 0; k < n; k++) {
      const t = k / n
      const j = (rnd() - 0.5) * 2 * amp
      const nx = len ? (b[1] - a[1]) / len : 0
      const ny = len ? (a[0] - b[0]) / len : 0
      out.push([a[0] + (b[0] - a[0]) * t + nx * j, a[1] + (b[1] - a[1]) * t + ny * j])
    }
  })
  return path(out)
}
export const box = (x, y, w, h, seed, amp) => flat([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], seed ?? `${x},${y}`, amp)

export function oval(cx, cy, rx, ry, seed = 1, amp = 0.8, from = 0, to = 1) {
  const rnd = dice(seed)
  const n = Math.max(14, Math.round((rx + ry) / 5))
  const pts = []
  for (let i = 0; i <= n; i++) {
    const a = (from + ((to - from) * i) / n) * Math.PI * 2
    const j = (rnd() - 0.5) * 2 * amp
    pts.push([cx + Math.cos(a) * (rx + j), cy + Math.sin(a) * (ry + j)])
  }
  return path(pts)
}

// One dry stroke from a to b: hairs that start and stop where they like.
export function dry(x0, y0, x1, y1, w, seed = 1, ragged = 0.3, hair = 2.6) {
  const rnd = dice(seed)
  const len = Math.hypot(x1 - x0, y1 - y0) || 1
  const [ux, uy] = [(x1 - x0) / len, (y1 - y0) / len]
  const n = Math.max(2, Math.round(w / hair))
  let d = ''
  for (let i = 0; i < n; i++) {
    const off = (i / (n - 1) - 0.5) * w
    const a = rnd() * ragged * len
    const b = len - rnd() * ragged * len
    if (b - a < len * 0.1) continue
    const t = hair * (0.45 + rnd() * 0.75)
    const at = (s, o) => [x0 + ux * s - uy * (off + o), y0 + uy * s + ux * (off + o)]
    const m = a + (b - a) * (0.3 + rnd() * 0.4)
    d += path([at(a, 0), at(m, -t / 2), at(b, (rnd() - 0.5) * hair), at(m, t / 2)])
  }
  return d
}
