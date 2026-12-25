// Still lifes of plain solids, lit from one side and dithered to black and white.
// Each distinct keyword in the résumé's projects owns one solid, so two projects laid
// side by side show at a glance what they share.
import { Bits, isWhite } from './bits'

const box = (x0, x1, y0, y1, z0, z1) => ({
  planes: [
    [1, 0, 0, x1],
    [-1, 0, 0, -x0],
    [0, 1, 0, y1],
    [0, -1, 0, -y0],
    [0, 0, 1, z1],
    [0, 0, -1, -z0],
  ],
})
const poly = (planes) => ({
  planes: planes.map(([a, b, c, d]) => {
    const n = Math.hypot(a, b, c)
    return [a / n, b / n, c / n, d / n]
  }),
})
const around = (n, f) => Array.from({ length: n }, (_, i) => f(Math.cos((i / n) * Math.PI * 2), Math.sin((i / n) * Math.PI * 2)))
const signs = [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => [a, b, c])))

// Every solid stands on the ground and fits a space about two wide and two high.
const SHAPES = [
  [{ ball: [0, 0.95, 0, 0.95] }],
  [box(-0.8, 0.8, 0, 1.6, -0.8, 0.8)],
  [{ cone: [0, 1.05, 2.1] }],
  [box(-1, -0.35, 0, 0.6, -0.7, 0.7), box(-0.35, 0.3, 0, 1.2, -0.7, 0.7), box(0.3, 0.95, 0, 1.8, -0.7, 0.7)],
  [{ drum: [0, 0.75, 1.5] }],
  [poly([...around(4, (x, z) => [2 * x, 1.05, 2 * z, 2.1]), [0, -1, 0, 0]])],
  [box(-1, -0.45, 0, 1.3, -0.45, 0.45), box(0.45, 1, 0, 1.3, -0.45, 0.45), box(-1.15, 1.15, 1.3, 1.8, -0.55, 0.55)],
  [poly(signs.map(([a, b, c]) => [a, b * 0.85, c, 1 + b * 0.85 * 1.18]))],
  [{ drum: [0, 0.6, 1.25] }, { cone: [1.25, 0.9, 1] }],
  [poly([...around(6, (x, z) => [x, 0, z, 0.82]), [0, 1, 0, 1.8], [0, -1, 0, 0]])],
  [{ ball: [0, 0, 0, 1] }],
  [poly([[1.5, 2, 0, 1.5], [-1, 0, 0, 1], [0, -1, 0, 0], [0, 0, 1, 0.75], [0, 0, -1, 0.75]])],
]
export const SHAPE_COUNT = SHAPES.length

// Where a ray first meets one part: [distance, nx, ny, nz, face]
function meet(part, ox, oy, oz, dx, dy, dz) {
  if (part.planes) {
    let near = -Infinity
    let far = Infinity
    let hit = null
    let face = 0
    for (let i = 0; i < part.planes.length; i++) {
      const p = part.planes[i]
      const dn = p[0] * dx + p[1] * dy + p[2] * dz
      const left = p[3] - (p[0] * ox + p[1] * oy + p[2] * oz)
      if (Math.abs(dn) < 1e-9) {
        if (left < 0) return null
        continue
      }
      const t = left / dn
      if (dn < 0) {
        if (t > near) {
          near = t
          hit = p
          face = i
        }
      } else if (t < far) far = t
    }
    return near > 1e-4 && near < far ? [near, hit[0], hit[1], hit[2], face] : null
  }
  if (part.ball) {
    const [cx, cy, cz, r] = part.ball
    const x = ox - cx
    const y = oy - cy
    const z = oz - cz
    const b = x * dx + y * dy + z * dz
    const q = b * b - (x * x + y * y + z * z - r * r)
    if (q < 0) return null
    const t = -b - Math.sqrt(q)
    return t > 1e-4 ? [t, (x + dx * t) / r, (y + dy * t) / r, (z + dz * t) / r, 0] : null
  }
  // a drum, or a cone: a drum whose radius runs out at the top
  const [y0, r, h] = part.drum || part.cone
  const k = part.cone ? r / h : 0
  const y = oy - y0
  const rad = r - k * y
  let best = null
  const a = dx * dx + dz * dz - k * k * dy * dy
  const b = ox * dx + oz * dz + k * rad * dy
  const c = ox * ox + oz * oz - rad * rad
  const q = b * b - a * c
  if (q >= 0 && Math.abs(a) > 1e-9)
    for (const t of [(-b - Math.sqrt(q)) / a, (-b + Math.sqrt(q)) / a]) {
      const at = y + dy * t
      if (t > 1e-4 && at >= 0 && at <= h && (!best || t < best[0])) {
        const nx = ox + dx * t
        const nz = oz + dz * t
        const n = Math.hypot(nx, k * (r - k * at), nz) || 1
        best = [t, nx / n, (k * (r - k * at)) / n, nz / n, 0]
      }
    }
  for (const [cap, ny] of part.cone ? [[0, -1]] : [[0, -1], [h, 1]]) {
    const t = (cap - y) / dy
    if (t > 1e-4 && (!best || t < best[0]) && (ox + dx * t) ** 2 + (oz + dz * t) ** 2 <= r * r) best = [t, 0, ny, 0, 1]
  }
  return best
}

const LIGHT = (() => {
  const l = [-0.55, 0.62, -0.62]
  const n = Math.hypot(...l)
  return l.map((v) => v / n)
})()

function trace(things, ox, oy, oz, dx, dy, dz, any) {
  let best = null
  for (let i = 0; i < things.length; i++) {
    const { x, z, size, cos, sin, parts } = things[i]
    const px = (ox - x) / size
    const pz = (oz - z) / size
    const lx = px * cos + pz * sin
    const lz = -px * sin + pz * cos
    const rx = dx * cos + dz * sin
    const rz = -dx * sin + dz * cos
    for (let j = 0; j < parts.length; j++) {
      const m = meet(parts[j], lx, oy / size, lz, rx, dy, rz)
      if (!m || (best && m[0] * size >= best.t)) continue
      if (any) return true
      best = { t: m[0] * size, n: [m[1] * cos - m[3] * sin, m[2], m[1] * sin + m[3] * cos], id: (i + 1) * 100 + j * 10 + m[4] }
    }
  }
  return any ? false : best
}

// solids: [{ shape, x, z, size, turn }]. sky: 'night' fills the ground and the air behind, 'paper' leaves both white.
export function still(w, h, solids, { sky = 'paper', view = 5, high = 2.3, aim = 0.75, shadow = true, flat = false } = {}) {
  const things = solids.map((s) => ({ ...s, cos: Math.cos(s.turn), sin: Math.sin(s.turn), parts: SHAPES[s.shape % SHAPES.length] }))
  const out = new Bits(w, h)
  const back = 11
  const pitch = Math.atan2(high - aim, back)
  const cp = Math.cos(pitch)
  const sp = Math.sin(pitch)
  const ids = new Int32Array(w * h)
  const tones = new Float32Array(w * h)
  // `view` is how much of the scene the picture's height takes in
  const unit = view / h / back
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = (x - w / 2 + 0.5) * unit
      const v = (h / 2 - y - 0.5) * unit
      const len = Math.hypot(u, v, 1)
      const dx = u / len
      const dy = (v * cp - sp) / len
      const dz = (cp + v * sp) / len
      const hit = trace(things, 0, high, -back, dx, dy, dz)
      let light
      let id = 0
      if (hit) {
        const px = dx * hit.t
        const py = high + dy * hit.t
        const pz = -back + dz * hit.t
        const face = Math.max(0, hit.n[0] * LIGHT[0] + hit.n[1] * LIGHT[1] + hit.n[2] * LIGHT[2])
        const e = 0.004
        const dark = face > 0 && trace(things, px + hit.n[0] * e, py + hit.n[1] * e, pz + hit.n[2] * e, ...LIGHT, true)
        light = 0.1 + (dark ? 0 : 1.05 * face)
        // small drawings get three plain tones instead of a full dither
        if (flat) light = light > 0.72 ? 1 : light > 0.2 ? 0.5 : 0
        id = hit.id
      } else if (dy < -1e-4) {
        const t = -high / dy
        const px = dx * t
        const pz = -back + dz * t
        const dark = shadow && trace(things, px, 0.001, pz, ...LIGHT, true)
        const fade = sky === 'night' ? Math.max(0, 1 - Math.max(0, pz + 3) / 16) : 1
        light = dark ? 0.3 * (0.4 + 0.6 * fade) : sky === 'night' ? 0.1 + 0.72 * fade : 1
      } else light = sky === 'night' ? 0.1 : 1
      ids[y * w + x] = id
      tones[y * w + x] = light
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      // a drawn line wherever one surface ends and the next begins
      const right = x + 1 < w ? ids[i + 1] : ids[i]
      const below = y + 1 < h ? ids[i + w] : ids[i]
      const edge = ids[i] !== right || ids[i] !== below
      out.set(x, y, edge ? 1 : isWhite(tones[i], x, y) ? 2 : 1)
    }
  return out
}

// A steady stream of numbers from 0 to 1 that depends only on the text it starts from.
export function numbers(text) {
  let a = 2166136261
  for (const c of text) a = Math.imul(a ^ c.codePointAt(0), 16777619)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Shapes in a row, near and far by turns, sizes a little uneven.
export function arrange(shapes, seed, gap = 2.5) {
  const next = numbers(seed)
  const n = shapes.length
  return shapes.map((shape, i) => ({
    shape,
    x: (i - (n - 1) / 2) * gap + (next() - 0.5) * 0.5,
    z: (i % 2 ? 0.9 : -0.6) + (next() - 0.5) * 0.5,
    size: 0.82 + next() * 0.24,
    turn: 0.35 + next() * 0.5,
  }))
}

// one solid alone on a see-through ground, for icons and keys
export function token(shape, size) {
  const pic = still(size, size, [{ shape, x: 0, z: 0, size: 1, turn: 0.5 }], { view: 2.85, aim: 0.9, high: 4.2, shadow: false, flat: true })
  const lone = new Bits(size, size)
  // keep the solid and its outline: flood the white around it away from the corners
  const seen = new Set()
  const todo = [[0, 0], [size - 1, 0], [0, size - 1], [size - 1, size - 1]]
  while (todo.length) {
    const [x, y] = todo.pop()
    const k = y * size + x
    if (x < 0 || y < 0 || x >= size || y >= size || seen.has(k) || pic.get(x, y) !== 2) continue
    seen.add(k)
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!seen.has(y * size + x)) lone.set(x, y, pic.get(x, y))
  return lone
}
