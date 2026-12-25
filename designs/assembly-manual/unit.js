// The shelving unit: where each module goes, how big it is, and what is drawn for it.
import { box, iso, outline, poly, ring, shape, stroke, turned } from './iso'

export const DEPTH = 40
export const HANG = 58 // how far above its place a new module hangs
const PULL = 66 // how far in front of it its contents hang
const WALL = 5
const HEIGHT = { s: 62, m: 74, l: 90 }

// Columns, widths and places for a list of modules { size, books, objects, closed, held }. A module always goes
// on the lowest column, so whatever is added next can come down onto it from above.
export function layout(modules, boards) {
  const n = modules.length
  const cols = n <= 3 ? 1 : n <= 6 ? 2 : n <= 9 ? 3 : 4
  const w = cols === 1 ? 176 : cols === 2 ? 128 : cols === 3 ? 108 : 98
  const floor = 13 + boards * 8
  const tops = Array(cols).fill(floor)
  const placed = modules.map((m, i) => {
    let col = 0
    tops.forEach((t, c) => t < tops[col] && (col = c))
    const h = HEIGHT[m.size]
    const z = tops[col]
    tops[col] += h
    return { ...fill({ ...m, i, col, x: col * w, z, w, h }) }
  })
  return { cols, w, width: cols * w, boards, floor, tops, modules: placed, spots: spots(cols, w, tops) }
}

// What stands inside a module, left to right: a book per highlight, then an object per project.
function fill(m) {
  const inside = m.h - 2 * WALL
  const scale = Math.min(1, (inside - 14) / 46)
  const room = m.w - 2 * WALL - 26 // the back of an object leans right, so the last bit stays free
  const objects = m.objects.slice(0, Math.max(1, Math.floor(room / (32 * scale))))
  const forBooks = room - objects.length * 32 * scale
  const books = []
  let x = m.x + WALL + 5
  for (const length of m.books) {
    const thick = 8 + (length % 3) * 1.5
    if (x + thick - m.x - WALL - 5 > forBooks) break
    books.push({ x, thick, h: Math.min(inside - 24, 24 + (length % 5) * 4) })
    x += thick
  }
  const step = objects.length ? Math.min(46, (m.x + m.w - WALL - 24 - x) / objects.length) : 0
  return { ...m, books, stand: objects.map((o, k) => ({ ...o, x: x + step * (k + 0.5) + 4, y: DEPTH - 17, z: m.z + WALL, scale })) }
}

// Places for the accessories: along the tops of the columns, then on the floor in front.
function spots(cols, w, tops) {
  const each = Math.floor((w - 12) / 38)
  const out = []
  for (let k = 0; k < each; k++) for (let c = 0; c < cols; c++) out.push({ col: c, x: c * w + ((k + 0.5) * w) / each, y: 20, z: tops[c], scale: 1 })
  for (let k = 0; k < 24; k++) out.push({ col: cols, x: 22 + (k % (cols * each)) * 38, y: DEPTH + 34 + Math.floor(k / (cols * each)) * 36, z: 0, scale: 1 })
  return out
}

const front = (y, u0, u1, v0, v1) => [iso(u0, y, v0), iso(u1, y, v0), iso(u1, y, v1), iso(u0, y, v1)]

// The empty box of a module. Seen from above and to the right, the open front shows its left wall, its floor
// and, above a line that climbs as far as the shelf is deep, its back.
export function carcass({ x, z, w, h, held = 0 }) {
  const [x0, x1, z0, z1] = [x + WALL, x + w - WALL, z + WALL, z + h - WALL]
  const q = Math.min(DEPTH - WALL, z1 - z0)
  const p = (u, v) => iso(u, DEPTH, v)
  const shapes = [
    shape(poly([iso(x, 0, z + h), iso(x + w, 0, z + h), iso(x + w, DEPTH, z + h), iso(x, DEPTH, z + h)]), 'face', 1),
    shape(poly([iso(x + w, 0, z), iso(x + w, DEPTH, z), iso(x + w, DEPTH, z + h), iso(x + w, 0, z + h)]), 'side', 1),
    shape(poly(front(DEPTH, x, x + w, z, z + h)), 'face', 1),
    shape(poly(front(DEPTH, x0, x1, z0, z1)), 'in', 1),
    shape(poly([p(x0, z0), p(x0 + q, z0 + q), p(x0 + q, z1), p(x0, z1)]), 'deep', 1),
    shape(poly([p(x0, z0), p(x0 + q, z0 + q), p(x1, z0 + q), p(x1, z0)]), 'pale', 1),
  ]
  if (held) {
    // a block built earlier: a small door for each thing it holds
    const rows = Math.ceil(held / 2)
    for (let i = 0; i < held; i++) {
      const wide = i === held - 1 && held % 2 ? x1 - x0 : (x1 - x0) / 2
      const u = x0 + (i % 2) * ((x1 - x0) / 2)
      const v = z1 - ((Math.floor(i / 2) + 1) * (z1 - z0)) / rows
      shapes.push(shape(poly(front(DEPTH, u + 1.5, u + wide - 1.5, v + 1.5, v + (z1 - z0) / rows - 1.5)), 'face', 1))
      shapes.push(shape(poly(ring([u + wide / 2, DEPTH, v + (z1 - z0) / rows / 2], 'y', 2.2)), 'ink', 0))
    }
  }
  shapes.push(outline(x, 0, z, w, DEPTH, h))
  return shapes
}

// Drawers or doors, pulled out by e. At e = 0 they sit flush in the opening.
export function closed(m, e = 0) {
  const [x0, x1, z0, z1] = [m.x + WALL + 1, m.x + m.w - WALL - 1, m.z + WALL + 1, m.z + m.h - WALL - 1]
  const y = Math.max(DEPTH, DEPTH + e - 26)
  const deep = DEPTH + e + 2 - y
  const panel = (u, v, w, h, knob) => [...box(u, y, v, w, deep, h, { weight: 1 }), ...turned([knob[0], y + deep, knob[1]], 'y', [[0, 1.6, 2, 3], [2, 3, 4, 3]], { weight: 1 })]
  if (m.i % 3 === 1) {
    const half = (x1 - x0) / 2
    return [...panel(x0, z0, half - 1, z1 - z0, [x0 + half - 9, (z0 + z1) / 2]), ...panel(x0 + half + 1, z0, half - 1, z1 - z0, [x0 + half + 9, (z0 + z1) / 2])]
  }
  const n = m.i % 3 === 2 && m.h > 70 ? 3 : 2
  const each = (z1 - z0) / n
  return Array.from({ length: n }, (_, k) => panel(x0, z0 + k * each, x1 - x0, each - 2, [(x0 + x1) / 2, z0 + (k + 0.5) * each])).flat()
}

export function books(m, e = 0) {
  return m.books.flatMap((b) => {
    const y = DEPTH - 25 + e
    const z = m.z + WALL
    return [...box(b.x, y, z, b.thick, 21, b.h, { weight: 1 }), stroke([iso(b.x, y + 21, z + b.h - 6), iso(b.x + b.thick, y + 21, z + b.h - 6)]), stroke([iso(b.x, y + 21, z + 5), iso(b.x + b.thick, y + 21, z + 5)])]
  })
}

export const legs = (u) =>
  [[4, 2], [u.width - 12, 2], [4, DEPTH - 8], [u.width - 12, DEPTH - 8]]
    .flatMap(([x, y]) => box(x, y, 0, 8, 8, 13, { weight: 2 }))
export const board = (u, k) => box(-4, -4, 13 + k * 8, u.width + 8, DEPTH + 8, 8)
// The patch of floor under the unit.
export const ground = (u) => shape(poly([iso(-18, -14), iso(u.width + 18, -14), iso(u.width + 18, DEPTH + 22), iso(-18, DEPTH + 22)]), 'floor', 0)

// The next module, not there yet.
export function ghost(u) {
  let col = 0
  u.tops.forEach((t, c) => t < u.tops[col] && (col = c))
  return { col, x: col * u.w, z: u.tops[col], w: u.w, h: HEIGHT.m }
}
export function ghostShapes(g) {
  const { x, z, w, h } = g
  return [
    shape(poly([iso(x, DEPTH, z), iso(x + w, DEPTH, z), iso(x + w, 0, z), iso(x + w, 0, z + h), iso(x, 0, z + h), iso(x, DEPTH, z + h)]), 'none', 1),
    stroke([iso(x, DEPTH, z + h), iso(x + w, DEPTH, z + h), iso(x + w, 0, z + h)]),
    stroke([iso(x + w, DEPTH, z), iso(x + w, DEPTH, z + h)]),
  ]
}

// Dashed axes along which a part travels. They run on behind it, so they still show where it came from once
// it is in place.
export const axes = {
  board: (u, k) => [[-4, DEPTH + 4], [u.width + 4, DEPTH + 4], [u.width + 4, -4]].map(([x, y]) => stroke([iso(x, y, 13), iso(x, y, 21 + k * 30 + HANG)])),
  module: (m) => [[m.x, DEPTH], [m.x + m.w, DEPTH], [m.x + m.w, 0]].map(([x, y]) => stroke([iso(x, y, m.z), iso(x, y, m.z + m.h + HANG)])),
  inside: (m) => {
    if (m.closed) return [[m.x + 10, m.z + m.h / 2], [m.x + m.w - 10, m.z + m.h / 2]].map(([x, z]) => stroke([iso(x, DEPTH, z), iso(x, DEPTH + PULL, z)]))
    const out = m.stand.map((o) => stroke([iso(o.x, o.y, o.z), iso(o.x, o.y + PULL, o.z)]))
    if (m.books.length) out.unshift(stroke([iso(m.books[0].x + 4, DEPTH - 4, m.z + WALL), iso(m.books[0].x + 4, DEPTH + PULL, m.z + WALL)]))
    return out
  },
  spot: (o) => [stroke([iso(o.x, o.y, o.z), iso(o.x, o.y, o.z + HANG + 44)])],
}
export const pull = (p) => (1 - p) * PULL
export const hang = (p) => (1 - p) * HANG

// The frame of a drawing: everything named, at rest and hanging.
export function frame(points, pad = 8) {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const x = Math.floor(Math.min(...xs) - pad)
  const y = Math.floor(Math.min(...ys) - pad)
  return [x, y, Math.ceil(Math.max(...xs) + pad) - x, Math.ceil(Math.max(...ys) + pad) - y]
}
export const cornersOf = (x, y, z, w, d, h) => [iso(x, y + d, z), iso(x + w, y + d, z), iso(x + w, y, z), iso(x + w, y, z + h), iso(x, y, z + h), iso(x, y + d, z + h)]
export const moduleReach = (m) => [...cornersOf(m.x, 0, m.z, m.w, DEPTH, m.h + HANG), ...(m.closed || m.books.length || m.stand.length ? [iso(m.x + 8, DEPTH + PULL, m.z)] : [])]
