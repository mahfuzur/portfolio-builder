// The electron beam: a canvas that keeps one finished trace and lets a bright spot run over it. Behind the spot
// the phosphor fades, down to a level at which the whole trace can still be read.
const PERIOD = 540 // one sweep, in milliseconds
const FLOOR = 0.54
const OPEN = { line: 620, jump: 980, end: 2300 }

export class Beam {
  constructor(canvas, glow, onOpen) {
    this.canvas = canvas
    this.g = canvas.getContext('2d')
    this.glow = glow
    this.b = glow.getContext('2d')
    this.store = document.createElement('canvas')
    this.s = this.store.getContext('2d')
    this.onOpen = onOpen
    this.frame = 0
    this.running = false
    this.colour = '#6dfb9a'
    this.t0 = 0
    this.from = 0 // when the present signal starts to be drawn
    this.jolt = -1e9
    this.opening = 0
    this.name = null
    this.sig = null
  }
  size(w, h) {
    // never more than about three million points, whatever the screen
    const d = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3e6 / Math.max(1, w * h)))
    this.w = w
    this.h = h
    this.d = d
    for (const c of [this.canvas, this.store]) {
      c.width = Math.max(1, Math.round(w * d))
      c.height = Math.max(1, Math.round(h * d))
    }
    this.glow.width = Math.max(1, Math.round(w / 3))
    this.glow.height = Math.max(1, Math.round(h / 3))
  }
  set(sig, name) {
    this.sig = sig
    this.name = name
    this.store.dirty = true
    if (!this.running) this.once()
  }
  // a new channel: dark for one sweep, then drawn from the left edge
  blank() {
    const t = performance.now()
    this.opening = 0
    this.t0 = t
    this.from = t + PERIOD
  }
  open() {
    this.opening = this.t0 = this.from = performance.now()
  }
  shiver() {
    this.jolt = performance.now()
  }
  run(on) {
    if (on === this.running) return
    this.running = on
    if (on) this.frame = requestAnimationFrame(this.tick)
    else {
      cancelAnimationFrame(this.frame)
      if (this.opening) this.done()
      this.from = 0
      this.once()
    }
  }
  done() {
    this.opening = 0
    this.store.dirty = true
    this.onOpen?.()
  }
  end() {
    cancelAnimationFrame(this.frame)
    this.running = false
  }

  // the trace itself, at full brightness. `lift` is 0 while the screen shows a flat line and 1 when the signal stands.
  ink(lift) {
    const { s, d, sig } = this
    s.setTransform(1, 0, 0, 1, 0, 0)
    s.clearRect(0, 0, this.store.width, this.store.height)
    if (!sig) return
    s.setTransform(d, 0, 0, d, 0, 0)
    s.lineJoin = s.lineCap = 'round'
    s.strokeStyle = this.colour
    const thick = this.w < 560 ? 1.9 : 2.4
    const flat = sig.sine ? sig.sine.base : sig.base
    const ys = lift ? sig.ys.map((y, x) => flat + (y - flat) * lift(x)) : sig.ys
    const line = new Path2D()
    const fast = new Path2D() // where the beam jumps it leaves less light
    line.moveTo(0, ys[0])
    for (let x = 1; x < ys.length; x++) {
      if (Math.abs(ys[x] - ys[x - 1]) > 14) {
        fast.moveTo(x - 1, ys[x - 1])
        fast.lineTo(x, ys[x])
        line.moveTo(x, ys[x])
      } else line.lineTo(x, ys[x])
    }
    const pass = (path, width, alpha) => {
      s.lineWidth = width
      s.globalAlpha = alpha
      s.stroke(path)
    }
    pass(line, thick * 3.4, 0.13)
    pass(line, thick, 1)
    pass(fast, thick, 0.6)
    if (this.name) {
      const letters = new Path2D()
      const between = new Path2D()
      let last = null
      for (const st of this.name) {
        st.forEach(([x, y], i) => {
          const yy = lift ? flat + (y - flat) * lift(x) : y
          if (i) letters.lineTo(x, yy)
          else {
            letters.moveTo(x, yy)
            if (last) {
              between.moveTo(...last)
              between.lineTo(x, yy)
            }
          }
          last = [x, yy]
        })
      }
      const big = this.w < 560 ? 2.2 : 3.4
      pass(between, 1, 0.13)
      pass(letters, big * 3.2, 0.13)
      pass(letters, big, 1)
    }
    s.globalAlpha = 1
  }
  height(x, lift) {
    const { sig } = this
    const y = sig.ys[Math.min(sig.ys.length - 1, Math.max(0, Math.round(x)))]
    const flat = sig.sine ? sig.sine.base : sig.base
    return lift ? flat + (y - flat) * lift(x) : y
  }
  copyGlow() {
    const { b, glow } = this
    b.clearRect(0, 0, glow.width, glow.height)
    b.drawImage(this.canvas, 0, 0, glow.width, glow.height)
  }
  // no sweep: the whole trace, evenly lit
  once() {
    if (!this.sig || !this.w) return
    const { g, canvas } = this
    this.ink(null)
    this.store.dirty = false
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalCompositeOperation = 'source-over'
    g.clearRect(0, 0, canvas.width, canvas.height)
    g.drawImage(this.store, 0, 0)
    this.copyGlow()
  }
  tick = (t) => {
    this.frame = requestAnimationFrame(this.tick)
    if (!this.sig || !this.w) return
    const { g, canvas, w, d } = this
    let lift = null
    if (this.opening) {
      const age = t - this.opening
      if (age > OPEN.end) this.done()
      else {
        // a damped spring, let go a little later the further right it is
        lift = (x) => {
          const q = (age - OPEN.line - (x / w) * 420) / 1000
          return q <= 0 ? 0 : 1 - Math.exp(-6.2 * q) * Math.cos(15 * q)
        }
        this.store.dirty = true
      }
    }
    if (this.store.dirty) {
      this.ink(lift)
      this.store.dirty = false
    }
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalCompositeOperation = 'source-over'
    g.clearRect(0, 0, canvas.width, canvas.height)
    if (t < this.from) return this.copyGlow()

    const since = (t - this.from) / PERIOD
    const at = since % 1
    const first = since < 1 // nothing has been drawn ahead of the beam yet
    const late = t - this.jolt
    const shake = late < 260 ? Math.sin(late / 9) * 5 * Math.exp(-late / 70) : 0
    g.drawImage(this.store, shake * d, shake * d * 0.35)
    g.globalCompositeOperation = 'destination-in'
    const mask = g.createLinearGradient(0, 0, canvas.width, 0)
    const lit = (behind) => `rgba(0,0,0,${(FLOOR + (1 - FLOOR) * Math.exp(-behind * 3.4)).toFixed(3)})`
    for (let i = 0; i <= 5; i++) mask.addColorStop(Math.min(1, (at * i) / 5), lit(at - (at * i) / 5))
    const ahead = Math.min(1, at + 0.004)
    for (let i = 0; i <= 3; i++) mask.addColorStop(Math.min(1, ahead + ((1 - ahead) * i) / 3), first ? 'rgba(0,0,0,0)' : lit(1 + at - ahead - ((1 - ahead) * i) / 3))
    g.fillStyle = mask
    g.fillRect(0, 0, canvas.width, canvas.height)
    g.globalCompositeOperation = 'source-over'
    // the spot
    const x = at * w
    const y = this.height(x, lift)
    g.setTransform(d, 0, 0, d, 0, 0)
    g.fillStyle = this.colour
    for (const [r, a] of [[11, 0.12], [6.5, 0.3], [3.6, 1]]) {
      g.globalAlpha = a
      g.beginPath()
      g.arc(x, y, r, 0, 7)
      g.fill()
    }
    g.globalAlpha = 0.85
    g.fillStyle = '#fff'
    g.beginPath()
    g.arc(x, y, 1.8, 0, 7)
    g.fill()
    g.globalAlpha = 1
    this.copyGlow()
  }
}
