// All the measuring. Angles are degrees clockwise from twelve o'clock; the years start there and stop short of a
// full turn, and the gap that is left holds the names of the rings.
export const GAP = 27
export const TURN = 360 - GAP
const SMALLEST = 6 // degrees: the narrowest a job is drawn at rest
const RAD = Math.PI / 180

export const lerp = (a, b, t) => a + (b - a) * t
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const smooth = (t) => t * t * (3 - 2 * t)
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
export const arcLength = (r, degrees) => r * degrees * RAD
export const toDegrees = (r, px) => px / r / RAD
const n = (x) => Math.round(x * 100) / 100
export const at = (r, a) => [n(r * Math.sin(a * RAD)), n(-r * Math.cos(a * RAD))]
const sweep = (r, a0, a1) => `A${n(r)} ${n(r)} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${a1 > a0 ? 1 : 0} ${at(r, a1).join(' ')}`

export const arc = (r, a0, a1) => `M${at(r, a0).join(' ')}${sweep(r, a0, a1)}`
export const spoke = (a, r0, r1) => `M${at(r0, a).join(' ')}L${at(r1, a).join(' ')}`
// A slice of a ring, with half of a two-pixel gap taken off each end
export function slice(r0, r1, a0, a1, gap = 1) {
  const cut = (r) => Math.min(toDegrees(r, gap), (a1 - a0) * 0.3)
  const [p0, p1] = [cut(r0), cut(r1)]
  return `M${at(r0, a0 + p0).join(' ')}L${at(r1, a0 + p1).join(' ')}${sweep(r1, a0 + p1, a1 - p1)}L${at(r0, a1 - p0).join(' ')}${sweep(r0, a1 - p0, a0 + p0)}Z`
}

// A chord from the arc [a0, a1] at radius ra to the arc [b0, b1] at radius rb, drawn as far as `grown`
export function chord(ra, a0, a1, rb, b0, b1, grown = 1) {
  const steps = 18
  const one = []
  const two = []
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * grown
    const r = lerp(ra, rb, t)
    one.push(at(r, lerp(a0, b0, smooth(t))).join(' '))
    two.unshift(at(r, lerp(a1, b1, smooth(t))).join(' '))
  }
  return `M${one.join('L')}L${two.join('L')}Z`
}

export const under = (a) => a > 95 && a < 265 // text here is turned round so it is never upside down

// A path for text centred on angle `a`, `row` lines out from radius r
export function textPath(r, a, size, room = 0) {
  const flip = under(a)
  const base = r + (flip ? size * 0.36 : -size * 0.36)
  const half = Math.min(170, toDegrees(base, room / 2 + 12))
  return flip ? arc(base, a + half, a - half) : arc(base, a - half, a + half)
}

// ---- the scale: break points in time, and the angle each one sits at

export function scale(m) {
  const points = new Set()
  const parts = []
  for (const x of [...m.inner, ...m.dots]) points.add(x.v0).add(x.v1)
  if (m.dated) points.add(m.t0).add(m.t1)
  if (!points.size || !m.dated) points.add(m.u0).add(m.u0 + 1)
  const v = [...points].sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > 1e-6)
  const loose = m.loose ? (m.dated ? Math.min(TURN * 0.32, Math.max(m.looseInner * 9, m.loose * 6.5, 14)) : TURN) : m.dated ? 0 : TURN
  const seam = m.loose && m.dated ? 4 : 0
  const years = TURN - loose - seam
  for (let i = 0; i < v.length - 1; i++) {
    const d = v[i + 1] - v[i]
    if (m.dated && v[i] < m.t1 - 1e-6) parts.push((d / (m.t1 - m.t0)) * years)
    else if (m.dated && v[i] < m.u0 - 1e-6) parts.push(seam)
    else parts.push(d * loose)
  }
  // short jobs are widened until each can be picked out
  const inside = (x) => parts.map((_, i) => v[i] > x.v0 - 1e-6 && v[i + 1] < x.v1 + 1e-6)
  const least = Math.min(SMALLEST, (TURN * 0.8) / Math.max(1, m.inner.length))
  for (let k = 0; k < 4; k++) {
    const locked = parts.map(() => false)
    for (const x of m.inner) {
      const mine = inside(x)
      const sum = parts.reduce((s, p, i) => s + (mine[i] ? p : 0), 0)
      if (sum > 0 && sum < least + 0.01) mine.forEach((yes, i) => yes && ((parts[i] *= least / sum), (locked[i] = true)))
    }
    const held = parts.reduce((s, p, i) => s + (locked[i] ? p : 0), 0)
    const free = parts.reduce((s, p, i) => s + (locked[i] ? 0 : p), 0)
    if (free > 0) parts.forEach((p, i) => locked[i] || (parts[i] = (p * (TURN - held)) / free))
    else parts.forEach((p, i) => (parts[i] = (p * TURN) / held))
  }
  return { v, parts }
}

// The same scale with some stretches opened to fill half the circle and the others squeezed
export function open({ v, parts }, spans) {
  let use = parts
  if (spans.length) {
    const hot = parts.map((_, i) => spans.some(([a, b]) => v[i] > a - 1e-6 && v[i + 1] < b + 1e-6))
    const sum = parts.reduce((s, p, i) => s + (hot[i] ? p : 0), 0)
    if (sum > 0 && sum < 180) use = parts.map((p, i) => (hot[i] ? (p * 180) / sum : (p * (TURN - 180)) / (TURN - sum)))
  }
  let total = 0
  return [0, ...use.map((p) => (total += p))]
}

export function angle(v, a, x) {
  if (x <= v[0]) return a[0]
  for (let i = 1; i < v.length; i++) if (x <= v[i]) return lerp(a[i - 1], a[i], (x - v[i - 1]) / (v[i] - v[i - 1]))
  return a[a.length - 1]
}

// ---- how the radius is shared out

export function bands(R, compact, m) {
  const has = { j: m.inner.length > 0, p: m.dots.length > 0, s: m.lanes.length > 0 }
  const count = Object.values(has).filter(Boolean).length
  const centre = R * (count === 1 && !has.s ? 0.74 : count === 1 ? 0.6 : count === 2 ? 0.47 : compact ? 0.44 : 0.4)
  const start = centre + (compact ? 5 : 8)
  const share = {
    j: has.j ? 1 : 0,
    p: has.p ? (compact ? 0.62 : 0.78) : 0,
    s: has.s ? Math.max(1.3, m.lanes.length * 0.3) : 0,
  }
  const all = share.j + share.p + share.s || 1
  const j1 = start + ((R - start) * share.j) / all
  const p1 = j1 + ((R - start) * share.p) / all
  return { R, centre, j0: start, j1, p0: j1, p1, s0: p1, s1: R }
}

// Everything that moves, as plain numbers, for one state of the chart. Two of these can be blended.
export function shape({ m, base, size, focus }) {
  const { R, compact } = size
  const f = focus ? m.byId[focus] : null
  const b = bands(R, compact, m)
  const spans = !f ? [] : f.kind === 'skill' ? f.spans : [[f.v0, f.v1]]
  const a = open(base, spans)
  const { v } = base
  const angleOf = (x) => angle(v, a, x)
  const tied = new Set(!f ? [] : f.kind === 'skill' ? f.uses : f.kind === 'project' ? [...f.jobs, ...f.skills] : [...f.projects, ...f.skills])
  const mood = (x) => (!f ? { hot: 0, dim: 0 } : x === f ? { hot: 1, dim: 0 } : tied.has(x) ? { hot: 0, dim: 0 } : { hot: 0, dim: 1 })

  const inner = {}
  const thick = b.j1 - b.j0 - (m.dots.length || m.lanes.length ? (compact ? 3 : 6) : 0)
  for (const x of m.inner) {
    const near = m.inner.filter((o) => o.lanes === x.lanes && o.v0 < x.v1 && o.v1 > x.v0)
    const weight = (lane) => (near.some((o) => o === f && o.lane === lane) ? 2.4 : 1)
    const weights = Array.from({ length: x.lanes }, (_, i) => weight(i))
    const sum = weights.reduce((s, w) => s + w, 0)
    const before = weights.slice(0, x.lane).reduce((s, w) => s + w, 0)
    const look = mood(x)
    const inset = look.dim * thick * 0.17
    const r0 = b.j0 + (thick * before) / sum
    const r1 = b.j0 + (thick * (before + weights[x.lane])) / sum - (x.lane < x.lanes - 1 ? 2 : 0)
    inner[x.id] = { ...look, r0: r0 + inset, r1: r1 - inset + look.hot * (compact ? 2 : 4) }
  }

  // dots sit at the middle of their dates and are nudged apart where they would touch
  const dots = {}
  const middle = b.p0 + (b.p1 - b.p0) * (compact ? 0.5 : 0.36)
  const room = toDegrees(middle, compact ? 13 : 19)
  const row = m.dots.map((x) => ({ x, a: (angleOf(x.v0) + angleOf(x.v1)) / 2 })).sort((p, q) => p.a - q.a)
  const step = Math.min(room, (TURN - 4) / Math.max(1, row.length))
  for (let k = 0; k < 60; k++)
    for (let i = 1; i < row.length; i++) {
      const over = step - (row[i].a - row[i - 1].a)
      if (over > 0) [row[i - 1].a, row[i].a] = [Math.max(1, row[i - 1].a - over / 2), Math.min(TURN - 1, row[i].a + over / 2)]
    }
  for (const { x, a: angleNow } of row) {
    const look = mood(x)
    dots[x.id] = { ...look, a: angleNow, r: middle, size: (compact ? 4 : 5.5) + look.hot * (compact ? 2.5 : 4) + (f && !look.dim && !look.hot ? 1 : 0) }
  }

  const lanes = {}
  const weights = m.lanes.map((x) => (!f ? 1 : x === f ? 2.4 : tied.has(x) ? 1.7 : 0.8))
  const sum = weights.reduce((s, w) => s + w, 0)
  let r = b.s0 + (compact ? 1 : 2)
  m.lanes.forEach((x, i) => {
    const pitch = ((b.s1 - r0(b, compact)) * weights[i]) / sum
    const look = mood(x)
    const width = clamp(pitch * 0.34, 3, compact ? 9 : 12) + look.hot * 3
    lanes[x.id] = { ...look, r: r + (pitch >= 17 ? width / 2 + 2 : pitch / 2), width, pitch, from: r }
    r += pitch
  })
  return { ...b, a, inner, dots, lanes }
}
const r0 = (b, compact) => b.s0 + (compact ? 1 : 2)

// Blend two shapes, number by number
export function blend(from, to, t) {
  if (typeof to === 'number') return typeof from === 'number' ? lerp(from, to, t) : to
  if (Array.isArray(to)) return to.map((x, i) => blend(from?.[i], x, t))
  const out = {}
  for (const k of Object.keys(to)) out[k] = blend(from?.[k], to[k], t)
  return out
}

// ---- what lies under a point: r and a from the centre, `reach` in pixels
export function pick({ m, v, g, r, a, reach }) {
  let best = null
  const offer = (id, d) => d <= reach && (!best || d < best.d) && (best = { id, d })
  const to = (x) => angle(v, g.a, x)
  const away = (r0, r1, a0, a1) => {
    const da = a < a0 ? Math.min(a0 - a, a + 360 - a1) : a > a1 ? Math.min(a - a1, a0 + 360 - a) : 0
    const dr = r < r0 ? r0 - r : r > r1 ? r - r1 : 0
    return Math.hypot(dr, arcLength(r, da))
  }
  for (const x of m.inner) offer(x.id, away(g.inner[x.id].r0, g.inner[x.id].r1, to(x.v0), to(x.v1)))
  for (const x of m.dots) {
    const d = g.dots[x.id]
    const [px, py] = at(r, a)
    const [qx, qy] = at(d.r, d.a)
    offer(x.id, Math.max(0, Math.hypot(px - qx, py - qy) - d.size - 6))
  }
  for (const x of m.lanes) {
    const l = g.lanes[x.id]
    offer(x.id, away(l.from, l.from + l.pitch, -GAP + 2, TURN))
  }
  return best?.id || null
}
