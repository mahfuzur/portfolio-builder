// Where the model goes in the window, and where a card goes beside a piece of furniture.
import { iso, outline } from './room'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// Largest scale at which the model keeps clear of the name, the line under it and what is below.
// `clear` is a list of boxes at the top of the window, `floor` the lowest line the model may reach.
export function fitRoom({ room, flip, w, h, clear, floor, still, lift }) {
  const [ox, oy] = iso([room.width / 2, 0, room.depth / 2])
  const middle = flip ? -ox : ox
  const [apex, r1, r2, , l2, l1] = outline(room, flip).map(([x, y]) => [x - middle, y - oy])
  const low = outline(room, flip)[3][1] - oy
  const [left, right] = flip ? [r1, l1] : [l1, r1]
  // upper edge of the model at a distance from its middle
  const edge = (x) => {
    if (x < left[0] || x > right[0]) return Infinity
    const to = x < apex[0] ? left : right
    return apex[1] + ((to[1] - apex[1]) * (x - apex[0])) / (to[0] - apex[0])
  }
  const side = still ? 6 : Math.max(18, w * 0.02)
  const wide = right[0] - left[0]
  const tall = low - apex[1]
  let s = Math.min((w - side * 2) / wide, (floor - lift) / tall)
  const spread = still ? 0 : w * 0.13
  let best = null
  for (; s > 8 && !best; s *= 0.985) {
    const from = side - left[0] * s
    const to = w - side - right[0] * s
    const mid = clamp(w / 2 - ((left[0] + right[0]) / 2) * s, from, to)
    for (const off of [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1]) {
      const cx = clamp(mid + off * spread, from, to)
      let least = lift - apex[1] * s
      for (const b of clear) {
        const a = (b.left - cx) / s
        const z = (b.right - cx) / s
        const near = a <= apex[0] && z >= apex[0] ? apex[0] : z < apex[0] ? z : a
        const e = edge(near)
        if (e < Infinity) least = Math.max(least, b.bottom + b.pad - e * s)
      }
      const most = floor - low * s
      if (least <= most) {
        best = { s, cx, cy: least + (most - least) * 0.5, w, h, still }
        break
      }
    }
  }
  const view = best || { s: 8, cx: w / 2, cy: h / 2, w, h, still }
  view.at = (p) => {
    const [x, y] = iso(p)
    return [view.cx + ((flip ? -x : x) - middle) * view.s, view.cy + (y - oy) * view.s]
  }
  view.floor = floor
  view.bottom = view.cy + low * view.s
  view.top = view.cy + apex[1] * view.s
  return view
}

const around = (points) => {
  const x = points.map((p) => p[0])
  const y = points.map((p) => p[1])
  return { left: Math.min(...x), right: Math.max(...x), top: Math.min(...y), bottom: Math.max(...y) }
}

// what a section's furniture covers on the screen
export function boxOf(room, view, section) {
  const main = { about: ['armchair'], experience: ['desk'], projects: ['shelf0', 'shelf1'], skills: ['counter'], education: ['frames'], contact: ['hall'] }[section]
  const points = room.pieces
    .filter((p) => main.includes(p.id))
    .flatMap((p) => [-0.5, 0.5].flatMap((a) => [0, 1].flatMap((b) => [-0.5, 0.5].map((c) => view.at([p.at[0] + p.size[0] * a, p.at[1] + p.size[1] * b, p.at[2] + p.size[2] * c])))))
  return around(points)
}

const over = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))

// The card opens on whichever side of the thing covers least of it and of the name.
export function placeCard({ thing, card, w, h, avoid, flip }) {
  const edge = Math.max(16, w * 0.02)
  const gap = 34
  const midX = (thing.left + thing.right) / 2 - card.w / 2
  const midY = (thing.top + thing.bottom) / 2 - card.h / 2
  const tries = [
    { x: thing.right + gap, y: midY, cost: flip ? 9000 : 0 },
    { x: thing.left - gap - card.w, y: midY, cost: flip ? 0 : 9000 },
    { x: midX, y: thing.bottom + gap * 0.8, cost: 7000 },
    { x: thing.right + gap, y: thing.bottom - card.h * 0.35, cost: 5000 },
    { x: thing.left - gap - card.w, y: thing.bottom - card.h * 0.35, cost: 9000 },
  ]
  let best = null
  for (const t of tries) {
    const x = clamp(t.x, edge, w - edge - card.w)
    const y = clamp(t.y, edge, Math.max(edge, h - edge - card.h))
    const r = { left: x, top: y, right: x + card.w, bottom: y + card.h }
    const cost = t.cost + over(r, thing) * 6 + avoid.reduce((n, a) => n + over(r, a) * 1.5, 0) + Math.abs(t.y - y) * 20
    if (!best || cost < best.cost) best = { x, y, cost, box: r }
  }
  return best
}

