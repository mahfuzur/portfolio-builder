// Finds the panel its place: beside the levelled shape, on the clearest part of the sheet.
import { ring } from './geometry'

const GAP = 26
const cover = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))

export function placePanel({ own, others, w, h, W, H, phone, rtl, links, view }) {
  const { cx, cy, left, top, bottom, base } = own
  const pad = phone ? 16 : 20
  const holdX = (x) => Math.max(pad, Math.min(W - w - pad, x))
  const holdY = (y) => Math.max(pad, Math.min(H - h - pad, y))
  const dialW = 220
  const near = { x: cx - left, y: cy - top, w: left * 2, h: top + bottom }
  if (links) {
    // the dial's own links are part of it
    near.x = rtl ? cx - ring.r : cx - dialW
    near.w = dialW + ring.r
    near.h = Math.max(ring.r * 2, links * ring.row)
    near.y = cy - near.h / 2
  }
  const blocks = others.map((o) => (o.dial ? { x: rtl ? o.cx - ring.r : o.cx - dialW, y: o.cy - (o.links * ring.row) / 2, w: dialW + ring.r, h: o.links * ring.row, cost: 2.5 } : { x: o.cx - o.r * 0.72, y: o.cy - (o.thick ? o.r * 0.8 : o.r * 0.72), w: o.r * 1.44, h: o.r * 1.44, cost: 1 }))

  const right = near.x + near.w + GAP
  const before = near.x - GAP - w
  const under = near.y + near.h + (phone ? 18 : GAP)
  const over = near.y - (phone ? 18 : GAP) - h
  const at = []
  if (!phone) {
    const ys = [cy + base, cy - top, cy + bottom - h, cy - h / 2]
    for (const x of rtl ? [before, right] : [right, before]) for (const y of ys) at.push([x, y])
  }
  const xs = phone ? [pad] : rtl ? [near.x + near.w - w, near.x] : [near.x, near.x + near.w - w]
  for (const y of [under, over]) for (const x of xs) at.push([x, y])

  let best
  at.forEach(([ax, ay], i) => {
    const spot = { x: holdX(ax), y: holdY(ay), w, h }
    let cost = i * (phone ? 1 : 900)
    cost += cover(spot, near) * 40
    for (const b of blocks) cost += cover(spot, b) * b.cost
    if (phone) cost += (Math.max(0, view[0] - spot.y) + Math.max(0, spot.y + h - view[1])) * w * 3
    if (!best || cost < best.cost) best = { ...spot, cost }
  })
  best.x = Math.round(best.x)
  best.y = Math.round(best.y)

  // the baseline runs on into the rule along the top of the panel
  const y = Math.round(cy + base)
  let line = null
  if (!phone && !links && Math.abs(best.y - y) < 2) {
    const from = best.x > cx ? cx + left * 0.6 : best.x + w
    const to = best.x > cx ? best.x : cx - left * 0.6
    if (to - from > 4) line = { left: from, top: best.y, width: to - from }
  }
  return { x: best.x, y: best.y, line }
}
