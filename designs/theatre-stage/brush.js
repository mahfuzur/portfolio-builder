// A scene painter's brush for a 2D canvas: broad strokes made of bristles, laid inside cut shapes.

export function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const seedOf = (text) => [...String(text)].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261)

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
export const mix = (a, b, t) => {
  const [x, y] = [rgb(a), rgb(b)]
  return hex(x.map((v, i) => v + (y[i] - v) * t))
}
export const light = (c, t) => mix(c, '#fff3d6', t)
export const dark = (c, t) => mix(c, '#150d18', t)
export const alpha = (c, a) => `rgba(${rgb(c).join(',')},${a})`
export const luminance = (c) => {
  const [r, g, b] = rgb(c).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// ---- shapes: a path and the box it fits in

const boxed = (path, xs, ys) => ({ path, x: Math.min(...xs), y: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys) })

export function poly(...pts) {
  const p = new Path2D()
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)))
  p.closePath()
  return boxed(p, pts.map((q) => q[0]), pts.map((q) => q[1]))
}
export const box = (x, y, w, h) => poly([x, y], [x + w, y], [x + w, y + h], [x, y + h])
export function oval(cx, cy, rx, ry = rx) {
  const p = new Path2D()
  p.ellipse(cx, cy, rx, ry, 0, 0, 7)
  return boxed(p, [cx - rx, cx + rx], [cy - ry, cy + ry])
}
// a closed soft line through the points
export function blob(...pts) {
  const p = new Path2D()
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  p.moveTo(...mid(pts[pts.length - 1], pts[0]))
  pts.forEach((q, i) => p.quadraticCurveTo(...q, ...mid(q, pts[(i + 1) % pts.length])))
  return boxed(p, pts.map((q) => q[0]), pts.map((q) => q[1]))
}
// an SVG outline, with the box it fits in given by hand
export const cut = (d, x, y, w, h) => boxed(new Path2D(d), [x, x + w], [y, y + h])
// a doorway or window with a round head
export const arched = (x, y, w, h) => cut(`M${x} ${y + h}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2}V${y + h}Z`, x, y, w, h)

export class Brush {
  // `scale` is how many device pixels one drawing unit covers
  constructor(ctx, seed, scale = 1) {
    this.ctx = ctx
    this.rand = random(seed)
    this.scale = scale
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
  }
  jig(n) {
    return (this.rand() - 0.5) * 2 * n
  }
  stroke(x0, y0, x1, y1, w, color, { bend = 0, a = 0.5, jitter = 0.16 } = {}) {
    const { ctx } = this
    const len = Math.hypot(x1 - x0, y1 - y0) || 1
    const nx = -(y1 - y0) / len
    const ny = (x1 - x0) / len
    const n = Math.max(2, Math.min(18, Math.round((w * this.scale) / 2.6)))
    ctx.lineWidth = (w / n) * 1.5
    const tone = this.jig(jitter)
    for (let i = 0; i < n; i++) {
      const off = (i / (n - 1) - 0.5) * w
      const s = this.rand() * 0.1
      const e = 1 - this.rand() * 0.14
      const j = tone + this.jig(jitter * 0.7)
      ctx.strokeStyle = alpha(j > 0 ? light(color, j) : dark(color, -j), a * (0.55 + this.rand() * 0.45))
      const at = (t) => [x0 + (x1 - x0) * t + nx * off, y0 + (y1 - y0) * t + ny * off]
      const [ax, ay] = at(s)
      const [bx, by] = at(e)
      ctx.beginPath()
      ctx.moveTo(ax, ay)
      ctx.quadraticCurveTo((ax + bx) / 2 + nx * bend, (ay + by) / 2 + ny * bend, bx, by)
      ctx.stroke()
    }
  }
  // fills a shape with strokes running at `angle` (degrees), each about `size` wide
  fill(shape, color, { angle = 0, size = 9, a = 0.5, jitter = 0.16, to } = {}) {
    const { ctx } = this
    const { x, y, r, b, path } = shape
    ctx.save()
    ctx.clip(path)
    ctx.fillStyle = color
    ctx.fillRect(x - 1, y - 1, r - x + 2, b - y + 2)
    const cx = (x + r) / 2
    const cy = (y + b) / 2
    const t = (angle * Math.PI) / 180
    const [ux, uy] = [Math.cos(t), Math.sin(t)]
    const L = (Math.abs(ux) * (r - x) + Math.abs(uy) * (b - y)) / 2 + size / 2
    const D = (Math.abs(uy) * (r - x) + Math.abs(ux) * (b - y)) / 2 + size / 2
    for (let d = -D; d <= D; d += size * 0.62) {
      const along = Math.max(size * 3.2, L * 0.7)
      for (let l = -L - this.rand() * along * 0.5; l < L; l += along * 0.8) {
        const dd = d + this.jig(size * 0.25)
        const c = to ? mix(color, to, Math.max(0, Math.min(1, (cy + uy * l + ux * dd - y) / (b - y)))) : color
        const px = (q) => cx + ux * q - uy * dd
        const py = (q) => cy + uy * q + ux * dd
        this.stroke(px(l), py(l), px(l + along), py(l + along) + this.jig(size * 0.12), size, c, { bend: this.jig(size * 0.3), a, jitter })
      }
    }
    ctx.restore()
  }
  // a hand-drawn edge: two thin passes that do not quite agree
  edge(shape, color, w = 0.7, a = 0.55) {
    const { ctx } = this
    ctx.strokeStyle = alpha(color, a)
    ctx.lineWidth = w
    ctx.stroke(shape.path)
    ctx.save()
    ctx.translate(this.jig(w * 0.5), this.jig(w * 0.5))
    ctx.globalAlpha = 0.5
    ctx.stroke(shape.path)
    ctx.restore()
  }
  part(shape, color, opts = {}) {
    this.fill(shape, color, opts)
    this.edge(shape, opts.line || dark(color, 0.6), opts.edge)
  }
  line(pts, color, w = 1, a = 0.85) {
    const { ctx } = this
    ctx.strokeStyle = alpha(color, a)
    ctx.lineWidth = w
    ctx.beginPath()
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.stroke()
  }
  curve(d, color, w = 1, a = 0.85) {
    this.ctx.strokeStyle = alpha(color, a)
    this.ctx.lineWidth = w
    this.ctx.stroke(new Path2D(d))
  }
  // dabs of leaves or stones inside a circle
  dabs(cx, cy, rx, ry, n, size, colors) {
    for (let i = 0; i < n; i++) {
      const t = this.rand() * 6.3
      const q = Math.sqrt(this.rand())
      const x = cx + Math.cos(t) * q * rx
      const y = cy + Math.sin(t) * q * ry
      const c = colors[Math.floor(this.rand() * colors.length)]
      this.stroke(x - size, y + this.jig(size), x + size, y + this.jig(size), size * 1.2, c, { a: 0.75, bend: this.jig(size) })
    }
  }
  // the weave of the canvas showing through the paint
  weave(shape, step = 1.1, a = 0.1) {
    const { ctx } = this
    const { x, y, r, b, path } = shape
    ctx.save()
    ctx.clip(path)
    ctx.lineWidth = step * 0.4
    ctx.strokeStyle = `rgba(20,10,20,${a})`
    ctx.beginPath()
    for (let q = x; q < r; q += step) (ctx.moveTo(q, y), ctx.lineTo(q, b))
    for (let q = y; q < b; q += step) (ctx.moveTo(x, q), ctx.lineTo(r, q))
    ctx.stroke()
    ctx.restore()
  }
}
