// The carver's tools. Everything in a view is a list of points; these turn points into the shapes a knife would
// leave: flat areas with a slightly uneven edge, and key lines that swell and taper. All of it is arithmetic with
// no chance in it, so the server and the browser draw the same picture.

const r1 = (n) => Math.round(n * 10) / 10

// a repeatable stand-in for chance: the same number always gives the same answer, from 0 to 1
export const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

// ---- points

// an open or closed curve through the points, `n` steps between each pair
export function curve(pts, n = 4, closed = false) {
  const at = (i) => (closed ? pts[(i + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))])
  const out = []
  const last = closed ? pts.length : pts.length - 1
  for (let i = 0; i < last; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    for (let k = 0; k < n; k++) {
      const t = k / n
      const f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)
      out.push([f(0), f(1)])
    }
  }
  if (!closed) out.push(pts[pts.length - 1])
  return out
}

export const arc = (cx, cy, rx, ry = rx, from = 0, to = 360, n = Math.max(6, Math.round(Math.abs(to - from) / 20))) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]
  })
export const disc = (cx, cy, rx, ry = rx, n = 16) => arc(cx, cy, rx, ry, 0, 360, n).slice(0, -1)
export const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
export const move = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy])
// put a small drawing down: scaled, turned over when `flip` is set, with its own origin at x, y
export const place = (pts, x, y, k = 1, flip = false) => pts.map(([a, b]) => [x + (flip ? -a : a) * k, y + b * k])
export const along = (f, from, to, step) => {
  const n = Math.max(1, Math.round(Math.abs(to - from) / step))
  return Array.from({ length: n + 1 }, (_, i) => {
    const x = from + ((to - from) * i) / n
    return [x, f(x)]
  })
}

// ---- paths

// straight edges between the points
export const edge = (pts) => {
  let [x, y] = pts[0].map(Math.round)
  let d = `M${x} ${y}`
  for (const p of pts.slice(1)) {
    const [a, b] = p.map(Math.round)
    if (a === x && b === y) continue
    d += `l${a - x} ${b - y}`
    ;[x, y] = [a, b]
  }
  return (d + 'z').replace(/ -/g, '-')
}

// a smooth closed outline, written as short beziers
export function round(pts, precise = false) {
  const q = precise ? r1 : Math.round
  const n = pts.length
  const at = (i) => pts[(i + n) % n]
  let [x, y] = pts[0].map(q)
  let d = `M${x} ${y}`
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const p = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6].map(q)
    const [u, v] = c.map(q)
    d += `c${[p[0] - x, p[1] - y, p[2] - x, p[3] - y, u - x, v - y].map(r1).join(' ')}`
    ;[x, y] = [u, v]
  }
  return (d + 'z').replace(/ -/g, '-')
}

// One cut of the key block: thin where the knife enters and leaves, fuller where the line runs across the grain.
export function stroke(pts, w = 3, { closed = false, taper = 1, seed = 0 } = {}) {
  const line = closed ? [...pts, pts[0]] : pts
  const len = [0]
  for (let i = 1; i < line.length; i++) len.push(len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  const total = len[len.length - 1] || 1
  const ease = Math.min(46, total * 0.4) * taper || 1
  const left = []
  const right = []
  for (let i = 0; i < line.length; i++) {
    const a = line[Math.max(0, i - 1)]
    const b = line[Math.min(line.length - 1, i + 1)]
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const m = Math.hypot(dx, dy) || 1
    const lean = Math.abs(Math.sin(Math.atan2(dy, dx) - 0.5))
    let half = (w / 2) * (0.58 + 0.86 * lean) * (0.84 + 0.32 * hash(i * 1.7 + seed + total))
    if (!closed && taper) half *= Math.max(0.16, Math.min(1, len[i] / ease, (total - len[i]) / ease))
    left.push([line[i][0] - (dy / m) * half, line[i][1] + (dx / m) * half])
    right.unshift([line[i][0] + (dy / m) * half, line[i][1] - (dx / m) * half])
  }
  const run = (side) => side.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')
  return closed ? `M${run(left)}zM${run(right)}z` : `M${run([...left, ...right])}z`
}

// ---- the four blocks

// the grain of the board, one repeat of it: long lines that bend round a few knots
export const BOARD = { w: 880, h: 240 }
export function grain() {
  const knots = [[210, 62, 150, 26], [640, 168, 190, 30], [470, 20, 120, -16]]
  const at = (x, y) =>
    knots.reduce((v, [kx, ky, r, lift]) => {
      const dx = ((x - kx + BOARD.w * 1.5) % BOARD.w) - BOARD.w / 2
      const dy = y - ky
      return v + (dy >= 0 ? 1 : -1) * lift * Math.exp(-(dx * dx) / (r * r) - Math.abs(dy) / 34)
    }, y + 3 * Math.sin((x / BOARD.w) * Math.PI * 2 + y))
  return Array.from({ length: 23 }, (_, i) => {
    const y = 6 + i * 10.4 + 4 * hash(i)
    const pts = Array.from({ length: 23 }, (_, j) => [j * 40, at(j * 40, y)])
    return { d: `M${pts.map(([a, c]) => `${a} ${r1(c)}`).join('L')}`, w: r1(0.7 + 1.9 * hash(i * 3.3) ** 2), o: r1(0.12 + 0.24 * hash(i * 7.1)) }
  })
}

const bounds = (pts) => {
  let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9]
  for (const [x, y] of pts) {
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
  }
  return [x0, y0, x1, y1]
}
const meet = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]
export const INKS = ['blue', 'warm', 'green', 'key']

// Four blocks, one for each ink. Something in front is first cut away from whatever the blocks already carry
// there, then given its own ink. Nothing is painted over anything else: the inks only ever meet as inks do.
export class Blocks {
  constructor() {
    this.blue = []
    this.warm = []
    this.green = []
    this.key = []
  }
  add(ink, d, tint, at, fill) {
    this[ink].push({ d, o: tint, at, fill })
    return this
  }
  // ink an area. `grain` lets the streaks of the board show; `fade` names a graded wiping instead of a flat one
  ink(ink, pts, { tint = 1, grain = false, soft = false, fade } = {}) {
    const d = soft ? round(pts) : edge(pts)
    const at = bounds(pts)
    this.add(ink, d, tint, at, fade)
    if (grain) this.add(ink, d, 1, at, 'grain')
    return this
  }
  // carve an area away, from the blocks named or from all of them
  cut(pts, { soft = false, from = INKS, tint = 1 } = {}) {
    const at = bounds(pts)
    let d
    for (const k of from) if (this[k].some((s) => s.fill !== 'cut' && meet(s.at, at))) this.add(k, (d ||= soft ? round(pts) : edge(pts)), tint, at, 'cut')
    return this
  }
  line(pts, w = 3, opts) {
    return this.add('key', stroke(pts, w, opts), 1, bounds(pts))
  }
  // the usual thing: cut the place free, ink it, and draw round it
  shape(pts, { ink, tint = 1, grain, soft, w = 2.6, fade } = {}) {
    this.cut(pts, { soft })
    if (ink) this.ink(ink, pts, { tint, grain, soft, fade })
    if (w) this.line(soft ? curve(pts, 2, true) : fine(pts), w, { closed: true })
    return this
  }
  // a solid black shape
  solid(pts, { soft } = {}) {
    return this.ink('key', pts, { soft })
  }
}

// long straight edges get a few points on the way, so the line can swell between the corners
const fine = (pts) => {
  const out = []
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length]
    const n = Math.min(6, Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 60)))
    for (let k = 0; k < n; k++) out.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n])
  })
  return out
}
