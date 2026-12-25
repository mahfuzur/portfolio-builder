// Gouache in code: every edge wobbles a little and every flat colour shows the strokes it was laid down in.
// The same seed always gives the same stroke, so the server and the browser draw one picture.
export function dice(seed) {
  let a = 0
  for (const c of String(seed)) a = (Math.imul(a ^ c.charCodeAt(0), 2654435761) + 1013904223) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f = (n) => Math.round(n * 10) / 10

// A closed shape through the given corners, with small wobbles along each side.
export function shape(points, seed, wobble = 1, step = 34) {
  const r = dice(seed)
  let d = ''
  points.forEach(([x, y], i) => {
    const [x2, y2] = points[(i + 1) % points.length]
    const len = Math.hypot(x2 - x, y2 - y)
    const n = Math.max(1, Math.round(len / step))
    const nx = -(y2 - y) / (len || 1)
    const ny = (x2 - x) / (len || 1)
    for (let k = 0; k < n; k++) {
      const t = k / n
      const o = (r() - 0.5) * 2 * wobble
      d += `${d ? 'L' : 'M'}${f(x + (x2 - x) * t + nx * o)} ${f(y + (y2 - y) * t + ny * o)}`
    }
  })
  return d + 'Z'
}

export const box = (x, y, w, h, seed, wobble, step) => shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], seed, wobble, step)

// Dry strokes inside a box: `up` lays them down upright. Returns one path to be stroked.
export function strokes(x, y, w, h, seed, n = 4, up = false) {
  const r = dice(seed)
  let d = ''
  for (let i = 0; i < n; i++) {
    const along = up ? h : w
    const across = up ? w : h
    const a = along * r() * 0.45
    const b = along * (0.55 + r() * 0.42)
    const c = across * (0.1 + ((i + r() * 0.8) / n) * 0.82)
    const bend = (r() - 0.5) * 3
    d += up ? `M${f(x + c)} ${f(y + a)}Q${f(x + c + bend)} ${f(y + (a + b) / 2)} ${f(x + c)} ${f(y + b)}` : `M${f(x + a)} ${f(y + c)}Q${f(x + (a + b) / 2)} ${f(y + c + bend)} ${f(x + b)} ${f(y + c)}`
  }
  return d
}
