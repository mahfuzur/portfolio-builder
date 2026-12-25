// The flat step drawings: the same bricks as in the scene, drawn as lines. What stands already is
// grey, the brick of this step is in colour. Made on the server too, so it is there without scripts.
import { memo } from 'react'
import { bounds } from './shapes'
import { inkOn, mix } from './colors'

const A = (30 * Math.PI) / 180
const E = (32 * Math.PI) / 180
const [ca, sa, ce, se] = [Math.cos(A), Math.sin(A), Math.cos(E), Math.sin(E)]
const U = 20 // drawing units to a stud
const at = (x, y, z) => [(x * ca - z * sa) * U, ((x * sa + z * ca) * se - y * ce) * U]
const n1 = (v) => Math.round(v * 10) / 10
const path = (pts, open) => pts.map((p, i) => `${i ? 'L' : 'M'}${n1(p[0])} ${n1(p[1])}`).join('') + (open ? '' : 'Z')

// what is behind comes first; bricks never overlap, so one of the three tests always settles it
function order(list) {
  const e = 0.02
  const behind = (a, b) => a.x + a.w <= b.x + e || a.y + a.h <= b.y + e || a.z + a.d <= b.z + e
  const out = []
  const state = new Map()
  const visit = (s) => {
    if (state.has(s)) return
    state.set(s, 1)
    for (const q of list) if (q !== s && !state.has(q) && behind(q, s) && !behind(s, q)) visit(q)
    out.push(s)
  }
  list.forEach(visit)
  return out
}

const GREY = { front: '#e9e9e4', side: '#d8d8d2', top: '#f7f7f3', line: '#a3a39c' }
function shades(c, lit) {
  if (!lit) return GREY
  return { front: c, side: mix(c, '#000000', 0.2), top: mix(c, '#ffffff', 0.24), line: '#1b1b1b' }
}

const round = (cx, cy, r, ry, from, to, n = 14) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / n
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * ry]
  })

function Shape({ s, colors, lit, small }) {
  const { x, y, z, w, h, d } = s
  const c = shades(colors[s.c], lit)
  const [X, Y, Z] = [x + w, y + h, z + d]
  if (s.kind === 'label') {
    if (!lit || small || s.face !== 'front') return null
    const [ox, oy] = at(x + w / 2, y + h / 2, Z)
    const size = Math.min(h * 0.86, (w * 1.75) / Math.max(1, s.text.length))
    if (size < 0.24) return null
    return (
      <text transform={`matrix(${ca} ${n1(sa * se * 100) / 100} 0 ${n1(ce * 100) / 100} ${n1(ox)} ${n1(oy)})`} fontSize={n1(size * U)} textAnchor="middle" dominantBaseline="central" fill={inkOn(colors[s.c])} stroke="none">
        {s.text}
      </text>
    )
  }
  if (s.kind === 'arch') {
    const r = w / 2 - s.leg
    const spring = h - s.crown - Math.min(r, h - s.crown - 0.1)
    const curve = [[X - s.leg, y], ...round(x + w / 2, y + spring, r, h - s.crown - spring, 0, Math.PI), [x + s.leg, y]]
    const front = [[x, y], [x, Y], [X, Y], [X, y], ...curve].map(([a, b]) => at(a, b, Z))
    return (
      <>
        <path d={path([[x + s.leg, y], ...round(x + w / 2, y + spring, r, h - s.crown - spring, Math.PI, 0), [X - s.leg, y]].map(([a, b]) => at(a, b, z)).concat(curve.map(([a, b]) => at(a, b, Z))))} fill={c.side} fillRule="evenodd" />
        <path d={path(front)} fill={c.front} />
        <path d={path([at(X, y, Z), at(X, y, z), at(X, Y, z), at(X, Y, Z)])} fill={c.side} />
        <path d={path([at(x, Y, Z), at(X, Y, Z), at(X, Y, z), at(x, Y, z)])} fill={c.top} />
      </>
    )
  }
  if (s.kind === 'barrel') {
    const edge = round(x + w / 2, y, w / 2, h, 0, Math.PI, 20)
    const seen = edge.filter((_, i) => i <= 13)
    return (
      <>
        <path d={path([...seen.map(([a, b]) => at(a, b, Z)), ...seen.map(([a, b]) => at(a, b, z)).reverse()])} fill={c.top} />
        <path d={path(edge.map(([a, b]) => at(a, b, Z)))} fill={c.front} />
      </>
    )
  }
  if (s.kind === 'wedge') {
    const lip = 0.22
    // heights of the four top corners: left back, right back, right front, left front
    const [lb, rb, rf, lf] = { front: [h, h, lip, lip], back: [lip, lip, h, h], right: [h, lip, lip, h], left: [lip, h, h, lip] }[s.dir]
    return (
      <>
        <path d={path([at(x, y + lb, z), at(X, y + rb, z), at(X, y + rf, Z), at(x, y + lf, Z)])} fill={c.top} />
        <path d={path([at(x, y, Z), at(X, y, Z), at(X, y + rf, Z), at(x, y + lf, Z)])} fill={c.front} />
        <path d={path([at(X, y, Z), at(X, y, z), at(X, y + rb, z), at(X, y + rf, Z)])} fill={c.side} />
      </>
    )
  }
  const studs = []
  if (s.studs && !small) {
    const [nx, nz] = [Math.max(1, Math.floor(w + 0.01)), Math.max(1, Math.floor(d + 0.01))]
    for (let k = 0; k < nz; k++)
      for (let i = 0; i < nx; i++) {
        const [px, py] = at(x + w / 2 + i - (nx - 1) / 2, Y, z + d / 2 + k - (nz - 1) / 2)
        const [r, ry, up] = [0.33 * U, 0.33 * U * se, 0.18 * U]
        studs.push(<path key={`${i} ${k}`} d={`M${n1(px - r)} ${n1(py)}v${-up}a${n1(r)} ${n1(ry)} 0 0 1 ${n1(r * 2)} 0v${up}a${n1(r)} ${n1(ry)} 0 0 1 ${n1(-r * 2)} 0M${n1(px - r)} ${n1(py - up)}a${n1(r)} ${n1(ry)} 0 0 0 ${n1(r * 2)} 0`} fill={c.top} />)
      }
  }
  return (
    <>
      <path d={path([at(x, y, Z), at(X, y, Z), at(X, Y, Z), at(x, Y, Z)])} fill={c.front} />
      <path d={path([at(X, y, Z), at(X, y, z), at(X, Y, z), at(X, Y, Z)])} fill={c.side} />
      <path d={path([at(x, Y, Z), at(X, Y, Z), at(X, Y, z), at(x, Y, z)])} fill={c.top} />
      {studs}
    </>
  )
}

// parts: every part of the model. step: how many stand already; the next one is drawn in colour,
// a little above its place, unless `all` asks for the whole model, in colour ("lit") or in grey ("grey").
// small leaves out studs and print.
function Drawing({ parts, step = 0, all = '', small = false, colors }) {
  const list = []
  const next = all ? null : parts[step]
  const lift = next && step > 0 ? 1.7 : 0
  parts.slice(0, all ? parts.length : step).forEach((p, i) => p.shapes.forEach((s) => list.push({ ...s, lit: all === 'lit', i })))
  const above = next ? next.shapes.map((s) => ({ ...s, y: s.y + lift, lit: true, i: step })) : []
  // the frame is as wide as the finished model and as high as this step
  const { lo, hi } = bounds(parts.flatMap((p) => p.shapes))
  const top = (all ? hi[1] : bounds([...parts.slice(0, step).flatMap((p) => p.shapes), ...above]).hi[1]) + 0.3
  const pts = [lo[0], hi[0]].flatMap((x) => [lo[1], top].flatMap((y) => [lo[2], hi[2]].map((z) => at(x, y, z))))
  const [xs, ys] = [pts.map((p) => p[0]), pts.map((p) => p[1])]
  const [x0, x1, y0, y1] = [Math.min(...xs) - 6, Math.max(...xs) + 6, Math.min(...ys) - 6, Math.max(...ys) + 8]
  let guides = null
  if (lift) {
    const b = bounds(next.shapes)
    guides = [[b.lo[0], b.hi[2]], [b.hi[0], b.hi[2]], [b.hi[0], b.lo[2]]].map(([x, z], i) => {
      const [p, q] = [at(x, b.lo[1], z), at(x, b.lo[1] - lift, z)]
      return <path key={i} d={path([p, q], true)} strokeDasharray="4 4" stroke="#1b1b1b" fill="none" />
    })
  }
  const draw = (s, i) => <Shape key={`${s.lit ? 'n' : 'o'}${s.i}-${i}`} s={s} colors={colors} lit={s.lit} small={small} />
  return (
    <svg viewBox={`${n1(x0)} ${n1(y0)} ${n1(x1 - x0)} ${n1(y1 - y0)}`} aria-hidden="true" strokeWidth="1" strokeLinejoin="round">
      <g stroke={all === 'lit' ? '#1b1b1b' : GREY.line}>{order(list).map(draw)}</g>
      <g stroke="#1b1b1b">
        {guides}
        {order(above).map(draw)}
      </g>
    </svg>
  )
}

export default memo(Drawing)
