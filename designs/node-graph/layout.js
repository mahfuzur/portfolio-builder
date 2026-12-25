// Finds the shape of the web at rest: springs along the links, repulsion between nodes, a weak pull to the centre.
// It is worked out once, away from the screen, so the view can be fitted before anything moves. Pure and repeatable.
//
// Every body is { id, kind, w, h, s }: a box w by h whose shape (s across) sits centred at the top; the label is under it.
// The person is a disc of radius r at 0,0.

const PAD = 11 // clear space kept between two boxes
const RIM = 30 // and around the person, where the contact links sit

const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const top = (b) => -b.s / 2
const bottom = (b) => b.h - b.s / 2
const reach = (b) => (b.r ? b.r : b.s / 2)

// How far apart two linked shapes like to be, edge to edge.
const GAP = { work: 92, study: 92, project: 84, side: 60, skill: 46, topic: 34, more: 60 }

// The size of field these nodes want, in the proportions of the space there is for them.
export function field(bodies, space, tight = 0.4) {
  let area = 0
  for (const b of bodies) area += b.r ? Math.PI * (b.r + RIM) ** 2 : (b.w + PAD) * (b.h + PAD)
  const want = area / tight
  const grow = Math.max(1, Math.sqrt(want / (space.w * space.h)))
  return { w: space.w * grow, h: space.h * grow }
}

// How far a line leaving this node at (ux, uy) stays hidden behind its shape, or behind its label when it leaves downwards.
export function hidden(b, ux, uy, shape) {
  if (b.r || uy <= 0) return shape
  const x = ((b.s / 2) * Math.abs(ux)) / uy
  if (x >= b.w / 2) return shape
  return Math.max(shape, Math.min(b.w / 2 / (Math.abs(ux) || 1e-6), (b.h - b.s / 2) / uy))
}

export function solve(bodies, links, box, { start, tries = 4 } = {}) {
  let best = null
  for (let t = 0; t < (start ? 1 : tries); t++) {
    const got = once(bodies, links, box, t, start)
    if (!best || got.score < best.score) best = got
  }
  return best.at
}

function once(bodies, links, box, attempt, start) {
  const n = bodies.length
  const at = Object.fromEntries(bodies.map((b, i) => [b.id, i]))
  const rand = rng(977 * (attempt + 1) + n)
  const X = new Float64Array(n)
  const Y = new Float64Array(n)
  const VX = new Float64Array(n)
  const VY = new Float64Array(n)
  const deg = new Float64Array(n)
  const L = links.map((l) => ({ a: at[l.a], b: at[l.b], date: l.date })).filter((l) => l.a !== undefined && l.b !== undefined)
  for (const l of L) (deg[l.a]++, deg[l.b]++)
  for (const l of L) {
    const a = bodies[l.a]
    const b = bodies[l.b]
    l.len = reach(a) + reach(b) + Math.max(GAP[b.kind] || 50, 0) + (a.r ? 6 : 0)
    l.k = 1 / Math.max(1, Math.min(deg[l.a], deg[l.b]))
  }

  // First positions: what is tied to the person goes round it, each with room for what hangs from it; the rest starts near its owners.
  const hub = bodies.findIndex((b) => b.r)
  const arms = L.filter((l) => l.a === hub).map((l) => l.b)
  const load = (i) => 1 + L.filter((l) => l.a === i && l.b !== hub).length * 0.8
  const order = attempt % 2 ? [...arms].sort((a, b) => load(b) - load(a)) : arms
  const total = order.reduce((sum, i) => sum + load(i), 0) || 1
  const set = new Set([hub])
  let turn = -Math.PI / 2 + (attempt * Math.PI) / 5 - (load(order[0] ?? 0) / total) * Math.PI
  for (const i of order) {
    const part = (load(i) / total) * Math.PI * 2
    const mid = turn + part / 2
    X[i] = Math.cos(mid) * box.w * 0.3
    Y[i] = Math.sin(mid) * box.h * 0.3
    turn += part
    set.add(i)
  }
  for (let pass = 0; pass < 3; pass++)
    for (let i = 0; i < n; i++) {
      if (set.has(i)) continue
      const own = L.filter((l) => l.b === i && set.has(l.a)).map((l) => l.a)
      if (!own.length) continue
      const mx = own.reduce((sum, j) => sum + X[j], 0) / own.length
      const my = own.reduce((sum, j) => sum + Y[j], 0) / own.length
      X[i] = mx * 1.35 + (rand() - 0.5) * 90
      Y[i] = my * 1.35 + (rand() - 0.5) * 90
      set.add(i)
    }
  if (start) bodies.forEach((b, i) => start[b.id] && ((X[i] = start[b.id].x), (Y[i] = start[b.id].y)))
  if (hub >= 0) X[hub] = Y[hub] = 0

  const charge = (b) => (b.r ? 0 : b.kind === 'work' || b.kind === 'study' ? 1.5 : b.kind === 'project' || b.kind === 'side' ? 1.25 : 0.8)
  const STEPS = start ? 260 : 420
  const scale = Math.sqrt((box.w * box.h) / Math.max(1, n))
  const nudge = (i, x, y) => {
    if (i === hub) return
    X[i] += x
    Y[i] += y
  }

  const apart = (strength) => {
    let worst = 0
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        if (i === hub || j === hub) {
          const o = i === hub ? j : i
          const b = bodies[o]
          const R = bodies[hub].r + RIM
          // nearest point of the box to the centre of the disc
          const px = Math.max(X[o] - b.w / 2, Math.min(0, X[o] + b.w / 2))
          const py = Math.max(Y[o] + top(b), Math.min(0, Y[o] + bottom(b)))
          const d = Math.hypot(px, py)
          if (d >= R) continue
          const far = Math.hypot(X[o], Y[o]) || 1
          nudge(o, (X[o] / far) * (R - d) * strength, (Y[o] / far) * (R - d) * strength)
          worst = Math.max(worst, R - d)
          continue
        }
        const a = bodies[i]
        const b = bodies[j]
        const ox = (a.w + b.w) / 2 + PAD - Math.abs(X[i] - X[j])
        if (ox <= 0) continue
        const ca = Y[i] + (top(a) + bottom(a)) / 2
        const cb = Y[j] + (top(b) + bottom(b)) / 2
        const oy = (a.h + b.h) / 2 + PAD - Math.abs(ca - cb)
        if (oy <= 0) continue
        worst = Math.max(worst, Math.min(ox, oy))
        if (ox < oy) {
          const m = ((X[i] < X[j] ? -1 : 1) * ox * strength) / 2
          nudge(i, m, 0)
          nudge(j, -m, 0)
        } else {
          const m = ((ca < cb ? -1 : 1) * oy * strength) / 2
          nudge(i, 0, m)
          nudge(j, 0, -m)
        }
      }
    return worst
  }

  // keep nodes off links that are not theirs, so no line runs behind a label
  const clear = (strength) => {
    let hits = 0
    for (const l of L) {
      const ax = X[l.a]
      const ay = Y[l.a]
      const dx = X[l.b] - ax
      const dy = Y[l.b] - ay
      const len2 = dx * dx + dy * dy || 1
      for (let i = 0; i < n; i++) {
        if (i === l.a || i === l.b) continue
        const b = bodies[i]
        const cy = Y[i] + (b.r ? 0 : (top(b) + bottom(b)) / 2)
        const t = ((X[i] - ax) * dx + (cy - ay) * dy) / len2
        if (t <= 0.02 || t >= 0.98) continue
        const qx = X[i] - (ax + dx * t)
        const qy = cy - (ay + dy * t)
        const d = Math.hypot(qx, qy) || 0.01
        // half the box, measured across the line
        const nx = qx / d
        const ny = qy / d
        const need = b.r ? b.r + 12 : (Math.abs(nx) * b.w) / 2 + (Math.abs(ny) * b.h) / 2 + 5
        if (d >= need) continue
        hits += ((need - d) / need) * (b.r ? 3 : 1)
        const m = (need - d) * strength
        if (i !== hub) nudge(i, nx * m * 0.6, ny * m * 0.6)
        const share = i === hub ? 1 : 0.4
        nudge(l.a, -nx * m * share * (1 - t), -ny * m * share * (1 - t))
        nudge(l.b, -nx * m * share * t, -ny * m * share * t)
      }
    }
    return hits
  }

  const walls = (strength) => {
    for (let i = 0; i < n; i++) {
      if (i === hub) continue
      const b = bodies[i]
      const l = X[i] - b.w / 2 + box.w / 2
      const r = box.w / 2 - X[i] - b.w / 2
      const t = Y[i] + top(b) + box.h / 2
      const d = box.h / 2 - Y[i] - bottom(b)
      if (l < 0) X[i] -= l * strength
      if (r < 0) X[i] += r * strength
      if (t < 0) Y[i] -= t * strength
      if (d < 0) Y[i] += d * strength
    }
  }

  for (let step = 0; step < STEPS; step++) {
    const heat = (start ? 0.45 : 1) * (1 - step / STEPS) ** 1.4 + 0.02
    for (const l of L) {
      const dx = X[l.b] - X[l.a]
      const dy = Y[l.b] - Y[l.a]
      const d = Math.hypot(dx, dy) || 1
      const f = ((d - l.len) / d) * 0.32 * l.k * heat
      const wa = l.a === hub ? 0 : l.b === hub ? 1 : deg[l.b] / (deg[l.a] + deg[l.b])
      const wb = l.b === hub ? 0 : l.a === hub ? 1 : 1 - wa
      VX[l.a] += dx * f * wa
      VY[l.a] += dy * f * wa
      VX[l.b] -= dx * f * wb
      VY[l.b] -= dy * f * wb
    }
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        if (i === hub || j === hub) continue
        const dx = X[j] - X[i]
        const dy = Y[j] - Y[i]
        const d2 = Math.max(400, dx * dx + dy * dy)
        const f = (scale * scale * 0.9 * charge(bodies[i]) * charge(bodies[j]) * heat) / d2 / Math.sqrt(d2)
        VX[i] -= dx * f * 6
        VY[i] -= dy * f * 6
        VX[j] += dx * f * 6
        VY[j] += dy * f * 6
      }
    for (let i = 0; i < n; i++) {
      if (i === hub) continue
      VX[i] -= X[i] * 0.004 * heat * Math.max(1, box.h / box.w)
      VY[i] -= Y[i] * 0.004 * heat * Math.max(1, box.w / box.h)
      VX[i] *= 0.62
      VY[i] *= 0.62
      X[i] += VX[i]
      Y[i] += VY[i]
    }
    if (step > STEPS * 0.15) apart(0.5)
    if (step > STEPS * 0.3) clear(0.12)
    walls(0.6)
  }
  let hits = 0
  let worst = 0
  for (let i = 0; i < 160; i++) {
    hits = clear(i < 110 ? 0.16 : 0.05)
    walls(i < 110 ? 0.6 : 0.2)
    worst = apart(0.7)
    if (i > 120 && worst < 0.5) break
  }
  for (let i = 0; i < 160 && worst > 0.5; i++) {
    walls(0.5)
    worst = apart(1)
  }
  hits = clear(0)

  // fewer crossings, fewer lines behind labels, shorter links
  let score = hits * 3 + worst * 2
  for (let i = 0; i < L.length; i++) {
    const p = L[i]
    score += Math.hypot(X[p.b] - X[p.a], Y[p.b] - Y[p.a]) / scale / 6
    if (p.date) {
      // a date that has no room on its line is as bad as two crossings
      const dx = X[p.b] - X[p.a]
      const dy = Y[p.b] - Y[p.a]
      const d = Math.hypot(dx, dy) || 1
      const a = bodies[p.a]
      const b = bodies[p.b]
      if (d - hidden(a, dx / d, dy / d, reach(a)) - hidden(b, -dx / d, -dy / d, reach(b)) < 86) score += 2
    }
    for (let j = i + 1; j < L.length; j++) if (cross(p, L[j])) score += 1
  }
  function cross(p, q) {
    if (p.a === q.a || p.a === q.b || p.b === q.a || p.b === q.b) return false
    const side = (i, j, k) => (X[j] - X[i]) * (Y[k] - Y[i]) - (Y[j] - Y[i]) * (X[k] - X[i])
    return side(p.a, p.b, q.a) * side(p.a, p.b, q.b) < 0 && side(q.a, q.b, p.a) * side(q.a, q.b, p.b) < 0
  }
  return { score, hits, worst, at: Object.fromEntries(bodies.map((b, i) => [b.id, { x: X[i], y: Y[i] }])) }
}
