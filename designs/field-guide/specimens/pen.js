// The pen every specimen is drawn with. A specimen is a set of named parts, and each part keeps its
// own ink lines, its own wash of colour and one point a leader line can reach for. Nothing here
// touches the browser: the same words give the same drawing during the build and on the page.

export function hash(text) {
  let h = 1779033703 ^ text.length
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return (h ^ (h >>> 16)) >>> 0
}

// a seeded source of chance, with the few ways of asking that the drawings need
export function chance(seed) {
  let a = seed >>> 0
  const r = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  r.between = (lo, hi) => lo + (hi - lo) * r()
  r.whole = (lo, hi) => Math.floor(lo + (hi - lo + 1) * r())
  r.pick = (list) => list[Math.floor(r() * list.length)]
  r.side = () => (r() < 0.5 ? -1 : 1)
  return r
}

export const TAU = Math.PI * 2
export const rad = (deg) => (deg * Math.PI) / 180
export const mix = (a, b, t) => a + (b - a) * t
export const lerp = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)]
export const polar = (o, a, d) => [o[0] + Math.sin(a) * d, o[1] - Math.cos(a) * d] // 0 is straight up
export const range = (n) => Array.from({ length: n }, (_, i) => i)

// a bent line from one point to another: `bend` pushes its middle sideways
export function bow(from, to, bend, n = 24) {
  const mx = (from[0] + to[0]) / 2 - (to[1] - from[1]) * bend
  const my = (from[1] + to[1]) / 2 + (to[0] - from[0]) * bend
  return range(n + 1).map((i) => {
    const t = i / n
    const u = 1 - t
    return [u * u * from[0] + 2 * u * t * mx + t * t * to[0], u * u * from[1] + 2 * u * t * my + t * t * to[1]]
  })
}

// where a line is at t, and which way it is going (0 is up, clockwise)
export function on(line, t) {
  const x = Math.max(0, Math.min(0.99999, t)) * (line.length - 1)
  const i = Math.floor(x)
  const p = lerp(line[i], line[i + 1], x - i)
  const a = Math.atan2(line[i + 1][0] - line[i][0], -(line[i + 1][1] - line[i][1]))
  return { p, a }
}
export const cut = (line, t0, t1, n = 12) => range(n + 1).map((i) => on(line, mix(t0, t1, i / n)).p)
export const oval = (c, rx, ry, turn = 0, from = 0, to = TAU, n = 28) =>
  range(n + 1).map((i) => {
    const a = mix(from, to, i / n)
    const x = Math.cos(a) * rx
    const y = Math.sin(a) * ry
    return [c[0] + x * Math.cos(turn) - y * Math.sin(turn), c[1] + x * Math.sin(turn) + y * Math.cos(turn)]
  })

// a blade grown along a line: its half-width at t is given by a function
export function blade(line, half, { from = 0, to = 1, n = 40, side = 1 } = {}) {
  return range(n + 1).map((i) => {
    const t = mix(from, to, i / n)
    const { p, a } = on(line, t)
    return polar(p, a + (side * Math.PI) / 2, half(t))
  })
}
export const leafShape = (w, wide = 0.42, q = 0.9) => (t) => {
  const k = Math.log(0.5) / Math.log(wide)
  return w * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(Math.max(0, Math.min(1, t)), k))), q)
}

function simplify(pts, eps) {
  if (pts.length < 3) return pts
  const keep = new Uint8Array(pts.length)
  keep[0] = keep[pts.length - 1] = 1
  const stack = [[0, pts.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()
    const dx = pts[b][0] - pts[a][0]
    const dy = pts[b][1] - pts[a][1]
    const l = Math.hypot(dx, dy)
    let far = 0
    let at = -1
    for (let i = a + 1; i < b; i++) {
      const ex = pts[i][0] - pts[a][0]
      const ey = pts[i][1] - pts[a][1]
      const d = l < 0.01 ? Math.hypot(ex, ey) : Math.abs(ex * dy - ey * dx) / l
      if (d > far) {
        far = d
        at = i
      }
    }
    if (far > eps) {
      keep[at] = 1
      stack.push([a, at], [at, b])
    }
  }
  return pts.filter((_, i) => keep[i])
}

const length = (pts) => pts.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0)

// a hand is not a ruler: the line is walked in small steps and drifts a little as it goes
function handmade(pts, r, much) {
  const total = length(pts)
  const steps = Math.max(2, Math.ceil(total / 7))
  const out = []
  const knots = Math.ceil(total / 26) + 3
  const nx = range(knots).map(() => r() - 0.5)
  const ny = range(knots).map(() => r() - 0.5)
  let seg = 0
  let gone = 0
  let here = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1])
  const at = []
  // keep the corners: every given point is a step, and long gaps get steps of their own
  if (pts.length > steps) at.push(...pts.map((p, i) => [p, i / (pts.length - 1)]))
  else
    for (let i = 0; i <= steps; i++) {
      const want = (total * i) / steps
      while (want > gone + here && seg < pts.length - 2) {
        gone += here
        seg++
        here = Math.hypot(pts[seg + 1][0] - pts[seg][0], pts[seg + 1][1] - pts[seg][1])
      }
      at.push([lerp(pts[seg], pts[seg + 1], here ? Math.min(1, (want - gone) / here) : 0), i / steps])
    }
  for (const [p, t] of at) {
    const k = t * (knots - 2)
    const i = Math.floor(k)
    const f = k - i
    const s = f * f * (3 - 2 * f)
    out.push([p[0] + mix(nx[i], nx[i + 1], s) * much, p[1] + mix(ny[i], ny[i + 1], s) * much])
  }
  return out
}

const fix = (n) => {
  const s = (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, '')
  return s === '-0' ? '0' : s
}
function write(pts, closed, eps) {
  let x = Math.round(pts[0][0] * 10) / 10
  let y = Math.round(pts[0][1] * 10) / 10
  let d = `M${fix(x)} ${fix(y)}l`
  const rest = simplify(pts, eps).slice(1)
  d += rest
    .map((p) => {
      const nx = Math.round(p[0] * 10) / 10
      const ny = Math.round(p[1] * 10) / 10
      const out = `${fix(nx - x)} ${fix(ny - y)}`
      x = nx
      y = ny
      return out
    })
    .join(' ')
  return closed ? d + 'z' : d
}

// Ink goes down in four stages: stems, outlines, veins, then hatching.
const WHEN = [
  [0, 0.45],
  [0.08, 0.72],
  [0.4, 0.86],
  [0.62, 1],
]

export function sheet(seed) {
  const parts = new Map()
  const get = (name) => {
    if (!parts.has(name)) parts.set(name, { name, ink: [], wash: [], at: null, spots: [] })
    return parts.get(name)
  }
  let turn = 0
  return {
    // one stroke, or several short ones drawn together
    ink(part, lines, w = 1, { stage = 1, faint = false } = {}) {
      const many = typeof lines[0][0] === 'number' ? [lines] : lines
      get(part).ink.push({ lines: many.filter((l) => l.length > 1), w, stage, faint, turn: turn++ })
    },
    // a shape that hides what is behind it, with its outline or without
    solid(part, pts, w = 0, { stage = 1 } = {}) {
      get(part).ink.push({ lines: [pts], w, stage, solid: true, turn: turn++ })
    },
    wash(part, pts, tone, a = 0.6) {
      get(part).wash.push({ pts, tone, a })
    },
    // where a leader line touches this part
    spot(part, p) {
      get(part).spots.push(p)
    },
    // places the specimen in a box, then turns the points into paths
    // (no box: the points stay where they were drawn). `small` keeps the outlines only.
    finish({ box, share = 1, wobble = 1.5, eps = 0.28, wide = true, small = false }) {
      const all = []
      for (const p of parts.values()) {
        for (const i of p.ink) for (const l of i.lines) all.push(...l)
        for (const w of p.wash) all.push(...w.pts)
      }
      const x0 = Math.min(...all.map((p) => p[0]))
      const x1 = Math.max(...all.map((p) => p[0]))
      const y0 = Math.min(...all.map((p) => p[1]))
      const y1 = Math.max(...all.map((p) => p[1]))
      const k = box ? Math.min(box.w / (x1 - x0), box.h / (y1 - y0)) * share : 1
      const put = ([x, y]) => (box ? [box.x + (x - (x0 + x1) / 2) * k, box.y + (y - (y0 + y1) / 2) * k] : [x, y])
      const r = chance(seed ^ 0x9e37)
      const counts = [0, 0, 0, 0]
      for (const p of parts.values()) for (const i of p.ink) counts[i.stage]++
      const seen = [0, 0, 0, 0]
      const strokes = [...parts.values()]
        .flatMap((p) => p.ink.map((i) => ({ ...i, part: p.name })))
        .filter((i) => !small || i.stage < 2)
        .sort((a, b) => a.turn - b.turn)
      const ink = strokes.map((s) => {
        const lines = s.lines.map((l) => handmade(l.map(put), r, s.solid ? wobble * 0.7 : wobble))
        const [from, to] = WHEN[s.stage]
        const nth = seen[s.stage]++ / Math.max(1, counts[s.stage])
        const time = (to - from) * (counts[s.stage] > 1 ? 0.45 : 1)
        return {
          part: s.part,
          d: lines.map((l) => write(l, s.solid, eps)).join(''),
          w: Math.round(s.w * (wide ? 1 : Math.max(0.6, k)) * 100) / 100,
          len: Math.ceil(Math.max(...lines.map((l) => length(s.solid ? [...l, l[0]] : l))) * 1.02) + 3,
          solid: Boolean(s.solid),
          faint: Boolean(s.faint),
          from: Math.round((from + nth * (to - from - time)) * 100) / 100,
          time: Math.round(time * 100) / 100,
        }
      })
      const wash = [...parts.values()].flatMap((p) =>
        p.wash.map((w) => ({ part: p.name, d: write(handmade(w.pts.map(put), r, wobble * 1.8), true, eps * 1.6), tone: w.tone, a: Math.round(w.a * 100) / 100 }))
      )
      const spots = {}
      for (const p of parts.values()) if (p.spots.length) spots[p.name] = put(p.spots[0]).map((n) => Math.round(n * 10) / 10)
      return { ink, wash, spots, height: (y1 - y0) * k, width: (x1 - x0) * k, scale: k }
    },
  }
}
