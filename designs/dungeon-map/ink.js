// Turns the plan into strokes: pencil for the whole of it, and for each chamber and each square of
// corridor the ink that goes over it.
import { box, chance, lengthOf, pathOf, wobbler } from './pen'
import { U } from './rooms'
import { stair, tuft } from './things'

const IN = { left: [1, 0], right: [-1, 0], top: [0, 1], bottom: [0, -1] }

// the wall of a chamber as one closed line, clockwise from the top left
function outline({ x, y, w, h, d }) {
  const [tl, tr, br, bl] = d.corners
  const [X, Y, W, H] = [x * U, y * U, w * U, h * U]
  const out = []
  const corner = ([kind, r], cx, cy, sx, sy, from) => {
    const R = r * U
    if (kind === 'sq') out.push([cx, cy])
    else if (kind === 'cut') out.push(...(from === 0 || from === 2 ? [[cx, cy + sy * R], [cx + sx * R, cy]] : [[cx + sx * R, cy], [cx, cy + sy * R]]))
    else {
      const [ox, oy] = [cx + sx * R, cy + sy * R]
      const a0 = Math.PI + (from * Math.PI) / 2
      const n = Math.ceil(R / 6)
      for (let i = 0; i <= n; i++) {
        const a = a0 + (i / n) * (Math.PI / 2)
        out.push([ox + Math.cos(a) * R, oy + Math.sin(a) * R])
      }
    }
  }
  corner(tl, X, Y, 1, 1, 0)
  corner(tr, X + W, Y, -1, 1, 1)
  corner(br, X + W, Y + H, -1, -1, 2)
  corner(bl, X, Y + H, 1, -1, 3)
  out.push(out[0])
  return out
}

const contains = (poly, x, y) => {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [[ax, ay], [bx, by]] = [poly[i], poly[j]]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside
  }
  return inside
}
const toLine = (poly, x, y) => {
  let best = Infinity
  for (let i = 1; i < poly.length; i++) {
    const [[ax, ay], [bx, by]] = [poly[i - 1], poly[i]]
    const [dx, dy] = [bx - ax, by - ay]
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
    best = Math.min(best, (x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2)
  }
  return Math.sqrt(best)
}

// the opening of a door as a stretch of wall
const gapOf = ({ x, y, wall }) => {
  const [l, t] = [x * U, y * U]
  if (wall === 'left') return [[l, t], [l, t + U]]
  if (wall === 'right') return [[l + U, t], [l + U, t + U]]
  if (wall === 'top') return [[l, t], [l + U, t]]
  return [[l, t + U], [l + U, t + U]]
}

// cuts the closed wall at its openings. Each piece starts and ends at one.
function pieces(poly, gaps) {
  const pts = []
  for (let i = 1; i < poly.length; i++) {
    const [a, b] = [poly[i - 1], poly[i]]
    const len = Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)
    if (len < 0.01) continue
    // the openings on this stretch, as shares of its length
    const cuts = gaps
      .map(([p, q]) => {
        const on = (r) => Math.abs((b[0] - a[0]) * (r[1] - a[1]) - (b[1] - a[1]) * (r[0] - a[0])) / len < 0.5
        if (!on(p) || !on(q)) return null
        const s = [p, q].map((r) => ((r[0] - a[0]) * (b[0] - a[0]) + (r[1] - a[1]) * (b[1] - a[1])) / (len * len)).sort((m, n) => m - n)
        return s[0] > -0.01 && s[1] < 1.01 ? s : null
      })
      .filter(Boolean)
      .sort((m, n) => m[0] - n[0])
    const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    let from = 0
    for (const [s, e] of cuts) {
      pts.push({ line: [at(from), at(Math.max(0, s))] }, { cut: true })
      from = Math.min(1, e)
    }
    pts.push({ line: [at(from), b] })
  }
  const first = pts.findIndex((p) => p.cut)
  const turned = first < 0 ? pts : [...pts.slice(first + 1), ...pts.slice(0, first + 1)]
  const out = [[]]
  for (const p of turned) {
    if (p.cut) out.push([])
    else {
      const chain = out.at(-1)
      if (!chain.length) chain.push(p.line[0])
      chain.push(p.line[1])
    }
  }
  return out.filter((c) => c.length > 1 && lengthOf(c) > 1)
}

// a line cut in the middle, so that two pens can start at its ends and meet
function halves(line) {
  const half = lengthOf(line) / 2
  let sum = 0
  for (let i = 1; i < line.length; i++) {
    sum += lengthOf([line[i - 1], line[i]])
    if (sum >= half) return [line.slice(0, i + 1), line.slice(i).reverse()]
  }
  return [line]
}

export function drawAll(plan, seed) {
  const rnd = chance(`${seed}/ink`)
  const inkHand = wobbler(`${seed}/pen`)
  const looseHand = wobbler(`${seed}/pencil`)
  const smallHand = (l) => inkHand(l, 0.45, 12)

  // squares, and what they belong to: a chamber's number in the list, or its place in the corridor
  const cells = new Map()
  const key = (x, y) => `${x},${y}`
  const polys = plan.rooms.map(outline)
  plan.rooms.forEach((r, i) => {
    for (let x = r.x; x < r.x + r.w; x++) for (let y = r.y; y < r.y + r.h; y++) if (contains(polys[i], (x + 0.5) * U, (y + 0.5) * U)) cells.set(key(x, y), i)
    r.steps.forEach(([x, y]) => cells.set(key(x, y), i))
  })
  const base = plan.rooms.length
  plan.halls.forEach(([x, y], i) => cells.set(key(x, y), base + i))

  // a corridor square has a wall wherever the next square is rock
  const edgesOf = (x, y) => {
    const out = []
    if (!cells.has(key(x, y - 1))) out.push([[x * U, y * U], [(x + 1) * U, y * U]])
    if (!cells.has(key(x, y + 1))) out.push([[x * U, (y + 1) * U], [(x + 1) * U, (y + 1) * U]])
    if (!cells.has(key(x - 1, y))) out.push([[x * U, y * U], [x * U, (y + 1) * U]])
    if (!cells.has(key(x + 1, y))) out.push([[(x + 1) * U, y * U], [(x + 1) * U, (y + 1) * U]])
    return out
  }

  const units = plan.rooms.map((r, i) => {
    const mine = plan.openings.filter((o) => o.room === i)
    const main = mine.find((o) => o.main) || mine[0]
    const from = main ? gapOf(main).reduce((s, p) => [s[0] + p[0] / 2, s[1] + p[1] / 2], [0, 0]) : [r.x * U, r.y * U]
    const chains = pieces(polys[i], mine.map(gapOf))
    let walls = chains.flatMap(halves)
    const furn = r.d.furn.flat().map((line) => line.map(([a, b]) => [(plan.rtl ? r.w * U - a : a) + r.x * U, b + r.y * U]))
    const doors = mine
      .filter((o) => o.door)
      .map((o) => {
        const [a, b] = gapOf(o)
        const [cx, cy] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
        const across = o.wall === 'left' || o.wall === 'right'
        return smallHand(across ? box(cx - 6, cy - U / 2 + 3, 12, U - 6) : box(cx - U / 2 + 3, cy - 6, U - 6, 12))
      })
    if (r.d.open) {
      // past the gate there is only one wall, and grass where the others would be
      const [p, q] = gapOf(main)
      const across = main.wall === 'left' || main.wall === 'right'
      const lineAt = across ? p[0] : p[1]
      walls = walls.flatMap((chain) => {
        const kept = chain.filter((pt) => Math.abs(pt[across ? 0 : 1] - lineAt) < 1)
        return kept.length > 1 ? [kept] : []
      })
      const [X, Y, W, H] = [r.x * U, r.y * U, r.w * U, r.h * U]
      for (let s = 16; s < 2 * (W + H); s += 30 + rnd() * 24) {
        const [tx, ty] = s < W ? [X + s, Y] : s < W + H ? [X + W, Y + s - W] : s < 2 * W + H ? [X + W - (s - W - H), Y + H] : [X, Y + H - (s - 2 * W - H)]
        if (Math.abs((across ? tx : ty) - lineAt) > 18) furn.push(...tuft(tx + (rnd() - 0.5) * 12, ty + (rnd() - 0.5) * 12 + 4, 0.7 + rnd() * 0.3))
      }
      // the gate itself: two leaves standing open
      const [ix, iy] = IN[main.wall]
      const leaf = (at) => (across ? [[at[0], at[1]], [at[0] + ix * 24, at[1]]] : [[at[0], at[1]], [at[0], at[1] + iy * 24]])
      furn.unshift(leaf(p), leaf(q))
    }
    if (r.steps.length) {
      const xs = r.steps.map(([x]) => x)
      const [sx, sy] = [Math.min(...xs) * U, r.steps[0][1] * U]
      walls.push([[sx, sy], [sx + 3 * U, sy]], [[sx, sy + U], [sx + 3 * U, sy + U]])
      furn.push(...stair(sx + 4, sy, 3 * U - 14, U - 10, 9, plan.rtl ? 1 : -1))
    }
    const texts = r.d.texts.map((t) => ({ ...t, x: (plan.rtl ? r.w * U - t.x : t.x) + r.x * U, y: t.y + r.y * U }))
    return { room: i, from, poly: polys[i], open: r.d.open, steps: r.steps, plain: walls, walls: walls.map((l) => inkHand(l)), furn: furn.map(smallHand), doors, texts, hatch: [] }
  })
  plan.halls.forEach(([x, y], i) => {
    units.push({ hall: i, from: [(x + 0.5) * U, (y + 0.5) * U], cell: [x, y], plain: edgesOf(x, y), walls: edgesOf(x, y).map((l) => inkHand(l)), furn: [], doors: [], texts: [], hatch: [] })
  })

  /* ---------- the hatching: small groups of strokes in the rock, close to a wall ---------- */

  const nearby = (x, y) => {
    const [cx, cy] = [Math.floor(x / U), Math.floor(y / U)]
    const out = new Set()
    for (let a = cx - 1; a <= cx + 1; a++) for (let b = cy - 1; b <= cy + 1; b++) {
      const u = cells.get(key(a, b))
      if (u !== undefined) out.add(u)
    }
    // the cut corner of a chamber is rock, but the wall is near
    plan.rooms.forEach((r, i) => x > (r.x - 1) * U && x < (r.x + r.w + 1) * U && y > (r.y - 1) * U && y < (r.y + r.h + 1) * U && out.add(i))
    return [...out]
  }
  const away = (u, x, y) => {
    const unit = units[u]
    if (unit.cell || plan.rooms[u].steps.some(([a, b]) => a === Math.floor(x / U) && b === Math.floor(y / U))) {
      const [a, b] = unit.cell || [0, 0]
      if (!unit.cell) return -1
      const dx = Math.max(a * U - x, x - (a + 1) * U)
      const dy = Math.max(b * U - y, y - (b + 1) * U)
      return dx > 0 && dy > 0 ? Math.sqrt(dx * dx + dy * dy) : Math.max(dx, dy)
    }
    let d = contains(unit.poly, x, y) ? -1 : toLine(unit.poly, x, y)
    for (const [a, b] of plan.rooms[u].steps) {
      const dx = Math.max(a * U - x, x - (a + 1) * U, 0)
      const dy = Math.max(b * U - y, y - (b + 1) * U, 0)
      d = Math.min(d, Math.sqrt(dx * dx + dy * dy))
    }
    return d
  }
  const GAP = 13.5
  for (let gy = -U; gy < (plan.h + 1) * U; gy += GAP) {
    for (let gx = -U; gx < (plan.w + 1) * U; gx += GAP) {
      const [jx, jy, ja, jn, jd] = [rnd(), rnd(), rnd(), rnd(), rnd()]
      const x = gx + (jx - 0.5) * 8
      const y = gy + (jy - 0.5) * 8
      const near = nearby(x, y)
      if (!near.length) continue
      let owner = -1
      let least = Infinity
      for (const u of near) {
        const d = away(u, x, y)
        if (d < least) [owner, least] = [u, d]
      }
      if (least < 1 || least > 17 + jd * 9) continue
      const r = plan.rooms[owner]
      if (r?.d.open) {
        const main = plan.openings.find((o) => o.room === owner)
        const [p] = gapOf(main)
        const [ix, iy] = IN[main.wall]
        if ((x - p[0]) * ix + (y - p[1]) * iy > 0) continue
      }
      const turn = ja * Math.PI
      const [ux, uy] = [Math.cos(turn), Math.sin(turn)]
      const n = 3 + (jn > 0.55 ? 1 : 0)
      const group = []
      for (let i = 0; i < n; i++) {
        const off = (i - (n - 1) / 2) * 4.1
        const [mx, my] = [x - uy * off, y + ux * off]
        const long = 7.5 + rnd() * 2.5
        // keep the longest stretch that stays in the rock
        const ok = []
        for (let s = -4; s <= 4; s++) {
          const [px, py] = [mx + (ux * long * s) / 4, my + (uy * long * s) / 4]
          ok.push(near.every((u) => away(u, px, py) > 2) ? [px, py] : null)
        }
        let run = []
        let best = []
        for (const p of [...ok, null]) {
          if (p) run.push(p)
          else {
            if (run.length > best.length) best = run
            run = []
          }
        }
        if (best.length > 2) group.push([best[0], best.at(-1)])
      }
      if (group.length) units[owner].hatch.push({ group, d: (x - units[owner].from[0]) ** 2 + (y - units[owner].from[1]) ** 2 })
    }
  }
  for (const u of units) u.hatch = u.hatch.sort((a, b) => a.d - b.d).flatMap((h) => h.group)

  /* ---------- pencil: every wall and door once, lightly ---------- */

  const pencil = units.flatMap((u) => [...u.plain.map((l) => looseHand(l, 1.3, 20)), ...u.doors])

  return { units, cells, pencil }
}

// the floor wash. Past the gate there is no floor.
export function washOf(unit) {
  const square = ([x, y]) => box(x * U - 1, y * U - 1, U + 2, U + 2)
  if (unit.cell) return pathOf([square(unit.cell)])
  return unit.open ? '' : pathOf([unit.poly, ...unit.steps.map(square)])
}

// where a hatching stroke goes, in few letters: there are thousands of them
export const hatchPath = (lines) => lines.map(([[a, b], [c, d]]) => `M${Math.round(a)} ${Math.round(b)}l${Math.round(c - a)} ${Math.round(d - b)}`).join('')
