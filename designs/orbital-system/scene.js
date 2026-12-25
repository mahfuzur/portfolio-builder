// The system itself: where everything is, how far in the view has come, and the picture of it.
//
// Depth runs from 0 (the whole system) over 1 (one body and its moons) to 2 (standing on it).
// The body aimed at is the fixed point of the zoom: everything else is placed relative to it.
import { TAU, between, clamp01, crust, disc, lerp, makeType, planet, rock, shade, smooth } from './draw'
import { alpha, bends, mix, seeded } from './model'

const FIRST = 40 // seconds the quickest body takes for one turn
const OPENING = 3 // seconds from the straight line to the orbits
// resting bearings, chosen so that neighbours start well apart
const BEARINGS = [-2.35, 2.25, -2.1, 0.78, -1.62]
const TILTED = [-2.35, 2.15, -2.3, 0.5, 1.8] // on a tall screen the comet has the top to itself
const byDepth = (d, a, b, c) => (d <= 1 ? lerp(a, b, d) : lerp(b, c, d - 1))
const reach = (d) => (d <= 1 ? smooth(d) : 1 + smooth(d - 1))

export function createScene({ canvas, root, model, families, still, hooks }) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const type = makeType(ctx)
  const { colors } = model
  const all = model.hasAbout ? [model.star, ...model.bodies] : model.bodies
  const byId = Object.fromEntries(all.map((b) => [b.id, b]))
  const F = {
    name: (px) => `600 ${px}px ${families.label}`,
    label: (px) => `600 ${px}px ${families.label}`,
    text: (px) => `400 ${px}px ${families.text}`,
    mono: (px) => `400 ${px}px ${families.mono}`,
  }

  let w = 0
  let h = 0
  let L = null // sizes that depend on the window
  const run = {} // per body: orbit and radii
  let t = 0 // seconds of orbiting
  let spin = 0 // seconds of turning, which slows on landing
  let open = still ? 1 : 0
  let view = 0 // how far the whole system has been turned
  let bearing = 0
  let aim = null
  let locked = false
  let d = 0
  let to = 0
  let next = null // a body to go to once the view is back out
  let chosen = 0
  const lifted = {} // per item of the body aimed at: 0 in its row, 1 overhead
  let paused = false
  let seen = true
  let dirty = true
  let raf = 0
  let last = 0
  let fading = 0
  let stage = -1
  let told = ''
  let hover = null
  let spots = [] // where the items of the near body are, for pointing at them
  let places = {}

  const rnd = seeded(`${model.name} sky`)
  const sky = Array.from({ length: 900 }, () => ({ x: rnd() - 0.5, y: rnd() - 0.5, b: rnd() < 0.62 ? 0 : rnd() < 0.7 ? 1 : 2 }))

  // ---------------------------------------------------------------- sizes

  function measure() {
    w = root.clientWidth
    h = root.clientHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const wide = w >= 900 && h >= 560
    const chips = wide ? 0 : 76
    const top = wide ? 0 : h < 500 ? 8 : 58
    const foot = !wide && w < 600 && h > 560
    const W = w - (wide ? 40 : 24)
    const H = h - top - chips - (wide ? 56 : 12) - (foot ? 62 : 0)
    const A = W / H
    let k = 1
    let phi = 0
    if (A < 0.98) {
      k = Math.max(0.58, A * 1.05)
      phi = -(Math.PI / 2 - 0.3 * ((1 - k) / 0.42))
    } else if (A > 1.9 && !wide) {
      k = Math.max(0.55, 1.9 / A)
      phi = -0.08
    }
    const fx = Math.hypot(Math.cos(phi), k * Math.sin(phi))
    const fy = Math.hypot(Math.sin(phi), k * Math.cos(phi))
    const R = Math.min(W / 2 / fx, H / 2 / fy)
    const cx = w / 2
    const cy = top + (wide ? 32 : 0) + H / 2
    const minor = R * k
    const u = minor / 440
    const legend = letter(u, minor, wide || w >= 600)

    const rings = model.bodies.filter((b) => b.kind !== 'comet')
    const n = Math.max(1, rings.length)
    const f0 = Math.min(0.64, Math.max(0.34, (legend.reach + 12) / minor))
    const sp = (1 - f0) / n
    const gap = sp * minor
    const biggest = between(gap * 0.6, 11, 46 * Math.max(0.75, Math.min(1, u)))
    const room = Math.min(w, h - 90)
    const hy = Math.round(h * (h < 560 ? 0.42 : wide ? 0.45 : h > 1000 ? 0.5 : 0.43))
    const land = Math.max(w * (wide ? 1.55 : 1.2), 520)
    const tall = k < 1 && w < h
    const turns = tall ? TILTED : BEARINGS
    rings.forEach((b, i) => {
      const ring = R * (f0 + sp * (i + 0.6))
      const size = b.kind === 'belt' ? between(gap * 0.1, 3.4, 7) : biggest * b.size
      run[b.id] = {
        ring,
        gap: sp * R,
        a0: Math.atan2(Math.sin(turns[i % 5] - phi), Math.cos(turns[i % 5] - phi)), // the same place on the screen, however the plane is tilted
        speed: (TAU / FIRST) * (R * (f0 + sp * 0.6) / ring) ** 1.5 * model.pace,
        r: [size, b.kind === 'belt' ? 24 : room * (b.kind === 'ringed' ? 0.135 : 0.155) * (0.72 + 0.28 * b.size), land],
      }
    })
    const comet = model.bodies.find((b) => b.kind === 'comet')
    if (comet) {
      const far = R * (tall ? 0.9 : 1.12)
      const near = Math.max(R * f0, R * 0.42)
      const a = (far + near) / 2
      run.contact = { a, e: (far - near) / (far + near), tilt: tall ? 0.12 : wide ? -0.62 : -0.35, r: [between(8 * u, 4.5, 8), 26, land] }
    }
    run.about = { r: [legend.star, room * 0.155, h < 560 ? w * 0.54 : w >= 600 && w < h ? w * 0.72 : Math.max(h * 0.64, Math.min(w * 0.44, h * 0.72))] }

    const u2 = wide ? 1 : w >= 600 ? 0.85 : 0.6
    L = { wide, chips, foot, k, phi, R, cx, cy, u, minor, legend, hy, land, u2, comet: Boolean(comet), title: between(Math.min(w * 0.062, hy * 0.19), 28, 74), near: w >= 600 ? 190 : 134, labelPx: wide ? 13 : w >= 600 ? 13 : 11.5 }
    L.p1 = { x: w / 2, y: h < 560 ? h * 0.33 : (h - 150) / 2 + (wide ? 26 : 40) }
    hooks.metrics({ hy, title: L.title, wide, w, h, land })
    dirty = true
  }

  // The name and the sentence around the star, and how far out they reach.
  function letter(u, minor, near) {
    const star = between(74 * u, 25, 88)
    const name = model.name.toLocaleUpperCase()
    const curve = bends(name)
    let px = between(38 * u, 22, 46)
    const out = { star, near, name: [], sentence: [] }
    let edge = star
    let used = 0
    if (curve) {
      const track = 0.17
      const turn = (300 / 360) * TAU
      const least = px * 0.72
      for (;;) {
        const r1 = star + px * 0.72
        const r2 = r1 + px * 1.24
        const font = F.name(px)
        const full = type.width(name, font, px * track)
        if (full <= turn * r1) {
          out.name = [{ text: name, r: r1 }]
          used = full / r1
          edge = r1 + px * 0.74
          break
        }
        if (px <= least) {
          // the second, wider arc: the name breaks at a space or after a hyphen
          const cuts = [...name.matchAll(/\s+|(?<=-)/g)].map((m) => [name.slice(0, m.index).trim(), name.slice(m.index).trim()]).filter(([a, b]) => a && b)
          const fits = cuts
            .map(([a, b]) => [a, b, type.width(a, font, px * track), type.width(b, font, px * track)])
            .filter(([, , a, b]) => a <= turn * r2 && b <= turn * r1)
            .sort((x, y) => Math.abs(x[2] / r2 - x[3] / r1) - Math.abs(y[2] / r2 - y[3] / r1))
          if (fits.length) {
            const [a, b, wa, wb] = fits[0]
            out.name = [
              { text: a, r: r2 },
              { text: b, r: r1 },
            ]
            used = Math.max(wa / r2, wb / r1)
            edge = r2 + px * 0.74
            break
          }
        }
        px *= 0.95
        if (px < 6) {
          out.name = [{ text: type.fit(name, font, px * track, turn * r1), r: r1 }]
          used = turn
          edge = r1 + px
          break
        }
      }
      out.px = px
      out.track = px * track
    } else {
      // on a straight line beneath the star
      px *= 1.05
      const max = minor * 0.62
      while (px > 13 && type.width(model.name, F.name(px)) > max * 1.5) px *= 0.95
      const lines = type.wrap(model.name, F.name(px), 0, () => max * 1.5, 2)
      out.px = px
      out.straight = lines
      const y = star + px * 1.25
      out.nameY = y
      const wide = Math.max(...lines.map((l) => type.width(l, F.name(px))))
      edge = Math.hypot(wide / 2, y + (lines.length - 1) * px * 1.2)
    }

    const px2 = between(16.5 * u, 13.5, 17)
    out.px2 = px2
    const font = F.text(px2)
    if (model.sentence && near && h > 500) {
      if (out.straight || !bends(model.sentence)) {
        const max = minor * 0.7
        out.lines = type.wrap(model.sentence, font, 0, () => max, 2)
        out.linesY = (out.nameY || star + 6) + ((out.straight?.length || 1) - 1) * px * 1.2 + px2 * 1.9
        edge = Math.max(edge, Math.hypot(max / 2, out.linesY + (out.lines.length - 1) * px2 * 1.35))
      } else {
        const track = px2 * 0.02
        const total = type.width(model.sentence, font, track)
        // beside the end of the name when there is room for both, else outside it
        let r = star + px * 0.72 + px2 * 0.5
        if (used + total / r > TAU - 0.7) r = edge + px2 * 1.15
        const arc = (i) => (r + i * px2 * 1.35) * 4.5
        out.sentence = type.wrap(model.sentence, font, track, arc, 2).map((text, i) => ({ text, r: r + i * px2 * 1.35 }))
        out.track2 = track
        edge = Math.max(edge, r + (out.sentence.length - 1) * px2 * 1.35 + 4)
      }
    }
    out.reach = edge
    return out
  }

  // ---------------------------------------------------------------- places

  const flat = (p) => {
    const y = p.y * L.k
    const c = Math.cos(L.phi)
    const s = Math.sin(L.phi)
    return { x: p.x * c - y * s, y: p.x * s + y * c }
  }
  const polar = (r, a) => ({ x: r * Math.cos(a), y: r * Math.sin(a) })
  const spread = () => smooth(open)

  // the comet's way round, by the time since its farthest point
  function cometAt(m) {
    const { e, a, tilt } = run.contact
    let E = m
    for (let i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E))
    const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2))
    return { r: a * (1 - e * Math.cos(E)), a: nu + Math.PI + tilt }
  }
  // the turn of a body and its distance, before the view is turned
  function where(b) {
    if (b.id === 'about') return { r: 0, a: 0 }
    if (b.kind === 'comet') {
      const q = cometAt(Math.PI + 0.1 + ((t * TAU) / 260) * model.pace)
      const a = ((q.a % TAU) + TAU) % TAU
      return { r: q.r, a: (a > Math.PI ? a - TAU : a) * (open < 1 ? spread() : 1) }
    }
    const o = run[b.id]
    let a = o.a0 * spread() + t * o.speed
    let r = o.ring
    if (b.kind === 'belt') {
      const g = b.clumps[b.at?.[0] ?? 0][b.at?.[1] ?? 0]
      a = (o.a0 + g.angle) * spread() + t * o.speed
      r += g.off * o.gap * 0.2
    }
    return { r, a }
  }
  const base = (b) => {
    const q = where(b)
    return flat(polar(q.r, q.a + view))
  }

  // the state of the camera for this frame
  function camera() {
    const target = aim && byId[aim]
    if (!target || d <= 0) return { S: 1, at: (p) => ({ x: L.cx + p.x, y: L.cy + p.y }), e1: 0, e2: 0, r: 0 }
    const o = run[aim]
    const q = base(target)
    const D = reach(d)
    const r = Math.exp(byDepth(D, ...o.r.map(Math.log)))
    const S = r / o.r[0]
    const p0 = { x: L.cx + q.x, y: L.cy + q.y }
    const e1 = clamp01(D)
    const e2 = clamp01(D - 1)
    const P = { x: lerp(p0.x, L.p1.x, e1), y: lerp(p0.y, L.p1.y, e1) }
    if (target.kind === 'star') P.y = lerp(P.y, h / 2, e2)
    // on the last stretch it is the edge of the body that holds still, not its middle
    else if (e2 > 0) P.y = lerp(L.p1.y - o.r[1], L.hy, e2) + r
    return { S, P, r, e1, e2, q, target, at: (p) => ({ x: P.x + S * (p.x - q.x), y: P.y + S * (p.y - q.y) }) }
  }

  // ---------------------------------------------------------------- the picture

  function draw() {
    if (!L) return
    const cam = camera()
    const { e1, e2, S, at } = cam
    ctx.globalAlpha = 1
    ctx.fillStyle = colors.space
    ctx.fillRect(0, 0, w, h)

    // single-pixel stars at three brightnesses
    const span = Math.max(w, h) * 1.05
    const out = 1 + 0.22 * d
    const tones = [alpha(colors.text, 0.26), alpha(colors.text, 0.5), alpha(colors.text, 0.92)]
    const some = Math.min(sky.length, Math.round((span * span) / 2600))
    for (let i = 0; i < some; i++) {
      const s = sky[i]
      const x = w / 2 + s.x * span * out
      const y = h / 2 + s.y * span * out
      if (x < 0 || y < 0 || x > w || y > h) continue
      ctx.fillStyle = tones[s.b]
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1)
    }

    const sun = at({ x: 0, y: 0 })
    places = {}
    spots = []
    tails = null
    const line = 1 - e2
    const soft = clamp01(1 - e1 * 1.7) // what is only read from far out
    const others = 1 - smooth(e2 * 1.6)

    // the rings
    if (line > 0.01) {
      ctx.lineWidth = 1
      for (const b of model.bodies) {
        const o = run[b.id]
        ctx.globalAlpha = line * (hover === b.id && d < 0.3 ? 1 : 0.85)
        ctx.strokeStyle = hover === b.id && d < 0.3 ? mix(colors.orbit, b.color, 0.75) : colors.orbit
        ctx.beginPath()
        if (b.kind === 'comet') {
          const c = flat(polar(o.a * o.e, o.tilt + view * 1))
          const m = at(c)
          ctx.setLineDash([2, 6])
          ctx.save()
          ctx.translate(m.x, m.y)
          ctx.rotate(L.phi)
          ctx.scale(1, L.k)
          ctx.rotate(o.tilt + view)
          ctx.ellipse(0, 0, o.a * S, o.a * Math.sqrt(1 - o.e * o.e) * S, 0, 0, TAU)
          ctx.restore()
          ctx.stroke()
          ctx.setLineDash([])
        } else if (b.kind === 'belt') {
          for (const side of [-1, 1]) {
            ctx.beginPath()
            ctx.ellipse(sun.x, sun.y, (o.ring + side * o.gap * 0.3) * S, (o.ring + side * o.gap * 0.3) * L.k * S, L.phi, 0, TAU)
            ctx.stroke()
          }
        } else {
          ctx.ellipse(sun.x, sun.y, o.ring * S, o.ring * L.k * S, L.phi, 0, TAU)
          ctx.stroke()
        }
      }
    }

    if (cam.target?.kind !== 'star') drawStar(sun, L.legend.star * S ** 0.62, others, soft, cam)
    const order = model.bodies.filter((b) => b !== cam.target)
    for (const b of order) {
      const p = at(base(b))
      const r = run[b.id].r[0] * (b.kind === 'belt' ? 1 : S ** 0.5)
      places[b.id] = { ...p, r }
      if (others > 0.01) drawBody(b, p, r, sun, cam, others, soft, false)
      else ctx.globalAlpha = 1
    }
    if (cam.target) {
      places[aim] = { ...cam.P, r: cam.r }
      if (cam.target.kind === 'star') drawStar(cam.P, cam.r, 1, soft, cam)
      else drawBody(cam.target, cam.P, cam.r, sun, cam, 1, soft, true)
    }
    if (hover && d < 0.3 && places[hover] && hover !== 'about') {
      const p = places[hover]
      ctx.globalAlpha = soft
      ctx.strokeStyle = colors.text
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r + 6, 0, TAU)
      ctx.stroke()
    }
    if (L.foot && soft > 0) drawFoot(soft)
    ctx.globalAlpha = 1
    hooks.frame({ places, d, e2, aim, sun, tails })
  }

  function drawStar(p, r, a, soft, cam) {
    if (a <= 0) return
    const land = cam.target?.kind === 'star' ? cam.e2 : 0
    places.about = { ...p, r }
    // two scalloped rims, turning against each other
    for (const [n, size, ink, way] of [
      [24, 1.13, 0.16, 1],
      [18, 1.065, 0.34, -1],
    ]) {
      ctx.globalAlpha = a
      ctx.beginPath()
      for (let i = 0; i <= 144; i++) {
        const q = (i / 144) * TAU
        const k = r * (size + 0.028 * Math.abs(Math.sin((q * n) / 2)))
        ctx.lineTo(p.x + Math.cos(q + spin * 0.035 * way) * k, p.y + Math.sin(q + spin * 0.035 * way) * k)
      }
      ctx.fillStyle = alpha(colors.star, ink)
      ctx.fill()
    }
    disc(ctx, p.x, p.y, r, colors.star)
    if (land < 1) {
      ctx.globalAlpha = a * (1 - land)
      disc(ctx, p.x, p.y, r * 0.8, mix(colors.star, '#ffffff', 0.3))
    }
    const show = (cam.target?.kind === 'star' ? 1 - smooth(cam.e2 * 3) : soft) * a
    if (show <= 0) return
    const g = L.legend
    const s = r / g.star
    const born = clamp01((open - 0.15) / 0.75)
    ctx.fillStyle = colors.star
    if (g.straight) {
      ctx.globalAlpha = show * born
      ctx.textAlign = 'center'
      ctx.textBaseline = 'alphabetic'
      ctx.font = F.name(g.px * s)
      g.straight.forEach((l, i) => ctx.fillText(l, p.x, p.y + (g.nameY + i * g.px * 1.2) * s))
    } else {
      // the arc is written from its first letter to its last
      for (const n of g.name) {
        const text = n.text
        const font = F.name(g.px * s)
        const track = g.track * s
        const half = type.width(text, font, track) / 2 / (n.r * s)
        ctx.save()
        if (born < 1) {
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.arc(p.x, p.y, n.r * s * 1.6, -Math.PI / 2 - half - 0.12, -Math.PI / 2 - half - 0.12 + (half * 2 + 0.24) * smooth(born))
          ctx.clip()
        }
        ctx.globalAlpha = show
        type.arc(text, font, track, p.x, p.y, n.r * s)
        ctx.restore()
      }
    }
    ctx.fillStyle = colors.text
    ctx.globalAlpha = show * clamp01((open - 0.55) / 0.45)
    for (const l of g.sentence) type.arc(l.text, F.text(g.px2 * s), g.track2 * s, p.x, p.y, (l.r + g.px2 * 0.35) * s, true)
    if (g.lines) {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'alphabetic'
      ctx.font = F.text(g.px2 * s)
      g.lines.forEach((l, i) => ctx.fillText(l, p.x, p.y + (g.linesY + i * g.px2 * 1.35) * s))
    }
    ctx.globalAlpha = 1
  }

  // On a phone the sentence is engraved on the rim beneath the whole system.
  function drawFoot(soft) {
    if (!model.sentence) return
    const px = 14.5
    const font = F.text(px)
    ctx.fillStyle = colors.text
    ctx.globalAlpha = soft * clamp01((open - 0.55) / 0.45)
    const max = w - 44
    const lines = type.wrap(model.sentence, font, 0.2, () => max, 2)
    const y = h - L.chips - 18 - (lines.length - 1) * px * 1.4
    if (bends(model.sentence)) {
      const r = w * 1.35
      lines.forEach((l, i) => type.arc(l, font, 0.2, w / 2, y - r, r + i * px * 1.4, true))
    } else {
      ctx.font = font
      ctx.textAlign = 'center'
      lines.forEach((l, i) => ctx.fillText(l, w / 2, y + i * px * 1.4))
    }
    ctx.globalAlpha = 1
  }

  function ringLabel(b, a, r, soft, at) {
    if (soft <= 0 || !L) return
    const o = run[b.id]
    const path =
      b.kind === 'comet'
        ? (q) => {
            // the comet's own path, by its true angle from the star
            const nu = q - o.tilt - Math.PI
            const rr = (o.a * (1 - o.e * o.e)) / (1 + o.e * Math.cos(nu))
            return at(flat(polar(rr, q + view)))
          }
        : (q) => at(flat(polar(o.ring + (b.kind === 'belt' ? o.gap * 0.3 : 0), q + view)))
    const p = path(a)
    const p2 = path(a + 0.001)
    const len = Math.hypot(p2.x - p.x, p2.y - p.y) || 1
    const tx = (p2.x - p.x) / len
    const show = smooth((Math.abs(tx) - 0.1) / 0.14)
    if (show <= 0) return
    ctx.globalAlpha = soft * show * clamp01((open - 0.7) / 0.3)
    ctx.fillStyle = b.kind === 'comet' ? colors.text : mix(b.color, colors.text, 0.45)
    const px = L.labelPx
    type.along((L.wide ? b.label : b.short || b.label).toLocaleUpperCase(), F.label(px), px * 0.2, path, a, tx > 0 ? 1 : -1, r, 5)
    ctx.globalAlpha = 1
  }

  let tails = null
  function drawBody(b, p, r, sun, cam, a, soft, near) {
    const o = run[b.id]
    const e1 = near ? cam.e1 : 0
    const e2 = near ? cam.e2 : 0
    const light = near && e2 > 0 ? lerp(Math.atan2(sun.y - p.y, sun.x - p.x), -2, 0) : Math.atan2(sun.y - p.y, sun.x - p.x)
    const q = where(b)
    if (b.kind === 'belt') return drawBelt(b, p, r, sun, cam, a, soft, near, e1, e2, light, q)
    if (p.x < -r * 4 || p.x > w + r * 4 || p.y < -r * 4 || (p.y > h + r * 4 && !e2)) {
      ctx.globalAlpha = 1
      return
    }
    const far = soft * a
    if (b.kind === 'comet') {
      drawTail(b, p, r, sun, cam, a, soft, near, e1, e2)
      ctx.globalAlpha = a
      rock(ctx, p.x, p.y, r, { color: b.color, light, turn: spin * 0.06, shape: b.shape, land: e2, colors })
      ringLabel(b, q.a, r + 12, far, cam.at)
    } else {
      const slots = near && e2 > 0 ? hooks.slots() : null
      ctx.globalAlpha = a
      if (b.kind === 'ringed') drawSegments(b, p, r, light, e2, a, true)
      if (b.kind === 'planet') moonPaths(b, p, r, e1, e2, a)
      planet(ctx, p.x, p.y, r, { color: b.color, light, spin: spin * 0.11, land: smooth(e2 * 1.3), colors, bands: b.kind !== 'crater' })
      ctx.globalAlpha = a
      if (b.kind === 'crater') craters(b, p, r, e1, e2, near, slots)
      if (b.kind === 'ringed') {
        drawSegments(b, p, r, light, e2, a, false)
        if (near) segmentNames(b, p, r, e1, e2)
      }
      if (near) crust(ctx, p.x, p.y, r, b.color, colors, smooth(e2 * 2 - 1), L.u2)
      if (b.kind === 'planet') moons(b, p, r, light, e1, e2, a, near, slots)
      if (b.kind === 'ringed' && slots) arch(b, p, r, slots, e2)
      ringLabel(b, q.a, r * (b.kind === 'ringed' ? 1.9 : b.kind === 'planet' ? 1.75 : 1) + 12, far, cam.at)
    }
    if (near) horizonWords(b, p, r, e2)
  }

  // The section's name, standing on the horizon.
  function horizonWords(b, p, r, e2) {
    const m = smooth((e2 - 0.62) / 0.36)
    if (m <= 0) return
    let px = L.title
    const text = b.label.toLocaleUpperCase()
    while (type.width(text, F.name(px), px * 0.16) > w - 56) px *= 0.94
    ctx.globalAlpha = m
    ctx.fillStyle = colors.text
    type.arc(text, F.name(px), px * 0.16, p.x, p.y, r + lerp(-10, px * 0.13 + (b.kind === 'belt' || b.kind === 'comet' ? r * 0.007 : 4), m))
    ctx.globalAlpha = 1
  }

  // A line of names that must not run into each other.
  function name(p, title, when, taken, up) {
    const px = L.wide ? 13.5 : 12.5
    const f1 = F.label(px)
    const f2 = F.mono(px - 2.5)
    const text = type.fit(title, f1, 0.4, L.near)
    const wide = Math.max(type.width(text, f1, 0.4), when ? type.width(when, f2, 0) : 0)
    const x = between(p.x, wide / 2 + 10, w - wide / 2 - 10)
    const boxAt = (y) => [x - wide / 2 - 5, y - px, x + wide / 2 + 5, y + (when ? 18 : 5)]
    const free = (box) => !taken.some((q) => q[0] < box[2] && box[0] < q[2] && q[1] < box[3] && box[1] < q[3])
    const above = p.y - (p.gap || 0) - (when ? 20 : 6)
    const y = (up ? [above] : p.gap ? [p.y + px, above] : [p.y + px]).find((v) => free(boxAt(v)))
    if (y === undefined) return
    const box = boxAt(y)
    taken.push(box)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    ctx.font = f1
    ctx.fillStyle = colors.text
    ctx.fillText(text, x, y)
    if (when) {
      ctx.font = f2
      ctx.fillStyle = mix(colors.text, colors.orbit, 0.28)
      ctx.fillText(when, x, y + px + 1)
    }
  }

  // ---- moons
  const moonAt = (b, i, r, e1) => {
    const n = b.items.length
    // the outermost stays clear of the edges and of the words below
    const most = Math.min(w / 2 - 14, L.p1.y - 14, h - (w < 600 ? 206 : b.items[n - 1]?.rest ? 182 : 158) - L.p1.y) / run[b.id].r[1]
    const step = between((most - 1.62) / Math.max(1, n - 1), 0.08, 0.46)
    const far = r * lerp(1.38 + (0.42 * i) / Math.max(1, n - 1), 1.62 + step * i, e1)
    const a = i * 2.4 + 0.5 + (spin * TAU * (model.pace || 0)) / (15 + 6 * i)
    return { far, a }
  }
  function moonPaths(b, p, r, e1, e2, a) {
    if (e2 >= 1) return
    b.items.forEach((it, i) => {
      // from far out many paths would run together: only the first and the last are drawn
      const all = b.items.length < 5 || !i || i === b.items.length - 1
      ctx.globalAlpha = a * (1 - smooth(e2 * 2)) * lerp(all ? 0.6 : 0, 1, e1) * (it.rest ? 0.5 : 1)
      ctx.strokeStyle = colors.orbit
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.arc(p.x, p.y, moonAt(b, i, r, e1).far, 0, TAU)
      ctx.stroke()
    })
    ctx.globalAlpha = 1
  }
  const moonInk = (b, i) => mix(mix(b.color, colors.text, 0.62), colors.orbit, (i % 3) * 0.13)
  function moons(b, p, r, light, e1, e2, a, near, slots) {
    const taken = [[p.x - r, p.y - r * 0.9, p.x + r, p.y + r * 0.9]]
    const m = smooth((e2 - 0.3) / 0.62)
    const list = b.items.map((it, i) => {
      const o = moonAt(b, i, r, e1)
      const s = lerp(Math.max(1.5, r * 0.085), r * 0.115, e1)
      return { it, i, ...o, x: p.x + Math.cos(o.a) * o.far, y: p.y + Math.sin(o.a) * o.far, r: s }
    })
    // what will be named is kept clear of the other moons
    if (near) for (const q of list) if (!q.it.rest) taken.push([q.x - q.r, q.y - q.r, q.x + q.r, q.y + q.r])
    for (const q of list) {
      const { it, i } = q
      const slot = slots?.items[i]
      const over = slots?.over
      const up = (near && lifted[i]) || 0
      if (slot && m > 0 && (over || !b.single)) {
        // an empty place in the row, for the moon that is overhead
        ctx.globalAlpha = m * up
        ctx.strokeStyle = colors.text
        ctx.setLineDash([2, 4])
        ctx.beginPath()
        ctx.arc(slot.x, slot.y, slot.r, 0, TAU)
        ctx.stroke()
        ctx.setLineDash([])
      }
      if (it.rest) {
        // the ring of small moons
        const n = Math.min(60, it.rest.length)
        const gone = slot ? m : 0
        const cx = lerp(p.x, lerp(slot?.x ?? 0, over?.x ?? slot?.x ?? 0, over ? up : 0), gone)
        const cy = lerp(p.y, lerp(slot?.y ?? 0, over?.y ?? slot?.y ?? 0, over ? up : 0), gone)
        const rr = lerp(q.far, lerp(slot?.r ?? 0, over?.r ?? 0, over ? up : 0) * 0.8, gone)
        if (gone > 0) {
          ctx.globalAlpha = a * gone
          ctx.strokeStyle = colors.orbit
          ctx.beginPath()
          ctx.arc(cx, cy, rr, 0, TAU)
          ctx.stroke()
        }
        ctx.globalAlpha = a
        for (let j = 0; j < n; j++) {
          const g = (j / n) * TAU + q.a
          disc(ctx, cx + Math.cos(g) * rr, cy + Math.sin(g) * rr, Math.max(1.1, lerp(r * 0.04, 2.6, gone)), moonInk(b, j))
        }
        if (near && e1 > 0.6) spots.push({ i, x: q.x, y: q.y, r: 18 })
        if (near && e1 > 0.7 && e2 < 0.4) {
          ctx.globalAlpha = clamp01((e1 - 0.7) / 0.3) * (1 - smooth(e2 * 2.5))
          name({ x: q.x, y: q.y + 10 }, it.title, '', taken)
        }
        continue
      }
      let { x, y } = q
      let size = q.r
      if (slot && m > 0) {
        const tx = over ? lerp(slot.x, over.x, smooth(up)) : slot.x
        const ty = over ? lerp(slot.y, over.y, smooth(up)) : slot.y
        const tr = over ? lerp(slot.r, over.r, smooth(up)) : slot.r * 0.86
        x = lerp(x, tx, m)
        y = lerp(y, ty, m)
        size = lerp(size, tr, m)
      } else if (over && m > 0) {
        x = lerp(x, over.x, m)
        y = lerp(y, over.y, m)
        size = lerp(size, over.r, m)
      }
      ctx.globalAlpha = a
      const ink = moonInk(b, i)
      disc(ctx, x, y, size, ink)
      if (size > 4) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(x, y, size, 0, TAU)
        ctx.clip()
        // one band, to tell it from a plain dot
        ctx.fillStyle = mix(ink, b.color, 0.5)
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(0.3 + i)
        ctx.fillRect(-size, -size * (0.1 + (i % 3) * 0.14), size * 2, size * 0.3)
        ctx.restore()
        shade(ctx, x, y, size, m > 0.5 ? -2.4 : Math.atan2(light ? Math.sin(light) : 0, Math.cos(light)), alpha(colors.space, 0.46))
        ctx.restore()
      }
      if (slot && !over && up > 0) {
        ctx.globalAlpha = m * up
        ctx.strokeStyle = colors.star
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(slot.x, slot.y, slot.r + 3, 0, TAU)
        ctx.stroke()
        ctx.lineWidth = 1
      }
      if (near && e1 > 0.6) spots.push({ i, x: q.x, y: q.y, r: Math.max(q.r, 14) })
      if (near && e1 > 0.7 && e2 < 0.4) {
        ctx.globalAlpha = clamp01((e1 - 0.7) / 0.3) * (1 - smooth(e2 * 2.5))
        name({ x: q.x, y: q.y + q.r + 5, gap: q.r * 2 + 10 }, it.name, it.when, taken)
      }
    }
    ctx.globalAlpha = 1
  }

  // ---- craters: they lie on the planet, and on the ground once landed
  function craters(b, p, r, e1, e2, near, slots) {
    const n = b.items.length
    const m = smooth((e2 - 0.3) / 0.62)
    const deep = mix(b.color, colors.space, 0.34)
    const rim = mix(b.color, colors.text, 0.6)
    const lie = (i) => {
      const a = i * 2.4 - 0.9
      const off = n === 1 ? 0.22 : 0.28 + 0.4 * Math.sqrt((i + 0.3) / n)
      return { i, a, off, x: Math.cos(a) * off, y: Math.sin(a) * off }
    }
    // names go to the nearer side, in the order the craters lie from top to bottom, so that no leader crosses another
    const byX = b.items.map((_, i) => lie(i)).sort((q, z) => z.x - q.x)
    const right = byX.slice(0, Math.ceil(n / 2)).sort((q, z) => q.y - z.y)
    const other = byX.slice(Math.ceil(n / 2)).sort((q, z) => q.y - z.y)
    b.items.forEach((it, i) => {
      const { a, off } = lie(i)
      let x = p.x + Math.cos(a) * r * off
      let y = p.y + Math.sin(a) * r * off
      let rx = r * between(0.3 - n * 0.018, 0.13, 0.26)
      let ry = rx * 0.86
      const from = { x, y, rx }
      const slot = slots?.items[i]
      if (m > 0) {
        if (!slot) return
        x = lerp(x, slot.x, m)
        y = lerp(y, slot.y, m)
        rx = lerp(Math.min(rx, r * 0.2, w), slot.r * 1.7, m)
        ry = lerp(ry, slot.r * 0.62, m)
      }
      ctx.beginPath()
      ctx.ellipse(x, y, rx, ry, 0, 0, TAU)
      ctx.fillStyle = m > 0 && lifted[i] ? mix(deep, colors.space, 0.5 * lifted[i] * m) : deep
      ctx.fill()
      ctx.save()
      ctx.clip()
      ctx.beginPath()
      ctx.ellipse(x, y + ry * 0.38, rx * 0.98, ry * 0.9, 0, 0, TAU)
      ctx.fillStyle = mix(deep, b.color, 0.45)
      ctx.fill()
      ctx.restore()
      ctx.lineWidth = Math.max(1, Math.min(3, rx * 0.07))
      ctx.strokeStyle = m > 0 && lifted[i] ? mix(rim, colors.space, lifted[i] * m) : rim
      ctx.beginPath()
      ctx.ellipse(x, y, rx, ry, 0, 0, TAU)
      ctx.stroke()
      ctx.lineWidth = 1
      if (near && e1 > 0.6) spots.push({ i, x: from.x, y: from.y, r: from.rx })
      const show = near ? clamp01((e1 - 0.7) / 0.3) * (1 - smooth(e2 * 2.5)) : 0
      if (show > 0) {
        // a leader to the name, left and right by turns
        const mine = right.some((q) => q.i === i) ? right : other
        const side = mine === right ? 1 : -1
        const rows = mine.length
        const row = mine.findIndex((q) => q.i === i)
        const room = L.wide ? 230 : w / 2 - r - 34
        const f1 = F.label(L.wide ? 14.5 : 12.5)
        const f2 = F.mono(11)
        const lx = p.x + side * (r + 18)
        const ly = p.y + (row - (rows - 1) / 2) * 52
        ctx.globalAlpha = show
        ctx.strokeStyle = colors.text
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(lx - side * 6, ly)
        ctx.lineTo(lx + side * 4, ly)
        ctx.stroke()
        disc(ctx, x, y, 2.2, colors.text)
        ctx.textAlign = side > 0 ? 'left' : 'right'
        ctx.textBaseline = 'alphabetic'
        ctx.fillStyle = colors.text
        ctx.font = f1
        const lines = it.rest ? [it.title] : type.wrap(it.name, f1, 0.4, () => room, 2)
        lines.forEach((l, j) => ctx.fillText(l, lx + side * 10, ly + 4 + j * 16))
        ctx.font = f2
        ctx.fillStyle = mix(colors.text, colors.orbit, 0.28)
        if (it.when) ctx.fillText(it.when, lx + side * 10, ly + 4 + lines.length * 16)
        ctx.globalAlpha = 1
      }
    })
  }

  // ---- the ring in segments
  const RING = { tilt: -0.36, squash: 0.4, mid: 1.72, thick: 0.4 }
  const segment = (b, i) => {
    const n = b.items.length
    const gap = n === 1 ? 0 : Math.min(0.09, 1.2 / n)
    const a = (i / n) * TAU + spin * 0.07 * (model.pace ? 1 : 0) + 0.5
    return [a + gap / 2, a + TAU / n - gap / 2]
  }
  const segInk = (b, i) => mix(b.color, i % 2 ? colors.text : colors.star, i % 2 ? 0.55 : 0.6)
  function drawSegments(b, p, r, light, e2, a, back) {
    const show = 1 - smooth(e2 * 2.6)
    if (show <= 0) return
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(RING.tilt)
    ctx.scale(1, RING.squash)
    ctx.globalAlpha = a * show
    ctx.beginPath()
    ctx.rect(-r * 4, back ? -r * 5 : 0, r * 8, r * 5)
    ctx.clip()
    b.items.forEach((_, i) => {
      const [a0, a1] = segment(b, i)
      ctx.beginPath()
      ctx.arc(0, 0, r * (RING.mid + RING.thick / 2), a0, a1)
      ctx.arc(0, 0, r * (RING.mid - RING.thick / 2), a1, a0, true)
      ctx.closePath()
      ctx.fillStyle = back ? mix(segInk(b, i), colors.space, 0.3) : segInk(b, i)
      ctx.fill()
    })
    ctx.restore()
    ctx.globalAlpha = 1
  }
  function segmentNames(b, p, r, e1, e2) {
    const show = clamp01((e1 - 0.7) / 0.3) * (1 - smooth(e2 * 2.5))
    const taken = [[p.x - r * 0.8, p.y - r * 0.8, p.x + r * 0.8, p.y + r * 0.8]]
    b.items.forEach((it, i) => {
      const [a0, a1] = segment(b, i)
      const mid = (a0 + a1) / 2
      const on = (k) => {
        const x = Math.cos(mid) * r * k
        const y = Math.sin(mid) * r * k * RING.squash
        return { x: p.x + x * Math.cos(RING.tilt) - y * Math.sin(RING.tilt), y: p.y + x * Math.sin(RING.tilt) + y * Math.cos(RING.tilt) }
      }
      const c = on(RING.mid)
      if (e1 > 0.6) spots.push({ i, ...c, r: r * 0.3 })
      if (show <= 0) return
      const o = on(RING.mid + RING.thick * 0.62)
      const up = Math.sin(mid) < 0
      const far = Math.abs(Math.cos(mid)) > 0.75
      const px = L.wide ? 13.5 : 12.5
      const half = Math.min(L.near / 2, type.width(it.name, F.label(px), 0.4) / 2)
      // beside the ring at its two ends, else over the planet or under the ring
      const end = far ? { x: o.x + (o.x > p.x ? 1 : -1) * (half + 16), y: o.y - 8 } : { x: o.x + (o.x > p.x ? 10 : -10), y: up ? Math.min(o.y - 26, p.y - r - 14) : o.y + 24 }
      ctx.globalAlpha = show
      const before = taken.length
      name(end, it.name, it.when, taken, up && !far)
      if (taken.length > before && !far) {
        ctx.strokeStyle = alpha(colors.text, 0.6)
        ctx.beginPath()
        ctx.moveTo(o.x, o.y)
        ctx.lineTo(end.x, end.y + (up ? 3 : -3))
        ctx.stroke()
      }
    })
    ctx.globalAlpha = 1
  }
  // landed, the ring stands across the sky
  function arch(b, p, r, slots, e2) {
    const m = smooth((e2 - 0.4) / 0.56)
    if (m <= 0) return
    ctx.globalAlpha = m
    slots.items.forEach((s, i) => {
      if (!s) return
      const R = Math.hypot(s.x - p.x, s.y - p.y) + (1 - m) * 90
      const a = Math.atan2(s.y - p.y, s.x - p.x)
      const half = (s.w / 2 - 2.5) / R
      ctx.beginPath()
      ctx.arc(p.x, p.y, R + s.h / 2, a - half, a + half)
      ctx.arc(p.x, p.y, R - s.h / 2, a + half, a - half, true)
      ctx.closePath()
      ctx.fillStyle = mix(mix(b.color, colors.text, i % 2 ? 0.42 : 0.24), colors.star, lifted[i] || 0)
      ctx.fill()
    })
    ctx.globalAlpha = 1
  }

  // ---- the belt
  function drawBelt(b, p, r, sun, cam, a, soft, near, e1, e2, light, q) {
    const o = run[b.id]
    const { S } = cam
    const [ac, ar] = b.at || [0, 0]
    const slots = near && e2 > 0 ? hooks.slots() : null
    const m = smooth((e2 - 0.3) / 0.62)
    const taken = []
    const show = near ? clamp01((e1 - 0.6) / 0.4) * (1 - smooth(e2 * 2.5)) : 0
    const size = near ? Math.exp(lerp(Math.log(o.r[0]), Math.log(o.r[1]), e1)) : o.r[0] * S ** 0.5
    const turnAll = t * o.speed + view
    if (near) {
      ctx.globalAlpha = a
      rock(ctx, p.x, p.y, r * lerp(b.clumps[ac][ar].size, 1, e2), { color: b.color, light, turn: b.clumps[ac][ar].turn, shape: b.clumps[ac][ar].shape, land: e2, colors })
    }
    const put = []
    b.clumps.forEach((clump, ci) =>
      clump.forEach((g, gi) => {
        const ang = (o.a0 + g.angle) * spread() + turnAll
        const c = cam.at(flat(polar(o.ring + g.off * o.gap * 0.2, ang)))
        const me = near && ci === ac && gi === ar
        const rr = size * g.size
        if (!me || e2 > 0.3) put.push({ g, gi, ci, ...c, rr, me })
        if (near && e1 > 0.6) spots.push({ i: g.area, x: c.x, y: c.y, r: Math.max(16, rr) })
        if (near) taken.push([c.x - rr, c.y - rr, c.x + rr, c.y + rr])
      })
    )
    const count = {}
    for (const { g, ci, x, y, rr, me } of put) {
      const slot = slots?.items[g.area]
      let [px, py, pr] = [x, y, rr]
      if (slot && m > 0) {
        // the area's rocks draw together in its place above the horizon
        const up = lifted[g.area] || 0
        const over = slots.over
        const cx = over ? lerp(slot.x, over.x, smooth(up)) : slot.x
        const cy = over ? lerp(slot.y, over.y, smooth(up)) : slot.y
        const cr = over ? lerp(slot.r, over.r * 1.15, smooth(up)) : slot.r
        const k = (count[g.area] = (count[g.area] ?? -1) + 1)
        const many = b.clumps.reduce((n, cl) => n + cl.filter((z) => z.area === g.area).length, 0)
        const far = many === 1 ? 0 : cr * 0.86 * Math.sqrt((k + 0.35) / many)
        px = lerp(px, cx + Math.cos(k * 2.4 + 0.6) * far, m)
        py = lerp(py, cy + Math.sin(k * 2.4 + 0.6) * far, m)
        pr = lerp(pr, (cr * 0.86 * g.size) / Math.sqrt(many + 0.6), m)
      } else if (m > 0) continue
      if (px < -60 || px > w + 60 || py < -60 || py > h + 60) continue
      ctx.globalAlpha = a * (me ? m : 1)
      const ink = mix(b.color, colors.text, 0.12 + (ci % 3) * 0.17)
      rock(ctx, px, py, pr, { color: slot && m > 0 && !slots.over ? mix(ink, colors.star, (lifted[g.area] || 0) * m) : ink, light: m > 0.5 ? -2.4 : light, turn: g.turn + spin * 0.12 * (g.off > 0 ? 1 : -1), shape: g.shape, colors })
    }
    if (slots?.over)
      slots.items.forEach((slot, i) => {
        if (!slot || !lifted[i]) return
        ctx.globalAlpha = m * lifted[i]
        ctx.strokeStyle = colors.text
        ctx.setLineDash([2, 4])
        ctx.beginPath()
        ctx.arc(slot.x, slot.y, slot.r, 0, TAU)
        ctx.stroke()
        ctx.setLineDash([])
      })
    if (show > 0)
      for (const { g, x, y, rr } of [{ g: b.clumps[ac][ar], ...p, rr: r }, ...put]) {
        if (x < 0 || x > w || y < 20 || y > h - 120) continue
        ctx.globalAlpha = show
        name({ x, y: y + rr + 5, gap: rr * 2 + 10 }, g.name, '', taken)
      }
    ctx.globalAlpha = 1
    if (near) horizonWords(b, p, r, e2)
    // the label runs along the outer line, from the first rock on
    ringLabel(b, (o.a0 + b.clumps[0][0].angle) * spread() + t * o.speed, 0, soft * a, cam.at)
  }

  // ---- the comet's tail: one strand for each link
  function drawTail(b, p, r, sun, cam, a, soft, near, e1, e2) {
    const n = Math.min(b.links.length, 6)
    // on the ground the tail rises beside the title and leans over it
    const off = (w * (L.wide ? 0.3 : 0.4)) * smooth(e2)
    const from = { x: p.x + off, y: p.y - Math.sqrt(Math.max(0, r * r - off * off)) * smooth(e2) }
    let dir = Math.atan2(p.y - sun.y, p.x - sun.x)
    if (e2 > 0) {
      const goal = -2.15
      dir += Math.atan2(Math.sin(goal - dir), Math.cos(goal - dir)) * smooth(e2)
    }
    const room = Math.min(w, h)
    const long = byDepth(e1 + e2, between(128 * L.u, 62, 130), room * 0.33, L.hy * 1.05)
    const list = []
    // names stand beside the ends, on the side with room for them
    const left = Math.cos(dir) < -0.12 || (Math.abs(Math.sin(dir)) > 0.7 && from.x + Math.cos(dir) * long + 80 > w)
    const steep = smooth((Math.abs(Math.sin(dir)) - 0.6) / 0.25)
    const wayRight = Math.sin(dir) < 0 ? 1 : -1 // does the next strand lie to the right of this one
    for (let i = 0; i < n; i++) {
      const off = n === 1 ? 0 : i / (n - 1) - 0.5
      const q = dir + off * Math.min(0.62, 0.16 * n)
      // when the tail points up or down its ends are stepped, so that no name lies on another or on a strand
      const rank = (wayRight > 0) === left ? i : n - 1 - i
      const len = lerp(long * (0.72 + 0.28 * (1 - Math.abs(off))), long * 0.62 + ((near ? 26 : 18) * rank) / Math.max(0.6, Math.abs(Math.sin(q))), steep)
      const end = { x: from.x + Math.cos(q) * len, y: from.y + Math.sin(q) * len }
      const nx = -Math.sin(q)
      const ny = Math.cos(q)
      const wide = lerp(1.3, 4, e1) + e2 * 5
      const g = ctx.createLinearGradient(from.x, from.y, end.x, end.y)
      g.addColorStop(0, alpha(mix(b.color, colors.star, 0.35), 0.95))
      g.addColorStop(1, alpha(mix(b.color, colors.star, 0.35), 0.14))
      ctx.globalAlpha = a * lerp(1, 0.55, e2)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(from.x + nx * r * 0.35 * (1 - e2), from.y + ny * r * 0.35 * (1 - e2))
      ctx.lineTo(end.x + nx * wide, end.y + ny * wide)
      ctx.lineTo(end.x - nx * wide, end.y - ny * wide)
      ctx.lineTo(from.x - nx * r * 0.35 * (1 - e2), from.y - ny * r * 0.35 * (1 - e2))
      ctx.fill()
      list.push({ x: end.x, y: end.y, left })
    }
    ctx.globalAlpha = 1
    tails = { list, show: near ? (1 - smooth(e2 * 2)) * a : soft * a * clamp01((open - 0.8) / 0.2) }
  }

  // ---------------------------------------------------------------- time

  function tell() {
    const now = d > 1.6 ? 2 : d > 0.5 ? 1 : 0
    const id = d > 0.03 || to > 0 ? aim : null
    // the surface has to be in the page a little before the landing, for the moons to know their places
    const near = aim && (to > 1.5 || d > 1.2) && d > 0.6
    const key = `${now}|${id}|${near}`
    if (key === told) return
    told = key
    stage = now
    hooks.state({ stage: now, aim: id, surface: near ? aim : null })
  }

  function lock() {
    const b = aim && byId[aim]
    if (!b || b.kind === 'star') return (locked = false)
    bearing = where(b).a + view
    locked = true
  }

  function step(dt) {
    let busy = false
    if (open < 1) {
      open = Math.min(1, open + dt / OPENING)
      busy = true
    }
    if (!paused && !still && model.pace > 0) {
      t += dt * (open < 1 ? 0.3 : 1)
      spin += dt * (1 - 0.88 * clamp01(d - 1))
      busy = busy || d < 2 || to < 2
    }
    if (locked && aim) view = bearing - where(byId[aim]).a
    if (Math.abs(to - d) > 0.0008) {
      const move = (to - d) * (1 - Math.exp(-dt * 5.2))
      d += between(move, -1.9 * dt, 1.35 * dt)
      busy = true
    } else d = to
    if (d < 0.02 && to === 0 && (aim || next)) {
      d = 0
      locked = false
      if (next) {
        set(next.id, next.item)
        to = next.depth
        next = null
      } else aim = null
      busy = true
    }
    const b = aim && byId[aim]
    if (b?.items) {
      for (let i = 0; i < b.items.length; i++) {
        const goal = i === chosen ? 1 : 0
        const v = lifted[i] ?? goal
        lifted[i] = Math.abs(goal - v) < 0.002 || still ? goal : v + (goal - v) * (1 - Math.exp(-dt * 6))
        if (lifted[i] !== goal) busy = true
      }
    }
    return busy
  }

  function loop(now) {
    raf = 0
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
    // after a slow frame the opening still ends on time
    const slow = Math.min(0.4, (now - last) / 1000 || 0.016)
    last = now
    const busy = step(open < 1 ? slow : dt)
    if (busy || dirty) {
      dirty = false
      draw()
    }
    tell()
    if (seen && busy) wake()
  }
  function wake() {
    if (!raf && seen) raf = requestAnimationFrame(loop)
  }
  const redraw = () => {
    dirty = true
    if (!raf) last = performance.now()
    wake()
  }

  function set(id, item) {
    aim = id
    chosen = item ?? hooks.itemOf(id)
    for (const k of Object.keys(lifted)) delete lifted[k]
    lock()
  }

  // With reduced motion the depths are cross-faded, not travelled through.
  function cut(then) {
    clearTimeout(fading)
    canvas.style.transition = 'opacity 0.18s linear'
    canvas.style.opacity = 0
    fading = setTimeout(() => {
      then()
      d = to
      draw()
      tell()
      canvas.style.opacity = 1
      // once more, when the surface is in the page and its places can be read
      requestAnimationFrame(() => requestAnimationFrame(redraw))
    }, 190)
  }

  // ---------------------------------------------------------------- what can be asked of it

  const api = {
    go(id, depth, item) {
      if (!byId[id]) return
      if (still) {
        return cut(() => {
          if (aim !== id) set(id, item)
          else chosen = item ?? chosen
          to = depth
          if (!depth) aim = null
        })
      }
      if (aim === id || !aim || d < 0.03) {
        if (aim !== id) set(id, item)
        else chosen = item ?? chosen
        if (!locked) lock()
        to = depth
        next = null
      } else {
        next = { id, depth, item }
        to = 0
      }
      redraw()
    },
    // straight there, with no journey: for an address that names a body
    start(id, item) {
      if (!byId[id]) return
      open = 1
      set(id, item)
      d = to = 2
      redraw()
    },
    out() {
      next = null
      if (still) return cut(() => ((to = 0), (aim = null)))
      to = 0
      redraw()
    },
    zoom(by, id) {
      const at = Math.round(to)
      const goal = between(at + by, 0, 2)
      const target = aim || id || all[0]?.id
      if (goal === 0) return api.out()
      if (target) api.go(target, goal)
    },
    item(i) {
      chosen = i
      redraw()
    },
    // the wheel, a pinch or a drag: any amount of depth, toward whatever is under the pointer
    push(by, point) {
      next = null
      if (still) return
      if (d < 0.05 && by > 0) {
        const hit = api.nearest(point)
        if (hit && hit !== aim) {
          if (hit === 'skills') pickRock(point)
          set(hit)
        }
      }
      if (!aim) return
      to = between(to + by, 0, 2)
      redraw()
    },
    // come to rest at one of the three depths
    settle() {
      if (still || !aim) return
      to = to > 1.32 ? 2 : to > 0.35 ? 1 : 0
      redraw()
    },
    nearest(p, within = Infinity) {
      let best = null
      let far = within
      for (const b of all) {
        const q = places[b.id]
        if (!q) continue
        let gap = Math.hypot(p.x - q.x, p.y - q.y) - q.r
        if (b.kind === 'belt' && d < 0.5) {
          const o = run[b.id]
          b.clumps.flat().forEach((g) => {
            const c = flat(polar(o.ring + g.off * o.gap * 0.2, o.a0 + g.angle + t * o.speed + view))
            gap = Math.min(gap, Math.hypot(p.x - L.cx - c.x, p.y - L.cy - c.y) - 6)
          })
        }
        if (gap < far) {
          far = gap
          best = b.id
        }
      }
      return best
    },
    spot(p) {
      const hit = spots.map((s) => ({ ...s, gap: Math.hypot(p.x - s.x, p.y - s.y) - s.r })).filter((s) => s.gap < 14)
      return hit.length ? hit.sort((a, b) => a.gap - b.gap)[0].i : null
    },
    pickRock: (p) => pickRock(p),
    hover(id) {
      if (hover === id) return
      hover = id
      redraw()
    },
    pause(v) {
      paused = v
      redraw()
    },
    get depth() {
      return d
    },
    get goal() {
      return to
    },
    get aim() {
      return aim
    },
    redraw,
    resize() {
      measure()
      redraw()
    },
    type() {
      type.forget()
      measure()
      redraw()
    },
    see(v) {
      seen = v
      if (v) redraw()
    },
    stop() {
      cancelAnimationFrame(raf)
      clearTimeout(fading)
      seen = false
    },
  }
  function pickRock(p) {
    const b = byId.skills
    if (!b || !p || d > 0.05) return
    const o = run.skills
    let far = Infinity
    b.clumps.forEach((clump, ci) =>
      clump.forEach((g, gi) => {
        const c = flat(polar(o.ring + g.off * o.gap * 0.2, o.a0 + g.angle + t * o.speed + view))
        const gap = Math.hypot(p.x - L.cx - c.x, p.y - L.cy - c.y)
        if (gap < far) {
          far = gap
          b.at = [ci, gi]
        }
      })
    )
  }

  // the belt is aimed at by its largest clump unless a rock is pressed
  const belt = byId.skills
  if (belt) {
    const big = belt.clumps.reduce((m, c, i) => (c.length > belt.clumps[m].length ? i : m), 0)
    belt.at = [big, Math.floor(belt.clumps[big].length / 2)]
  }
  measure()
  return api
}
