// The few drawings that keep moving. Each is redrawn by hand, frame by frame:
// pen(path, colour, width) puts a stroke down on the board.
// env: { p  progress through the lesson 0..1   still  reduced motion
//        mem  scratch space that lives with the drawing   way  the career line, measured from the text }
import { circle } from './figures'

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const ease = (t) => t * t * (3 - 2 * t)

// A paper plane, nose along the angle a. It never flies upside down.
function plane(pen, [x, y, a], k, roll = 0) {
  const flip = Math.cos(a) < -0.01 ? -1 : 1
  const at = (px, up) => {
    const u = up * flip
    return `${x + (px * Math.cos(a) + u * Math.sin(a)) * k} ${y + (px * Math.sin(a) - u * Math.cos(a)) * k}`
  }
  const lift = 20 + roll * 5
  pen(`M${at(36, 0)}L${at(-34, lift)}L${at(-17, 0)}L${at(37, 0)}`, 'white', 3.6)
  pen(`M${at(-17, 0)}L${at(-22, -16)}L${at(-3, -7)}`, 'white', 3.4)
  pen(`M${at(36, 0)}L${at(-22, -16)}`, 'white', 3)
  pen(`M${at(30, 1)}L${at(-17, 0)}`, 'yellow', 2)
}

// dashes along a route from a to b
function trail(pen, route, a, b, colour, width, dash = 13, gap = 12) {
  for (let u = Math.max(0, a); u < b; u += dash + gap) {
    const [x, y] = route(u)
    const [x1, y1] = route(Math.min(b, u + dash))
    pen(`M${x} ${y}L${x1} ${y1}`, colour, width)
  }
}

// The greeting board: a paper plane crosses the empty part of the slate and turns one loop.
function flight(pen, w, h, t, env) {
  const m = env.mem
  if (!m.pts) {
    // one drawn curve: off from the left, a loop, out to the upper right
    const r = Math.min(h * 0.3, w * 0.17)
    const [cx, cy] = [w * 0.52, h * 0.52]
    const start = Math.min(40, w * 0.08)
    const pts = []
    for (let i = 0; i <= 60; i++) {
      const s = i / 60
      pts.push([start + (cx - start) * s, h * 0.78 + (cy + r - h * 0.78) * s + Math.sin(s * Math.PI) * h * 0.09])
    }
    for (let i = 1; i <= 60; i++) {
      const a = Math.PI / 2 - (i / 60) * Math.PI * 2
      pts.push([cx + Math.cos(a) * r + (i / 60) * r * 0.5, cy + Math.sin(a) * r])
    }
    const [sx, sy] = pts[pts.length - 1]
    for (let i = 1; i <= 60; i++) {
      const s = i / 60
      pts.push([sx + (w * 1.04 - sx) * s, sy - (sy - h * 0.12) * s * s])
    }
    m.route = along(pts)
  }
  const { route } = m
  const lap = route.total / 105 + 2.4 // seconds for one crossing, and a rest
  const u = env.still ? route.total * 0.8 : Math.min(route.total, (t % lap) * 105)
  const gone = env.still ? 0 : Math.max(0, (t % lap) * 105 - route.total)
  trail(pen, route, Math.max(0, gone * 3), u - 40, 'white', 2.2)
  if (!gone) plane(pen, route(u), clamp(h / 210, 0.62, 1.05), Math.sin(t * 2.4))
}

// a list of points as a function of the distance along it: route(u) = [x, y, angle]
export function along(pts) {
  const at = [0]
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const route = (u) => {
    const v = clamp(u, 0, at[at.length - 1])
    let lo = 0
    let hi = at.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (at[mid] <= v) lo = mid
      else hi = mid
    }
    const s = (v - at[lo]) / (at[hi] - at[lo] || 1)
    const [a, b] = [pts[lo], pts[hi]]
    return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, Math.atan2(b[1] - a[1], b[0] - a[0])]
  }
  route.total = at[at.length - 1]
  // the distance at which the line passes closest to a point
  route.near = (x, y) => {
    let best = 0
    let d = Infinity
    pts.forEach((p, i) => {
      const e = Math.hypot(p[0] - x, p[1] - y)
      if (e < d) [d, best] = [e, at[i]]
    })
    return best
  }
  return route
}

// The career line. Scrolling flies the plane; the line is drawn behind it and only dotted ahead.
function career(pen, w, h, t, env) {
  const { route, stops, small } = env.way
  if (!stops.length) return
  // where the plane should be for this much scrolling, with a pause at each stop
  let goal = stops[0].u + 46
  for (let i = 1; i <= stops.length; i++) {
    const from = stops[i - 1]
    const to = stops[i] || { key: 1, u: Math.min(route.total - (small ? 30 : 46), from.u + (small ? 90 : 210)) - 46 }
    if (env.p > from.key) goal = from.u + 46 + (to.u - from.u) * ease(clamp((env.p - from.key) / Math.max(0.001, to.key - from.key)))
  }
  if (env.still) goal = Math.min(route.total - (small ? 30 : 46), stops[stops.length - 1].u + (small ? 60 : 160))
  const m = env.mem
  if (m.u === undefined) Object.assign(m, { u: env.still ? goal : -30, t })
  const dt = Math.min(0.1, t - m.t)
  m.t = t
  m.u = env.still ? goal : m.u + (goal - m.u) * Math.min(1, dt * 5)

  const laid = Math.max(0, m.u - (small ? 26 : 40))
  const bits = Math.max(1, Math.round(laid / 26))
  if (laid > 8) pen('M' + Array.from({ length: bits + 1 }, (_, i) => route((laid * i) / bits).slice(0, 2).join(' ')).join('L'), 'white', small ? 3.4 : 4.4)
  trail(pen, route, m.u + (small ? 34 : 50), route.total, 'white', 1.8, 8, 14)

  for (const s of stops) {
    const on = m.u > s.u + 4
    const [x, y] = route(s.u)
    pen(small ? `M${x + 6} ${y}L${s.edge} ${y}` : `M${x} ${y + (s.edge > y ? 7 : -7)}L${x + 1} ${s.edge}`, on ? 'yellow' : 'white', on ? 3.2 : 1.6)
    pen(circle(x, y, on ? 7.5 : 4.5).d, on ? 'yellow' : 'white', on ? 4 : 2)
  }
  const [x, y, a] = route(m.u)
  plane(pen, [x, y, a + (env.still ? 0 : Math.sin(t * 2.2) * 0.05)], small ? 0.62 : 0.9, env.still ? 0 : Math.sin(t * 3))
}

export const LIVE = {
  flight: { fn: flight, fps: 24 },
  career: { fn: career, fps: 30 },
}
