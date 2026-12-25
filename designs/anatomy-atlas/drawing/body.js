// The base plate: a plain standing figure, the same for everybody. No face, no likeness, nothing measured from anyone.
// The figure stands on x = 0 in a space 900 high. Only its right-hand half is written down; the other is turned over.
import { across, along, closed, edge, mirror, mx, shade, stem, tube, turned } from './engrave'

const HEAD = [[0, 16], [22, 20], [36, 35], [41, 57], [39, 80], [33, 101], [20, 119], [0, 126]]
const TRUNK = [[26, 106], [27, 130], [31, 146], [50, 157], [72, 164], [84, 196], [77, 236], [73, 272], [67, 306], [64, 336], [68, 366], [76, 396], [82, 424], [84, 446], [40, 462]]
export const ARM = [
  [[66, 204], [74, 240], [81, 266], [93, 296], [105, 324], [113, 350], [122, 380], [133, 412], [142, 436], [147, 454]],
  [[56, 158], [84, 164], [104, 181], [114, 208], [118, 240], [126, 276], [137, 308], [151, 344], [162, 384], [172, 454]],
]
export const LEG = [
  [[0, 446], [4, 486], [9, 526], [14, 564], [18, 598], [18, 624], [16, 648], [13, 678], [16, 714], [23, 754], [27, 792], [28, 820]],
  [[80, 412], [86, 450], [86, 490], [82, 530], [76, 568], [70, 602], [68, 626], [71, 652], [74, 684], [71, 720], [63, 760], [57, 794], [57, 820]],
]
const FOOT = [[28, 806], [24, 830], [20, 850], [23, 863], [34, 869], [52, 870], [70, 866], [78, 858], [70, 843], [61, 828], [57, 806]]

// The hand has its own small space: from the middle of the wrist, x toward the thumb, y toward the fingertips.
const TILT = 0.2
export const hand = ([x, y]) => [159 + x * Math.cos(TILT) + y * Math.sin(TILT), 450 - x * Math.sin(TILT) + y * Math.cos(TILT)]
const PALM = [[-13, -4], [-16, 14], [-19, 30], [-19, 47], [-8, 52], [6, 51], [17, 46], [20, 30], [16, 14], [13, -4]].map(hand)
export const FINGERS = [
  [[-14, 42], [-18, 60], [-20, 76]],
  [[-6, 46], [-8, 68], [-9, 88]],
  [[3, 46], [3, 70], [3, 93]],
  [[12, 42], [14, 64], [15, 85]],
  [[10, 12], [24, 32], [30, 54]],
].map((l) => l.map(hand))
const digit = (l, w) => tube([[...l[0], w], [...l[1], w * 0.96], [...l[2], w * 0.72]])

// the other side is walked the other way round, so that overlapping shapes add up instead of cutting holes
const both = (pts) => [pts, mirror(pts).reverse()]
// a finger with a rounded tip, as one closed ring
function finger(l, w) {
  const [a, b] = digit(l, w)
  const [p, q] = [l[1], l[2]]
  const k = Math.hypot(q[0] - p[0], q[1] - p[1])
  const tip = [q[0] + ((q[0] - p[0]) / k) * w * 0.95, q[1] + ((q[1] - p[1]) / k) * w * 0.95]
  return closed([a[0], a[1], a[2], tip, b[2], b[1], b[0]])
}

export function base() {
  const trunk = [mirror(TRUNK), TRUNK]
  const shapes = [
    ...both(FOOT).map(closed),
    edge(LEG),
    edge(turned(LEG)),
    ...[FINGERS, FINGERS.map(mirror)].flatMap((set) => set.map((l, i) => finger(l, i === 4 ? 5.6 : 4.7))),
    ...both(PALM).map(closed),
    edge(ARM),
    edge(turned(ARM)),
    edge(trunk),
    closed([...HEAD, ...[...HEAD].reverse().slice(1, -1).map(mx)].reverse()),
  ].join('')

  // a few lines inside the silhouette, where one form passes in front of another
  const inner = [
    ...both([[74, 246], [71, 228], [76, 210]]),
    ...both([[12, 172], [34, 168], [60, 171]]),
    ...both([[81, 420], [58, 440], [30, 457], [8, 466]]),
    ...both([[33, 612], [30, 624], [36, 637], [46, 640]]),
    ...both([[56, 612], [59, 624], [54, 636]]),
    ...both([[112, 326], [124, 331], [134, 326]]),
    ...both([[30, 812], [36, 818], [44, 816]]),
    [[-13, 142], [-5, 164], [-3, 171]],
    [[15, 140], [6, 164], [4, 171]],
  ].map((l) => stem(l, 1.5, 0.3)).join('')

  const head = [[[0, 16], [-30, 26], [-41, 57], [-37, 90], [-20, 119], [0, 126]], [[0, 16], [30, 26], [41, 57], [37, 90], [20, 119], [0, 126]]]
  const chest = [mirror(TRUNK.slice(4, -1)), TRUNK.slice(4, -1)]
  const neck = [mirror(TRUNK.slice(0, 4)), TRUNK.slice(0, 4)]
  const limbs = [ARM, turned(ARM), LEG, turned(LEG)]
  let hatch = across(head, 30, { depth: 0.34, w: 1.2, t0: 0.12, t1: 0.95 }) + across(neck, 11, { depth: 0.4, w: 1.2, t0: 0.35, t1: 0.95 })
  hatch += across(chest, 54, { depth: 0.24, w: 1.2, t0: 0.27 })
  for (const [i, l] of limbs.entries()) hatch += across(l, i < 2 ? 62 : 84, { depth: 0.46, w: 1.25, t0: i < 2 ? 0.1 : 0.05, t1: 0.99 })
  for (const l of limbs) hatch += across(l, 44, { depth: 0.14, w: 0.8, t0: 0.16, t1: 0.96, lit: true })
  hatch += across(chest, 40, { depth: 0.07, w: 0.8, t0: 0.2, lit: true })
  hatch += across(head, 20, { depth: 0.09, w: 0.8, t0: 0.2, t1: 0.9, lit: true })
  for (const set of [FINGERS, FINGERS.map(mirror)]) for (const l of set) hatch += across(digit(l, 4.4), 9, { depth: 0.5, w: 0.8 })
  for (const pts of both(PALM)) hatch += shade(pts, { gap: 3.6, depth: 0.42, w: 1, bow: 2 })
  for (const pts of both(FOOT)) hatch += shade(pts, { gap: 3.6, depth: 0.4, w: 1.1, bow: 3 })
  // long quiet lines down the front, as an engraver turns a cylinder
  for (const u of [0.3, 0.5, 0.7]) hatch += along(chest, u, 0.34, 0.6, 0.7) + along(chest, u, 0.64, 0.86, 0.6)

  // the ground it stands on
  let ground = ''
  for (let i = 0; i < 9; i++) {
    const y = 862 + i * 3.4
    const [l, r] = [92 - i * 7, 118 + i * 7 - (i > 5 ? (i - 5) * 22 : 0)]
    ground += stem([[-l + ((i * 31) % 17), y], [0, y + 0.6], [r - ((i * 19) % 23), y]], 1.1, 0.2)
  }
  return { shapes, inner, hatch, ground }
}

