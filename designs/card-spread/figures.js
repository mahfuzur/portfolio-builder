// The emblems: plain geometry, cut the way a woodcut is cut.
//
// Every figure is made of circles, triangles, squares and straight rules, on a sheet of
// 120 by 120 with its middle at 0,0. A shape is a list of points with a slight waver along
// its edges, as a knife leaves. `carve` takes tapering slivers out of it along parallel
// lines, which is how a block of ink gets its light side. All of it is worked out once,
// when the module loads, and always comes out the same.

function dice(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}
let rnd = dice(7)

const wave = (a) => (rnd() - 0.5) * a
const path = (pts) => 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'Z'

const circle = (cx, cy, r, from = 0, to = 360, hub = false) => {
  const whole = to - from >= 360
  const n = Math.max(9, Math.round((r * (to - from) * Math.PI) / 180 / (r < 12 ? 2.4 : 3.4)))
  const pts = []
  for (let i = 0; i < (whole ? n : n + 1); i++) {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    const k = r + wave(r < 12 ? 0.35 : 0.6)
    pts.push([cx + k * Math.cos(a), cy + k * Math.sin(a)])
  }
  if (hub) pts.push([cx, cy])
  return pts
}
const poly = (...corners) => {
  const pts = []
  corners.forEach(([x, y], i) => {
    const [u, v] = corners[(i + 1) % corners.length]
    const n = Math.max(1, Math.round(Math.hypot(u - x, v - y) / 9))
    for (let k = 0; k < n; k++) pts.push([x + ((u - x) * k) / n + (k ? wave(0.6) : 0), y + ((v - y) * k) / n + (k ? wave(0.6) : 0)])
  })
  return pts
}
const rect = (x, y, w, h) => poly([x, y], [x + w, y], [x + w, y + h], [x, y + h])
const turn = (pts, deg, cx = 0, cy = 0) => {
  const a = (deg * Math.PI) / 180
  return pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)])
}

// Slivers cut out of a shape along lines at `deg`, each starting just inside one edge and
// running out before the other: `len` is how far across they go, `w` how wide they start.
function carve(pts, { deg = 0, gap = 5, len = 0.6, w = 1.5, inset = 2 } = {}) {
  const a = (deg * Math.PI) / 180
  const d = [Math.cos(a), Math.sin(a)]
  const n = [-d[1], d[0]]
  const across = pts.map(([x, y]) => x * n[0] + y * n[1])
  const lo = Math.min(...across)
  const hi = Math.max(...across)
  const count = Math.max(1, Math.round((hi - lo) / gap))
  let out = ''
  for (let i = 0; i < count; i++) {
    const t = lo + ((hi - lo) * (i + 0.5)) / count
    const hits = []
    pts.forEach(([x, y], k) => {
      const [u, v] = pts[(k + 1) % pts.length]
      const p = x * n[0] + y * n[1] - t
      const q = u * n[0] + v * n[1] - t
      if (p > 0 === q > 0) return
      const f = p / (p - q)
      hits.push((x + (u - x) * f) * d[0] + (y + (v - y) * f) * d[1])
    })
    hits.sort((x, y) => x - y)
    for (let k = 0; k + 1 < hits.length; k += 2) {
      const from = hits[k] + inset
      const room = hits[k + 1] - inset - from
      if (room < 3) continue
      const to = from + room * Math.min(1, len * (0.78 + rnd() * 0.4))
      const mid = from + (to - from) * 0.25
      const at = (s, o) => `${(d[0] * s + n[0] * (t + o)).toFixed(1)} ${(d[1] * s + n[1] * (t + o)).toFixed(1)}`
      out += `M${at(from, 0)}L${at(mid, w / 2)}L${at(to, 0)}L${at(mid, -w / 2)}Z`
    }
  }
  return out
}

const ink = (pts, cut) => [{ fill: 'ink', d: path(pts) }, ...(cut ? [{ fill: 'paper', d: carve(pts, cut) }] : [])]
const color = (pts, cut) => [{ fill: 'color', d: path(pts) }, ...(cut ? [{ fill: 'paper', d: carve(pts, cut) }] : [])]
const paper = (pts) => [{ fill: 'paper', d: path(pts) }]
const rules = (fill, ...boxes) => ({ fill, d: boxes.map(([x, y, w, h]) => path(rect(x, y, w, h))).join('') })
const tri = (x, y, w, h) => poly([x, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2])

const draw = {
  // The person's own card: the three shapes every other figure is built from, side by side.
  person: () => [
    ...ink(tri(-31, 0, 50, 46), { deg: 90, gap: 5, len: 0.55, w: 1.6 }),
    ...ink(rect(9, -21, 44, 44), { deg: 0, gap: 5, len: 0.6, w: 1.6 }),
    ...color(circle(0, 1, 23), { deg: -45, gap: 6, len: 0.35, w: 1.4 }),
  ],
  // One goes first and the others can follow.
  leader: () => [
    ...ink(tri(-45, 41, 26, 28), { deg: 90, gap: 4.4, len: 0.7 }),
    ...ink(tri(45, 41, 26, 28), { deg: 90, gap: 4.4, len: 0.7 }),
    ...ink(tri(-28, 9, 32, 34), { deg: 90, gap: 4.4, len: 0.7 }),
    ...ink(tri(28, 9, 32, 34), { deg: 90, gap: 4.4, len: 0.7 }),
    ...color(tri(0, -31, 46, 50), { deg: 90, gap: 5, len: 0.45 }),
  ],
  // Blocks laid, and the last one on its way down.
  maker: () => [
    ...ink(rect(-54, 32, 34, 24), { deg: 0, gap: 4.6, len: 0.75 }),
    ...ink(rect(-17, 32, 34, 24), { deg: 0, gap: 4.6, len: 0.55 }),
    ...ink(rect(20, 32, 34, 24), { deg: 0, gap: 4.6, len: 0.35 }),
    ...ink(rect(-36, 5, 34, 24), { deg: 0, gap: 4.6, len: 0.65 }),
    ...ink(rect(2, 5, 34, 24), { deg: 0, gap: 4.6, len: 0.4 }),
    ...color(turn(rect(-19, -46, 38, 27), -13, 0, -32), { deg: -13, gap: 5, len: 0.45 }),
    rules('ink', [-1, -10, 2, 9], [-14, -8, 2, 6], [12, -8, 2, 6]),
  ],
  // Two halves of one disc, strapped together again.
  fixer: () => {
    const crack = [[8, -52], [-7, -30], [9, -10], [-8, 12], [8, 32], [-6, 52]]
    const half = (side) => {
      const rim = circle(0, 0, 53, side < 0 ? 97 : -81, side < 0 ? 279 : 83)
      const edge = side < 0 ? crack : [...crack].reverse()
      return [...rim, ...edge].map(([x, y]) => [x + side * 3.4, y])
    }
    return [
      ...ink(half(-1), { deg: 0, gap: 5.4, len: 0.5, w: 2, inset: 3 }),
      ...ink(half(1), { deg: 0, gap: 5.4, len: 0.2, w: 1.5, inset: 3 }),
      ...[-29, 1, 31].flatMap((y) => [...paper(rect(-23, y - 6.5, 46, 13)), ...color(rect(-20.5, y - 4, 41, 8))]),
    ]
  },
  // One disc lights three.
  teacher: () => [
    { fill: 'ink', d: path(poly([-8, -28], [-2, -26], [-40, 38])) + path(poly([-4, -28], [4, -28], [0, 42])) + path(poly([2, -26], [8, -28], [40, 38])) },
    ...color(circle(0, -30, 26), { deg: 90, gap: 5, len: 0.4 }),
    ...[-41, 0, 41].flatMap((x) => [...ink(circle(x, 38, 18), { deg: 90, gap: 4.4, len: 0.35 }), { fill: 'color', d: path(circle(x, 40, 6)) }]),
  ],
  // A wide mouth that takes everything in, down to one point.
  listener: () => [
    ...ink(poly([-34, -50], [22, -10], [22, 10], [-34, 50]), { deg: 0, gap: 5.6, len: 0.72, w: 2.2, inset: 2.5 }),
    ...ink(circle(38, 0, 17), { deg: 0, gap: 4.6, len: 0.5 }),
    ...[-30, 0, 30].flatMap((y, i) => color(circle(-49 + (i === 1 ? -2 : 0), y, i === 1 ? 9 : 7))),
  ],
  // Fine rules, and what they are when looked at closely.
  examiner: () => {
    const lines = []
    for (let y = -54; y <= 54; y += 9) lines.push([-57, y - 1, 114, 2])
    return [
      rules('ink', ...lines),
      ...paper(circle(4, -2, 44)),
      ...ink(circle(4, -2, 41)),
      ...paper(circle(4, -2, 34)),
      { fill: 'color', d: [-19, 0, 19].map((y) => { const half = Math.sqrt(31 * 31 - (Math.abs(y) + 4) ** 2); return path(rect(4 - half, y - 6, half * 2, 8)) }).join('') },
    ]
  },
  // A set square, a circle and the lines they were drawn from.
  designer: () => {
    const square = poly([-44, -50], [48, 42], [-44, 42])
    return [
      rules('ink', [-59, 42, 118, 1.6], [-45, -60, 1.6, 118]),
      ...color(circle(24, -22, 29), { deg: 45, gap: 5.4, len: 0.4 }),
      ...ink(square, { deg: 0, gap: 5, len: 0.22, w: 1.7 }),
      ...paper(poly([-27, -10], [8, 25], [-27, 25])),
      rules('ink', [23.4, -57, 1.4, 70]),
    ]
  },
  // The same corner, better each time.
  improver: () => [
    ...ink(rect(-52, -52, 104, 104), { deg: 135, gap: 6, len: 0.3, w: 2 }),
    ...paper(rect(-52, -27, 79, 79)),
    ...ink(rect(-52, -19, 71, 71), { deg: 135, gap: 5.4, len: 0.34, w: 1.8 }),
    ...paper(rect(-52, 6, 46, 46)),
    ...color(rect(-52, 14, 38, 38), { deg: 135, gap: 5.4, len: 0.4 }),
  ],
  // Something small, under a roof.
  keeper: () => [
    ...ink(poly([0, -54], [58, 2], [58, 20], [0, -32], [-58, 20], [-58, 2]), { deg: 90, gap: 5, len: 0.6, w: 1.7 }),
    ...color(circle(0, 17, 25), { deg: 35, gap: 5.4, len: 0.4 }),
    ...ink(rect(-50, 46, 100, 9), { deg: 0, gap: 4.4, len: 0.8 }),
  ],
  // A wedge that leaves a line behind.
  writer: () => [
    rules('ink', [-56, 46, 112, 2], [-56, 55, 74, 2]),
    rules('color', [-56, 31, 58, 6]),
    ...ink(turn(poly([4, 34], [-18, -14], [-13, -58], [21, -58], [26, -14]), 24, 4, 34), { deg: 114, gap: 5, len: 0.45, w: 1.8 }),
    ...paper(turn(poly([4, 30], [3, -10], [5, -10]), 24, 4, 34)),
    ...paper(turn(circle(4, -13, 4.6), 24, 4, 34)),
  ],
  // Everything in its row.
  organiser: () =>
    [-38, 0, 38].flatMap((y, row) =>
      [-38, 0, 38].flatMap((x, col) => {
        const shape = row === 0 ? circle(x, y, 16) : row === 1 ? tri(x, y, 34, 31) : rect(x - 15, y - 15, 30, 30)
        return col === row ? color(shape, { deg: 0, gap: 5, len: 0.4 }) : ink(shape, { deg: 0, gap: 4.6, len: 0.55 })
      })
    ),
  // A load, a slope, a day's push.
  worker: () => [
    ...ink(poly([-57, 50], [57, -8], [57, 50]), { deg: 90, gap: 5.4, len: 0.62, w: 2 }),
    ...color(turn(rect(-13, -37, 38, 38), -27, 0, 20), { deg: 63, gap: 5.4, len: 0.4 }),
    rules('ink', [-57, 53.5, 114, 1.8]),
    { fill: 'ink', d: path(turn(rect(-42, -8, 22, 2), -27, 0, 20)) + path(turn(rect(-49, -19, 28, 2), -27, 0, 20)) + path(turn(rect(-41, -30, 20, 2), -27, 0, 20)) },
  ],
  // An open book, and something going in.
  student: () => [
    ...ink(poly([-57, -6], [-3, 14], [-3, 54], [-57, 34]), { deg: 20, gap: 6, len: 0.8, w: 1.9, inset: 4 }),
    ...ink(poly([57, -6], [3, 14], [3, 54], [57, 34]), { deg: 160, gap: 6, len: 0.8, w: 1.9, inset: 4 }),
    ...color(poly([-30, -52], [30, -52], [0, 2]), { deg: 90, gap: 5.4, len: 0.4 }),
  ],
  // Closed, sealed and ready to go.
  messenger: () => [
    ...ink(rect(-56, -36, 112, 74), { deg: 0, gap: 5.4, len: 0.34, w: 1.9 }),
    ...paper(poly([-56, -38], [56, -38], [0, 20])),
    ...color(poly([-49, -37], [49, -37], [0, 13]), { deg: 90, gap: 5.6, len: 0.4 }),
    rules('ink', [-56, 45, 112, 2], [-38, 52, 76, 2]),
  ],
}

export const FIGURES = Object.fromEntries(
  Object.entries(draw).map(([name, make], i) => {
    rnd = dice(101 + i * 37)
    return [name, make()]
  })
)
export const FIGURE_NAMES = [...Object.keys(FIGURES).filter((k) => k !== 'person'), 'craft']

// The marks of the skill groups, 20 by 20 about 0,0.
rnd = dice(5)
export const MARKS = [
  path(circle(0, 0, 8.6)),
  path(tri(0, -0.5, 18, 16)),
  path(rect(-7.6, -7.6, 15.2, 15.2)),
  path(rect(-8, -7.5, 16, 6)) + path(rect(-8, 1.5, 16, 6)),
  path(circle(0, 4.5, 9.4, 180, 360)),
  path(poly([-8, -8], [8, -8], [0, 0], [8, 8], [-8, 8], [0, 0])),
  path(poly([-9, 1], [0, -8], [9, 1], [9, 8], [0, -1], [-9, 8])),
  path(circle(-4.8, -4.8, 4.2)) + path(circle(4.8, 4.8, 4.2)) + path(circle(4.8, -4.8, 4.2)) + path(circle(-4.8, 4.8, 4.2)),
]
