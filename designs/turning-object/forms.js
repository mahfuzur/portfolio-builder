// The forms one lump of clay can take. Every form is the same net of points, rows from top to bottom
// and columns around, so a point has a place in each of them and can travel from one to the next.
// A form is written as if its side faced the visitor (+z). One unit is about half the object's width.

const TAU = Math.PI * 2
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
// a repeatable "random" number for a seed: the same résumé always gives the same object
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return x - Math.floor(x)
}
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a))

export const MOST_STEPS = 8
export const MOST_PLANES = 12
export const ALL_PLANES = MOST_PLANES + 13

// Where the columns stand around a form. They crowd towards `edges` (angles where the form has an upright
// edge) and one lands exactly on each, so edges come out straight.
function columns(count, offset, edges = [], spread = 0.05, pull = 5) {
  const N = 2880
  const sum = new Float64Array(N + 1)
  for (let k = 0; k < N; k++) {
    const a = (k / N) * TAU - Math.PI
    let d = 1
    for (const e of edges) d += pull * Math.exp(-((angle(a - e) / spread) ** 2))
    sum[k + 1] = sum[k] + d
  }
  const total = sum[N]
  // plain angle -> crowded angle, both measured from the back
  const warp = (a) => {
    const want = (((a + Math.PI) / TAU) % 1 + 1) % 1 * total
    let lo = 0
    let hi = N
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1
      if (sum[m] <= want) lo = m
      else hi = m
    }
    return ((lo + (want - sum[lo]) / (sum[hi] - sum[lo])) / N) * TAU - Math.PI
  }
  const out = new Float32Array(count)
  for (let i = 0; i < count; i++) out[i] = warp((i / count) * TAU - offset)
  for (const e of edges) {
    let best = 0
    for (let i = 1; i < count; i++) if (Math.abs(angle(out[i] - e)) < Math.abs(angle(out[best] - e))) best = i
    out[best] = e
  }
  return out
}

// Shares the rows out along a profile. `stops` are its corners, each { ...numbers, rows: how much this stretch
// matters }. A stop always gets a row of its own, so ledges stay crisp.
function rowsAlong(stops, count, long) {
  const parts = []
  let total = 0
  for (let k = 0; k + 1 < stops.length; k++) {
    const l = long(stops[k], stops[k + 1]) * (stops[k].rows || 1) + 1e-5
    parts.push(l)
    total += l
  }
  const least = 2
  const free = count - 1 - parts.length * least
  const share = parts.map((l) => least + Math.floor((free * l) / total))
  let left = count - 1 - share.reduce((a, b) => a + b, 0)
  const order = parts.map((l, i) => i).sort((a, b) => parts[b] - parts[a])
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) share[order[k]]++
  const out = []
  share.forEach((n, k) => {
    for (let i = 0; i < n; i++) out.push([k, i / n])
  })
  out.push([parts.length - 1, 1])
  return out
}

// A form with an upright axis: a stack of outlines. Each stop has a height y, half-widths rx and rz, a centre
// cx and cz, `e` (2 is an ellipse, more is squarer) and `part`, the thing this stretch stands for.
function stack(NU, NV, stops, cols, bend) {
  const out = new Float32Array(NU * NV * 4)
  const rows = rowsAlong(stops, NV, (a, b) => Math.hypot(b.y - a.y, b.rx - a.rx, (b.rz - a.rz) * 0.7, b.cz - a.cz))
  rows.forEach(([k, t], j) => {
    const a = stops[k]
    const b = stops[k + 1]
    const at = (key) => mix(a[key], b[key], t)
    const [y, rx, rz, cx, cz, e, flute] = ['y', 'rx', 'rz', 'cx', 'cz', 'e', 'flute'].map(at)
    for (let i = 0; i < NU; i++) {
      const p = cols[i]
      const sin = Math.sin(p)
      const cos = Math.cos(p)
      let r = 0
      if (rx > 1e-6 && rz > 1e-6) r = (Math.abs(sin / rx) ** e + Math.abs(cos / rz) ** e) ** (-1 / e)
      let part = a.part
      if (flute && bend) {
        const f = bend(p)
        r -= f.deep * flute
        part = f.part
      }
      const o = (j * NU + i) * 4
      out[o] = cx + r * sin
      out[o + 1] = y
      out[o + 2] = cz + r * cos
      out[o + 3] = part ?? -1
    }
  })
  return out
}

const stop = (y, rx, rz, more) => ({ y, rx, rz, cx: 0, cz: 0, e: 2, flute: 0, part: -1, ...more })

// a quarter curve from (r at y0) down to the pole at y1
function under(y0, y1, rx, rz, e, more) {
  const out = []
  const n = 26
  for (let k = 0; k <= n; k++) {
    const a = (k / n) * (Math.PI / 2)
    const c = Math.cos(a) ** 0.8
    out.push(stop(mix(y0, y1, Math.sin(a)), k === n ? 0 : rx * c, k === n ? 0 : rz * c, { e: mix(e, 2, k / n), ...more }))
  }
  return out
}

/* ---- the opening ball ---- */
function ball(NU, NV, offset) {
  const cols = columns(NU, offset)
  const out = new Float32Array(NU * NV * 4)
  for (let j = 0; j < NV; j++) {
    const t = (j / (NV - 1)) * Math.PI
    for (let i = 0; i < NU; i++) {
      const o = (j * NU + i) * 4
      out[o] = 0.86 * Math.sin(t) * Math.sin(cols[i])
      out[o + 1] = 0.86 * Math.cos(t)
      out[o + 2] = 0.86 * Math.sin(t) * Math.cos(cols[i])
      out[o + 3] = -1
    }
  }
  return { points: out, marks: [] }
}

/* ---- about: a pebble ---- */
function pebble(NU, NV, offset, { lines }) {
  const cols = columns(NU, offset)
  const out = new Float32Array(NU * NV * 4)
  for (let j = 0; j < NV; j++) {
    const t = (j / (NV - 1)) * Math.PI
    for (let i = 0; i < NU; i++) {
      const p = cols[i]
      const x = Math.sin(t) * Math.sin(p)
      const y = Math.cos(t)
      const z = Math.sin(t) * Math.cos(p)
      // worn by water, not turned on a wheel: three slow swells keep it from being an egg
      const worn = 1 + 0.035 * Math.sin(1.9 * x + 0.8) * Math.cos(1.6 * y - 0.5) + 0.03 * Math.sin(2.3 * y + 1.3 * z) + 0.02 * Math.cos(2.7 * x - 1.7 * z + 2)
      const k = (Math.abs(x) ** 2.35 + Math.abs(y) ** 2.35 + Math.abs(z) ** 2.35) ** (-1 / 2.35) * worn
      const o = (j * NU + i) * 4
      const lean = 0.05 * x
      out[o] = 1.15 * x * k
      out[o + 1] = (0.8 * y + lean) * k
      out[o + 2] = 0.6 * z * k
      out[o + 3] = -1
    }
  }
  const two = lines.length > 1
  const size = two ? 0.42 : 0.52
  const marks = lines.map((text, i) => ({ text, x: 0, y: two ? 0.23 - i * 0.44 : 0, size, room: two ? 1.72 : 1.8, together: 'name' }))
  return { points: out, marks }
}

/* ---- experience: terraces cut into a stone, one step per job, the newest at the top ---- */
function terraces(NU, NV, offset, { title, steps }) {
  const m = steps.length
  const h = Math.min(0.42, 1.78 / (m + 1.4))
  const deep = 0.66
  const top = (m * h + deep) / 2
  const foot = top - m * h
  const [bx, bz] = [1.1, 0.84] // the uncut stone below
  const stops = [stop(top, 0, 0, { cz: 0, part: 0 })]
  const marks = []
  const lip = 0.022
  for (let k = 0; k < m; k++) {
    const t = m === 1 ? 0.35 : k / (m - 1)
    const wide = steps[k].merged ? 1.02 : mix(0.44, 0.95, t)
    const rz = steps[k].merged ? 0.79 : mix(0.33, 0.72, t)
    // each step is set back and to the left, so the treads widen towards the light
    const c = { cx: (wide - 0.98) * 0.62, cz: -(0.76 - rz) * 0.6, e: 3.1, part: k }
    const y = top - k * h
    stops.push(stop(y, wide - lip, rz - lip, c), stop(y - lip, wide, rz, { ...c, rows: 1.2 }), stop(y - h + 0.004, wide + 0.012, rz + 0.012, { ...c, part: k + 1 < m ? k + 1 : -1 }))
    const z = c.cz + rz
    marks.push({ text: steps[k].mark, x: c.cx, y: y - h / 2 - 0.004, size: Math.min(0.15, h * 0.58), room: wide * 1.35, mono: true, z, part: k })
  }
  stops[0].cz = stops[1].cz
  stops[0].cx = stops[1].cx
  const soft = 0.05
  stops.push(stop(foot, bx - soft, bz - soft, { e: 2.7 }), stop(foot - soft * 0.4, bx - soft * 0.3, bz - soft * 0.3, { e: 2.7 }), ...under(foot - soft, -top, bx, bz, 2.7))
  marks.push({ text: title, x: 0, y: foot - 0.25, size: 0.25, room: 1.5 })
  return { points: stack(NU, NV, stops, columns(NU, offset)), marks }
}

/* ---- projects: a stone struck into flat planes, one plane per project ---- */
const ROWS = [[], [1], [2], [1, 2], [2, 2], [2, 3], [1, 2, 3], [2, 2, 3], [2, 3, 3], [2, 3, 4], [3, 3, 4], [3, 4, 4], [3, 4, 5]]
function planesFor(n) {
  const out = []
  const add = (x, y, z, d, part) => {
    const l = Math.hypot(x, y, z)
    out.push({ n: [x / l, y / l, z / l], d, part })
  }
  const rows = ROWS[n]
  let id = 0
  rows.forEach((many, r) => {
    const v = rows.length === 1 ? 0.45 : r / (rows.length - 1)
    for (let i = 0; i < many; i++) {
      const seed = n * 31 + id
      const u = many === 1 ? (rows.length > 1 ? -0.12 : 0.05) : (i / (many - 1)) * 2 - 1
      const turn = u * mix(0.62, 0.92, v) * (many > 2 ? 1.06 : 0.86) + (hash(seed) - 0.5) * 0.2
      const rise = mix(0.98, 0.16, v) + (hash(seed + 7) - 0.5) * 0.16
      add(Math.sin(turn) * Math.cos(rise), Math.sin(rise), Math.cos(turn) * Math.cos(rise), 0.745 + (hash(seed + 3) - 0.5) * 0.07 + 0.15 * Math.sin(rise), id)
      id++
    }
  })
  // the sides, the back and the foot are struck too, but stand for nothing; the first of these carries the title
  add(0, -0.3, 1, 0.8, -1)
  for (const [a, rise, d] of [
    [1.75, 0.3, 0.8],
    [-1.72, 0.2, 0.83],
    [2.55, 0.62, 0.74],
    [-2.5, 0.5, 0.76],
    [3.1, 0.12, 0.72],
    [1.5, 0.95, 0.9],
    [-1.62, 0.9, 0.86],
    [1.12, -0.42, 0.93],
    [-1.05, -0.36, 0.95],
    [2.3, -0.5, 0.86],
    [-2.2, -0.55, 0.88],
    [0, -1.5, 0.93],
  ])
    add(Math.sin(a) * Math.cos(rise), Math.sin(rise), Math.cos(a) * Math.cos(rise), d, -1)
  return out
}
const STONE = { x: 1.16, y: 1.22, z: 1.0 } // what is left of the round stone at the corners

function crystal(NU, NV, offset, { title, planes: names }) {
  const planes = planesFor(names.length)
  const cols = columns(NU, offset)
  const out = new Float32Array(NU * NV * 4)
  const reach = (dx, dy, dz) => {
    const stone = 1 / Math.hypot(dx / STONE.x, dy / STONE.y, dz / STONE.z)
    let [a, b, first, second] = [stone, Infinity, null, null]
    for (const q of planes) {
      const c = dx * q.n[0] + dy * q.n[1] + dz * q.n[2]
      if (c < 1e-3) continue
      const r = q.d / c
      if (r < a) [b, second, a, first] = [a, first, r, q]
      else if (r < b) [b, second] = [r, q]
    }
    return { r: a, first, second, gap: b - a }
  }
  const cell = Math.PI / NV
  for (let j = 0; j < NV; j++) {
    const t = (j / (NV - 1)) * Math.PI
    for (let i = 0; i < NU; i++) {
      let d = [Math.sin(t) * Math.sin(cols[i]), Math.cos(t), Math.sin(t) * Math.cos(cols[i])]
      let hit = reach(...d)
      // a point near a crease is moved onto it, so the crease is a line and not a stair
      if (hit.first && hit.second && j && j < NV - 1) {
        const { first: p, second: q } = hit
        const w = p.n.map((v, k) => v * q.d - q.n[k] * p.d)
        const l = Math.hypot(...w)
        const off = (d[0] * w[0] + d[1] * w[1] + d[2] * w[2]) / l
        if (Math.abs(off) < cell * 0.55) {
          d = d.map((v, k) => v - (off * w[k]) / l)
          const s = Math.hypot(...d)
          d = d.map((v) => v / s)
          hit = reach(...d)
        }
      }
      const o = (j * NU + i) * 4
      for (let k = 0; k < 3; k++) out[o + k] = d[k] * hit.r
      out[o + 3] = hit.first ? hit.first.part : -1
    }
  }
  // a number goes in the middle of what can be seen of each plane
  const seen = names.map(() => ({ x: 0, y: 0, w: 0 }))
  for (let j = 0; j + 1 < NV; j++)
    for (let i = 0; i < NU; i++) {
      const o = (j * NU + i) * 4
      const part = out[o + 3]
      if (part < 0) continue
      const [r, u] = [((j + 1) * NU + i) * 4, (j * NU + ((i + 1) % NU)) * 4]
      const area = (out[u] - out[o]) * (out[r + 1] - out[o + 1]) - (out[u + 1] - out[o + 1]) * (out[r] - out[o])
      const w = Math.max(0, -area)
      seen[part].x += out[o] * w
      seen[part].y += out[o + 1] * w
      seen[part].w += w
    }
  const marks = seen
    .map((s, i) => ({ text: String(i + 1), x: s.x / s.w, y: s.y / s.w, size: clamp(Math.sqrt(s.w) * 0.34, 0.11, 0.26), room: 0.4, mono: true, part: i }))
    .filter((m) => Number.isFinite(m.x))
  marks.push({ text: title, x: 0, y: -0.53, size: 0.25, room: 1.3 })
  return { points: out, marks, planes }
}

/* ---- skills: a drum, one flute per group ---- */
function drum(NU, NV, offset, { title, flutes: n }) {
  const R = 0.88
  const half = Math.min(1.45, 0.62 + n * 0.16) // how far round the flutes reach, either way
  const wide = (2 * half) / n
  const depth = Math.min(0.17, wide * 0.3)
  const edges = Array.from({ length: n + 1 }, (_, i) => -half + i * wide)
  const bend = (p) => {
    const t = (p + half) / wide
    if (t <= 0 || t >= n) return { deep: 0, part: t >= 0 && t < n ? Math.floor(t) : -1 }
    const u = (t % 1) * 2 - 1
    return { deep: depth * Math.max(0, 1 - u * u) ** 0.72, part: Math.min(n - 1, Math.floor(t + 1e-4)) }
  }
  const e = { e: 2.15 }
  const top = 0.98
  const [a, b] = [0.8, -0.42]
  const stops = [
    stop(top - 0.05, 0, 0, e),
    stop(top - 0.05, R * 0.72, R * 0.72, e),
    stop(top, R * 0.79, R * 0.79, e),
    stop(top, R - 0.03, R - 0.03, e),
    stop(top - 0.03, R, R, e),
    stop(a, R, R, { ...e, flute: 0, rows: 3 }),
    stop(a - 0.035, R, R, { ...e, flute: 1 }),
    stop(b + 0.035, R, R, { ...e, flute: 1, rows: 3 }),
    stop(b, R, R, e),
    stop(b - 0.03, R + 0.05, R + 0.05, e),
    stop(-top + 0.05, R + 0.05, R + 0.05, e),
    stop(-top + 0.012, R + 0.035, R + 0.035, e),
    stop(-top, R, R, e),
    stop(-top, 0, 0, e),
  ]
  return {
    points: stack(NU, NV, stops, columns(NU, offset, edges, 0.03, 6), bend),
    marks: [{ text: title, x: 0, y: -0.72, size: 0.27, room: 1.36 }],
  }
}

/* ---- education: a plain block on a plinth ---- */
function block(NU, NV, offset, { title }) {
  const [px, pz, bx, bz] = [1.02, 0.8, 0.6, 0.5]
  const at = (x, z) => {
    const a = Math.atan2(x, z)
    return [a, -a, Math.PI - a, a - Math.PI]
  }
  const e = { e: 26 }
  const lip = 0.025
  const top = 0.98
  const shelf = -0.36
  const stops = [
    stop(top, 0, 0, e),
    stop(top, bx - lip, bz - lip, e),
    stop(top - lip, bx, bz, e),
    stop(shelf + 0.004, bx, bz, e),
    stop(shelf, bx + 0.004, bz + 0.004, e),
    stop(shelf, px - lip, pz - lip, e),
    stop(shelf - lip, px, pz, e),
    stop(-top + lip, px, pz, e),
    stop(-top, px - lip, pz - lip, e),
    stop(-top, 0, 0, e),
  ]
  // the two boxes have their corners at almost the same angles, so one set of columns serves both
  return {
    points: stack(NU, NV, stops, columns(NU, offset, at(bx, bz), 0.12, 5)),
    marks: [{ text: title, x: 0, y: -0.67, size: 0.29, room: 1.7 }],
  }
}

/* ---- contact: a column bent round until its ends meet ---- */
export const RING = { R: 0.76, r: 0.3, hole: 0.46 }
function ring(NU, NV, offset, { title }) {
  const { R, r } = RING
  const cols = columns(NU, offset)
  const out = new Float32Array(NU * NV * 4)
  const over = 0.05 // each end runs a little into the other, so no joint shows
  const cap = 6
  for (let j = 0; j < NV; j++) {
    // the end rows close the tube inside the other end
    const inner = j < cap ? j / cap : j >= NV - cap ? (NV - 1 - j) / cap : 1
    const t = clamp((j - cap) / (NV - 1 - 2 * cap), 0, 1)
    const a = mix(-over, TAU + over, t)
    const thin = 1 - 0.05 * (smooth(0, -over, a) + smooth(TAU, TAU + over, a))
    for (let i = 0; i < NU; i++) {
      const p = cols[i]
      const s = Math.sin(p)
      const c = Math.cos(p)
      // the front and back are a little flat: a face to cut letters in
      const k = (Math.abs(s) ** 2.5 + Math.abs(c) ** 2.5) ** (-1 / 2.5) * r * inner * thin
      const away = R - k * s
      const o = (j * NU + i) * 4
      out[o] = away * Math.cos(a)
      out[o + 1] = away * Math.sin(a)
      out[o + 2] = k * c * 0.96
      out[o + 3] = -1
    }
  }
  return { points: out, marks: [{ text: title, x: 0, y: 0, size: 0.26, arc: R, room: 2.2 }] }
}

const MAKE = { ball, about: pebble, experience: terraces, projects: crystal, skills: drum, education: block, contact: ring }

// NU columns, NV rows; `offset` is how far round the object this side stands
export const makeForm = (kind, NU, NV, offset, spec = {}) => ({ kind, ...MAKE[kind](NU, NV, offset, spec) })
export const STONE_SHAPE = STONE
