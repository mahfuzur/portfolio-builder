// The marble run on the opening screen: a wheel lifts the marbles, a ramp sends
// them through three hoops, two drums bounce them through a ring and out past
// the edge of the page, and a second ramp and five steps bring them back.
import { arc, channel, draw } from './solid'

const rad = (d) => (d * Math.PI) / 180
const lerp = (a, b, t) => a + (b - a) * t

export const VIEW = { x: 10, y: 215, w: 960, h: 575 }
export const BALL = 16
const FLOOR = 760
const BEAT = 1.1 // seconds between two marbles
const COUNT = 15
const POCKETS = 9
const OMEGA = 360 / (POCKETS * BEAT) // degrees a second, so a pocket arrives with each marble
export const WHEEL = { x: 205, y: 420, r: 142, from: 62, to: 305 }

const onWheel = (deg) => [WHEEL.x + Math.cos(rad(deg)) * WHEEL.r, WHEEL.y + Math.sin(rad(deg)) * WHEEL.r]
const roll = (x0, y0, x1, y1) => (t) => [lerp(x0, x1, t), lerp(y0, y1, t) - BALL]
const hop = (x0, y0, x1, y1, h) => (t) => [lerp(x0, x1, t), lerp(y0, y1, t) - BALL - 4 * h * t * (1 - t)]

const A = [[296, 322], [655, 378]] // the ramp with the hoops
const B = [[1060, 482], [630, 501]] // the ramp that comes back
const onA = (x) => A[0][1] + ((x - A[0][0]) * (A[1][1] - A[0][1])) / (A[1][0] - A[0][0])
const DRUMS = [[723, 418], [831, 418]]
const STEPS = [0, 1, 2, 3, 4].map((i) => [594 - i * 62, 516 + i * 11])
const TROUGH = [[316, 559], [266, 561]]

const SEGS = (() => {
  const segs = []
  const add = (d, f) => segs.push({ d, f })
  const [ix, iy] = onWheel(WHEEL.from)
  const [ox, oy] = onWheel(WHEEL.to)
  add((WHEEL.to - WHEEL.from) / OMEGA, (t) => onWheel(lerp(WHEEL.from, WHEEL.to, t)))
  add(0.3, hop(ox, oy + BALL, 316, onA(316), 5))
  add(2.4, roll(316, onA(316), ...A[1]))
  add(0.5, hop(...A[1], ...DRUMS[0], 6))
  add(0.85, hop(...DRUMS[0], ...DRUMS[1], 70))
  add(0.6, hop(...DRUMS[1], 980, 485, 26))
  add(0, roll(980, 485, ...B[1])) // its length is worked out below, so the loop closes
  const back = segs.length - 1
  add(0.36, hop(...B[1], ...STEPS[0], 6))
  for (let i = 0; i < 4; i++) add(0.46, hop(...STEPS[i], ...STEPS[i + 1], 20))
  add(0.4, hop(...STEPS[4], ...TROUGH[0], 8))
  add(0.6, roll(...TROUGH[0], ix, iy + BALL))
  segs[back].d = COUNT * BEAT - segs.reduce((n, s) => n + s.d, 0)
  let at = 0
  for (const s of segs) {
    s.at = at
    at += s.d
  }
  return segs
})()

// where every marble is, and how far it has turned, at a moment in time
export function marbles(time) {
  return Array.from({ length: COUNT }, (_, k) => {
    const u = (((time + k * BEAT) % (COUNT * BEAT)) + COUNT * BEAT) % (COUNT * BEAT)
    let i = SEGS.length - 1
    while (i && SEGS[i].at > u) i--
    const [x, y] = SEGS[i].f((u - SEGS[i].at) / SEGS[i].d)
    return [Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round((i ? (x / BALL) * 57.3 : time * OMEGA) % 360)]
  })
}
export const wheelTurn = (time) => Math.round(((WHEEL.from + OMEGA * time) % 360) * 10) / 10

export const CHECKS = [[205, 330], [470, 310], [526, 440], [730, 380], [480, 610]]

export function machine() {
  const disc = draw()
  const back = draw()
  const front = draw()

  // 1. the lifting wheel
  disc.floor(-80, 1120, FLOOR)
  disc.shadow(124, 286, FLOOR, -40, 44, 40)
  disc.dimH(WHEEL.x - 172, WHEEL.x + 172, 226, WHEEL.y)
  disc.disc('ink', WHEEL.x, WHEEL.y, 172, { z: [16, 46], steps: 96 })
  disc.axis(WHEEL.x + 8, WHEEL.y - 5, 188)

  // 2. what stands behind the ramps
  back.shadow(420, 632, FLOOR, 44, 92, 44)
  back.solid('butter', [
    [[420, onA(420) + 14], [632, onA(632) + 14], [632, FLOOR], [420, FLOOR]],
    [[460, FLOOR], ...arc(526, 484, 66, 180, 360, 30), [592, FLOOR]],
  ], { z: [44, 88] })
  back.box('ink', 697, 470, 13, FLOOR - 470, { z: [40, 54] })
  back.box('ink', 851, 470, 13, FLOOR - 470, { z: [40, 54] })
  back.box('ink', 677, 457, 210, 13, { z: [-34, 40] })

  // 3. the ramp through three hoops
  ;[372, 470, 568].forEach((x) => back.hoop('ink', x, onA(x) - BALL, 52, true))
  channel(back, front, ...A)
  ;[372, 470, 568].forEach((x) => front.hoop('ink', x, onA(x) - BALL, 52, false))

  // 4. two drums and a ring to jump through
  DRUMS.forEach(([x, y], i) => {
    back.box(i ? 'ink' : 'butter', x - 36, y + 9, 72, 30, { z: [-24, 24] })
    back.box('pale', x - 40, y, 80, 9, { z: [-28, 28], cross: false })
  })
  back.box('ink', 774, 373, 7, 84, { z: [-3, 3], cross: false })
  back.hoop('butter', 777, 333, 40, true, 10)
  front.hoop('butter', 777, 333, 40, false, 10)

  // 5. the way back: a ramp, five steps and a trough
  back.shadow(315, 625, FLOOR, -32, 34, 34)
  channel(back, front, B[1], B[0])
  STEPS.forEach(([x, y], i) => back.box(i % 2 ? 'ink' : 'pale', x - 31, y, 62, FLOOR - y, { z: [-32, 32] }))
  channel(back, front, TROUGH[1], TROUGH[0], { tone: 'butter', half: 22 })

  // 6. the frame that carries the wheel, nearest to us
  const leg = (dx) => [[WHEEL.x - 11, WHEEL.y], [WHEEL.x + 11, WHEEL.y], [WHEEL.x + dx + 13, FLOOR], [WHEEL.x + dx - 13, FLOOR]]
  front.solid('butter', leg(-76), { z: [-44, -30] })
  front.solid('butter', leg(76), { z: [-44, -30] })
  front.disc('pale', WHEEL.x, WHEEL.y, 24, { z: [-54, -30] })
  front.flat('ink', arc(WHEEL.x, WHEEL.y, 9), -54)

  back.dimH(315, 625, 782, 764)
  back.dimV(418, FLOOR, 662)
  return { disc: disc.parts, back: back.parts, front: front.parts }
}

// the parts of the wheel that turn, as plain circles: [angle offset, distance, radius, tone]
export const SPOKES = [
  ...Array.from({ length: POCKETS }, (_, i) => [((i + 0.5) * 360) / POCKETS, 148, 6, 'pale']),
  ...Array.from({ length: POCKETS }, (_, i) => [(i * 360) / POCKETS, 96, 14, 'pale']),
].map(([a, d, r, tone]) => [Math.round(Math.cos(rad(a)) * d * 10) / 10, Math.round(Math.sin(rad(a)) * d * 10) / 10, r, tone])
