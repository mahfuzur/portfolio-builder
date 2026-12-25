// Draws the print. The plane is cut into upright tiles, each its own canvas that scrolls with the page;
// only the tiles near the window exist. Dots are laid down once as a track grows, and then nothing is redrawn.
const TILE = 512
const TAU = Math.PI * 2
const slow = (p) => 1 - (1 - p) ** 2.2

export function hasCanvas() {
  try {
    return Boolean(document.createElement('canvas').getContext('2d'))
  } catch {
    return false
  }
}

// a small square of film grain, for the background of the plane
export function grain(color) {
  const c = document.createElement('canvas')
  c.width = c.height = 180
  const x = c.getContext('2d')
  x.fillStyle = color
  for (let i = 0; i < 9000; i++) {
    x.globalAlpha = Math.random() ** 3 * 0.085
    x.fillRect(Math.random() * 180, Math.random() * 180, 1, 1)
  }
  return c.toDataURL()
}

export class Film {
  constructor(host, colors) {
    this.host = host
    this.colors = colors
    this.tiles = new Map()
    this.items = []
    this.lit = null
    this.shown = new Set()
    this.running = new Set()
    this.frame = 0
    this.density = Math.min(2, window.devicePixelRatio || 1)
  }

  scene({ items, crosses, width, height }, rtl) {
    this.stop()
    this.width = width
    this.height = height
    this.crosses = rtl ? crosses.map(([x, y]) => [width - x, y]) : crosses
    this.items = items.map((it) => {
      const dots = new Float32Array(it.dots.length)
      let l = Infinity
      let r = -Infinity
      for (let i = 0; i < dots.length; i += 3) {
        const x = it.x + it.dots[i]
        dots[i] = rtl ? width - x : x
        dots[i + 1] = it.y + it.dots[i + 1]
        dots[i + 2] = it.dots[i + 2]
        l = Math.min(l, dots[i])
        r = Math.max(r, dots[i])
      }
      return { ...it, dots, count: dots.length / 3, done: 0, l: l - 3, r: r + 3 }
    })
    for (const it of this.items) if (this.isOn(it)) it.done = it.count
    for (const t of this.tiles.values()) t.el.remove()
    this.tiles.clear()
  }

  isOn(it) {
    return it.on || (it.kind === 'beam' && this.beamed) || (it.ev !== undefined && (this.shown.has(it.ev) || this.shown.has(it.also))) || (this.lit && it.kind === this.lit)
  }

  // make the tiles for the part of the plane between two x, and let go of those far from it
  view(x0, x1) {
    if (!this.width) return
    const a = Math.max(0, Math.floor((x0 - 260) / TILE))
    const b = Math.min(Math.ceil(this.width / TILE) - 1, Math.floor((x1 + 260) / TILE))
    for (const [k, t] of this.tiles)
      if (k < a - 1 || k > b + 1) {
        t.el.width = 0
        t.el.remove()
        this.tiles.delete(k)
      }
    for (let k = a; k <= b; k++) {
      if (this.tiles.has(k)) continue
      const el = document.createElement('canvas')
      const w = Math.min(TILE, this.width - k * TILE)
      el.width = Math.round(w * this.density)
      el.height = Math.round(this.height * this.density)
      el.style.cssText = `position:absolute;top:0;left:${k * TILE}px;width:${w}px;height:${this.height}px`
      const t = { el, x: k * TILE, w, ctx: el.getContext('2d') }
      this.tiles.set(k, t)
      this.paint(t)
      this.host.append(el)
    }
  }

  paint(t) {
    const { ctx } = t
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, t.el.width, t.el.height)
    ctx.setTransform(this.density, 0, 0, this.density, -t.x * this.density, 0)
    ctx.strokeStyle = this.colors.cream
    ctx.lineWidth = 1
    ctx.globalAlpha = 0.5
    ctx.beginPath()
    for (const [x, y] of this.crosses) {
      if (x < t.x - 10 || x > t.x + t.w + 10) continue
      ctx.moveTo(x - 7, y + 0.5)
      ctx.lineTo(x + 8, y + 0.5)
      ctx.moveTo(x + 0.5, y - 7)
      ctx.lineTo(x + 0.5, y + 8)
    }
    ctx.stroke()
    for (const it of this.items) this.lay(t, it, 0, it.done)
  }

  lay(t, it, from, to) {
    if (to <= from || it.r < t.x || it.l > t.x + t.w) return
    const { ctx } = t
    const quiet = it.kind === 'stray' || it.kind === 'dust' || it.kind === 'faint'
    const lit = this.lit && it.kind === this.lit
    ctx.fillStyle = quiet ? this.colors.faint : this.colors.cream
    ctx.globalAlpha = it.kind === 'dust' ? 0.75 : it.kind === 'stray' ? it.tone || 0.6 : it.kind === 'faint' ? 0.95 : it.kind === 'study' ? 0.8 : 0.95
    if (this.lit && !lit) ctx.globalAlpha *= it.kind === 'beam' || it.kind === 'knot' ? 0.55 : 0.34
    const grow = lit ? 1.5 : 1
    ctx.beginPath()
    const { dots } = it
    for (let i = from * 3; i < to * 3; i += 3) {
      const x = dots[i]
      if (x < t.x - 4 || x > t.x + t.w + 4) continue
      const r = dots[i + 2] * grow
      ctx.moveTo(x + r, dots[i + 1])
      ctx.arc(x, dots[i + 1], r, 0, TAU)
    }
    ctx.fill()
  }

  repaint() {
    for (const t of this.tiles.values()) this.paint(t)
  }

  // the beam crosses the first `reach` pixels in `ms`, then the rest of it is simply there
  cross(ms, reach, rtl) {
    const beam = this.items.find((it) => it.kind === 'beam')
    if (!beam) return
    this.beamed = true
    if (!ms) {
      beam.done = beam.count
      return this.repaint()
    }
    beam.until = Math.min(beam.count, Math.ceil((beam.count * reach) / this.width))
    this.run([{ it: beam, dur: ms, flat: true }], rtl)
  }

  // `shown` is every event whose tracks are on the film. New ones grow, unless `still`.
  show(shown, still) {
    const before = this.shown
    this.shown = new Set(shown)
    const fresh = this.items.filter((it) => it.ev !== undefined && it.done < it.count && this.isOn(it) && ![...this.running].some((r) => r.it === it))
    const gone = [...before].some((e) => !this.shown.has(e))
    if (gone) {
      for (const it of this.items) if (it.ev !== undefined && !this.isOn(it)) it.done = 0
      this.repaint()
    }
    if (!fresh.length) return
    if (still) {
      for (const it of fresh) it.done = it.count
      this.repaint()
    } else this.run(fresh.map((it) => ({ it, dur: it.dur })))
  }

  light(kind) {
    if (kind === this.lit) return
    this.lit = kind
    for (const it of this.items) {
      if (it.ev === undefined) continue
      if ([...this.running].some((r) => r.it === it)) continue
      it.done = this.isOn(it) ? it.count : 0
    }
    this.repaint()
  }

  run(jobs) {
    const now = performance.now()
    for (const j of jobs) this.running.add({ ...j, t0: now })
    if (!this.frame) this.frame = requestAnimationFrame(this.tick)
  }

  // one frame of growth: new dots go straight onto the tiles, the moving points onto a canvas of their own
  tick = (now) => {
    this.frame = 0
    const points = []
    for (const r of this.running) {
      const { it } = r
      const p = Math.min(1, Math.max(0, (now - r.t0) / r.dur))
      const goal = it.until || it.count
      const to = Math.max(it.done, Math.round((r.flat ? p : slow(p)) * goal))
      for (const t of this.tiles.values()) this.lay(t, it, it.done, to)
      it.done = to
      if (p >= 1) {
        if (it.until) {
          for (const t of this.tiles.values()) this.lay(t, it, it.done, it.count)
          it.done = it.count
          it.until = 0
        }
        this.running.delete(r)
      } else if (to) points.push(it.dots[to * 3 - 3], it.dots[to * 3 - 2])
    }
    if (points.length) {
      if (!this.heads) {
        this.heads = document.createElement('canvas')
        this.heads.style.cssText = 'position:absolute;top:0;pointer-events:none'
        this.host.append(this.heads)
      }
      const c = this.heads
      const x = c.getContext('2d')
      let l = Infinity
      let r = 0
      for (let i = 0; i < points.length; i += 2) {
        l = Math.min(l, points[i])
        r = Math.max(r, points[i])
      }
      l = Math.max(0, Math.floor(l - 8))
      const w = Math.min(1400, r - l + 16, this.width - l)
      c.width = Math.round(w * this.density)
      c.height = Math.round(this.height * this.density)
      c.style.left = `${l}px`
      c.style.width = `${w}px`
      c.style.height = `${this.height}px`
      x.setTransform(this.density, 0, 0, this.density, -l * this.density, 0)
      x.fillStyle = this.colors.cream
      x.beginPath()
      for (let i = 0; i < points.length; i += 2) {
        x.moveTo(points[i] + 2.6, points[i + 1])
        x.arc(points[i], points[i + 1], 2.6, 0, TAU)
      }
      x.fill()
    } else {
      this.heads?.remove()
      this.heads = null
    }
    if (this.running.size) this.frame = requestAnimationFrame(this.tick)
  }

  stop() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.running.clear()
    this.heads?.remove()
    this.heads = null
  }

  destroy() {
    this.stop()
    for (const t of this.tiles.values()) {
      t.el.width = 0
      t.el.remove()
    }
    this.tiles.clear()
  }
}
