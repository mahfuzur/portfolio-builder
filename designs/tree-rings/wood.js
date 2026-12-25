// The shape of the cut: ring curves, knots, rays, cracks and bark, worked out from the model. All in the wood's own
// units, centre at 0,0, the measured line along +x. The curves are exact on that line, so a ring's width can be read
// there. The wobble, the cracks, the fibre and the bark come from the name, only so that a page always looks the
// same; they carry no information.

export const POINTS = 240 // around one curve
const TAU = Math.PI * 2
export const SLICES = 48
const CLEAR = 0.42 // radians either side of the line kept free of knots, rays and cracks

function rng(text) {
  let a = 2166136261
  for (const c of String(text)) a = Math.imul(a ^ c.codePointAt(0), 16777619)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)) // to -PI..PI

export function buildWood(m) {
  const rand = rng(`${m.name}|rings`)
  const n = m.years.length
  const all = n ? m.years.reduce((t, y) => t + y.width, 0) : 120 // no dates: a cut with nothing ruled on it
  const base = [all * 0.0086]
  if (n) for (const y of m.years) base.push(base.at(-1) + y.width)
  else base.push(base[0] + all)
  const R = base.at(-1)
  const unit = Math.min(1.3, R / 280) // the grain is as fine on a young stem as on an old trunk
  const barkWidth = R * 0.068

  // slow waves that every ring shares, drifting a little from ring to ring
  const waves = [1, 2, 3, 4, 5, 7].map((k) => ({ k, a: (0.6 + rand() * 0.8) / k ** 0.75, p: rand() * TAU, d: (rand() - 0.5) * 1.6 }))
  const total = waves.reduce((t, w) => t + w.a, 0)
  const wave = (th, u) => waves.reduce((t, w) => t + (w.a / total) * (Math.sin(w.k * th + w.p + u * w.d) - Math.sin(w.p + u * w.d)), 0)

  const knots = []
  const size = Math.min(15, Math.max(6, R * 0.042))
  const rays = []
  // places round the rim, handed out so that knots and rays stay clear of one another and of the line
  const taken = []
  const spot = (i, gap) => {
    let best = null
    for (let t = 0; t < 72; t++) {
      const a = CLEAR + ((TAU - 2 * CLEAR) * (t + 0.5)) / 72
      let d = 9
      for (const q of taken) d = Math.min(d, Math.abs(angle(a - q.a)) * (q.i === i ? 1 : 1.5) * gap)
      d = Math.min(d, 1.2) + rand() * 0.35
      if (!best || d > best.d) best = { d, a }
    }
    taken.push({ a: best.a, i })
    return best.a
  }
  for (const k of m.knots) {
    const rho = (base[k.i] + base[k.i + 1]) / 2
    const a = spot(k.i, 1)
    knots.push({ ...k, a, rho, rx: Math.min(size * 1.25, rho * 0.5), ry: Math.min(size, rho * 0.42) })
  }
  m.rays.forEach((r) => {
    const a = spot(-1, 1)
    rays.push({ ...r, a, r0: base[r.i0], r1: base[r.i1 + 1], p: rand() * TAU })
  })

  const bend = (th, r) => {
    let out = 0
    for (const k of knots) {
      const u = (angle(th - k.a) * k.rho) / (k.ry * 1.25)
      if (Math.abs(u) > 4) continue
      const v = (r - k.rho) / (k.rx * 1.12)
      const e = Math.exp(-u * u * 0.75)
      out += Math.sign(v || 1) * (Math.sqrt(v * v + e * e) - Math.abs(v)) * k.rx * 1.12 * Math.exp((-v * v) / 14)
    }
    return out
  }
  const radius = (th, b) => {
    const u = b / R
    return b * (1 + (0.03 + 0.055 * u) * wave(th, u)) + bend(th, b)
  }
  const least = n ? Math.min(...m.years.map((y) => y.width)) : 12
  const curve = (b) => {
    const p = [rand() * TAU, rand() * TAU, rand() * TAU]
    const out = new Float32Array(POINTS)
    for (let j = 0; j < POINTS; j++) {
      const th = (j / POINTS) * TAU
      const near = Math.min(1, Math.abs(angle(th)) * 2.5)
      const fine = Math.sin(th * 11 + p[0]) + Math.sin(th * 19 + p[1]) * 0.8 + Math.sin(th * 31 + p[2]) * 0.5
      out[j] = radius(th, b) + fine * least * 0.03 * near * Math.min(1, b / 30)
    }
    return out
  }
  const curves = base.map((b) => curve(b))

  // bark: rough outside, furrowed
  const lumps = [17, 29, 43, 61, 83].map((k) => ({ k, p: rand() * TAU }))
  const rough = new Float32Array(POINTS * 3)
  for (let j = 0; j < rough.length; j++) {
    const th = (j / rough.length) * TAU
    const v = lumps.reduce((t, l) => t + Math.sin(l.k * th + l.p + Math.sin(th * 5) * 1.5), 0) / lumps.length
    rough[j] = barkWidth * (0.98 + 0.3 * v + (rand() - 0.5) * 0.12)
  }
  const furrows = Array.from({ length: Math.round(150 + R * 0.7) }, () => {
    const from = 0.3 + rand() * 0.4
    return { a: rand() * TAU, from, to: Math.min(1.05, from + 0.12 + rand() * 0.5), light: rand() < 0.4 }
  })

  // drying cracks, clear of the line and of the knots
  const cracks = []
  for (let t = 0; t < 60 && cracks.length < 4; t++) {
    const a = CLEAR + rand() * (TAU - 2 * CLEAR)
    if (taken.some((q) => Math.abs(angle(q.a - a)) < 0.14) || cracks.some((c) => Math.abs(angle(c.a - a)) < 0.7)) continue
    const inner = cracks.length % 2 === 0
    const r0 = inner ? R * 0.02 : R * (0.8 + rand() * 0.06)
    const r1 = inner ? R * (0.24 + rand() * 0.24) : R * 1.004
    const steps = 14
    cracks.push({ a, inner, pts: Array.from({ length: steps + 1 }, (_, i) => ({ r: r0 + ((r1 - r0) * i) / steps, a: a + (rand() - 0.5) * (inner ? 0.07 : 0.018), w: R * 0.0026 * (inner ? 1 - i / steps : i / steps) })) })
  }

  // fibre: short strokes along the rays of the wood, none beyond its edge
  const rimAt = (a) => curves.at(-1)[Math.floor((a / TAU) * POINTS) % POINTS]
  const strand = (a, l) => {
    const edge = rimAt(a) * 0.985
    const r = edge * Math.sqrt(rand())
    return { a, r, l: Math.min(l * unit, edge - r) }
  }
  const fibre = Array.from({ length: 2600 }, () => ({ ...strand(rand() * TAU, 3 + rand() * 11), light: rand() < 0.5 }))

  // Seen from close by: finer fibre, and the pores that open in the early wood of every ring. Kept in slices of the
  // disc, so that only those in the window are drawn.
  const slices = Array.from({ length: SLICES }, () => ({ light: [], dark: [], pores: [] }))
  const slice = (a) => slices[Math.floor((((a / TAU) % 1) + 1) * SLICES) % SLICES]
  for (let q = 0; q < 5600; q++) {
    const a = rand() * TAU
    slice(a)[rand() < 0.5 ? 'light' : 'dark'].push(strand(a, 1.2 + rand() * 5))
  }
  for (let i = 0; i < n; i++) {
    const count = Math.min(380, Math.round((base[i + 1] / unit) * 1.4))
    for (let q = 0; q < count; q++) {
      const a = rand() * TAU
      const j = Math.floor((a / TAU) * POINTS) % POINTS
      const f = (a / TAU) * POINTS - j
      const inner = curves[i][j] + (curves[i][(j + 1) % POINTS] - curves[i][j]) * f
      const outer = curves[i + 1][j] + (curves[i + 1][(j + 1) % POINTS] - curves[i + 1][j]) * f
      slice(a).pores.push({ a, r: inner + (outer - inner) * (0.05 + rand() ** 1.7 * 0.4) })
    }
  }

  const wood = { n, unit, base, R, barkWidth, outer: R + barkWidth * 1.25, curves, rough, furrows, cracks, fibre, slices, knots, rays, size }
  wood.mid = (i) => (i >= n ? R + barkWidth / 2 : (base[i] + base[i + 1]) / 2)
  // where a moment (a year with a fraction) falls on the line
  wood.along = (t) => {
    const i = Math.max(0, Math.min(n - 1, Math.floor(t - m.years[0].year + 1e-6)))
    return base[i] + (base[i + 1] - base[i]) * Math.max(0, Math.min(1, t - m.years[0].year - i))
  }
  // what lies at a point of the wood: a ring's number, n for the bark, or null
  wood.hit = (x, y) => {
    const r = Math.hypot(x, y)
    const a = Math.atan2(y, x)
    const f = (((a / TAU) % 1) + 1) % 1
    const at = (c) => {
      const p = f * c.length
      const j = Math.floor(p) % c.length
      return c[j] + (c[(j + 1) % c.length] - c[j]) * (p - Math.floor(p))
    }
    const rim = at(curves.at(-1))
    if (r > rim) return r <= rim + barkWidth * 1.2 ? n : null
    if (!n) return null
    for (let i = 1; i <= n; i++) if (r <= at(curves[i])) return i - 1
    return n
  }
  wood.knotAt = (x, y, pad = 0) => knots.findIndex((k) => {
    const dx = x * Math.cos(k.a) + y * Math.sin(k.a) - k.rho
    const dy = -x * Math.sin(k.a) + y * Math.cos(k.a)
    return (dx / (k.rx + pad)) ** 2 + (dy / (k.ry + pad)) ** 2 < 1
  })
  return wood
}

const mix = (a, b, t) => {
  const out = new Float32Array(a.length)
  for (let j = 0; j < a.length; j++) out[j] = a[j] + (b[j] - a[j]) * t
  return out
}
export const between = mix

// Hands the points of a closed curve to `move`, `bow` and `close`, rounded through the middles of its sides.
export function trace(c, { move, bow, close }, step = 1) {
  const n = Math.floor(c.length / step)
  const pt = (j) => {
    const q = (((j % n) + n) % n) * step
    const a = (q / c.length) * TAU
    return [c[q] * Math.cos(a), c[q] * Math.sin(a)]
  }
  let p = pt(0)
  let q = pt(1)
  move((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
  for (let j = 1; j <= n; j++) {
    p = q
    q = pt(j + 1)
    bow(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
  }
  close()
}
export function outline(c, step) {
  const p = new Path2D()
  trace(c, { move: (x, y) => p.moveTo(x, y), bow: (a, b, x, y) => p.quadraticCurveTo(a, b, x, y), close: () => p.closePath() }, step)
  return p
}
export function svgOutline(c, step) {
  let d = ''
  const f = (v) => Math.round(v * 10) / 10
  trace(c, { move: (x, y) => (d += `M${f(x)} ${f(y)}`), bow: (a, b, x, y) => (d += `Q${f(a)} ${f(b)} ${f(x)} ${f(y)}`), close: () => (d += 'Z') }, step)
  return d
}
export function barkCurve(w, rim = w.curves.at(-1)) {
  const out = new Float32Array(w.rough.length)
  const k = out.length / rim.length
  for (let j = 0; j < out.length; j++) {
    const p = j / k
    const a = Math.floor(p)
    out[j] = rim[a] + (rim[(a + 1) % rim.length] - rim[a]) * (p - a) + w.rough[j]
  }
  return out
}

// ---- colour
export const toRgb = (hex) => {
  const h = hex.length === 4 ? hex.slice(1).split('').map((c) => c + c).join('') : hex.slice(1)
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}
export const blend = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
export const css = (c, a = 1) => (a === 1 ? `rgb(${c.join(' ')})` : `rgb(${c.join(' ')} / ${a})`)
export function palette(colors) {
  const c = Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, toRgb(v)]))
  const white = [255, 250, 236]
  const tone = (body, pale, k) => ({ early: blend(body, pale, k), mid: body, late: blend(body, c.lines, 0.44), line: blend(body, c.lines, 0.9) })
  return { ...c, white, heart: tone(c.heartwood, c.sapwood, 0.34), sap: tone(c.sapwood, white, 0.27), planed: blend(c.bench, c.sapwood, 0.16), ink: blend(c.pencil, c.bark, 0.35) }
}
