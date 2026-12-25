// Paints one living thing at a time. Flat colour, two for each animal, and one eye that can be seen.
import { css, blend } from './scene'
import { clamp, CRAB, dice, FISH, fishAt, LEAVES, MARKINGS, NOSE, onRay, RAY_MARKS, rayAt, starAt, stem, TAILS } from './shapes'

const cache = {}
const shape = (d) => (cache[d] ||= new Path2D(d))
const trace = (ctx, pts) => {
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
  ctx.closePath()
}
const dot = (ctx, x, y, r, ry = r) => {
  ctx.beginPath()
  ctx.ellipse(x, y, r, ry, 0, 0, 7)
  ctx.fill()
}

function markFish(ctx, kind, seed) {
  const roll = dice(seed)
  const band = (x, w, bow = 0.07) => {
    ctx.beginPath()
    ctx.moveTo(x, -0.7)
    ctx.quadraticCurveTo(x + bow, 0, x, 0.7)
    ctx.lineTo(x - w, 0.7)
    ctx.quadraticCurveTo(x - w + bow, 0, x - w, -0.7)
    ctx.fill()
  }
  if (kind === 'bars') [0.2, -0.02, -0.24].forEach((x) => band(x, 0.085))
  if (kind === 'rear') band(-0.1, 0.7, 0.12)
  if (kind === 'mask') band(0.36, 0.1), band(-0.36, 0.07)
  if (kind === 'belt') {
    ctx.beginPath()
    ctx.moveTo(0.5, -0.02)
    ctx.quadraticCurveTo(0, -0.07, -0.6, -0.025)
    ctx.lineTo(-0.6, 0.03)
    ctx.quadraticCurveTo(0, 0.045, 0.5, 0.02)
    ctx.fill()
  }
  if (kind === 'back' || kind === 'belly') {
    const s = kind === 'back' ? -1 : 1
    ctx.beginPath()
    ctx.moveTo(0.6, s * 0.06)
    ctx.quadraticCurveTo(0.05, s * 0.02, -0.6, s * 0.015)
    ctx.lineTo(-0.6, s)
    ctx.lineTo(0.6, s)
    ctx.fill()
  }
  if (kind === 'dots') for (let i = 0; i < 13; i++) dot(ctx, 0.17 - ((i * 0.618) % 1) * 0.62, -0.26 + ((i * 0.37 + roll() * 0.1) % 1) * 0.5, 0.022 + roll() * 0.018)
  if (kind === 'chevrons') {
    for (const x of [0.16, -0.04, -0.24]) {
      ctx.beginPath()
      ctx.moveTo(x - 0.16, -0.5)
      ctx.lineTo(x + 0.02, 0)
      ctx.lineTo(x - 0.16, 0.5)
      ctx.lineTo(x - 0.23, 0.5)
      ctx.lineTo(x - 0.05, 0)
      ctx.lineTo(x - 0.23, -0.5)
      ctx.fill()
    }
  }
}

// a: { x, y, size, face (-1..1), pitch, phase, bend, haze, alpha }, look: { shape, mark, pair, seed }
export function fish(ctx, a, look, C) {
  const f = FISH[look.shape]
  const p = fishAt(f, a.phase, a.bend)
  const main = css(blend(look.pair[0], C.haze, a.haze))
  const second = css(blend(look.pair[1], C.haze, a.haze))
  const turn = Math.sign(a.face || 1) * Math.max(0.14, Math.abs(a.face))
  ctx.save()
  ctx.globalAlpha = a.alpha
  ctx.translate(a.x, a.y)
  ctx.rotate(a.pitch * a.face)
  ctx.scale(turn * a.size, a.size)
  ctx.fillStyle = second
  ctx.save()
  ctx.translate(p.tail.x, p.tail.y)
  ctx.rotate(-p.tail.turn)
  ctx.scale(0.8 + 0.2 * Math.cos(a.phase - 3.2), 1)
  ctx.fill(shape(TAILS[f.tail]))
  ctx.restore()
  trace(ctx, p.dorsal)
  ctx.fill()
  trace(ctx, p.anal)
  ctx.fill()
  ctx.fillStyle = main
  trace(ctx, p.body)
  ctx.fill()
  ctx.save()
  ctx.clip()
  ctx.fillStyle = second
  markFish(ctx, MARKINGS[look.mark], look.seed)
  ctx.restore()
  // the near fin rows
  ctx.save()
  ctx.translate(NOSE - 0.36, 0.05)
  ctx.rotate(0.35 + Math.sin(a.phase * 0.6) * 0.4)
  ctx.fillStyle = look.finMain ? main : second
  ctx.beginPath()
  ctx.moveTo(0.02, -0.02)
  ctx.quadraticCurveTo(-0.1, -0.06, -0.18, 0.02)
  ctx.quadraticCurveTo(-0.12, 0.09, 0.01, 0.045)
  ctx.fill()
  ctx.restore()
  const [ex, ey] = p.eye
  ctx.fillStyle = css(blend(C.placard, C.haze, a.haze))
  dot(ctx, ex, ey, 0.047)
  ctx.fillStyle = css(blend(C.ink, C.haze, a.haze))
  dot(ctx, ex + 0.006, ey, 0.027)
  ctx.restore()
}

export function ray(ctx, a, look, C) {
  const p = rayAt(look.shape, a.phase, a.bend)
  const at = onRay(a.phase, a.bend)
  const main = blend(look.pair[0], C.haze, a.haze)
  const second = css(blend(look.pair[1], C.haze, a.haze))
  const roll = dice(look.seed)
  const turn = Math.sign(a.face || 1) * Math.max(0.16, Math.abs(a.face))
  ctx.save()
  ctx.globalAlpha = a.alpha
  ctx.translate(a.x, a.y)
  ctx.rotate(a.pitch * a.face)
  ctx.scale(turn * a.size, a.size)
  const wing = (side, tone) => {
    const pts = side < 0 ? p.far : p.near
    ctx.fillStyle = css(tone)
    trace(ctx, pts)
    ctx.fill()
    ctx.save()
    ctx.clip()
    ctx.fillStyle = second
    ctx.strokeStyle = second
    if (RAY_MARKS[look.mark] === 'edge') {
      const n = pts.length
      const back = pts.slice(Math.floor(n * 0.42))
      ctx.lineWidth = 0.11
      ctx.lineJoin = 'round'
      ctx.beginPath()
      back.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
      ctx.stroke()
    } else if (RAY_MARKS[look.mark] !== 'saddle') {
      for (let i = 0; i < 9; i++) {
        // three rows of three, a little out of line
        const out = 0.2 + Math.floor(i / 3) * 0.23 + roll() * 0.08
        const [x, y] = at((((i % 3) - 1) * 0.24 + (roll() - 0.5) * 0.08) * (1.15 - out), out, side)
        const r = 0.026 + roll() * 0.024
        if (RAY_MARKS[look.mark] === 'spots') dot(ctx, x, y, r, r * 0.6)
        else {
          ctx.lineWidth = 0.018
          ctx.beginPath()
          ctx.ellipse(x, y, r * 1.5, r * 0.85, 0, 0, 7)
          ctx.stroke()
        }
      }
    } else {
      ctx.beginPath()
      ctx.moveTo(0.16, 0)
      ctx.quadraticCurveTo(0, side * 0.2, -0.2, side * 0.28)
      ctx.quadraticCurveTo(-0.24, side * 0.1, -0.4, 0)
      ctx.fill()
    }
    ctx.restore()
  }
  ctx.fillStyle = css(main)
  trace(ctx, p.tail)
  ctx.fill()
  if (look.shape === 2) {
    for (const s of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(0.34, s * 0.12)
      ctx.quadraticCurveTo(0.5, s * 0.14, 0.62, s * 0.07)
      ctx.quadraticCurveTo(0.55, s * 0.03, 0.36, s * 0.03)
      ctx.fill()
    }
  }
  wing(-1, blend(main, C.deepest, 0.2))
  wing(1, main)
  // the back rises between the wings
  ctx.fillStyle = css(blend(main, C.placard, 0.09))
  ctx.beginPath()
  ctx.moveTo(look.shape === 2 ? 0.42 : 0.56, 0)
  ctx.quadraticCurveTo(0.3, -0.15, -0.04, -0.09)
  ctx.quadraticCurveTo(-0.3, -0.05, -0.52, 0)
  ctx.quadraticCurveTo(-0.2, 0.05, 0.06, 0.065)
  ctx.quadraticCurveTo(0.34, 0.08, look.shape === 2 ? 0.42 : 0.56, 0)
  ctx.fill()
  const ex = look.shape === 2 ? 0.3 : 0.36
  ctx.fillStyle = css(blend(C.placard, C.haze, a.haze))
  dot(ctx, ex, -0.075, 0.036)
  dot(ctx, ex - 0.015, 0.06, 0.04)
  ctx.fillStyle = css(blend(C.ink, C.haze, a.haze))
  dot(ctx, ex + 0.008, -0.075, 0.02)
  dot(ctx, ex - 0.007, 0.06, 0.023)
  ctx.restore()
}

export function starfish(ctx, a, look, C) {
  const [main, second] = look.pair
  ctx.save()
  ctx.translate(a.x, a.y)
  ctx.scale(a.size, a.size * 0.9)
  ctx.fillStyle = css(C.ink, 0.28)
  ctx.save()
  ctx.translate(0.05, 0.1)
  const pts = starAt(a.turn, a.wiggle, a.phase)
  trace(ctx, pts)
  ctx.fill()
  ctx.restore()
  ctx.fillStyle = css(main)
  trace(ctx, pts)
  ctx.fill()
  ctx.fillStyle = css(second)
  dot(ctx, 0, 0, 0.09)
  for (let arm = 0; arm < 5; arm++) {
    for (let i = 1; i < 5; i++) {
      const r = i * 0.185
      const b = (arm / 5) * Math.PI * 2 + a.turn - Math.PI / 2 + a.wiggle * r * r * Math.sin(a.phase + arm * 1.9)
      dot(ctx, Math.cos(b) * r, Math.sin(b) * r, 0.062 - i * 0.009)
    }
  }
  ctx.restore()
}

export function crab(ctx, a, C) {
  const { coral } = C
  const dark = blend(coral, C.ink, 0.3)
  ctx.save()
  ctx.translate(a.x, a.y)
  ctx.fillStyle = css(C.ink, 0.2)
  dot(ctx, 2, 1, 56 * a.k, 6 * a.k)
  ctx.scale(a.k * a.face, a.k)
  const bob = Math.sin(a.step * 2) * 1.2
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.lineWidth = 5
  CRAB.legs.forEach(([x0, y0, x1, y1, x2, y2], i) => {
    const s = Math.sin(a.step + i * 2.1)
    ctx.strokeStyle = css(i === 1 ? dark : coral)
    ctx.beginPath()
    ctx.moveTo(x0, y0 + bob)
    ctx.lineTo(x1 + s * 2, y1 + bob)
    ctx.lineTo(x2 + s * 5, y2 - Math.max(0, Math.cos(a.step + i * 2.1)) * 4 * a.moving)
    ctx.stroke()
  })
  ctx.translate(0, bob)
  const out = a.up // how far it has come out to look
  ctx.save()
  ctx.translate(out * 5, -out * 3)
  ctx.lineWidth = 2.6
  ctx.strokeStyle = css(coral)
  for (const [x, y, dx] of [[44, -28, 3], [52, -26, 9]]) {
    const ex = x + dx + Math.sin(a.phase * 0.7 + x) * 1.6, ey = y - 15 - out * 10
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(ex, ey)
    ctx.stroke()
    ctx.fillStyle = css(C.placard)
    dot(ctx, ex, ey - 2, 5)
    ctx.fillStyle = css(C.ink)
    dot(ctx, ex + 1.2, ey - 2, 2.7)
  }
  ctx.fillStyle = css(coral)
  ctx.fill(shape(CRAB.head))
  ctx.translate(46, -15)
  ctx.rotate(-out * (0.85 + Math.sin(a.phase * 2.4) * 0.22))
  ctx.fillStyle = css(blend(coral, C.placard, 0.12))
  ctx.fill(shape(CRAB.claw))
  ctx.restore()
  ctx.fillStyle = css(blend(C.sand, C.placard, 0.4))
  ctx.fill(shape(CRAB.spire))
  ctx.fill(shape(CRAB.shell))
  ctx.save()
  const whole = new Path2D()
  whole.addPath(shape(CRAB.spire))
  whole.addPath(shape(CRAB.shell))
  ctx.clip(whole)
  ctx.fillStyle = css(blend(coral, C.ink, 0.45))
  CRAB.stripes.forEach((d) => ctx.fill(shape(d)))
  ctx.restore()
  ctx.restore()
}

// a: { x, y, tall, t, wake (0..1, how much it answers), lit (-1 or a frond) }
export function plant(ctx, a, look, C) {
  const kind = LEAVES[look.shape]
  const n = look.fronds
  for (let i = 0; i < n; i++) {
    const k = n === 1 ? 0 : (i / (n - 1)) * 2 - 1
    const roll = dice(look.seed + i * 97)
    const tall = a.tall * (1 - 0.3 * k * k) * (0.86 + roll() * 0.2)
    const sway = Math.sin((a.t / 6) * Math.PI * 2 + look.phase + i * 0.35) * 0.07 + 0.05
    const pts = stem(k * (0.24 + 0.12 * a.wake) * Math.min(1, 0.5 + n * 0.12) + (roll() - 0.5) * 0.1, sway).map(([x, y]) => [a.x + k * Math.min(4 * n, 26) + x * tall, a.y + y * tall])
    const chosen = a.lit === i
    const other = a.lit >= 0 && !chosen
    const lift = other ? 0 : a.wake
    const main = chosen ? C.coral : blend(look.pair[i % 2], C.haze, a.haze * (1 - lift))
    const second = chosen ? blend(C.coral, C.placard, 0.5) : blend(blend(look.pair[1 - (i % 2)], C.haze, a.haze * (1 - lift)), C.placard, lift * 0.35)
    frond(ctx, kind, pts, tall, css(main), css(second))
  }
}

function frond(ctx, kind, pts, tall, main, second) {
  const at = (u) => {
    const p = clamp(u) * (pts.length - 1)
    const i = Math.min(pts.length - 2, Math.floor(p))
    const f = p - i
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]
    return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, Math.atan2(y1 - y0, x1 - x0)]
  }
  const line = (w, to = 1) => {
    ctx.lineWidth = w
    ctx.beginPath()
    for (let i = 0; i <= 14; i++) {
      const [x, y] = at((i / 14) * to)
      if (i) ctx.lineTo(x, y)
      else ctx.moveTo(x, y)
    }
    ctx.stroke()
  }
  // a leaf that leaves the stem at u, l long and w wide, at an angle to it
  const leaf = (u, l, w, angle, tip = 0.5) => {
    const [x, y, a] = at(u)
    const c = Math.cos(a + angle), s = Math.sin(a + angle)
    const P = (d, o) => [x + c * d - s * o, y + s * d + c * o]
    const [tx, ty] = P(l, 0), [ax, ay] = P(l * tip, -w), [bx, by] = P(l * tip, w)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(ax, ay, tx, ty)
    ctx.quadraticCurveTo(bx, by, x, y)
    ctx.fill()
  }
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.fillStyle = main
  ctx.strokeStyle = main
  const W = Math.max(2, tall * 0.011)
  if (kind === 'strap') {
    const l = [], r = []
    for (let i = 0; i <= 22; i++) {
      const u = i / 22
      const [x, y, a] = at(u)
      const wide = tall * 0.052 * Math.sin(Math.PI * (0.12 + 0.88 * u) ** 0.8) ** 0.7
      const ruffle = 1 + Math.sin(u * 26) * 0.13
      l.push([x - Math.sin(a) * wide * ruffle, y + Math.cos(a) * wide * ruffle])
      r.push([x + Math.sin(a) * wide * (2 - ruffle), y - Math.cos(a) * wide * (2 - ruffle)])
    }
    trace(ctx, [...l, ...r.reverse()])
    ctx.fill()
    ctx.strokeStyle = second
    line(W * 0.7, 0.93)
    return
  }
  if (kind === 'branch') {
    line(W * 1.8, 0.95)
    for (let i = 0; i < 7; i++) {
      const u = 0.26 + i * 0.1
      const side = i % 2 ? 1 : -1
      const [x, y, a] = at(u)
      const l = tall * 0.24 * (1.12 - u)
      const b = a + side * 0.62
      const mx = x + Math.cos(b) * l * 0.55, my = y + Math.sin(b) * l * 0.55
      ctx.lineWidth = W * 1.35
      for (const f of [-0.3, 0.42]) {
        const ex = mx + Math.cos(b - side * f) * l * 0.62, ey = my + Math.sin(b - side * f) * l * 0.62
        ctx.strokeStyle = main
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.quadraticCurveTo(mx, my, ex, ey)
        ctx.stroke()
        ctx.fillStyle = second
        dot(ctx, ex, ey, W * 1.35)
      }
    }
    const [x, y] = at(0.96)
    dot(ctx, x, y, W * 1.5)
    return
  }
  line(W)
  if (kind === 'paddle') {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? second : main
      leaf(0.2 + i * 0.1, tall * 0.17 * (1.1 - i * 0.055), tall * 0.075, (i % 2 ? 1 : -1) * 0.95)
    }
    ctx.fillStyle = main
    leaf(0.96, tall * 0.11, tall * 0.05, 0)
  } else if (kind === 'feather') {
    for (let i = 0; i < 17; i++) {
      const u = 0.12 + i * 0.052
      const l = tall * 0.16 * Math.sin(Math.PI * (0.16 + u * 0.78))
      ctx.fillStyle = i % 3 === 2 ? second : main
      leaf(u, l, tall * 0.014, 0.85)
      leaf(u, l, tall * 0.014, -0.85)
    }
  } else if (kind === 'bead') {
    for (let i = 0; i < 9; i++) {
      const [x, y, a] = at(0.16 + i * 0.1)
      const r = tall * (0.036 - i * 0.0024)
      const s = i % 2 ? 1 : -1
      const bx = x + Math.cos(a + s * 1.3) * r * 1.9, by = y + Math.sin(a + s * 1.3) * r * 1.9
      ctx.lineWidth = W * 0.8
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(bx, by)
      ctx.stroke()
      ctx.fillStyle = i % 2 ? second : main
      dot(ctx, bx, by, r)
      ctx.fillStyle = second
      dot(ctx, x, y, W * 0.9)
    }
  } else {
    for (let i = 0; i < 9; i++) {
      const u = 0.1 + i * 0.1
      ctx.fillStyle = i % 2 ? second : main
      leaf(u, tall * 0.23 * (1.08 - u * 0.5), tall * 0.026, (i % 2 ? 1 : -1) * 0.44, 0.35)
    }
    ctx.fillStyle = main
    leaf(0.9, tall * 0.16, tall * 0.022, 0, 0.35)
  }
}
