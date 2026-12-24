// The brush and the colour plates. Everything drawn in the strip goes through a Pen: it takes plain
// coordinates and gives back filled outlines that look inked by hand. No randomness that is not seeded,
// so the page built on a server and the page in the browser are the same page.

export function rng(seed) {
  let a = seed >>> 0 || 1
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const hash = (text) => {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}

// The colours are printed this far off the line, which leaves about two pixels showing past a brush line.
const OFF = [3, 2.6]

const n = (v) => {
  const r = Math.round(v * 10) / 10
  return r === 0 ? '0' : String(r)
}
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]

// points along a line: straight between corners, or a soft curve through them
function walk(pts, { smooth, closed, step }) {
  const src = closed ? [...pts, pts[0]] : pts
  const out = []
  const get = (i) => {
    if (closed) return pts[(i + pts.length) % pts.length]
    return src[Math.max(0, Math.min(src.length - 1, i))]
  }
  for (let i = 0; i < src.length - 1; i++) {
    const [p0, p1, p2, p3] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1])
    const k = Math.max(1, Math.min(24, Math.round(len / step)))
    for (let j = 0; j < k; j++) {
      const t = j / k
      if (!smooth) out.push([p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t])
      else {
        const f = (a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t * t * t)
        out.push([f(0), f(1)])
      }
    }
  }
  out.push(src[src.length - 1])
  return out
}

// A closed soft outline, written as steps from point to point in tenths: far shorter than whole coordinates.
const t = (v) => Math.round(v * 10)
const step = (v) => {
  const r = String(v / 10)
  return r.startsWith('0.') ? r.slice(1) : r.startsWith('-0.') ? '-' + r.slice(2) : r
}
const two = (a, b) => step(a) + (b < 0 ? '' : ' ') + step(b)
function loop(pts) {
  const from = mid(pts[pts.length - 1], pts[0])
  let x = t(from[0])
  let y = t(from[1])
  let d = `M${two(x, y)}q`
  for (let i = 0; i < pts.length; i++) {
    const m = mid(pts[i], pts[(i + 1) % pts.length])
    const [mx, my] = [t(m[0]), t(m[1])]
    const [cx, cy] = [t(pts[i][0]) - x, t(pts[i][1]) - y]
    d += (i && cx >= 0 ? ' ' : '') + two(cx, cy) + (mx - x < 0 ? '' : ' ') + two(mx - x, my - y)
    x = mx
    y = my
  }
  return d + 'z'
}
// Outlines that share a colour are printed as one path, so all of them must turn the same way
// or they would cut holes in each other where they cross.
const turned = (pts) => {
  let area = 0
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length]
    area += a[0] * b[1] - b[0] * a[1]
  })
  return area > 0 ? [...pts].reverse() : pts
}
const straight = (pts) => 'M' + pts.map((p) => `${n(p[0])} ${n(p[1])}`).join('L') + 'Z'

export class Pen {
  constructor(seed) {
    this.r = rng(seed)
    this.ops = []
    this.stack = [[0, 0, 1, 1]]
    this.solid = null // draws every colour as this one: silhouettes
  }

  // draw inside another place: moved, scaled, mirrored
  at(x, y, scale, flip, fn) {
    const [ox, oy, os, of] = this.stack[this.stack.length - 1]
    this.stack.push([ox + x * os * of, oy + y * os, os * scale, of * (flip || 1)])
    fn()
    this.stack.pop()
    return this
  }
  to([x, y]) {
    const [ox, oy, s, f] = this.stack[this.stack.length - 1]
    return [ox + x * s * f, oy + y * s]
  }
  get scale() {
    return this.stack[this.stack.length - 1][2]
  }

  put(fill, d) {
    const last = this.ops[this.ops.length - 1]
    if (last && last.f === fill) last.d += d
    else this.ops.push({ f: fill, d })
  }

  // flat colour, printed off the line. White is the paper itself, so it stays put.
  fill(pts, color, { smooth = false, off } = {}) {
    if (!color) return this
    const key = this.solid || color
    const move = (off ?? (key !== 'white' && key !== 'paper' && key !== 'ink')) ? OFF : [0, 0]
    const p = walk(pts.map((q) => this.to(q)), { smooth, closed: true, step: smooth ? 14 : 1e9 }).slice(0, -1).map(([x, y]) => [x + move[0], y + move[1]])
    const q = turned(p)
    this.put(key, smooth ? loop(q) : straight(q))
    return this
  }

  // one pull of the brush: swells in the middle, thins at the ends, never quite steady
  line(pts, w = 3, { smooth = true, closed = false, ends = 0.45, wob = 0.7, color = 'ink' } = {}) {
    const lw = w * Math.pow(this.scale, 0.55)
    const p = walk(pts.map((q) => this.to(q)), { smooth, closed, step: smooth ? 16 : 40 })
    if (closed) p.push(p[1] || p[0])
    if (p.length === 2) p.splice(1, 0, mid(p[0], p[1]))
    const L = []
    const R = []
    const last = p.length - 1
    let drift = this.r() - 0.5
    for (let i = 0; i <= last; i++) {
      const a = p[Math.max(0, i - 1)]
      const b = p[Math.min(last, i + 1)]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const nx = -(b[1] - a[1]) / len
      const ny = (b[0] - a[0]) / len
      const t = i / last
      const swell = Math.min(1, ends + (1 - ends) * Math.min(t, 1 - t) * 3.4)
      drift = drift * 0.6 + (this.r() - 0.5) * 0.8
      const h = (lw / 2) * swell * (1 + (this.r() - 0.5) * 0.3)
      const o = i === 0 || i === last ? 0 : drift * wob
      L.push([p[i][0] + nx * (o + h), p[i][1] + ny * (o + h)])
      R.push([p[i][0] + nx * (o - h), p[i][1] + ny * (o - h)])
    }
    this.put(this.solid || color, loop([...L, ...R.reverse()]))
    return this
  }
  seg(x1, y1, x2, y2, w = 3, o = {}) {
    return this.line([[x1, y1], [x2, y2]], w, { ends: 0.7, ...o })
  }

  // a coloured shape with its outline. Straight sides are ruled one at a time and overshoot a little.
  poly(pts, color, { w = 3, dots } = {}) {
    this.fill(pts, color)
    if (dots) this.fill(pts, dots)
    if (w)
      pts.forEach((a, i) => {
        const b = pts[(i + 1) % pts.length]
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
        const k = 0.9 / len
        const ext = [(b[0] - a[0]) * k, (b[1] - a[1]) * k]
        this.seg(a[0] - ext[0], a[1] - ext[1], b[0] + ext[0], b[1] + ext[1], w)
      })
    return this
  }
  rect(x, y, wide, high, color, o) {
    return this.poly([[x, y], [x + wide, y], [x + wide, y + high], [x, y + high]], color, o)
  }
  blob(pts, color, { w = 3, dots } = {}) {
    this.fill(pts, color, { smooth: true })
    if (dots) this.fill(pts, dots, { smooth: true })
    if (w) this.line(pts, w, { closed: true, ends: 0.6 })
    return this
  }
  oval(x, y, rx, ry, color, o = {}) {
    const k = o.k || (rx > 30 ? 12 : 8)
    const pts = Array.from({ length: k }, (_, i) => {
      const a = (i / k) * Math.PI * 2 + 2.2
      return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]
    })
    return this.blob(pts, color, o)
  }
  // a screen of dots laid over an area, without an outline
  dots(pts, key, smooth = false) {
    return this.fill(pts, key, { smooth, off: false })
  }
  dotRect(x, y, w, h, key) {
    return this.dots([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], key)
  }
}
