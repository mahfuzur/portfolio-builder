// The tree: where the wood runs, and the brush marks that draw it at any stage of growth.
// One unit is one pixel at scale 1. The trunk leaves the soil at 0,0 and up is negative.
// Everything that looks like chance comes from one seed, so a page always grows the same tree.

const TAU = Math.PI * 2
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const seg = (v, a, b) => clamp((v - a) / (b - a))
export const ease = (t) => t * t * (3 - 2 * t)
const n1 = (v) => Math.round(v * 10) / 10 || 0
const P = (p) => `${n1(p.x)} ${n1(p.y)}`

export function mix(a, b, t) {
  const of = (h) => {
    const x = h.length === 4 ? [...h.slice(1)].map((c) => c + c).join('') : h.slice(1)
    return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16))
  }
  const [p, q] = [of(a), of(b)]
  return `#${p.map((v, i) => Math.round(lerp(v, q[i], clamp(t))).toString(16).padStart(2, '0')).join('')}`
}

function chance(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ---- brush shapes -------------------------------------------------------------------------

function closed(pts) {
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
  let d = `M${P(mid(pts[pts.length - 1], pts[0]))}`
  for (let i = 0; i < pts.length; i++) d += `Q${P(pts[i])} ${P(mid(pts[i], pts[(i + 1) % pts.length]))}`
  return d + 'Z'
}

// A stroke with a width of its own at every point: pts are { x, y, l, r }, l and r the half-widths on each side.
function ribbon(pts, from = -1, to = 1) {
  const a = []
  const b = []
  pts.forEach((p, i) => {
    const q = pts[Math.min(i + 1, pts.length - 1)]
    const o = pts[Math.max(i - 1, 0)]
    const len = Math.hypot(q.x - o.x, q.y - o.y) || 1
    const nx = -(q.y - o.y) / len
    const ny = (q.x - o.x) / len
    const w = (v) => (v < 0 ? p.l : p.r) * v
    a.push({ x: p.x + nx * w(from), y: p.y + ny * w(from) })
    b.push({ x: p.x + nx * w(to), y: p.y + ny * w(to) })
  })
  return closed([...a, ...b.reverse()])
}

// One leaf mark: a short dab, fuller in the middle.
function dab(x, y, angle, len, wide) {
  const dx = Math.cos(angle) * len
  const dy = Math.sin(angle) * len
  const px = -Math.sin(angle) * wide
  const py = Math.cos(angle) * wide
  return `M${n1(x)} ${n1(y)}q${n1(dx * 0.45 + px)} ${n1(dy * 0.45 + py)} ${n1(dx)} ${n1(dy)}q${n1(-dx * 0.55 - px)} ${n1(-dy * 0.55 - py)} ${n1(-dx)} ${n1(-dy)}z`
}

// ---- foliage ------------------------------------------------------------------------------

function makePad(cx, base, wide, rand, crown) {
  const many = wide > 58 ? 5 : wide > 38 ? 4 : 3
  const lumps = []
  const add = (x, y, rx, ry) => {
    const leaves = []
    const count = Math.round((rx * ry) / 13)
    for (let i = 0; i < count; i++) {
      const a = Math.PI * (1.06 + rand() * 0.88) + (rand() < 0.22 ? Math.PI * (rand() - 0.5) * 0.9 : 0)
      const r = Math.sqrt(rand())
      const lx = Math.cos(a) * rx * r
      const ly = Math.sin(a) * ry * r * (Math.sin(a) > 0 ? 0.35 : 1)
      const lit = -ly / ry - (lx / rx) * 0.28 + (rand() - 0.5) * 0.55
      leaves.push({
        x: x + lx,
        y: y + ly,
        a: Math.atan2(ly - ry * 0.55, lx * 0.9) + (rand() - 0.5) * 0.9,
        len: 7.5 + rand() * 5,
        wide: 2.1 + rand() * 1.3,
        tone: lit > 0.72 ? 2 : lit > 0.3 ? 1 : 0,
        far: r + (rand() - 0.5) * 0.3,
      })
    }
    leaves.sort((p, q) => p.far - q.far)
    lumps.push({ x, y, rx, ry, leaves, wob: Array.from({ length: 14 }, () => 0.93 + rand() * 0.14) })
  }
  const dome = crown ? 0.34 : 0.19
  for (let i = 0; i < many; i++) {
    const t = ((i + 0.5) / many) * 2 - 1
    const ry = wide * (0.25 - 0.06 * Math.abs(t))
    add(cx + t * wide * 0.68 + (rand() - 0.5) * wide * 0.08, base - ry * 0.4 - (rand() * 0.05 + (1 - t * t) * 0.05) * wide, wide * (0.36 - 0.05 * Math.abs(t)), ry)
  }
  const top = many - 2
  for (let i = 0; i < top; i++) {
    const t = top === 1 ? (rand() - 0.5) * 0.3 : (i / (top - 1)) * 2 - 1
    add(cx + t * wide * 0.36 + (rand() - 0.5) * wide * 0.1, base - wide * (0.2 + dome * (1 - Math.abs(t) * 0.55) + rand() * 0.03), wide * (crown ? 0.36 : 0.32), wide * (crown ? 0.25 : 0.21))
  }
  if (crown) add(cx + (rand() - 0.5) * 6, base - wide * 0.7, wide * 0.32, wide * 0.23)
  lumps.sort((a, b) => a.y - b.y)
  return { cx, base, wide, lumps, top: Math.min(...lumps.map((l) => l.y - l.ry)) }
}

function lumpAt(l, f) {
  const size = Math.sqrt(clamp(f * 1.5))
  const oy = l.y + l.ry * 0.35
  const blob =
    f <= 0.01
      ? ''
      : closed(
          l.wob.map((w, i) => {
            const a = (i / l.wob.length) * TAU
            const s = Math.sin(a)
            return { x: l.x + Math.cos(a) * l.rx * w * size, y: oy + (l.y + s * l.ry * w * (s > 0 ? 0.42 : 1) - oy) * size }
          })
        )
  const tones = ['', '', '']
  const shown = f * (l.leaves.length + 8)
  for (let i = 0; i < l.leaves.length && i < shown; i++) {
    const v = l.leaves[i]
    const k = clamp((shown - i) / 8)
    tones[v.tone] += dab(v.x, v.y, v.a, v.len * k, v.wide * k)
  }
  return [blob, ...tones]
}

// ---- the plan of one tree -----------------------------------------------------------------

export const SEEDLING = 34 // height of the two-leaved seedling

// study: draw the low first branch. periods: pads on each branch, lowest first, as [{ buds }, ...].
// Height comes from the number of branches and length from a branch's place in the order. Nothing else is measured.
export function plant({ seed, study, branches, crownBuds, mirror }) {
  const rand = chance(seed)
  const n = branches.length
  const H = 372 + 33 * n
  const R = 19 + n * 2.1
  const L0 = SEEDLING / H
  const A = H * 0.088
  const at = (s) => ({ x: mirror * A * Math.sin(TAU * 0.95 * s) * (1 - 0.42 * s), y: -H * s })
  const dir = (s) => {
    const a = at(s - 0.004)
    const b = at(s + 0.004)
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    return { x: (b.x - a.x) / len, y: (b.y - a.y) / len }
  }
  const f = [rand() * TAU, rand() * TAU, rand() * TAU, rand() * TAU]
  const radius = (s, L) => {
    const age = Math.pow(seg(L, L0, 1), 1.1)
    const r = lerp(1.7, R, age)
    return r * Math.pow(Math.max(0, 1 - s / L), 0.8) + 1.1 + r * 0.7 * Math.exp((-s * H) / 15)
  }
  const rough = (s, side) => (side < 0 ? Math.sin(s * 25 + f[0]) * 0.1 + Math.sin(s * 57 + f[1]) * 0.05 : Math.sin(s * 22 + f[2]) * 0.1 + Math.sin(s * 63 + f[3]) * 0.05)

  const flecks = Array.from({ length: 150 }, (_, i) => ({
    s: Math.pow(rand(), 1.25) * 0.95,
    v: (rand() * 2 - 1) * 0.86,
    len: i % 5 === 0 ? 0.05 + rand() * 0.06 : 0.012 + rand() * 0.026,
    bend: (rand() - 0.5) * 0.22,
    light: rand() < 0.32,
  }))

  const roots = [-1, -0.62, -0.18, 0.3, 0.72, 1.06].map((k) => ({ k, long: 40 + rand() * 26, w: 3.1 + rand() * 1.5, bend: (rand() - 0.5) * 8 }))

  const limb = ({ s, side, len, pads, lift, thick }) => {
    const o = at(s)
    const d = side * mirror
    const c = [
      { x: 0, y: 0 },
      { x: 0.3, y: -0.07 },
      { x: 0.56, y: lerp(0.21, 0.02, lift) },
      { x: 1, y: lerp(0.05, -0.13, lift) },
    ]
    const ph = rand() * TAU
    const point = (u) => {
      const v = 1 - u
      const b = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u]
      const q = (k) => b.reduce((sum, w, i) => sum + w * c[i][k], 0)
      return { x: o.x + d * len * q('x'), y: o.y + len * (q('y') + Math.sin(u * 10 + ph) * 0.014 * 4 * u * v) }
    }
    const r0 = clamp(radius(s, 1) * 0.46, 3.4, 12.5) * thick
    const wide = pads.length === 1 ? 0.42 * len : pads.length === 2 ? 0.25 * len : 0.185 * len
    const spots = pads.length === 1 ? [0.8] : pads.length === 2 ? [0.5, 0.94] : [0.38, 0.68, 1]
    const made = pads.map((pad, i) => {
      const p = point(spots[i])
      const lifted = i % 2 === 1 && pads.length === 3 ? 15 : 2
      return { ...makePad(p.x, p.y - lifted, wide, rand), u: spots[i], reach: Math.min(1, spots[i] + 0.2), buds: pad.buds }
    })
    return { s, side: d, len, point, r0, pads: made, marks: Array.from({ length: 12 }, () => ({ u: 0.05 + rand() * 0.6, v: (rand() * 2 - 1) * 0.6, l: 0.03 + rand() * 0.06 })) }
  }

  // The low branch grows on the side away from the wooden label. The branches start over the label, on the left
  // (on the right when mirrored), and change sides.
  const low = study ? limb({ s: 0.205, side: 1, len: 118, pads: [{ buds: 0 }], lift: 0.55, thick: 0.62 }) : null
  const limbs = branches.map((pads, i) => {
    const t = n > 1 ? i / (n - 1) : 0
    const s = n > 1 ? lerp(1 / 3, 0.84, t) : 0.42
    const len = (n > 1 ? lerp(226, 128, Math.pow(t, 0.9)) : 190) * (pads.length === 3 ? 1.14 : pads.length === 2 ? 1.06 : 1)
    return limb({ s, side: i % 2 ? 1 : -1, len, pads, lift: t, thick: 1 })
  })
  const tip = at(1)
  const crown = { ...makePad(tip.x, tip.y + 8, n ? 80 + n * 1.5 : 92, rand, true), buds: crownBuds }
  const all = [...(low ? [low] : []), ...limbs]
  const reach = (side) => Math.max(crown.wide + 10, ...all.filter((l) => l.side === side).flatMap((l) => l.pads.map((p) => Math.abs(p.cx) + p.wide * 1.06)))
  const shootFrom = { x: crown.cx, y: crown.top + 14 }

  // where each bud sits: along the upper edge of its pad
  const budsOf = (pad) =>
    Array.from({ length: Math.min(pad.buds, 12) }, (_, i, a = Math.min(pad.buds, 12)) => {
      const t = a === 1 ? 0.18 : lerp(-0.78, 0.78, i / (a - 1))
      const x = pad.cx + t * pad.wide * 0.86
      const over = pad.lumps.filter((l) => Math.abs(l.x - x) < l.rx * 0.8)
      const y = over.length ? Math.min(...over.map((l) => l.y - l.ry * 0.62 * Math.sqrt(1 - Math.pow((l.x - x) / l.rx, 2)))) : pad.base - pad.wide * 0.2
      return { x: n1(x), y: n1(y + (i % 2) * 9) }
    })
  for (const p of [...all.flatMap((l) => l.pads), crown]) p.budAt = budsOf(p)

  return { H, R, L0, at, dir, radius, rough, flecks, roots, low, limbs, crown, mirror, tip, shootFrom, top: shootFrom.y - 84, left: reach(-1), right: reach(1) }
}

// ---- drawing it at one moment --------------------------------------------------------------

function trunk(t, L) {
  const pts = Array.from({ length: 40 }, (_, i) => {
    const s = (L * i) / 39
    const r = t.radius(s, L)
    return { ...t.at(s), l: r * (1 + t.rough(s, -1)), r: r * (1 + t.rough(s, 1)) }
  })
  const marks = ['', '']
  for (const k of t.flecks) {
    const e = k.s + k.len
    if (e > L * 0.97 || t.radius(e, L) < 4.5) continue
    const on = (s, v) => {
      const c = t.at(s)
      const d = t.dir(s)
      const r = t.radius(s, L) * v
      return { x: c.x - d.y * r, y: c.y + d.x * r }
    }
    marks[k.light ? 1 : 0] += `M${P(on(k.s, k.v))}Q${P(on(k.s + k.len / 2, k.v + k.bend))} ${P(on(e, k.v * 0.96))}`
  }
  return { trunk: { d: ribbon(pts) }, trunkShade: { d: ribbon(pts, 0.28, 0.98) }, trunkDark: { d: marks[0] }, trunkLight: { d: marks[1] } }
}

function roots(t, L, grown) {
  const r = t.radius(0, L)
  let d = ''
  for (const k of t.roots) {
    const long = (r * 0.5 + k.long * seg(L, t.L0, 0.6)) * lerp(0.42, 1, grown)
    if (r < 5) continue
    const pts = Array.from({ length: 8 }, (_, i) => {
      const u = i / 7
      const w = k.w * (r / t.R) * lerp(0.7, 1, grown) * (Math.pow(1 - u, 0.8) + 0.7 * Math.pow(1 - u, 5)) + 0.4
      const x = k.k * r * 0.72 + k.k * long * u + Math.sin(u * 5) * k.bend * 0.3
      // down from the foot of the trunk, then along the mound of soil and into it
      const soil = -9 * (1 - Math.pow((x + 16 * t.mirror) / 140, 2)) + 5 * u * u + (1 - Math.abs(k.k)) * 9 * u
      return { x, y: lerp(-15, soil, Math.pow(u, 0.55)), l: w, r: w }
    })
    d += ribbon(pts)
  }
  return { roots: { d } }
}

function tipLeaves(t, L, show) {
  if (show <= 0) return { tip: { d: '' } }
  const c = t.at(L)
  const d = t.dir(L)
  const a = Math.atan2(d.y, d.x)
  const big = lerp(27, 15, seg(L, t.L0, 0.4)) * show
  let out = dab(c.x, c.y, a - 0.98, big, big * 0.36) + dab(c.x, c.y, a + 0.98, big, big * 0.36)
  const more = seg(L, t.L0 + 0.02, 0.3) * show
  if (more > 0) {
    out += dab(c.x, c.y, a + 0.12, 13 * more, 4 * more)
    for (const [back, turn] of [[0.022, 1.15], [0.04, -1.2], [0.062, 1.25]]) {
      const p = t.at(L - back)
      out += dab(p.x, p.y, a + turn, 13 * more, 4.4 * more)
    }
  }
  return { tip: { d: out } }
}

const limbRadius = (l, b, u) => l.r0 * lerp(0.4, 1, b) * Math.pow(Math.max(0, 1 - (u / b) * 0.9), 0.75) + 0.8

function limb(l, id, b) {
  if (b <= 0.01) return { [`${id}`]: { d: '' }, [`${id}-shade`]: { d: '' }, [`${id}-marks`]: { d: '' } }
  const pts = Array.from({ length: 22 }, (_, i) => {
    const u = (b * i) / 21
    const r = limbRadius(l, b, u)
    return { ...l.point(u), l: r * (1 + Math.sin(u * 31 + l.s * 40) * 0.09), r: r * (1 + Math.sin(u * 27 + l.s * 90) * 0.09) }
  })
  let marks = ''
  for (const m of l.marks) {
    if (m.u + m.l > b * 0.8 || b < 0.6) continue
    const on = (u) => {
      const p = l.point(u)
      return { x: p.x, y: p.y + limbRadius(l, b, u) * m.v }
    }
    marks += `M${P(on(m.u))}L${P(on(m.u + m.l))}`
  }
  // the shaded edge is the lower one, whichever way the branch runs
  return { [id]: { d: ribbon(pts) }, [`${id}-shade`]: { d: l.side > 0 ? ribbon(pts, 0.2, 0.98) : ribbon(pts, -0.98, -0.2) }, [`${id}-marks`]: { d: marks } }
}

function wire(l, id, w, b) {
  let d = ''
  const step = 11 / l.len
  const from = l.r0 / l.len + 0.06
  const count = Math.max(0, Math.floor((0.66 * b - from) / step))
  for (let i = 0; i < w * count; i++) {
    const u = from + i * step
    const p = l.point(u)
    const q = l.point(u + step * 0.62)
    const r = limbRadius(l, b, u) + 1.3
    d += `M${P({ x: p.x, y: p.y - r })}C${P({ x: p.x + l.side * 1.5, y: p.y - r * 1.25 })} ${P({ x: q.x + l.side * 2, y: q.y + r * 0.6 })} ${P({ x: q.x, y: q.y + r })}`
  }
  return { [`${id}-wire`]: { d }, [`${id}-glint`]: { d } }
}

function pad(p, id, f, from) {
  const out = {}
  p.lumps.forEach((l, j) => {
    const [blob, dark, mid, light] = lumpAt(l, f)
    out[`${id}-${j}-b`] = { d: blob }
    out[`${id}-${j}-0`] = { d: dark }
    out[`${id}-${j}-1`] = { d: mid }
    out[`${id}-${j}-2`] = { d: light }
  })
  if (from) {
    const g = clamp(f * 5)
    let d = ''
    if (g > 0)
      for (const l of p.lumps) {
        const e = { x: lerp(from.x, l.x, g), y: lerp(from.y, l.y + l.ry * 0.3, g) }
        d += `M${P(from)}Q${P({ x: lerp(from.x, e.x, 0.6), y: from.y })} ${P(e)}`
      }
    out[`${id}-twigs`] = { d }
  }
  p.budAt.forEach((b, j) => {
    const k = ease(seg(f, 0.72 + j * 0.02, 0.98))
    out[`${id}-bud${j}`] = { transform: `translate(${b.x} ${b.y}) scale(${n1(k * 10) / 10})` }
  })
  return out
}

function shoot(t, p) {
  if (p <= 0.01) return { shoot: { d: '' }, shootLeaves: { d: '' } }
  const o = t.shootFrom
  const on = (v) => ({ x: o.x + Math.sin(v * 2.5) * 10 * t.mirror, y: o.y - 80 * v })
  const pts = Array.from({ length: 12 }, (_, i) => {
    const v = (i / 11) * p
    const r = 1.9 * (1 - (v / p) * 0.6)
    return { ...on(v), l: r, r }
  })
  let d = ''
  const pairs = [[0.36, 1], [0.52, -1], [0.68, 1], [0.82, -1]]
  for (const [v, side] of pairs) {
    const k = ease(seg(p, v * 0.75, v * 0.75 + 0.36))
    if (k <= 0) continue
    const c = on(Math.min(v, p))
    d += dab(c.x, c.y, -Math.PI / 2 + side * lerp(0.15, 1.02, k), 23 * k, 8.4 * k)
  }
  const e = on(p)
  const k = seg(p, 0.45, 1)
  for (const side of [-1, 1]) d += dab(e.x, e.y, -Math.PI / 2 + side * lerp(0.05, 0.5, ease(k)), 9 + 11 * k, 2.5 + 4 * k)
  return { shoot: { d: ribbon(pts) }, shootLeaves: { d } }
}

export const limbAnchor = (l, u) => l.point(u)

// Every part of the drawing with the numbers it depends on, so that only what grows is drawn again.
export function parts(t, tones) {
  const list = [
    { on: (s) => [s.L], paint: (L) => trunk(t, L) },
    { on: (s) => [s.L, s.roots], paint: (L, r) => roots(t, L, r) },
    { on: (s) => [s.L, 1 - seg(s.crown, 0.2, 0.7)], paint: (L, k) => tipLeaves(t, L, k) },
    { on: (s) => [s.shoot], paint: (p) => shoot(t, p) },
  ]
  const tint = (b) => ({ fill: mix(tones.moss, tones.bark, ease(seg(b, 0.25, 0.9))) })
  const young = (id, p, f) => {
    const out = {}
    p.lumps.forEach((_, j) => {
      const k = 0.55 * (1 - ease(seg(f, 0.3, 1)))
      out[`${id}-${j}-g`] = { fill: mix(tones.dark, tones.moss, k) }
    })
    return out
  }
  const add = (l, id, of) => {
    list.push({ on: (s) => [of(s).b], paint: (b) => ({ ...limb(l, id, b), [`${id}-g`]: tint(b) }) })
    list.push({ on: (s) => [of(s).w, of(s).w ? of(s).b : 0], paint: (w, b) => wire(l, id, w, b) })
    l.pads.forEach((p, k) => {
      const from = l.point(Math.max(0.1, p.u - 0.22))
      list.push({ on: (s) => [of(s).f[k]], paint: (f) => ({ ...pad(p, `${id}-p${k}`, f, from), ...young(`${id}-p${k}`, p, f) }) })
    })
  }
  if (t.low) add(t.low, 'low', (s) => s.low)
  t.limbs.forEach((l, i) => add(l, `limb${i}`, (s) => s.limbs[i]))
  list.push({ on: (s) => [s.crown], paint: (f) => ({ ...pad(t.crown, 'crown', f, t.at(0.965)),...young('crown', t.crown, f) }) })
  return list
}

export const grown = (t) => ({
  L: 1,
  roots: 1,
  crown: 1,
  shoot: 1,
  low: { b: 1, w: 0, f: [1] },
  limbs: t.limbs.map((l) => ({ b: 1, w: 0, f: l.pads.map(() => 1) })),
})

// The whole tree at once, for the page as it is before any script runs.
export function still(t, tones) {
  const s = grown(t)
  return Object.assign({}, ...parts(t, tones).map((p) => p.paint(...p.on(s))))
}

// Dots of moss and grit on the soil.
export function stipple(seed, cx, half) {
  const rand = chance(`${seed} soil`)
  const out = ['', '', '']
  for (let i = 0; i < 210; i++) {
    const t = rand() * 2 - 1
    const x = cx + t * half * 0.97
    const top = -9 * (1 - t * t)
    const y = lerp(top + 1, 7, rand())
    const edge = Math.abs(t) > 0.3 + rand() * 0.45
    out[edge ? (rand() < 0.55 ? 0 : 1) : 2] += dab(x, y, -Math.PI / 2 + (rand() - 0.5) * 1.6, 2.4 + rand() * 3.2, 1.3 + rand())
  }
  return out
}

// Grass for the small second pot.
export function tuft(seed) {
  const rand = chance(`${seed} grass`)
  const out = ['', '']
  for (let i = 0; i < 26; i++) {
    const t = rand() * 2 - 1
    out[i % 2] += dab(t * 13, 0, -Math.PI / 2 + t * 0.8 + (rand() - 0.5) * 0.3, 20 + rand() * 22, 2.2)
  }
  return out
}
