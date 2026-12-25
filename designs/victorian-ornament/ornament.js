// Draws engraved ornament as plain data: stems, tendrils and leaves with the moment each one starts to grow.
// Everything comes from a word (a plate's title, a project's name), so the same word always gives the same ornament.
// No browser APIs here.

const r1 = (n) => Math.round(n * 10) / 10
const p = (x, y) => `${r1(x)} ${r1(y)}`
const TAU = Math.PI * 2

// A repeatable source of chance, started by a text.
export function chance(text) {
  let h = 1779033703 ^ text.length
  for (const c of text) {
    h = Math.imul(h ^ c.codePointAt(0), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  const next = () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  next()
  next()
  return { next, between: (a, b) => a + (b - a) * next(), pick: (list) => list[Math.floor(next() * list.length)] }
}

// ---- lines ----

// A smooth path through points.
function through(pts) {
  let d = `M${p(...pts[0])}`
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i]
    const [nx, ny] = pts[i + 1]
    d += `Q${p(x, y)} ${p((x + nx) / 2, (y + ny) / 2)}`
  }
  return `${d}L${p(...pts[pts.length - 1])}`
}

// Walks from a point in a direction; each step is [length, bend at its start, bend at its end], a bend being
// degrees turned per unit walked. A bend that keeps rising makes a scroll.
function walk(x, y, deg, steps, unit = 3) {
  let a = (deg * Math.PI) / 180
  const pts = [[x, y]]
  const turns = [a]
  for (const [len, k0, k1] of steps) {
    const n = Math.max(2, Math.round(len / unit))
    for (let i = 0; i < n; i++) {
      a += ((k0 + ((k1 - k0) * (i + 0.5)) / n) * Math.PI * (len / n)) / 180
      x += (Math.cos(a) * len) / n
      y += (Math.sin(a) * len) / n
      pts.push([x, y])
      turns.push(a)
    }
  }
  return { pts, turns, len: steps.reduce((n, s) => n + s[0], 0) }
}

// From a point, by one easy bend, onto a circle and round it inwards: a volute. `entry` is the angle at which it
// meets the circle, `dir` 1 for clockwise.
function reach(x, y, heading, cx, cy, r, entry, dir, turns, close = 0.8) {
  const e = (entry * Math.PI) / 180
  const h = (heading * Math.PI) / 180
  const ex = cx + r * Math.cos(e)
  const ey = cy + r * Math.sin(e)
  const far = Math.hypot(ex - x, ey - y) * 0.42
  const c1 = [x + Math.cos(h) * far, y + Math.sin(h) * far]
  const c2 = [ex + Math.sin(e) * dir * far, ey - Math.cos(e) * dir * far]
  const pts = []
  for (let i = 0; i < 16; i++) {
    const t = i / 16
    const m = 1 - t
    pts.push([0, 1].map((k) => m * m * m * [x, y][k] + 3 * m * m * t * c1[k] + 3 * m * t * t * c2[k] + t * t * t * [ex, ey][k]))
  }
  const n = Math.round(turns * 20)
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const a = e + dir * u * turns * TAU
    const q = 1 - close * Math.pow(u, 0.72)
    pts.push([cx + r * q * Math.cos(a), cy + r * q * Math.sin(a)])
  }
  const angles = pts.map((q, i) => {
    const b = pts[Math.min(pts.length - 1, i + 1)]
    const a = pts[Math.max(0, i - 1)]
    return Math.atan2(b[1] - a[1], b[0] - a[0])
  })
  return { pts, turns: angles, bend: 16 / pts.length }
}

const deg = (a) => (a * 180) / Math.PI

// ---- leaves ----

// An acanthus leaf lying along +x from 0,0: hooked lobes on both sides, a rib, a vein to each lobe and
// parallel hatching down one side. Its outline and its engraving are one path.
export function leaf(len, width, { bend = 0.6, lobes = 3, hatch = len > 24, hook = 1 } = {}) {
  const N = 24
  const spine = [[0, 0, 0]]
  let x = 0
  let y = 0
  for (let i = 1; i <= N; i++) {
    const a = bend * Math.pow(i / N, 1.4)
    x += (Math.cos(a) * len) / N
    y += (Math.sin(a) * len) / N
    spine.push([x, y, a])
  }
  const at = (t, off) => {
    const f = Math.min(N, Math.max(0, t * N))
    const i = Math.min(N - 1, Math.floor(f))
    const k = f - i
    const [ax, ay, aa] = spine[i]
    const [bx, by, ba] = spine[i + 1]
    const a = aa + (ba - aa) * k
    return [ax + (bx - ax) * k - Math.sin(a) * off, ay + (by - ay) * k + Math.cos(a) * off]
  }
  const env = (t) => width * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, Math.max(0, t)), 0.72)), 0.8)
  const side = (s) => {
    const out = []
    const dt = 0.9 / lobes
    for (let i = 0; i < lobes; i++) {
      const t0 = 0.02 + i * dt
      const e = env(t0 + dt * 0.55)
      const tip = t0 + dt * (1.02 + 0.16 * hook)
      out.push({
        from: at(t0, s * (i ? env(t0) * 0.42 : width * 0.06)),
        c1: at(t0 + dt * 0.12, s * e * 1.3),
        tip: at(tip, s * e * 1.02),
        c2: at(t0 + dt * 0.98, s * e * 0.72),
        vein: [at(t0 + dt * 0.1, s * 0.3), at(tip - dt * 0.25, s * e * 0.72)],
      })
    }
    return out
  }
  const L = side(-1)
  const R = side(1)
  const end = at(1, 0)
  let d = `M${p(...L[0].from)}`
  L.forEach((o, i) => {
    const next = L[i + 1]?.from || at(0.93, -env(0.93) * 0.5)
    d += `Q${p(...o.c1)} ${p(...o.tip)}Q${p(...o.c2)} ${p(...next)}`
  })
  d += `L${p(...end)}L${p(...at(0.93, env(0.93) * 0.5))}`
  for (let i = lobes - 1; i >= 0; i--) d += `Q${p(...R[i].c2)} ${p(...R[i].tip)}Q${p(...R[i].c1)} ${p(...R[i].from)}`
  d += `ZM0 0`
  for (const t of [0.2, 0.4, 0.6, 0.8, 0.94]) d += `L${p(...at(t, 0))}`
  if (len > 15) for (const o of [...L, ...R]) d += `M${p(...o.vein[0])}L${p(...o.vein[1])}`
  if (hatch) {
    const step = 2.3 / len
    for (let t = 0.1; t < 0.86; t += step) d += `M${p(...at(t, env(t) * 0.14))}L${p(...at(t + 0.07, env(t) * 0.62))}`
  }
  return d
}

// Where a scroll ends: a rosette, a tulip, a bunch of berries, a trefoil or a bud. Drawn around 0,0, facing +x.
const ring = (r, x = 0, y = 0) => `M${p(x + r, y)}A${r1(r)} ${r1(r)} 0 1 1 ${p(x - r, y)}A${r1(r)} ${r1(r)} 0 1 1 ${p(x + r, y)}Z`
export function flower(kind, r) {
  let d = ''
  if (kind === 'rosette' || kind === 'daisy') {
    const n = kind === 'daisy' ? 9 : 6
    const w = kind === 'daisy' ? 0.62 : 0.95
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU
      const q = (b, k) => p(Math.cos(a + b) * r * k, Math.sin(a + b) * r * k)
      const s = (w * TAU) / n / 1.6
      d += `M${q(0, 0.25)}C${q(-s * 1.5, 0.7)} ${q(-s, 1.12)} ${q(0, 0.96)}C${q(s, 1.12)} ${q(s * 1.5, 0.7)} ${q(0, 0.25)}Z`
      if (r > 6) d += `M${q(0, 0.42)}L${q(0, 0.78)}`
      if (r > 10) d += `M${q(0.16, 0.48)}L${q(0.13, 0.8)}M${q(-0.16, 0.48)}L${q(-0.13, 0.8)}`
    }
    d += ring(r * 0.28)
    if (r > 9) d += `M${p(-r * 0.18, -r * 0.14)}L${p(r * 0.18, -r * 0.14)}M${p(-r * 0.24, 0)}L${p(r * 0.24, 0)}M${p(-r * 0.18, r * 0.14)}L${p(r * 0.18, r * 0.14)}`
  } else if (kind === 'tulip') {
    for (const s of [-1, 1]) d += `M0 0C${p(r * 0.2, s * r * 0.9)} ${p(r * 0.9, s * r * 1.1)} ${p(r * 1.5, s * r * 0.8)}C${p(r * 1.1, s * r * 0.5)} ${p(r * 0.8, s * r * 0.2)} ${p(r * 0.6, 0)}Z`
    d += `M0 0C${p(r * 0.5, -r * 0.7)} ${p(r * 1.1, -r * 0.4)} ${p(r * 1.6, 0)}C${p(r * 1.1, r * 0.4)} ${p(r * 0.5, r * 0.7)} 0 0ZM${p(r * 0.4, 0)}L${p(r * 1.25, 0)}M${p(r * 0.5, r * 0.16)}L${p(r * 1.05, r * 0.16)}`
  } else if (kind === 'berries') {
    const b = r * 0.36
    for (const [x, y] of [[0.1, 0], [0.62, -0.42], [0.62, 0.42], [1.14, 0], [0.62, 0]]) d += `${ring(b, x * r, y * r)}M${p(x * r - b * 0.1, y * r + b * 0.4)}L${p(x * r + b * 0.6, y * r + b * 0.4)}`
  } else if (kind === 'trefoil') {
    for (const a of [-1.75, 1.75, 0]) {
      const c = [Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52]
      d += `${ring(r * 0.46, ...c)}M${p(0, 0)}L${p(c[0] * 1.4, c[1] * 1.4)}`
    }
    d += ring(r * 0.2)
  } else {
    d += `M${p(-r * 0.2, 0)}C${p(0, -r * 0.8)} ${p(r * 0.7, -r * 0.7)} ${p(r * 1.4, 0)}C${p(r * 0.7, r * 0.7)} ${p(0, r * 0.8)} ${p(-r * 0.2, 0)}ZM0 0L${p(r * 1.1, 0)}M${p(r * 0.2, r * 0.18)}L${p(r * 0.85, r * 0.18)}M${p(r * 0.2, r * 0.34)}L${p(r * 0.65, r * 0.34)}`
  }
  return d
}
const FLOWERS = ['rosette', 'tulip', 'berries', 'trefoil', 'daisy', 'bud']

// ---- the hand of one plate ----

// The choices that make one plate's ornament differ from another's.
export function hand(seed) {
  const c = chance(seed)
  return {
    seed,
    lobes: c.pick([2, 3, 3, 4]),
    slender: c.between(0.27, 0.42),
    bend: c.between(0.4, 1.1),
    curl: c.between(2.1, 2.9),
    flower: c.pick(FLOWERS),
    boss: c.pick(['rosette', 'daisy', 'rosette']),
    ground: c.pick(['level', 'upright', 'slant', 'back']),
    rule: c.pick(['lozenge', 'wave', 'leaves', 'rings', 'chevron']),
    tendrils: c.next() > 0.35,
  }
}

const mark = (k, x, y, a, d, t) => ({ k, x: r1(x), y: r1(y), a: r1(a), d, t: r1(t) })
const stem = (pts, w, t, l) => ({ k: 'stem', d: through(pts), w, t: r1(t), l: r1(l) })
const hair = (pts, t, l) => ({ k: 'hair', d: through(pts), t: r1(t), l: r1(l) })

// One arm of a border: a waving stem from the corner to the middle of a side, with a scroll in every hollow.
// It runs along x inside a strip of height T, and is laid down the other side by swapping x and y.
export function arm(from, to, T, h, time = 900) {
  const out = []
  const n = Math.max(1, Math.round((to - from) / 60))
  const half = (to - from) / n
  const mid = T / 2
  const A = T * 0.3
  const wave = []
  const start = from - T * 0.4
  const steps = n * 12
  wave.push([start, mid])
  for (let i = 0; i <= steps; i++) wave.push([from + ((to - from) * i) / steps, mid - A * Math.sin((Math.PI * i) / 12)])
  out.push(stem(wave, T > 44 ? 4.6 : 3.4, 0, time))
  const when = (x) => ((x - start) / (to - start)) * time
  const ry = mid - T * 0.13
  for (let k = 0; k < n; k++) {
    const s = k % 2 ? -1 : 1 // which way this hollow opens
    const cx = from + half * (k + 0.5)
    const cy = mid + s * T * 0.035
    const x1 = from + half * (k + 1)
    const last = k === n - 1
    // the scroll leaves the stem where it crosses the middle, and winds back into the hollow
    const span = Math.PI * h.curl
    const pts = []
    for (let i = 0; i <= 34; i++) {
      const u = i / 34
      const a = u * span
      const q = 1 - 0.78 * Math.pow(u, 0.72)
      pts.push([cx + (half / 2) * q * Math.cos(a) * (last ? 0.9 : 1), cy + s * ry * Math.min(1, q * 1.18) * Math.sin(a)])
    }
    const t = when(x1) * 0.94
    out.push(stem(pts, T > 44 ? 3 : 2.4, t, 320))
    const [ex, ey] = pts[34]
    const [fx, fy] = pts[31]
    out.push(mark('bloom', ex, ey, deg(Math.atan2(ey - fy, ex - fx)), flower(h.flower, T * 0.155), t + 300))
    // a leaf where stem and scroll part, one off the crest of the wave, one on the back of the scroll
    const L = T * 0.5
    if (!last) out.push(mark('leaf', x1 - 1, mid + s * 2, s * 62, leaf(L * 0.72, L * h.slender * 0.8, { bend: -s * h.bend * 0.7, lobes: h.lobes, hatch: false }), t + 60))
    out.push(mark('leaf', cx + half * 0.12, mid - s * A * 0.86, -s * 8, leaf(L * 0.95, L * h.slender, { bend: -s * h.bend * 0.6, lobes: h.lobes }), when(cx) + 40))
    const b = pts[9]
    out.push(mark('leaf', b[0], b[1], s * (118 + 20), leaf(L * 0.7, L * h.slender * 0.72, { bend: s * h.bend, lobes: Math.max(2, h.lobes - 1), hatch: false }), t + 130))
    if (h.tendrils) {
      const w = walk(cx - half * 0.3, mid - s * A * 0.75, s > 0 ? 215 : 145, [[16, s * 4, s * 9], [14, s * 14, s * 34]], 2)
      out.push(hair(w.pts, when(cx) * 0.9, 200))
    }
  }
  return out
}

// The piece in each corner: a rosette, a leaf along the diagonal, and a flourish that breaks out of the band
// on either side. `reach` is how far into the plate it may go.
export function corner(T, h, scale = 1) {
  const out = []
  const o = T / 2
  const S = scale
  const one = []
  // the flourish that crosses the inner rule and curls beneath it
  const main = reach(o, o, 28, T + 58 * S, T + 21 * S, 15 * S, 262, 1, 1.6)
  one.push(stem(main.pts, 3.4, 60, 560))
  const e = main.pts.length - 1
  one.push(mark('bloom', ...main.pts[e], deg(main.turns[e]), flower(h.flower, 6.5 * S), 600))
  const put = (i, side, size, delay, spread = 36) => {
    const [x, y] = main.pts[i]
    one.push(mark('leaf', x, y, deg(main.turns[i]) + side * spread, leaf(size * S, size * S * h.slender, { bend: -side * h.bend * 0.8, lobes: h.lobes }), delay))
  }
  put(11, 1, 24, 280, 40)
  put(17, -1, 26, 340, 30)
  put(22, -1, 20, 400, 34)
  const [tx, ty] = main.pts[19]
  one.push(hair(walk(tx, ty, deg(main.turns[19]) - 14, [[24 * S, 0.6 / S, -1 / S], [30 * S, -3 / S, -24 / S]], 2).pts, 420, 340))
  out.push({ k: 'pair', parts: one })
  out.push(mark('leaf', o, o, 45, leaf(T * 0.95 + 14 * S, T * 0.36, { bend: 0, lobes: h.lobes + 1, hook: 1.2 }), 80))
  out.push(mark('leaf', o, o, 225, leaf(o * 1.16, o * 0.5, { bend: 0, lobes: 2, hatch: false }), 40))
  for (const a of [150, 300]) out.push(mark('leaf', o, o, a, leaf(o * 0.98, o * 0.42, { bend: 0, lobes: 2, hatch: false }), 60))
  out.push(mark('boss', o, o, 0, flower(h.boss, T * 0.24), 0))
  return out
}

// What covers the join where two arms meet in the middle of a side.
export function boss(T, h) {
  const out = []
  for (const a of [0, 180]) out.push(mark('leaf', a ? -T * 0.1 : T * 0.1, 0, a, leaf(T * 0.62, T * 0.24, { bend: 0, lobes: h.lobes }), 830))
  for (const a of [90, 270]) out.push(mark('leaf', 0, 0, a, leaf(T * 0.44, T * 0.2, { bend: 0, lobes: 2, hatch: false }), 860))
  out.push(mark('boss', 0, 0, 0, flower(h.boss, T * 0.25), 900))
  return out
}

// ---- single pieces ----

// Leaves up both sides of a walked line.
function dress(w, h, { from = 0.1, to = 0.9, n = 6, size = 24, taper = 0.5, t = 0, l = 800, spread = 42, sides = [1, -1] }) {
  const out = []
  for (let i = 0; i < n; i++) {
    const u = from + ((to - from) * i) / Math.max(1, n - 1)
    const j = Math.round(u * (w.pts.length - 1))
    const s = sides[i % sides.length]
    const len = size * (1 - taper * (i / n))
    out.push(mark('leaf', ...w.pts[j], deg(w.turns[j]) + s * spread, leaf(len, len * h.slender, { bend: -s * h.bend * 0.8, lobes: h.lobes }), t + u * l + 30))
  }
  return out
}

// A tailpiece: the right half of a spray that starts at 0,0. It is mirrored to make the left half.
export function spray(h, S = 1, slow = 1) {
  const right = []
  const add = (x, y, a, [cx, cy, r, entry, dir, turns], w, t, l, dressing, bloom) => {
    const line = reach(x, y, a, cx * S, cy * S, r * S, entry, dir, turns)
    right.push(stem(line.pts, w, t * slow, l * slow))
    right.push(...dress(line, h, { ...dressing, size: dressing.size * S, t: t * slow, l: l * slow }))
    const e = line.pts.length - 1
    right.push(mark('bloom', ...line.pts[e], deg(line.turns[e]), flower(h.flower, bloom * S), (t + l) * slow))
    return (i) => [...line.pts[i], deg(line.turns[i])]
  }
  // the great volute; from its back a long arm outwards; under it a lesser one curling the other way
  const big = add(0, 0, -30, [104, -6, 38, 236, 1, 1.75], 5, 120, 900, { from: 0.08, to: 0.5, n: 6, size: 34, taper: 0.2, sides: [-1, 1, -1] }, 12)
  const arm = add(...big(19), [206, 24, 25, 262, 1, 1.6], 3.6, 480, 800, { from: 0.1, to: 0.62, n: 6, size: 28, taper: 0.3, sides: [-1, 1, -1] }, 9)
  add(0, 0, 62, [52, 62, 23, 176, -1, 1.6], 3.8, 260, 700, { from: 0.12, to: 0.56, n: 5, size: 25, taper: 0.2, sides: [1, 1, -1] }, 8)
  add(...arm(9), [142, 62, 13, 200, -1, 1.3], 2.6, 760, 460, { from: 0.16, to: 0.6, n: 3, size: 18, taper: 0.2 }, 5)
  const curl = (at, turn, side, t) => {
    const [x, y, a] = at
    right.push(hair(walk(x, y, a + turn, [[30 * S, (side * 0.6) / S, (side * 2) / S], [36 * S, (side * 5) / S, (side * 20) / S]], 2).pts, t * slow, 420 * slow))
  }
  curl(big(17), -34, -1, 560)
  curl(arm(16), -30, -1, 860)
  curl(arm(5), -40, -1, 700)
  const middle = []
  // the drop that points down the page, and the leaves that stand on top
  const drop = walk(0, 0, 90, [[96 * S, 0, 0]], 3)
  middle.push(stem(drop.pts, 3.4, 200 * slow, 640 * slow))
  for (const [u, n] of [[0.2, 26], [0.45, 24], [0.68, 19], [0.86, 14]])
    for (const s of [1, -1]) middle.push(mark('leaf', 0, 96 * S * u, 90 + s * 44, leaf(n * S, n * S * h.slender, { bend: -s * h.bend * 0.7, lobes: h.lobes }), (260 + 560 * u) * slow))
  middle.push(mark('bloom', 0, 96 * S, 90, flower('bud', 9 * S), 860 * slow))
  for (const s of [1, -1]) middle.push(mark('leaf', 0, 0, -90 + s * 42, leaf(40 * S, 13 * S, { bend: s * 0.6, lobes: h.lobes }), 220 * slow))
  middle.push(mark('leaf', 0, 0, -90, leaf(56 * S, 18 * S, { bend: 0, lobes: h.lobes + 1 }), 160 * slow))
  middle.push(mark('boss', 0, 0, 0, flower(h.boss, 16 * S), 0))
  return { right, middle }
}

// A sprig to lay beside a medallion or a line of type: a stem of length L with leaves in pairs.
export function sprig(h, L, size, bend = 0) {
  const w = walk(0, 0, 0, [[L * 0.62, bend, bend], [L * 0.38, bend * 2, (bend || 0.3) * 16]], 3)
  const e = w.pts.length - 1
  return [stem(w.pts, 2.6, 200, 700), ...dress(w, h, { from: 0.06, to: 0.72, n: Math.max(4, Math.round(L / 17)), size, taper: 0.3, t: 200, l: 700 }), mark('bloom', ...w.pts[e], deg(w.turns[e]), flower(h.flower, size * 0.24), 900)]
}

// The wreath around an oval: leaves laid along the ring from the foot up both sides. Right half only.
export function wreath(h, rx, ry, size) {
  const out = []
  const pts = []
  const n = 40
  for (let i = 0; i <= n; i++) {
    const a = Math.PI / 2 - (i / n) * Math.PI * 0.93
    pts.push([rx * Math.cos(a), ry * Math.sin(a)])
  }
  out.push(stem(pts, 2.4, 0, 900))
  const arc = Math.PI * Math.sqrt((rx * rx + ry * ry) / 2)
  const count = Math.round(arc / (size * 0.62))
  for (let i = 0; i < count; i++) {
    const u = 0.03 + (0.94 * i) / count
    const j = Math.min(n - 1, Math.round(u * n))
    const a = deg(Math.atan2(pts[j + 1][1] - pts[j][1], pts[j + 1][0] - pts[j][0]))
    const s = i % 2 ? 1 : -1
    out.push(mark('leaf', ...pts[j], a + s * 30, leaf(size, size * h.slender, { bend: -s * h.bend * 0.6, lobes: h.lobes, hatch: size > 20 }), u * 860))
  }
  return out
}

// The vine in the square of a decorated initial, 100 by 100. `behind` is drawn first, then the letter, then `before`.
export function vine(seed) {
  const h = hand(`${seed} initial`)
  const c = chance(`${seed} vine`)
  const j = (n, by = 2.5) => n + c.between(-by, by)
  const grow = (x, y, a, to, w, t, l, dressing) => {
    const line = reach(x, y, a, ...to)
    const e = line.pts.length - 1
    return {
      at: (i) => [...line.pts[i], deg(line.turns[i])],
      parts: [stem(line.pts, w, t, l), ...dress(line, h, { size: 17, taper: 0.15, t, l, ...dressing }), mark('bloom', ...line.pts[e], deg(line.turns[e]), flower(h.flower, 6), t + l)],
    }
  }
  const up = grow(4, 104, -100, [j(19), j(27), 15, 184, 1, 1.6], 4, 60, 640, { from: 0.1, to: 0.62, n: 6, sides: [-1, 1] })
  const across = grow(...up.at(5).slice(0, 2), 8, [j(80), j(72), 16, 262, 1, 1.6], 4, 260, 700, { from: 0.08, to: 0.62, n: 7, sides: [1, -1] })
  const back = grow(...across.at(6).slice(0, 2), -64, [j(80), j(24), 15, 96, -1, 1.6], 3.4, 480, 620, { from: 0.14, to: 0.62, n: 5, sides: [1, -1] })
  const foot = grow(...up.at(2).slice(0, 2), -6, [j(37), 87, 9, 268, 1, 1.4], 3, 240, 460, { from: 0.1, to: 0.5, n: 2, size: 14 })
  return { behind: [...foot.parts, ...up.parts, ...back.parts], before: across.parts }
}

// ---- repeating rules ----

// One unit of a decorated rule, `size` wide and 14 high, with its middle at 7.
export function ruleUnit(kind) {
  switch (kind) {
    case 'wave':
      return { size: 28, lines: 'M0 7C5 -1 9 -1 14 7S23 15 28 7M0 7C5 15 9 15 14 7S23 -1 28 7', solids: `${ring(1.7, 7, 7)}${ring(1.7, 21, 7)}` }
    case 'leaves':
      return { size: 24, lines: 'M0 7H24M3 7C6 1 12 1 15 3C13 6 9 7 3 7ZM11 7C14 13 20 13 23 11C21 8 17 7 11 7Z', solids: '' }
    case 'rings':
      return { size: 20, lines: `${ring(5.4, 10, 7)}M0 7H4.6M15.4 7H20`, solids: ring(2, 10, 7) }
    case 'chevron':
      return { size: 18, lines: 'M0 12L9 2L18 12M4.5 12L9 7L13.5 12M0 13.4H18', solids: ring(1.3, 0, 4) + ring(1.3, 18, 4) }
    default:
      return { size: 24, lines: 'M5 7L12 2L19 7L12 12ZM0 7H5M19 7H24', solids: `M9 7L12 5L15 7L12 9Z${ring(1.4, 0, 7)}${ring(1.4, 24, 7)}` }
  }
}
