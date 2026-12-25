// The moving parts: a ball, two flippers, a plunger. No React in here.
//
// The ball is always in one of six states:
//   lane    resting on the plunger
//   path    following a line worked out beforehand, at the speed gravity would give it
//   free    rolling by itself: gravity, bounces, kicks, on a fixed timestep
//   cradle  resting on a raised flipper
//   held    kept by a target's magnet while its story is open
//   sunk    under the apron, on its way back to the lane
import { ARCH, BALL, cubic, FLIP, H, LANE, MID, plungePath, W } from './table'

const STEP = 1 / 480
const G = 820 // down the slope, in table units per second squared
const TOP = 1500 // the ball never goes faster than this
export const HOLD = 220 // a press longer than this, in ms, is a hold and not a flip
const SIDES = ['left', 'right']

export class Engine {
  // `on` is how the page hears about things; `still` puts the ball in place instead of moving it
  constructor({ layout, nodes, on, still }) {
    Object.assign(this, { t: layout, nodes, on, still })
    this.scale = 1
    this.mode = 'lane'
    this.p = [LANE.x, LANE.rest]
    this.v = [0, 0]
    this.live = false // true once the visitor has struck the ball: only then does a hit open a story
    this.side = null
    this.at = null // the target whose magnet holds the ball
    this.down = new Set() // drop targets lying flat
    this.flip = Object.fromEntries(SIDES.map((s) => [s, { a: FLIP.rest, w: 0, pressed: 0, auto: false, up: false }]))
    this.band = [0.35, 0.5, 0.79] // the line engraved round the ball, by the axis it runs about
    this.lift = 0
    this.timers = []
    this.clock = 0
    this.left = 0
    this.slow = 0
    this.awake = true
    this.byId = new Map(layout.targets.map((x) => [x.id, x]))
    this.tick = this.tick.bind(this)
    this.draw()
  }

  // ---------------------------------------------------------------- running

  wake() {
    if (this.frame || this.dead || !this.awake) return
    this.last = 0
    this.frame = requestAnimationFrame(this.tick)
  }
  setAwake(v) {
    this.awake = v
    if (v) this.wake()
    else {
      cancelAnimationFrame(this.frame)
      this.frame = 0
    }
  }
  destroy() {
    this.dead = true
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }
  after(seconds, fn, key) {
    if (key) this.drop(key)
    this.timers.push({ at: this.clock + seconds, fn, key })
    this.wake()
  }
  drop(key) {
    this.timers = this.timers.filter((x) => x.key !== key)
  }

  tick(now) {
    this.frame = 0
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60
    this.last = now
    this.clock += dt
    for (const x of this.timers.filter((x) => x.at <= this.clock)) {
      this.timers.splice(this.timers.indexOf(x), 1)
      x.fn()
    }
    if (this.mode === 'path') this.follow(dt)
    this.left += dt
    while (this.left >= STEP) {
      this.left -= STEP
      this.turnFlippers(STEP)
      if (this.mode === 'free') this.step(STEP)
    }
    if (this.mode === 'free') this.watch(dt)
    this.draw()
    const moving = SIDES.some((s) => this.flip[s].w)
    if (this.mode === 'path' || this.mode === 'free' || moving || this.timers.length) {
      if (!this.dead && this.awake && !this.frame) this.frame = requestAnimationFrame(this.tick)
    }
  }

  draw() {
    const k = this.scale
    const { ball, band, left, right } = this.nodes
    if (!ball) return
    const z = 1 + this.lift * 0.32
    ball.style.transform = `translate3d(${this.p[0] * k}px, ${this.p[1] * k}px, 0) scale(${z})`
    left.style.transform = `rotate(${this.flip.left.a}rad)`
    right.style.transform = `rotate(${-this.flip.right.a}rad)`
    band.setAttribute('d', this.bandPath())
  }

  // the visible half of the engraved line, a great circle seen from above
  bandPath() {
    const [x, y, z] = this.band
    const l = Math.hypot(x, y) || 1
    const u = [-y / l, x / l, 0]
    const w = [-(z * u[1]), z * u[0], x * u[1] - y * u[0]]
    let d = ''
    let pen = false
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * Math.PI * 2 + (w[2] >= 0 ? 0 : Math.PI)
      const pz = Math.sin(a) * w[2]
      if (pz < -0.001) {
        pen = false
        continue
      }
      const px = Math.cos(a) * u[0] + Math.sin(a) * w[0]
      const py = Math.cos(a) * u[1] + Math.sin(a) * w[1]
      d += `${pen ? 'L' : 'M'}${(px * 10.4).toFixed(2)} ${(py * 10.4).toFixed(2)}`
      pen = true
    }
    return d || 'M0 0'
  }
  roll(dx, dy) {
    const d = Math.hypot(dx, dy)
    if (d < 0.001) return
    const a = d / BALL
    const [kx, ky] = [-dy / d, dx / d]
    const [x, y, z] = this.band
    const c = Math.cos(a)
    const s = Math.sin(a)
    const dot = (kx * x + ky * y) * (1 - c)
    this.band = [x * c + ky * z * s + kx * dot, y * c - kx * z * s + ky * dot, z * c + (kx * y - ky * x) * s]
  }

  // ---------------------------------------------------------------- the visitor's hands

  press(side) {
    const f = this.flip[side]
    if (f.pressed) return
    f.pressed = performance.now() || 1
    f.held = false
    f.void = false
    this.wake()
  }
  // the press has lasted: this is a hold
  hold(side) {
    const f = this.flip[side]
    if (!f.pressed || f.void) return
    f.held = true
    this.want = side
    this.shootNext = false
    this.wake()
    if (this.mode === 'cradle') {
      if (this.side === side) this.aim()
      else {
        this.flip[this.side].auto = false
        this.catchOn(side)
      }
    } else if (this.mode === 'held') {
      this.on.leave()
      this.catchOn(side)
    } else if (this.mode === 'lane') this.plunge()
  }
  release(side) {
    const f = this.flip[side]
    if (!f.pressed) return
    const { held } = f
    f.pressed = 0
    this.wake()
    if (f.void) return
    if (held) {
      if (this.mode === 'cradle' && this.side === side) this.shoot()
      else if (this.want === side) this.shootNext = true // still on its way: it goes as soon as it lands
    } else if (this.mode === 'cradle') this.shoot()
    else if (this.mode === 'lane') this.plunge()
  }
  // the key turned out to be part of something else, Shift with Tab for one
  cancel(side) {
    const f = this.flip[side]
    if (!f.pressed) return
    f.void = true
    f.pressed = 0
    if (this.want === side) this.want = null
    this.on.unaim()
    this.wake()
  }

  // ---------------------------------------------------------------- what the ball is sent to do

  aim() {
    const id = this.on.next()
    this.on.aim(id, id ? this.shotLine(this.byId.get(id), this.p) : null)
  }

  // the ball rolls out along the lowered flipper, the flipper snaps up, and off it goes
  shoot(id = this.on.next()) {
    const { side } = this
    this.want = null
    this.shootNext = false
    const f = this.flip[side]
    f.auto = false
    this.live = true
    if (this.still) return id ? this.send(id) : this.catchOn(side)
    const sign = side === 'left' ? 1 : -1
    const along = 34
    const from = [
      FLIP.x[side] + sign * along * Math.cos(FLIP.rest) + sign * 20 * Math.sin(FLIP.rest),
      FLIP.y + along * Math.sin(FLIP.rest) - 20 * Math.cos(FLIP.rest),
    ]
    this.path([this.p, from], {
      time: 0.13,
      end: () => {
        this.kickFlipper(side)
        if (id) return this.send(id)
        // everything is lit: a free shot, up the middle
        this.free([sign * (60 + 120 * Math.random()), -1120 - 160 * Math.random()])
      },
    })
  }
  kickFlipper(side) {
    const f = this.flip[side]
    f.auto = true
    this.after(0.16, () => {
      if (!(this.mode === 'cradle' && this.side === side)) f.auto = false
    })
  }

  // to a target, from wherever the ball is
  go(id) {
    if (this.mode === 'cradle') this.shoot(id)
    else this.send(id)
  }
  send(id) {
    const t = this.byId.get(id)
    if (!t) return
    this.want = null
    this.shootNext = false
    if (this.mode === 'held' && this.at === id) return this.arrive(t)
    this.on.flying(id)
    if (this.still) {
      this.p = [...this.magnet(t, this.p)]
      return this.arrive(t)
    }
    // from the lane it has to go round by the arch first
    let lead = []
    if (this.plunging && this.mode === 'path') lead = this.way.pts.slice(this.way.i + 1)
    else if (['lane', 'wait', 'sunk'].includes(this.mode) || (this.p[0] > LANE.wall && this.p[1] > 330)) {
      lead = plungePath(this.t)
      if (this.p[1] > H) this.p = [LANE.x, H]
      this.pull()
    }
    const line = this.shotLine(t, lead.length ? lead[lead.length - 1] : this.p)
    this.plunging = false
    this.path([this.p, ...lead, ...line], { shot: true, lift: lead.length ? 0 : line.lift, end: () => this.arrive(t) })
  }

  // where a target's magnet holds the ball; a bumper holds it on the side it was struck
  magnet(t, from) {
    if (t.magnet) return t.magnet
    const d = Math.hypot(from[0] - t.x, from[1] - t.y) || 1
    let a = Math.atan2(from[1] - t.y, from[0] - t.x)
    // keep it off the neighbours: try the nearest angles until one is clear
    for (let i = 0; i < 14; i++) {
      const b = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.24
      const p = [t.x + Math.cos(b) * (t.r + BALL + 2), t.y + Math.sin(b) * (t.r + BALL + 2)]
      if (d < 1 || this.clear(p, t.id) > 2) return p
    }
    return [t.x + Math.cos(a) * (t.r + BALL + 2), t.y + Math.sin(a) * (t.r + BALL + 2)]
  }

  shotLine(t, from) {
    if (t.kind === 'loop') {
      const l = this.t.loop
      const up = this.solve(from, [l.in, l.mouth + 6], [0, -1], t.id)
      const round = Array.from({ length: 13 }, (_, i) => {
        const a = Math.PI + (i / 12) * Math.PI
        return [l.x + 26 * Math.cos(a), l.y + 26 * Math.sin(a)]
      })
      const line = [...up, ...round, this.byId.get(t.id).magnet]
      line.lift = up.lift
      return line
    }
    if (t.magnet) return this.solve(from, t.magnet, unit(t.from), t.id)
    // a bumper can be struck on any side: take the one that is easiest to reach
    const [mx, my] = this.magnet(t, from)
    const face = Math.atan2(my - t.y, mx - t.x)
    let best = null
    for (const turn of [0, 0.7, -0.7, 1.4, -1.4]) {
      const c = [Math.cos(face + turn), Math.sin(face + turn)]
      const to = [t.x + c[0] * (t.r + BALL + 2), t.y + c[1] * (t.r + BALL + 2)]
      if (this.clear(to, t.id) < 1) continue
      const line = this.solve(from, to, [-c[0], -c[1]], t.id)
      line.cost += Math.abs(turn) * 4
      if (!best || line.cost < best.cost) best = line
      if (best.cost < 6) break
    }
    return best || this.solve(from, [mx, my], unit([t.x - mx, t.y - my]), t.id)
  }

  arrive(t) {
    this.mode = 'held'
    this.at = t.id
    this.live = false
    this.want = null
    this.shootNext = false
    this.v = [0, 0]
    this.lift = 0
    this.draw()
    this.on.arrive(t.id)
  }

  // the magnet lets go: the story was closed without a flipper being held
  letGo() {
    if (this.mode !== 'held') return
    const t = this.byId.get(this.at)
    this.at = null
    this.live = false
    if (this.still) return this.settle('right')
    const drop = t.drop || this.p
    this.path([this.p, drop], { time: 0.12, end: () => this.free([(MID - this.p[0]) * 0.25, 60]) })
  }

  catchOn(side) {
    this.at = null
    this.want = side
    if (this.still) return this.settle(side)
    const to = this.t.rest[side]
    const s = side === 'left' ? 1 : -1
    const line = this.solve(this.p, to, unit([-s * 0.75, 0.66]), null, true)
    this.path(line, { time: 0.34 + line.total / 1100, lift: line.lift, end: () => this.settle(side) })
    this.after(0.12, () => this.want === side && (this.flip[side].auto = true))
  }
  settle(side) {
    this.mode = 'cradle'
    this.side = side
    this.p = [...this.t.rest[side]]
    this.v = [0, 0]
    this.lift = 0
    this.live = false
    this.flip[side].auto = true
    SIDES.forEach((x) => x !== side && (this.flip[x].auto = false))
    this.draw()
    this.wake()
    if (this.shootNext) return this.shoot()
    if (this.flip[side].pressed && this.flip[side].held) return this.aim()
    this.on.rest()
  }

  pull() {
    const el = this.nodes.plunger
    if (!el?.animate) return
    el.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${22 * this.scale}px)`, offset: 0.72, easing: 'ease-in' }, { transform: 'translateY(0)' }], { duration: 420, easing: 'ease-out' })
  }
  plunge(opening) {
    if (this.mode !== 'lane') return
    if (this.still) return this.settle(this.want || 'right')
    this.pull()
    this.mode = 'wait'
    this.plunging = true
    this.after(0.3, () => {
      if (this.mode !== 'wait') return
      this.path(plungePath(this.t), {
        shot: true,
        // the name is spelled while the ball is on the arch
        step: opening ? (p) => this.on.spell(p[1] > ARCH.y + 40 ? 0 : (MID + 190 - p[0]) / 210) : null,
        end: () => {
          this.plunging = false
          if (opening) {
            this.on.spell(1)
            this.want ||= 'right'
          }
          this.free([(Math.random() - 0.5) * 30, 150])
        },
      })
    })
  }
  free(v) {
    this.mode = 'free'
    this.v = v
    this.since = this.clock
    this.lift = 0
    this.wake()
  }

  // ---------------------------------------------------------------- following a line

  path(pts, { time, shot, lift = 0, step, end }) {
    const cum = [0]
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    const high = Math.min(...pts.map((p) => p[1]))
    this.mode = 'path'
    this.way = { pts, cum, total: cum[cum.length - 1] || 0.001, s: 0, t: 0, time, shot, lift, step, end, high, i: 0 }
    this.wake()
  }
  follow(dt) {
    const w = this.way
    w.t += dt
    if (w.time) {
      const k = Math.min(1, w.t / w.time)
      w.s = w.total * (k < 0.5 ? 2 * k * k : 1 - (1 - k) * (1 - k) * 2)
    } else {
      // what is left of the ball's speed at this height, so it slows as it climbs
      const v = Math.sqrt(330 * 330 + 2 * G * Math.max(0, this.p[1] - w.high))
      w.s += Math.min(TOP, v) * dt
    }
    while (w.i < w.cum.length - 2 && w.cum[w.i + 1] < w.s) w.i++
    const done = w.s >= w.total - 0.01 || (w.time && w.t >= w.time)
    const k = done ? 1 : (w.s - w.cum[w.i]) / (w.cum[w.i + 1] - w.cum[w.i] || 1)
    const a = w.pts[done ? w.pts.length - 2 : w.i] || w.pts[0]
    const b = w.pts[done ? w.pts.length - 1 : w.i + 1]
    const p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
    this.roll(p[0] - this.p[0], p[1] - this.p[1])
    this.p = p
    this.lift = w.lift ? Math.sin(Math.min(1, w.s / w.total) * Math.PI) * w.lift : 0
    w.step?.(p)
    if (done) w.end?.()
  }

  // how much room there is round a ball at p: less than nothing means it touches
  clear(p, skip) {
    let best = p[1] < ARCH.y ? ARCH.r - Math.hypot(p[0] - ARCH.x, p[1] - ARCH.y) - BALL : Math.min(p[0] - 20, 480 - p[0]) - BALL
    for (const w of this.t.walls) {
      if (w.id === skip || (w.id && this.down.has(w.id))) continue
      const d = w.bx === undefined ? Math.hypot(p[0] - w.x, p[1] - w.y) : near(p, w).d
      best = Math.min(best, d - w.rad - BALL)
      if (best < -30) break
    }
    return best
  }

  // A curve from one place to another that touches nothing on the way. It tries a few hundred
  // and keeps the best; if even that one brushes something the ball hops over it.
  solve(from, to, dir, skip, falling) {
    const L = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
    const base = Math.atan2(to[1] - from[1], to[0] - from[0])
    let best = null
    for (const turn of [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.15, -1.15, 1.6, -1.6])
      for (const a of [0.25, 0.45, 0.7])
        for (const lean of [0, 0.4, -0.4, 0.75, -0.75])
          for (const b of [0.15, 0.32, 0.55]) {
            const d1 = [Math.cos(base + turn), Math.sin(base + turn)]
            if (!falling && from[1] > 780 && d1[1] > -0.25) continue
            const d2 = [dir[0] * Math.cos(lean) - dir[1] * Math.sin(lean), dir[0] * Math.sin(lean) + dir[1] * Math.cos(lean)]
            const c1 = [from[0] + d1[0] * a * L, from[1] + d1[1] * a * L]
            const c2 = [to[0] - d2[0] * b * L, to[1] - d2[1] * b * L]
            let cost = Math.abs(turn) * 5 + Math.abs(lean) * 5 + (a > 0.6 ? 3 : 0)
            let worst = 99
            const pts = cubic(from, c1, c2, to, 26)
            for (let i = 3; i < 25 && (!best || cost < best.cost); i++) {
              const room = this.clear(pts[i], skip)
              worst = Math.min(worst, room)
              if (room < 5) cost += (5 - room) * (5 - room)
            }
            if (!best || cost < best.cost) best = { cost, c1, c2, worst }
          }
    const line = cubic(from, best.c1, best.c2, to, 48)
    line.lift = best.worst < -1.5 ? 1 : 0
    line.cost = best.cost
    line.total = line.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0)
    return line
  }

  // ---------------------------------------------------------------- rolling free

  turnFlippers(dt) {
    for (const s of SIDES) {
      const f = this.flip[s]
      f.up = Boolean(f.pressed) || f.auto
      const goal = f.up ? FLIP.up : FLIP.rest
      const w = f.up ? -13.5 : 9
      if (f.a === goal) {
        f.w = 0
        continue
      }
      f.w = w
      f.a += w * dt
      if (w < 0 ? f.a <= goal : f.a >= goal) f.a = goal
    }
  }

  step(dt) {
    const { p, v } = this
    v[1] += G * dt
    const drag = 1 - 0.12 * dt
    v[0] *= drag
    v[1] *= drag
    const sp = Math.hypot(v[0], v[1])
    if (sp > TOP) {
      v[0] *= TOP / sp
      v[1] *= TOP / sp
    }
    p[0] += v[0] * dt
    p[1] += v[1] * dt
    this.roll(v[0] * dt, v[1] * dt)

    // the arch, from inside
    if (p[1] < ARCH.y) {
      const dx = p[0] - ARCH.x
      const dy = p[1] - ARCH.y
      const d = Math.hypot(dx, dy)
      if (d > ARCH.r - BALL) this.bounce([-dx / d, -dy / d], d - (ARCH.r - BALL), 0.3)
    } else if (p[0] < 20 + BALL) this.bounce([1, 0], 20 + BALL - p[0], 0.4)

    for (const w of this.t.walls) {
      if (w.id && this.down.has(w.id)) continue
      let n, d
      if (w.bx === undefined) {
        const dx = p[0] - w.x
        const dy = p[1] - w.y
        d = Math.hypot(dx, dy) || 0.001
        if (d >= w.rad + BALL) continue
        n = [dx / d, dy / d]
      } else {
        if (Math.min(w.ax, w.bx) - 16 > p[0] || Math.max(w.ax, w.bx) + 16 < p[0] || Math.min(w.ay, w.by) - 16 > p[1] || Math.max(w.ay, w.by) + 16 < p[1]) continue
        const q = near(p, w)
        d = q.d || 0.001
        if (d >= w.rad + BALL) continue
        n = [(p[0] - q.x) / d, (p[1] - q.y) / d]
      }
      const into = -(v[0] * n[0] + v[1] * n[1])
      if (w.mouth ? this.live && v[1] < -160 : w.id && this.byId.has(w.id) && into > 40)
        if (this.live && this.on.unread(w.id)) return this.capture(w.id)
      this.bounce(n, w.rad + BALL - d, w.e, w.kick && into > 24 ? w.kick : 0)
      if (w.id && into > 40) this.on.knock(w.id)
    }

    // the saucer and the lanes are flush with the table: the ball passes over them
    for (const t of this.t.targets) {
      if (t.kind !== 'saucer' && t.kind !== 'lane') continue
      const near = Math.hypot(p[0] - t.x, p[1] - t.y) < 14
      if (near && !t.under) {
        if (this.live && this.on.unread(t.id)) return this.capture(t.id)
        this.on.knock(t.id)
      }
      t.under = near
    }

    for (const s of SIDES) this.hitFlipper(s)
  }

  bounce(n, depth, e, kick = 0) {
    this.p[0] += n[0] * depth
    this.p[1] += n[1] * depth
    const vn = this.v[0] * n[0] + this.v[1] * n[1]
    if (vn < 0) {
      const back = (Math.abs(vn) < 30 ? 1 : 1 + e) * vn
      this.v[0] -= back * n[0]
      this.v[1] -= back * n[1]
    }
    if (kick) {
      const now = this.v[0] * n[0] + this.v[1] * n[1]
      const add = Math.max(0, kick - now)
      this.v[0] += n[0] * add
      this.v[1] += n[1] * add
    }
  }

  hitFlipper(s) {
    const f = this.flip[s]
    const sign = s === 'left' ? 1 : -1
    const px = FLIP.x[s]
    const ux = sign * Math.cos(f.a)
    const uy = Math.sin(f.a)
    const rx = this.p[0] - px
    const ry = this.p[1] - FLIP.y
    const l = Math.max(0, Math.min(FLIP.len, rx * ux + ry * uy))
    const cx = rx - ux * l
    const cy = ry - uy * l
    const d = Math.hypot(cx, cy) || 0.001
    const reach = 10.5 - (l / FLIP.len) * 4 + BALL
    if (d >= reach) return
    const n = [cx / d, cy / d]
    // the speed of the rubber where it touches
    const sx = f.w * l * -sign * Math.sin(f.a)
    const sy = f.w * l * Math.cos(f.a)
    this.v[0] -= sx
    this.v[1] -= sy
    this.bounce(n, reach - d, f.w ? 0.35 : 0.22)
    this.v[0] += sx
    this.v[1] += sy
    if (f.w < 0 && f.pressed) this.live = true
  }

  capture(id) {
    const t = this.byId.get(id)
    if (t.kind === 'loop') {
      const line = this.shotLine(t, this.p)
      this.on.flying(id)
      return this.path([this.p, ...line], { shot: true, end: () => this.arrive(t) })
    }
    this.path([[...this.p], this.magnet(t, this.p)], { time: 0.09, end: () => this.arrive(t) })
  }

  // once a frame while the ball is loose
  watch(dt) {
    const { p, v } = this
    const age = this.clock - this.since
    if (p[1] > 968 || p[0] < 0 || p[0] > W || p[1] < 100) return this.sink()
    if (this.want) {
      const f = this.flip[this.want]
      const asked = f.held && f.pressed
      // the opening ball gets a moment among the bumpers and no more
      if ((p[1] > (asked || this.shootNext ? 440 : 640) && v[1] > 0) || age > 1.1) return this.catchOn(this.want)
    }
    // a ball that has come to rest somewhere is helped on
    this.slow = Math.hypot(v[0], v[1]) < 14 ? this.slow + dt : 0
    if (this.slow > 0.9 || age > 40) {
      this.slow = 0
      this.catchOn(p[0] < MID ? 'left' : 'right')
    }
  }

  // nothing is ever lost: the drain leads back to the plunger
  sink() {
    this.mode = 'sunk'
    this.live = false
    this.p = [LANE.x, H + 30]
    this.after(0.45, () => {
      if (this.mode !== 'sunk') return
      this.path([[LANE.x, H + 30], [LANE.x, LANE.rest]], {
        time: 0.4,
        end: () => {
          this.mode = 'lane'
          this.on.lane()
          if (this.want || this.shootNext) this.plunge()
        },
      })
    })
  }
}

function near(p, w) {
  const dx = w.bx - w.ax
  const dy = w.by - w.ay
  const k = Math.max(0, Math.min(1, ((p[0] - w.ax) * dx + (p[1] - w.ay) * dy) / (dx * dx + dy * dy || 1)))
  const x = w.ax + dx * k
  const y = w.ay + dy * k
  return { x, y, d: Math.hypot(p[0] - x, p[1] - y) }
}

const unit = ([x, y]) => {
  const l = Math.hypot(x, y) || 1
  return [x / l, y / l]
}
