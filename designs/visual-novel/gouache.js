// A small gouache kit for a 2D canvas: flat opaque shapes whose edges are a little rough, worked over
// with a dry brush. Everything is drawn from a seeded random, so one scene always comes out the same.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

const rgb = (hex) => {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
}
const hex = (c) => `#${c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')}`

export const mix = (a, b, t) => {
  const [x, y] = [rgb(a), rgb(b)]
  return hex(x.map((v, i) => v + (y[i] - v) * t))
}
// a colour under a coloured light
export const under = (c, light) => {
  const [x, y] = [rgb(c), rgb(light)]
  return hex(x.map((v, i) => (v * y[i]) / 255))
}
export const luminance = (c) => {
  const [r, g, b] = rgb(c).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

let tooth // the grain of the paper, made once

function grain() {
  if (tooth) return tooth
  const size = 240
  tooth = document.createElement('canvas')
  tooth.width = tooth.height = size
  const c = tooth.getContext('2d')
  const img = c.createImageData(size, size)
  const r = random(7)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = r()
    const dark = v < 0.5
    img.data[i] = img.data[i + 1] = img.data[i + 2] = dark ? 0 : 255
    img.data[i + 3] = Math.abs(v - 0.5) * (dark ? 26 : 20)
  }
  c.putImageData(img, 0, 0)
  return tooth
}

export class Gouache {
  // The paper reaches from x = left to right and from y = 0 to foot, in units; `scale` is pixels in a unit.
  constructor(ctx, { left, right, foot, scale, seed = 1 }) {
    Object.assign(this, { ctx, left, right, foot, scale })
    this.r = random(seed)
  }

  rand(a = 1, b) {
    return b === undefined ? this.r() * a : a + this.r() * (b - a)
  }

  pick(list) {
    return list[Math.floor(this.r() * list.length)]
  }

  // a closed outline, walked in short steps and nudged off its line
  trace(points, rough) {
    const { ctx } = this
    const step = 7
    const phase = this.rand(100)
    let d = 0
    ctx.beginPath()
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (!len) return
      const n = Math.max(1, Math.round(len / step))
      const [nx, ny] = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len]
      for (let k = 0; k < n; k++) {
        const t = k / n
        const slow = Math.sin((d + t * len) * 0.043 + phase) + Math.sin((d + t * len) * 0.017 + phase * 2)
        const off = k || rough > 1.4 ? slow * rough * 0.45 + (this.r() - 0.5) * rough * 0.9 : 0
        const x = a[0] + (b[0] - a[0]) * t + nx * off
        const y = a[1] + (b[1] - a[1]) * t + ny * off
        if (i || k) ctx.lineTo(x, y)
        else ctx.moveTo(x, y)
      }
      d += len
    })
    ctx.closePath()
  }

  // One flat shape. `dir` is the way the brush went, in radians; `work` is how much of the brush shows.
  flat(points, color, { dir = 0, rough = 1.1, work = 1, width = 16, dry = 1, alpha = 1 } = {}) {
    const { ctx } = this
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.fillStyle = color
    this.trace(points, rough)
    ctx.fill()
    const xs = points.map((p) => p[0])
    const ys = points.map((p) => p[1])
    const [x0, x1] = [Math.max(Math.min(...xs), this.left - 20), Math.min(Math.max(...xs), this.right + 20)]
    const [y0, y1] = [Math.max(Math.min(...ys), -20), Math.min(Math.max(...ys), this.foot + 20)]
    if (dry) this.bristle(points, color, dir, dry)
    if (work && x1 > x0 && y1 > y0) {
      ctx.clip()
      this.comb([x0, y0, x1, y1], color, dir, width, work)
    }
    ctx.restore()
    return this
  }

  // hairs of the brush that overshoot the ends of a shape
  bristle(points, color, dir, dry) {
    const { ctx } = this
    const [cx, cy] = [Math.cos(dir), Math.sin(dir)]
    ctx.strokeStyle = color
    ctx.lineCap = 'round'
    for (const wide of [0.9, 1.7]) {
      ctx.lineWidth = wide
      ctx.beginPath()
      points.forEach((a, i) => {
        const b = points[(i + 1) % points.length]
        const len = Math.hypot(b[0] - a[0], b[1] - a[1])
        if (len < 6) return
        const facing = Math.abs((b[1] - a[1]) * cx - (b[0] - a[0]) * cy) / len
        if (facing < 0.35) return
        const n = Math.min(260, (len / 5) * dry)
        for (let k = 0; k < n; k++) {
          if (this.r() < 0.45) continue
          const t = this.r()
          const reach = (1 + this.r() ** 3 * 7) * Math.min(1, len / 40)
          const [x, y] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
          ctx.moveTo(x - cx * reach, y - cy * reach)
          ctx.lineTo(x + cx * reach, y + cy * reach)
        }
      })
      ctx.stroke()
    }
  }

  // the strokes inside a flat, a touch lighter or darker than it
  comb([x0, y0, x1, y1], color, dir, width, work) {
    const { ctx } = this
    const [cx, cy] = [Math.cos(dir), Math.sin(dir)]
    const half = (Math.abs((x1 - x0) * cx) + Math.abs((y1 - y0) * cy)) / 2
    const across = (Math.abs((x1 - x0) * cy) + Math.abs((y1 - y0) * cx)) / 2
    const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2]
    const light = mix(color, '#ffffff', 0.1 * work)
    const dark = mix(color, '#14122e', 0.13 * work)
    const lay = (tone, alpha, share) => {
      ctx.globalAlpha = alpha
      ctx.strokeStyle = tone
      for (const thick of [0.8, 1.5, 2.6]) {
        ctx.lineWidth = thick
        ctx.beginPath()
        for (let v = -across; v < across; v += width) {
          if (this.r() > share) continue
          let u = -half - this.rand(80)
          while (u < half) {
            const long = this.rand(60, 260)
            const lean = this.rand(-0.02, 0.02)
            const hairs = Math.max(2, Math.round(width / 4.5))
            for (let h = 0; h < hairs; h++) {
              if (this.r() < 0.3) continue
              const w = v + (h / hairs) * width + this.rand(2)
              const a = u + this.r() ** 2 * 46
              const b = u + long - this.r() ** 2 * 60
              if (b < a) continue
              ctx.moveTo(mx + a * cx - w * cy, my + a * cy + w * cx)
              ctx.lineTo(mx + b * cx - (w + lean * long) * cy, my + b * cy + (w + lean * long) * cx)
            }
            u += long + this.rand(70)
          }
        }
        ctx.stroke()
      }
    }
    lay(dark, 0.42, 0.55)
    lay(light, 0.5, 0.55)
  }

  rect(x, y, w, h, color, opt) {
    return this.flat([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], color, { dir: h > w * 1.6 ? Math.PI / 2 : 0, ...opt })
  }

  oval(x, y, rx, ry, color, opt) {
    const n = Math.max(24, Math.round((rx + ry) / 5))
    const pts = Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * rx, y + Math.sin((i / n) * 6.2832) * ry])
    return this.flat(pts, color, { dry: 0.4, ...opt })
  }

  // one pull of a loaded brush along a line, running dry at its end
  pull(points, width, color, { dry = 0.5, taper = 0, alpha = 1 } = {}) {
    const { ctx } = this
    const hairs = Math.max(1, Math.round(width / 1.5))
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.globalAlpha = alpha
    for (let h = 0; h < hairs; h++) {
      const at = hairs === 1 ? 0 : h / (hairs - 1) - 0.5
      ctx.strokeStyle = this.r() < 0.2 ? mix(color, '#ffffff', 0.1) : this.r() < 0.2 ? mix(color, '#14122e', 0.14) : color
      ctx.lineWidth = Math.min(width, 2.3)
      ctx.beginPath()
      const stop = 1 - this.r() ** 2 * dry * 0.3
      const start = this.r() ** 2 * dry * 0.1
      const last = points.length - 1
      let begun = false
      points.forEach((p, i) => {
        const t = last ? i / last : 0
        const q = points[Math.min(last, i + 1)]
        const o = points[Math.max(0, i - 1)]
        const len = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1
        const w = at * width * (1 - taper * t)
        const [x, y] = [p[0] - ((q[1] - o[1]) / len) * w, p[1] + ((q[0] - o[0]) / len) * w]
        if (last === 1) {
          // a straight pull: cut the hair short at either end
          const [ax, ay] = points[0]
          const [bx, by] = points[1]
          const k = i ? stop : start
          const [sx, sy] = [ax + (bx - ax) * k, ay + (by - ay) * k]
          const px = sx - ((by - ay) / len) * w
          const py = sy + ((bx - ax) / len) * w
          if (i) ctx.lineTo(px, py)
          else ctx.moveTo(px, py)
        } else if (t >= start && t <= Math.max(stop, 0.5)) {
          if (begun) ctx.lineTo(x, y)
          else ctx.moveTo(x, y)
          begun = true
        }
      })
      ctx.stroke()
    }
    ctx.restore()
    return this
  }

  // the side of the brush set down once: a leaf, a petal, a stone
  dab(x, y, long, wide, angle, color) {
    const { ctx } = this
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(-long / 2, this.rand(-0.1, 0.1) * wide)
    ctx.quadraticCurveTo(-long * 0.1, -wide * this.rand(0.5, 0.8), long / 2, this.rand(-0.2, 0.1) * wide)
    ctx.quadraticCurveTo(long * 0.05, wide * this.rand(0.5, 0.8), -long / 2, 0.1 * wide)
    ctx.fill()
    ctx.restore()
    return this
  }

  // a mass of leaves, dark at the foot and light where the sky reaches it
  leaves(x, y, rx, ry, [dark, mid, light], { n, size = 15, angle = -0.6, body = true } = {}) {
    if (body)
      this.flat(
        Array.from({ length: 26 }, (_, i) => {
          const a = (i / 26) * 6.2832
          const k = 0.78 + this.rand(0.2)
          return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]
        }),
        dark,
        { rough: 4, dry: 0.4, dir: angle }
      )
    const count = n || Math.round((rx * ry) / (size * 3.2))
    for (let i = 0; i < count; i++) {
      const a = this.rand(6.2832)
      const d = Math.sqrt(this.r()) * 1.04
      const [dx, dy] = [Math.cos(a) * d, Math.sin(a) * d]
      const lit = -dy * 0.6 - dx * 0.25 + this.rand(-0.55, 0.55)
      this.dab(x + dx * rx, y + dy * ry, size * this.rand(0.7, 1.3), size * this.rand(0.3, 0.55), angle + this.rand(-0.8, 0.8), lit > 0.32 ? light : lit > -0.25 ? mid : dark)
    }
    return this
  }

  // sky: broad strokes side to side, each band laid over the wet edge of the one above
  sky(stops, y1, { waves = 5 } = {}) {
    const bands = Math.max(stops.length + 3, Math.round(y1 / 38))
    this.rect(this.left - 10, -10, this.right - this.left + 20, y1 + 20, stops[stops.length - 1], { work: 0, dry: 0 })
    for (let i = 0; i < bands; i++) {
      const t = (i / (bands - 1)) * (stops.length - 1)
      const k = Math.min(stops.length - 2, Math.floor(t))
      const color = mix(stops[k], stops[k + 1], t - k)
      const [a, b] = [(i / bands) * y1 - 6, ((i + 1) / bands) * y1 + 12]
      const lean = this.rand(-0.004, 0.004)
      const edge = (y, sign) =>
        Array.from({ length: 18 }, (_, n) => {
          const x = this.left - 20 + ((this.right - this.left + 40) * n) / 17
          return [x, y + x * lean + Math.sin(n * 0.9 + i * 1.7) * waves * sign]
        })
      this.flat([...edge(i ? a : -20, 1), ...edge(b, -1).reverse()], color, { rough: 2.4, work: 0.55, width: 20 })
      // where the brush ran dry the band below shows through
      for (let n = 0; n < 7; n++) {
        const x = this.rand(this.left, this.right)
        const len = this.rand(60, 260)
        const y = b + this.rand(-10, 5)
        this.pull([[x, y], [x + len, y + len * lean]], this.rand(2, 7), color, { dry: 2.4 })
      }
    }
    return this
  }

  // light on a surface: a few flat steps, not a blur
  pool(x, y, rx, ry, color, { steps = 3, alpha = 0.16 } = {}) {
    for (let i = steps; i > 0; i--) this.oval(x, y, (rx * i) / steps, (ry * i) / steps, color, { alpha, work: 0, rough: 3, dry: 0 })
    return this
  }

  finish() {
    const { ctx } = this
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = ctx.createPattern(grain(), 'repeat')
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.restore()
  }
}

/* ---------- strips: one swipe of a flat brush, for the box, the name tag and the questions ---------- */

// An outline in a w x h box. The top and bottom are nearly straight; the two ends are ragged where hairs lift.
export function strip(w, h, seed, { rag = 9, wave = 1.4, hair = 5 } = {}) {
  const r = random(seed)
  const f = (n) => Math.round(n * 10) / 10
  const rows = Math.max(3, Math.round(h / hair))
  const cols = Math.max(4, Math.round(w / 60))
  const top = Array.from({ length: cols + 1 }, (_, i) => [rag + ((w - rag * 2) * i) / cols, r() * wave])
  const foot = Array.from({ length: cols + 1 }, (_, i) => [w - rag - ((w - rag * 2) * i) / cols, h - r() * wave])
  const end = (right) =>
    Array.from({ length: rows }, (_, i) => {
      const inset = r() ** 1.8 * rag
      const y0 = (i / rows) * h
      const y1 = ((i + 0.8) / rows) * h
      const x = right ? w - inset : inset
      return right ? [[x, y0 + 0.4], [x - r() * 2, y1]] : [[x, h - y0 - 0.4], [x + r() * 2, h - y1]]
    }).flat()
  return `M${[...top, ...end(true), ...foot, ...end(false)].map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`
}
