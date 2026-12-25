// Where everything on the panel stands, in panel pixels, for one of three sizes. Pure.
// The root is at 0,0 and up is negative until the very end, when all of it is moved into the panel.
import { wrap } from './model.js'

export const SPEED = 600 // pixels a second, for light in a channel

const SIZES = {
  desktop: { root: 58, limb: 42, r: 31, a: 98, gap: 13, label: 152, row: 150, rise: 296, first: 212, bend: 68, lean: 0.63, pitch: 6.6, name: 24, nameSize: 38, plate: 380, roots: 5, rootCol: 204, side: true },
  tablet: { root: 54, limb: 38, r: 29, a: 84, gap: 12, label: 140, row: 142, rise: 268, first: 188, bend: 58, lean: 0.62, pitch: 6, name: 24, nameSize: 34, plate: 316, roots: 4, rootCol: 186, side: true },
  phone: { root: 46, limb: 31, r: 24, a: 55, gap: 8, label: 84, row: 128, rise: 212, first: 158, bend: 44, lean: 0.5, pitch: 5, name: 18, nameSize: 30, plate: 304, roots: 3, rootCol: 122, side: false },
}
// How the limbs are set out, lowest row first. A tall narrow screen stacks them round a trunk.
const ROWS = {
  desktop: [[], [1], [2], [3], [2, 2], [2, 3]],
  tablet: [[], [1], [2], [2, 1], [2, 2], [2, 2, 1]],
  phone: [[], [1], [2], [2, 1], [2, 2], [2, 2, 1]],
}

/* ------------------------------------------------------------------ paths */

const n1 = (v) => Math.round(v * 10) / 10
// A path is a start and a list of cubic curves; a straight run is a curve with its handles on the line.
class Path {
  constructor(x, y) {
    this.d = `M${n1(x)} ${n1(y)}`
    this.at = [x, y]
    this.length = 0
  }
  curve(a, b, c, d, x, y) {
    const [x0, y0] = this.at
    let [px, py] = this.at
    for (let i = 1; i <= 16; i++) {
      const t = i / 16
      const u = 1 - t
      const qx = u * u * u * x0 + 3 * u * u * t * a + 3 * u * t * t * c + t * t * t * x
      const qy = u * u * u * y0 + 3 * u * u * t * b + 3 * u * t * t * d + t * t * t * y
      this.length += Math.hypot(qx - px, qy - py)
      ;[px, py] = [qx, qy]
    }
    this.d += `C${n1(a)} ${n1(b)} ${n1(c)} ${n1(d)} ${n1(x)} ${n1(y)}`
    this.at = [x, y]
    return this
  }
  line(x, y) {
    const [x0, y0] = this.at
    this.length += Math.hypot(x - x0, y - y0)
    this.d += `L${n1(x)} ${n1(y)}`
    this.at = [x, y]
    return this
  }
  // up from here to x, y, leaving and arriving upright. `o` is this groove's place in its bundle: it moves
  // the bend up or down, so that grooves side by side stay apart where they run across.
  sway(x, y, o = 0) {
    const [x0, y0] = this.at
    if (Math.abs(x - x0) < 0.5) return this.line(x, y)
    const mid = (y0 + y) / 2 + Math.sign(x - x0) * o * Math.min(1, Math.abs(x - x0) / 160)
    return this.curve(x0, mid, x, mid, x, y)
  }
}

/* ------------------------------------------------------------------- tree */

// Places the nodes of one limb in two columns either side of its stem, and says in which order their grooves lie.
function shoot(limb) {
  const units = limb.nodes.filter((n) => !n.parent).map((n) => [n, ...limb.nodes.filter((k) => k.parent === n.id)])
  const cols = { '-1': [], 1: [] }
  const height = (d) => cols[d].reduce((h, u) => h + u.length, 0)
  let top = null
  if (units.length === 1) return { spine: units[0], cols, top, order: [...units[0]], levels: units[0].length }
  units.forEach((u) => cols[height(-1) <= height(1) ? -1 : 1].push(u))
  // an odd one goes on the stem, at the top
  const last = units[units.length - 1]
  const d = cols[-1].includes(last) ? -1 : 1
  if (last.length === 1 && height(d) - height(-d) === 1) {
    cols[d].pop()
    top = last[0]
  }
  const order = [...cols[-1].flatMap((u) => u), ...(top ? [top] : []), ...[...cols[1]].reverse().flatMap((u) => [...u].reverse())]
  return { cols, top, order, levels: Math.max(height(-1), height(1)) + (top ? 1 : 0) }
}

export function layout(tree, size) {
  const P = SIZES[size]
  const nodes = {}
  const segs = [] // solid channels
  const hooks = [] // dotted channels
  const half = P.a + P.r + P.gap + P.label
  const plan = ROWS[size][tree.limbs.length]

  /* which limb stands where */
  const list = [...tree.limbs]
  // three side by side: the fullest one in the middle
  if (plan[plan.length - 1] === 3) {
    const row = list.splice(-3)
    const most = row.reduce((m, l) => (l.nodes.length > m.nodes.length ? l : m), row[1])
    row.splice(row.indexOf(most), 1)
    list.push(row[0], most, row[1])
  }
  const rows = plan.map((n) => list.splice(0, n))
  // grooves leave the root in this order, left to right, so no two bundles cross
  const outward = (i) => (i >= rows.length ? [] : rows[i].length === 2 ? [rows[i][0], ...outward(i + 1), rows[i][1]] : rows[i])
  // as many as the root is wide; past that, skills of one limb share a groove on the way to it
  const cap = Math.min(9, Math.floor((1.68 * P.root) / P.pitch / Math.max(1, tree.limbs.length)))
  const grooves = Object.fromEntries(tree.limbs.map((l) => [l.id, Math.min(cap, l.nodes.length)]))
  const total = tree.limbs.reduce((n, l) => n + grooves[l.id], 0)
  const slots = {}
  let at = 0
  for (const l of outward(0)) {
    slots[l.id] = at
    at += grooves[l.id]
  }
  const slotX = (i) => (i - (total - 1) / 2) * P.pitch

  let y = -P.rise
  rows.forEach((row, ri) => {
    const above = rows.slice(ri + 1).flat()
    const trunk = above.length ? (above.reduce((n, l) => n + grooves[l.id], 0) * P.pitch) / 2 + 12 : 4
    const axes = row.length === 1 ? [0] : row.length === 2 ? [-(half + trunk), half + trunk] : [-(2 * half + 8), 0, 2 * half + 8]
    let highest = y
    row.forEach((limb, li) => {
      const ax = axes[li]
      const lx = Math.round(ax * (row.length === 3 ? P.lean : Math.min(P.lean, 0.72)))
      const ly = row.length === 3 && li === 1 ? y - 26 : y
      const s = shoot(limb)
      nodes[limb.id] = { x: lx, y: ly, r: P.limb, tag: wrap(limb.name, 18, 2), row: ri }

      // root to limb
      const g = grooves[limb.id]
      const low = nodes[limb.id].y + 26
      const trunks = Array.from({ length: g }, (_, j) => {
        const sx = slotX(slots[limb.id] + j)
        const o = (j - (g - 1) / 2) * P.pitch
        const p = new Path(sx, -P.root * 0.5)
        // a bundle for a higher row climbs straight past the rows below it first
        if (ri) p.line(sx, y + Math.max(P.first, 170))
        p.sway(lx + o, low, o)
        const seg = { id: `${limb.id}-t${j}`, tier: 1, to: limb.id, d: p.d, length: p.length }
        segs.push(seg)
        return seg
      })

      // limb to its nodes
      const count = s.order.length
      const offset = (n) => (s.order.indexOf(n) - (count - 1) / 2) * P.pitch
      const knee = ly - P.limb - (P.first - P.bend - P.limb) + 4
      const stem = (n) => {
        const o = offset(n)
        return new Path(lx + o, ly - P.limb * 0.6).sway(ax + o, knee, o)
      }
      const add = (n, x, ny, side, label) => {
        nodes[n.id] = { x, y: ny, r: P.r, side, label, lines: size === 'phone' && label === 'side' ? wrap(n.name, 12, 3) : wrap(n.name, 18, 2), limb: limb.id }
        highest = Math.min(highest, ny - P.r - (label === 'top' ? 48 : 0))
      }
      const push = (n, path, from) => segs.push({ id: `${n.id}-s`, tier: 2, from, to: n.id, trunk: trunks[Math.floor((s.order.indexOf(n) * g) / count)].id, d: path.d, length: path.length })
      const climb = (kid, base) => {
        const b = nodes[base.id]
        const p = new Path(b.x, b.y - P.r + 1).line(b.x, nodes[kid.id].y + P.r - 1)
        segs.push({ id: `${kid.id}-k`, tier: 3, from: base.id, to: kid.id, d: p.d, length: p.length })
      }

      if (s.spine) {
        const [base, kid] = s.spine
        const by = ly - P.first + 10
        add(base, ax, by, 1, kid ? 'side' : 'top')
        push(base, stem(base).line(ax + offset(base), by + P.r - 2))
        if (kid) {
          add(kid, ax, by - P.row, 1, 'top')
          push(kid, stem(kid).line(ax + offset(kid), by + P.r - 2))
          climb(kid, base)
        }
      } else {
        for (const d of [-1, 1]) {
          let level = 0
          for (const unit of s.cols[d]) {
            const ny = ly - P.first - level * P.row
            const x = ax + d * P.a
            const centre = unit.reduce((t, n) => t + offset(n), 0) / unit.length
            unit.forEach((n, i) => {
              add(n, x, ny - i * P.row, d, 'side')
              const o = offset(n)
              const end = ny + d * (o - centre)
              const bx = ax + o
              const p = stem(n).line(bx, end + P.bend)
              p.curve(bx, end + P.bend * 0.42, bx + d * P.bend * 0.42, end, x - d * (P.r - 3), end)
              push(n, p)
              if (i) climb(n, unit[0])
            })
            level += unit.length
          }
        }
        if (s.top) {
          const ny = ly - P.first - (s.levels - 1) * P.row + P.row * 0.12
          add(s.top, ax, ny, 1, 'top')
          push(s.top, stem(s.top).line(ax + offset(s.top), ny + P.r - 2))
        }
      }
    })
    y = highest - P.first * 0.86
  })

  /* the root and what is written round it */
  const name = wrap(tree.name, P.name, 4)
  const longest = Math.max(...name.map((l) => Array.from(l).length))
  const nameSize = Math.min(P.nameSize, Math.round((P.plate - 44) / (Math.max(8, longest) * 0.56)))
  const role = tree.label ? wrap(tree.label, size === 'desktop' ? 42 : 34, 2) : []
  const plate = { y: P.root + 14, w: P.plate, h: 24 + name.length * Math.round(nameSize * 1.16) + (role.length ? 4 + role.length * 21 : 0), name, size: nameSize, role }
  nodes.root = { x: 0, y: 0, r: P.root, plate }
  let bottom = plate.y + plate.h
  let words = null
  if (tree.sentence && P.side) words = { x: P.root + 34, y: -5, w: 268 }
  else if (tree.sentence) {
    const lines = Math.ceil(Array.from(tree.sentence).length / 38) + (/\S{36}/.test(tree.sentence) ? 1 : 0)
    words = { x: -P.plate / 2, y: bottom + 14, w: P.plate, h: lines * 23 }
    bottom += 14 + words.h
  }
  const foot = bottom

  /* projects: under a skill they used, or else under the name plate */
  for (const p of tree.projects.filter((q) => q.home)) {
    const n = nodes[p.home]
    const d = n.side || 1
    const x = n.x + d * (P.r + 17)
    const dy = n.y + P.row * 0.44
    nodes[p.id] = { x, y: dy, r: 11, side: d, lines: size === 'phone' ? wrap(p.name, 11, 3) : wrap(p.name, 20, 2), diamond: true }
    const path = new Path(n.x + d * P.r * 0.42, n.y + P.r * 0.92)
    path.curve(n.x + d * P.r * 0.42, dy - 8, n.x + d * P.r * 0.6, dy, x - d * 13, dy)
    hooks.push({ id: `${p.id}-h`, tier: 4, from: p.home, to: p.id, d: path.d, length: path.length })
  }
  const free = tree.projects.filter((p) => !p.home)
  const first = foot + 74
  // every row uses the same columns, so the dots for a lower row can run down the gaps between them
  const columns = (n) => {
    const mid = (P.roots - 1) / 2
    const all = Array.from({ length: P.roots }, (_, i) => i - mid)
    if (free.length <= P.roots) return all.slice(0, n).map((_, i) => i - (n - 1) / 2)
    const even = n % 2 === 0
    return all
      .filter((c) => c || !even)
      .sort((p, q) => Math.abs(p) - Math.abs(q) || p - q)
      .slice(0, n)
      .sort((p, q) => p - q)
  }
  free.forEach((p, i) => {
    const row = Math.floor(i / P.roots)
    const x = columns(Math.min(P.roots, free.length - row * P.roots))[i % P.roots] * P.rootCol
    const ry = first + row * 112
    nodes[p.id] = { x, y: ry, r: 11, side: 0, lines: size === 'phone' ? wrap(p.name, 10, 3) : wrap(p.name, 20, 2), diamond: true }
    const start = (at) => new Path(Math.max(-0.42, Math.min(0.42, at / (P.roots * P.rootCol))) * P.plate, foot + 6)
    let path
    if (!row) path = start(x).sway(x, ry - 14)
    else {
      const d = x > 0 ? -1 : 1 // the gap towards the middle
      const gap = x + d * (P.rootCol / 2 - row * (size === 'phone' ? 4 : 5))
      path = start(gap).sway(gap, first - 20).line(gap, ry - 26)
      path.curve(gap, ry - 9, gap - d * 9, ry, gap - d * 26, ry).line(x + d * 15, ry)
    }
    hooks.push({ id: `${p.id}-h`, tier: 1, from: 'root', to: p.id, d: path.d, length: path.length })
    bottom = Math.max(bottom, ry + 62)
  })

  /* the panel */
  const xs = Object.values(nodes)
  const reach = Math.max(P.plate / 2 + 30, ...xs.map((n) => (n.tag ? Math.abs(n.x) + 90 : n.side ? Math.abs(n.x + (n.label === 'top' ? 0 : n.side * (P.r + P.gap + P.label))) : Math.abs(n.x) + P.rootCol / 2)))
  const top = Math.min(...xs.map((n) => n.y - n.r - (n.label === 'top' ? 52 : 0)))
  const margin = size === 'phone' ? 34 : 76
  const box = { left: -reach - margin, right: reach + margin, top: top - margin, bottom: bottom + (size === 'phone' ? 26 : 40) }

  /* when light gets where: a tier at a time, and a row of limbs together */
  const by = Object.fromEntries([...segs, ...hooks].map((g) => [g.id, g]))
  const START = 0.25
  nodes.root.t = 0.1
  rows.forEach((row) => {
    const own = segs.filter((g) => g.tier === 1 && row.some((l) => l.id === g.to))
    const lit = START + Math.max(...own.map((g) => g.length)) / SPEED
    own.forEach((g) => (g.t = START))
    row.forEach((l) => {
      nodes[l.id].t = lit
      for (const g of segs.filter((k) => k.tier === 2 && nodes[k.to].limb === l.id)) {
        g.t = lit
        // light bound for a node that stands on another waits there for the last run
        nodes[g.to].t = lit + g.length / SPEED
      }
      for (const g of segs.filter((k) => k.tier === 3 && nodes[k.to].limb === l.id)) {
        g.t = nodes[g.from].t
        nodes[g.to].t = g.t + g.length / SPEED
      }
    })
  })
  for (const h of hooks) {
    h.t = nodes[h.from].t + 0.15
    nodes[h.to].t = h.t + h.length / SPEED
  }
  const done = Math.max(0.6, ...xs.map((n) => n.t)) + 0.5

  // the channels light runs through to reach a node, each with the seconds it takes to get to its start
  const route = (id) => {
    if (id === 'root') return []
    const n = nodes[id]
    if (n.tag) return segs.filter((g) => g.to === id && g.tier === 1).map((g) => ({ g, t: 0 }))
    if (n.diamond) {
      const h = by[`${id}-h`]
      const way = route(h.from)
      const last = way[way.length - 1]
      return [...way, { g: h, t: last ? last.t + last.g.length / SPEED : 0 }]
    }
    const s = by[`${id}-s`]
    const trunk = by[s.trunk]
    const t = trunk.length / SPEED
    const way = [{ g: trunk, t: 0 }, { g: s, t }]
    const k = by[`${id}-k`]
    if (k) way.push({ g: k, t: t + s.length / SPEED })
    return way
  }

  return { size, P, nodes, segs, hooks, words, box, foot, done, route, roots: free.length ? first + 62 : 0, order: outward(0).map((l) => l.id) }
}
