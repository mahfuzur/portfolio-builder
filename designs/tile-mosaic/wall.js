// The tiles themselves, painted on canvas in bands of four rows. Only the tiles that are turning are painted
// again, and a band far from the window gives its memory back, so a wall of thousands stays light on a phone.
import { ARCS, UNSET } from './patterns'

const TURN = 400 // ms for one tile
const RING = 40 // ms from one ring to the next
const BAND = 4 // rows to a canvas

const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2)
const clamp = (k) => Math.min(1, Math.max(0, k))
// a steady number between 0 and 1 for a tile, so the wall is uneven in the same way every time
const chance = (x, y, n) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453
  return v - Math.floor(v)
}
const same = (a, b) => a[1] === b[1] && a[2] === b[2] && (a[0] === b[0] || a[1] === a[2])

export class Wall {
  constructor(el, colors) {
    this.el = el
    this.colors = colors
    this.cells = new Map()
    this.bands = []
    this.moving = new Set()
    this.sprites = new Map()
    this.hover = null
    this.frame = this.frame.bind(this)
    this.see = new IntersectionObserver(
      (list) => {
        for (const e of list) {
          const b = this.bands[+e.target.dataset.band]
          if (!b || b.el !== e.target || b.on === e.isIntersecting) continue
          b.on = e.isIntersecting
          if (b.on) this.paintBand(b)
          else b.el.width = b.el.height = 0
        }
      },
      { rootMargin: '600px 0px' }
    )
  }

  // false when the browser will not give us a canvas to draw on
  static works() {
    return Boolean(document.createElement('canvas').getContext?.('2d'))
  }

  size({ t, cols, rows, x0, y0, w }) {
    const d = Math.min(2.5, window.devicePixelRatio || 1)
    const fresh = t !== this.t || cols !== this.cols || x0 !== this.x0 || y0 !== this.y0 || d !== this.d || w !== this.w
    if (fresh) {
      this.cells.clear()
      this.moving.clear()
      this.sprites.clear()
      this.gap = Math.max(2, Math.round(t * 0.034))
      this.drop()
    }
    Object.assign(this, { t, cols, rows, x0, y0, d, w })
    const count = Math.ceil(rows / BAND)
    while (this.bands.length > count) {
      const b = this.bands.pop()
      this.see.unobserve(b.el)
      b.el.remove()
    }
    for (const k of this.cells.keys()) if (k >= rows * 100) this.cells.delete(k)
    while (this.bands.length < count) {
      const el = document.createElement('canvas')
      const i = this.bands.length
      el.dataset.band = i
      // a row more than the band holds would be cut off by the wall's own edge
      el.style.cssText = `position:absolute;left:${x0}px;top:${y0 + i * BAND * t}px;width:${cols * t}px;height:${BAND * t}px`
      el.width = el.height = 0
      this.el.append(el)
      const b = { el, i, on: y0 + i * BAND * t < window.innerHeight + window.scrollY + 600, c: el.getContext('2d') }
      this.bands.push(b)
      this.see.observe(el)
    }
    return fresh
  }

  cell(x, y) {
    return this.cells.get(y * 100 + x)
  }

  // Gives every tile its place in a new pattern. want(x, y) -> { tile, loose }.
  // The change starts at `from` (in tiles) and travels outward one ring at a time.
  // `keep` leaves the tiles a visitor has turned as they are: it is still the same section.
  set(want, { from, cut, keep }) {
    const now = performance.now()
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        const { tile, loose } = want(x, y)
        const key = y * 100 + x
        let c = this.cells.get(key)
        const isNew = !c
        if (isNew) this.cells.set(key, (c = { x, y, was: cut ? tile : UNSET, to: cut ? tile : UNSET, start: 0 }))
        c.loose = loose
        if (keep && loose && c.turned) continue
        c.turned = false
        const waiting = this.moving.has(c) && c.start > now
        if (cut || !this.near(y)) {
          c.was = c.to = tile
          this.moving.delete(c)
          continue
        }
        if (same(c.to, tile) && !waiting) {
          c.to = tile
          c.after = null
          continue
        }
        const ring = Math.round(Math.hypot(x + 0.5 - from[0], y + 0.5 - from[1]))
        let start = now + ring * RING
        if (this.moving.has(c) && !waiting) {
          // already on its way: it finishes that turn first
          start = Math.max(start, c.start + TURN)
          c.after = { tile, start }
          continue
        }
        c.after = null
        this.aim(c, tile, start)
      }
    }
    for (const b of this.bands) if (b.on) this.paintBand(b)
    this.run()
  }

  // whether a row is close enough to the window for its turning to be seen
  near(y) {
    const top = this.y0 + y * this.t - window.scrollY
    return top > -this.t && top < window.innerHeight + this.t
  }

  aim(c, tile, start) {
    if (!this.moving.has(c)) c.was = c.to
    c.to = tile
    c.start = start
    // a quarter turn either way, or a half turn; a tile already the right way round only changes glaze
    const turn = (((tile[0] - c.was[0]) % 4) + 4) % 4
    c.by = tile[1] === tile[2] ? 1 : turn === 3 ? -1 : turn
    this.moving.add(c)
  }

  // A visitor's own quarter turn. It stays until the section changes.
  turn(x, y, cut) {
    const c = this.cell(x, y)
    if (!c?.loose || this.moving.has(c)) return false
    const tile = [(c.to[0] + 1) % 4, c.to[1], c.to[2]]
    c.turned = true
    if (cut) {
      c.was = c.to = tile
      this.paint(c, 0)
    } else {
      this.aim(c, tile, performance.now())
      this.run()
    }
    return true
  }

  point(x, y) {
    const c = x === null ? null : this.cell(x, y)
    const next = c?.loose ? c : null
    if (next === this.hover) return
    const old = this.hover
    this.hover = next
    for (const h of [old, next]) if (h && !this.moving.has(h)) this.paint(h, 0)
  }

  run() {
    if (!this.raf && this.moving.size) this.raf = requestAnimationFrame(this.frame)
  }

  frame(now) {
    this.raf = 0
    for (const c of this.moving) {
      if (c.start > now) continue
      if (now - c.start >= TURN) {
        c.was = c.to
        this.moving.delete(c)
        if (c.after) {
          const { tile, start } = c.after
          c.after = null
          if (!same(c.to, tile)) this.aim(c, tile, Math.max(start, now))
          else c.to = tile
        }
      }
      this.paint(c, now)
    }
    this.run()
  }

  paintBand(b) {
    const W = Math.round(this.cols * this.t * this.d)
    const H = Math.round(BAND * this.t * this.d)
    if (b.el.width !== W || b.el.height !== H) {
      b.el.width = W
      b.el.height = H
    }
    b.c.fillStyle = this.colors.grout
    b.c.fillRect(0, 0, W, H)
    const now = performance.now()
    for (let y = b.i * BAND; y < Math.min(this.rows, (b.i + 1) * BAND); y++) for (let x = 0; x < this.cols; x++) this.paint(this.cell(x, y), now)
  }

  paint(c, now) {
    if (!c) return
    const b = this.bands[Math.floor(c.y / BAND)]
    if (!b?.on || !b.el.width) return
    const { t, d } = this
    const g = b.c
    const y = c.y - b.i * BAND
    const [l, r, u, e] = [c.x * t * d, (c.x + 1) * t * d, y * t * d, (y + 1) * t * d].map(Math.round)
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalAlpha = 1
    g.fillStyle = this.colors.grout
    g.fillRect(l, u, r - l, e - u)

    const tilt = (chance(c.x, c.y, 1) - 0.5) * 0.028 // under one degree, set by hand
    const k = this.moving.has(c) ? clamp((now - c.start) / TURN) : 1
    const cx = (l + r) / 2
    const cy = (u + e) / 2
    const lay = (sprite, angle, alpha) => {
      // small enough to turn inside its own square, so no neighbour is touched
      const fit = 1 / (Math.abs(Math.cos(angle)) + Math.abs(Math.sin(angle)))
      const a = angle + tilt
      g.setTransform(Math.cos(a) * fit, Math.sin(a) * fit, -Math.sin(a) * fit, Math.cos(a) * fit, cx, cy)
      g.globalAlpha = alpha
      g.drawImage(sprite, -sprite.width / 2, -sprite.height / 2)
    }
    const shade = Math.floor(chance(c.x, c.y, 2) * 6)
    if (k >= 1 || k <= 0) {
      const tile = k >= 1 ? c.to : c.was
      const lean = this.hover === c ? 0.13 : 0
      lay(this.sprite(tile), lean, 1)
      lay(this.shine(shade), lean, 1)
      return
    }
    const p = ease(k)
    const angle = (p * c.by * Math.PI) / 2
    if (!c.by) {
      // no turn to make: the tile dips and comes back up in its new glaze
      const s = 1 - 0.14 * Math.sin(p * Math.PI)
      for (const [tile, alpha] of [[c.was, 1], [c.to, p]]) {
        g.setTransform(s, 0, 0, s, cx, cy)
        g.globalAlpha = alpha
        const im = this.sprite(tile)
        g.drawImage(im, -im.width / 2, -im.height / 2)
      }
      return
    }
    const back = angle - (c.by * Math.PI) / 2
    lay(this.sprite(c.was), angle, 1)
    lay(this.sprite(c.to), back, clamp(p * 1.4 - 0.2))
    lay(this.shine(shade), k < 0.5 ? angle : back, Math.abs(1 - 2 * p))
  }

  canvas() {
    const s = Math.round(this.t * this.d)
    const el = document.createElement('canvas')
    el.width = el.height = s
    const c = el.getContext('2d')
    const edge = (this.gap * this.d) / 2
    return { el, c, s, edge, side: s - 2 * edge }
  }

  // one tile in its two glazes, drawn once and stamped many times
  sprite([turn, base, arc]) {
    const flat = base === arc
    const key = flat ? base : `${turn}${base}${arc}`
    if (this.sprites.has(key)) return this.sprites.get(key)
    const { el, c, s, edge, side } = this.canvas()
    const round = side * 0.02
    // the thin shadow a tile throws into the grout
    c.save()
    c.shadowColor = 'rgba(70, 55, 30, .55)'
    c.shadowBlur = edge * 0.9
    c.shadowOffsetY = edge * 0.45
    c.shadowOffsetX = edge * 0.2
    c.fillStyle = this.colors[base]
    c.beginPath()
    c.roundRect ? c.roundRect(edge, edge, side, side, round) : c.rect(edge, edge, side, side)
    c.fill()
    c.restore()
    c.save()
    c.clip()
    if (!flat) {
      c.translate(s / 2, s / 2)
      c.rotate((turn * Math.PI) / 2)
      c.translate(-side / 2, -side / 2)
      for (const [a, b] of ARCS) {
        c.beginPath()
        c.arc(0, 0, b * side, 0, Math.PI / 2)
        c.arc(0, 0, a * side, Math.PI / 2, 0, true)
        c.closePath()
        c.fillStyle = this.colors[arc]
        c.fill()
        // glaze gathers and darkens where it stops
        if (arc !== 'relief') {
          c.strokeStyle = 'rgba(28, 37, 48, .16)'
          c.lineWidth = Math.max(0.75, side * 0.012)
          c.stroke()
        }
      }
    }
    c.restore()
    // a darker rim all the way round
    const rim = side * 0.05
    for (const [x0, y0, x1, y1] of [
      [edge, 0, edge + rim, 0],
      [s - edge, 0, s - edge - rim, 0],
      [0, edge, 0, edge + rim],
      [0, s - edge, 0, s - edge - rim],
    ]) {
      const f = c.createLinearGradient(x0, y0, x1, y1)
      f.addColorStop(0, `rgba(40, 34, 24, ${base === 'plain' && (flat || arc === 'relief') ? 0.07 : 0.2})`)
      f.addColorStop(1, 'rgba(40, 34, 24, 0)')
      c.fillStyle = f
      c.fillRect(edge, edge, side, side)
    }
    this.sprites.set(key, el)
    return el
  }

  // the uneven light on a glaze: one highlight off centre, one thin patch, six kinds
  shine(n) {
    const key = `shine${n}`
    if (this.sprites.has(key)) return this.sprites.get(key)
    const { el, c, edge, side } = this.canvas()
    const at = (k) => edge + side * k
    const hx = at(0.2 + chance(n, 3, 5) * 0.3)
    const hy = at(0.16 + chance(n, 4, 5) * 0.26)
    const glow = c.createRadialGradient(hx, hy, 0, hx, hy, side * 0.62)
    glow.addColorStop(0, `rgba(255, 255, 255, ${0.2 + chance(n, 5, 5) * 0.12})`)
    glow.addColorStop(0.35, 'rgba(255, 255, 255, .07)')
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)')
    c.fillStyle = glow
    c.fillRect(edge, edge, side, side)
    const dx = at(0.6 + chance(n, 6, 5) * 0.3)
    const dy = at(0.65 + chance(n, 7, 5) * 0.3)
    const pool = c.createRadialGradient(dx, dy, 0, dx, dy, side * 0.6)
    pool.addColorStop(0, `rgba(30, 30, 40, ${0.04 + chance(n, 8, 5) * 0.06})`)
    pool.addColorStop(1, 'rgba(30, 30, 40, 0)')
    c.fillStyle = pool
    c.fillRect(edge, edge, side, side)
    this.sprites.set(key, el)
    return el
  }

  drop() {
    for (const b of this.bands) {
      this.see.unobserve(b.el)
      b.el.width = b.el.height = 0
      b.el.remove()
    }
    this.bands = []
  }

  end() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.see.disconnect()
    this.drop()
    this.sprites.clear()
    this.cells.clear()
  }
}
