// Flat vector solids. Every shape is given once, as the outline of its front
// face plus a depth, and comes back as the parts of two drawings:
//   built  a flat front and one darker side
//   draft  the same edges as thin lines, with a small cross at each sharp corner
// Plain arithmetic, no browser needed, so every picture is in the page before any script runs.

const U = [0.5, -0.3] // where one unit of depth lands on the paper: right and up
const SHARP = Math.cos((28 * Math.PI) / 180)
const CROSS = 5

const n1 = (n) => String(Math.round(n * 10) / 10)
const pt = ([x, y]) => `${n1(x)} ${n1(y)}`
const closed = (pts) => `M${pts.map(pt).join('L')}z`
export const lift = ([x, y], z) => [x + U[0] * z, y + U[1] * z]

const area = (pts) => pts.reduce((n, [x, y], i) => {
  const [u, v] = pts[(i + 1) % pts.length]
  return n + x * v - u * y
}, 0)
const wound = (pts, clockwise) => (area(pts) > 0 === clockwise ? pts : [...pts].reverse())

// points along an arc, angles in degrees, 0 to the right and 90 downwards
export const arc = (cx, cy, r, from = 0, to = 360, steps = 0) => {
  const n = steps || Math.max(6, Math.round((Math.abs(to - from) / 360) * 44))
  const whole = Math.abs(to - from) >= 360
  return Array.from({ length: whole ? n : n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
  })
}
export const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]

export function draw() {
  const parts = []
  const add = (p) => (parts.push(p), api)

  // contours: the outline, then any holes. z: how deep the front and the back lie.
  const solid = (tone, contours, { z = [0, 24], cross = true } = {}) => {
    const all = (Array.isArray(contours[0][0]) ? contours : [contours]).map((c, i) => wound(c, i === 0))
    let side = ''
    let lines = ''
    let front = ''
    let marks = ''
    for (const [k, base] of all.entries()) {
      const a = base.map((p) => lift(p, z[0]))
      const b = base.map((p) => lift(p, z[1]))
      const n = a.length
      const edge = a.map((p, i) => {
        const q = a[(i + 1) % n]
        const d = [q[0] - p[0], q[1] - p[1]]
        const len = Math.hypot(...d) || 1
        return { d: [d[0] / len, d[1] / len], seen: z[1] > z[0] && d[1] * U[0] - d[0] * U[1] > 1e-6 }
      })
      front += closed(a)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        const e = edge[i]
        const before = edge[(i + n - 1) % n]
        const sharp = before.d[0] * e.d[0] + before.d[1] * e.d[1] < SHARP
        if (e.seen) {
          side += closed([a[i], a[j], b[j], b[i]])
          lines += `M${pt(b[i])}L${pt(b[j])}`
        }
        if (before.seen !== e.seen || (sharp && e.seen)) lines += `M${pt(a[i])}L${pt(b[i])}`
        if (sharp && cross && k === 0) marks += `M${n1(a[i][0] - CROSS)} ${n1(a[i][1])}h${CROSS * 2}M${n1(a[i][0])} ${n1(a[i][1] - CROSS)}v${CROSS * 2}`
      }
    }
    return add({ tone, side, lines, front, marks })
  }

  const api = {
    parts,
    solid,
    box: (tone, x, y, w, h, o) => solid(tone, rect(x, y, w, h), o),
    disc: (tone, x, y, r, o) => solid(tone, arc(x, y, r, 0, 360, o?.steps), o),
    // a face with no depth, for doors and windows
    flat: (tone, pts, z = 0) => solid(tone, pts, { z: [z, z], cross: false }),
    // a small shadow on the floor, only in the built drawing
    shadow: (x0, x1, y, z0 = 0, z1 = 40, reach = 26) =>
      add({ shadow: closed([lift([x0, y], z0), lift([x1 + reach, y], z0), lift([x1 + reach, y], z1), lift([x0, y], z1)]) }),
    // half of a hoop that things pass through, seen from the side. back: the far half
    hoop: (tone, x, y, r, back, thick = 11) => {
      const side = (rr) =>
        Array.from({ length: 17 }, (_, i) => {
          const a = -Math.PI / 2 + (Math.PI * i) / 16
          return lift([x, y + Math.sin(a) * rr], Math.cos(a) * rr * (back ? 1 : -1))
        })
      const pts = [...side(r + thick / 2), ...side(r - thick / 2).reverse()]
      // the band has a little width along the way of travel: two outlines in the draft, one body when built
      const along = (d) => closed(pts.map(([px, py]) => [px + d, py]))
      return add({ tone: back ? `${tone}-side` : tone, side: '', lines: '', front: along(0) + along(5), body: along(0) + along(2.5) + along(5), marks: '' })
    },
    // drawing-office marks, only in the draft
    dimH: (x0, x1, y, from = y) =>
      add({ dim: `M${n1(x0)} ${n1(y)}H${n1(x1)}M${n1(x0 - 4)} ${n1(y + 4)}l8 -8M${n1(x1 - 4)} ${n1(y + 4)}l8 -8` + (from !== y ? `M${n1(x0)} ${n1(from)}V${n1(y + 5)}M${n1(x1)} ${n1(from)}V${n1(y + 5)}` : '') }),
    dimV: (y0, y1, x, from = x) =>
      add({ dim: `M${n1(x)} ${n1(y0)}V${n1(y1)}M${n1(x - 4)} ${n1(y0 + 4)}l8 -8M${n1(x - 4)} ${n1(y1 + 4)}l8 -8` + (from !== x ? `M${n1(from)} ${n1(y0)}H${n1(x + (x > from ? 5 : -5))}M${n1(from)} ${n1(y1)}H${n1(x + (x > from ? 5 : -5))}` : '') }),
    mark: (d) => add({ dim: d }),
    axis: (x, y, r) => add({ dim: `M${n1(x - r)} ${n1(y)}H${n1(x + r)}M${n1(x)} ${n1(y - r)}V${n1(y + r)}`, dash: true }),
    floor: (x0, x1, y) => add({ floor: `M${n1(x0)} ${n1(y)}H${n1(x1)}` }),
  }
  return api
}

// a sloped channel: its bed and far rail go behind the marbles, its near rail in front
export function channel(back, front, a, b, { tone = 'pale', rail = 'ink', half = 30 } = {}) {
  const bar = (up, down) => [[a[0], a[1] - up], [b[0], b[1] - up], [b[0], b[1] + down], [a[0], a[1] + down]]
  back.solid(tone, bar(0, 11), { z: [-half, half] })
  back.solid(rail, bar(11, 0), { z: [half - 5, half], cross: false })
  front.solid(rail, bar(7, 5), { z: [-half - 5, -half], cross: false })
}

// The same numbers for the same text on every machine: used where a picture is made from a title.
export function seeded(text) {
  let h = 2166136261
  for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
  }
}
