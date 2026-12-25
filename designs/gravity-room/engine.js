// Weight. A small rigid-body engine for flat convex blocks in one room: gravity, friction, stacking, a hand
// that lifts, and a ledge that holds one block. It knows nothing about the page: sizes go in, positions come
// out, and whoever owns it calls step(). When everything lies still, step() says so and the caller stops.
// Distances are pixels, y points down.

export const DT = 1 / 120
const SUB = 3 // solver passes inside one step
const H = DT / SUB
const GRAVITY = 2700
const FASTEST = 3600
const SPIN = 14
const FRICTION = 0.62
const REBOUND = 0.07 // things land with a thud
const NEAR = 2 // contacts are found this far ahead
const CALM = 9
const CALM_SPIN = 0.07
const CALM_FOR = 0.28
const DEADLINE = 4 // seconds after the last touch from outside when a restless heap is told to lie still

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

// how stiff a touching pair is: soft enough to settle, never springy
const soft = (hertz, zeta) => {
  const o = 2 * Math.PI * hertz
  const a = 2 * zeta + H * o
  const c = H * o * a
  return { rate: o / a, mass: c / (1 + c), leak: 1 / (1 + c) }
}
const PAIR = soft(30, 10)
const WALL = soft(60, 10)

const outline = (w, h, cut) => {
  const x = w / 2
  const y = h / 2
  if (!cut) return [[-x, -y], [x, -y], [x, y], [-x, y]]
  return [[-x + cut, -y], [x - cut, -y], [x, -y + cut], [x, y - cut], [x - cut, y], [-x + cut, y], [-x, y - cut], [-x, -y + cut]]
}

class Body {
  constructor(o) {
    Object.assign(this, { x: 0, y: 0, a: 0, vx: 0, vy: 0, spin: 0, mode: 'free', ghost: false, armed: false, turn: 0, down: 0, held: false, age: 0, calm: 0, scale: 1 }, o)
    this.shape(o.width, o.height, o.mass, o.cut)
  }

  shape(width, height, mass, cut = 0) {
    this.width = width
    this.height = height
    this.square = Math.abs(width - height) < 1
    this.pts = outline(width, height, cut)
    this.m = mass
    this.im = 1 / mass
    this.ii = 12 / (mass * (width * width + height * height))
    this.reach = Math.hypot(width, height) / 2
    const n = this.pts.length
    this.wx = new Float64Array(n)
    this.wy = new Float64Array(n)
    this.nx = new Float64Array(n)
    this.ny = new Float64Array(n)
    this.world()
  }

  // corners and faces where they are now
  world() {
    const c = Math.cos(this.a)
    const s = Math.sin(this.a)
    const n = this.pts.length
    let x0 = Infinity
    let y0 = Infinity
    let x1 = -Infinity
    let y1 = -Infinity
    for (let i = 0; i < n; i++) {
      const [px, py] = this.pts[i]
      const x = (this.wx[i] = this.x + px * c - py * s)
      const y = (this.wy[i] = this.y + px * s + py * c)
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const ex = this.wx[j] - this.wx[i]
      const ey = this.wy[j] - this.wy[i]
      const l = Math.hypot(ex, ey) || 1
      this.nx[i] = ey / l
      this.ny[i] = -ex / l
    }
    this.x0 = x0
    this.y0 = y0
    this.x1 = x1
    this.y1 = y1
  }
}

// the face of a that keeps b furthest away
function widest(a, b) {
  let best = -Infinity
  let face = 0
  for (let i = 0; i < a.wx.length; i++) {
    let low = Infinity
    for (let j = 0; j < b.wx.length; j++) {
      const d = (b.wx[j] - a.wx[i]) * a.nx[i] + (b.wy[j] - a.wy[i]) * a.ny[i]
      if (d < low) low = d
    }
    if (low > best) {
      best = low
      face = i
    }
  }
  return [best, face]
}

// up to two touch points; the normal points from a to b
function touch(a, b, margin) {
  const [da, fa] = widest(a, b)
  if (da > margin) return null
  const [db, fb] = widest(b, a)
  if (db > margin) return null
  const flip = db > da + 0.1
  const ref = flip ? b : a
  const inc = flip ? a : b
  const f = flip ? fb : fa
  const nx = ref.nx[f]
  const ny = ref.ny[f]
  let e = 0
  let low = Infinity
  for (let i = 0; i < inc.nx.length; i++) {
    const d = inc.nx[i] * nx + inc.ny[i] * ny
    if (d < low) {
      low = d
      e = i
    }
  }
  const f2 = (f + 1) % ref.wx.length
  const e2 = (e + 1) % inc.wx.length
  const tx = -ny
  const ty = nx
  const from = ref.wx[f] * tx + ref.wy[f] * ty
  const to = ref.wx[f2] * tx + ref.wy[f2] * ty
  const lo = Math.min(from, to)
  const hi = Math.max(from, to)
  const at = (i) => [inc.wx[i], inc.wy[i], inc.wx[i] * tx + inc.wy[i] * ty]
  const P = at(e)
  const Q = at(e2)
  if (Math.max(P[2], Q[2]) < lo - 0.01 || Math.min(P[2], Q[2]) > hi + 0.01) return null
  const cut = (p, q) => {
    const t = clamp(p[2], lo, hi)
    if (t === p[2] || p[2] === q[2]) return p
    const k = (t - p[2]) / (q[2] - p[2])
    return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, t]
  }
  const points = []
  for (const [p, id] of [[cut(P, Q), 0], [cut(Q, P), 1]]) {
    const sep = (p[0] - ref.wx[f]) * nx + (p[1] - ref.wy[f]) * ny
    if (sep < margin) points.push({ x: p[0] - (nx * sep) / 2, y: p[1] - (ny * sep) / 2, sep, id: (flip ? 4096 : 0) + f * 64 + e * 2 + id })
  }
  return points.length ? { nx: flip ? -nx : nx, ny: flip ? -ny : ny, points } : null
}

const STILL = { x: 0, y: 0, vx: 0, vy: 0, spin: 0, im: 0, ii: 0, dx: 0, dy: 0, da: 0, n: 0 }

export class Room {
  // on: { dock(id), leave(id), thud(body, speed) }
  constructor(on = {}) {
    this.on = on
    this.bodies = []
    this.byId = new Map()
    this.box = null // { left, right, top, floor, ledge: { x0, x1, y, thick } }
    this.docked = null
    this.hand = null
    this.memory = new Map()
    this.quiet = 0 // seconds since anything was done to the room
    this.asleep = true
    this.count = 1
  }

  setBox(box) {
    this.box = box
  }

  // called for whatever a visitor does; the room's own corrections do not start the clock again
  wake() {
    this.quiet = this.since = this.mends = 0
    this.stacked = false
    this.asleep = false
    for (const b of this.bodies) b.calm = b.tips = b.moved = 0
  }

  add(o) {
    const b = new Body(o)
    b.n = this.count++
    this.bodies.push(b)
    this.byId.set(b.id, b)
    this.wake()
    return b
  }

  get(id) {
    return this.byId.get(id)
  }

  remove(id) {
    const b = this.byId.get(id)
    if (!b) return
    if (this.docked === b) this.docked = null
    if (this.hand?.b === b) this.hand = null
    this.byId.delete(id)
    this.bodies = this.bodies.filter((o) => o !== b)
    this.wake()
  }

  // a heading that has been emptied, or filled again: it keeps its foot where it is
  resize(id, spec) {
    const b = this.byId.get(id)
    if (!b) return
    const was = b.height
    Object.assign(b, { cut: spec.cut })
    b.shape(spec.w, spec.h, spec.mass, spec.cut)
    if (b.path) for (const to of b.path.stops) to.y += (was - spec.h) / 2
    else if (b === this.docked) b.y = this.spot(b).y
    else if (spec.h > was) b.y -= (spec.h - was) / 2
    b.world()
    this.wake()
  }

  // everything that is not on the ledge goes up above the ceiling and comes down again
  drop(places) {
    for (const b of this.bodies) {
      const p = places[b.id]
      if (!p || b === this.docked) continue
      Object.assign(b, { x: p.x, y: this.box.top - b.reach - 6, a: p.a, vx: 0, vy: 260, spin: 0, delay: p.delay, mode: 'wait', path: null, held: false, ghost: false, inside: false, armed: false, fresh: false, banned: true, scale: 1, down: -1, turn: 0 })
      b.world()
    }
    this.hand = null
    this.wake()
  }

  clear() {
    this.bodies = []
    this.byId.clear()
    this.memory.clear()
    this.docked = this.hand = null
    this.asleep = true
  }

  // ---- the hand
  // The heavier the block, the slower it can follow: a slab trails behind the pointer, a pebble does not.
  grab(id, x, y) {
    const b = this.byId.get(id)
    if (!b || b.leaving) return
    if (this.docked === b) this.undock()
    const c = Math.cos(-b.a)
    const s = Math.sin(-b.a)
    const dx = x - b.x
    const dy = y - b.y
    b.mode = 'free'
    b.path = null
    // it is drawn out in front of the heap, and is solid again as soon as it is clear of the others
    b.ghost = true
    b.age = 0
    b.armed = b.banned = b.fresh = false
    b.tips = 0
    b.inside = true
    b.scale = 1
    b.held = true
    const light = clamp(1 - (Math.log(b.m) - Math.log(1500)) / (Math.log(60000) - Math.log(1500)), 0, 1)
    this.hand = { b, lx: dx * c - dy * s, ly: dx * s + dy * c, x, y, tx: x, ty: y, px: 0, py: 0, fast: 750 + 4200 * light * light, soft: soft(3.4 + 4.6 * light, 0.95) }
    this.wake()
  }

  moveHand(x, y) {
    if (!this.hand) return
    this.hand.x = x
    this.hand.y = y
    this.wake()
  }

  release() {
    const b = this.hand?.b
    this.hand = null
    if (!b) return
    b.held = false
    b.fresh = true
    b.age = 0
    this.wake()
    this.arm(b)
    // let go half way through the ledge: it was meant for it
    const l = this.box.ledge
    if (this.over(b) && !b.armed && b.y < l.y + 4) this.dock(b)
  }

  // ---- the ledge
  over(b) {
    const l = this.box.ledge
    return b.x > l.x0 && b.x < l.x1
  }

  // The ledge is solid only for a block the visitor let go of and that comes down on it.
  // Everything else passes in front, as it would in a drawing.
  arm(b) {
    const l = this.box.ledge
    if (!b.fresh) return void (b.armed = false)
    const beside = b.x1 < l.x0 || b.x0 > l.x1
    if (b.y1 <= l.y + 1 && !b.banned) b.armed = true
    else if (b.y0 > l.y + l.thick || beside) {
      b.armed = false
      if (b.y0 > l.y + l.thick) b.banned = false
    }
  }

  spot(b) {
    const l = this.box.ledge
    const half = b.width / 2
    const room = l.x1 - l.x0
    let x
    if (b.width >= room) x = l.wall === 'left' ? this.box.left + half : this.box.right - half
    else x = clamp(b.x, l.x0 + half + 6, l.x1 - half - 6)
    return { x: clamp(x, this.box.left + half, this.box.right - half), y: l.y - b.height / 2 }
  }

  undock(kick) {
    const b = this.docked
    if (!b) return
    this.docked = null
    b.mode = 'free'
    b.path = null
    b.im = 1 / b.m
    b.shape(b.width, b.height, b.m, b.cut)
    b.armed = false
    if (kick) {
      // pushed off the front: it falls past the ledge
      b.banned = true
      b.ghost = true
      b.age = 0
      const side = this.box.ledge.wall === 'left' ? 1 : -1
      b.vx = side * 190
      b.vy = -160
      b.spin = side * 0.9
    }
    this.on.leave?.(b.id)
    this.wake()
  }

  dock(b, speed = 0) {
    if (this.docked && this.docked !== b) this.undock(true)
    this.docked = b
    b.vx = b.vy = b.spin = 0
    b.armed = b.ghost = b.banned = false
    b.scale = 1
    const to = this.spot(b)
    const a = Math.round(b.a / Math.PI) * Math.PI
    this.carry(b, [{ ...to, a }], 0.13, 0, () => {
      b.mode = 'dock'
      b.down = this.lowest(b)
    })
    this.on.dock?.(b.id)
    if (speed) this.on.thud?.(b, speed, 'ledge')
  }

  // lifted there without a hand: up in an arc, then let down the last bit
  hoist(id, now = false) {
    const b = this.byId.get(id)
    if (!b || b.leaving || this.docked === b || !this.box) return
    if (this.hand?.b === b) this.hand = null
    b.held = false
    b.ghost = b.armed = b.banned = false
    b.scale = 1
    const l = this.box.ledge
    const to = this.spot({ ...b, x: (l.x0 + l.x1) / 2 })
    const a = Math.round(b.a / Math.PI) * Math.PI
    if (now) {
      if (this.docked) this.undock()
      Object.assign(b, { ...to, a, mode: 'dock', path: null, vx: 0, vy: 0, spin: 0 })
      b.world()
      b.down = this.lowest(b)
      this.settleTurn(b, true)
      this.docked = b
      this.on.dock?.(b.id)
      return
    }
    const up = { x: to.x, y: Math.max(to.y - 34, this.box.top + b.height / 2), a }
    this.carry(b, [up, { ...to, a, fall: true }], 0.36, 0, () => {
      if (this.docked && this.docked !== b) this.undock(true)
      this.docked = b
      b.mode = 'dock'
      b.down = this.lowest(b)
      this.on.dock?.(b.id)
      this.on.thud?.(b, 420, 'ledge')
    })
  }

  // ---- moving a block along a set path, touching nothing
  carry(b, stops, time, wait, done) {
    b.mode = 'carry'
    b.held = false
    b.vx = b.vy = b.spin = 0
    b.path = { from: { x: b.x, y: b.y, a: b.a, scale: b.scale }, stops, i: 0, t: -wait, time, done }
    this.wake()
  }

  along(b) {
    const p = b.path
    p.t += DT
    if (p.t < 0) return
    const to = p.stops[p.i]
    const time = to.fall ? 0.11 : p.time
    const k = clamp(p.t / time, 0, 1)
    const e = to.fall ? k * k : ease(k)
    b.x = p.from.x + (to.x - p.from.x) * e
    b.y = p.from.y + (to.y - p.from.y) * e
    b.a = p.from.a + (to.a - p.from.a) * e
    b.scale = p.from.scale + ((to.scale ?? 1) - p.from.scale) * e
    if (k < 1) return
    p.from = { x: b.x, y: b.y, a: b.a, scale: b.scale }
    p.t = 0
    if (++p.i < p.stops.length) return
    b.path = null
    b.mode = 'free'
    p.done?.(b)
  }

  // everything to its place in the tidy stack; places is id -> { x, y }
  stack(places, now = false) {
    let i = 0
    for (const b of [...this.bodies]) {
      const to = places[b.id]
      if (!to || b.leaving || b === this.docked) continue
      if (this.hand?.b === b) this.hand = null
      Object.assign(b, { held: false, ghost: false, armed: false, banned: false })
      const a = Math.round(b.a / (2 * Math.PI)) * 2 * Math.PI
      if (now) {
        Object.assign(b, { x: to.x, y: to.y, a, vx: 0, vy: 0, spin: 0, mode: 'free', path: null, scale: 1, turn: 0, down: 0 })
        b.world()
      } else {
        // straight up, then across and down
        const lift = Math.min(b.y, to.y) - 26 - (i % 3) * 10
        this.carry(b, [{ x: (b.x + to.x) / 2, y: Math.max(lift, this.box.top + b.height / 2), a }, { x: to.x, y: to.y, a }], 0.2, 0.016 * i++, () => {
          b.down = 0
        })
      }
    }
    this.memory.clear()
    if (now) this.asleep = true
    this.stacked = true // what stands in its place stays there until somebody touches something
  }

  // which side of the block faces the floor: 0 bottom, 1 right, 2 top, 3 left
  lowest(b) {
    const c = Math.cos(b.a)
    const s = Math.sin(b.a)
    return Math.abs(c) >= Math.abs(s) ? (c > 0 ? 0 : 2) : s > 0 ? 1 : 3
  }

  // the lettering turns so that it is never upside down, once the block has all but stopped
  settleTurn(b, sure) {
    if (!sure && (Math.abs(b.spin) > 1.4 || Math.hypot(b.vx, b.vy) > 160)) return
    if (b.square) {
      const q = b.a / (Math.PI / 2)
      const near = Math.round(q)
      if (sure || Math.abs(q - near) < 0.38) b.turn = ((near % 4) + 4) % 4
    } else {
      const c = Math.cos(b.a)
      if (c < -0.12) b.turn = 2
      else if (c > 0.12) b.turn = 0
    }
  }

  // ---- keeping every block in reach and readable
  // The lowest free spot for a block, looking down on the heap from above.
  clearing(b) {
    const { box } = this
    const half = b.width / 2
    let best = null
    for (let x = box.left + half + 1; x <= box.right - half - 1; x += 12) {
      let top = box.floor
      for (const o of this.bodies) {
        if (o === b || o === this.docked || o.ghost || o.held) continue
        // one that is on its way counts where it is going
        const to = o.path?.stops[o.path.stops.length - 1]
        const x0 = to ? to.x - o.width / 2 : o.x0
        const x1 = to ? to.x + o.width / 2 : o.x1
        const y0 = to ? to.y - o.height / 2 : o.y0
        if (x0 < x + half && x1 > x - half && y0 < top) top = y0
      }
      const cost = -top + Math.abs(x - b.x) * 0.06
      if (!best || cost < best.cost) best = { x, y: top - b.height / 2 - 8, cost }
    }
    return best || { x: (box.left + box.right) / 2, y: box.floor - b.height / 2 }
  }

  reseat(b, to = this.clearing(b)) {
    const a = Math.round(b.a / Math.PI) * Math.PI
    const y = Math.max(Math.min(b.y, to.y) - 30, this.box.top + b.height / 2)
    this.quietly(() => this.carry(b, [{ x: (b.x + to.x) / 2, y, a }, { x: to.x, y: to.y, a }], 0.16, 0, () => {
      Object.assign(b, { ghost: false, banned: true, age: 0, inside: true })
    }))
  }

  // the same as wake(), without starting anything afresh
  quietly(fn) {
    const { wake } = this
    this.wake = () => {}
    fn()
    this.wake = wake
  }

  // A wide block that comes to rest on its end, where its lettering cannot be read, is tipped over.
  tip(b) {
    const { width: w, height: h } = b
    const dir = b.x - this.box.left < w * 0.8 ? 1 : this.box.right - b.x < w * 0.8 ? -1 : Math.cos(b.a) * Math.sin(b.a) > 0 ? -1 : 1
    const d = w * w + h * h
    b.spin = dir * Math.sqrt((3 * GRAVITY * (Math.sqrt(d) - w)) / d) * 1.35
    b.vx = (b.spin * w) / 2
    b.vy = (-Math.abs(b.spin) * h) / 2
    b.tips = (b.tips || 0) + 1
    b.calm = 0
    this.mends++
    this.quiet = Math.min(this.quiet, 1)
  }

  // One that lies too high, or still stands on end, or is caught inside another, is picked up and put down elsewhere.
  // Returns true when it did so.
  mend(b) {
    if (this.since > 2.8 || (b.moved || 0) > 1) return false
    const line = this.box.limit?.(b) ?? -Infinity
    const high = b.y0 < line
    const stuck = this.caught(b)
    if (!high && !stuck && !this.onEnd(b)) return false
    const to = this.clearing(b)
    if (!stuck && to.y - b.height / 2 < line) return false // nowhere better
    this.reseat(b, to)
    b.moved = (b.moved || 0) + 1
    this.mends++
    this.quiet = Math.min(this.quiet, 1.5)
    return true
  }

  caught(b) {
    return this.live.some((o) => o !== b && o.mode === 'free' && (o.m > b.m || (o.m === b.m && o.n > b.n)) && touch(b, o, -3))
  }

  onEnd(b) {
    return b.width > b.height * 1.25 && Math.abs(Math.sin(b.a)) > 0.8
  }

  // ---- one step. Returns true while anything still moves.
  step() {
    const { box } = this
    if (!box || this.asleep) return false
    this.quiet += DT
    this.since += DT
    let busy = Boolean(this.hand)
    const list = this.live || (this.live = [])
    list.length = 0
    for (const b of this.bodies) {
      if (b.mode === 'wait') {
        b.delay -= DT
        busy = true
        if (b.delay > 0) continue
        b.mode = 'free'
      }
      if (b.mode === 'carry') {
        this.along(b)
        this.settleTurn(b, false)
        b.world()
        busy = true
        continue
      }
      if (b.mode === 'dock' || this.stacked) continue
      b.age += DT
      b.dx = b.dy = b.da = 0
      b.up = false
      if (b.scale < 1) b.scale = Math.min(1, b.scale + DT * 5)
      b.world()
      if (!b.held) this.arm(b)
      list.push(b)
    }

    if (this.stacked) {
      this.asleep = !busy
      return busy
    }

    // ---- who touches whom
    const contacts = []
    const pair = (a, b, m) => {
      const key = a.n * 100000 + b.n
      const old = this.memory.get(key)
      let first = 0
      for (const p of m.points) {
        const c = { a, b, nx: m.nx, ny: m.ny, sep: p.sep, id: p.id, pn: 0, pt: 0, top: 0, key }
        c.ax = p.x - a.x
        c.ay = p.y - a.y
        c.bx = p.x - b.x
        c.by = p.y - b.y
        const ka = c.ax * m.ny - c.ay * m.nx
        const kb = c.bx * m.ny - c.by * m.nx
        const ta = c.ax * m.nx + c.ay * m.ny
        const tb = c.bx * m.nx + c.by * m.ny
        const im = a.im + b.im
        c.mn = 1 / (im + ka * ka * a.ii + kb * kb * b.ii)
        c.mt = 1 / (im + ta * ta * a.ii + tb * tb * b.ii)
        c.speed = (b.vx - b.spin * c.by - a.vx + a.spin * c.ay) * m.nx + (b.vy + b.spin * c.bx - a.vy - a.spin * c.ax) * m.ny
        const was = old?.find((o) => o.id === p.id)
        if (was) {
          c.pn = was.pn
          c.pt = was.pt
        }
        if (c.speed < first) first = c.speed
        contacts.push(c)
      }
      return -first
    }
    const planes = [[0, -1, -box.floor], [1, 0, box.left], [-1, 0, -box.right], [0, 1, box.top]]
    for (const b of list) {
      const margin = NEAR + (Math.hypot(b.vx, b.vy) + Math.abs(b.spin) * b.reach) * DT
      planes.forEach(([nx, ny, d], k) => {
        if (k === 3 && !b.inside) {
          // it came in from above: the ceiling closes behind it
          if (b.y0 > box.top) b.inside = true
          else return
        }
        if (k === 0 ? b.y1 < box.floor - margin : k === 1 ? b.x0 > box.left + margin : k === 2 ? b.x1 < box.right - margin : b.y0 > box.top + margin) return
        const points = []
        for (let i = 0; i < b.wx.length; i++) {
          const sep = b.wx[i] * nx + b.wy[i] * ny - d
          if (sep < margin) points.push({ x: b.wx[i], y: b.wy[i], sep, id: i })
        }
        if (points.length > 2) {
          points.sort((p, q) => p.sep - q.sep)
          const far = points.slice(1).filter((p) => p.sep < points[0].sep + 1.5)
          const wide = (far.length ? far : [points[1]]).reduce((p, q) => (Math.abs(q.x - points[0].x) + Math.abs(q.y - points[0].y) > Math.abs(p.x - points[0].x) + Math.abs(p.y - points[0].y) ? q : p))
          points.splice(0, points.length, points[0], wide)
        }
        if (!points.length) return
        STILL.n = 90001 + k
        const v = pair(STILL, b, { nx, ny, points })
        if (k === 0) {
          b.up = true
          if (v > 380 && points[0].sep < v * DT) this.on.thud?.(b, v, 'floor')
        }
      })
      if (b.armed && !b.held) {
        // coming down on the ledge, or on what already lies there
        const l = box.ledge
        if (this.over(b) && b.vy >= -60) {
          const roof = this.docked ? Math.min(l.y, this.docked.y0) : l.y
          const hit = b.y1 + b.vy * DT >= (this.docked && b.x1 > this.docked.x0 && b.x0 < this.docked.x1 ? roof : l.y) - 1
          if (hit && b.y < l.y) {
            this.dock(b, Math.max(300, b.vy))
            b.gone = true
            continue
          }
        } else if (b.x1 > l.x0 && b.x0 < l.x1 && b.y1 > l.y - margin && b.y0 < l.y + l.thick) {
          // only its edge: it knocks on the end of the ledge and tips off
          this.shelf ||= new Body({ id: 'ledge', width: 10, height: 10, mass: 1 })
          const s = this.shelf
          if (s.width !== l.x1 - l.x0 || s.height !== l.thick) s.shape(l.x1 - l.x0, l.thick, 1)
          Object.assign(s, { x: (l.x0 + l.x1) / 2, y: l.y + l.thick / 2, n: 90000, im: 0, ii: 0, dx: 0, dy: 0, da: 0 })
          s.world()
          const m = touch(s, b, margin)
          if (m) pair(s, b, m)
        }
      }
    }
    for (let i = 0; i < list.length; i++) {
      const a = list[i]
      if (a.gone) continue
      let clear = true
      for (let j = 0; j < list.length; j++) {
        if (j === i || (j < i && !a.ghost)) continue
        const b = list[j]
        if (b.gone) continue
        const speed = Math.hypot(a.vx - b.vx, a.vy - b.vy) + Math.abs(a.spin) * a.reach + Math.abs(b.spin) * b.reach
        const margin = NEAR + speed * DT
        if (a.x0 > b.x1 + margin || b.x0 > a.x1 + margin || a.y0 > b.y1 + margin || b.y0 > a.y1 + margin) continue
        if (a.ghost || b.ghost) {
          if (a.ghost && clear && touch(a, b, a.held ? 3 : -1.5)) clear = false
          continue
        }
        const m = touch(a, b, margin)
        if (!m) continue
        pair(a, b, m)
        if (m.ny > 0.5) a.up = true
        else if (m.ny < -0.5) b.up = true
      }
      // Spilled blocks start inside one another. Each turns solid when it has flown clear;
      // one that lands among the others is put down where there is room.
      if (a.ghost && (a.age > 0.1 || a.held)) {
        if (clear) a.ghost = false
        else if (a.age > 0.65 && !a.held) {
          this.reseat(a)
          a.gone = true
        }
      }
    }

    // ---- solve
    const hand = this.hand
    if (hand) {
      const dx = hand.x - hand.tx
      const dy = hand.y - hand.ty
      const far = Math.hypot(dx, dy)
      const k = far > hand.fast * DT ? (hand.fast * DT) / far : 1
      hand.tx += dx * k
      hand.ty += dy * k
    }
    const push = (c, x, y, j) => {
      const { a, b } = c
      a.vx -= x * j * a.im
      a.vy -= y * j * a.im
      a.spin -= (c.ax * y - c.ay * x) * j * a.ii
      b.vx += x * j * b.im
      b.vy += y * j * b.im
      b.spin += (c.bx * y - c.by * x) * j * b.ii
    }
    const slip = (c, x, y) => (c.b.vx - c.b.spin * c.by - c.a.vx + c.a.spin * c.ay) * x + (c.b.vy + c.b.spin * c.bx - c.a.vy - c.a.spin * c.ax) * y
    const solve = (biased) => {
      for (const c of contacts) {
        const { a, b, nx, ny } = c
        const tx = -ny
        const ty = nx
        const most = FRICTION * c.pn
        const pt = clamp(c.pt - slip(c, tx, ty) * c.mt, -most, most)
        push(c, tx, ty, pt - c.pt)
        c.pt = pt
        const s = c.sep + (b.dx - b.da * c.by - a.dx + a.da * c.ay) * nx + (b.dy + b.da * c.bx - a.dy - a.da * c.ax) * ny
        let bias = 0
        let ms = 1
        let leak = 0
        if (s > 0) bias = s / H
        else if (biased) {
          const f = a.im ? PAIR : WALL
          bias = Math.max(f.rate * Math.min(0, s + 0.2), -260)
          ms = f.mass
          leak = f.leak
        }
        const pn = Math.max(0, c.pn - c.mn * ms * (slip(c, nx, ny) + bias) - leak * c.pn)
        push(c, nx, ny, pn - c.pn)
        c.pn = pn
        if (pn > c.top) c.top = pn
      }
    }
    const pull = () => {
      const { b, soft: f } = hand
      const c = Math.cos(b.a)
      const s = Math.sin(b.a)
      const rx = hand.lx * c - hand.ly * s
      const ry = hand.lx * s + hand.ly * c
      const vx = b.vx - b.spin * ry + f.rate * (b.x + rx - hand.tx)
      const vy = b.vy + b.spin * rx + f.rate * (b.y + ry - hand.ty)
      const k11 = b.im + ry * ry * b.ii
      const k22 = b.im + rx * rx * b.ii
      const k12 = -rx * ry * b.ii
      const det = 1 / (k11 * k22 - k12 * k12)
      let jx = -(k22 * vx - k12 * vy) * det * f.mass - f.leak * hand.px
      let jy = -(k11 * vy - k12 * vx) * det * f.mass - f.leak * hand.py
      const most = b.m * GRAVITY * 9 * H
      const qx = hand.px + jx
      const qy = hand.py + jy
      const q = Math.hypot(qx, qy)
      const cut = q > most ? most / q : 1
      jx = qx * cut - hand.px
      jy = qy * cut - hand.py
      hand.px += jx
      hand.py += jy
      b.vx += jx * b.im
      b.vy += jy * b.im
      b.spin += (rx * jy - ry * jx) * b.ii
    }
    // the longer nobody touches the room, the more its last movements are damped
    const drag = 1 / (1 + H * (this.quiet > 1.4 ? 1.2 + (this.quiet - 1.4) * 3 : 0.12))
    const turnDrag = 1 / (1 + H * (this.quiet > 1.4 ? 2.5 : 0.8))
    for (let k = 0; k < SUB; k++) {
      for (const b of list) {
        if (b.gone) continue
        b.vy += GRAVITY * H
        b.vx *= drag
        b.spin *= b.held ? 1 / (1 + H * 5) : turnDrag
      }
      if (hand) {
        const { b } = hand
        const c = Math.cos(b.a)
        const s = Math.sin(b.a)
        b.vx += hand.px * b.im
        b.vy += hand.py * b.im
        b.spin += ((hand.lx * c - hand.ly * s) * hand.py - (hand.lx * s + hand.ly * c) * hand.px) * b.ii
      }
      for (const c of contacts) {
        push(c, c.nx, c.ny, c.pn)
        push(c, -c.ny, c.nx, c.pt)
      }
      if (hand) pull()
      solve(true)
      for (const b of list) {
        if (b.gone) continue
        b.x += b.vx * H
        b.y += b.vy * H
        b.a += b.spin * H
        b.dx += b.vx * H
        b.dy += b.vy * H
        b.da += b.spin * H
      }
      solve(false)
    }
    this.memory.clear()
    for (const c of contacts) {
      if (c.speed < -420 && c.top > 0) {
        const j = Math.max(-c.pn, -c.mn * (slip(c, c.nx, c.ny) + REBOUND * c.speed))
        push(c, c.nx, c.ny, j)
      }
      const kept = this.memory.get(c.key)
      if (kept) kept.push(c)
      else this.memory.set(c.key, [c])
    }

    // ---- nothing leaves the room, nothing goes on for ever
    let restless = false
    let fast = 0
    for (const b of list) {
      if (b.gone) {
        b.gone = false
        busy = true
        continue
      }
      const v = Math.hypot(b.vx, b.vy)
      if (v > FASTEST) {
        b.vx *= FASTEST / v
        b.vy *= FASTEST / v
      }
      b.spin = clamp(b.spin, -SPIN, SPIN)
      if (!Number.isFinite(b.x + b.y + b.a + v)) Object.assign(b, { x: (box.left + box.right) / 2, y: box.floor - b.reach, a: 0, vx: 0, vy: 0, spin: 0 })
      b.world()
      const right = b.x1 - box.right
      const left = box.left - b.x0
      const under = b.y1 - box.floor
      if (right > 3) b.x -= right - 1
      if (left > 3) b.x += left - 1
      if (under > 3) b.y -= under - 1
      this.settleTurn(b, false)
      b.down = b.up && !b.held ? this.lowest(b) : -1
      const calm = v < CALM && Math.abs(b.spin) < CALM_SPIN
      b.calm = calm ? b.calm + DT : 0
      if (b.calm > 0.08 && Math.abs(Math.sin(b.a)) > 0.97 && this.onEnd(b) && !b.tips && this.mends < 8) this.tip(b)
      if (b.calm > 0.18 && b.calm < 0.18 + DT * 1.5 && this.mend(b)) busy = true
      if (b.calm < CALM_FOR) restless = true
      if (v > fast) fast = v
    }
    if (busy) return true
    if (restless && this.quiet > DEADLINE && fast < 60) restless = false
    if (restless) return true
    let again = false
    for (const b of list) if (this.mend(b)) again = true
    if (again) return true
    for (const b of list) {
      b.vx = b.vy = b.spin = 0
      b.ghost = b.fresh = b.armed = false
      this.settleTurn(b, false)
    }
    this.asleep = true
    // more than the floor can hold in a loose heap: the owner has it stacked
    if (box.limit && list.some((b) => b.y0 < box.limit(b) - 2 || this.caught(b))) this.on.crammed?.()
    return !this.asleep
  }
}
