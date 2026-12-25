// The small drawings: objects that stand on the shelves (one per project), fittings (one per skill that a step
// names) and tools (skills no step names). None of them means anything about the person; they are handed out in
// order. Objects stand on the origin, at most 14 around it and 42 high. Fittings and tools lie across it.
import { box, iso, line, oval, poly, pot, ring, shape, spoke, stroke, turned } from './iso'

const O = [0, 0, 0]
const flat = (points, f = 'face', w = 1) => shape(poly(points), f, w)
const onFront = (y, points) => points.map(([x, z]) => iso(x, y, z))
const onTop = (z, points) => points.map(([x, y]) => iso(x, y, z))

const leaf = (deg, len, wide) => {
  const a = (deg * Math.PI) / 180
  const tip = [Math.sin(a) * len, -14 - Math.cos(a) * len]
  const side = (k) => [tip[0] / 2 + Math.cos(a) * wide * k, (tip[1] - 14) / 2 + Math.sin(a) * wide * k]
  const [l, r] = [side(-1), side(1)]
  const n = (p) => p.map((v) => Math.round(v * 10) / 10).join(' ')
  return shape(`M0 -14Q${n(l)} ${n(tip)}Q${n(r)} 0 -14Z`, 'face', 1)
}

export const OBJECTS = {
  plant: () => [leaf(-62, 22, 8), leaf(62, 22, 8), leaf(-30, 28, 8), leaf(32, 27, 8), leaf(0, 31, 8), ...pot(O, [[7, 0], [10, 15]])],
  lamp: () => [...pot(O, [[9, 0], [9, 3]], { open: false }), ...pot([0, 0, 3], [[1.3, 0], [1.3, 18]], { open: false, weight: 1 }), ...pot(O, [[13, 19], [6, 40]])],
  clock: () => {
    const c = [0, 4, 16]
    return [...turned([0, 0, 16], 'y', [[-4, 14, 4, 14]]), shape(poly(ring(c, 'y', 11)), 'pale', 1), stroke([iso(...c), spoke(c, 'y', 8, 60)], 2), stroke([iso(...c), spoke(c, 'y', 6, 150)], 2)]
  },
  crate: () => [...box(-13, -11, 0, 26, 22, 24), stroke([iso(-13, 11, 8), iso(13, 11, 8), iso(13, -11, 8)]), stroke([iso(-13, 11, 16), iso(13, 11, 16), iso(13, -11, 16)]), flat(onFront(11, [[-4, 18.5], [4, 18.5], [4, 21.5], [-4, 21.5]]), 'ink', 0)],
  vase: () => pot(O, [[6, 0], [10, 6], [11.5, 14], [9, 23], [5, 30], [5, 34], [7, 38]]),
  globe: () => [...pot(O, [[8, 0], [2.5, 6]], { open: false }), shape(oval(0, -23, 15), 'face', 2), shape(oval(0, -23, 6, 15), 'none', 1), stroke([[-15, -23], [15, -23]]), shape('M-13 -31Q0 -26 13 -31M-13 -15Q0 -10 13 -15', 'none', 1)],
  frame: () => [...box(-14, -2, 0, 28, 4, 34), flat(onFront(2, [[-10, 4], [10, 4], [10, 30], [-10, 30]]), 'pale', 1), stroke(onFront(2, [[-10, 9], [-3, 19], [2, 12], [5, 16], [10, 9]])), shape(poly(ring([5, 2, 24], 'y', 2.4)), 'face', 1)],
  jar: () => [...pot(O, [[9, 0], [10.5, 3], [10.5, 22], [8, 26]], { open: false }), ...pot(O, [[9, 26], [9, 32]], { open: false }), shape(line([[-9, -9], [-1, -5], [-1, -14], [-9, -18]], true), 'pale', 1)],
  radio: () => [...box(-14, -7, 0, 28, 14, 22), shape(poly(ring([-5, 7, 11], 'y', 6.5)), 'pale', 1), shape(poly(ring([-5, 7, 11], 'y', 3)), 'none', 1), stroke(onFront(7, [[4, 16], [11, 16]])), stroke(onFront(7, [[4, 12], [11, 12]])), shape(poly(ring([8, 7, 6], 'y', 2)), 'ink', 0), stroke([iso(10, -4, 22), iso(14, -4, 40)], 2)],
  bowl: () => [...pot(O, [[5, 0], [6, 3], [11, 9], [13.5, 17]]), shape(oval(-6, -20, 6.5), 'face', 1), shape(oval(6, -20, 6.5), 'face', 1), shape(oval(0, -23, 6.5), 'face', 1)],
}

const thread = (from, to, r) => {
  const out = []
  for (let t = from; t < to; t += 4) out.push(stroke([90, 60, 30, 0, -30, -60, -90].map((a) => spoke([t, 0, 0], 'x', r, a + 45))))
  return out
}
const cross = (c, axis, r, deg = 45) => [0, 90].map((a) => stroke([spoke(c, axis, r, a + deg), spoke(c, axis, r, a + deg + 180)], 2))
const hex = (c, r) => ring(c, 'z', r, 6)
const nut = () => {
  const low = hex([0, 0, 0], 15)
  const high = hex([0, 0, 11], 15)
  const sides = [0, 1, 2, 3, 4, 5].map((i) => [low[i], low[(i + 1) % 6], high[(i + 1) % 6], high[i]]).sort((a, b) => a[0][1] + a[1][1] - b[0][1] - b[1][1])
  return [...sides.map((q) => flat(q, 'side', 2)), flat(high, 'face', 1), shape(poly(ring([0, 0, 11], 'z', 7.5)), 'in', 1)]
}

export const FITTINGS = [
  () => [...turned(O, 'x', [[-31, 0.6, -24, 4], [-24, 4, 14, 4], [14, 4, 21, 11], [21, 11, 23, 11]]), ...thread(-22, 13, 4), ...cross([23, 0, 0], 'x', 6)],
  () => [...turned(O, 'x', [[-26, 5, -23, 7.5], [-23, 7.5, 23, 7.5], [23, 7.5, 26, 5]]), ...[-10, 20, 50].map((a) => stroke([spoke([-22, 0, 0], 'x', 7.5, a), spoke([22, 0, 0], 'x', 7.5, a)]))],
  () => [...turned(O, 'y', [[-8, 17, 8, 17]]), ...cross([0, 8, 0], 'y', 10, 20), flat([spoke([0, 8, 0], 'y', 16, 90), spoke([0, 8, 0], 'y', 11, 102), spoke([0, 8, 0], 'y', 11, 78)], 'ink', 0)],
  () => [...box(-14, -8, -14, 32, 16, 4), ...box(-14, -8, -10, 4, 16, 30), shape(poly(ring([8, 0, -10], 'z', 3.4)), 'in', 1), shape(poly(ring([-10, 0, 10], 'x', 3.4)), 'in', 1)],
  () => turned(O, 'x', [[-28, 2.6, -8, 2.6], [-8, 7, -4, 7], [-4, 3.4, 12, 3.4], [12, 8, 20, 8]]),
  () => [...turned([0, 0, -2], 'z', [[0, 19, 4, 19]]), shape(poly(ring([0, 0, 2], 'z', 9)), 'in', 1)],
  () => [...turned(O, 'x', [[-20, 4, -1, 4], [-1, 11, 3, 11], [3, 5, 20, 5]])],
  nut,
  () => [...turned([0, -6, 0], 'y', [[-12, 3, 0, 3], [0, 6, 6, 13], [6, 13, 13, 13], [13, 13, 17, 8]])],
  () => [...turned([0, 0, -12], 'x', [[-5, 14, 5, 14]]), shape(poly(ring([5, 0, -12], 'x', 4)), 'ink', 0), ...box(-12, -12, 7, 24, 24, 4), ...turned([0, 0, 11], 'z', [[0, 3, 10, 3]])],
  () => [...box(-24, -2, -14, 20, 4, 28), ...box(4, -2, -14, 20, 4, 28), ...turned([0, 2, -14], 'z', [[0, 4, 28, 4]]), ...[-17, 17].flatMap((x) => [-7, 7].map((z) => shape(poly(ring([x, 2, z], 'y', 2.4)), 'in', 1)))],
  () => [...turned(O, 'x', [[-32, 0.5, -26, 2.2], [-26, 2.2, 20, 2.2], [20, 9, 23, 9]])],
  () => [shape('M-12 -8C-34 -34 -44 -8 -14 2ZM12 -8C34 -34 44 -8 14 2Z', 'face', 2), ...nut()],
  () => [...box(-30, -8, -2, 60, 16, 4), ...[-20, 20].map((x) => shape(poly(ring([x, 0, 2], 'z', 3.8)), 'in', 1))],
]

export const TOOLS = [
  () => [...turned(O, 'x', [[-34, 2.4, -2, 2.4], [-2, 4, 3, 9], [3, 9, 24, 9], [24, 9, 29, 5]]), ...[0, 30, 60].map((a) => stroke([spoke([5, 0, 0], 'x', 9, a), spoke([22, 0, 0], 'x', 9, a)]))],
  () => [...box(-22, -17, -6, 11, 32, 12), ...turned(O, 'x', [[-11, 3.4, 34, 3.8]])],
  () => [...turned(O, 'x', [[-32, 5, -25, 5], [-25, 5, 14, 5]]), ...turned(O, 'x', [[14, 5, 28, 0.6]]), stroke([spoke([-24, 0, 0], 'x', 5, 30), spoke([14, 0, 0], 'x', 5, 30)]), flat([spoke([24, 0, 0], 'x', 1.6, 0), spoke([24, 0, 0], 'x', 1.6, 90), iso(28, 0, 0)], 'ink', 1)],
  () => [...box(-20, -9, -14, 28, 18, 28), shape(poly(ring([-6, 9, 1], 'y', 9)), 'pale', 1), ...box(8, 0, -14, 28, 9, 2), ...[14, 20, 26].map((x) => stroke([iso(x, 9, -12), iso(x, 4, -12)])), ...box(35, -1, -17, 2, 11, 6)],
  () => [...turned([-22, 0, 0], 'z', [[0, 3.4, 22, 3.4]]), ...turned(O, 'x', [[-24, 3.4, 30, 3.4]])],
  () => [...box(-34, -5, -7, 68, 10, 14), shape(poly(onFront(5, [[-9, -3], [9, -3], [9, 4], [-9, 4]])), 'pale', 1), stroke(onFront(5, [[-3, -3], [-3, 4]])), stroke(onFront(5, [[3, -3], [3, 4]])), ...[-23, 23].map((x) => shape(poly(ring([x, 5, 0], 'y', 3.6)), 'in', 1))],
  () => [flat(onFront(0, [[-26, -16], [26, -16], [-26, 30]]), 'face', 2), flat(onFront(0, [[-18, -9], [6, -9], [-18, 13]]), 'hole', 1), ...[-14, -6, 2, 10].map((x) => stroke(onFront(0, [[x, -16], [x, -13]])))],
  () => [flat(onTop(0, [[-34, -9], [-24, -10], [-20, -4], [14, -4], [18, -11], [28, -12], [22, -4], [22, 4], [28, 12], [18, 11], [14, 4], [-20, 4], [-24, 10], [-34, 9]]), 'face', 2), shape(poly(ring([-27, 0, 0], 'z', 5)), 'in', 1)],
  () => [...turned(O, 'x', [[-34, 3, -4, 4.4]]), ...box(-4, -11, -4, 10, 22, 8), ...box(6, -11, -4, 18, 22, 8, { side: 'in' }), ...[-6, 0, 6].map((y) => stroke([iso(9, y, 4), iso(24, y, 4)]))],
  () => [flat(onFront(0, [[-34, 4], [12, 14], [12, -8], ...Array.from({ length: 16 }, (_, i) => [9 - i * 2.7, i % 2 ? -8 + i * 0.35 : -11 + i * 0.35])]), 'face', 2), flat(onFront(0, [[12, 17], [30, 17], [33, 8], [28, -10], [12, -11]]), 'side', 2), flat(onFront(0, [[17, 10], [25, 10], [24, -4], [17, -4]]), 'hole', 1)],
]
