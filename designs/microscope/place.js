// Where everything lies. Each node has a frame whose unit is the radius of the field when that
// node is looked at; frames are nested, so one camera over one flat world serves all four powers.
// x runs right, y runs down.

const SPOTS = {
  1: [0.33, [0, -0.05]],
  2: [0.235, [-0.29, -0.05], [0.29, -0.05]],
  3: [0.185, [-0.33, -0.25], [0.33, -0.25], [0, 0.2]],
  4: [0.175, [-0.3, -0.27], [0.3, -0.27], [-0.3, 0.24], [0.3, 0.24]],
  5: [0.165, [-0.42, -0.27], [0, -0.27], [0.42, -0.27], [-0.22, 0.24], [0.22, 0.24]],
}
export const SLIDE = { w: 0.97, h: 0.58 } // half the glass
export const PAPER = { x: 0.8, w: 0.135, h: 0.4 } // the two end labels

// radius of each shape in its own frame: how much of the field it fills once it is entered
const FILLS = { cell: 0.5, cluster: 0.5, crystal: 0.52, rod: 0.27, core: 0.74, body: 0.74, grain: 0.7, shard: 0.74, link: 0.72 }
export const ROD = 1.5 // half the straight part of a rod, in radii

export const seed = (text) => {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  h ^= h >>> 15
  return ((Math.imul(h, 2246822519) >>> 0) % 100000) / 100000
}
const lerp = (a, b, t) => a + (b - a) * t
const chord = (y, r = 1) => Math.sqrt(Math.max(0, r * r - y * y))

// Round cells: start on a ring or a spiral, then push apart and pull together until they rest.
function pack(kids, fill) {
  const n = kids.length
  if (n === 1) return [{ x: 0, y: 0, r: 0.39 }]
  const known = kids.map((k) => k.years).filter(Boolean)
  const usual = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 1
  const sizes = kids.map((k) => Math.sqrt(Math.min(2.1, Math.max(0.55, (k.years || usual) / usual))))
  // a few different starts; the closest packing wins, since it leaves the most room for the names
  let best = null
  for (let go = 0; go < (n < 6 ? 1 : 14); go++) {
    const c = sizes.map((r, i) => {
      const a = n < 6 ? -Math.PI / 2 + (i / n) * Math.PI * 2 : i * 2.39996 - Math.PI / 2 + go * 0.7
      const d = n < 6 ? 1.3 : Math.sqrt(i + 0.15 + (go % 4) * 0.25) * 1.05
      return { x: Math.cos(a) * d, y: Math.sin(a) * d, r }
    })
    rest(c)
    // the smallest circle round them all, by walking towards whichever sticks out
    let x = 0
    let y = 0
    const reach = (q) => Math.hypot(q.x - x, q.y - y) + q.r
    for (let i = 0; i < 160; i++) {
      const far = c.reduce((m, q) => (reach(q) > reach(m) ? q : m))
      x += (far.x - x) * 0.5 / (i + 2)
      y += (far.y - y) * 0.5 / (i + 2)
    }
    const out = Math.max(...c.map(reach))
    if (!best || out < best.out - 1e-6) best = { out, at: c.map((q) => ({ x: ((q.x - x) / out) * fill, y: ((q.y - y) / out) * fill, r: (q.r / out) * fill })) }
  }
  return best.at
}

function rest(c) {
  for (let step = 0; step < 240; step++) {
    const pull = 0.03 * (1 - step / 260)
    for (const a of c) {
      a.x -= a.x * pull
      a.y -= a.y * pull
    }
    for (let i = 0; i < c.length; i++)
      for (let j = i + 1; j < c.length; j++) {
        const a = c[i]
        const b = c[j]
        const dx = b.x - a.x || 0.001
        const dy = b.y - a.y || 0.001
        const d = Math.hypot(dx, dy)
        const gap = (a.r + b.r) * 1.05 - d
        if (gap <= 0) continue
        const u = gap / d / 2
        a.x -= dx * u
        a.y -= dy * u
        b.x += dx * u
        b.y += dy * u
      }
  }
}

// Rods lie side by side in one or two loose columns.
function rack(kids, fill) {
  const n = kids.length
  const cols = n > 4 ? 2 : 1
  const rows = Math.ceil(n / cols)
  const pitch = (fill * 1.9) / Math.max(rows, 2.6)
  const r = Math.min(0.2, pitch * 0.385)
  const at = kids.map((k, i) => {
    const row = Math.floor(i / cols)
    const left = i % cols === 0
    const last = cols === 2 && i === n - 1 && left
    const s = seed(k.key + 'tilt') - 0.5
    const y = (row - (rows - 1) / 2) * pitch + (cols === 2 && !last ? (left ? -0.12 : 0.12) * pitch : 0)
    const x = cols === 1 ? (n > 1 ? (row % 2 ? 0.09 : -0.09) : 0) : last ? 0 : (left ? -1 : 1) * r * (ROD + 1.13)
    return { x, y, r: n === 1 ? 0.2 : r, a: s * (cols === 1 ? 0.24 : 0.13) }
  })
  // the corners of the rack must not run under the rim
  const out = Math.max(...at.map((q) => Math.hypot(Math.abs(q.x) + q.r * ROD, q.y) + q.r))
  const fit = Math.min(1, 0.95 / out)
  return at.map((q) => ({ x: q.x * fit, y: q.y * fit, r: q.r * fit, a: q.a }))
}

const SIDES = { 1: [-0.62], 2: [-0.62, 0.62], 3: [-0.66, 0, 0.66], 4: [-0.74, -0.27, 0.27, 0.74], 5: [-0.78, -0.42, 0, 0.42, 0.78], 6: [-0.82, -0.52, -0.18, 0.18, 0.52, 0.82] }

// The bodies inside one cell, and the label each of them gets on the lit field.
function inside(node, dir) {
  const n = node.kids.length
  const R = FILLS[node.shape]
  const rod = node.shape === 'rod'
  const right = Math.ceil(n / 2)
  let around = 0
  node.kids.forEach((k, i) => {
    const wob = seed(k.key) - 0.5
    let side, y, x, by, near, r
    if (rod) {
      const outer = i > 3
      side = i % 2 ? 1 : -1
      const up = i % 4 < 2 ? -1 : 1
      y = up * (outer ? 0.77 : n > 4 ? 0.5 : 0.56)
      near = outer ? 0.07 : 0.33
      if (n <= 4) near = 0.12
      x = side * (outer ? 0.25 : 0.44) + wob * 0.05
      by = up * (outer ? 0.13 : 0.09)
      r = 0.062
      if (k.core) {
        x = 0
        by = 0
        r = 0.135
      }
    } else {
      // clockwise from the upper right, so the labels read round the cell
      side = i < right ? 1 : -1
      const list = SIDES[side > 0 ? right : n - right]
      y = side > 0 ? list[i] : list[n - 1 - i]
      const j = side > 0 ? i : n - 1 - i
      // a few point at their labels; many share the ring out evenly
      const a = list.length > 3 ? Math.PI / 2 - side * (Math.PI / 2 + (j / (list.length - 1) - 0.5) * -2.75) : Math.atan2(y * 0.8, side * 0.55)
      const ring = R * (0.64 + wob * 0.12)
      x = Math.cos(a) * ring
      by = Math.sin(a) * ring
      r = (n > 8 ? 0.066 : 0.085) * (1 + wob * 0.2)
      if (k.core) {
        x = -0.015
        by = 0.015
        r = 0.16
      } else if (n === 1) {
        x = 0
        by = 0
        r = 0.16
      }
      near = Math.max(0.1, chord(y, R + 0.05) + 0.03)
    }
    const far = chord(Math.min(0.93, Math.abs(y) + 0.06), 0.97)
    k.tag = { x: side * dir, y, near, far, at: n > 5 ? 2 : 3 }

    // seen from one power lower the bodies huddle, and leave room for the name of the cell
    let c
    if (rod) c = k.core ? { x: -0.44, y: 0, r: 0.1 } : { x: lerp(-0.3, 0.52, n > 2 ? around / (n - 2) : 0.5), y: 0.185, r: 0.028 }
    else if (k.core) c = { x: 0, y: -0.2, r: 0.12 }
    else if (node.shape === 'cluster' || !node.kids.some((q) => q.core)) {
      const a = around * 2.39996 + 0.6
      const d = Math.sqrt(around + (n > 1 ? 0.5 : 0)) * 0.082
      c = { x: Math.cos(a) * d * 1.25, y: -0.18 + Math.sin(a) * d * 0.8, r: node.shape === 'cluster' ? 0.052 : 0.06 }
    } else {
      const m = n - 1
      const a = -Math.PI / 2 + (m > 1 ? around / (m - 1) - 0.5 : 0.22) * Math.min(3.6, 0.62 * m)
      c = { x: Math.cos(a) * 0.36, y: Math.sin(a) * 0.36 - (m > 1 ? 0 : -0.04), r: m > 7 ? 0.034 : 0.045 }
      if (c.y > -0.05) c.x *= 1.12
    }
    if (!k.core) around++
    k.far = { x: c.x * dir, y: c.y, r: c.r }
    k.p = { x: x * dir, y: by, r, a: wob * 0.6 }
  })
}

// Halving a colony again and again along its longer side gives the family tree the division follows.
function lineage(kids) {
  if (kids.length === 1) return { kid: kids[0], ...kids[0].p, depth: 0 }
  const mean = (f) => kids.reduce((t, k) => t + f(k.p), 0) / kids.length
  const mx = mean((q) => q.x)
  const my = mean((q) => q.y)
  const vx = mean((q) => (q.x - mx) ** 2)
  const vy = mean((q) => (q.y - my) ** 2)
  const cov = mean((q) => (q.x - mx) * (q.y - my))
  const a = Math.atan2(2 * cov, vx - vy) / 2
  const line = [...kids].sort((m, n) => (m.p.x - n.p.x) * Math.cos(a) + (m.p.y - n.p.y) * Math.sin(a))
  const half = Math.ceil(line.length / 2)
  const pair = [lineage(line.slice(0, half)), lineage(line.slice(half))]
  // cells that have yet to divide give way to each other, so none lies over its sister
  const apart = Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y)
  if (kids[0].shape !== 'rod')
    for (const [q, other] of [pair, [...pair].reverse()]) if (q.pair) q.r = Math.min(q.r, Math.max(q.r * 0.62, apart - (other.pair ? Math.min(other.r, apart / 2) : other.r)))
  const r = Math.min(0.5, Math.hypot(pair[0].r, pair[1].r) * (kids[0].shape === 'rod' ? 0.86 : 0.96))
  return { x: (pair[0].x * pair[0].r ** 2 + pair[1].x * pair[1].r ** 2) / (pair[0].r ** 2 + pair[1].r ** 2), y: (pair[0].y + pair[1].y) / 2, r, a: (pair[0].a || 0) / 2 + (pair[1].a || 0) / 2, pair, seed: pair[0].seed, depth: 1 + Math.max(pair[0].depth, pair[1].depth) }
}

export function lay({ root, rtl }) {
  const dir = rtl ? -1 : 1
  Object.assign(root, { x: 0, y: 0, fs: 1, wr: 1, dir })
  const spots = root.kids.filter((k) => !k.paper)
  const [size, ...at] = SPOTS[spots.length] || SPOTS[1]
  spots.forEach((k, i) => (k.p = { x: at[i][0] * dir, y: at[i][1], r: size }))
  const paper = root.kids.find((k) => k.paper)
  if (paper) paper.p = { x: PAPER.x * dir, y: 0, r: 0.2 }

  const walk = (node) => {
    if (node.kind === 'part' && !node.paper) {
      const fill = node.group ? 0.8 : 0.87
      const at = node.kids[0].shape === 'rod' ? rack(node.kids, fill) : pack(node.kids, fill)
      node.kids.forEach((k, i) => (k.p = { a: 0, ...at[i] }))
      node.kids.forEach((k) => (k.p.seed = seed(k.key)))
      node.line = lineage(node.kids)
    } else if (node.kind === 'entry') inside(node, dir)
    for (const k of node.kids) {
      const own = k.paper ? 1.34 : k.kind === 'part' ? (k.alone ? 0.42 : k.group ? 0.96 : 0.92) : FILLS[k.shape]
      const c = Math.cos(node.rot || 0)
      const sn = Math.sin(node.rot || 0)
      k.x = node.x + (k.p.x * c - k.p.y * sn) * node.fs
      k.y = node.y + (k.p.x * sn + k.p.y * c) * node.fs
      k.rot = node.kind === 'slide' ? 0 : (node.rot || 0) + (k.p.a || 0)
      k.wr = k.p.r * node.fs
      k.fs = k.wr / own
      k.own = own
      k.seed = seed(k.key)
      walk(k)
    }
  }
  walk(root)
}
