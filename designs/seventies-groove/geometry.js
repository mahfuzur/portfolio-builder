// The drawing side of the ribbon: pure functions, no DOM.
// Everything is in page pixels, y pointing down. A path is a list of points that
// each carry their normal, always pointing to the right of the direction of travel,
// so a stripe beside a path is just the same points pushed along their normals.

const QUARTER = Math.PI / 2
export const EAST = 0
export const SOUTH = QUARTER
export const WEST = Math.PI

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (t) => {
  const x = clamp(t)
  return x * x * (3 - 2 * x)
}

const STEP = 9 // distance between two points, short enough for the rough printed edge

// A pen that only knows straight lines and arcs, because no corner here is ever an angle.
export class Pen {
  constructor(x, y, heading) {
    this.x = x
    this.y = y
    this.a = heading
    this.pts = []
    this.mark()
  }
  mark() {
    this.pts.push({ x: this.x, y: this.y, nx: -Math.sin(this.a), ny: Math.cos(this.a) })
  }
  line(len) {
    if (!(len > 0.5)) return this
    const n = Math.max(1, Math.round(len / STEP))
    const dx = (Math.cos(this.a) * len) / n
    const dy = (Math.sin(this.a) * len) / n
    for (let i = 0; i < n; i++) {
      this.x += dx
      this.y += dy
      this.mark()
    }
    return this
  }
  toY(y) {
    return this.line((y - this.y) * Math.sign(Math.sin(this.a)))
  }
  toX(x) {
    return this.line((x - this.x) * Math.sign(Math.cos(this.a)))
  }
  // angle > 0 turns right, angle < 0 turns left
  arc(r, angle) {
    if (!(r > 0.01) || Math.abs(angle) < 1e-4) return this
    const side = Math.sign(angle)
    const cx = this.x - Math.sin(this.a) * r * side
    const cy = this.y + Math.cos(this.a) * r * side
    const n = Math.max(3, Math.round((r * Math.abs(angle)) / STEP))
    const from = this.a
    for (let i = 1; i <= n; i++) {
      this.a = from + (angle * i) / n
      this.x = cx + Math.sin(this.a) * r * side
      this.y = cy - Math.cos(this.a) * r * side
      this.mark()
    }
    return this
  }
  // Heading south, move sideways by d (east is positive) through two arcs.
  // Small moves use shallow arcs, so a spring can grow d from nothing without a jump.
  shift(d, r1, r2) {
    if (Math.abs(d) < 0.5) return this
    const sum = r1 + r2
    const far = Math.abs(d) >= sum
    const angle = far ? QUARTER : Math.acos(1 - Math.abs(d) / sum)
    const side = d > 0 ? -1 : 1
    this.arc(r1, angle * side)
    if (far) this.line(Math.abs(d) - sum)
    this.arc(r2, -angle * side)
    this.a = SOUTH
    return this
  }
}

// How a rail turns when it moves sideways. `own` is the width of the stripes outside this rail,
// `other` the width of those outside the opposite one. Turning towards its own stripes a rail
// needs room for them; turning towards the opening it may be tight, unless both rails go the
// same way, in which case the whole ribbon bends round one point.
export function turns(rail, d, together, { own, other, bw, r0, rs }) {
  const towardsOwn = rail === 'A' ? d > 0 : d < 0
  const wide = r0 + own
  const inner = together ? r0 + other + bw : rs
  return towardsOwn ? [wide, inner] : [inner, wide]
}

// A closed shape round a box, starting where it touches the line at x = side and going once round.
export function ring(box, side, turnsLeft) {
  const w = box.r - box.l
  const h = box.b - box.t
  const r = Math.min(w, h) / 2
  const x = side === 'left' ? box.l : box.r
  const q = turnsLeft ? -QUARTER : QUARTER
  const pen = new Pen(x, (box.t + box.b) / 2, SOUTH)
  pen.line(h / 2 - r)
  pen.arc(r, q).line(w - 2 * r)
  pen.arc(r, q).line(h - 2 * r)
  pen.arc(r, q).line(w - 2 * r)
  pen.arc(r, q).line(h / 2 - r)
  return pen.pts
}

// ---- the printed edge: smooth noise, the same on every visit ----
const hash = (n) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}
export const print = { grit: 1 } // how rough: a thin phone ribbon takes less
export function rough(i, lane) {
  return print.grit * ((hash(i + lane * 61) - 0.5) * 1.15 + (hash(Math.floor(i / 4) + lane * 17) - 0.5) * 0.35)
}

const f = (v) => Math.round(v * 10) / 10

// A filled band between two edges, each a list of [x, y].
export function band(left, right) {
  if (left.length < 2 || right.length < 2) return ''
  let d = `M${f(left[0][0])} ${f(left[0][1])}`
  for (let i = 1; i < left.length; i++) d += `L${f(left[i][0])} ${f(left[i][1])}`
  for (let i = right.length - 1; i >= 0; i--) d += `L${f(right[i][0])} ${f(right[i][1])}`
  return d + 'Z'
}

// Push every point of a path along its normal. `by` is a number or a function of the point.
export function push(pts, by, lane = 0) {
  const fn = typeof by === 'function' ? by : null
  return pts.map((p, i) => {
    const o = (fn ? fn(p, i) : by) + rough(i, lane)
    return [p.x + p.nx * o, p.y + p.ny * o]
  })
}

// The part of an edge that is on screen. Only for edges that never climb back up the page.
export function windowed(edge, from, to) {
  let a = 0
  let b = edge.length - 1
  while (a < b && edge[a + 1][1] < from) a++
  while (b > a && edge[b - 1][1] > to) b--
  return a === 0 && b === edge.length - 1 ? edge : edge.slice(a, b + 1)
}

// The first part of a path, for drawing it on.
export function portion(pts, q) {
  if (q >= 1) return pts
  return pts.slice(0, Math.max(0, Math.round(pts.length * q)))
}

// Half a disc standing on the horizon, or as much of it as has risen so far.
export function risingDisc(cx, horizon, r, risen, lane) {
  const cy = horizon + (1 - risen) * r
  const reach = Math.acos(clamp((cy - horizon) / r, -1, 1))
  if (reach < 0.02) return ''
  const n = Math.max(6, Math.round((2 * reach * r) / STEP))
  let d = ''
  for (let i = 0; i <= n; i++) {
    const t = -reach + (2 * reach * i) / n
    const rr = r + (i && i < n ? rough(i, lane) : 0)
    d += `${i ? 'L' : 'M'}${f(cx + Math.sin(t) * rr)} ${f(cy - Math.cos(t) * rr)}`
  }
  return d + 'Z'
}
