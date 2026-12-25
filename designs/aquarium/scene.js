// Everything in the tank that does not swim: where the rocks, plants, starfish and the crab go, and the two pictures
// (water with far boulders, sand with rocks) that are painted once and kept until the window changes size.
import { clamp, dice, mix } from './shapes'

export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const css = (c, a = 1) => (a < 1 ? `rgba(${c.map(Math.round).join(',')},${a})` : `rgb(${c.map(Math.round).join(',')})`)
export const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t))

// w, h: the glass. sign: the placard's place on it, when it stands in front of the water. flip: right to left.
export function layout({ w, h, sign, flip, counts }) {
  const X = (x) => (flip ? w - x : x)
  const signLeft = sign ? (flip ? w - sign.x - sign.w : sign.x) : 0
  const ref = clamp(Math.min(w, h * 1.3), 320, 1500)
  const sandH = clamp(h * 0.16, 52, 150)
  const floor = h - sandH
  const left = sign ? signLeft + sign.w + 8 : 0
  const ow = w - left
  const crowd = counts.swim > 9 ? 0.88 : counts.swim < 3 ? 1.3 : 1
  const fish = (42 + ref * 0.052) * crowd
  const ray = (44 + ref * 0.074) * crowd
  const sandAt = (x) => floor + Math.sin((x / w) * 5 + 0.6) * sandH * 0.1 + Math.sin((x / w) * 13) * sandH * 0.035

  const aw = clamp(ow * 0.38, 120, 330)
  const rocks = [
    { x: left + ow * 0.8, y: floor + sandH * 0.3, w: aw, h: aw * 0.62, seed: 5 },
    { x: left + ow * 0.8 - aw * 0.66, y: floor + sandH * 0.42, w: aw * 0.5, h: aw * 0.29, seed: 12 },
    { x: left + ow * (sign ? 0.3 : 0.36), y: floor + sandH * 0.52, w: aw * 0.4, h: aw * 0.25, seed: 23 },
  ].map((r) => ({ ...r, x: X(r.x) }))
  const far = (sign
    ? [[0.09, 0.4, 0.56, 3], [0.33, 0.22, 0.2, 8], [0.7, 0.34, 0.27, 9], [0.97, 0.2, 0.42, 14]]
    : [[0.04, 0.5, 0.34, 3], [0.58, 0.5, 0.16, 9], [1.0, 0.42, 0.42, 14]]
  ).map(([x, ww, hh, seed]) => ({ x: X(x * w), y: floor + sandH * 0.2, w: ww * w, h: hh * h, seed }))

  const starR = clamp(w * 0.024, 17, 31)
  const on = (r, dx, up) => ({ x: r.x + (flip ? -dx : dx) * r.w, y: r.y - up * r.h })
  const starSpots = [
    on(rocks[0], -0.05, 0.6), on(rocks[1], -0.04, 0.5), on(rocks[0], 0.26, 0.36), on(rocks[2], 0, 0.5), on(rocks[0], -0.3, 0.27),
    { x: X(left + ow * 0.46), y: floor + sandH * 0.72 }, { x: X(left + ow * 0.93), y: floor + sandH * 0.7 },
  ].slice(0, w < 620 ? 4 : 7)

  const n = counts.skills
  const tall = clamp(h * 0.42, 110, 460)
  const plants = Array.from({ length: n }, (_, i) => {
    const x = left + ow * (n === 1 ? 0.5 : 0.17 + 0.78 * (i / (n - 1)))
    const clear = rocks.every((r) => Math.abs(r.x - X(x)) > r.w * 0.62)
    const front = clear && i % 2 === 1
    return { x: X(x), y: front ? floor + sandH * 0.5 : sandAt(X(x)) + sandH * 0.06, front, tall }
  })
  return { w, h, X, flip, sign, ref, sandH, floor, left, ow, fish, ray, rocks, far, sandAt, starR, starSpots, plants, tall, crab: { x: left + ow * (sign ? 0.09 : 0.13), y: floor + sandH * 0.62, k: clamp(0.5 + ref * 0.00042, 0.6, 1.05) } }
}

function boulder(ctx, r, k = 1, dx = 0, dy = 0) {
  const roll = dice(r.seed)
  const bumps = Array.from({ length: 4 }, () => [roll() * 6, 0.02 + roll() * 0.045])
  ctx.beginPath()
  for (let i = 0; i <= 40; i++) {
    const a = Math.PI - (i / 40) * Math.PI
    const swell = 1 + bumps.reduce((s, [p, m], j) => s + Math.sin(a * (j + 1.6) + p) * m, 0)
    const x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.9 * (r.w / 2) * swell * k + r.x + dx
    const y = r.y - Math.sin(a) ** 0.86 * r.h * swell * k + dy
    if (i) ctx.lineTo(x, y)
    else ctx.moveTo(x, y)
  }
  ctx.closePath()
}

export function paintBack(ctx, L, C) {
  const { w, h, floor, sandH } = L
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, css(blend(C.surface, [255, 255, 255], 0.12)))
  g.addColorStop(0.1, css(C.surface))
  g.addColorStop(0.5, css(blend(C.surface, C.deep, 0.62)))
  g.addColorStop(0.86, css(C.deep))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  // boulders far back, only a little darker than the water they stand in
  L.far.forEach((r, i) => {
    const top = clamp((r.y - r.h) / h)
    const water = blend(C.surface, C.deep, clamp(top * 1.25 + 0.12))
    const f = ctx.createLinearGradient(0, r.y - r.h, 0, floor)
    f.addColorStop(0, css(blend(water, C.deep, 0.32 + (i % 2) * 0.1)))
    f.addColorStop(1, css(blend(C.deep, C.surface, 0.1)))
    ctx.fillStyle = f
    boulder(ctx, r)
    ctx.fill()
  })
  // the sand runs back into the haze
  const d = ctx.createLinearGradient(0, floor - sandH * 0.4, 0, floor + sandH * 0.4)
  d.addColorStop(0, css(blend(C.sand, C.deep, 0.62)))
  d.addColorStop(1, css(blend(C.sand, C.deep, 0.34)))
  ctx.fillStyle = d
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (let x = 0; x <= w + 12; x += 12) ctx.lineTo(x, floor - sandH * 0.24 + Math.sin((x / w) * 7 + 2) * sandH * 0.07)
  ctx.lineTo(w, h)
  ctx.fill()
}

export function paintFront(ctx, L, C) {
  const { w, h, floor, sandH, sandAt } = L
  const roll = dice(77)
  const g = ctx.createLinearGradient(0, floor - sandH * 0.1, 0, h)
  g.addColorStop(0, css(blend(C.sand, C.deep, 0.24)))
  g.addColorStop(0.45, css(C.sand))
  g.addColorStop(1, css(blend(C.sand, C.deep, 0.1)))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, sandAt(x))
  ctx.lineTo(w, h)
  ctx.fill()
  // ripples and grains
  ctx.lineWidth = 1.5
  ctx.lineCap = 'round'
  ctx.strokeStyle = css(blend(C.sand, C.deep, 0.24), 0.55)
  for (let i = 0; i < w / 34; i++) {
    const x = roll() * w, y = floor + sandH * (0.28 + roll() * 0.66), l = 18 + roll() * 46
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + l / 2, y - 4 - roll() * 4, x + l, y + 1)
    ctx.stroke()
  }
  for (let i = 0; i < w / 9; i++) {
    const x = roll() * w, y = sandAt(x) + 6 + roll() * (sandH - 10)
    ctx.fillStyle = css(roll() > 0.5 ? blend(C.sand, C.deep, 0.34) : blend(C.sand, [255, 255, 255], 0.6), 0.7)
    ctx.beginPath()
    ctx.arc(x, y, 0.8 + roll() * 1.2, 0, 7)
    ctx.fill()
  }
  const body = blend(C.deep, C.surface, 0.2)
  for (const r of L.rocks) {
    ctx.fillStyle = css(blend(C.sand, C.deep, 0.42), 0.75)
    ctx.beginPath()
    ctx.ellipse(r.x + r.w * 0.04, r.y, r.w * 0.6, sandH * 0.09, 0, 0, 7)
    ctx.fill()
    ctx.fillStyle = css(blend(body, C.ink, 0.25))
    boulder(ctx, r)
    ctx.fill()
    // the lit side, one flat tone
    ctx.save()
    boulder(ctx, r)
    ctx.clip()
    const lit = (x, y, rx, ry, tone) => {
      ctx.fillStyle = css(tone)
      ctx.beginPath()
      ctx.ellipse(r.x + x * r.w, r.y - y * r.h, rx * r.w, ry * r.h, -0.2, 0, 7)
      ctx.fill()
    }
    lit(-0.13, 0.4, 0.5, 0.62, blend(body, C.surface, 0.24))
    lit(-0.17, 0.82, 0.36, 0.38, blend(body, C.surface, 0.5))
    ctx.fillStyle = css(blend(body, C.ink, 0.3), 0.55)
    for (let i = 0; i < 9; i++) {
      ctx.beginPath()
      ctx.ellipse(r.x + (roll() - 0.45) * r.w * 0.8, r.y - roll() * r.h * 0.7, 2 + roll() * r.w * 0.018, 1.5 + roll() * r.w * 0.01, 0, 0, 7)
      ctx.fill()
    }
    ctx.restore()
    // sand gathered at the foot
    ctx.fillStyle = css(blend(C.sand, C.deep, 0.05))
    ctx.beginPath()
    ctx.moveTo(r.x - r.w * 0.62, r.y + 4)
    for (let i = 0; i <= 40; i++) {
      const u = i / 40
      ctx.lineTo(r.x + (u - 0.5) * r.w * 1.24, r.y + 4 - Math.sin(Math.PI * u) ** 0.5 * r.h * 0.05 * (1.5 + Math.sin(u * 13 + r.seed)))
    }
    ctx.quadraticCurveTo(r.x, r.y + sandH * 0.15, r.x - r.w * 0.62, r.y + 4)
    ctx.fill()
  }
}
