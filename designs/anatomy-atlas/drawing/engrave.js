// The engraver's tools. Everything printed on the plate and its leaves is made of three marks: an outline, a
// swelling line laid along a form, and a tapered line cut in from its shaded edge. Light falls from the upper left.

const f = (n) => String(Math.round(n * 10) / 10)
const P = (x, y) => `${f(x)} ${f(y)}`

// One point on a Catmull-Rom curve through `pts`, t from 0 to 1.
export function at(pts, t) {
  const n = pts.length - 1
  const s = Math.min(Math.max(t, 0), 1) * n
  const i = Math.min(Math.floor(s), n - 1)
  const k = s - i
  const p1 = pts[i]
  const p2 = pts[i + 1]
  const p0 = pts[i - 1] || [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]]
  const p3 = pts[i + 2] || [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]]
  const c = (a, b, d, e) => b + 0.5 * k * (d - a + k * (2 * a - 5 * b + 4 * d - e + k * (3 * (b - d) + e - a)))
  return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]
}

// The same curve as path data. `move` starts it, otherwise it carries on from where the pen is.
export function curve(pts, move = true) {
  let d = move ? `M${P(...pts[0])}` : `L${P(...pts[0])}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p0 = pts[i - 1] || p1
    const p3 = pts[i + 2] || p2
    d += `C${P(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)} ${P(p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)} ${P(...p2)}`
  }
  return d
}

export function closed(pts) {
  const n = pts.length
  let d = `M${P(...pts[0])}`
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]]
    d += `C${P(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)} ${P(p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)} ${P(...p2)}`
  }
  return d + 'Z'
}

export const mx = ([x, y]) => [-x, y]
export const mirror = (pts) => pts.map(mx)

// A form is stretched between rails: curves that all run the same way. at2(u, t) is a point on it, u across, t along.
// The first rail is the lit edge and the last the shaded one.
export const at2 = (rails, u, t) => (rails.length === 1 ? at(rails[0], t) : at(rails.map((r) => at(r, t)), u))
// Turned over for the other side of the figure. Upright forms swap their edges so the shade stays on the right.
export const turned = (rails, upright = true) => {
  const m = rails.map(mirror)
  return upright ? m.reverse() : m
}

// A line that swells to `w` in the middle and runs out at both ends.
function swell(p0, c1, c2, p3, w) {
  const dx = p3[0] - p0[0]
  const dy = p3[1] - p0[1]
  const l = Math.hypot(dx, dy) || 1
  const ox = (-dy / l) * w * 0.67
  const oy = (dx / l) * w * 0.67
  return `M${P(...p0)}C${P(c1[0] + ox, c1[1] + oy)} ${P(c2[0] + ox, c2[1] + oy)} ${P(...p3)}C${P(c2[0] - ox, c2[1] - oy)} ${P(c1[0] - ox, c1[1] - oy)} ${P(...p0)}`
}

// One swelling line along a form from t0 to t1.
export function along(rails, u, t0, t1, w) {
  const e = (t1 - t0) / 3
  const p0 = at2(rails, u, t0)
  const q1 = at2(rails, u, t0 + e)
  const q2 = at2(rails, u, t1 - e)
  const p3 = at2(rails, u, t1)
  // the cubic that passes through the two points in between
  const c1 = [0, 1].map((k) => (-5 * p0[k] + 18 * q1[k] - 9 * q2[k] + 2 * p3[k]) / 6)
  const c2 = [0, 1].map((k) => (2 * p0[k] - 9 * q1[k] + 18 * q2[k] - 5 * p3[k]) / 6)
  return swell(p0, c1, c2, p3, w)
}

// Lines following a form from end to end, heavier toward the shade and broken where the light falls.
export function fibres(rails, n, { w = 1.5, light = 0.32, t0 = 0.02, t1 = 0.98 } = {}) {
  let d = ''
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n
    const far = u < light ? ((light - u) / light) * 0.55 : (u - light) / (1 - light)
    const k = w * (0.42 + 0.58 * far)
    const jig = ((i * 37) % 11) / 11
    if (far < 0.24) {
      const gap = 0.16 * (1 - far * 3)
      const mid = 0.44 + jig * 0.08
      d += along(rails, u, t0, mid - gap, k) + along(rails, u, mid + gap, t1, k)
    } else d += along(rails, u, t0 + jig * 0.03, t1 - ((i * 23) % 7) / 200, k)
  }
  return d
}

// Lines cut in across a form from its shaded edge, each tapering to nothing. `depth` is how far in they reach.
export function across(rails, n, { depth = 0.45, w = 1.4, t0 = 0.03, t1 = 0.97, bow = 0.5, lit = false } = {}) {
  let d = ''
  const step = (t1 - t0) / n
  for (let i = 0; i <= n; i++) {
    const t = t0 + step * i
    const reach = depth * (0.78 + 0.22 * Math.sin(i * 2.4)) * (typeof lit === 'number' ? lit : 1)
    const e = lit ? 0 : 1
    const inner = lit ? reach : 1 - reach
    const a = at2(rails, e, t - step * 0.01)
    const mid = at2(rails, (e + inner) / 2, t + step * bow)
    const tip = at2(rails, inner, t + step * bow * 0.6)
    const next = at2(rails, e, t + 0.004)
    const l = Math.hypot(next[0] - a[0], next[1] - a[1]) || 1
    const b = [a[0] + ((next[0] - a[0]) / l) * w, a[1] + ((next[1] - a[1]) / l) * w]
    d += `M${P(...a)}Q${P(mid[0], mid[1])} ${P(...tip)}Q${P(mid[0] + ((next[0] - a[0]) / l) * w * 0.6, mid[1] + ((next[1] - a[1]) / l) * w * 0.6)} ${P(...b)}Z`
  }
  return d
}

// The edge of a form between two rails, closed at both ends.
export function edge(rails) {
  const a = rails[0]
  const b = [...rails[rails.length - 1]].reverse()
  return `${curve(a)}${curve(b, false)}Z`
}

// The two long edges on their own, for a bundle that runs out at its ends instead of being cut off.
export const rim = (rails) => curve(rails[0]) + curve(rails[rails.length - 1])

// A form around a centre line: [x, y, half its width] at each station.
export function tube(stations) {
  const line = stations.map(([x, y]) => [x, y])
  const side = (k) =>
    stations.map(([x, y, w], i) => {
      const p = line[Math.max(0, i - 1)]
      const q = line[Math.min(line.length - 1, i + 1)]
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
      return [x + ((q[1] - p[1]) / l) * w * k, y - ((q[0] - p[0]) / l) * w * k]
    })
  const [a, b] = [side(-1), side(1)]
  // the shaded edge is the one further right, or lower when the form lies flat
  const lean = b.reduce((n, p, i) => n + (p[0] - a[i][0]) + (p[1] - a[i][1]) * 0.6, 0)
  return lean >= 0 ? [a, b] : [b, a]
}

// A solid line that thins from w0 to w1 on its way.
export function stem(pts, w0, w1 = 0.4) {
  const n = pts.length - 1
  const [a, b] = tube(pts.map(([x, y], i) => [x, y, (w0 + (w1 - w0) * (i / n)) / 2]))
  return `${curve(a)}${curve([...b].reverse(), false)}Z`
}

// Curved hatching for a closed shape: scan lines cut in from the right-hand edge.
export function shade(pts, { gap = 4, depth = 0.5, w = 1.3, bow = 3, slope = 0.18 } = {}) {
  const ring = []
  const n = pts.length
  for (let i = 0; i < n * 8; i++) {
    const s = i / 8
    const k = Math.floor(s)
    const q = [pts[(k + n - 1) % n], pts[k], pts[(k + 1) % n], pts[(k + 2) % n]]
    ring.push(at(q, (1 + s - k) / 3))
  }
  const skew = ([x, y]) => y - x * slope
  const ys = ring.map(skew)
  const [top, end] = [Math.min(...ys), Math.max(...ys)]
  let d = ''
  let i = 0
  for (let y = top + gap; y < end - 1; y += gap, i++) {
    const xs = []
    ring.forEach((p, j) => {
      const q = ring[(j + 1) % ring.length]
      const [s0, s1] = [skew(p) - y, skew(q) - y]
      if (s0 < 0 !== s1 < 0) xs.push(p[0] + ((q[0] - p[0]) * s0) / (s0 - s1))
    })
    xs.sort((a, b) => a - b)
    for (let j = 0; j + 1 < xs.length; j += 2) {
      const wide = xs[j + 1] - xs[j]
      if (wide < 1.5) continue
      const x1 = xs[j + 1]
      const x0 = x1 - wide * depth * (0.8 + 0.2 * Math.sin(i * 2.1))
      const m = (x0 + x1) / 2
      const Y = (x) => y + x * slope
      d += `M${P(x1, Y(x1) - w / 2)}Q${P(m, Y(m) + bow - w / 3)} ${P(x0, Y(x0))}Q${P(m, Y(m) + bow + w / 3)} ${P(x1, Y(x1) + w / 2)}Z`
    }
  }
  return d
}

export const dot = (x, y, r) => `M${P(x - r, y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`
export const oval = (x, y, rx, ry) => [
  [x, y - ry],
  [x + rx * 0.71, y - ry * 0.71],
  [x + rx, y],
  [x + rx * 0.71, y + ry * 0.71],
  [x, y + ry],
  [x - rx * 0.71, y + ry * 0.71],
  [x - rx, y],
  [x - rx * 0.71, y - ry * 0.71],
]

// the same scatter every time
export function dice(seed) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}
