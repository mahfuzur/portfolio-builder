// The chart itself: an invented coast, a field of pressure, and the lines through it.
// Everything here is plain numbers in and path strings out, so the build and the browser draw the same picture.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const smooth = (a, b, v) => {
  const x = clamp((v - a) / (b - a || 1e-6), 0, 1)
  return x * x * (3 - 2 * x)
}
const TAU = Math.PI * 2
const turn = (a) => a - TAU * Math.round(a / TAU)
const r1 = (v) => Math.round(v * 10) / 10

function hash(text) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}
function dice(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function noise(seed) {
  const at = (x, y) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ seed
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
  }
  return (x, y) => {
    const i = Math.floor(x)
    const j = Math.floor(y)
    const u = smooth(0, 1, x - i)
    const v = smooth(0, 1, y - j)
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
  }
}

/* ---------- lines through a grid of values ---------- */

// Each cell joins the edges a line enters and leaves by, always with the higher side on its left,
// so the pieces of one line can be followed end to end. Edges: 0 top, 1 right, 2 bottom, 3 left.
const JOIN = [[], [2, 3], [1, 2], [1, 3], [0, 1], null, [0, 2], [0, 3], [3, 0], [2, 0], null, [1, 0], [3, 1], [2, 1], [3, 2], []]

export function lines(g, level, digits = 1) {
  const { p, nx, ny, cell, ox, oy, next, back } = g
  const mark = []
  const link = (a, b) => {
    next[a] = b + 1
    back[b] = a + 1
    mark.push(a, b)
  }
  const flat = nx * ny
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const k = j * nx + i
      const a = p[k]
      const b = p[k + 1]
      const c = p[k + nx + 1]
      const d = p[k + nx]
      const kind = (a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0)
      if (kind === 0 || kind === 15) continue
      const edge = [k, flat + k + 1, k + nx, flat + k]
      if (kind === 5 || kind === 10) {
        const mid = (a + b + c + d) / 4 > level
        const pairs = kind === 10 ? (mid ? [1, 0, 3, 2] : [3, 0, 1, 2]) : mid ? [0, 3, 2, 1] : [0, 1, 2, 3]
        link(edge[pairs[0]], edge[pairs[1]])
        link(edge[pairs[2]], edge[pairs[3]])
      } else link(edge[JOIN[kind][0]], edge[JOIN[kind][1]])
    }
  }
  const at = (e) => {
    const down = e >= flat
    const k = down ? e - flat : e
    const i = k % nx
    const j = (k - i) / nx
    const q = clamp((level - p[k]) / ((down ? p[k + nx] : p[k + 1]) - p[k] || 1e-9), 0, 1)
    return [ox + (i + (down ? 0 : q)) * cell, oy + (j + (down ? q : 0)) * cell]
  }
  const f = 10 ** digits
  const n = (v) => Math.round(v * f) / f
  let out = ''
  const follow = (first) => {
    const pts = []
    let e = first
    do {
      pts.push(at(e))
      const to = next[e] - 1
      next[e] = 0
      back[e] = 0
      e = to
    } while (e >= 0 && e !== first)
    const loop = e === first
    if (pts.length < (loop ? 4 : 2)) return
    // curves through the middles of the pieces, so no corner shows
    const mid = (u, v) => `${n((u[0] + v[0]) / 2)} ${n((u[1] + v[1]) / 2)}`
    if (loop) {
      out += `M${mid(pts[pts.length - 1], pts[0])}`
      for (let i = 0; i < pts.length; i++) out += `Q${n(pts[i][0])} ${n(pts[i][1])} ${mid(pts[i], pts[(i + 1) % pts.length])}`
      out += 'Z'
    } else {
      out += `M${n(pts[0][0])} ${n(pts[0][1])}`
      for (let i = 1; i < pts.length - 1; i++) out += `Q${n(pts[i][0])} ${n(pts[i][1])} ${mid(pts[i], pts[i + 1])}`
      out += `L${n(pts[pts.length - 1][0])} ${n(pts[pts.length - 1][1])}`
    }
  }
  for (const e of mark) if (next[e] && !back[e]) follow(e)
  for (const e of mark) if (next[e]) follow(e)
  for (const e of mark) next[e] = back[e] = 0
  return out
}

function grid(W, H, cell, pad) {
  const nx = Math.ceil(W / cell) + 1 + pad * 2
  const ny = Math.ceil(H / cell) + 1 + pad * 2
  return { nx, ny, cell, ox: -pad * cell, oy: -pad * cell, p: new Float32Array(nx * ny), next: new Int32Array(nx * ny * 2), back: new Int32Array(nx * ny * 2) }
}

/* ---------- the land, and where everything stands on it ---------- */

const wide = (text, px) => [...text].reduce((w, c) => w + (c.codePointAt(0) > 0x2e80 ? px : /[iljt.,' ]/.test(c) ? px * 0.32 : /[A-ZMW]/.test(c) ? px * 0.7 : px * 0.55), 0)
// how much room a label takes when it wraps at `max`
function room(text, px, max) {
  const w = wide(text, px)
  return { w: Math.min(w + 4, max), h: Math.min(3, Math.ceil(w / (max * 0.88))) * px * 1.2 }
}
const hits = (a, b, gap = 0) => a.x < b.x + b.w + gap && a.x + a.w + gap > b.x && a.y < b.y + b.h + gap && a.y + a.h + gap > b.y
const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))

// boxes: the title, the wind rose and the "issued by" box, so that nothing is drawn where they stand
export function survey(m, W, H, boxes) {
  const seed = hash(m.name)
  const roll = dice(seed)
  const S = Math.sqrt(W * H)
  const small = S < 520
  const flip = m.rtl
  const n1 = noise(seed)
  const n2 = noise(seed ^ 0x5bd1e995)
  const bend = roll() * 6.28

  const height = (x, y) => {
    const u = flip ? 1 - x / W : x / W
    const v = y / H
    const spine = 0.64 - 0.24 * u + 0.05 * Math.sin(u * 5 + bend)
    const X = (x / S) * 3.1
    const Y = (y / S) * 3.1
    const rough = n1(X, Y) * 0.56 + n1(X * 2.3 + 9, Y * 2.3) * 0.26 + n2(X * 5.2, Y * 5.2) * 0.12 + n2(X * 11, Y * 11) * 0.06 - 0.5
    return 0.72 - Math.abs(v - spine) / 0.36 + rough * 2.1
  }
  const g = grid(W, H, small ? 4 : 6, 3)
  for (let j = 0; j < g.ny; j++)
    for (let i = 0; i < g.nx; i++) {
      const edge = i === 0 || j === 0 || i === g.nx - 1 || j === g.ny - 1
      g.p[j * g.nx + i] = edge ? -3 : height(g.ox + i * g.cell, g.oy + j * g.cell)
    }
  const coast = lines(g, 0)

  // a net of meridians and parallels, drawn as if the page were part of a globe
  let net = ''
  const pole = { x: W * 0.5, y: -H * 1.5 }
  const reach = Math.hypot(W, H * 2.6)
  for (let a = -40; a <= 40; a += 8) {
    const q = (a * Math.PI) / 180
    net += `M${r1(pole.x + Math.sin(q) * H * 1.2)} ${r1(pole.y + Math.cos(q) * H * 1.2)}L${r1(pole.x + Math.sin(q) * reach)} ${r1(pole.y + Math.cos(q) * reach)}`
  }
  for (let k = 1; k < 6; k++) {
    const r = H * (1.5 + k * 0.2)
    net += `M${r1(pole.x - r)} ${r1(pole.y)}A${r1(r)} ${r1(r)} 0 0 0 ${r1(pole.x + r)} ${r1(pole.y)}`
  }

  // stations, west to east in the order the work happened, so a career crosses the map once
  const n = m.systems.length
  const padX = small ? 40 : 70
  const far = Math.min(0.3 * W, 0.44 * S)
  const near = Math.min(0.26 * S, (0.75 * S) / Math.sqrt(n + 1))
  const px = small ? 12.5 : 13.5
  const spots = []
  const blocked = (x, y, gap) => boxes.some((b) => hits({ x: x - 1, y: y - 1, w: 2, h: 2 }, b, gap))
  const spotFor = (i, count) => {
    const q = count === 1 ? 0.5 : i / (count - 1)
    const goal = padX + (W - 2 * padX) * (0.06 + 0.88 * (flip ? 1 - q : q))
    let best = null
    for (let k = 0; k < 420; k++) {
      const x = padX + roll() * (W - 2 * padX)
      const y = (small ? 56 : 80) + roll() * (H - (small ? 86 : 140))
      let cost = (Math.abs(x - goal) / W) * 3.2 + (Math.abs(y - H * 0.52) / H) * 1.9
      cost += Math.max(0, 1 - Math.min(x, W - x, y - 34, H - y) / (0.21 * S)) * 1.3
      if (height(x, y) < 0.1) cost += 5
      if (blocked(x, y, small ? 14 : 26)) cost += 9
      if (blocked(x, y - 34, small ? 6 : 14)) cost += 5
      spots.forEach((s, j) => {
        const d = Math.hypot(s.x - x, s.y - y)
        const want = j === i - 1 ? Math.max(near, Math.min(far, (2.2 * W) / n)) : near
        if (d < want) cost += (1 - d / want) * (j === i - 1 ? 3.4 : 4.4)
      })
      if (!best || cost < best.cost) best = { x, y, cost }
    }
    return best
  }
  for (let i = 0; i < n; i++) spots.push(spotFor(i, n))
  // with no job and no school the projects still need somewhere to come from
  const home = n ? null : spotFor(0, 1)

  // names beside the stations: the side with the most room, given the boxes and the stations on either side in time
  const max = small ? 104 : 150
  const stations = spots.map((s, i) => {
    const size = room(m.systems[i].name, px, max)
    const sides = {
      right: { x: s.x + 13, y: s.y - size.h / 2 },
      left: { x: s.x - 13 - size.w, y: s.y - size.h / 2 },
      below: { x: s.x - size.w / 2, y: s.y + 12 },
    }
    let best = null
    for (const [side, at] of Object.entries(sides)) {
      const box = { ...at, ...size }
      let cost = side === (flip ? 'left' : 'right') ? 0 : side === 'below' ? 40 : 60
      for (const b of boxes) cost += overlap(box, b) * 4
      cost += Math.max(0, 6 - box.x) * 60 + Math.max(0, box.x + box.w - W + 6) * 60 + Math.max(0, box.y + box.h - H + 6) * 60
      for (const j of [i - 2, i - 1, i + 1]) if (spots[j]) cost += overlap(box, { x: spots[j].x - 18, y: spots[j].y - 54, w: 36, h: 68 }) * 2
      if (!best || cost < best.cost) best = { side, box, cost }
    }
    return { x: s.x, y: s.y, side: best.side, box: best.box }
  })
  for (let i = 1; i < n; i++) {
    // two neighbours whose names would still touch: put the later one underneath
    const a = stations[i - 1]
    const b = stations[i]
    if (hits(a.box, b.box, 2)) {
      const low = { ...b.box, x: b.x - b.box.w / 2, y: b.y + 12 }
      if (!hits(a.box, low, 2) && low.x > 4 && low.x + low.w < W - 4 && low.y + low.h < H - 4 && !boxes.some((o) => hits(low, o))) Object.assign(b, { side: 'below', box: low })
    }
  }

  // the standing high: life outside work, over the widest open water
  let calm = null
  if (m.outside || m.side) {
    for (let k = 0; k < 900; k++) {
      const x = 34 + roll() * (W - 68)
      const y = 40 + roll() * (H - 80)
      let clear = Math.min(x, W - x, y, H - y) * 1.3
      for (const b of boxes) clear = Math.min(clear, Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h)))
      for (const s of stations) clear = Math.min(clear, Math.hypot(s.x - x, s.y - 20 - y) * 0.72, Math.hypot(Math.max(s.box.x - x, 0, x - s.box.x - s.box.w), Math.max(s.box.y - y, 0, y - s.box.y - s.box.h)))
      const score = Math.min(clear, S * 0.2) + (height(x, y) < -0.05 ? S * 0.05 : 0)
      if (!calm || score > calm.score) calm = { x, y, clear, score }
    }
    if (calm.clear < (small ? 34 : 48)) calm = null
  }

  // fronts: each looks for a bearing where its line and its name have room
  const reachOf = (small ? 0.36 : 0.31) * S
  const fronts = []
  for (const f of m.fronts) {
    const base = stations[f.parent] || home
    const from = { x: base.x, y: base.y - (stations[f.parent] ? 30 : 0) }
    const size = room(f.name, px, small ? 100 : 140)
    let best = null
    for (let k = 0; k < 16; k++) {
      for (const len of [1, 0.8, 0.62]) {
        const theta = (k / 16) * Math.PI * 2
        const L = reachOf * len
        const curl = 0.75
        let cost = (1 - len) * 90 + Math.abs(turn(theta - (f.warm ? 0.5 : 2.2))) * 14
        for (const sweep of [0, -0.45]) {
          const tip = bow(from, theta + sweep, curl, L, 1)
          const box = labelBox(tip, from, size, W, H)
          if (tip.x < 12 || tip.x > W - 12 || tip.y < 16 || tip.y > H - 16) cost += 260
          for (const b of boxes) cost += overlap(box, b) * 0.6 + (hits({ x: tip.x, y: tip.y, w: 1, h: 1 }, b, 6) ? 200 : 0)
          for (const j of [f.parent - 1, f.parent, f.parent + 1]) if (stations[j]) cost += overlap(box, stations[j].box) * 0.5 + overlap(box, { x: stations[j].x - 20, y: stations[j].y - 56, w: 40, h: 70 }) * 0.4
          for (const o of stations) cost += overlap(box, { x: o.x - 10, y: o.y - 10, w: 20, h: 20 }) * 0.6
          if (calm) cost += overlap(box, { x: calm.x - 48, y: calm.y - 24, w: 96, h: 64 }) * 0.6
          for (const mid of [0.12, 0.2, 0.35, 0.5, 0.65, 0.8]) {
            const q = bow(from, theta + sweep, curl, L, mid)
            for (const b of boxes) if (hits({ x: q.x, y: q.y, w: 1, h: 1 }, b, 4)) cost += 120
            if (Math.hypot(q.x - base.x, q.y - base.y) < 15) cost += 70
            if (hits({ x: q.x - 5, y: q.y - 5, w: 10, h: 10 }, box)) cost += 70
            for (const j of [f.parent - 1, f.parent + 1]) if (stations[j] && hits({ x: q.x - 3, y: q.y - 3, w: 6, h: 6 }, stations[j].box)) cost += 30
            if (stations[f.parent] && hits({ x: q.x - 5, y: q.y - 5, w: 10, h: 10 }, stations[f.parent].box, 2)) cost += 90
          }
          for (const o of fronts.slice(-3)) {
            if (o.parent !== f.parent) cost += overlap(box, o.box) * 0.3
            else cost += overlap(box, o.box) * 0.6 + overlap(box, o.later) * 0.6 + Math.max(0, 1.1 - Math.abs(turn(theta - o.theta))) * 170
          }
        }
        if (!best || cost < best.cost) best = { cost, theta, L, curl }
      }
    }
    const tip = bow(from, best.theta, best.curl, best.L, 1)
    // where its name stands when it leaves, and where it has swung to a couple of years on
    const swung = bow(from, best.theta - 0.45, best.curl, best.L, 1)
    fronts.push({ ...best, parent: f.parent, from, size, box: labelBox(tip, from, size, W, H), later: labelBox(swung, from, size, W, H) })
  }

  // the side project: a front that stays where it is, round the standing high
  let still = null
  if (m.side) {
    const c = calm || { x: (stations[n - 1] || home).x, y: (stations[n - 1] || home).y - 30 }
    const size = room(m.side.name, px, small ? 110 : 150)
    const R = calm ? clamp(calm.clear * 0.95, small ? 44 : 62, S * 0.15) : S * 0.17
    let best = null
    for (let k = 0; k < 24; k++) {
      const theta = (k / 24) * Math.PI * 2
      const pts = []
      for (let i = 0; i <= 24; i++) {
        const a = theta + (i / 24 - 0.5) * 2.1
        const r = R * (1 + 0.22 * Math.sin((i / 24) * Math.PI * 2))
        pts.push([c.x + Math.cos(a) * r, c.y + Math.sin(a) * r])
      }
      const out = { x: c.x + Math.cos(theta) * (R + 10), y: c.y + Math.sin(theta) * (R + 10) }
      const box = labelBox(out, c, size, W, H)
      let cost = Math.abs(turn(theta + Math.PI / 2)) * 4
      for (const q of pts) {
        if (q[0] < 8 || q[0] > W - 8 || q[1] < 8 || q[1] > H - 8) cost += 30
        if (hits({ x: q[0] - 6, y: q[1] - 6, w: 12, h: 12 }, box)) cost += 24
        for (const b of boxes) if (hits({ x: q[0], y: q[1], w: 1, h: 1 }, b, 4)) cost += 30
        for (const s of stations) if (hits({ x: q[0] - 4, y: q[1] - 4, w: 8, h: 8 }, s.box)) cost += 14
        const s = stations[n - 1]
        if (s && Math.hypot(q[0] - s.x, q[1] - s.y + 14) < 40) cost += 30
        if (calm && Math.abs(q[0] - c.x) < 54 && q[1] > c.y && q[1] < c.y + 46) cost += 30
      }
      for (const b of boxes) cost += overlap(box, b) * 0.6
      for (const s of stations.slice(-2)) cost += overlap(box, s.box) * 0.5 + overlap(box, { x: s.x - 20, y: s.y - 56, w: 40, h: 70 }) * 0.4
      for (const f of fronts.slice(-2)) {
        cost += (overlap(box, f.box) + overlap(box, f.later)) * 0.5
        for (const q of pts) if (hits({ x: q[0] - 6, y: q[1] - 6, w: 12, h: 12 }, f.box) || hits({ x: q[0] - 6, y: q[1] - 6, w: 12, h: 12 }, f.later)) cost += 26
        for (const sweep of [0, -0.45])
          for (let k = 2; k <= 10; k++) {
            const q = bow(f.from, f.theta + sweep, f.curl, f.L, k / 10)
            if (hits({ x: q.x - 6, y: q.y - 6, w: 12, h: 12 }, box)) cost += 22
            if (pts.some((o) => Math.hypot(o[0] - q.x, o[1] - q.y) < 16)) cost += 14
          }
      }
      if (calm) cost += overlap(box, { x: calm.x - 46, y: calm.y - 24, w: 92, h: 60 }) * 0.4
      if (!best || cost < best.cost) best = { cost, pts, box }
    }
    still = { ...twoSided(best.pts, small ? 5 : 6.5), x: best.box.x + best.box.w / 2, y: best.box.y + best.box.h / 2 }
  }

  return { m, W, H, S, small, flip, wet: (x, y) => height(x, y) < 0, coast, net, stations, home, calm, fronts, still, waves: [0, 1, 2, 3].map(() => roll() * 6.28), g: grid(W, H, small ? 6 : 8, 1) }
}

// Whether the name beside a neighbouring station would run into a name or a front on the chart at this stop.
export function crowded(L, show, i, stop) {
  const box = L.stations[i].box
  const onChart = (f, k) => f.from <= stop.y && f.gone > stop.t && (hits(box, L.fronts[k].box) || hits(box, L.fronts[k].later) || across(L, L.fronts[k], box))
  if (L.m.fronts.some(onChart)) return true
  return L.stations.some((s, j) => j !== i && (show[j] === 'on' || (show[j] === 'past' && show[i] === 'next')) && hits(box, s.box, 1))
}
const across = (L, f, box) =>
  [0, -0.25, -0.45].some((sweep) => [0.2, 0.35, 0.5, 0.65, 0.8, 0.95].some((q) => {
    const p = bow(f.from, f.theta + sweep, f.curl, f.L, q)
    return hits({ x: p.x - 3, y: p.y - 3, w: 6, h: 6 }, box)
  }))

/* ---------- fronts ---------- */

// a point `q` of the way along a front. The outer end trails behind, as if the system were turning.
function bow(c, theta, curl, L, q) {
  const a = theta + curl * q ** 1.4
  return { x: c.x + Math.cos(a) * L * q, y: c.y + Math.sin(a) * L * q }
}
function labelBox(tip, from, size, W, H) {
  const dx = tip.x - from.x
  const dy = tip.y - from.y
  const d = Math.hypot(dx, dy) || 1
  const x = tip.x + (dx / d) * (size.w / 2 + 9) - size.w / 2
  const y = tip.y + (dy / d) * (size.h / 2 + 11) - size.h / 2
  return { x: clamp(x, 6, W - size.w - 6), y: clamp(y, 6, H - size.h - 6), w: size.w, h: size.h }
}

const walk = (pts) => {
  const at = [0]
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  return {
    length: at[at.length - 1],
    point(s) {
      let i = 1
      while (i < at.length - 1 && at[i] < s) i++
      const q = (s - at[i - 1]) / (at[i] - at[i - 1] || 1)
      const d = at[i] - at[i - 1] || 1
      return { x: pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * q, y: pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * q, tx: (pts[i][0] - pts[i - 1][0]) / d, ty: (pts[i][1] - pts[i - 1][1]) / d }
    },
  }
}
// a triangle or a half circle on one side of the line
function tooth(p, size, round, side) {
  const ax = p.x - p.tx * size
  const ay = p.y - p.ty * size
  const bx = p.x + p.tx * size
  const by = p.y + p.ty * size
  if (round) return `M${r1(ax)} ${r1(ay)}A${size} ${size} 0 0 ${side > 0 ? 0 : 1} ${r1(bx)} ${r1(by)}Z`
  return `M${r1(ax)} ${r1(ay)}L${r1(p.x - p.ty * size * 1.55 * side)} ${r1(p.y + p.tx * size * 1.55 * side)}L${r1(bx)} ${r1(by)}Z`
}
const trace = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${r1(p[0])} ${r1(p[1])}`).join('')

function twoSided(pts, size) {
  const w = walk(pts)
  const step = size * 4
  const count = Math.max(2, Math.floor(w.length / step))
  const line = ['', '']
  const teeth = ['', '']
  for (let k = 0; k < count; k++) {
    const a = (k / count) * w.length
    const b = ((k + 1) / count) * w.length
    const piece = []
    for (let i = 0; i <= 5; i++) {
      const p = w.point(a + ((b - a) * i) / 5)
      piece.push([p.x, p.y])
    }
    line[k % 2] += trace(piece)
    teeth[k % 2] += tooth(w.point((a + b) / 2), size, k % 2 === 1, k % 2 ? -1 : 1)
  }
  return { line, teeth }
}

/* ---------- one moment of weather ---------- */

// how far a front trails, a hundredth of its length at a time
const TRAIL = Array.from({ length: 131 }, (_, i) => (i / 100) ** 1.4)

export function envelope(s, t) {
  const up = smooth(s.start - s.ramp, s.start + s.ramp, t)
  return s.open ? up : up * (1 - smooth(s.end - s.ramp, s.end + s.ramp, t))
}

const REST = 3 // the lines a system has before its first year is counted

export function weather(L, t, digits = 1) {
  const { m, W, H, S, small, flip, stations, g, waves } = L
  const way = flip ? -1 : 1
  const R0 = (small ? 0.2 : 0.165) * S

  const centres = m.systems.map((s, i) => {
    const e = envelope(s, t)
    const st = stations[i]
    // a system comes in from the west, stands over its station, and leaves to the east
    const late = t > (s.start + s.end) / 2
    const off = (1 - e) ** 1.6
    const x = clamp(st.x + off * (late ? 1 : -1) * way * 0.09 * W, 22, W - 22)
    const y = Math.max(20, st.y - 30 - off * 0.045 * H)
    const years = clamp(t, s.start, s.end) - s.born
    return {
      s,
      e,
      x,
      y,
      // its fronts are drawn from here, and stay on the chart a while after it has gone
      root: { x: st.x + (x - st.x) * Math.min(1, e * 2), y: st.y - 30 + (y - st.y + 30) * Math.min(1, e * 2) },
      sign: s.sign,
      goal: (m.years ? REST + years / m.unit : 4.6) * e,
      R: R0 * (0.92 + 0.05 * Math.min(6, m.years ? years / m.unit : 3)),
      lean: i * 1.7 + (t - m.t0) * 0.32,
      arms: [],
    }
  })

  const fronts = m.fronts.map((f, i) => {
    const plan = L.fronts[i]
    const c = centres[f.parent]
    const from = c ? c.root : L.home
    const begin = Math.max(f.start, f.end - 3)
    const grow = 0.6 * smooth(begin - 0.05, Math.max(begin + 0.1, f.end - 0.2), t) + 0.4 * smooth(f.end - 0.35, Math.min(f.end + 0.12, m.tMax), t)
    const o = Math.min(1, grow * 5) * (1 - smooth(f.gone, f.gone + 0.6, t))
    if (o < 0.02) return { o: 0 }
    const sweep = -0.45 * smooth(f.end, f.end + 2.2, t) + 0.5 * (1 - grow)
    const theta = plan.theta + sweep
    const len = plan.L * grow
    if (c) c.arms.push({ theta, curl: plan.curl, L: plan.L, k: o * Math.min(1, grow * 1.6) })
    const pts = []
    for (let k = 1; k <= 26; k++) {
      const p = bow(from, theta, plan.curl * (0.6 + 0.4 * grow), len, k / 26)
      if (Math.hypot(p.x - from.x, p.y - from.y) > (c ? 17 : 4)) pts.push([p.x, p.y])
    }
    if (pts.length < 3) return { o: 0 }
    const size = small ? 5 : 6.5
    const w = walk(pts)
    let teeth = ''
    for (let s = size * 1.6; s < w.length - size * 0.8; s += size * (f.warm ? 3.7 : 3.4)) teeth += tooth(w.point(s), size, f.warm, -1)
    const end = pts[pts.length - 1]
    const box = labelBox({ x: end[0], y: end[1] }, from, plan.size, W, H)
    return { o, line: trace(pts), teeth, box, x: box.x + box.w / 2, y: box.y + box.h / 2 }
  })

  const act = centres.filter((c) => c.e > 0.01)
  if (L.calm) act.push({ e: 1, x: L.calm.x, y: L.calm.y, sign: 1, goal: 2.7 + 0.2 * Math.sin(t * 1.3 + waves[0]), R: clamp(L.calm.clear * 0.95, R0 * 0.45, R0), lean: t * 0.2, arms: [] })

  // the slack lines of an empty sea: three long waves and a slope, all moving with time
  const swells = [
    [1.1, 2.1, 1.7, waves[1] - t * 0.55],
    [0.75, -1.9, 3.4, waves[2] + t * 0.4],
    [0.45, 4.7, 2.2, waves[3] - t * 0.8],
  ]
  const back = (x, y) => {
    const u = (x / S) * way
    const v = y / S
    let sum = 1.5 * (v - 0.5)
    for (const [size, a, b, c] of swells) sum += size * Math.sin(a * u + b * v + c)
    return sum
  }
  for (const c of act) {
    c.c2 = Math.cos(2 * c.lean)
    c.s2 = Math.sin(2 * c.lean)
    c.c3 = Math.cos(2.1 * c.lean)
    c.s3 = Math.sin(2.1 * c.lean)
  }
  const pull = (c, x, y) => {
    const dx = x - c.x
    const dy = y - c.y
    let r = Math.sqrt(dx * dx + dy * dy) || 1e-6
    // not quite round (these are the cosines of twice and three times the bearing) ...
    const co = dx / r
    const si = dy / r
    const co2 = co * co - si * si
    const si2 = 2 * co * si
    let q = 1 + 0.13 * (co2 * c.c2 + si2 * c.s2) + 0.05 * ((co2 * co - si2 * si) * c.c3 - (si2 * co + co2 * si) * c.s3)
    // ... and drawn out along each front, where the lines bend sharply
    if (c.arms.length) {
      const a = Math.atan2(dy, dx)
      for (const arm of c.arms) {
        const d = Math.abs(turn(a - arm.theta - arm.curl * TRAIL[Math.min(130, (r / arm.L) * 100) | 0]))
        if (d < 1.6) q += 0.42 * arm.k * Math.exp(-d / 0.32 - 2.2 * Math.max(0, r / arm.L - 1)) * (r / (r + 24))
      }
    }
    r /= q * c.R
    r *= r
    return (r < 14 ? 0.66 * Math.exp(-0.62 * r) : 0) + 0.34 / (1 + 0.55 * r)
  }
  // each centre is set so deep that the lines round it come out one to a year
  for (const c of act) c.A = c.goal
  for (let pass = 0; pass < 3; pass++)
    for (const c of act) {
      c.rest = back(c.x, c.y)
      for (const o of act) if (o !== c) c.rest += o.sign * o.A * pull(o, c.x, c.y)
      c.A = Math.max(0, c.goal - c.sign * c.rest * c.e)
    }
  const own = act.map(() => 0)
  const near = act.map(() => 0)
  const P = (x, y, ground = back(x, y)) => {
    let v = ground
    for (let i = 0; i < act.length; i++) {
      own[i] = act[i].sign * act[i].A * pull(act[i], x, y)
      v += own[i]
    }
    // close to a centre everything else is levelled, so that the letter stands at the true middle of its rings
    const sum = v
    for (let i = 0; i < act.length; i++) {
      const c = act[i]
      const far = ((x - c.x) * (x - c.x) + (y - c.y) * (y - c.y)) / (c.R * c.R * 0.9)
      near[i] = far < 9 ? c.e * Math.exp(-far) : 0
    }
    for (let i = 0; i < act.length; i++) {
      if (!near[i]) continue
      let k = near[i]
      for (let j = 0; j < act.length; j++) if (j !== i) k *= 1 - near[j]
      v += (own[i] + act[i].rest - sum) * k
    }
    return v
  }

  let lo = Infinity
  let hi = -Infinity
  // the waves are the same along every row but for a shift, so their sines are worked out once
  const across = swells.map(([, a]) => Array.from({ length: g.nx }, (_, i) => [Math.sin((a * way * (g.ox + i * g.cell)) / S), Math.cos((a * way * (g.ox + i * g.cell)) / S)]))
  for (let j = 0; j < g.ny; j++) {
    const y = g.oy + j * g.cell
    const down = swells.map(([size, , b, c]) => [size * Math.sin((b * y) / S + c), size * Math.cos((b * y) / S + c)])
    for (let i = 0; i < g.nx; i++) {
      let ground = 1.5 * (y / S - 0.5)
      for (let k = 0; k < 3; k++) ground += across[k][i][0] * down[k][1] + across[k][i][1] * down[k][0]
      const v = P(g.ox + i * g.cell, y, ground)
      g.p[j * g.nx + i] = v
      if (v < lo) lo = v
      if (v > hi) hi = v
    }
  }
  let iso = ''
  for (let level = Math.ceil(lo); level < hi; level++) iso += lines(g, level + 1e-4, digits)

  // the years written on the lines, stepping round so that no two are side by side
  const rings = []
  const taken = fronts.filter((f) => f.o > 0.3).map((f) => f.box)
  if (L.calm) taken.push({ x: L.calm.x - 46, y: L.calm.y - 18, w: 92, h: 52 })
  if (m.years)
    for (const c of act) {
      if (!c.s || !c.s.dated || c.e < 0.8) continue
      const st = stations[c.s.i]
      const names = [...taken, ...[-1, 0, 1].flatMap((d) => stations[c.s.i + d]?.box || [])]
      let angle = st.side === 'right' ? 3.5 : st.side === 'left' ? -0.5 : 3.7
      const dir = st.side === 'left' ? -1 : 1
      let last = 0
      for (let level = Math.floor(c.goal); level >= REST; level--) {
        const year = c.s.born + (level - REST) * m.unit
        let r = last + 4
        const cx = Math.cos(angle)
        const sy = Math.sin(angle)
        while (r < c.R * 2.6 && c.sign * P(c.x + cx * r, c.y + sy * r) > level) r += 2
        if (r >= c.R * 2.6) break
        const x = c.x + cx * r
        const y = c.y + sy * r
        if (r > 25 && r - last > 11 && x > 16 && x < W - 16 && y > 12 && y < H - 10 && !names.some((b) => hits({ x: x - 14, y: y - 6, w: 28, h: 12 }, b))) {
          rings.push({ x: r1(x), y: r1(y), text: String(year), sea: L.wet(x, y), o: smooth(0.8, 0.97, c.e) })
          last = r
          angle += dir * 0.5
        }
      }
    }

  // the wind at each station blows along the lines, harder where they are close
  const barbs = stations.map((s) => {
    const gx = (P(s.x + 6, s.y) - P(s.x - 6, s.y)) / 12
    const gy = (P(s.x, s.y + 6) - P(s.x, s.y - 6)) / 12
    const k = Math.hypot(gx, gy) || 1e-6
    const ux = (-gy / k) * way
    const uy = (gx / k) * way
    const len = small ? 15 : 19
    let d = `M${r1(s.x + ux * 5)} ${r1(s.y + uy * 5)}L${r1(s.x + ux * len)} ${r1(s.y + uy * len)}`
    const count = clamp(Math.round(k * 55), 1, 3)
    for (let i = 0; i < count; i++) {
      const q = len - i * 4
      d += `M${r1(s.x + ux * q)} ${r1(s.y + uy * q)}L${r1(s.x + ux * (q + 2) - uy * 7)} ${r1(s.y + uy * (q + 2) + ux * 7)}`
    }
    return d
  })

  return {
    iso,
    rings,
    barbs: barbs.join(''),
    letters: centres.map((c) => ({ x: r1(c.x), y: r1(c.y), sea: L.wet(c.x, c.y), o: smooth(0.08, 0.36, c.e) })),
    fronts,
    still: L.still ? smooth(m.tMax - 0.9, m.tMax - 0.1, t) : 0,
  }
}
