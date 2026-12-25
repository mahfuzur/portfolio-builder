// The same flat drawn once as plain shapes, for a page without 3D. Each part becomes its three
// visible faces, painted from the back of the room to the front.
import { SLAB, THICK, WALL, iso } from './room'

const K = 50 // drawing units to one unit of the room
const DARK = [0.52, 0.47, 0.58]
const PALE = [0.82, 0.77, 0.71] // plaster and boards are paler in the shade than furniture is
let LOW = DARK

function shade(hex, v) {
  const t = (v - 0.5) * 2
  return '#' + [1, 3, 5].map((i, k) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (LOW[k] + (1 - LOW[k]) * t)).toString(16).padStart(2, '0')).join('')
}
const pt = (p) => iso(p).map((v) => Math.round(v * K * 10) / 10)
const poly = (points) => 'M' + points.map((p) => pt(p).join(' ')).join('L') + 'z'

function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (list) => {
    const h = []
    for (const q of list) {
      while (h.length > 1 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop()
      h.push(q)
    }
    return h.slice(0, -1)
  }
  return [...half(p), ...half(p.reverse())]
}
const wrap = (points) => 'M' + hull(points.map(pt)).map((p) => p.join(' ')).join('L') + 'z'

const ring = (r, x, y, z, n = 12) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * Math.PI * 2), y, z + r * Math.sin((i / n) * Math.PI * 2)])

function turn([x, y, z], [a, b, c]) {
  // the same order three.js uses: about z, then y, then x
  let [px, py] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)]
  let pz = z
  ;[px, pz] = [px * Math.cos(b) + pz * Math.sin(b), -px * Math.sin(b) + pz * Math.cos(b)]
  ;[py, pz] = [py * Math.cos(a) - pz * Math.sin(a), py * Math.sin(a) + pz * Math.cos(a)]
  return [px, py, pz]
}

// one part standing at `at`: where it is, and its faces as [colour, path]
function draw(part, at) {
  const [x, y, z] = part.p.map((v, i) => v + at[i])
  const { c } = part
  if (part.k === 'box' || part.k === 'roof') {
    const [w, h, d] = part.s
    const lo = [x - w / 2, y, z - d / 2]
    const hi = [x + w / 2, y + h, z + d / 2]
    if (part.rot) {
      const corners = []
      for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) {
        const q = turn([(i * w) / 2, (j * h) / 2, (k * d) / 2], part.rot)
        corners.push([q[0] + x, q[1] + y + h / 2, q[2] + z])
      }
      return { lo, hi, faces: [[shade(c, h < 0.1 ? 0.98 : 0.9), wrap(corners)]] }
    }
    if (part.k === 'roof') {
      const t = (w / 2) * (part.top || 0)
      const f = [[shade(c, 0.9), poly([[lo[0], y, hi[2]], [hi[0], y, hi[2]], [x + t, hi[1], hi[2]], [x - t, hi[1], hi[2]]])], [shade(c, 0.86), poly([[hi[0], y, hi[2]], [hi[0], y, lo[2]], [x + t, hi[1], lo[2]], [x + t, hi[1], hi[2]]])]]
      if (t) f.push([shade(c, 1), poly([[x - t, hi[1], hi[2]], [x + t, hi[1], hi[2]], [x + t, hi[1], lo[2]], [x - t, hi[1], lo[2]]])])
      return { lo, hi, faces: f }
    }
    return {
      lo, hi,
      faces: [
        [shade(c, 0.9), poly([[lo[0], lo[1], hi[2]], [hi[0], lo[1], hi[2]], [hi[0], hi[1], hi[2]], [lo[0], hi[1], hi[2]]])],
        [shade(c, 0.79), poly([[hi[0], lo[1], hi[2]], [hi[0], lo[1], lo[2]], [hi[0], hi[1], lo[2]], [hi[0], hi[1], hi[2]]])],
        [shade(c, 1), poly([[lo[0], hi[1], hi[2]], [hi[0], hi[1], hi[2]], [hi[0], hi[1], lo[2]], [lo[0], hi[1], lo[2]]])],
      ],
    }
  }
  if (part.k === 'cyl') {
    const r = Math.max(part.a, part.b)
    const n = r > 0.5 ? 20 : r < 0.06 ? 5 : 12
    const top = ring(part.a, x, y + part.h, z, n)
    return { lo: [x - r, y, z - r], hi: [x + r, y + part.h, z + r], faces: [[shade(c, 0.86), wrap([...ring(part.b, x, y, z, n), ...top])], ...(part.a > 0.08 ? [[shade(c, 1), wrap(top)]] : [])] }
  }
  if (part.k === 'ball') {
    const r = part.r
    const [cx, cy] = pt([x, y, z])
    const circle = Array.from({ length: 12 }, (_, i) => [cx + r * K * Math.cos((i * Math.PI) / 6), cy + r * K * Math.sin((i * Math.PI) / 6)].map((v) => Math.round(v * 10) / 10).join(' '))
    return { lo: [x - r, y - r, z - r], hi: [x + r, y + r, z + r], faces: [[shade(c, 0.94), 'M' + circle.join('L') + 'z']] }
  }
  // a leaf: a long bent diamond
  const { h, w, turn: a, tilt } = part
  const tip = [x + Math.cos(a) * Math.sin(tilt * 1.6) * h, y + Math.cos(tilt * 1.6) * h, z + Math.sin(a) * Math.sin(tilt * 1.6) * h]
  const m = [x + Math.cos(a) * Math.sin(tilt) * h * 0.5, y + Math.cos(tilt) * h * 0.5, z + Math.sin(a) * Math.sin(tilt) * h * 0.5]
  const one = [m[0] - (Math.sin(a) * w) / 2, m[1], m[2] + (Math.cos(a) * w) / 2]
  const two = [m[0] + (Math.sin(a) * w) / 2, m[1], m[2] - (Math.cos(a) * w) / 2]
  const at0 = [x, y, z]
  return { lo: [x - 0.1, y, z - 0.1], hi: [x + 0.1, y + h, z + 0.1], faces: [[shade(c, 0.97), poly([at0, one, tip])], [shade(c, 0.84), poly([at0, two, tip])]] }
}

// a small thing is painted in the order its parts are listed
const whole = (list) => ({
  lo: [0, 1, 2].map((i) => Math.min(...list.map((d) => d.lo[i]))),
  hi: [0, 1, 2].map((i) => Math.max(...list.map((d) => d.hi[i]))),
  faces: list.flatMap((d) => d.faces),
})

// back to front: a part goes before another when it ends where the other begins
function sort(list) {
  const E = 0.03
  const behind = (a, b) => [0, 1, 2].some((i) => a.hi[i] <= b.lo[i] + E)
  const out = []
  const state = new Map()
  const visit = (a) => {
    if (state.has(a)) return
    state.set(a, 1)
    for (const b of list) if (b !== a && !state.has(b) && behind(b, a) && !behind(a, b)) visit(b)
    out.push(a)
  }
  const depth = (a) => a.lo[0] + a.hi[0] + a.lo[1] + a.hi[1] + a.lo[2] + a.hi[2]
  ;[...list].sort((a, b) => depth(a) - depth(b)).forEach(visit)
  return out
}

export function drawFlat(room) {
  const origin = [0, 0, 0]
  const faces = []
  const push = (d) => faces.push(...d.faces)
  const { width: w, depth: d } = room
  LOW = PALE
  const stump = (p) => p.p[0] > w || p.p[2] > d
  const fixed = room.fixed.filter((p) => !stump(p))
  fixed.filter((p) => p.under).reverse().forEach((p) => push(draw(p, origin)))
  // only the top of a plank can be seen
  fixed.filter((p) => p.plank).forEach((p) => faces.push(draw(p, origin).faces[2]))
  sort(fixed.filter((p) => !p.under && !p.plank).map((p) => draw(p, origin))).forEach(push)
  LOW = DARK
  const flatOnes = room.pieces.filter((p) => p.flat)
  flatOnes.forEach((p) => p.parts.forEach((q) => push(draw(q, p.at))))
  for (const [a, b, y0, y1] of room.sun.holes) {
    const m = (a + b) / 2
    const k = (y0 + y1) / 2
    const land = (y, z) => {
      const x = y / -room.sun.dir[1]
      return [Math.min(x, w), 0, z + x * room.sun.dir[2]]
    }
    for (const [z0, z1] of [[a + 0.1, m - 0.05], [m + 0.05, b - 0.1]])
      for (const [h0, h1] of [[y0, k - 0.05], [k + 0.05, y1 - 0.1]]) faces.push(['#fff3cf', poly([land(h0, z0), land(h0, z1), land(h1, z1), land(h1, z0)]), 0.55])
  }
  room.pieces.filter((p) => p.shadow).forEach((p) => {
    const [a, b] = p.shadow
    const [x, y, z] = p.at
    faces.push(['#30212b', poly([[x - a / 2, y, z - b / 2], [x + a / 2 + 0.16, y, z - b / 2], [x + a / 2 + 0.16, y, z + b / 2 + 0.16], [x - a / 2, y, z + b / 2 + 0.16]]), 0.13])
  })
  const parts = room.pieces
    .filter((p) => !p.flat)
    .flatMap((p) => [...p.parts.map((q) => draw(q, p.at)), ...p.items.map((k) => whole(k.parts.map((q) => draw(q, k.at.map((v, i) => v + p.at[i])))))])
  sort(parts).forEach(push)
  LOW = PALE
  room.fixed.filter(stump).forEach((p) => push(draw(p, origin)))

  // neighbours of one colour become one path
  const paths = []
  for (const [c, path, o] of faces) {
    const before = paths[paths.length - 1]
    if (before && before.c === c && before.o === o) before.d += path
    else paths.push({ c, d: path, o })
  }
  const left = pt([-THICK, 0, d + THICK])[0]
  const right = pt([w + THICK, 0, -THICK])[0]
  const top = pt([-THICK, WALL + 0.05, -THICK])[1]
  const bottom = pt([w + THICK, -SLAB, d + THICK])[1]
  // lettering on the plate lies in the plane of the right-hand wall
  const [px, py, pz] = room.plate.at
  const [ex, ey] = pt([px, py + room.plate.size[1] / 2, pz])
  const plate = { matrix: `matrix(0.7071 0.4082 0 0.8165 ${ex} ${ey})`, wide: room.plate.size[0] * K, high: room.plate.size[1] * K }
  return { paths, plate, box: [left - 10, top - 10, right - left + 20, bottom - top + 20].map(Math.round) }
}
