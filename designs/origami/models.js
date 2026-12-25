// The six models, each folded step by step from one square. The page unfolds them.
import { Sheet, at, finish, mirror, mul } from './fold'

const { PI, SQRT2, sin, cos, tan } = Math
const TEN = [10, 0, 0, 10, 0, 0] // most sheets are ruled in tenths
const square = () => new Sheet([[0, 0], [10, 0], [10, 10], [0, 10]])

// Crane: the classic one, eleven folds. Measured from the middle of the sheet, corners at distance one:
// a and c become tail and neck, b and d the wings.
function crane() {
  const s = new Sheet([[0, 1], [-1, 0], [0, -1], [1, 0]])
  const O = [0, 0]
  const TIP = [0, 1]
  const k = 1 - SQRT2 / 2 // where a petal hinges
  s.fold([-1, 0], [1, 0], [0, -1]).keep() // 1 in half
  s.fold([0, -1], [0, 1], [1, 0]).keep() // 2 in half again

  // which corner a piece of paper belongs to, which neighbour it faces, and which part of a petal it is
  const name = ([x, y]) => {
    const wing = Math.abs(x) > Math.abs(y)
    const corner = wing ? (x > 0 ? 'd' : 'b') : y > 0 ? 'a' : 'c'
    const next = wing ? (y > 0 ? 'a' : 'c') : x > 0 ? 'd' : 'b'
    const u = wing ? Math.abs(x) : Math.abs(y)
    const v = wing ? Math.abs(y) : Math.abs(x)
    const part = v > (1 - u) * tan(PI / 8) + 1e-9 ? 3 : wing && u > k ? 2 : 1
    return corner + next + part
  }
  const wide = (p) => name(p).slice(0, 2)
  const mid = mirror(O, TIP)
  const left = mirror(O, [-1, 1])

  s.side(O, [-1, 1], [-1, 0])
  s.collapse(wide, { dc: [left], da: [left, mid], ad: [mid] }, ['ab', 'ba', 'cb', 'bc', 'cd', 'ad', 'dc', 'da']).keep() // 3 squash
  s.collapse(wide, { bc: [left], ba: [left, mid], ab: [mid] }, ['ba', 'bc', 'cb', 'cd', 'ab', 'ad', 'dc', 'da']).keep() // 4 and behind

  const corners = [[0, 1], [-1, 0], [0, -1], [1, 0]]
  for (const x of [k, -k]) {
    s.score([x, -1], [x, 1], ([a, b]) => Math.abs(a) > Math.abs(b) && a * x > 0)
    for (const y of [k, -k])
      for (const c of corners)
        s.score(c, [x, y], (p) => c[0] * p[0] + c[1] * p[1] > Math.abs(c[1] * p[0] - c[0] * p[1]) && p[0] * x > 0 && p[1] * y > 0)
  }
  const hinge = mirror([-1, k], [1, k])
  const l = mirror([-k, k], TIP)
  const r = mirror([k, k], TIP)
  const wingUp = ['dc1', 'da1', 'dc2', 'da2', 'dc3', 'da3']
  s.collapse(
    name,
    { dc2: [hinge], da2: [hinge], dc3: [l, hinge], da3: [r, hinge], cd3: [l], ad3: [r] },
    ['ba1', 'ba2', 'ba3', 'bc1', 'bc2', 'bc3', 'cb1', 'cb3', 'cd1', 'cd3', 'ab1', 'ab3', 'ad1', 'ad3', ...wingUp]
  ).keep() // 5 petal: a wing goes up
  s.collapse(
    name,
    { bc2: [hinge], ba2: [hinge], bc3: [l, hinge], ba3: [r, hinge], cb3: [l], ab3: [r] },
    ['ba3', 'bc3', 'ba2', 'bc2', 'ba1', 'bc1', 'cb3', 'cb1', 'cd1', 'cd3', 'ab3', 'ab1', 'ad1', 'ad3', ...wingUp]
  ).keep() // 6 and the other

  // 7, 8 make neck and tail narrow, in front and behind
  const t = tan(PI / 16)
  const FRONT = ['cd', 'ad', 'dc', 'da']
  for (const under of [false, true]) {
    const half = (c) => (p) => FRONT.includes(wide(p)) !== under && wide(p).includes(c)
    s.fold(TIP, [-t, 0], [-1, 0.5], { only: half('c'), under })
    s.fold(TIP, [t, 0], [1, 0.5], { only: half('a'), under })
    s.keep()
  }

  // 9 neck, 10 tail, 11 head
  const is = (w) => (p) => wide(p) === w
  const y = 0.36
  s.tuck([0, y], [-1, y + tan(0.5)], TIP, is('cb'), is('cd')).keep()
  s.tuck([0, y], [1, y + tan(0.42)], TIP, is('ab'), is('ad')).keep()
  const end = at(mirror([0, y], [-1, y + tan(0.5)]), TIP)
  const nape = [end[0] + 0.2, end[1] + 0.1]
  s.tuck(nape, [nape[0] - 1, nape[1] - 0.02], end, is('cb'), is('cd')).keep()

  const turn = (a) => ({ rot: (a * PI) / 180, fill: 0.86, max: 1.5 })
  // the sheet lies square to the page, so the crane is folded on the slant and slowly turned upright
  return finish(s, [1, -1, 1, 1, -1, 0], [turn(0), turn(0), turn(-12), turn(-24), turn(-36), turn(-45)])
}

// Boat: the top corners make the sail, six pleats the planks of the hull.
export const BOAT = { sail: 2.4, down: 1.23, up: 1.3034 }
// the edges of its six bands on the sheet, top to bottom
export const BANDS = [0, 1, 2, 3, 4, 5, 6].map((i) => BOAT.sail + Math.ceil(i / 2) * BOAT.down + Math.floor(i / 2) * BOAT.up)
function boat() {
  const s = square()
  s.fold([5, 0], [0, 4], [0, 0]).keep()
  s.fold([5, 0], [10, 4], [10, 0]).keep()
  let y = BOAT.sail // where the pleat is on the boat
  let row = BOAT.sail // and on the sheet
  for (let i = 0; i < 3; i++) {
    const from = row
    y += BOAT.down
    s.fold([0, y], [10, y], [5, 20], { only: (p) => i === 0 || p[1] > from })
    y -= BOAT.up
    row += BOAT.down + BOAT.up
    const rest = row
    if (i < 2) s.fold([0, y], [10, y], [5, -20], { only: (p) => p[1] > rest })
    s.keep()
  }
  s.fold([0, 2.18], [1.38, 3.63], [0, 4], { under: true }).keep()
  s.fold([10, 2.18], [8.62, 3.63], [10, 4], { under: true }).keep()
  return finish(s, TEN, [{ fill: 1, max: 1.25 }])
}

// Box: thirds both ways, with a hem that turns white side out and rings the lid.
export const BOX = { hem: 1.05 }
function box() {
  const a = 10 / 3
  const b = 20 / 3
  const s = square()
  s.fold([0, BOX.hem], [10, BOX.hem], [5, 0], { under: true }).keep()
  s.fold([a, 0], [a, 10], [0, 5]).keep()
  s.fold([b, 0], [b, 10], [10, 5]).keep()
  s.fold([0, b], [10, b], [5, 10]).keep()
  s.fold([a, a + 1], [a + 0.34, b], [a, b], { under: true })
  s.fold([b, a + 1], [b - 0.34, b], [b, b], { under: true }).keep()
  s.fold([0, a], [10, a], [5, 0]).keep()
  return finish(s, TEN, [{ fill: 0.72, max: 2.3 }])
}

// Paper chooser: corners to the middle, corners to the middle again, then the points turned out.
function chooser() {
  const g = 0.3
  const s = square()
  s.fold([0, 5 - g], [5 - g, 0], [0, 0]).keep()
  s.fold([10, 5 - g], [5 + g, 0], [10, 0]).keep()
  s.fold([10, 5 + g], [5 + g, 10], [10, 10]).keep()
  s.fold([0, 5 + g], [5 - g, 10], [0, 10]).keep()
  // the four sides of the smaller square: where each lies, and which way is outward
  const sides = [['n', 0, -1], ['e', 1, 0], ['s', 0, 1], ['w', -1, 0]]
  const line = ([, x, y], d) => [[5 + x * d - y * 9, 5 + y * d + x * 9], [5 + x * d + y * 9, 5 + y * d - x * 9]]
  for (const side of sides) s.fold(...line(side, 2.5), [5 + side[1] * 9, 5 + side[2] * 9], { tag: side[0] })
  s.keep()
  for (const side of sides) s.fold(...line(side, 1.85), [5, 5], { only: (p, tag) => tag === side[0] })
  s.keep()
  return finish(s, TEN, [{ fill: 0.8, max: 1.5 }], [[[5, 0], [5, 10]], [[0, 5], [10, 5]]])
}

// House: two corners make the roof, a pleat the eaves, the sides go behind.
export const HOUSE = { wall: 1, eave: 5, under: 5.35, hem: 9.1 }
function house() {
  const { wall, eave, under, hem } = HOUSE
  const s = square()
  s.fold([5, 0], [0, 5], [0, 0]).keep()
  s.fold([5, 0], [10, 5], [10, 0]).keep()
  s.fold([0, hem], [10, hem], [5, 10]).keep()
  s.fold([0, eave], [10, eave], [5, 10], { under: true })
  s.fold([0, 2 * eave - under], [10, 2 * eave - under], [5, 0], { under: true, only: (p) => p[1] > under }).keep()
  s.fold([wall, 0], [wall, 10], [0, 5], { under: true }).keep()
  s.fold([10 - wall, 0], [10 - wall, 10], [10, 5], { under: true }).keep()
  return finish(s, TEN, [{ fill: 0.8, max: 1.1 }])
}

// Envelope: a white pointed flap over a coloured pocket.
export const ENVELOPE = { tip: 0.9, side: 1.3, flap: 3.2, foot: 6.6 }
function envelope() {
  const { tip, side, flap, foot } = ENVELOPE
  const s = square()
  s.fold([0, tip], [10, tip], [5, 0], { under: true }).keep()
  s.fold([4.4, tip], [side, flap], [0, 0], { under: true }).keep()
  s.fold([5.6, tip], [10 - side, flap], [10, 0], { under: true }).keep()
  s.fold([side, 0], [side, 10], [0, 5]).keep()
  s.fold([10 - side, 0], [10 - side, 10], [10, 5]).keep()
  s.fold([0, foot], [10, foot], [5, 10]).keep()
  s.fold([0, flap], [10, flap], [5, 0]).keep()
  return finish(s, TEN, [{ fill: 0.92, max: 1.3 }])
}

// For writing that runs from right to left the whole model is folded the other way round.
const FLIP = [-1, 0, 0, 1, 1, 0]
const flipped = (model) => ({
  ...model,
  facets: model.facets.map((f) => f.map((p) => at(FLIP, p))),
  creases: model.creases.map((c) => ({ ...c, p: at(FLIP, c.p), q: at(FLIP, c.q) })),
  states: model.states.map((s) => ({ ...s, m: s.m.map((m) => mul(FLIP, mul(m, FLIP))), view: { ...s.view, x: 1 - s.view.x, rot: -s.view.rot } })),
})

// One press of Unfold opens the sheet to the next of these states, last to first.
const pressed = (model, stops) => ({ ...model, stops: stops || model.states.map((_, i) => i).reverse() })

const LTR = {
  crane: pressed(crane(), [11, 10, 8, 6, 4, 2, 0]),
  boat: pressed(boat()),
  box: pressed(box()),
  chooser: pressed(chooser()),
  house: pressed(house()),
  envelope: pressed(envelope()),
}
const RTL = Object.fromEntries(Object.entries(LTR).map(([k, m]) => [k, flipped(m)]))
export const models = (rtl) => (rtl ? RTL : LTR)
