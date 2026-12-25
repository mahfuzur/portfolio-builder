// The remains, in pale fill and ink line. All of them are invented shapes: a coil, a cone, a fan, a frond, a
// leaf, a bone, a print. None is drawn after a real species, and none carries a name.
// Every drawing is made around 0,0. `w` runs along its length and `h` across it.
import { dice } from './model'

const TAU = Math.PI * 2
const LIGHT = [-0.52, -0.6, 0.61] // from the upper left, as on the sand

export const rgb = (hex) => {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
}
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const css = (c, alpha = 1) => `rgba(${c.map((v) => Math.round(v)).join(',')},${alpha})`

// a tone of bone: 1 in full light, 0 turned away from it
function tone(pal, v) {
  const t = Math.max(0, Math.min(1, v))
  return css(t > 0.62 ? mix(pal.bone, [255, 250, 236], (t - 0.62) * 1.1) : mix(mix(pal.earth, pal.ink, 0.35), pal.bone, 0.3 + (t / 0.62) * 0.7))
}

function inkLine(ctx, pal, width, alpha = 0.8) {
  ctx.strokeStyle = css(pal.ink, alpha)
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
}

// a closed smooth outline through points
function blob(ctx, pts) {
  const n = pts.length
  ctx.beginPath()
  ctx.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2)
  for (let i = 0; i < n; i++) {
    const [p, q] = [pts[i], pts[(i + 1) % n]]
    ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2)
  }
  ctx.closePath()
}

function speckle(ctx, pal, rnd, n, w, h, r) {
  ctx.save()
  ctx.clip()
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = css(rnd() < 0.6 ? pal.earth : pal.ink, 0.12 + rnd() * 0.25)
    ctx.beginPath()
    ctx.arc((rnd() - 0.5) * w, (rnd() - 0.5) * h, r * (0.4 + rnd()), 0, TAU)
    ctx.fill()
  }
  ctx.restore()
}

// A flat coil. Each piece of the tube is shaded by the way it faces, so it reads as round.
function coil(ctx, o, { turns, grow, ribs, open }) {
  const { w, pal, line, rnd } = o
  const R = w * 0.52
  const k = Math.log(grow) / TAU
  const out = (t) => R * Math.exp(-k * t)
  const inn = (t) => out(t + TAU) * 0.985
  const end = turns * TAU
  const steps = Math.max(70, Math.round(w * 1.3 * turns))
  const bands = w > 60 ? 8 : 5
  const cx = R * (1 - 1 / Math.sqrt(grow)) * 0.35
  ctx.save()
  ctx.translate(-cx, 0)
  const base = css(mix(pal.bone, pal.earth, 0.35))
  ctx.fillStyle = base
  ctx.beginPath()
  for (let i = 0; i <= 90; i++) ctx.lineTo(Math.cos((i / 90) * TAU) * out((i / 90) * TAU), Math.sin((i / 90) * TAU) * out((i / 90) * TAU))
  ctx.closePath()
  ctx.fill()
  for (let i = steps - 1; i >= 0; i--) {
    const t = (i / steps) * end
    const t2 = ((i + 1.35) / steps) * end
    const rib = ribs ? Math.sin(t * ribs) : 0
    for (let b = 0; b < bands; b++) {
      const f = (b + 0.5) / bands
      const bend = ribs ? Math.sin((t + (f - 0.5) * 0.28) * ribs) : rib
      const phi = (f - 0.5) * Math.PI * 0.94
      const dir = [Math.cos(t), Math.sin(t)]
      const across = [-dir[1], dir[0]]
      const n = [dir[0] * Math.sin(phi) + across[0] * bend * 0.34, dir[1] * Math.sin(phi) + across[1] * bend * 0.34, Math.cos(phi)]
      const v = 0.34 + 0.62 * (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) + (ribs ? bend * 0.05 : Math.sin(t * 9 + f) * 0.02)
      const [r1, r2, q1, q2] = [inn(t) + (out(t) - inn(t)) * (b / bands), inn(t) + (out(t) - inn(t)) * ((b + 1.15) / bands), inn(t2) + (out(t2) - inn(t2)) * (b / bands), inn(t2) + (out(t2) - inn(t2)) * ((b + 1.15) / bands)]
      const [c, s, c2, s2] = [Math.cos(t), Math.sin(t), Math.cos(t2), Math.sin(t2)]
      ctx.fillStyle = tone(pal, v)
      ctx.beginPath()
      ctx.moveTo(c * r1, s * r1)
      ctx.lineTo(c * r2, s * r2)
      ctx.lineTo(c2 * q2, s2 * q2)
      ctx.lineTo(c2 * q1, s2 * q1)
      ctx.fill()
    }
  }
  // the lines: the coil itself, a stroke between the ribs, and the mouth
  inkLine(ctx, pal, line, 0.82)
  ctx.beginPath()
  for (let t = 0; t <= end; t += 0.06) ctx.lineTo(Math.cos(t) * out(t), Math.sin(t) * out(t))
  ctx.stroke()
  if (ribs) {
    for (let j = 0; ; j++) {
      const t = ((j + 0.75) * TAU) / ribs
      if (t > end - TAU * 0.6) break
      ctx.lineWidth = line * Math.max(0.35, 0.8 * Math.exp(-k * t))
      ctx.globalAlpha = 0.75
      const [r1, r2] = [inn(t) + (out(t) - inn(t)) * 0.12, inn(t) + (out(t) - inn(t)) * (0.9 - rnd() * 0.12)]
      ctx.beginPath()
      ctx.moveTo(Math.cos(t + 0.05) * r1, Math.sin(t + 0.05) * r1)
      ctx.quadraticCurveTo(Math.cos(t - 0.03) * (r1 + r2) * 0.5, Math.sin(t - 0.03) * (r1 + r2) * 0.5, Math.cos(t - 0.1) * r2, Math.sin(t - 0.1) * r2)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
  const mouth = (R - inn(0)) / 2
  ctx.beginPath()
  ctx.ellipse(inn(0) + mouth, 0, mouth, mouth * (open || 0.34), 0, 0, TAU)
  ctx.fillStyle = css(mix(pal.earth, pal.ink, 0.55))
  ctx.fill()
  ctx.lineWidth = line
  ctx.stroke()
  ctx.restore()
}

// A tall cone of whorls.
function turret(ctx, o) {
  const { w, pal, line, rnd } = o
  const L = w * 1.08
  const n = w > 60 ? 7 : 5
  const half = w * 0.25
  let x = L * 0.5
  let r = half
  const q = 0.76
  let len = (L * 0.94 * (1 - q)) / (1 - q ** n)
  const parts = []
  for (let i = 0; i < n; i++) {
    parts.push({ x, r, len, r2: r * q })
    x -= len
    len *= q
    r *= q
  }
  for (const p of parts.reverse()) {
    const [x1, x2] = [p.x, p.x - p.len]
    const lean = p.r * 0.3
    const shape = () => {
      ctx.beginPath()
      ctx.moveTo(x1 - lean, -p.r * 0.92)
      ctx.bezierCurveTo(x1 - p.len * 0.3 - lean, -p.r * 1.14, x2 + p.len * 0.1 - lean, -p.r2 * 1.12, x2 - lean * q, -p.r2 * 0.9)
      ctx.quadraticCurveTo(x2 + p.r2 * 0.1, 0, x2 + lean * q, p.r2 * 0.9)
      ctx.bezierCurveTo(x2 + p.len * 0.2 + lean, p.r2 * 1.16, x1 - p.len * 0.2 + lean, p.r * 1.12, x1 + lean, p.r * 0.92)
      ctx.quadraticCurveTo(x1 + p.r * 0.2, 0, x1 - lean, -p.r * 0.92)
      ctx.closePath()
    }
    shape()
    const g = ctx.createLinearGradient(0, -p.r, 0, p.r)
    const up = Math.cos(o.a + Math.PI / 2) * LIGHT[0] + Math.sin(o.a + Math.PI / 2) * LIGHT[1] < 0
    const stops = [0.72, 0.98, 0.78, 0.48, 0.2]
    ;(up ? stops : [...stops].reverse()).forEach((v, i) => g.addColorStop(i / 4, tone(pal, v)))
    ctx.fillStyle = g
    ctx.fill()
    inkLine(ctx, pal, line, 0.82)
    ctx.stroke()
    if (w > 34) {
      // fine ribs along the whorl
      ctx.save()
      shape()
      ctx.clip()
      ctx.lineWidth = line * 0.55
      ctx.globalAlpha = 0.5
      const c = Math.max(4, Math.round(p.r / 3.2))
      for (let i = 1; i < c; i++) {
        const y = -p.r + (i / c) * 2 * p.r
        const k = (y / p.r) * lean
        ctx.beginPath()
        ctx.moveTo(x1 + k - p.len * (0.12 + rnd() * 0.1), y)
        ctx.quadraticCurveTo((x1 + x2) / 2 + k + 2, y * 0.95, x2 + k + p.len * 0.12, y * q)
        ctx.stroke()
      }
      ctx.restore()
    }
  }
  ctx.beginPath()
  ctx.ellipse(L * 0.5 + half * 0.02, half * 0.2, half * 0.34, half * 0.62, 0.3, 0, TAU)
  ctx.fillStyle = css(mix(pal.earth, pal.ink, 0.55))
  ctx.fill()
  inkLine(ctx, pal, line, 0.82)
  ctx.stroke()
}

// A fan with ribs.
function cockle(ctx, o) {
  const { w, pal, line } = o
  const R = w * 0.56
  const n = w > 60 ? 15 : 9
  const span = 2.35
  const at = (t, r) => {
    const swell = 1 - 0.1 * Math.abs(Math.sin(t * 0.8)) ** 2
    return [Math.sin(t) * r * swell * 0.96, -Math.cos(t) * r * swell + R * 0.52]
  }
  const top = R * 1.18
  for (let i = 0; i < n; i++) {
    const [t1, t2] = [-span / 2 + (span * i) / n, -span / 2 + (span * (i + 1)) / n]
    const tm = (t1 + t2) / 2
    for (const [u1, u2, tilt] of [[0, 0.36, -1], [0.36, 0.68, 0.2], [0.68, 1, 1]]) {
      const [a, b] = [t1 + (t2 - t1) * u1, t1 + (t2 - t1) * u2]
      const nx = Math.cos(tm) * tilt * 0.6
      const ny = Math.sin(tm) * tilt * 0.6
      const world = [nx * Math.cos(o.a) - ny * Math.sin(o.a), nx * Math.sin(o.a) + ny * Math.cos(o.a)]
      const v = 0.72 + 0.5 * (world[0] * LIGHT[0] + world[1] * LIGHT[1])
      ctx.fillStyle = tone(pal, v)
      const bump = top * (1 + (u1 === 0.36 ? 0.025 : 0))
      ctx.beginPath()
      ctx.moveTo(...at(0, 0))
      ctx.lineTo(...at(a, bump))
      ctx.lineTo(...at(b + 0.01, bump))
      ctx.fill()
    }
  }
  inkLine(ctx, pal, line, 0.8)
  ctx.beginPath()
  ctx.moveTo(...at(0, 0))
  for (let i = 0; i <= n; i++) {
    const t = -span / 2 + (span * i) / n
    if (i) ctx.quadraticCurveTo(...at(t - span / n / 2, top * 1.07), ...at(t, top))
    else ctx.lineTo(...at(t, top))
  }
  ctx.closePath()
  ctx.stroke()
  ctx.lineWidth = line * 0.6
  ctx.globalAlpha = 0.65
  for (let i = 1; i < n; i++) {
    const t = -span / 2 + (span * i) / n
    ctx.beginPath()
    ctx.moveTo(...at(t, top * 0.16))
    ctx.lineTo(...at(t, top * 0.985))
    ctx.stroke()
  }
  for (const r of w > 40 ? [0.52, 0.76, 0.9] : [0.7]) {
    ctx.beginPath()
    for (let i = 0; i <= 30; i++) ctx.lineTo(...at(-span / 2 + (span * i) / 30, top * r))
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  // the hinge
  blob(ctx, [[-R * 0.24, R * 0.44], [-R * 0.1, R * 0.34], [R * 0.1, R * 0.34], [R * 0.24, R * 0.44], [R * 0.12, R * 0.62], [-R * 0.12, R * 0.62]])
  ctx.fillStyle = tone(pal, 0.7)
  ctx.fill()
  inkLine(ctx, pal, line, 0.8)
  ctx.stroke()
}

// A low oval cap with rays.
function limpet(ctx, o) {
  const { w, pal, line, rnd } = o
  const n = 22
  const rim = Array.from({ length: n }, (_, i) => {
    const t = (i / n) * TAU
    const r = w * 0.5 * (i % 2 ? 0.95 : 1.03)
    return [Math.cos(t) * r, Math.sin(t) * r * 0.8]
  })
  const apex = [-w * 0.1, -w * 0.03]
  for (let i = 0; i < n; i++) {
    const [p, q] = [rim[i], rim[(i + 1) % n]]
    const t = ((i + 0.5) / n) * TAU + o.a
    ctx.fillStyle = tone(pal, 0.6 - 0.42 * (Math.cos(t) * -LIGHT[0] + Math.sin(t) * -LIGHT[1]) + (i % 2 ? 0.06 : -0.03))
    ctx.beginPath()
    ctx.moveTo(...apex)
    ctx.lineTo(...p)
    ctx.lineTo(q[0] * 1.01, q[1] * 1.01)
    ctx.fill()
  }
  inkLine(ctx, pal, line, 0.8)
  blob(ctx, rim)
  ctx.stroke()
  ctx.lineWidth = line * 0.55
  ctx.globalAlpha = 0.6
  rim.forEach((p, i) => {
    if (i % 2 && w < 40) return
    ctx.beginPath()
    ctx.moveTo(apex[0] + (p[0] - apex[0]) * (0.25 + rnd() * 0.1), apex[1] + (p[1] - apex[1]) * 0.28)
    ctx.lineTo(apex[0] + (p[0] - apex[0]) * 0.94, apex[1] + (p[1] - apex[1]) * 0.94)
    ctx.stroke()
  })
  for (const k of [0.4, 0.72]) {
    blob(ctx, rim.map((p) => [apex[0] + (p[0] - apex[0]) * k, apex[1] + (p[1] - apex[1]) * k]))
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}

// a leaflet from (x,y) along an angle, bowed, with its midrib
function leaflet(ctx, pal, x, y, a, len, wide, line, shade) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(a)
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.bezierCurveTo(len * 0.2, -wide * 1.1, len * 0.7, -wide * 0.8, len, 0)
  ctx.bezierCurveTo(len * 0.66, wide * 0.7, len * 0.2, wide * 0.95, 0, 0)
  ctx.closePath()
  ctx.fillStyle = tone(pal, shade)
  ctx.fill()
  inkLine(ctx, pal, line, 0.7)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(len * 0.5, -wide * 0.12, len * 0.86, 0)
  ctx.lineWidth = line * 0.6
  ctx.stroke()
  ctx.restore()
}

// A frond: one curved stem, leaflets in pairs, smaller towards the tip.
function frond(ctx, o) {
  const { w, pal, line, rnd } = o
  const L = w * 1.12
  const stem = (t) => [(t - 0.5) * L, Math.sin(t * 2.3 - 0.4) * w * 0.12 - w * 0.03]
  const n = Math.max(7, Math.round(w / 11.5))
  for (let i = n - 1; i >= 0; i--) {
    const t = 0.13 + (i / n) * 0.84
    const [x, y] = stem(t)
    const [x2, y2] = stem(t + 0.02)
    const dir = Math.atan2(y2 - y, x2 - x)
    const size = w * 0.43 * Math.sin(Math.min(1, 0.32 + t * 1.5) * 1.57) * (1 - t ** 2.4 * 0.94)
    for (const side of [-1, 1]) {
      const a = dir + side * (1.16 - t * 0.38) + (rnd() - 0.5) * 0.09
      const lit = Math.cos(a + o.a) * LIGHT[1] - Math.sin(a + o.a) * LIGHT[0]
      leaflet(ctx, pal, x, y, a, size, size * 0.13 + 1.4, line * 0.8, 0.62 + lit * 0.24 + rnd() * 0.07)
    }
  }
  const tip = stem(0.95)
  leaflet(ctx, pal, tip[0], tip[1], 0.2, w * 0.1, w * 0.02 + 1, line * 0.8, 0.7)
  ctx.beginPath()
  for (let i = 0; i <= 30; i++) ctx.lineTo(...stem((i / 30) * 0.97))
  inkLine(ctx, pal, line * 3.4, 0.85)
  ctx.stroke()
  ctx.strokeStyle = tone(pal, 0.75)
  ctx.lineWidth = line * 1.6
  ctx.stroke()
}

// A broad leaf with a notched edge.
function leaf(ctx, o) {
  const { w, pal, line, rnd } = o
  const L = w * 1.1
  const half = (t) => w * 0.36 * Math.sin(Math.min(1, t * 1.02) ** 0.72 * Math.PI) ** 0.86
  const mid = (t) => [(t - 0.42) * L, Math.sin(t * 2.6) * w * 0.05]
  const teeth = Math.max(7, Math.round(w / 13))
  const edge = (side) =>
    Array.from({ length: teeth * 2 + 1 }, (_, i) => {
      const t = i / (teeth * 2)
      const [x, y] = mid(t)
      return [x - (i % 2 ? 0 : w * 0.018), y + side * (half(t) * (i % 2 ? 1.02 : 0.93))]
    })
  const outline = [...edge(-1), ...edge(1).reverse()]
  const draw = (pts) => {
    ctx.beginPath()
    pts.forEach((p) => ctx.lineTo(...p))
    ctx.closePath()
  }
  for (const side of [-1, 1]) {
    const e = edge(side)
    draw([...e, ...Array.from({ length: 12 }, (_, i) => mid(1 - i / 11))])
    const lit = side * (Math.cos(o.a) * LIGHT[1] - Math.sin(o.a) * LIGHT[0])
    ctx.fillStyle = tone(pal, 0.62 + lit * 0.2)
    ctx.fill()
    for (let i = 1; i < teeth; i++) {
      const t = i / teeth
      const [x, y] = mid(t * 0.92)
      const [x2, y2] = [mid(Math.min(1, t + 0.12))[0], mid(t)[1] + side * half(Math.min(1, t + 0.1)) * 0.93]
      // a soft fold beside each vein, then the vein
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo((x + x2) / 2 + w * 0.03, y + (y2 - y) * 0.4, x2, y2)
      ctx.quadraticCurveTo((x + x2) / 2 - w * 0.03, y + (y2 - y) * 0.45, x, y)
      ctx.fillStyle = tone(pal, 0.9 - (side < 0 ? 0.05 : 0.3))
      ctx.globalAlpha = 0.6
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo((x + x2) / 2 + w * 0.03, y + (y2 - y) * 0.4, x2, y2)
      inkLine(ctx, pal, line * (0.9 - t * 0.35), 0.62 + rnd() * 0.15)
      ctx.stroke()
    }
  }
  draw(outline)
  inkLine(ctx, pal, line, 0.82)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-0.42 * L - w * 0.16, w * 0.045)
  for (let i = 0; i <= 14; i++) ctx.lineTo(...mid((i / 14) * 0.98))
  ctx.lineWidth = line * 1.9
  ctx.stroke()
}

// One bone of the spine, seen from above, its front towards -x.
function vertebra(ctx, o) {
  const { w, h, pal, line, rnd, ribs = 0 } = o
  const L = w * 0.99
  const H = h / 2
  const big = h > 60
  const lit = (nx, ny) => (nx * Math.cos(o.a) - ny * Math.sin(o.a)) * LIGHT[0] + (nx * Math.sin(o.a) + ny * Math.cos(o.a)) * LIGHT[1]
  const part = (pts, v1, v2, along) => {
    const xs = pts.map((p) => p[along ? 0 : 1])
    const [lo, hi] = [Math.min(...xs), Math.max(...xs)]
    const g = along ? ctx.createLinearGradient(lo, 0, hi, 0) : ctx.createLinearGradient(0, lo, 0, hi)
    g.addColorStop(0, tone(pal, v1))
    g.addColorStop(0.45, tone(pal, 0.9))
    g.addColorStop(1, tone(pal, v2))
    blob(ctx, pts)
    ctx.fillStyle = g
    ctx.fill()
    speckle(ctx, pal, rnd, big ? 22 : 6, L, h, Math.max(0.5, h * 0.005))
    blob(ctx, pts)
    inkLine(ctx, pal, line, 0.86)
    ctx.stroke()
  }
  const [front, top] = [lit(-1, 0), lit(0, -1)]

  // a rib for each thing noted about the job, two to a side at most: thick at the bone, thin at the end
  for (let i = 0; i < ribs; i++) {
    const side = i % 2 ? 1 : -1
    const second = i > 1
    const [x, y] = [second ? L * 0.24 : L * 0.05, side * H * (second ? 0.56 : 0.86)]
    const len = H * (second ? 0.66 : 0.74)
    const [c1, c2] = [[x + len * 0.12, y + side * len * 0.42], [x + len * 0.86, y + side * len * 0.5]]
    const [near, far] = [[], []]
    for (let k = 0; k <= 12; k++) {
      const t = k / 12
      const q = (1 - t) ** 2
      const [px, py] = [q * x + 2 * (1 - t) * t * c1[0] + t * t * c2[0], q * y + 2 * (1 - t) * t * c1[1] + t * t * c2[1]]
      const [tx, ty] = [2 * (1 - t) * (c1[0] - x) + 2 * t * (c2[0] - c1[0]), 2 * (1 - t) * (c1[1] - y) + 2 * t * (c2[1] - c1[1])]
      const m = (h * 0.044 * (1 - t * 0.55)) / Math.hypot(tx, ty)
      near.push([px - ty * m, py + tx * m])
      far.push([px + ty * m, py - tx * m])
    }
    part([...near, ...far.reverse()], 0.72 + front * 0.3, 0.6 - front * 0.3, true)
  }

  for (const side of [-1, 1]) {
    // the wing: broad at the root, swept back, with a knuckle at its end
    part(
      [
        [-L * 0.3, side * H * 0.16], [-L * 0.27, side * H * 0.4], [-L * 0.17, side * H * 0.6], [-L * 0.11, side * H * 0.86], [-L * 0.02, side * H * 1.02], [L * 0.1, side * H * 1.0], [L * 0.15, side * H * 0.86],
        [L * 0.12, side * H * 0.68], [L * 0.17, side * H * 0.5], [L * 0.29, side * H * 0.36], [L * 0.33, side * H * 0.14],
      ],
      0.66 + front * 0.36 + lit(0, side) * 0.12,
      0.56 - front * 0.36 + lit(0, side) * 0.12,
      true
    )
    if (big) {
      inkLine(ctx, pal, line * 0.55, 0.5)
      for (const [x0, x1] of [[-0.1, -0.02], [0.02, 0.05], [0.13, 0.1]]) {
        ctx.beginPath()
        ctx.moveTo(L * x0, side * H * 0.4)
        ctx.quadraticCurveTo(L * (x0 - 0.02), side * H * 0.6, L * x1, side * H * (0.76 + rnd() * 0.1))
        ctx.stroke()
      }
    }
    // the prong that reaches forward to the bone ahead
    part([[-L * 0.18, side * H * 0.2], [-L * 0.36, side * H * 0.24], [-L * 0.56, side * H * 0.27], [-L * 0.58, side * H * 0.4], [-L * 0.42, side * H * 0.48], [-L * 0.2, side * H * 0.44]], 0.66 + side * -top * 0.3, 0.64 + side * top * -0.3)
  }
  // the body, waisted, with a flared rim at either end
  part(
    [
      [-L * 0.45, -H * 0.1], [-L * 0.45, -H * 0.27], [-L * 0.34, -H * 0.33], [-L * 0.14, -H * 0.25], [L * 0.12, -H * 0.25], [L * 0.32, -H * 0.36], [L * 0.45, -H * 0.36], [L * 0.49, -H * 0.12],
      [L * 0.49, H * 0.12], [L * 0.45, H * 0.36], [L * 0.32, H * 0.36], [L * 0.12, H * 0.25], [-L * 0.14, H * 0.25], [-L * 0.34, H * 0.33], [-L * 0.45, H * 0.27], [-L * 0.45, H * 0.1],
    ],
    0.6 + top * 0.5,
    0.6 - top * 0.5
  )
  inkLine(ctx, pal, line * 0.65, 0.6)
  for (const x of [-0.37, 0.38, 0.33]) {
    ctx.beginPath()
    ctx.moveTo(L * x, -H * 0.29)
    ctx.quadraticCurveTo(L * x * 0.88, 0, L * x, H * 0.29)
    ctx.stroke()
  }
  if (big) {
    // two small hollows either side of the ridge
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.ellipse(-L * 0.17, side * H * 0.17, L * 0.05, H * 0.035, side * 0.3, 0, TAU)
      ctx.fillStyle = css(mix(pal.earth, pal.ink, 0.45), 0.85)
      ctx.fill()
    }
  }
  // the ridge
  part([[-L * 0.28, 0], [-L * 0.1, -H * 0.08], [L * 0.2, -H * 0.1], [L * 0.46, -H * 0.06], [L * 0.6, 0], [L * 0.46, H * 0.06], [L * 0.2, H * 0.1], [-L * 0.1, H * 0.08]], 0.75 + top * 0.4, 0.62 - top * 0.4)
}

// One bone on its own, for one job.
function longbone(ctx, o) {
  const { w, h, pal, line, rnd } = o
  const L = w / 2
  const H = h / 2
  const lit = (nx, ny) => (nx * Math.cos(o.a) - ny * Math.sin(o.a)) * LIGHT[0] + (nx * Math.sin(o.a) + ny * Math.cos(o.a)) * LIGHT[1]
  const shape = [
    [-L * 0.99, -H * 0.3], [-L * 0.97, -H * 0.86], [-L * 0.86, -H * 0.98], [-L * 0.74, -H * 0.72], [-L * 0.6, -H * 0.42], [-L * 0.3, -H * 0.33], [L * 0.2, -H * 0.36], [L * 0.56, -H * 0.5],
    [L * 0.76, -H * 0.9], [L * 0.92, -H * 0.96], [L * 1.0, -H * 0.55], [L * 0.93, -H * 0.06], [L * 1.0, H * 0.4], [L * 0.94, H * 0.88], [L * 0.8, H * 0.92], [L * 0.62, H * 0.5],
    [L * 0.25, H * 0.32], [-L * 0.25, H * 0.36], [-L * 0.58, H * 0.44], [-L * 0.74, H * 0.7], [-L * 0.88, H * 0.8], [-L * 0.98, H * 0.5], [-L * 0.92, H * 0.1],
  ]
  blob(ctx, shape)
  const g = ctx.createLinearGradient(0, -H, 0, H)
  const f = lit(0, -1)
  ;[0.62 + f * 0.4, 0.74 + f * 0.32, 0.92, 0.7 - f * 0.34, 0.5 - f * 0.5].forEach((v, i) => g.addColorStop([0, 0.32, 0.47, 0.68, 1][i], tone(pal, v)))
  ctx.fillStyle = g
  ctx.fill()
  speckle(ctx, pal, rnd, 150, w, h * 0.9, Math.max(0.6, h * 0.008))
  blob(ctx, shape)
  inkLine(ctx, pal, line * 1.1, 0.88)
  ctx.stroke()
  ctx.save()
  ctx.clip()
  // hollows and cracks
  for (const [x, y, r, v] of [[-L * 0.86, H * 0.12, H * 0.3, 0.42], [L * 0.86, -H * 0.02, H * 0.26, 0.42]]) {
    const q = ctx.createRadialGradient(x, y, 0, x, y, r)
    q.addColorStop(0, css(mix(pal.earth, pal.ink, 0.3), v))
    q.addColorStop(1, css(pal.earth, 0))
    ctx.fillStyle = q
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  inkLine(ctx, pal, line * 0.6, 0.45)
  for (let i = 0; i < 13; i++) {
    let x = (rnd() - 0.5) * L * 1.3
    let y = (rnd() - 0.5) * H * 0.55
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let k = 0; k < 4; k++) ctx.lineTo((x += L * (0.03 + rnd() * 0.07)), (y += (rnd() - 0.5) * H * 0.07))
    ctx.stroke()
  }
  for (const x of [-0.7, 0.68]) {
    ctx.beginPath()
    ctx.moveTo(L * x, -H * 0.62)
    ctx.quadraticCurveTo(L * x * 1.12, 0, L * x, H * 0.56)
    ctx.stroke()
  }
  ctx.restore()
}

// Three toes and a heel, pressed into the ground: dark inside, with a pale rim where the mud rose.
function footprint(ctx, o) {
  const { w, pal, line, rnd } = o
  const toe = (x, y, a, len, wide) => {
    const at = (u, v) => [x + Math.sin(a) * u - Math.cos(a) * v, y - Math.cos(a) * u - Math.sin(a) * v]
    return [at(0, -wide * 0.7), at(len * 0.3, -wide * 1.02), at(len * 0.46, -wide * 0.82), at(len * 0.66, -wide * 0.95), at(len * 0.86, -wide * 0.4), at(len * 1.08, 0), at(len * 0.86, wide * 0.5), at(len * 0.66, wide * 0.92), at(len * 0.46, wide * 0.8), at(len * 0.3, wide), at(0, wide * 0.7), at(-wide * 0.3, 0)]
  }
  const pads = [toe(-0.05, 0.24, -0.88, 0.5, 0.092), toe(0.06, 0.24, 0.8, 0.47, 0.088), toe(0, 0.22, -0.03, 0.68, 0.104), [[-0.12, 0.16], [-0.15, 0.28], [-0.07, 0.42], [0.08, 0.4], [0.15, 0.27], [0.12, 0.15], [0, 0.1]]].map((p) =>
    p.map(([x, y]) => [x * w * (o.flip ? -1 : 1), (y + 0.02) * w])
  )
  const each = (fn) => pads.forEach((p) => (blob(ctx, p), fn(p)))
  // the raised rim
  ctx.lineJoin = 'round'
  each(() => {
    ctx.strokeStyle = css(mix(pal.earth, pal.ink, 0.3), 0.5)
    ctx.lineWidth = w * 0.085
    ctx.stroke()
  })
  each(() => {
    ctx.strokeStyle = tone(pal, 0.42)
    ctx.lineWidth = w * 0.07
    ctx.stroke()
  })
  const [c, s] = [Math.cos(-o.a), Math.sin(-o.a)]
  const toward = [LIGHT[0] * c - LIGHT[1] * s, LIGHT[0] * s + LIGHT[1] * c]
  // each edge of the rim is lit on its upper left side
  ctx.save()
  ctx.translate(toward[0] * w * 0.012, toward[1] * w * 0.012)
  for (const [width, v] of [[0.046, 0.68], [0.026, 0.95]])
    each(() => {
      ctx.strokeStyle = tone(pal, v)
      ctx.lineWidth = w * width
      ctx.stroke()
    })
  ctx.restore()
  each(() => {
    ctx.fillStyle = css(mix(pal.earth, pal.ink, 0.72))
    ctx.fill()
  })
  // the floor of the print, step by step out of the shade of the near wall
  for (const [k, deep] of [[0.03, 0.5], [0.055, 0.32], [0.085, 0.14], [0.125, -0.12]])
    for (const p of pads) {
      ctx.save()
      blob(ctx, p)
      ctx.clip()
      ctx.translate(-toward[0] * w * k, -toward[1] * w * k)
      blob(ctx, p)
      ctx.fillStyle = css(deep > 0 ? mix(pal.earth, pal.ink, deep) : mix(pal.earth, pal.bone, -deep))
      ctx.fill()
      ctx.restore()
    }
  // cracks where the mud dried
  inkLine(ctx, pal, line * 0.6, 0.45)
  for (let i = 0; i < 5; i++) {
    const a = rnd() * TAU
    let [x, y] = [Math.cos(a) * w * 0.4, Math.sin(a) * w * 0.4]
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let k = 0; k < 3; k++) ctx.lineTo((x += Math.cos(a + rnd() - 0.5) * w * 0.05), (y += Math.sin(a + rnd() - 0.5) * w * 0.05))
    ctx.stroke()
  }
}

const KINDS = {
  coil: (c, o) => coil(c, o, { turns: 3, grow: 2.6, ribs: 0, open: 0.62 }),
  ribbed: (c, o) => coil(c, o, { turns: o.w > 60 ? 4 : 2.6, grow: 1.95, ribs: o.w > 60 ? 24 : 13 }),
  turret,
  cockle,
  limpet,
  frond,
  leaf,
  vertebra,
  longbone,
  footprint,
}

// p: where it lies { x, y, a, w, h, flip }. find: what it is.
export function drawFind(ctx, find, p, pal) {
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(p.a)
  const line = Math.max(0.7, Math.min(1.9, p.h * 0.011 + 0.45))
  KINDS[find.kind](ctx, { ...p, pal, line, ribs: find.ribs, rnd: dice(`${find.kind} ${find.title} ${find.n}`) })
  ctx.restore()
}
