// The building a working life is drawn as: its plan, and the section cut through it.
// The plan is worked out along a corridor (u) and across it (v). A phone's sheet turns the corridor upright
// by swapping the two, so nothing in here knows which way up the drawing will be.
import { dice, pen } from './pen'

export const CORRIDOR = 132
const OUT = 18 // thickness of an outer wall
const IN = 5 // half the thickness of an inner one
const EXISTING = 300 // the block older jobs are merged into

// Two wings along the corridor. Jobs go in order, each to the wing with less in it, and each wing is as deep
// as its share of the years, so that a room's area stands for how long the job lasted.
export function planShape(m, L, D) {
  const known = m.rooms.map((r) => r.months).filter(Boolean)
  const usual = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 24
  const size = m.rooms.map((r) => r.months || usual)
  const wings = [[], []]
  const total = [0, 0]
  size.forEach((a, i) => {
    const w = total[0] <= total[1] ? 0 : 1
    wings[w].push(i)
    total[w] += a
  })
  const from = m.older.length ? EXISTING : 0
  const inner = D - CORRIDOR
  const share = wings[1].length ? Math.min(0.68, Math.max(0.32, total[0] / (total[0] + total[1]))) : 1
  const depth = [inner * share, inner * (1 - share)]
  let exact = known.length === size.length && known.length > 1 && (share === 1 || Math.abs(share - total[0] / (total[0] + total[1])) < 0.001)
  const rooms = []
  wings.forEach((ids, w) => {
    if (!ids.length) return
    const run = L - from
    // no room is drawn narrower than its lettering needs
    const least = Math.min((run / ids.length) * 0.62, 250)
    const widths = ids.map((i) => (size[i] / total[w]) * run)
    for (let pass = 0; pass < 6; pass++) {
      const small = widths.filter((x) => x <= least + 0.01)
      if (!widths.some((x) => x < least)) break
      exact = false
      const free = run - small.length * least
      const big = widths.filter((x) => x > least + 0.01).reduce((a, b) => a + b, 0)
      widths.forEach((x, k) => (widths[k] = x <= least + 0.01 ? least : (x / big) * free))
    }
    let u = from
    ids.forEach((i, k) => {
      rooms[i] = { wing: w, u, w: widths[k], v: w ? D - depth[1] : 0, d: depth[w], alcove: Boolean(m.rooms[i].months) && m.rooms[i].months < 12 }
      u += widths[k]
    })
  })
  const axis = depth[0] + CORRIDOR / 2
  return { rooms, wings, depth, from, axis, L, D, exact }
}

// Lines of the plan. `first` is what is drawn while the sheet opens, `later` what is inked when the plan is read.
export function planLines(m, shape, { court, ext, yard }) {
  const { rooms, wings, depth, from, axis, L, D } = shape
  const first = pen()
  const later = pen()
  const c0 = depth[0] // the corridor's two sides
  const c1 = c0 + CORRIDOR
  const single = !wings[1].length

  // the outer wall, one unbroken line from one side of the entrance to the other
  first.poly('outer', [[0, axis + 46], [0, D], [L, D], [L, 0], [0, 0], [0, axis - 46]])
  first.line('wall', 0, axis - 46, OUT, axis - 46).line('wall', 0, axis + 46, OUT, axis + 46)
  // its inner face, broken by windows
  const face = (along, a, b, at, dir) => {
    // along: 'u' or 'v'; from a to b, at a fixed `at`, dir says which side is outside
    const seg = (layer, s, e, off) => (along === 'u' ? first.line(layer, s, at + off * dir, e, at + off * dir) : first.line(layer, at + off * dir, s, at + off * dir, e))
    const cap = (s) => (along === 'u' ? first.line('wall', s, at, s, at + OUT * dir) : first.line('wall', at, s, at + OUT * dir, s))
    const solid = (s, e) => {
      if (e - s < 2) return
      seg('wall', s, e, 0)
      const [lo, hi] = dir > 0 ? [at, at + OUT] : [at - OUT, at]
      first.hatch('hatch', along === 'u' ? [[s, lo], [e, lo], [e, hi], [s, hi]] : [[lo, s], [hi, s], [hi, e], [lo, e]], 11)
    }
    const run = b - a
    const n = run > 150 ? Math.max(1, Math.round(run / 330)) : 0
    const wide = Math.min(150, run * 0.5)
    let s = a
    for (let i = 0; i < n; i++) {
      const mid = a + ((i + 0.5) * run) / n
      solid(s, mid - wide / 2)
      cap(mid - wide / 2)
      cap(mid + wide / 2)
      for (const off of [0, OUT / 2]) seg('line', mid - wide / 2, mid + wide / 2, off)
      s = mid + wide / 2
    }
    solid(s, b)
  }
  rooms.forEach((r) => {
    face('u', Math.max(OUT, r.u + IN), Math.min(L - OUT, r.u + r.w - IN), r.wing ? D - OUT : OUT, r.wing ? 1 : -1)
  })
  if (from) {
    face('u', OUT, from - IN, OUT, -1)
    face('u', OUT, from - IN, D - OUT, 1)
  }
  if (single) face('u', OUT, L - OUT, D - OUT, 1)
  face('v', OUT, c0, OUT, -1)
  face('v', OUT, c0, L - OUT, 1)
  if (!single) {
    face('v', c1, D - OUT, OUT, -1)
    face('v', c1, D - OUT, L - OUT, 1)
  }

  // walls between rooms
  wings.forEach((ids, w) => {
    const [a, b] = w ? [c1, D - OUT] : [OUT, c0]
    ids.forEach((i, k) => {
      if (k || from) first.line('wall', rooms[i].u - IN, a, rooms[i].u - IN, b).line('wall', rooms[i].u + IN, a, rooms[i].u + IN, b)
    })
  })
  // the corridor's walls, each room with a door that opens into the corridor. An alcove has neither wall nor door.
  const DOOR = 68
  rooms.forEach((r) => {
    const v = r.wing ? c1 : c0
    const dir = r.wing ? -1 : 1
    const a = Math.max(OUT, r.u + IN)
    const b = Math.min(L - OUT, r.u + r.w - IN)
    if (r.alcove) return first.line('dash', a, v, b, v)
    const d1 = b - Math.min(34, (b - a) * 0.12)
    const d0 = d1 - Math.min(DOOR, (b - a) * 0.6)
    const z = d1 - d0
    for (const off of [-IN, IN]) first.line('wall', a, v + off, d0, v + off).line('wall', d1, v + off, b, v + off)
    first.line('wall', d0, v - IN, d0, v + IN).line('wall', d1, v - IN, d1, v + IN)
    first.line('line', d1, v, d1, v + dir * z)
    first.arc('thin', d1, v, z, 180, dir > 0 ? 90 : 270)
  })
  if (from) for (const v of [c0, c1]) first.line('wall', OUT, v, from, v)
  if (from) {
    later.box('hatch', OUT + 4, c1 + 6, from - OUT - 14, D - OUT - c1 - 12, 22).box('hatch', OUT + 4, OUT + 4, 20, c0 - OUT - 8, 14)
  }
  // the entrance: two leaves standing open
  first.line('line', OUT, axis - 46, OUT + 46, axis - 46).line('line', OUT, axis + 46, OUT + 46, axis + 46)
  first.arc('thin', OUT, axis - 46, 46, 0, 90).arc('thin', OUT, axis + 46, 46, 0, -90)

  // corridor floor
  for (let u = 88; u < L - OUT; u += 44) later.line('floor', u, c0 + IN, u, c1 - IN)
  for (const v of [c0 + 44, c0 + 88]) later.line('floor', OUT, v, L - OUT, v)

  // the path in, and the yard with its outbuilding
  for (const s of [-1, 1]) first.line('thin', -court, axis + s * 40, 0, axis + s * 40)
  for (let u = -court + 30; u < -6; u += 46) later.line('floor', u, axis - 40, u, axis + 40)
  if (yard) {
    const { u, v, w, d } = yard
    first.rect('wall', u, v, w, d).rect('wall', u + 10, v + 10, w - 20, d - 20)
    first.box('hatch', u, v, w, 10, 9).box('hatch', u, v + d - 10, w, 10, 9).box('hatch', u, v, 10, d, 9).box('hatch', u + w - 10, v, 10, d, 9)
  }

  // what comes next is drawn the way a planned extension is: in dashes
  if (ext) {
    const [a, b] = [OUT, D - OUT]
    first.line('dash', L, a, L + ext - 30, a).line('dash', L + ext - 30, a, L + ext - 30, b).line('dash', L + ext - 30, b, L, b)
    first.line('dash', L, a + 14, L + ext - 44, a + 14).line('dash', L + ext - 44, a + 14, L + ext - 44, b - 14).line('dash', L + ext - 44, b - 14, L, b - 14)
  }

  // centre lines, running on past the walls
  later.line('centre', -court, axis, L + (ext || 60) + 10, axis)
  wings.forEach((ids, w) => ids.forEach((i, k) => k && later.line('centre', rooms[i].u, w ? c1 : -52, rooms[i].u, w ? D + 52 : c0)))

  // dimension lines, one run to each wing, and one over the whole length
  const dims = []
  const dim = (ids, v, dir) => {
    if (!ids.some((i) => m.rooms[i].when)) return
    const stops = [rooms[ids[0]].u, ...ids.map((i) => rooms[i].u + rooms[i].w)]
    later.line('dim', stops[0] - 14, v, stops.at(-1) + 14, v)
    for (const u of stops) later.line('dim', u, v + dir * 14, u, (dir < 0 ? 0 : D) + dir * 14).tick('dim', u, v)
    ids.forEach((i) => dims.push({ u: rooms[i].u, w: rooms[i].w, v, dir, text: m.rooms[i].when }))
  }
  dim(wings[0], -76, -1)
  if (!single) dim(wings[1], D + 76, 1)
  if (rooms.length > 1 && m.career) {
    later.line('dim', -14, -146, L + 14, -146).tick('dim', 0, -146).tick('dim', L, -146)
    later.line('dim', 0, -160, 0, -92).line('dim', L, -160, L, -92)
    dims.push({ u: 0, w: L, v: -146, dir: -1, text: m.career, all: true })
  }
  return { first: first.layers, later: later.layers, dims }
}

// Loose furniture for a free part of a room. Any office, workshop or kitchen could hold it.
export function furnish(p, { x, y, w, h }, seed) {
  const roll = dice(seed + 3)
  const chair = (cx, cy) => p.rect('thin', cx - 15, cy - 15, 30, 30).line('thin', cx - 15, cy + 9, cx + 15, cy + 9)
  const kinds = [
    (cx, cy) => {
      p.rect('line', cx - 82, cy - 42, 164, 62).rect('thin', cx - 64, cy - 30, 44, 32).line('thin', cx + 10, cy - 28, cx + 62, cy - 28).line('thin', cx + 10, cy - 16, cx + 50, cy - 16)
      chair(cx, cy + 46)
    },
    (cx, cy) => {
      p.circle('line', cx, cy, 44).circle('thin', cx, cy, 36)
      for (const [a, b] of [[-66, 0], [66, 0], [0, -66], [0, 66]]) p.circle('thin', cx + a, cy + b, 15)
    },
    (cx, cy) => {
      p.rect('line', cx - 90, cy - 66, 180, 30).rect('line', cx - 90, cy + 36, 180, 30)
      for (let i = 1; i < 5; i++) p.line('thin', cx - 90 + i * 36, cy - 66, cx - 90 + i * 36, cy - 36).line('thin', cx - 90 + i * 36, cy + 36, cx - 90 + i * 36, cy + 66)
    },
    (cx, cy) => {
      p.poly('line', [[cx - 80, cy - 36], [cx + 60, cy - 56], [cx + 72, cy + 26], [cx - 68, cy + 46]], true).line('thin', cx - 72, cy + 18, cx + 68, cy - 2)
      p.circle('thin', cx + 4, cy + 66, 16)
    },
  ]
  const nx = Math.floor(w / 235)
  const ny = Math.floor(h / 190)
  if (!nx || !ny) return
  // a large room is furnished here and there, a small one along its foot
  const large = nx * ny > 6 && ny > 1
  const many = large ? 9 : Math.min(nx * ny, 4)
  const start = Math.floor(roll() * kinds.length)
  let n = 0
  for (let j = ny - 1; j >= 0 && n < many; j--)
    for (let i = nx - 1; i >= 0 && n < many; i--) {
      if (large && (i + ny - j) % 2) continue
      kinds[(start + n) % kinds.length](x + ((i + 0.5) * w) / nx, y + ((j + 0.5) * h) / ny)
      n++
    }
}

// a tree seen from above, for the yard
export function treePlan(p, cx, cy, r, seed) {
  const roll = dice(seed + 11)
  const n = 11
  let last = null
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 2 * Math.PI
    const q = [cx + r * Math.cos(t), cy + r * Math.sin(t)]
    if (last) {
      const m = [(q[0] + last[0]) / 2, (q[1] + last[1]) / 2]
      p.arc('line', m[0], m[1], Math.hypot(q[0] - last[0], q[1] - last[1]) / 2, ((t - Math.PI / n) * 180) / Math.PI - 90, ((t - Math.PI / n) * 180) / Math.PI + 90)
    }
    last = q
  }
  for (let i = 0; i < 9; i++) {
    const t = ((i + roll() * 0.5) / 9) * 2 * Math.PI
    p.line('thin', cx + 6 * Math.cos(t), cy + 6 * Math.sin(t), cx + r * (0.5 + roll() * 0.35) * Math.cos(t), cy + r * (0.5 + roll() * 0.35) * Math.sin(t))
  }
  p.circle('line', cx, cy, 4)
}

export const ABOVE = 372 // from the top of the roof to the ground
export const BELOW = 214 // from the ground to the underside of the footings

// The section, standing on a ground line at y = 0. `bays` are the rooms it cuts, as [from, to] along its length.
export function sectionLines(bays, L, { court, ext, footings, trees, single }) {
  const first = pen()
  const later = pen()
  const H = 238
  // ground, with earth under it
  first.line('outer', -court, 0, L + ext, 0)
  for (let x = -court + 24; x < L + ext - 60; x += 118) for (let i = 0; i < 4; i++) later.line('thin', x + i * 13, 2, x + i * 13 - 24, 26)
  // floor, outer walls, walls between rooms
  first.rect('wall', 0, -20, L, 20).box('hatch', 0, -20, L, 20, 10)
  for (const x of [0, L - OUT]) first.rect('wall', x, -H, OUT, H - 20).box('hatch', x, -H, OUT, H - 20, 10, -45)
  bays.slice(1).forEach(([a]) => first.line('wall', a - IN, -20, a - IN, -H).line('wall', a + IN, -20, a + IN, -H))
  // a saw-tooth roof, one tooth to a room, or more over a long one
  first.line('wall', -26, -H, L + 26, -H).line('wall', -26, -H - 14, L + 26, -H - 14)
  bays.forEach(([a, b]) => {
    const n = Math.max(1, Math.round((b - a) / 420))
    const w = (b - a) / n
    for (let i = 0; i < n; i++) {
      const x = a + i * w
      const top = -H - 14 - Math.min(104, 40 + w * 0.2)
      first.poly('wall', [[x + 5, -H - 14], [x + 5, top], [x + w - 5, -H - 14]])
      first.poly('line', [[x + 17, -H - 14], [x + 17, top + 18], [x + w - 46, -H - 14]])
      later.line('thin', x + 5, top + 30, x + 17, top + 30).line('thin', x + 5, top + 58, x + 17, top + 58)
    }
  })
  // what is seen beyond the cut: doors, people, tables, lamps
  bays.forEach(([a, b], i) => {
    const w = b - a
    later.line('thin', a + IN, -200, b - IN, -200)
    if (w < 130) return
    first.rect('line', b - 92, -160, 62, 140)
    later.circle('thin', b - 80, -88, 4).rect('thin', b - 84, -148, 46, 46)
    if (!single || w > 200) {
      const lamps = Math.max(1, Math.floor((w - 100) / 300))
      for (let k = 0; k < lamps; k++) {
        const x = a + ((k + 0.5) * (w - 100)) / lamps + 10
        later.line('thin', x, -H, x, -194).poly('line', [[x - 18, -176], [x - 8, -194], [x + 8, -194], [x + 18, -176]], true)
      }
    }
    if (w > 240) person(later, a + 62, -20, i)
    if (w > 420) {
      later.line('line', a + 130, -78, a + 290, -78).line('line', a + 130, -72, a + 290, -72).line('thin', a + 142, -72, a + 142, -20).line('thin', a + 278, -72, a + 278, -20)
      later.rect('thin', a + 190, -112, 52, 34)
    }
    if (w > 640) person(later, a + 350, -20, i + 1)
  })
  for (let i = 0; i < trees; i++) treeSide(later, -court + 60 + (i * (court - 110)) / Math.max(1, trees - 0.4), i)
  if (ext > 80) first.line('dash', L + 26, -H, L + ext - 30, -H).line('dash', L + ext - 30, -H, L + ext - 30, 0).line('dash', L + 26, -H - 14, L + ext - 30, -H - 14)
  // footings, stepping down into the ground
  footings.forEach((x) => {
    const s = [[x - 26, 0], [x - 26, 96], [x - 62, 96], [x - 62, 136], [x - 108, 136], [x - 108, 178], [x + 108, 178], [x + 108, 136], [x + 62, 136], [x + 62, 96], [x + 26, 96], [x + 26, 0]]
    first.poly('wall', s)
    first.hatch('hatch', s, 12)
    first.rect('line', x - 122, 178, 244, 16)
    later.line('centre', x, -40, x, BELOW)
  })
  if (footings.length) later.line('dash', -court, 178, L + ext, 178)
  return { first: first.layers, later: later.layers }
}

function person(p, x, y, n) {
  const s = n % 2 ? -1 : 1
  p.circle('line', x, y - 104, 10)
  p.poly('line', [[x, y - 92], [x - s * 2, y - 50], [x - s * 14, y]]).poly('line', [[x - s * 2, y - 50], [x + s * 12, y]])
  p.poly('line', [[x, y - 84], [x + s * 15, y - 62], [x + s * 27, y - 72]]).poly('line', [[x, y - 84], [x - s * 13, y - 60], [x - s * 8, y - 42]])
}

function treeSide(p, x, n) {
  const h = 118 + ((n * 37) % 60)
  p.line('line', x - 4, 0, x - 3, -h).line('line', x + 4, 0, x + 3, -h)
  const r = 34 + ((n * 13) % 14)
  for (const [a, b, k] of [[-0.62, 0.1, 0.78], [0.62, 0.05, 0.74], [0, 0.72, 0.92], [-0.1, -0.1, 0.6]]) p.circle('thin', x + a * r, -h - b * r - 14, r * k)
}
