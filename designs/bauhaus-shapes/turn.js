// How a shape turns and moves. One body per shape; the page steps them all in one animation frame loop.
export const LOCK = 15 // degrees between the notches

// The notch nearest to `a`: a multiple of 15 degrees, or an angle where the lettering is level, which pulls from further off.
export function notch(a, levels) {
  let best = Math.round(a / LOCK) * LOCK
  let far = Math.abs(best - a)
  for (const l of levels) {
    const near = l + Math.round((a - l) / 360) * 360
    const off = Math.abs(near - a) * 0.6
    if (off <= far) {
      best = near
      far = off
    }
  }
  return best
}
export const isLevel = (a, levels) => levels.findIndex((l) => Math.abs((((a - l) % 360) + 540) % 360 - 180) < 0.01)

// While it is held a shape clings to level a little, so a hand can feel it.
export function cling(a, levels) {
  for (const l of levels) {
    const near = l + Math.round((a - l) / 360) * 360
    const off = a - near
    if (Math.abs(off) < 7) return near + off ** 3 / 49
  }
  return a
}

// The next angle beyond `a` in direction `dir` that is the same as `level` once round.
export function onward(a, level, dir) {
  let t = level + Math.round((a - level) / 360) * 360
  while ((t - a) * dir < 0.5) t += 360 * dir
  while ((t - a) * dir > 360.4) t -= 360 * dir
  return t
}

export class Body {
  constructor(home, mass) {
    this.home = home
    this.mass = mass
    this.a = home // angle now, and its speed in degrees a second
    this.v = 0
    this.to = home // the angle it is going to
    this.x = this.y = this.vx = this.vy = 0 // moved from its place, in pixels
    this.tx = this.ty = 0
    this.mode = 'rest' // rest, spring, coast, open (the first turn), held
    this.levels = []
  }
  turnTo(a) {
    this.to = a
    this.mode = 'spring'
  }
  fling(v) {
    this.v = Math.max(-1400, Math.min(1400, v))
    this.mode = 'coast'
  }
  opening(dir) {
    this.from = this.home - 360 * dir
    this.a = this.from
    this.t = 0
    this.span = 1.35 + this.mass * 0.42
    this.to = this.home
    this.mode = 'open'
  }
  settle() {
    this.a = this.to
    this.x = this.tx
    this.y = this.ty
    this.v = this.vx = this.vy = 0
    this.mode = 'rest'
  }
  // returns true while there is anything left to do
  step(dt) {
    if (this.mode === 'open') {
      this.t += dt
      const p = Math.min(1, this.t / this.span)
      this.a = this.from + (this.home - this.from) * (1 - (1 - p) ** 3.4)
      if (p === 1) this.mode = 'rest'
    } else if (this.mode === 'coast') {
      this.v *= Math.exp((-dt * 2.6) / this.mass)
      this.a += this.v * dt
      if (Math.abs(this.v) < 110) this.turnTo(notch(this.a + this.v * 0.09, this.levels))
    } else if (this.mode === 'spring') {
      // a little under-damped: the shape passes its notch by a hair and ticks back into it
      const w = 11.5 / Math.sqrt(this.mass)
      this.v += ((this.to - this.a) * w * w - 2 * 0.74 * w * this.v) * dt
      this.a += this.v * dt
      if (Math.abs(this.to - this.a) < 0.05 && Math.abs(this.v) < 2) {
        this.a = this.to
        this.v = 0
        this.mode = 'rest'
      }
    }
    let moving = false
    if (!this.carried) {
      for (const [p, v, t] of [['x', 'vx', 'tx'], ['y', 'vy', 'ty']]) {
        if (this[p] === this[t] && !this[v]) continue
        this[v] += ((this[t] - this[p]) * 170 - 24 * this[v]) * dt
        this[p] += this[v] * dt
        if (Math.abs(this[t] - this[p]) < 0.2 && Math.abs(this[v]) < 4) {
          this[p] = this[t]
          this[v] = 0
        } else moving = true
      }
    }
    return moving || this.mode === 'spring' || this.mode === 'coast' || this.mode === 'open'
  }
}
