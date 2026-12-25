// Draws the cut on a canvas: wood first, in its own units, then the pencil work on top in screen pixels.
import { SLICES, barkCurve, between, blend, css, outline } from './wood'

// The bands of one ring, from its dark outer line in to the pale early wood: how far out, and how dark. Every other
// one is left out when the disc is seen whole.
const BANDS = [
  [1, 'line', 0],
  [0.955, 'late', 0],
  [0.91, 'late', 0.16],
  [0.86, 'late', 0.36],
  [0.79, 'late', 0.56],
  [0.71, 'late', 0.76],
  [0.61, 'mid', 0],
  [0.5, 'mid', 0.3],
  [0.38, 'mid', 0.6],
  [0.24, 'early', 0],
]
const PLAIN = [0, 1, 4, 6, 8]
const toneOf = (t, [, name, k]) => css(k ? blend(t[name], name === 'late' ? t.mid : t.early, k) : t[name])
const TAU = Math.PI * 2

// Everything about the wood that never changes, made once.
export function prepare(w, m, c) {
  const tones = { heart: c.heart, sap: c.sap }
  const rings = m.years.map((y, i) => {
    const tone = y.study ? tones.heart : tones.sap
    return {
      tone,
      reach: Math.max(...w.curves[i + 1]),
      core: Math.min(...w.curves[i + 1]),
      bands: BANDS.map((q) => [q[0] === 1 ? outline(w.curves[i + 1]) : outline(between(w.curves[i], w.curves[i + 1], q[0])), toneOf(tone, q)]),
    }
  })
  const strokes = (list) => {
    const p = new Path2D()
    for (const f of list) {
      const x = Math.cos(f.a)
      const y = Math.sin(f.a)
      p.moveTo(x * f.r, y * f.r)
      p.lineTo(x * (f.r + f.l), y * (f.r + f.l))
    }
    return p
  }
  // the marks of the saw: shallow arcs, all from the same side
  const saw = new Path2D()
  for (let i = -26; i <= 26; i++) {
    const y = (i / 26) * w.outer
    saw.moveTo(-w.outer, y - w.outer * 0.12)
    saw.quadraticCurveTo(0, y + w.outer * 0.12, w.outer, y - w.outer * 0.12)
  }
  const cracks = w.cracks.map((k) => {
    const p = new Path2D()
    const at = (q, side) => [q.r * Math.cos(q.a) - side * q.w * Math.sin(q.a), q.r * Math.sin(q.a) + side * q.w * Math.cos(q.a)]
    k.pts.forEach((q, i) => (i ? p.lineTo(...at(q, 1)) : p.moveTo(...at(q, 1))))
    ;[...k.pts].reverse().forEach((q) => p.lineTo(...at(q, -1)))
    p.closePath()
    return p
  })
  const slices = w.slices.map((q) => {
    const pores = new Path2D()
    for (const f of q.pores) {
      pores.moveTo(Math.cos(f.a) * f.r, Math.sin(f.a) * f.r)
      pores.lineTo(Math.cos(f.a) * f.r + 0.01, Math.sin(f.a) * f.r)
    }
    return { light: strokes(q.light), dark: strokes(q.dark), pores }
  })
  return { rings, tones, slices, rim: outline(w.curves.at(-1)), light: strokes(w.fibre.filter((f) => f.light)), dark: strokes(w.fibre.filter((f) => !f.light)), saw, cracks, bark: barkOf(w, w.curves.at(-1)), bast: outline(w.curves.at(-1).map((v) => v + w.barkWidth * 0.26)) }
}

function barkOf(w, rim) {
  return outline(barkCurve(w, rim))
}

export function drawWood(ctx, { w, p, c, view, d, grown, lit, chosen, moving }) {
  const { s, ox, oy, dpr, W, H } = view
  const whole = grown >= w.n
  const k = Math.min(w.n, Math.floor(grown))
  const part = grown - k
  // the edge of the wood so far
  const rim = whole ? null : between(w.curves[k], w.curves[k + 1], part)
  const rimPath = whole ? p.rim : outline(rim)
  const barkPath = whole ? p.bark : barkOf(w, rim)
  const edge = whole ? w.R : w.base[k] + (w.base[k + 1] - w.base[k]) * part

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, W, H)

  // its shadow on the bench
  const reach = (edge + w.barkWidth) * s
  if (reach < Math.hypot(W, H)) {
    const g = ctx.createRadialGradient(ox, oy + reach * 0.035, reach * 0.88, ox, oy + reach * 0.05, reach * 1.12)
    g.addColorStop(0, css(c.bark, 0.42))
    g.addColorStop(0.55, css(c.bark, 0.13))
    g.addColorStop(1, css(c.bark, 0))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }

  const wood = () => ctx.setTransform(dpr * s * d, 0, 0, dpr * s, ox * dpr, oy * dpr)
  wood()

  // ---- bark
  ctx.fillStyle = css(c.bark)
  ctx.fill(barkPath)
  const furrow = (light) => {
    ctx.beginPath()
    for (const f of w.furrows) {
      if (f.light !== light) continue
      const j = Math.floor((f.a / TAU) * w.curves[0].length)
      const r = (rim || w.curves.at(-1))[j]
      const cos = Math.cos(f.a)
      const sin = Math.sin(f.a)
      ctx.moveTo(cos * (r + f.from * w.barkWidth), sin * (r + f.from * w.barkWidth))
      ctx.lineTo(cos * (r + f.to * w.barkWidth), sin * (r + f.to * w.barkWidth))
    }
    ctx.stroke()
  }
  if (whole) {
    ctx.fillStyle = css(blend(c.bark, c.heartwood, 0.3))
    ctx.fill(p.bast)
  }
  ctx.lineCap = 'round'
  ctx.lineWidth = Math.min(1.1 * w.unit, 1.9 / s)
  ctx.strokeStyle = css(blend(c.bark, c.heartwood, 0.55), 0.6)
  furrow(true)
  ctx.strokeStyle = css(blend(c.bark, [0, 0, 0], 0.5), 0.8)
  furrow(false)
  // the living layer under the bark
  ctx.lineWidth = Math.max(2 / s, w.barkWidth * 0.12)
  ctx.strokeStyle = css(blend(c.heartwood, c.bark, 0.35))
  ctx.stroke(rimPath)

  // ---- rings, from the rim in. Rings wholly outside the window, or hidden by one that fills it, are skipped.
  const xs = [(0 - ox) / s, (W - ox) / s]
  const ys = [(0 - oy) / s, (H - oy) / s]
  const farthest = Math.hypot(Math.max(...xs.map(Math.abs)), Math.max(...ys.map(Math.abs)))
  const nearest = Math.hypot(xs[0] > 0 ? xs[0] : xs[1] < 0 ? xs[1] : 0, ys[0] > 0 ? ys[0] : ys[1] < 0 ? ys[1] : 0)
  if (!w.n) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w.R)
    g.addColorStop(0, css(p.tones.sap.mid))
    g.addColorStop(0.75, css(p.tones.sap.mid))
    g.addColorStop(1, css(p.tones.sap.early))
    ctx.fillStyle = g
    ctx.fill(p.rim)
  }
  if (!whole) {
    const inner = w.curves[k]
    const tone = p.rings[k].tone
    for (const q of PLAIN.map((j) => BANDS[j])) {
      ctx.fillStyle = toneOf(tone, q)
      ctx.fill(q[0] === 1 ? rimPath : outline(between(inner, rim, q[0])))
    }
  }
  const widest = w.n ? (w.R / w.n) * s : 0
  const close = widest > 24
  for (let i = k - 1; i >= 0; i--) {
    const r = p.rings[i]
    if (r.reach < nearest) break
    if (i > 0 && p.rings[i - 1].core > farthest) continue
    const bands = close ? r.bands : PLAIN.map((j) => r.bands[j])
    for (const [path, fill] of bands) {
      ctx.fillStyle = fill
      ctx.fill(path)
    }
  }
  // the pith
  ctx.fillStyle = css(blend(c.heartwood, c.bark, 0.6))
  ctx.beginPath()
  ctx.arc(0, 0, w.base[0], 0, TAU)
  ctx.fill()

  // ---- grain, saw marks, cracks
  ctx.save()
  ctx.clip(rimPath)
  ctx.lineCap = 'butt'
  const fine = Math.max(0, Math.min(1, (s / view.home - 1.25) / 0.8)) // 0 when seen whole, 1 from close by
  if (fine < 1) {
    ctx.lineWidth = 0.55 * w.unit
    ctx.strokeStyle = css(c.white, 0.2 * (1 - fine))
    ctx.stroke(p.light)
    ctx.strokeStyle = css(c.lines, 0.17 * (1 - fine))
    ctx.stroke(p.dark)
  }
  if (fine > 0) {
    // the slices of the disc that are in the window
    const inside = nearest === 0
    const middle = Math.atan2((ys[0] + ys[1]) / 2, ((xs[0] + xs[1]) / 2) * d)
    const turn = (x, y) => Math.abs(Math.atan2(Math.sin(Math.atan2(y, x * d) - middle), Math.cos(Math.atan2(y, x * d) - middle)))
    const half = inside ? Math.PI : Math.max(turn(xs[0], ys[0]), turn(xs[1], ys[0]), turn(xs[0], ys[1]), turn(xs[1], ys[1]))
    const seen = p.slices.filter((_, i) => {
      const a = ((i + 0.5) / SLICES) * TAU - middle
      return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < half + TAU / SLICES
    })
    ctx.lineWidth = Math.min(0.42 * w.unit, 1.2 / s)
    ctx.strokeStyle = css(c.white, 0.24 * fine)
    for (const q of seen) ctx.stroke(q.light)
    ctx.strokeStyle = css(c.lines, 0.22 * fine)
    for (const q of seen) ctx.stroke(q.dark)
    ctx.lineCap = 'round'
    ctx.lineWidth = Math.min(0.62 * w.unit, 2.6 / s)
    ctx.strokeStyle = css(c.lines, 0.42 * fine)
    if (!moving) for (const q of seen) ctx.stroke(q.pores)
    ctx.lineCap = 'butt'
  }
  ctx.lineWidth = w.outer * 0.007
  ctx.strokeStyle = css(c.white, 0.07 - 0.035 * fine)
  ctx.stroke(p.saw)
  ctx.restore()
  // ---- the chosen ring, brightened all the way round
  if (lit !== null && lit <= w.n) {
    const inner = lit < w.n ? outline(w.curves[lit]) : p.rim
    const outer = lit < w.n ? p.rings[lit].bands[0][0] : p.bark
    const band = new Path2D()
    band.addPath(outer)
    band.addPath(inner)
    if (lit < w.n) {
      // lit, not painted over: the grain keeps its colour
      ctx.globalCompositeOperation = 'soft-light'
      ctx.fillStyle = 'rgb(255 255 255 / .85)'
      ctx.fill(band, 'evenodd')
      ctx.globalCompositeOperation = 'source-over'
    }
    ctx.fillStyle = lit < w.n ? css(c.white, 0.2) : css(c.sapwood, 0.22)
    ctx.fill(band, 'evenodd')
    ctx.lineWidth = Math.max(1.4 / s, 0.4)
    ctx.strokeStyle = css(c.white, 0.95)
    ctx.stroke(outer)
    ctx.stroke(inner)
  }

  ctx.fillStyle = css(blend(c.bark, [0, 0, 0], 0.25), 0.85)
  w.cracks.forEach((q, i) => {
    const far = Math.max(...q.pts.map((x) => x.r))
    if (whole || (q.inner && far < edge)) ctx.fill(p.cracks[i])
  })

  // ---- skills
  ctx.lineCap = 'round'
  for (const r of w.rays) {
    const end = Math.min(r.r1, edge)
    if (end <= r.r0) continue
    const stop = r.open && end >= w.R ? w.R + w.barkWidth * 0.35 : end
    const on = lit !== null && lit >= r.i0 && lit <= r.i1
    const run = (off) => {
      ctx.beginPath()
      const cos = Math.cos(r.a)
      const sin = Math.sin(r.a)
      for (let q = 0; q <= 16; q++) {
        const rr = r.r0 + ((stop - r.r0) * q) / 16
        const side = Math.sin((rr * 0.05) / w.unit + r.p) * 0.9 * w.unit + off
        ctx[q ? 'lineTo' : 'moveTo'](cos * rr - sin * side, sin * rr + cos * side)
      }
      ctx.stroke()
    }
    const wide = (1.5 + 1.1 * fine) / s
    ctx.lineWidth = wide
    ctx.strokeStyle = css(c.lines, 0.6)
    run(wide * 0.85)
    ctx.lineWidth = wide * (on ? 1.5 : 1)
    ctx.strokeStyle = css(blend(c.white, c.sapwood, on ? 0 : 0.2))
    run(0)
    ctx.fillStyle = ctx.strokeStyle
    ctx.beginPath()
    ctx.arc(Math.cos(r.a) * r.r0, Math.sin(r.a) * r.r0, wide * 1.7, 0, TAU)
    ctx.fill()
  }

  // ---- knots
  w.knots.forEach((q, i) => {
    const come = whole ? 1 : Math.max(0, Math.min(1, (grown - q.i - 0.5) * 1.2))
    if (!come) return
    drawKnot(ctx, q, c, come * (1 + 0.2 * (chosen[i] || 0)), chosen[i] || 0)
  })
}

function drawKnot(ctx, q, c, size, glow) {
  ctx.save()
  ctx.rotate(q.a)
  ctx.translate(q.rho, 0)
  ctx.scale(size, size)
  const oval = (t, dx = 0) => {
    ctx.beginPath()
    ctx.ellipse(dx, 0, q.rx * t, q.ry * t, 0, 0, TAU)
  }
  oval(1.1)
  ctx.fillStyle = css(blend(c.lines, c.bark, 0.55))
  ctx.fill()
  const heart = blend(c.heartwood, c.lines, 0.35)
  for (const [t, col] of [
    [0.94, blend(heart, c.sapwood, 0.28 + glow * 0.4)],
    [0.8, heart],
    [0.72, blend(heart, c.sapwood, 0.34 + glow * 0.4)],
    [0.56, heart],
    [0.48, blend(heart, c.sapwood, 0.22 + glow * 0.4)],
    [0.3, blend(heart, c.bark, 0.5)],
    [0.13, c.bark],
  ]) {
    oval(t, q.rx * (1 - t) * 0.14)
    ctx.fillStyle = css(col)
    ctx.fill()
  }
  ctx.beginPath()
  ctx.moveTo(-q.rx * 0.42, q.ry * 0.05)
  ctx.lineTo(q.rx * 0.6, -q.ry * 0.06)
  ctx.lineWidth = q.ry * 0.07
  ctx.strokeStyle = css(c.bark, 0.8)
  ctx.stroke()
  ctx.restore()
}

// ---------------- pencil work, in screen pixels ----------------

export const HALF = 21 // half the height of the planed strip

function plate(ctx, text, x, y, size, c, faces, pad = 7) {
  ctx.font = `500 ${size}px ${faces.sans}`
  const wide = ctx.measureText(text).width + pad * 2
  ctx.fillStyle = css(blend(c.bench, [255, 255, 255], 0.45))
  ctx.shadowColor = css(c.bark, 0.35)
  ctx.shadowBlur = 5
  ctx.shadowOffsetY = 1
  ctx.beginPath()
  ctx.roundRect(x - wide / 2, y - size * 0.82, wide, size * 1.55, 2)
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.shadowBlur = ctx.shadowOffsetY = 0
  ctx.fillStyle = css(c.ink)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x, y + 0.5)
}

// The strip planed smooth from the centre to the bark, the line ruled on it, and the years.
export function drawLine(ctx, { w, m, c, view, d, grown, level, lit, faces }) {
  const { s, ox, oy, dpr } = view
  const n = w.n
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  if (!n || oy < -HALF - 30 || oy > view.H + HALF + 30) return
  const k = Math.min(n, Math.floor(grown))
  const edge = k >= n ? w.R : w.base[k] + (w.base[k + 1] - w.base[k]) * (grown - k)
  const X = (r) => ox + r * s * d
  const end = X(edge)

  ctx.beginPath()
  const lean = 5 * d
  ctx.moveTo(ox - lean * 1.4, oy - HALF)
  ctx.lineTo(end - 1.5 * d, oy - HALF - 1)
  ctx.lineTo(end - 1.5 * d, oy + HALF)
  ctx.lineTo(ox - lean * 0.6, oy + HALF + 1)
  ctx.closePath()
  ctx.fillStyle = css(c.planed, 0.74)
  ctx.fill()
  ctx.strokeStyle = css(c.white, 0.65)
  ctx.lineWidth = 1
  ctx.stroke()

  // the line itself, gone over twice
  ctx.strokeStyle = css(c.pencil)
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(ox - 7 * d, oy)
  ctx.lineTo(X(edge + w.barkWidth) + 9 * d, oy)
  ctx.stroke()
  ctx.lineWidth = 0.7
  ctx.globalAlpha = 0.5
  ctx.beginPath()
  ctx.moveTo(ox - 3 * d, oy + 0.9)
  ctx.lineTo(end, oy - 0.7)
  ctx.stroke()
  ctx.globalAlpha = 1
  ctx.beginPath()
  ctx.moveTo(ox, oy - 6)
  ctx.lineTo(ox, oy + 6)
  ctx.stroke()

  // years: a short tick for each, a long one and a number every five, a dot for a decade
  const fives = m.years.filter((y) => y.year % 5 === 0).length
  const every = level > 1 || fives < 2
  ctx.font = `500 12.5px ${faces.sans}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  const put = []
  const order = [...m.years].sort((a, b) => (b.year % 5 === 0) - (a.year % 5 === 0))
  for (const y of order) {
    if (y.i > k - 1 && k < n) continue
    const x = X(w.mid(y.i))
    if (x < -30 || x > view.W + 30) continue
    const five = y.year % 5 === 0
    ctx.lineWidth = five ? 1.5 : 1
    ctx.strokeStyle = css(c.pencil, five ? 1 : 0.8)
    ctx.beginPath()
    ctx.moveTo(x, oy - (five ? 8 : 4))
    ctx.lineTo(x, oy + (five ? 5 : 4))
    ctx.stroke()
    if (y.year % 10 === 0) {
      ctx.fillStyle = css(c.pencil)
      ctx.beginPath()
      ctx.arc(x, oy - 12.5, 2.1, 0, TAU)
      ctx.fill()
    }
    if (!(five || every) || y.i === lit) continue
    if (put.some((q) => Math.abs(q - x) < 32)) continue
    put.push(x)
    ctx.lineWidth = 3
    ctx.lineJoin = 'round'
    ctx.strokeStyle = css(c.planed, 0.9)
    ctx.strokeText(y.year, x, oy + 17)
    ctx.fillStyle = css(c.ink)
    ctx.fillText(y.year, x, oy + 17)
  }
  if (grown < n) plate(ctx, m.years[k].year, end, oy, 13, c, faces)
}

export function drawFlag(ctx, { w, m, c, view, d, lit, faces }) {
  if (lit === null || !w.n) return
  const x = view.ox + w.mid(lit) * view.s * d
  if (x < -40 || x > view.W + 40) return
  view.flat(ctx)
  plate(ctx, lit < w.n ? m.years[lit].year : 'Bark', x, view.oy, 15, c, faces, 8)
}

// Which side of the line each job goes, and how far out, so that no two brackets lie on each other.
export function laneBrackets(spans, w, sides) {
  const lanes = sides.map(() => [])
  let turn = 0
  return spans.map((e) => {
    const a = w.along(e.from)
    const b = Math.max(w.along(e.to), a + 1)
    let best = null
    for (let i = 0; i < sides.length; i++) {
      const q = (turn + i) % sides.length
      let lane = lanes[q].findIndex((edge) => edge <= a + 0.01)
      if (lane < 0) lane = lanes[q].length
      if (!best || lane < best.lane) best = { q, lane }
    }
    lanes[best.q][best.lane] = b
    turn = (best.q + 1) % sides.length
    return { e, a, b, side: sides[best.q], lane: Math.min(best.lane, 5) }
  })
}

export function drawBracket(ctx, q, { c, view, d }, alpha, strong) {
  const { s, ox, oy } = view
  const y = oy + q.side * (HALF + 7 + q.lane * 8)
  const a = ox + q.a * s * d
  const b = ox + q.b * s * d
  const gap = 1.2 * d
  view.flat(ctx)
  ctx.globalAlpha = alpha
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const path = () => {
    ctx.beginPath()
    ctx.moveTo(a + gap, y - q.side * 6)
    ctx.lineTo(a + gap, y)
    ctx.lineTo(b - gap, y)
    // a bracket with no end on it runs open to the bark
    if (!q.e.open) ctx.lineTo(b - gap, y - q.side * 6)
    else {
      ctx.moveTo(b - gap - 5 * d, y - 4)
      ctx.lineTo(b - gap, y)
      ctx.lineTo(b - gap - 5 * d, y + 4)
    }
  }
  path()
  ctx.strokeStyle = css(c.planed, 0.85)
  ctx.lineWidth = strong ? 6 : 4.6
  ctx.stroke()
  if (q.e.kind === 'study') ctx.setLineDash([5, 4])
  path()
  ctx.strokeStyle = css(c.pencil)
  ctx.lineWidth = strong ? 2.8 : 1.9
  ctx.stroke()
  ctx.setLineDash([])
  ctx.globalAlpha = 1
  return y
}

// A thin pencil line through the given points, with a pale edge so that it shows on dark wood.
export function drawLead(ctx, pts, { c, view }, alpha = 1, dot = true) {
  view.flat(ctx)
  ctx.globalAlpha = alpha
  ctx.lineJoin = 'round'
  const path = () => {
    ctx.beginPath()
    pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]))
  }
  path()
  ctx.strokeStyle = css(c.planed, 0.6)
  ctx.lineWidth = 3
  ctx.stroke()
  path()
  ctx.strokeStyle = css(c.pencil)
  ctx.lineWidth = 1.1
  ctx.stroke()
  if (dot) {
    ctx.beginPath()
    ctx.arc(pts[0][0], pts[0][1], 2.4, 0, TAU)
    ctx.fillStyle = css(c.pencil)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

// Names of skills, written along their rays once the view is close enough.
export function drawRayNames(ctx, { w, c, view, d, faces, box }, alpha) {
  if (alpha <= 0) return
  const { s, ox, oy, W, H } = view
  for (const r of w.rays) {
    // the stretch of the ray that is in the window
    let from = null
    let to = null
    for (let q = 0; q <= 40; q++) {
      const rr = r.r0 + ((r.r1 - r.r0) * q) / 40
      const x = ox + Math.cos(r.a) * rr * s * d
      const y = oy + Math.sin(r.a) * rr * s
      if (x > 16 && x < W - 16 && y > 16 && y < H - 16 && !(x > box[0] - 12 && x < box[2] + 12 && y > box[1] - 12 && y < box[3] + 12)) {
        if (from === null) from = rr
        to = rr
      }
    }
    if (from === null) continue
    ctx.font = `500 13px ${faces.sans}`
    const wide = ctx.measureText(r.name).width
    if ((to - from) * s < wide + 24) continue
    let a = Math.atan2(Math.sin(r.a), Math.cos(r.a) * d)
    let x = from * s + 12
    let align = 'left'
    if (Math.abs(a) > Math.PI / 2) {
      a += Math.PI
      x = -x
      align = 'right'
    }
    view.flat(ctx)
    ctx.translate(ox, oy)
    ctx.rotate(a)
    ctx.globalAlpha = alpha
    ctx.textAlign = align
    ctx.textBaseline = 'alphabetic'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 4
    ctx.strokeStyle = css(blend(c.sapwood, c.white, 0.35), 0.9)
    ctx.strokeText(r.name, x, -7)
    ctx.fillStyle = css(c.bark)
    ctx.fillText(r.name, x, -7)
    ctx.globalAlpha = 1
  }
}

// The twine from a tag's eyelet to the nail in the bark.
export function drawTwine(ctx, from, to, { c, view }, alpha) {
  view.flat(ctx)
  ctx.globalAlpha = alpha
  const sag = Math.min(46, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.22)
  const path = (dy) => {
    ctx.beginPath()
    ctx.moveTo(from[0], from[1] + dy)
    ctx.quadraticCurveTo((from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + sag + dy, to[0], to[1] + dy)
  }
  ctx.lineCap = 'round'
  path(4)
  ctx.strokeStyle = css(c.bark, 0.16)
  ctx.lineWidth = 3
  ctx.stroke()
  path(0)
  ctx.strokeStyle = css(blend(c.heartwood, c.lines, 0.5))
  ctx.lineWidth = 2.4
  ctx.stroke()
  ctx.strokeStyle = css(blend(c.sapwood, c.white, 0.3))
  ctx.lineWidth = 1.3
  ctx.setLineDash([3, 3])
  path(0)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.beginPath()
  ctx.arc(to[0], to[1], 4, 0, TAU)
  ctx.fillStyle = css(blend(c.bark, [150, 150, 150], 0.65))
  ctx.fill()
  ctx.beginPath()
  ctx.arc(to[0] - 1, to[1] - 1, 1.5, 0, TAU)
  ctx.fillStyle = 'rgb(255 255 255 / .7)'
  ctx.fill()
  ctx.globalAlpha = 1
}
