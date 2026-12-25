// Works out where the balls of one model sit. Only + - * / and square roots are used, so the
// server and every browser arrive at the same numbers. The shape has no meaning beyond its links.

const seedOf = (text) => {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}
const dice = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const GAP = 0.8 // stick showing between two balls

function settle(balls, sticks, roll) {
  const n = balls.length
  const p = balls.map(() => [roll() * 4 - 2, roll() * 4 - 2, roll() * 3 - 1.5])
  const joined = new Set(sticks.flatMap((s) => [s.a * 64 + s.b, s.b * 64 + s.a]))
  const STEPS = 320
  for (let step = 0; step < STEPS; step++) {
    const f = p.map(([x, y, z]) => [-x * 0.012, -y * 0.03, -z * 0.045]) // a little flatter than it is wide
    const push = step < STEPS * 0.8 ? 1 : 0.35
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const d = [p[j][0] - p[i][0], p[j][1] - p[i][1], p[j][2] - p[i][2]]
        const l = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) || 0.001
        const rest = balls[i].r + balls[j].r + GAP
        let k = 0
        if (joined.has(i * 64 + j)) k = ((l - rest) / l) * 0.22
        else k = -(push * 0.5) / (l * l * l) - (l < rest ? ((rest - l) / l) * 0.18 : 0)
        for (let a = 0; a < 3; a++) {
          f[i][a] += d[a] * k
          f[j][a] -= d[a] * k
        }
      }
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) p[i][a] += f[i][a] < -0.4 ? -0.4 : f[i][a] > 0.4 ? 0.4 : f[i][a]
  }
  return p
}

// Turns the model so that its broadest side faces front: widest along x, thinnest along z.
function face(p) {
  const n = p.length
  const mid = [0, 1, 2].map((a) => p.reduce((t, q) => t + q[a], 0) / n)
  const q = p.map((v) => v.map((x, a) => x - mid[a]))
  const m = [0, 1, 2].map((a) => [0, 1, 2].map((b) => q.reduce((t, v) => t + v[a] * v[b], 0)))
  const v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
  for (let sweep = 0; sweep < 12; sweep++)
    for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(m[a][b]) < 1e-9) continue
      const th = (m[b][b] - m[a][a]) / (2 * m[a][b])
      const t = (th < 0 ? -1 : 1) / (Math.abs(th) + Math.sqrt(th * th + 1))
      const c = 1 / Math.sqrt(t * t + 1)
      const s = t * c
      for (let k = 0; k < 3; k++) {
        const x = m[k][a]
        m[k][a] = c * x - s * m[k][b]
        m[k][b] = s * x + c * m[k][b]
      }
      for (let k = 0; k < 3; k++) {
        const x = m[a][k]
        m[a][k] = c * x - s * m[b][k]
        m[b][k] = s * x + c * m[b][k]
      }
      for (let k = 0; k < 3; k++) {
        const x = v[k][a]
        v[k][a] = c * x - s * v[k][b]
        v[k][b] = s * x + c * v[k][b]
      }
    }
  const order = [0, 1, 2].sort((a, b) => m[b][b] - m[a][a])
  const ax = order.map((o) => [v[0][o], v[1][o], v[2][o]])
  const [e, f] = ax
  ax[2] = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]
  return q.map((w) => ax.map((x) => w[0] * x[0] + w[1] * x[1] + w[2] * x[2]))
}

// Moves balls that hide each other from the front a little apart, without letting the sticks stretch.
function spread(p, balls, sticks) {
  const joined = new Set(sticks.map((s) => s.a * 64 + s.b))
  for (let step = 0; step < 120; step++)
    for (let i = 0; i < p.length; i++)
      for (let j = i + 1; j < p.length; j++) {
        const d = [0, 1, 2].map((a) => p[j][a] - p[i][a])
        const both = balls[i].r + balls[j].r
        const near = Math.sqrt(d[0] * d[0] + d[1] * d[1]) || 0.01
        const flat = near < both + 0.2 ? (-0.06 * (both + 0.2 - near)) / near : 0
        let k = 0
        if (joined.has(i * 64 + j)) {
          const l = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) || 0.01
          k = ((l - both - GAP) / l) * 0.24
        }
        for (let a = 0; a < 3; a++) {
          const f = d[a] * (k + (a < 2 ? flat : 0))
          p[i][a] += f
          p[j][a] -= f
        }
      }
  const mid = [0, 1, 2].map((a) => p.reduce((t, q) => t + q[a], 0) / p.length)
  return p.map((q) => q.map((x, a) => x - mid[a]))
}

// How hard the front view is to read: balls or sticks lying over each other.
function clutter(p, balls, sticks) {
  let bad = 0
  for (let i = 0; i < p.length; i++)
    for (let j = i + 1; j < p.length; j++) {
      const dx = p[i][0] - p[j][0]
      const dy = p[i][1] - p[j][1]
      const over = balls[i].r + balls[j].r + 0.45 - Math.sqrt(dx * dx + dy * dy)
      if (over > 0) bad += over * 3
    }
  for (const s of sticks) {
    const [a, b] = [p[s.a], p[s.b]]
    const [ux, uy] = [b[0] - a[0], b[1] - a[1]]
    const uu = ux * ux + uy * uy || 1
    if (uu < 1) bad += 1.5 // seen end on
    p.forEach((c, i) => {
      if (i === s.a || i === s.b) return
      const t = Math.min(1, Math.max(0, ((c[0] - a[0]) * ux + (c[1] - a[1]) * uy) / uu))
      const [ex, ey] = [c[0] - a[0] - t * ux, c[1] - a[1] - t * uy]
      const over = balls[i].r + 0.15 - Math.sqrt(ex * ex + ey * ey)
      if (over > 0) bad += over * 3
    })
  }
  const wide = Math.max(...p.map((q) => Math.abs(q[0])))
  const tall = Math.max(...p.map((q) => Math.abs(q[1])))
  return bad + Math.max(0, wide - tall * 1.9) * 0.6 + wide * 0.25
}

// Positions [x, y, z] in ball units, and `reach`, the radius of the sphere that holds the whole model.
export function arrange(id, balls, sticks) {
  let best = [[0, 0, 0]]
  if (balls.length === 2) {
    const l = (balls[0].r + balls[1].r + GAP) / 2
    best = [[-l * 0.96, -l * 0.28, 0], [l * 0.96, l * 0.28, 0]]
  } else if (balls.length > 2) {
    const roll = dice(seedOf(id))
    let least = Infinity
    for (let go = 0; go < 8; go++) {
      const p = spread(face(settle(balls, sticks, roll)), balls, sticks)
      const c = clutter(p, balls, sticks)
      if (c < least) [least, best] = [c, p]
    }
  }
  const round = (x) => Math.round(x * 1000) / 1000
  const spots = best.map((p) => p.map(round))
  return { spots, reach: Math.max(...spots.map((p, i) => Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]) + balls[i].r)) }
}
