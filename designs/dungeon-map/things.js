// What stands in the chambers. Everything is plain line, measured in pixels on a 40px square.
import { arc, box, curve } from './pen'

/* ---------- seen from above ---------- */

export function table(x, y, w, h) {
  return [box(x, y, w, h), [[x + 4, y + h * 0.36], [x + w - 5, y + h * 0.33]], [[x + 6, y + h * 0.68], [x + w - 4, y + h * 0.7]], arc(x + w * 0.3, y + h + 8, 5), arc(x + w * 0.7, y + h + 8, 5)]
}

export function shelf(x, y, w, h, rnd) {
  const out = [box(x, y, w, h)]
  for (let at = x + 5; at < x + w - 4; at += 4 + rnd() * 6) {
    if (rnd() < 0.16) at += 7
    if (at > x + w - 4) break
    const lean = rnd() < 0.2 ? 4 : 0
    out.push([[at, y + 2.5], [at + lean, y + h - 1]])
  }
  return out
}

export function chest(x, y, w, h) {
  return [box(x, y, w, h), [[x, y + h * 0.42], [x + w, y + h * 0.42]], box(x + w / 2 - 3.5, y + h * 0.42 - 2, 7, 7), [[x + 6, y], [x + 6, y + h]], [[x + w - 6, y], [x + w - 6, y + h]]]
}

export function bench(x, y, w, h) {
  return [box(x, y, w, h), [[x + 3, y + h / 2], [x + w - 3, y + h / 2]], [[x + 6, y + h], [x + 6, y + h + 4]], [[x + w - 6, y + h], [x + w - 6, y + h + 4]]]
}

// a stand with an open book on it
export function lectern(cx, cy) {
  return [
    [[cx - 13, cy + 13], [cx + 13, cy + 13], [cx + 9, cy + 6], [cx - 9, cy + 6], [cx - 13, cy + 13]],
    [[cx, cy - 9], [cx - 6, cy - 12], [cx - 16, cy - 10], [cx - 17, cy + 5], [cx - 6, cy + 3], [cx, cy + 6], [cx + 6, cy + 3], [cx + 17, cy + 5], [cx + 16, cy - 10], [cx + 6, cy - 12], [cx, cy - 9], [cx, cy + 6]],
    ...[-5, -1].flatMap((d) => [[[cx - 13, cy + d], [cx - 4, cy + d - 1.6]], [[cx + 4, cy + d - 1.6], [cx + 13, cy + d]]]),
  ]
}

export function well(cx, cy, r) {
  const stones = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2 + 0.2
    return [[cx + Math.cos(a) * r * 0.66, cy + Math.sin(a) * r * 0.66], [cx + Math.cos(a) * r, cy + Math.sin(a) * r]]
  })
  return [arc(cx, cy, r), arc(cx, cy, r * 0.66), ...stones, arc(cx - 2, cy + 2, r * 0.36, r * 0.2, 0.3, 2.8), arc(cx + 3, cy - 4, r * 0.26, r * 0.14, 3.4, 5.8)]
}

// a rack against a wall, with something hanging for each keyword. `down` is where the room is.
export function rack(x, y, w, down, pegs) {
  const out = [box(x, y - 5, w, 10)]
  const n = Math.max(1, Math.min(pegs || 1, Math.floor(w / 11)))
  for (let i = 0; i < n; i++) {
    const px = x + (w * (i + 0.5)) / n
    const a = y + 5 * down
    const long = [15, 11, 17, 13][i % 4] * down
    out.push([[px, a], [px, a + long]])
    if (i % 4 === 0) out.push([[px - 4, a + long], [px + 4, a + long], [px + 4, a + long + 5 * down], [px - 4, a + long + 5 * down], [px - 4, a + long]])
    if (i % 4 === 1) out.push(arc(px, a + long + 4 * down, 4))
    if (i % 4 === 2) out.push([[px - 4, a + long - 3 * down], [px, a + long + 3 * down], [px + 4, a + long - 3 * down]])
    if (i % 4 === 3) out.push(arc(px, a + long, 5, 5, down > 0 ? 0 : Math.PI, down > 0 ? Math.PI : Math.PI * 2))
  }
  return out
}

// steps, narrowing the way they go down
export function stair(x, y, w, h, n, toward = -1) {
  return Array.from({ length: n }, (_, i) => {
    const k = toward < 0 ? n - 1 - i : i
    const sx = x + (w * (i + 0.5)) / n
    const half = (h / 2) * (1 - (k / n) * 0.62)
    return [[sx, y + h / 2 - half], [sx, y + h / 2 + half]]
  })
}

export function stairDown(x, y, w, h, n) {
  return Array.from({ length: n }, (_, i) => {
    const half = (w / 2) * (1 - (i / n) * 0.6)
    const sy = y + (h * (i + 0.5)) / n
    return [[x + w / 2 - half, sy], [x + w / 2 + half, sy]]
  })
}

export const barrel = (cx, cy, r) => [arc(cx, cy, r), arc(cx, cy, r * 0.72), [[cx - r * 0.7, cy - 2], [cx + r * 0.7, cy - 2]], [[cx - r * 0.66, cy + 4], [cx + r * 0.66, cy + 4]]]

export function tuft(x, y, k = 1) {
  return [curve([[x - 5 * k, y], [x - 5 * k, y - 5 * k], [x - 8 * k, y - 9 * k]], 3), [[x, y], [x + 0.5, y - 12 * k]], curve([[x + 5 * k, y], [x + 5 * k, y - 5 * k], [x + 9 * k, y - 8 * k]], 3)]
}

// one arm of the signpost, pointed at its free end. `way` is 1 to the right.
export function arm(cx, y, w, h, way) {
  const a = cx - 9 * way
  const b = cx + (w - 9) * way
  return [[a, y], [b, y], [b + 10 * way, y + h / 2], [b, y + h], [a, y + h], [a, y]]
}

/* ---------- one drawn object for each project, in a box one unit square ---------- */

const mirror = (p) => p.map(([x, y]) => [1 - x, y])
const both = (p) => [p, mirror(p)]
const OBJECTS = [
  // a lantern
  () => [box(0.32, 0.36, 0.36, 0.42), [[0.26, 0.36], [0.4, 0.2], [0.6, 0.2], [0.74, 0.36], [0.26, 0.36]], arc(0.5, 0.13, 0.08, 0.08, Math.PI * 0.75, Math.PI * 2.25, 10), [[0.27, 0.86], [0.32, 0.78], [0.68, 0.78], [0.73, 0.86], [0.27, 0.86]], curve([[0.5, 0.72], [0.42, 0.62], [0.5, 0.46], [0.58, 0.62], [0.5, 0.72]], 4)],
  // a globe on its stand
  () => [arc(0.5, 0.42, 0.29, 0.29, 0, Math.PI * 2, 26), arc(0.5, 0.42, 0.12, 0.29, 0, Math.PI * 2, 22), arc(0.5, 0.42, 0.29, 0.09, 0, Math.PI, 12), [[0.5, 0.71], [0.5, 0.84]], arc(0.5, 0.86, 0.2, 0.05, 0, Math.PI * 2, 14), arc(0.5, 0.42, 0.36, 0.36, -0.9, 1.57, 12)],
  // an hourglass
  () => [[[0.26, 0.12], [0.74, 0.12], [0.74, 0.18], [0.26, 0.18], [0.26, 0.12]], [[0.26, 0.84], [0.74, 0.84], [0.74, 0.9], [0.26, 0.9], [0.26, 0.84]], ...both(curve([[0.32, 0.18], [0.33, 0.34], [0.48, 0.51], [0.33, 0.68], [0.32, 0.84]], 5)), [[0.4, 0.36], [0.6, 0.36]], [[0.5, 0.51], [0.5, 0.74]], curve([[0.36, 0.82], [0.5, 0.72], [0.64, 0.82]], 4)],
  // a jug
  () => [curve([[0.36, 0.16], [0.4, 0.32], [0.26, 0.54], [0.34, 0.86]], 6), curve([[0.62, 0.16], [0.58, 0.32], [0.72, 0.54], [0.64, 0.86]], 6), [[0.34, 0.86], [0.64, 0.86]], curve([[0.36, 0.16], [0.48, 0.2], [0.62, 0.16], [0.5, 0.12], [0.36, 0.16]], 4), curve([[0.61, 0.26], [0.82, 0.28], [0.84, 0.46], [0.71, 0.56]], 5), curve([[0.3, 0.46], [0.49, 0.5], [0.68, 0.46]], 4)],
  // a pair of dividers
  () => [arc(0.5, 0.17, 0.06, 0.06, 0, Math.PI * 2, 12), [[0.46, 0.22], [0.24, 0.86], [0.3, 0.82], [0.5, 0.3]], [[0.54, 0.22], [0.76, 0.86], [0.7, 0.82], [0.5, 0.3]], arc(0.5, 0.2, 0.42, 0.42, Math.PI * 0.36, Math.PI * 0.64, 9)],
  // a bell
  () => [curve([[0.2, 0.74], [0.32, 0.6], [0.34, 0.34], [0.5, 0.22], [0.66, 0.34], [0.68, 0.6], [0.8, 0.74]], 5), [[0.2, 0.74], [0.8, 0.74]], arc(0.5, 0.79, 0.07, 0.07, 0, Math.PI, 8), arc(0.5, 0.16, 0.06, 0.06, 0, Math.PI * 2, 10), [[0.33, 0.56], [0.67, 0.56]]],
  // a plant in a pot
  () => [[[0.3, 0.6], [0.7, 0.6], [0.63, 0.88], [0.37, 0.88], [0.3, 0.6]], [[0.27, 0.6], [0.27, 0.53], [0.73, 0.53], [0.73, 0.6]], curve([[0.5, 0.53], [0.48, 0.32], [0.5, 0.1]], 5), ...both(curve([[0.49, 0.42], [0.36, 0.4], [0.22, 0.26], [0.4, 0.26], [0.49, 0.42]], 4)), ...both(curve([[0.49, 0.26], [0.42, 0.22], [0.36, 0.1], [0.47, 0.12], [0.5, 0.24]], 3))],
  // a small model of a house
  () => [box(0.24, 0.44, 0.52, 0.42), [[0.16, 0.46], [0.5, 0.16], [0.84, 0.46]], box(0.44, 0.62, 0.13, 0.24), box(0.3, 0.52, 0.1, 0.1), [[0.64, 0.28], [0.64, 0.16], [0.72, 0.16], [0.72, 0.35]], [[0.14, 0.86], [0.86, 0.86]]],
  // a key
  () => [arc(0.28, 0.5, 0.15, 0.15, 0, Math.PI * 2, 18), arc(0.28, 0.5, 0.07, 0.07, 0, Math.PI * 2, 10), [[0.43, 0.47], [0.88, 0.47], [0.88, 0.53], [0.43, 0.53]], [[0.72, 0.53], [0.72, 0.66], [0.77, 0.66], [0.77, 0.53]], [[0.82, 0.53], [0.82, 0.62], [0.87, 0.62], [0.87, 0.53]]],
  // a kite
  () => [[[0.6, 0.08], [0.82, 0.36], [0.5, 0.7], [0.32, 0.26], [0.6, 0.08]], [[0.6, 0.08], [0.5, 0.7]], [[0.32, 0.26], [0.82, 0.36]], curve([[0.5, 0.7], [0.38, 0.76], [0.44, 0.84], [0.28, 0.9]], 5), [[0.38, 0.72], [0.42, 0.8]], [[0.36, 0.84], [0.42, 0.9]]],
]
export const thing = (i, x, y, size) => OBJECTS[i % OBJECTS.length]().map((line) => line.map(([a, b]) => [x + a * size, y + b * size]))
