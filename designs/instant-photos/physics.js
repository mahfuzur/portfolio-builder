// Flat prints on a table: friction, spin, soft edges, and corners that push the neighbours aside.
// A body is { x, y, a, w, h, vx, vy, va }, in pixels, radians and seconds.
const GRIP = 1500 // px/s lost each second
const GRIP_SPIN = 9
const DT = 1 / 120

const axes = (b) => {
  const c = Math.cos(b.a)
  const s = Math.sin(b.a)
  return [[c, s], [-s, c]]
}
const corners = (b) => {
  const [u, v] = axes(b)
  const x = b.w / 2
  const y = b.h / 2
  return [[-x, -y], [x, -y], [x, y], [-x, y]].map(([p, q]) => [b.x + u[0] * p + v[0] * q, b.y + u[1] * p + v[1] * q])
}
const inside = (b, [px, py]) => {
  const [u, v] = axes(b)
  const dx = px - b.x
  const dy = py - b.y
  return Math.abs(dx * u[0] + dy * u[1]) <= b.w / 2 && Math.abs(dx * v[0] + dy * v[1]) <= b.h / 2
}

// The shallowest way out of an overlap: a direction pointing from a to b, a depth and a point of contact.
export function touch(a, b) {
  const far = Math.hypot(a.w, a.h) / 2 + Math.hypot(b.w, b.h) / 2
  if (Math.abs(a.x - b.x) > far || Math.abs(a.y - b.y) > far) return null
  let best = null
  const ax = axes(a)
  const bx = axes(b)
  const reach = (o, q, n) => (o.w / 2) * Math.abs(q[0][0] * n[0] + q[0][1] * n[1]) + (o.h / 2) * Math.abs(q[1][0] * n[0] + q[1][1] * n[1])
  for (const n of [...ax, ...bx]) {
    const d = (b.x - a.x) * n[0] + (b.y - a.y) * n[1]
    const depth = reach(a, ax, n) + reach(b, bx, n) - Math.abs(d)
    if (depth <= 0) return null
    if (!best || depth < best.depth) best = { depth, n: d < 0 ? [-n[0], -n[1]] : n }
  }
  const pts = [...corners(a).filter((p) => inside(b, p)), ...corners(b).filter((p) => inside(a, p))]
  best.p = pts.length ? [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length] : [(a.x + b.x) / 2, (a.y + b.y) / 2]
  return best
}

const key = (a, b) => (a.i < b.i ? `${a.i}-${b.i}` : `${b.i}-${a.i}`)

// Pairs lying over one another now: they slide over each other until they have parted.
export function overlaps(bodies) {
  const set = new Set()
  bodies.forEach((a, i) => bodies.slice(i + 1).forEach((b) => touch(a, b) && set.add(key(a, b))))
  return set
}

const moving = (b) => Boolean(b.vx || b.vy || b.va)

function push(a, b, hit) {
  const { n, p, depth } = hit
  const ma = 1 / (a.w * a.h)
  const mb = 1 / (b.w * b.h * (b.heavy || 1))
  // a whole print rubs on the table, so it is harder to spin than to shove
  const ia = (5.4 * ma) / (a.w * a.w + a.h * a.h)
  const ib = (5.4 * mb) / (b.w * b.w + b.h * b.h)
  const ra = [p[0] - a.x, p[1] - a.y]
  const rb = [p[0] - b.x, p[1] - b.y]
  const v = [b.vx - b.va * rb[1] - a.vx + a.va * ra[1], b.vy + b.va * rb[0] - a.vy - a.va * ra[0]]
  const along = v[0] * n[0] + v[1] * n[1]
  if (along < 0) {
    const ca = ra[0] * n[1] - ra[1] * n[0]
    const cb = rb[0] * n[1] - rb[1] * n[0]
    const j = (-1.12 * along) / (ma + mb + ca * ca * ia + cb * cb * ib)
    a.vx -= j * ma * n[0]
    a.vy -= j * ma * n[1]
    a.va -= ca * j * ia
    b.vx += j * mb * n[0]
    b.vy += j * mb * n[1]
    b.va += cb * j * ib
    a.va = Math.max(-14, Math.min(14, a.va))
    b.va = Math.max(-14, Math.min(14, b.va))
  }
  // thin card gives way: only part of the overlap is undone, so a print may come to rest on another's edge
  const out = Math.max(0, depth - 3) * 0.22
  const share = mb / (ma + mb)
  a.x -= n[0] * out * (1 - share)
  a.y -= n[1] * out * (1 - share)
  b.x += n[0] * out * share
  b.y += n[1] * out * share
}

// A print may hang over the edge of the table by a third of itself.
function edges(b, W, H, dt) {
  const ex = (Math.abs(b.w * Math.cos(b.a)) + Math.abs(b.h * Math.sin(b.a))) / 2
  const ey = (Math.abs(b.w * Math.sin(b.a)) + Math.abs(b.h * Math.cos(b.a))) / 2
  let held = false
  for (const [at, v, lo, hi] of [['x', 'vx', ex / 3, W - ex / 3], ['y', 'vy', ey / 3, H - ey / 3]]) {
    const past = b[at] < lo ? b[at] - lo : b[at] > hi ? b[at] - hi : 0
    if (Math.abs(past) < 0.5) continue
    held = true
    if (b[v] * past > 0) b[v] *= 1 - Math.min(1, 26 * dt)
    b[v] -= past * 150 * dt
    b.va *= 1 - Math.min(1, 6 * dt)
    // the wall is soft, but it is a wall
    const most = 26
    if (Math.abs(past) > most) {
      b[at] -= past - Math.sign(past) * most
      if (b[v] * past > 0) b[v] = 0
    }
  }
  return held
}

export function step(bodies, over, W, H, dt = DT) {
  let busy = false
  for (const b of bodies) {
    if (!moving(b)) continue
    b.x += b.vx * dt
    b.y += b.vy * dt
    b.a += b.va * dt
    const v = Math.hypot(b.vx, b.vy)
    const slow = Math.max(0, v - (GRIP + v * 0.9) * dt)
    if (v) {
      b.vx *= slow / v
      b.vy *= slow / v
    }
    b.va = Math.sign(b.va) * Math.max(0, Math.abs(b.va) - (GRIP_SPIN + Math.abs(b.va) * 1.6) * dt)
    const held = edges(b, W, H, dt)
    if (!held && slow < 6 && Math.abs(b.va) < 0.05) b.vx = b.vy = b.va = 0
    else busy = true
  }
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i]
      const b = bodies[j]
      if (!moving(a) && !moving(b)) continue
      const hit = touch(a, b)
      const k = key(a, b)
      if (!hit) over.delete(k)
      else if (!over.has(k)) {
        push(a, b, hit)
        busy = true
      }
    }
  }
  return busy
}
export const STEP = DT
