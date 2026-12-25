// The drop. A small rigid-body engine: boxes and discs with mass, friction and bounce.
// Distances are pixels inside the machine, y points down. It knows nothing about the page:
// it is given sizes and hands back positions, so it can be run without a browser.

const STEP = 1 / 240
const GRAVITY = 2300
const ROUNDS = 10
const SLOP = 0.4
const LATEST = 5 // seconds after which an item counts as landed whatever it is doing

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const ease = (t) => t * t * (3 - 2 * t)

function corners(b) {
  const c = Math.cos(b.a)
  const s = Math.sin(b.a)
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [b.x + i * b.hw * c - j * b.hh * s, b.y + i * b.hw * s + j * b.hh * c])
}
const axes = (b) => {
  const c = Math.cos(b.a)
  const s = Math.sin(b.a)
  return [[c, s], [-s, c]]
}

// every touch point of two boxes, with the normal pointing from a to b
function boxBox(a, b) {
  const pa = corners(a)
  const pb = corners(b)
  let best = Infinity
  let n = null
  let flip = false
  for (const [who, list] of [[a, axes(a)], [b, axes(b)]]) {
    for (const [x, y] of list) {
      const of = (p) => p.map(([u, v]) => u * x + v * y)
      const A = of(pa)
      const B = of(pb)
      const o1 = Math.max(...A) - Math.min(...B)
      const o2 = Math.max(...B) - Math.min(...A)
      if (o1 <= 0 || o2 <= 0) return []
      const o = Math.min(o1, o2)
      if (o < best - (who === b ? 0.05 : 0)) {
        best = o
        n = o1 < o2 ? [x, y] : [-x, -y]
        flip = who === b
      }
    }
  }
  // clip the facing edge of the one against the sides of the other
  const [ref, inc] = flip ? [pb, pa] : [pa, pb]
  const rn = flip ? [-n[0], -n[1]] : n
  const edge = (p, d) => {
    let k = 0
    let top = -Infinity
    p.forEach((q, i) => {
      const r = p[(i + 1) % 4]
      const ex = r[0] - q[0]
      const ey = r[1] - q[1]
      const l = Math.hypot(ex, ey) || 1
      const v = (ey / l) * d[0] - (ex / l) * d[1]
      if (v > top) {
        top = v
        k = i
      }
    })
    return [p[k], p[(k + 1) % 4]]
  }
  const [r1, r2] = edge(ref, rn)
  let [i1, i2] = edge(inc, [-rn[0], -rn[1]])
  const l = Math.hypot(r2[0] - r1[0], r2[1] - r1[1]) || 1
  const t = [(r2[0] - r1[0]) / l, (r2[1] - r1[1]) / l]
  const along = (p) => (p[0] - r1[0]) * t[0] + (p[1] - r1[1]) * t[1]
  const clip = (p, q, lo, hi) => {
    const d = along(p)
    if (d >= lo && d <= hi) return p
    const e = along(q)
    const k = (clamp(d, lo, hi) - d) / (e - d || 1)
    return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]
  }
  ;[i1, i2] = [clip(i1, i2, 0, l), clip(i2, i1, 0, l)]
  return [i1, i2]
    .map((p) => ({ p, deep: -((p[0] - r1[0]) * rn[0] + (p[1] - r1[1]) * rn[1]) }))
    .filter((x) => x.deep > 0)
    .map(({ p, deep }) => ({ nx: n[0], ny: n[1], x: p[0], y: p[1], deep }))
}

function boxDisc(a, d) {
  const c = Math.cos(a.a)
  const s = Math.sin(a.a)
  const lx = (d.x - a.x) * c + (d.y - a.y) * s
  const ly = -(d.x - a.x) * s + (d.y - a.y) * c
  let qx = clamp(lx, -a.hw, a.hw)
  let qy = clamp(ly, -a.hh, a.hh)
  let nx = lx - qx
  let ny = ly - qy
  let deep
  const far = Math.hypot(nx, ny)
  if (far > d.r) return []
  if (far > 1e-6) {
    nx /= far
    ny /= far
    deep = d.r - far
  } else {
    const ox = a.hw - Math.abs(lx)
    const oy = a.hh - Math.abs(ly)
    nx = ox < oy ? Math.sign(lx) || 1 : 0
    ny = ox < oy ? 0 : Math.sign(ly) || 1
    qx = nx ? nx * a.hw : lx
    qy = ny ? ny * a.hh : ly
    deep = d.r + Math.min(ox, oy)
  }
  return [{ nx: nx * c - ny * s, ny: nx * s + ny * c, x: a.x + qx * c - qy * s, y: a.y + qx * s + qy * c, deep }]
}

function touch(a, b) {
  if (a.r && b.r) {
    const dx = b.x - a.x
    const dy = b.y - a.y
    const d = Math.hypot(dx, dy) || 1e-6
    if (d >= a.r + b.r) return []
    return [{ nx: dx / d, ny: dy / d, x: a.x + (dx / d) * a.r, y: a.y + (dy / d) * a.r, deep: a.r + b.r - d }]
  }
  if (a.r) return boxDisc(b, a).map((c) => ({ ...c, nx: -c.nx, ny: -c.ny }))
  if (b.r) return boxDisc(a, b)
  return boxBox(a, b)
}

const STILL = { x: 0, y: 0, vx: 0, vy: 0, w: 0, im: 0, ii: 0, bounce: 0, grip: 0.6 }

// where a body meets the floor and walls of its box
function edges(b, area) {
  const out = []
  const planes = [[0, 1, area.floor], [1, 0, area.right], [-1, 0, -area.left]]
  for (const [nx, ny, d] of planes) {
    const points = b.r ? [[b.x + nx * b.r, b.y + ny * b.r]] : corners(b)
    for (const [x, y] of points) {
      const deep = x * nx + y * ny - d
      if (deep > 0) out.push({ nx, ny, x, y, deep })
    }
  }
  return out
}

export class Engine {
  constructor(on = {}) {
    this.on = on
    this.areas = {}
    this.bodies = []
    this.nodes = new Map()
    this.frame = 0
    this.left = 0
    this.tick = this.tick.bind(this)
  }

  setArea(name, area) {
    const was = this.areas[name]
    this.areas[name] = area
    if (!was) return
    // the machine changed size: what lies in the tray comes along
    for (const b of this.bodies)
      if (b.area === name && b.phase === 'free') {
        b.x = clamp(b.x, area.left + (b.r || b.hw), area.right - (b.r || b.hw))
        b.y += area.floor - was.floor
      }
    this.wake()
  }

  // An item at the front of its spiral. x and y are its centre, `lip` the height of the shelf it stands on.
  vend(item) {
    const b = {
      vx: 0, vy: 0, w: 0, a: 0, t: 0, tip: 0, scale: 0.94,
      hw: item.width / 2,
      hh: item.height / 2,
      phase: 'push',
      area: 'well',
      push: item.slow ? 0.72 : 0.62,
      ...item,
    }
    this.mass(b, b.kind === 'packet' ? 0.5 : b.kind === 'multi' ? 1.6 : 1)
    b.bounce = { packet: 0.08, box: 0.2, carton: 0.16, multi: 0.1 }[b.kind] ?? 0.26
    b.grip = { packet: 0.7, can: 0.35 }[b.kind] ?? 0.5
    // the edge it goes over: just behind its middle, on the side it will fall to
    b.edge = b.x - b.dir * b.width * 0.06
    this.bodies.push(b)
    this.wake()
    return b
  }

  // a token dropped into the coin cup
  token(item) {
    const b = { vx: 0, vy: 0, w: 0, a: 0, t: -(item.wait || 0), tip: 0, scale: 1, phase: 'wait', area: 'cup', bounce: 0.34, grip: 0.3, kind: 'token', ...item }
    this.mass(b, 1)
    this.bodies.push(b)
    this.wake()
    return b
  }

  mass(b, density) {
    const m = density * (b.r ? Math.PI * b.r * b.r : 4 * b.hw * b.hh)
    b.im = 1 / m
    b.ii = 1 / (b.r ? (m * b.r * b.r) / 2 : (m * (b.hw * b.hw + b.hh * b.hh)) / 3)
  }

  remove(key) {
    this.bodies = this.bodies.filter((b) => b.key !== key)
    this.nodes.delete(key)
    this.wake()
  }

  attach(key, node) {
    if (node) this.nodes.set(key, node)
    else this.nodes.delete(key)
    const b = this.bodies.find((x) => x.key === key)
    if (node && b) this.paint(b)
  }

  release(b) {
    b.phase = 'free'
    b.freed = b.t
    if (b.kind === 'can') {
      // it has tipped on to its side, lid to the front, and now it rolls along the lip
      b.r = b.hw
      b.y = b.lip - b.r
      this.mass(b, 1)
      b.vx = b.dir * (60 + b.width * 0.55)
      b.w = b.vx / b.r
      const reach = b.width * 0.62
      b.ledge = { ...STILL, a: 0, x: b.x, y: b.lip + 4, hw: reach, hh: 4 }
    } else if (b.kind === 'packet') {
      b.vx = b.dir * 34
      b.w = b.dir * 1.1
    } else {
      const wide = b.width
      b.w = b.dir * 0.55
      b.ledge = { ...STILL, a: 0, x: b.edge - b.dir * wide, y: b.lip + 4, hw: wide, hh: 4 }
    }
  }

  // the part of a drop that is not yet a fall
  lead(b) {
    if (b.phase === 'wait') {
      if (b.t >= 0) {
        b.phase = 'free'
        b.freed = b.t
      }
      return
    }
    if (b.phase === 'push') {
      const p = clamp(b.t / b.push, 0, 1)
      b.turn = p
      b.scale = 0.94 + 0.06 * ease(p)
      if (p === 1) {
        b.phase = b.slow ? 'teeter' : b.kind === 'can' ? 'tip' : 'free'
        b.t = 0
        if (b.phase === 'free') this.release(b)
        this.on.turned?.(b.key)
      }
    } else if (b.phase === 'teeter') {
      // rocks out over the edge and back, a little further every time
      const p = clamp(b.t / 0.95, 0, 1)
      const far = b.kind === 'packet' ? 0.1 : 0.13
      b.a = b.dir * far * (0.35 + 0.65 * p) * (1 - Math.cos(p * Math.PI * 5)) * 0.5
      const ox = b.home - b.edge
      const oy = -b.hh
      b.x = b.edge + ox * Math.cos(b.a) - oy * Math.sin(b.a)
      b.y = b.lip + ox * Math.sin(b.a) + oy * Math.cos(b.a)
      if (p === 1) {
        b.t = 0
        if (b.kind === 'can') b.phase = 'tip'
        else this.release(b)
      }
    } else if (b.phase === 'tip') {
      const p = clamp(b.t / 0.26, 0, 1)
      b.from ??= [b.x, b.y, b.a]
      b.tip = p * p
      b.x = b.from[0]
      b.a = b.from[2] * (1 - p)
      b.y = b.from[1] + (b.lip - b.hw - b.from[1]) * b.tip
      if (p === 1) this.release(b)
    }
  }

  step(dt) {
    const free = []
    for (const b of this.bodies) {
      b.t += dt
      if (b.phase !== 'free') this.lead(b)
      if (b.phase === 'free') free.push(b)
    }
    for (const b of free) {
      b.vy += GRAVITY * dt
      if (b.kind === 'packet') {
        b.vx *= 1 - 0.5 * dt
        b.vy *= 1 - 0.9 * dt
      }
      b.w *= 1 - 0.35 * dt
      // the shelf lets go once the item is past it, and after a while in any case
      if (b.ledge && (b.y > b.lip + 2 || b.t - b.freed > 1.6)) b.ledge = null
    }
    // An item that comes to rest on top of the others would block the glass:
    // the ones under it slip apart until it drops between them.
    for (const b of free) {
      const area = this.areas[b.area]
      b.high = b.area === 'well' && !b.ledge && b.level > 0.05 && b.y < area.top + 6 && (b.up || 0) < 3
      if (b.high) b.up = (b.up || 0) + dt // but not for ever
    }
    const high = free.find((b) => b.high)
    if (high) {
      // what it lies on may already be against the side: then it is the one to move
      const { left, right } = this.areas.well
      if (high.x - left < high.width) high.vx += 700 * dt
      else if (right - high.x < high.width) high.vx -= 700 * dt
      for (const o of free) {
        if (o === high || o.high || o.area !== 'well' || o.ledge) continue
        o.vx += (o.x < high.x ? -1 : 1) * 900 * dt
      }
    }
    const list = []
    const add = (a, b, found) => {
      for (const c of found) {
        const ra = [c.x - a.x, c.y - a.y]
        const rb = [c.x - b.x, c.y - b.y]
        const tx = -c.ny
        const ty = c.nx
        const k = (x, y) => {
          const p = ra[0] * y - ra[1] * x
          const q = rb[0] * y - rb[1] * x
          return a.im + b.im + p * p * a.ii + q * q * b.ii
        }
        const speed = (b.vx - b.w * rb[1] - a.vx + a.w * ra[1]) * c.nx + (b.vy + b.w * rb[0] - a.vy - a.w * ra[0]) * c.ny
        const bounce = Math.max(a.bounce, b.bounce)
        list.push({ a, b, ...c, ra, rb, tx, ty, mn: 1 / k(c.nx, c.ny), mt: 1 / k(tx, ty), pn: 0, pt: 0, grip: high ? 0.03 : Math.sqrt((a.grip || 0.5) * (b.grip || 0.5)), back: speed < -90 ? -speed * bounce : 0, speed })
      }
    }
    free.forEach((b, i) => {
      const area = this.areas[b.area]
      if (!area) return
      add(b, STILL, edges(b, area))
      if (b.ledge) add(b, b.ledge, touch(b, b.ledge))
      for (let j = i + 1; j < free.length; j++) if (free[j].area === b.area) add(b, free[j], touch(b, free[j]))
    })
    for (const c of list) {
      if (c.speed < -260 && !(c.b === c.a.ledge)) {
        this.hit = Math.max(this.hit || 0, -c.speed)
        this.hitBy = c.a
      }
    }
    for (let r = 0; r < ROUNDS; r++)
      for (const c of list) {
        const { a, b, ra, rb } = c
        const rel = (x, y) => (b.vx - b.w * rb[1] - a.vx + a.w * ra[1]) * x + (b.vy + b.w * rb[0] - a.vy - a.w * ra[0]) * y
        const push = (x, y, j) => {
          a.vx -= x * j * a.im
          a.vy -= y * j * a.im
          a.w -= (ra[0] * y - ra[1] * x) * j * a.ii
          if (!b.im) return
          b.vx += x * j * b.im
          b.vy += y * j * b.im
          b.w += (rb[0] * y - rb[1] * x) * j * b.ii
        }
        const fix = Math.min(160, Math.max(0, c.deep - SLOP) * 28)
        const n0 = c.pn
        c.pn = Math.max(0, c.pn + (Math.max(c.back, fix) - rel(c.nx, c.ny)) * c.mn)
        push(c.nx, c.ny, c.pn - n0)
        const t0 = c.pt
        c.pt = clamp(c.pt - rel(c.tx, c.ty) * c.mt, -c.grip * c.pn, c.grip * c.pn)
        push(c.tx, c.ty, c.pt - t0)
      }
    for (const b of free) {
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.a += b.w * dt
            const calm = Math.hypot(b.vx, b.vy) < 26 && Math.abs(b.w) < 0.5
      b.calm = calm ? (b.calm || 0) + dt : 0
      const area = this.areas[b.area]
      const down = area && b.y > area.top
      if (b.r && down) {
        // a disc rolls to a stop
        b.w *= 1 - 2.6 * dt
        b.vx *= 1 - 2.6 * dt
      }
      b.level = Math.abs(b.vy) < 40 ? (b.level || 0) + dt : 0
      if (!b.landed && ((down && b.level > 0.16) || b.t - b.freed > LATEST)) {
        if (area && b.y < area.top - b.hh * 3) {
          // it never should, but nothing may stay stuck half way
          b.x = clamp(b.x, area.left + b.hw, area.right - b.hw)
          b.y = area.floor - (b.r || b.hh)
          b.a = b.vx = b.vy = b.w = 0
        }
        b.landed = true
        this.on.land?.(b.key, b)
      }
    }
    return free.length < this.bodies.length || free.some((b) => b.calm < 0.4 || !b.landed)
  }

  // the first drop of a visit runs a little slower than the rest
  get rate() {
    return this.bodies.some((b) => b.slow && !b.landed) ? 0.86 : 1
  }

  wake() {
    if (this.frame || this.dead || typeof requestAnimationFrame === 'undefined') return
    this.last = 0
    this.left = 0
    this.bodies.forEach((b) => (b.calm = 0))
    this.frame = requestAnimationFrame(this.tick)
  }

  tick(now) {
    const dt = this.last ? Math.min(0.04, (now - this.last) / 1000) : STEP
    this.last = now
    this.left += dt * this.rate
    let busy = true
    while (this.left >= STEP) {
      busy = this.step(STEP)
      this.left -= STEP
    }
    if (this.hit) {
      this.on.hit?.(this.hit, this.hitBy)
      this.hit = 0
    }
    for (const b of this.bodies) this.paint(b)
    this.on.frame?.(this.bodies)
    this.frame = busy && !this.dead ? requestAnimationFrame(this.tick) : 0
  }

  paint(b) {
    const n = this.nodes.get(b.key)
    if (!n) return
    n.style.transform = `translate(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px) translate(-50%, -50%) rotate(${b.a.toFixed(4)}rad) scale(${b.scale.toFixed(3)})`
    n.style.visibility = b.phase === 'wait' ? 'hidden' : 'visible'
    if (b.kind === 'can') n.style.setProperty('--tip', b.tip.toFixed(3))
  }

  destroy() {
    this.dead = true
    cancelAnimationFrame(this.frame)
    this.nodes.clear()
    this.bodies = []
  }
}
