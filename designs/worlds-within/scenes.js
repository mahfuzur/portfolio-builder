// The five worlds as flat cut-paper shapes. Plain data, so the same drawing serves the still pictures (SVG) and
// the zoom (canvas). Every world is 1600 x 1000 units, paints far past its edges, and keeps what matters
// between x 720 and 1500, clear of the panel.
//   shape: { d: path, f: fill, sh: height above the paper below, a: alpha, st: stroke colour, sw: stroke width }
//   fills 'hot', 'hot2', 'hot3' are the one object that holds the next world
import { FEATURES } from './model'
import { lift, mix } from './palette'

export const W = 1600
export const H = 1000
const LO = -700
const HI = 2300
const DEEP = 1750

// Where the next world sits in each one: its centre, and the most room it may take. `tag` is where the way in is written.
export const HOLD = {
  valley: { x: 1130, y: 632, w: 88, h: 62, hit: [1185, 612, 300, 215], tag: [1160, 772] },
  room: { x: 1110, y: 612, w: 196, h: 116, hit: [1110, 565, 250, 250], tag: [1110, 800] },
  box: { x: 1120, y: 492, w: 206, h: 150, hit: [1120, 492, 250, 220], tag: [1120, 606] },
  map: { x: 1120, y: 478, w: 58, h: 58, round: true, hit: [1120, 478, 110, 110], tag: [1120, 566] },
  seed: { x: 1120, y: 520, w: 170, h: 170, round: true, hit: [1120, 500, 300, 430], tag: [1120, 800] },
}

// label: centre and width. Things (projects) also have a hit box around the drawing.
export const JOBS = {
  room: [[850, 388, 215], [1385, 388, 215], [810, 742, 170], [1440, 778, 170]],
  box: [[840, 240, 215], [1400, 240, 215], [840, 760, 215], [1400, 760, 215]],
}
export const THINGS = {
  room: [
    { x: 950, y: 690, label: [948, 742] },
    { x: 1285, y: 690, label: [1288, 742] },
    { x: 810, y: 590, label: [810, 482] },
    { x: 1440, y: 640, label: [1440, 532] },
  ],
  box: [
    { x: 1120, y: 282, label: [1120, 325] },
    { x: 840, y: 535, label: [840, 580] },
    { x: 1400, y: 535, label: [1400, 580] },
    { x: 1120, y: 795, label: [1120, 838] },
  ],
}
// places on the map, best first; the dot keeps the middle
export const PLACES = [
  [1385, 655], [850, 180], [860, 420], [1390, 285], [1110, 700], [850, 690], [1125, 215], [1395, 160],
  [1385, 480], [855, 300], [850, 555], [1390, 800], [1115, 335], [860, 815], [1120, 830],
]

export const SEED = { x: 1120, y: 500, inner: 262, outer: 455 }

function random(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const n = (v) => Math.round(v * 10) / 10
const poly = (pts) => 'M' + pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L') + 'Z'
const line = (pts) => 'M' + pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')
const rect = (x, y, w, h) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]])
const oval = (cx, cy, rx, ry = rx) => `M${n(cx - rx)} ${n(cy)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0Z`

// a curve through the points, cut with scissors: short straight snips, never quite even
function snip(points, rnd, step = 44, jitter = 2.4, closed = false) {
  const out = []
  const k = points.length
  const point = (i) => (closed ? points[(i + k) % k] : points[Math.max(0, Math.min(k - 1, i))])
  for (let i = 0; i < (closed ? k : k - 1); i++) {
    const [p0, p1, p2, p3] = [point(i - 1), point(i), point(i + 1), point(i + 2)]
    const cuts = Math.max(2, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step))
    for (let c = 0; c < cuts; c++) {
      const t = c / cuts
      const at = (k) =>
        0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t)
      out.push([at(0) + (rnd() - 0.5) * jitter, at(1) + (rnd() - 0.5) * jitter])
    }
  }
  if (!closed) out.push(points[k - 1])
  return out
}
const ground = (points, rnd) => poly([...snip([[LO, points[0][1]], ...points, [HI, points[points.length - 1][1]]], rnd), [HI, DEEP], [LO, DEEP]])
const blob = (points, rnd, step = 34) => poly(snip(points, rnd, step, 2.4, true))
const strip = (points, rnd, w0, w1) => {
  const mid = snip(points, rnd, 40, 1)
  const side = (s) =>
    mid.map(([x, y], i) => {
      const [a, b] = [mid[Math.max(0, i - 1)], mid[Math.min(mid.length - 1, i + 1)]]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const w = (w0 + ((w1 - w0) * i) / (mid.length - 1)) / 2
      return [x - ((b[1] - a[1]) / len) * w * s, y + ((b[0] - a[0]) / len) * w * s]
    })
  return poly([...side(1), ...side(-1).reverse()])
}

function pine(x, y, h, dark, light) {
  const w = h * 0.36
  return [
    { d: rect(x - h * 0.035, y - h * 0.14, h * 0.07, h * 0.16), f: dark },
    { d: poly([[x - w * 0.62, y - h * 0.1], [x + 1, y - h * 0.62], [x + w * 0.6, y - h * 0.12]]), f: dark, sh: h * 0.035 },
    { d: poly([[x - w * 0.5, y - h * 0.36], [x, y - h * 0.82], [x + w * 0.5, y - h * 0.35]]), f: light, sh: h * 0.035 },
    { d: poly([[x - w * 0.34, y - h * 0.62], [x - 1, y - h], [x + w * 0.35, y - h * 0.61]]), f: light, sh: h * 0.035 },
  ]
}
function roundTree(x, y, h, rnd, dark, light) {
  const c = y - h * 0.64
  const pts = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2
    const k = 0.92 + rnd() * 0.16
    return [x + Math.cos(a) * h * 0.31 * k, c + Math.sin(a) * h * 0.36 * k]
  })
  return [
    { d: poly([[x - h * 0.035, y], [x - h * 0.02, y - h * 0.5], [x + h * 0.02, y - h * 0.5], [x + h * 0.04, y]]), f: dark },
    { d: blob(pts, rnd, h * 0.2), f: light, sh: h * 0.04 },
    { d: line([[x, y - h * 0.32], [x, y - h * 0.8]]), st: dark, sw: Math.max(1.4, h * 0.022) },
  ]
}

// hold: { x, y, w, h } of the opening, worked out from the shape of the screen
function valley(P, hold, level, m, view) {
  const rnd = random(5)
  const sky = (t) => mix(P.dusk, P.paper, t)
  const hill = (t) => mix(P.land, P.dusk, t)
  const under = [{ d: rect(LO, LO, HI - LO, DEEP - LO), f: P.dusk }]
  const add = (...s) => under.push(...s.flat())

  // stars, only as paper dots
  for (let i = 0; i < 46; i++) add({ d: oval(LO + rnd() * 3000, -60 + rnd() * 360, 1.1 + rnd() * 1.7), f: P.paper, a: 0.35 + rnd() * 0.4 })
  add({ d: ground([[0, 236], [340, 214], [760, 246], [1130, 208], [1600, 238]], rnd), f: sky(0.06), sh: 7 })
  add({ d: oval(1392, 356, 160), f: sky(0.12) }, { d: oval(1392, 356, 114), f: sky(0.19) }, { d: oval(1392, 356, 68), f: mix(P.paper, P.lamp, 0.18), sh: 5 })
  add({ d: ground([[0, 338], [420, 352], [800, 326], [1240, 356], [1600, 330]], rnd), f: sky(0.12), sh: 7 })
  // far hills, then the ridge the sentence rests on
  add({ d: ground([[0, 452], [560, 446], [980, 440], [1150, 404], [1290, 372], [1420, 398], [1600, 352]], rnd), f: mix(sky(0.24), P.land, 0.16), sh: 9 })
  add({ d: ground([[0, 436], [300, 431], [700, 435], [1060, 440], [1290, 446], [1600, 424]], rnd), f: hill(0.6), sh: 10 })
  for (const [x, y, h] of [[1262, 452, 46], [1284, 455, 60], [1310, 452, 40], [1494, 440, 54], [1520, 438, 72], [1548, 438, 50]]) add(pine(x, y, h, hill(0.78), hill(0.68)))
  add({ d: ground([[0, 560], [380, 510], [760, 536], [1010, 566], [1300, 512], [1600, 540]], rnd), f: hill(0.42), sh: 11 })
  // ploughed strips on the middle hill
  for (let i = 0; i < 7; i++) add({ d: line(snip([[1330 + i * 26, 532 + i * 1.5], [1372 + i * 34, 566], [1400 + i * 46, 612]], rnd, 40, 1)), st: hill(0.28), sw: 5 })
  for (const [x, y, h] of [[742, 560, 84], [772, 566, 62], [846, 574, 70], [1490, 560, 92], [1530, 566, 74]]) add(pine(x, y, h, hill(0.6), hill(0.5)))
  add({ d: ground([[0, 720], [420, 690], [760, 742], [960, 694], [1150, 686], [1390, 702], [1600, 668]], rnd), f: hill(0.2), sh: 12 })
  // the river, from behind the middle hill down to the left
  const water = mix(lift(P.dusk, 0.52), sky(0.42), 0.55)
  add({ d: strip([[925, 560], [905, 590], [955, 630], [960, 672], [890, 722], [905, 790], [800, 880], [700, 1010], [600, 1300]], rnd, 12, 190), f: water, sh: 3 })
  add({ d: strip([[948, 640], [950, 676], [884, 728], [894, 792], [796, 880], [700, 1000]], rnd, 3, 16), f: mix(water, P.paper, 0.22) })

  // the house: the one terracotta thing
  add(roundTree(1002, 712, 138, rnd, hill(0.55), hill(0.36)))
  add({ d: poly([[1086, 716], [1176, 716], [1330, 1010], [980, 1010]]), f: P.lamp, a: 0.13 })
  add({ d: strip([[1262, 716], [1270, 756], [1230, 820], [1290, 910], [1240, 1040], [1200, 1300]], rnd, 20, 120), f: mix(P.paper, P.land, 0.45) })
  add(
    { d: poly([[1286, 500], [1312, 500], [1312, 566], [1286, 566]]), f: 'hot3', sh: 5 },
    { d: rect(1206, 582, 138, 134), f: 'hot2', sh: 9 },
    { d: poly([[1122, 494], [1312, 500], [1362, 590], [1208, 594]]), f: 'hot3', sh: 8 },
    { d: poly([[1046, 718], [1048, 588], [1130, 492], [1212, 588], [1212, 718]]), f: 'hot', sh: 8 },
    { d: poly([[1030, 604], [1026, 592], [1130, 476], [1232, 592], [1226, 604], [1130, 500]]), f: 'hot3', sh: 5 },
    { d: poly([[1246, 716], [1247, 640], [1288, 640], [1288, 716]]), f: 'hot3' },
    { d: oval(1280, 680, 3), f: P.lamp }
  )
  add({ d: rect(hold.x - hold.w / 2 - 22, hold.y - hold.h / 2 - 22, hold.w + 44, hold.h + 44), f: P.lamp, a: 0.16 })
  add({ d: rect(hold.x - hold.w / 2 - 7, hold.y - hold.h / 2 - 7, hold.w + 14, hold.h + 14), f: P.lamp, sh: 4 })
  const over = [{ d: rect(hold.x - hold.w / 2 - 13, hold.y + hold.h / 2 + 6, hold.w + 26, 6), f: P.paper, sh: 3 }]

  for (const [x, y, h] of [[1392, 716, 96], [1418, 722, 72], [748, 768, 104]]) add(pine(x, y, h, hill(0.46), hill(0.32)))
  add({ d: ground([[0, 850], [300, 830], [700, 896], [1000, 868], [1290, 880], [1600, 822]], rnd), f: hill(0.06), sh: 14 })
  add(roundTree(780, 912, 190, rnd, mix(P.land, P.ink, 0.45), mix(P.land, P.lamp, 0.16)))
  add(roundTree(884, 906, 128, rnd, mix(P.land, P.ink, 0.45), mix(P.land, P.lamp, 0.06)))
  // the signpost, only when there is something to write on it
  if (m.contact.length) {
    add({ d: poly([[1428, 600], [1444, 596], [1446, 930], [1424, 930]]), f: mix(P.lamp, P.ink, 0.58), sh: 6 })
    // where there is no room for the written boards, blank ones hang in their place
    if (view.small)
      add(
        { d: poly([[1392, 618], [1486, 614], [1508, 638], [1486, 662], [1392, 660]]), f: P.paper, sh: 5 },
        { d: poly([[1386, 676], [1478, 680], [1478, 724], [1386, 720], [1364, 698]]), f: P.paper, sh: 5 }
      )
  }
  add({ d: ground([[0, 960], [420, 968], [860, 990], [1180, 944], [1430, 918], [1600, 930]], rnd), f: mix(P.land, P.ink, 0.42), sh: 14 })
  for (let i = 0; i < 26; i++) {
    const x = 640 + rnd() * 1000
    const y = 1002 - rnd() * 30
    const h = 26 + rnd() * 34
    add({ d: poly([[x - 5, y], [x - 9 + rnd() * 18, y - h], [x + 5, y]]), f: mix(P.land, P.ink, 0.28 + rnd() * 0.2) })
  }
  return { under, over }
}

// four small paper things, used for projects in the room and in the box
function thing(P, i, x, y) {
  const wood = mix(P.lamp, P.ink, 0.45)
  if (i === 0)
    return [
      { d: line([[x, y - 52], [x - 16, y - 98]]), st: P.land, sw: 4 },
      { d: line([[x + 2, y - 52], [x + 18, y - 90]]), st: P.land, sw: 4 },
      { d: oval(x - 17, y - 100, 9, 13), f: P.land, sh: 3 },
      { d: oval(x + 19, y - 94, 9, 12), f: mix(P.land, P.lamp, 0.4), sh: 3 },
      { d: poly([[x - 14, y - 62], [x + 14, y - 62], [x + 11, y - 48], [x + 27, y - 22], [x + 18, y], [x - 18, y], [x - 27, y - 22], [x - 11, y - 48]]), f: P.dusk, sh: 5 },
      { d: poly([[x - 26, y - 26], [x + 26, y - 26], [x + 25, y - 18], [x - 25, y - 18]]), f: P.paper },
    ]
  if (i === 1)
    return [
      { d: poly([[x - 38, y - 38], [x + 38, y - 38], [x + 20, y], [x - 20, y]]), f: P.lamp, sh: 5 },
      { d: poly([[x - 38, y - 38], [x + 38, y - 38], [x + 34, y - 29], [x - 34, y - 29]]), f: P.dusk },
      { d: oval(x - 12, y - 48, 14), f: P.land, sh: 3 },
      { d: oval(x + 13, y - 46, 12), f: mix(P.land, P.lamp, 0.4), sh: 3 },
    ]
  if (i === 2)
    return [
      { d: rect(x - 38, y - 18, 78, 18), f: P.dusk, sh: 4 },
      { d: rect(x - 32, y - 34, 66, 16), f: P.lamp, sh: 4 },
      { d: rect(x - 36, y - 52, 60, 18), f: P.land, sh: 4 },
      { d: oval(x - 6, y - 64, 12), f: P.paper, sh: 3 },
    ]
  return [
    { d: poly([[x - 26, y], [x + 26, y], [x + 12, y - 14], [x - 12, y - 14]]), f: wood, sh: 4 },
    { d: oval(x, y - 44, 31), f: mix(P.dusk, P.paper, 0.35), sh: 5 },
    { d: poly([[x - 24, y - 58], [x - 4, y - 66], [x + 4, y - 50], [x - 10, y - 38], [x - 22, y - 42]]), f: P.land },
    { d: poly([[x + 4, y - 34], [x + 20, y - 46], [x + 24, y - 34], [x + 12, y - 22]]), f: P.land },
  ]
}

function room(P, hold, level) {
  const wall = mix(P.paper, P.lamp, 0.3)
  const wood = mix(P.lamp, P.ink, 0.5)
  const woodLight = mix(P.lamp, P.ink, 0.36)
  const under = [{ d: rect(LO, LO, HI - LO, DEEP - LO), f: wall }]
  const add = (...s) => under.push(...s.flat())
  for (let x = LO; x < HI; x += 92) add({ d: rect(x, LO, 40, DEEP), f: mix(wall, P.lamp, 0.13) })
  // light from the lamp, the skirting and the floor
  add({ d: poly([[1052, 196], [1168, 196], [1640, 850], [580, 850]]), f: mix(P.paper, '#ffffff', 0.4), a: 0.5 })
  add({ d: rect(LO, 822, HI - LO, 30), f: mix(P.paper, P.lamp, 0.12), sh: 5 })
  add({ d: rect(LO, 850, HI - LO, DEEP), f: woodLight, sh: 4 })
  for (const y of [884, 930, 990, 1064]) add({ d: rect(LO, y, HI - LO, 4), f: wood, a: 0.6 })
  add({ d: oval(1110, 946, 430, 52), f: P.dusk, sh: 5 }, { d: oval(1110, 946, 392, 41), f: mix(P.dusk, P.paper, 0.14) })
  // the lamp
  add({ d: rect(1107, LO, 6, 860), f: P.dusk }, { d: poly([[1078, 148], [1142, 148], [1182, 204], [1038, 204]]), f: P.dusk, sh: 8 }, { d: oval(1110, 207, 32, 13), f: P.lamp })

  // two shelves
  for (const [x, flip] of [[850, 1], [1385, -1]]) {
    const book = (dx, w, h, f, lean = 0) => {
      const a = x + dx * flip
      return { d: poly([[a - w / 2, 330], [a - w / 2 + lean, 330 - h], [a + w / 2 + lean, 330 - h], [a + w / 2, 330]]), f, sh: 4 }
    }
    add(
      book(-84, 26, 88, P.dusk), book(-56, 24, 104, P.land), book(-31, 20, 80, P.lamp), book(-6, 26, 96, mix(P.dusk, P.paper, 0.4)), book(24, 20, 90, P.land, 16 * flip),
      { d: oval(x + 74 * flip, 304, 25), f: mix(P.paper, P.ink, 0.12), sh: 4 }, { d: oval(x + 74 * flip, 304, 12), f: wall },
      { d: rect(x - 118, 330, 236, 15), f: wood, sh: 9 }
    )
  }
  // a cabinet and a chest
  const cab = mix(P.land, P.dusk, 0.28)
  add(
    { d: rect(722, 880, 14, 30), f: wood }, { d: rect(884, 880, 14, 30), f: wood },
    { d: rect(710, 590, 200, 296), f: cab, sh: 11 }, { d: rect(700, 584, 220, 16), f: mix(P.land, P.dusk, 0.5), sh: 5 },
    { d: rect(722, 612, 84, 260), f: mix(P.land, P.dusk, 0.14), sh: 3 }, { d: rect(814, 612, 84, 260), f: mix(P.land, P.dusk, 0.14), sh: 3 },
    { d: oval(797, 806, 5), f: P.lamp }, { d: oval(823, 806, 5), f: P.lamp }
  )
  add({ d: rect(1346, 640, 190, 256), f: mix(P.dusk, P.paper, 0.12), sh: 11 }, { d: rect(1336, 634, 210, 16), f: P.dusk, sh: 5 })
  for (const y of [662, 740, 818]) add({ d: rect(1360, y, 162, 66), f: mix(P.dusk, P.paper, 0.24), sh: 3 }, { d: rect(1425, y + 50, 32, 5), f: P.lamp })
  // the table
  add(
    { d: poly([[914, 704], [936, 704], [928, 950], [914, 950]]), f: wood, sh: 5 }, { d: poly([[1284, 704], [1306, 704], [1306, 950], [1292, 950]]), f: wood, sh: 5 },
    { d: rect(886, 706, 448, 20), f: wood }, { d: poly([[866, 690], [1354, 690], [1350, 710], [870, 710]]), f: woodLight, sh: 9 }
  )
  level.projects.slice(0, 4).forEach((_, i) => add(thing(P, i, THINGS.room[i].x, THINGS.room[i].y)))
  // the box: the one terracotta thing
  add(
    { d: poly([[996, 540], [1224, 540], [1206, 440], [1014, 440]]), f: 'hot2', sh: 9 },
    { d: poly([[1014, 530], [1206, 530], [1192, 454], [1028, 454]]), f: 'hot3' },
    { d: poly([[990, 536], [1230, 536], [1226, 691], [994, 691]]), f: 'hot', sh: 7 },
    { d: rect(hold.x - hold.w / 2 - 7, hold.y - hold.h / 2 - 7, hold.w + 14, hold.h + 14), f: 'hot3' }
  )
  return { under, over: [] }
}

function box(P, hold, level) {
  const felt = mix(P.dusk, P.paper, 0.13)
  const wood = mix(P.lamp, P.ink, 0.42)
  const pale = mix(P.paper, P.ink, 0.08)
  const under = [{ d: rect(LO, LO, HI - LO, DEEP - LO), f: felt }]
  const add = (...s) => under.push(...s.flat())
  // a tray of compartments
  for (let i = -5; i < 6; i++) add({ d: rect(1260 + i * 280 - 9, LO, 18, DEEP - LO), f: wood, sh: 12 })
  for (let i = -4; i < 6; i++) add({ d: rect(LO, 370 + i * 260 - 9, HI - LO, 18), f: mix(wood, P.lamp, 0.14), sh: 12 })

  const things = [
    // letters tied with string
    () => [
      { d: poly([[738, 176], [934, 160], [946, 306], [748, 320]]), f: mix(P.paper, P.lamp, 0.3), sh: 7 },
      { d: poly([[734, 164], [938, 168], [936, 312], [732, 308]]), f: P.paper, sh: 6 },
      { d: poly([[734, 164], [938, 168], [834, 216]]), f: pale, sh: 3 },
    ],
    // a round tin
    () => [{ d: oval(1400, 240, 108), f: P.land, sh: 9 }, { d: oval(1400, 240, 94), f: mix(P.land, P.paper, 0.2) }, { d: oval(1400, 240, 80), f: P.land, sh: 3 }],
    // a notebook
    () => [{ d: rect(742, 664, 200, 192), f: pale, sh: 5 }, { d: rect(736, 658, 200, 192), f: P.lamp, sh: 7 }, { d: rect(736, 658, 24, 192), f: mix(P.lamp, P.ink, 0.22) }],
    // a stack of cards
    () => [{ d: poly([[1306, 672], [1502, 660], [1508, 844], [1316, 854]]), f: mix(P.dusk, P.paper, 0.5), sh: 6 }, { d: rect(1302, 666, 196, 184), f: mix(P.land, P.paper, 0.55), sh: 7 }, { d: rect(1314, 678, 172, 160), f: mix(P.land, P.paper, 0.7) }],
  ]
  level.jobs.slice(0, 4).forEach((_, i) => add(things[i]()))
  // odds and ends in the compartments nothing else needs, cut from paper close to the lining
  const quiet = mix(P.dusk, P.paper, 0.27)
  const quieter = mix(P.dusk, P.paper, 0.2)
  const button = (x, y, r) => [{ d: oval(x, y, r), f: quiet, sh: 5 }, ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => ({ d: oval(x + a * r * 0.25, y + b * r * 0.25, r * 0.11), f: felt }))]
  const pencil = (x, y, f) => [{ d: poly([[x - 9, y - 70], [x + 9, y - 72], [x + 11, y + 50], [x, y + 82], [x - 9, y + 51]]), f, sh: 5 }, { d: poly([[x - 9, y + 51], [x + 11, y + 50], [x, y + 82]]), f: mix(f, P.paper, 0.25) }]
  const coil = (x, y) => [{ d: oval(x, y, 66), f: quiet, sh: 5 }, ...[56, 47, 38].map((r) => ({ d: oval(x, y, r), st: felt, sw: 3 })), { d: oval(x, y, 28), f: felt }]
  const pins = (x, y) => [-44, -14, 18, 46].flatMap((d, i) => [{ d: line([[x + d, y + 46 - i * 5], [x + d + 14 - i * 7, y - 34]]), st: quiet, sw: 4 }, { d: oval(x + d + 14 - i * 7, y - 38, 10), f: quiet, sh: 3 }])
  if (level.jobs.length < 2) add(coil(1400, 240))
  if (level.jobs.length < 3) add(button(806, 724, 36), button(882, 772, 26), button(812, 812, 22))
  if (level.jobs.length < 4) add(coil(1400, 760))
  if (level.projects.length < 1) add(pins(1120, 246))
  if (level.projects.length < 2) add(pencil(812, 500, quiet), pencil(862, 496, quieter))
  if (level.projects.length < 3) add(button(1362, 470, 30), button(1436, 526, 38))
  if (level.projects.length < 4) add(pencil(1084, 760, quieter), pencil(1124, 752, quiet), pencil(1166, 764, quieter))
  add(pins(560, 240), coil(560, 20), button(1390, 30, 40), pins(1120, 26), button(280, 240, 34), pencil(290, 0, quiet), button(842, 40, 28), coil(840, 1024), pins(1400, 1020), button(1130, 1010, 34))
  level.projects.slice(0, 4).forEach((_, i) => add(thing(P, i, THINGS.box[i].x, THINGS.box[i].y)))

  // the folded sheet: the one terracotta thing
  add(
    { d: poly([[1002, 392], [1230, 386], [1238, 596], [1008, 602]]), f: 'hot3', sh: 8 },
    { d: poly([[1000, 402], [1120, 394], [1240, 402], [1240, 584], [1120, 592], [1000, 584]]), f: 'hot', sh: 8 },
    { d: poly([[1120, 394], [1240, 402], [1240, 584], [1120, 592]]), f: 'hot2' },
    { d: rect(hold.x - hold.w / 2 - 5, hold.y - hold.h / 2 - 5, hold.w + 10, hold.h + 10), f: P.paper, sh: 3 }
  )
  return { under, over: [] }
}

function map(P, hold, level, m) {
  const rnd = random(11)
  const inkLine = mix(P.paper, P.ink, 0.28)
  const under = [{ d: rect(LO, LO, HI - LO, DEEP - LO), f: P.paper }]
  const add = (...s) => under.push(...s.flat())
  const green = (t) => mix(P.paper, P.land, t)
  add({ d: blob([[560, -120], [1010, 60], [1010, 250], [900, 380], [640, 430], [300, 300], [200, -100]], rnd), f: green(0.24) })
  add({ d: blob([[1240, 560], [1520, 520], [1820, 640], [1900, 1050], [1500, 1180], [1200, 960], [1180, 720]], rnd), f: green(0.24) })
  add({ d: blob([[1300, 640], [1500, 610], [1680, 720], [1700, 960], [1480, 1010], [1300, 880]], rnd), f: green(0.38) })
  add({ d: blob([[480, -60], [860, 60], [900, 200], [800, 300], [560, 320], [360, 200]], rnd), f: green(0.38) })
  add({ d: strip([[1330, -300], [1248, -40], [1262, 150], [1250, 330], [1272, 500], [1215, 618], [1040, 640], [985, 740], [996, 880], [930, 1040], [900, 1320]], rnd, 20, 62), f: mix(lift(P.dusk, 0.7), P.paper, 0.3) })
  // height lines round one hill
  for (let i = 0; i < 4; i++) {
    const k = 1 - i * 0.22
    add({ d: blob([[250, 0], [120, 130], [-90, 150], [-240, 40], [-190, -120], [40, -160]].map(([x, y]) => [440 + x * k * 1.2, 700 + y * k * 1.2]), rnd), st: inkLine, sw: 1.6 })
  }
  for (let i = 0; i < 3; i++) {
    const k = 1 - i * 0.26
    add({ d: blob([[210, 20], [90, 120], [-120, 110], [-230, -10], [-90, -110], [110, -100]].map(([x, y]) => [560 + x * k * 1.3, 30 + y * k * 1.3]), rnd), st: inkLine, sw: 1.6 })
  }
  // one road from every named place to the dot
  const used = Math.min(PLACES.length, Math.min(2, m.education.length) + Math.min(FEATURES, level.jobs.length) + m.places.length)
  for (const [x, y] of PLACES.slice(0, used)) {
    const bend = [(x + hold.x) / 2 + (y - hold.y) * 0.13, (y + hold.y) / 2 - (x - hold.x) * 0.1]
    add({ d: line(snip([[x, y - 34], bend, [hold.x, hold.y]], rnd, 22, 0.6)), st: mix(P.paper, P.ink, 0.3), sw: 2, a: 0.75 }, { d: oval(x, y - 34, 6), f: P.ink })
  }
  // folds
  for (let i = -2; i < 6; i++) add({ d: rect(320 * i, LO, 160, DEEP - LO), f: P.ink, a: 0.035 })
  for (const y of [-160, 340, 840, 1340]) add({ d: rect(LO, y, HI - LO, 3), f: P.ink, a: 0.1 })
  // the dot: the one terracotta thing
  add({ d: oval(hold.x, hold.y, hold.w / 2 + 34), f: P.paper, sh: 3 }, { d: oval(hold.x, hold.y, hold.w / 2 + 22), f: 'hot' }, { d: oval(hold.x, hold.y, hold.w / 2 + 3), f: 'hot2' })
  return { under, over: [] }
}

function seed(P, hold, level, m) {
  const bg = mix(P.paper, '#ffffff', 0.45)
  const { x, y, inner, outer } = SEED
  const under = [{ d: rect(LO, LO, HI - LO, DEEP - LO), f: bg }]
  if (m.rings) {
    const years = m.rings.last - m.rings.first
    for (let i = 0; i <= years; i++) {
      const begun = m.rings.begun.includes(m.rings.first + i)
      if (years > 60 && !begun) continue
      under.push({ d: oval(x, y, inner + ((outer - inner) * i) / years), st: mix(bg, P.ink, begun ? 0.62 : 0.2), sw: begun ? 2.6 : 1.3 })
    }
  } else for (const r of [290, 370, 450]) under.push({ d: oval(x, y, r), st: mix(bg, P.ink, 0.2), sw: 1.3 })
  // a sprout, the seed, and its grain
  const leaf = (dx, dy, k) => `M${x + 4} ${y - 296}C${x + 4 + dx * 0.2} ${y - 296 - dy} ${x + 4 + dx * 0.8} ${y - 300 - dy} ${x + 4 + dx} ${y - 300 - dy * k}C${x + 4 + dx * 0.8} ${y - 286} ${x + 4 + dx * 0.3} ${y - 278} ${x + 4} ${y - 296}Z`
  const husk = (k) => `M${x} ${y - 222}C${x + 92 * k} ${y - 214} ${x + 172 * k} ${y - 104} ${x + 170 * k} ${y + 26}C${x + 168 * k} ${y + 140} ${x + 84 * k} ${y + 226} ${x} ${y + 246}`
  under.push(
    { d: `M${x} ${y - 210}C${x - 10} ${y - 250} ${x + 12} ${y - 264} ${x + 4} ${y - 300}`, st: P.land, sw: 11 },
    { d: leaf(82, 46, 0.75), f: P.land, sh: 4 },
    { d: leaf(-74, 40, 0.5), f: mix(P.land, P.lamp, 0.3), sh: 4 },
    { d: `${husk(1)}C${x - 84} ${y + 226} ${x - 168} ${y + 140} ${x - 170} ${y + 26}C${x - 172} ${y - 104} ${x - 92} ${y - 214} ${x} ${y - 222}Z`, f: 'hot', sh: 9 },
    { d: `${husk(1)}Z`, f: 'hot2' },
    ...[-0.72, -0.4, 0.4, 0.72].map((k) => ({ d: husk(k), st: k < 0 ? 'hot2' : 'hot3', sw: 5 })),
    { d: oval(hold.x, hold.y, hold.w / 2 + 14, hold.h / 2 + 14), f: P.paper, sh: 4 }
  )
  return { under, over: [] }
}

const DRAW = { valley, room, box, map, seed }

// The part of a world that is on screen at rest. The right edge is kept, because the panel stands on the left.
export function restView(width, height) {
  const s = Math.max(width / W, height / H)
  const w = width / s
  const h = height / s
  return { s, x: W - w, y: (H - h) / 2, w, h, small: width <= height || height <= 560 }
}

// The opening in a world, shaped like the screen so that its frame leaves on all four sides at once,
// and q, how small the next world is drawn inside it.
export function opening(kind, view) {
  const { x, y, w, h, round } = HOLD[kind]
  if (round) {
    // an oval round the whole screen; on the map it is a true circle
    const k = 1.06
    const child = kind === 'map' ? [Math.hypot(view.w, view.h) * k, Math.hypot(view.w, view.h) * k] : [view.w * Math.SQRT2 * k, view.h * Math.SQRT2 * k]
    const q = Math.min(w / child[0], h / child[1])
    return { x, y, w: child[0] * q, h: child[1] * q, q, round: true }
  }
  const k = 1.24
  const q = Math.min(w / (view.w * k), h / (view.h * k))
  return { x, y, w: view.w * k * q, h: view.h * k * q, q }
}

export function drawWorld(P, level, m, view) {
  const hold = opening(level.kind, view)
  return { hold, ...DRAW[level.kind](P, hold, level, m, view) }
}

export const openingPath = (o) => (o.round ? oval(o.x, o.y, o.w / 2, o.h / 2) : rect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h))
