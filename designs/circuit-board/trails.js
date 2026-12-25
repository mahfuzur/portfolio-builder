// Paths the light can take, worked out from the routed copper.
import { lengthOf, pathOf } from './layout.js'

export const SPEED = 1.15 // pixels a millisecond, the same on every trace

const turn = (pts) => [...pts].reverse()

// the copper from one part to another: one wire, or two when a job lies between them
export function trail(model, board, from, to) {
  const one = board.pairs[`${from}~${to}`]
  if (one) return one.pts
  const back = board.pairs[`${to}~${from}`]
  if (back) return turn(back.pts)
  const mid = model.home[to] || model.home[from]
  if (!mid || mid === from || mid === to) return null
  const a = trail(model, board, from, mid)
  const b = trail(model, board, mid, to)
  return a && b ? [...a, ...b] : null
}

export const beam = (pts, start = 0, faint = false) => {
  const len = lengthOf(pts)
  return { d: pathOf(pts), len, start, ms: len / SPEED, faint }
}

// All the light that leaves one part, and when it reaches the others.
export function lightFrom(model, board, id) {
  const beams = []
  const arrive = {}
  for (const g of model.joined[id])
    for (const x of g.items) {
      const pts = trail(model, board, id, x.id)
      if (!pts) continue
      const b = beam(pts)
      beams.push(b)
      arrive[x.id] = b.ms
    }
  // from a skill it goes on, through the job, to the projects that used it there
  for (const p of model.used[id] || []) {
    const job = model.home[p]
    const pts = job && trail(model, board, job, p)
    if (!pts || arrive[job] === undefined) continue
    const b = beam(pts, arrive[job], true)
    beams.push(b)
    arrive[p] = b.start + b.ms
  }
  return { beams, arrive }
}

// The wires under a point: the nearest, and those that share its copper there.
export function wiresAt(board, x, y, reach) {
  const hits = []
  for (const p of Object.values(board.pairs)) {
    let best = null
    let run = 0
    for (let i = 1; i < p.pts.length; i++) {
      const [ax, ay] = p.pts[i - 1]
      const [bx, by] = p.pts[i]
      const dx = bx - ax
      const dy = by - ay
      const l = Math.hypot(dx, dy)
      if (!l) continue
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (l * l)))
      const off = Math.hypot(ax + dx * t - x, ay + dy * t - y)
      if (off <= reach && (!best || off < best.off)) best = { off, at: run + l * t, i, spot: [ax + dx * t, ay + dy * t], dir: [dx / l, dy / l] }
      run += l
    }
    if (best) hits.push({ pair: p, ...best })
  }
  if (!hits.length) return null
  hits.sort((a, b) => a.off - b.off)
  return hits.filter((h) => h.pair.a === hits[0].pair.a && h.off - hits[0].off < 1.5)
}

// what is left of a wire from where it was touched to one of its ends
export const rest = (hit, onward) => (onward ? [hit.spot, ...hit.pair.pts.slice(hit.i)] : [hit.spot, ...turn(hit.pair.pts.slice(0, hit.i))])

// a point some way along a path
export function along(pts, far) {
  let left = far
  for (let i = 1; i < pts.length; i++) {
    const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    if (left <= l && l) {
      const t = Math.max(0, left / l)
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]
    }
    left -= l
  }
  return pts[pts.length - 1]
}
