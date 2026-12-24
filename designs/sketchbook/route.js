// The way here, laid across a spread: down the left page, over the wire and up the
// right one. Works for any number of stops.

export const PAGE_W = 620
export const PAGE_H = 800
const GUTTER_Y = 730
const NEAR = 128
const FAR = 492

// height each stop has to itself, and where it sits. The left page has a title on top.
const place = (n, from, to) => {
  const slot = (to - from) / n
  return Array.from({ length: n }, (_, i) => from + slot * (i + 0.5))
}
export const slotOf = (n, side) => (side === 'L' ? 580 : 650) / Math.max(1, n)
export const leftStops = (n) => place(n, 130, 710).map((y, i) => [i % 2 ? FAR : NEAR, Math.round(y)])
export const rightStops = (n) => place(n, 700, 50).map((y, i) => [i % 2 ? FAR : NEAR, Math.round(y)])

// On a tablet the two pages are one tall sheet, and the way runs down it in one go. The room
// for each stop follows what model.js let it say, which depends on how full its page is in
// the book; three stops or fewer spread out over the sheet.
const PAD_TOP = 130
const SPREAD = [0, 520, 400, 300]
const ROOM = { L: [0, 236, 236, 165, 145, 116], R: [0, 236, 236, 180, 145, 116] }
export function padStops(total) {
  const left = Math.ceil(total / 2)
  const at = []
  let y = PAD_TOP
  let half = y
  for (let i = 0; i < total; i++) {
    const room = SPREAD[total] || (i < left ? ROOM.L[left] : ROOM.R[total - left])
    at.push([i % 2 ? FAR : NEAR, Math.round(y + room / 2)])
    y += room
    if (i === left - 1) half = y
  }
  // half: where the first page ends and the second begins
  return { at, half, all: y }
}

// an S between two stops, so the line crosses the page where there is no writing
const between = ([x, y], [nx, ny]) => {
  const d = ny - y
  const dx = nx - x
  return [[x + dx * 0.02, y + d * 0.36], [x + dx * 0.24, y + d * 0.48], [x + dx * 0.76, y + d * 0.52], [nx - dx * 0.02, y + d * 0.64]]
}

export function leftWay(stops) {
  const [first] = stops
  const pts = [[58, 118], [first[0] - 34, 128]]
  stops.forEach((s, i) => {
    pts.push(s)
    if (stops[i + 1]) pts.push(...between(s, stops[i + 1]))
    else {
      const [x, y] = s
      const drop = Math.min(66, (GUTTER_Y - y) * 0.6)
      pts.push([x + (x > 300 ? 8 : 14), y + drop], [x > 300 ? 548 : x + 130, GUTTER_Y - 8])
    }
  })
  pts.push([PAGE_W + 34, GUTTER_Y])
  return pts
}

export function padWay(stops) {
  const [first] = stops
  return [[58, 118], [first[0] - 34, 128], ...stops.flatMap((s, i) => (stops[i + 1] ? [s, ...between(s, stops[i + 1])] : [s]))]
}

export function rightWay(stops) {
  const pts = [[-34, GUTTER_Y], [40, GUTTER_Y - 4]]
  // nobody lives here yet: the line wanders up the empty page and stops
  if (!stops.length) return [...pts, [170, 690], [250, 600], [190, 520], [120, 570], [190, 640], [330, 580], [400, 470], [360, 380]]
  stops.forEach((s, i) => {
    if (!i && GUTTER_Y - s[1] > 90) pts.push([s[0] - 12, (GUTTER_Y + s[1]) / 2 + 14])
    pts.push(s)
    if (stops[i + 1]) pts.push(...between(s, stops[i + 1]))
  })
  return pts
}

const bezier = (pts) =>
  pts.slice(0, -1).map((p1, i) => {
    const p0 = pts[i - 1] || p1
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] || p2
    return [p1, [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6], p2]
  })

const r1 = (v) => Math.round(v * 10) / 10

// path data for the paper plane, evenly spaced points for the dots, and how far
// along (in %) each stop is
export function survey(pts, stops) {
  const segs = bezier(pts)
  const d = `M${pts[0].map(r1).join(' ')}${segs.map(([, a, b, c]) => `C${[...a, ...b, ...c].map(r1).join(' ')}`).join('')}`
  const line = [[...pts[0], 0]]
  let len = 0
  segs.forEach(([a, b, c, e]) => {
    for (let i = 1; i <= 24; i++) {
      const t = i / 24
      const u = 1 - t
      const x = u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * e[0]
      const y = u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * e[1]
      const [px, py] = line[line.length - 1]
      len += Math.hypot(x - px, y - py)
      line.push([x, y, len])
    }
  })
  const at = (dist) => {
    const i = Math.max(1, line.findIndex((p) => p[2] >= dist))
    const [x0, y0, l0] = line[i - 1]
    const [x1, y1, l1] = line[i]
    const k = l1 > l0 ? (dist - l0) / (l1 - l0) : 0
    return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]
  }
  const steps = []
  for (let s = 0; s + 11 < len; s += 20) steps.push([at(s), at(s + 11)])
  const share = stops.map(([sx, sy]) => {
    const near = line.reduce((m, p) => (Math.hypot(p[0] - sx, p[1] - sy) < Math.hypot(m[0] - sx, m[1] - sy) ? p : m))
    // the plane comes down just short of the sketch, where it can be seen
    return r1((Math.max(0, near[2] - 62) / len) * 100)
  })
  return { d, share, draw: (p) => steps.forEach(([a, b]) => p.line(...a, ...b, { c: 'red', w: 2.8, passes: 1, a: 0.6 })) }
}
