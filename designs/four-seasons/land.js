// The hill, the woods and the grass. Every shape is traced with a pen, which is either a canvas
// or the small recorder below that writes the same shape as SVG for the page without scripts.
import { random } from './tree'

const r0 = (n) => Math.round(n)

export class Pen {
  d = ''
  moveTo(x, y) {
    this.d += `M${r0(x)} ${r0(y)}`
  }
  lineTo(x, y) {
    this.d += `L${r0(x)} ${r0(y)}`
  }
  quadraticCurveTo(a, b, x, y) {
    this.d += `Q${r0(a)} ${r0(b)} ${r0(x)} ${r0(y)}`
  }
  closePath() {
    this.d += 'Z'
  }
}
export const written = (trace, ...rest) => {
  const pen = new Pen()
  trace(pen, ...rest)
  return pen.d
}

// The world: how much of it is ever drawn. The tree stands at 0,0.
export const WORLD = { x: -1900, y: -760, w: 2900, h: 1180 }
const RIGHT = WORLD.x + WORLD.w
const DEEP = 420

// the crest of the hill
export const hillY = (x) => ((x < 0 ? 0.00022 : 0.00026) * x * x) / (1 + Math.abs(x) / 700)

export function hill(pen, lift = 0, from = WORLD.x, to = RIGHT) {
  pen.moveTo(from, DEEP)
  for (let x = from; x <= to; x += 50) pen.lineTo(x, hillY(x) - lift)
  pen.lineTo(to, hillY(to) - lift)
  pen.lineTo(to, DEEP)
  pen.closePath()
}
// a nearer fold of the same hill, a tone darker
export function fold(pen) {
  pen.moveTo(WORLD.x, DEEP)
  pen.lineTo(WORLD.x, 250)
  pen.quadraticCurveTo(-1000, 80, -420, 104)
  pen.quadraticCurveTo(-160, 112, 80, 72)
  pen.quadraticCurveTo(420, 20, RIGHT, 130)
  pen.lineTo(RIGHT, DEEP)
  pen.closePath()
}

// the far hill, with one house on its shoulder
export function ridge(pen) {
  pen.moveTo(WORLD.x, 200)
  pen.lineTo(WORLD.x, -30)
  pen.quadraticCurveTo(-1300, -84, -960, -62)
  pen.quadraticCurveTo(-760, -52, -560, -100)
  pen.quadraticCurveTo(-380, -146, -210, -124)
  pen.quadraticCurveTo(-40, -100, 130, -60)
  pen.quadraticCurveTo(330, -112, 560, -96)
  pen.quadraticCurveTo(760, -80, RIGHT, -50)
  pen.lineTo(RIGHT, 200)
  pen.closePath()
}
export const HOUSE = { x: -196, y: -120 }

// the far woods: one scalloped band, or the band behind it
const rows = [0, 1].map((back) => {
  const rnd = random(back ? 91 : 12)
  const tops = []
  for (let x = WORLD.x; x < RIGHT; ) {
    const w = (back ? 40 : 30) + rnd() * (back ? 30 : 26)
    tops.push([x, w, rnd()])
    x += w
  }
  return tops
})
const base = (x, back) => hillY(x) * 0.62 - (back ? 40 : 18) - (back ? 9 : 0) * (x < -300 ? 1 : 0)
export function woods(pen, back, full) {
  pen.moveTo(WORLD.x, 260)
  pen.lineTo(WORLD.x, base(WORLD.x, back))
  for (const [x, w, k] of rows[back]) {
    const h = w * (0.62 + k * 0.5) * full
    const y0 = base(x, back)
    const y1 = base(x + w, back)
    pen.quadraticCurveTo(x + w * 0.02, y0 - h, x + w * 0.5, y0 - h)
    pen.quadraticCurveTo(x + w * 0.98, y1 - h, x + w, y1)
  }
  pen.lineTo(RIGHT, 260)
  pen.closePath()
}
// what snow leaves on top of each scallop
export function woodsSnow(pen, back, full, t) {
  for (const [x, w, k] of rows[back]) {
    const h = w * (0.62 + k * 0.5) * full
    const y0 = base(x, back)
    const y1 = base(x + w, back)
    const low = (0.08 + 0.42 * t) * h
    pen.moveTo(x + w * 0.09, y0 - h * 0.62)
    pen.quadraticCurveTo(x + w * 0.16, y0 - h, x + w * 0.5, y0 - h)
    pen.quadraticCurveTo(x + w * 0.84, y1 - h, x + w * 0.91, y1 - h * 0.62)
    pen.quadraticCurveTo(x + w * 0.7, y1 - h + low, x + w * 0.52, y0 - h + low * 0.72)
    pen.quadraticCurveTo(x + w * 0.28, y0 - h + low * 1.1, x + w * 0.09, y0 - h * 0.62)
    pen.closePath()
  }
}

// Grass in rows down the hill. The first stands on the crest, against the sky.
const DOWN = [0, 15, 36, 64, 100, 144, 196]
export const BLADES = DOWN.map((down, row) => {
  const rnd = random(400 + row)
  const list = []
  for (let x = WORLD.x; x < RIGHT; x += (6.4 + row * 1.1) * (0.6 + rnd() * 0.8)) list.push([x, down + rnd() * 9, 0.55 + rnd() * 0.6, rnd() - 0.5, rnd()])
  return list
})
// one row: a tapering blade for each, `tall` units high, `half` picks one of the two tones
export function grass(pen, row, tall, from, to, half) {
  const w = 1.7 + row * 0.42
  for (const [x, down, h, lean, k] of BLADES[row]) {
    if (x < from || x > to || (half !== undefined && k < 0.5 !== !half)) continue
    const y = hillY(x) + down + 3
    const t = tall * h * (1 + row * 0.09)
    const tip = x + lean * t * 0.8
    pen.moveTo(x - w, y)
    pen.quadraticCurveTo(x - w * 0.5 + lean * t * 0.12, y - t * 0.6, tip, y - t)
    pen.quadraticCurveTo(x + w * 0.9 + lean * t * 0.18, y - t * 0.55, x + w, y)
    pen.closePath()
  }
}

// flowers standing in the summer meadow
const rnd = random(5151)
export const FLOWERS = Array.from({ length: 150 }, () => {
  const row = Math.floor(rnd() * 5)
  return { row, x: WORLD.x + 500 + rnd() * 2100, down: DOWN[row] + rnd() * 14, up: 0.86 + rnd() * 0.4, lean: rnd() - 0.5, kind: Math.floor(rnd() * 3), at: rnd(), size: 3.4 + rnd() * 2 + row * 0.5 }
}).sort((a, b) => a.down - b.down)

// where each drift of leaves lies, and the leaves in it
export const DRIFTS = [
  [-150, 44, 1],
  [118, 52, 1.05],
  [-14, 70, 0.95],
  [-288, 62, 1.1],
  [250, 48, 1],
  [-96, 96, 1.1],
  [190, 98, 1.15],
  [-232, 110, 1.15],
].map(([x, down, s], i) => {
  const r = random(900 + i)
  const leaves = Array.from({ length: 96 }, () => {
    const u = r() * 2 - 1
    const up = r() * (1 - u * u)
    const a = (r() - 0.5) * 2.6
    const l = Math.sqrt(1 + a * a)
    return { x: x + u * 66 * s, y: hillY(x + u * 66 * s) + down + 5 - up * 25 * s, v: [a / l, -1 / l], size: 17 + r() * 8, tone: Math.floor(r() * 4), up, at: r() }
  }).sort((p, q) => q.up - p.up)
  return { x, down, leaves }
})

export const CLOUDS = [
  [-500, -236, 0.85],
  [-560, -792, 1.1],
  [318, -622, 0.9],
  [-1120, -600, 1.3],
  [96, -960, 1.2],
  [-520, -1330, 1.05],
  [-1500, -430, 1],
]
export function cloud(pen, x, y, s) {
  const p = (a, b) => [x + a * s, y + b * s]
  const q = (a, b, c, d) => pen.quadraticCurveTo(...p(a, b), ...p(c, d))
  pen.moveTo(...p(-130, 0))
  q(-120, -20, -84, -18)
  q(-76, -48, -34, -44)
  q(-10, -72, 30, -48)
  q(66, -56, 74, -24)
  q(116, -28, 134, 0)
  q(40, 7, -130, 0)
  pen.closePath()
}
