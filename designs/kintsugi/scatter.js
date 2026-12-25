// Where the loose shards rest on the cloth: pulled apart around the bowl's outline, a little turned, each as near
// its place as there is room. Units as in geometry.js. The same bowl on the same screen always lies the same way.
import { FOOT, dice, inside } from './geometry'

const rad = Math.PI / 180

// room: { x0, y0, x1, y1 } is the cloth in view, `keep` are boxes nothing should lie on, and `first`
// the shards that go home before the visitor does anything.
export function scatter(g, room, keep, first, seed) {
  const rnd = dice(`${seed}/scatter`)
  const poses = {}
  const lying = []
  const all = g.order.map((id) => g.shards[id])
  const large = all.filter((s) => s.kind !== 'chip' && s.area > 26000).sort((a, b) => b.area - a.area)
  const rest = all.filter((s) => !large.includes(s)).sort((a, b) => b.area - a.area)
  const many = large.length > 6

  const outline = (s) => s.loops[0].filter((_, i) => i % 3 === 0)
  const move = (pts, c, p) => {
    const [cos, sin] = [Math.cos(p.r), Math.sin(p.r)]
    return pts.map(([x, y]) => [c[0] + p.x + (x - c[0]) * cos - (y - c[1]) * sin, c[1] + p.y + (x - c[0]) * sin + (y - c[1]) * cos])
  }
  const boxOf = (pts) => pts.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [1e9, 1e9, -1e9, -1e9])

  const taken = first.filter((id) => g.shards[id]).map((id) => ({ id, loops: g.shards[id].loops, box: g.shards[id].box }))

  const cost = (pts, holes, id) => {
    const box = boxOf(pts)
    let bad = 0
    for (const [x, y] of pts) {
      const out = Math.max(room.x0 - x, x - room.x1, room.y0 - y, y - room.y1)
      if (out > 0) bad += 30 + out
      if (Math.hypot(x, y) < FOOT + 14) bad += 26
      for (const k of keep) if (x > k.x0 && x < k.x1 && y > k.y0 && y < k.y1) bad += 40
    }
    for (const o of [...lying, ...taken]) {
      if (o.id === id) continue
      if (box[0] > o.box[2] + 12 || box[2] < o.box[0] - 12 || box[1] > o.box[3] + 12 || box[3] < o.box[1] - 12) continue
      for (const [x, y] of pts) if (inside(o.loops, x, y)) bad += 24
      for (const [x, y] of o.loops[0]) if (inside([pts, ...holes], x, y)) bad += 24
    }
    return bad
  }

  const settle = (s, tries, next) => {
    const pts = outline(s)
    let best = null
    for (let i = 0; i < tries; i++) {
      const p = next(i / tries)
      const at = move(pts, s.c, p)
      const holes = s.loops.slice(1).map((l) => move(l, s.c, p))
      const c = cost(at, holes, s.id) + p.far
      if (!best || c < best.c) best = { c, p, at, holes }
    }
    poses[s.id] = { x: best.p.x, y: best.p.y, r: best.p.r }
    lying.push({ loops: [best.at, ...best.holes], box: boxOf(best.at) })
  }

  for (const s of large) {
    if (s.hollow) {
      // the whole body in one piece, lifted off the foot and laid down a little to one side
      const w = Math.min((room.x1 - room.x0) / 2 - 505, 150)
      const h = Math.min((room.y1 - room.y0) / 2 - 505, 95)
      poses[s.id] = { x: Math.max(24, w) * g.flip, y: Math.max(20, h), r: 0.24 * g.flip }
      continue
    }
    const l = Math.hypot(...s.c) || 1
    const [ux, uy] = [s.c[0] / l, s.c[1] / l]
    settle(s, many ? 420 : 260, (t) => {
      const d = (many ? 84 : 92) + rnd() * (60 + 130 * t)
      const side = (rnd() - 0.5) * 2 * (24 + 60 * t)
      const r = (rnd() - 0.5) * 2 * (many ? 24 : 17) * rad
      return { x: ux * d - uy * side, y: uy * d + ux * side, r, far: d * 0.05 + (Math.abs(r) < 0.07 ? 12 : 0) }
    })
  }
  for (const s of rest)
    settle(s, 420, () => {
      const x = room.x0 + rnd() * (room.x1 - room.x0)
      const y = room.y0 + rnd() * (room.y1 - room.y0)
      const [dx, dy] = [x - s.c[0], y - s.c[1]]
      const d = Math.hypot(dx, dy)
      return { x: dx, y: dy, r: (rnd() - 0.5) * 2.2, far: d * 0.11 + (d < 70 ? 60 : 0) }
    })
  return poses
}
