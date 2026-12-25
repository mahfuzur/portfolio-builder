// The follow spot: a lamp worked by hand from the back of the house. It draws the dark, the pool, the beam and its dust.
import { alpha, random } from './brush'
import { openingPath } from './building'

const K = 0.5 // everything here is soft, so half the pixels are enough

export class Spot {
  constructor(canvas, colors) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.colors = colors
    this.at = { x: 0, y: 0, rx: 60, ry: 60 }
    this.v = { x: 0, y: 0 }
    this.from = { x: 0, y: 0 }
    this.to = null
    this.queue = []
    this.night = 0 // how far the house lights have gone down
    this.on = 0 // how bright the lamp is
    this.wantNight = 0
    this.wantOn = 0
    this.lift = 0
    this.clock = 0
    this.slow = false
    this.jump = false
    const r = random(11)
    this.dust = Array.from({ length: 64 }, () => ({ t: r(), s: r() * 2 - 1, z: 0.4 + r(), d: (r() - 0.5) * 0.03, o: r() * 6.3 }))
  }
  resize(geo) {
    this.geo = geo
    this.canvas.width = Math.round(geo.w * K)
    this.canvas.height = Math.round(geo.h * K)
    this.edge = openingPath(geo.opening)
  }
  // go to a place by way of others: each is { x, y, rx, ry }, and all but the last are only passed
  go(points, slow = false) {
    if (this.jump || !this.to) {
      this.queue = []
      this.to = points[points.length - 1]
      this.at = { ...this.to }
      this.v = { x: 0, y: 0 }
      return
    }
    this.queue = points.slice()
    this.slow = slow
    this.next()
  }
  next() {
    this.to = this.queue.shift()
    this.from = { x: this.at.x, y: this.at.y }
    this.clock = 0
  }
  step(dt) {
    const { at, v, to } = this
    const near = (a, b, r) => a + (b - a) * (1 - Math.exp(-dt * r))
    this.night = near(this.night, this.wantNight, 2.6)
    this.on = near(this.on, this.wantOn, 5)
    if (!to) return
    this.clock += dt
    // a loose spring: there in half a second, a little past it, and back
    const w = this.slow ? 4.4 : 7.9
    const n = Math.max(1, Math.ceil(dt / 0.008))
    for (let i = 0; i < n; i++) {
      const h = dt / n
      for (const k of ['x', 'y']) {
        v[k] += (w * w * (to[k] - at[k]) - 2 * 0.58 * w * v[k]) * h
        at[k] += v[k] * h
      }
    }
    at.rx = near(at.rx, to.rx, 6)
    at.ry = near(at.ry, to.ry, 6)
    // the beam swings, so it travels a shallow arc
    const far = Math.abs(to.x - this.from.x)
    this.lift = Math.sin(Math.PI * Math.min(1, this.clock / 0.55)) * Math.min(far * 0.07, 40)
    if (this.queue.length && Math.hypot(to.x - at.x, to.y - at.y) < at.rx * (this.slow ? 0.42 : 0.5)) {
      const { lift } = this
      at.y -= lift
      this.next()
    }
  }
  get still() {
    const { at, v, to } = this
    return !this.queue.length && to && Math.abs(v.x) + Math.abs(v.y) < 1.5 && Math.abs(to.x - at.x) < 1 && Math.abs(this.night - this.wantNight) < 0.004 && Math.abs(this.on - this.wantOn) < 0.004
  }
  draw(time) {
    const { ctx, geo, at, colors, night, on } = this
    if (!geo) return
    const { w, h, opening, outer } = geo
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
    ctx.setTransform(K, 0, 0, K, 0, 0)
    ctx.fillStyle = alpha(colors.house, 0.4 * night)
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = alpha(colors.house, 0.7 * night)
    ctx.fill(this.edge)
    if (on < 0.01) return
    // the hand on the lamp is never perfectly still
    const sway = this.jump ? 0 : 1
    const x = at.x + Math.sin(time * 0.9) * 1.6 * sway
    const y = at.y - this.lift + Math.sin(time * 1.3 + 1) * 1.2 * sway
    const { rx, ry } = at
    const lamp = { x: outer.x + outer.w * (geo.rtl ? 0.1 : 0.9), y: -h * 0.12 }

    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1, ry / rx)
    ctx.globalCompositeOperation = 'destination-out'
    let g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * 1.14)
    g.addColorStop(0, `rgba(0,0,0,${on})`)
    g.addColorStop(0.74, `rgba(0,0,0,${on})`)
    g.addColorStop(0.86, `rgba(0,0,0,${on * 0.62})`)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g
    ctx.fillRect(-rx * 1.2, -rx * 1.2, rx * 2.4, rx * 2.4)
    ctx.globalCompositeOperation = 'source-over'
    g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * 1.05)
    g.addColorStop(0, alpha(colors.spot, 0.05 * on))
    g.addColorStop(0.8, alpha(colors.spot, 0.07 * on))
    g.addColorStop(1, alpha(colors.spot, 0))
    ctx.fillStyle = g
    ctx.fillRect(-rx * 1.2, -rx * 1.2, rx * 2.4, rx * 2.4)
    ctx.restore()

    // the cone, in three skins so that its edge stays soft
    const len = Math.hypot(x - lamp.x, y - lamp.y)
    const [ux, uy] = [(x - lamp.x) / len, (y - lamp.y) / len]
    const [nx, ny] = [-uy, ux]
    const wide = Math.hypot(nx * rx, ny * ry)
    const deep = Math.hypot(ux * rx, uy * ry)
    const end = len - deep * 0.55
    for (const k of [1, 0.86, 0.68]) {
      g = ctx.createLinearGradient(lamp.x, lamp.y, x, y)
      g.addColorStop(0, alpha(colors.spot, 0.11 * on * night))
      g.addColorStop(0.55, alpha(colors.spot, 0.05 * on * night))
      g.addColorStop(end / len, alpha(colors.spot, 0))
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(lamp.x + nx * 7, lamp.y + ny * 7)
      ctx.lineTo(lamp.x + ux * end + nx * wide * k, lamp.y + uy * end + ny * wide * k)
      ctx.lineTo(lamp.x + ux * end - nx * wide * k, lamp.y + uy * end - ny * wide * k)
      ctx.lineTo(lamp.x - nx * 7, lamp.y - ny * 7)
      ctx.fill()
    }
    for (const m of this.dust) {
      const t = (((m.t + time * m.d) % 1) + 1) % 1
      const s = m.s + Math.sin(time * 0.35 + m.o) * 0.12
      if (Math.abs(s) > 0.94) continue
      const half = 7 + (wide - 7) * t
      const a = (0.2 + 0.35 * Math.abs(Math.sin(time * 0.6 + m.o))) * (1 - t * 0.75) * on * night
      ctx.fillStyle = alpha(colors.spot, a)
      ctx.beginPath()
      ctx.arc(lamp.x + ux * end * t + nx * half * s, lamp.y + uy * end * t + ny * half * s, m.z * 1.5, 0, 7)
      ctx.fill()
    }
  }
}
