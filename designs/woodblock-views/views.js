// The six views. Each is one wide picture, 1600 across: the upper two thirds hold the scene, everything below y 690
// is calm water, road or snow for the text to be printed on. `top` is where the sheet's upper edge falls, and `focus`
// the middle of the part a narrow sheet shows.
// They are pictures of weather and hours, not of anybody's life.
import { Blocks, INKS, along, arc, box, curve, disc, hash } from './carve'
import { bare, boat, bridge, cart, cloud, cottage, deckOf, hill, lens, mirrored, mist, person, pine, railing, reeds, ripples, stall } from './motifs'

export const W = 1600
export const H = 1430
const FAR = [[-20, 470], [90, 420], [210, 380], [300, 392], [380, 440], [470, 418], [590, 350], [700, 330], [790, 372], [880, 438], [1000, 452], [1120, 408], [1250, 372], [1370, 396], [1490, 430], [1640, 404]]
const up = (pts, dy) => pts.map(([x, y]) => [x, y - dy])
// the two round hills that stand behind the bridge in every view
const twin = (x, y, k) => [[-330, 0], [-250, -46], [-170, -128], [-96, -164], [-30, -138], [24, -96], [76, -110], [140, -132], [210, -92], [290, -28], [360, 0]].map(([a, c]) => [x + a * k, y + c * k])

const sky = (b, top, h, tint = 1) => b.ink('blue', box(-10, top - 10, W + 20, h), { fade: 'sky', tint, grain: true })
const birds = (b, list) => list.forEach(([x, y]) => b.line(curve([[x - 15, y - 5], [x - 6, y - 8], [x, y], [x + 7, y - 9], [x + 17, y - 7]], 2), 2.6))
// an empty set of blocks whose cuts always reach the paper: for the few things that move over a finished print
const loose = () => {
  const b = new Blocks()
  for (const k of INKS) b.add(k, '', 1, [-9999, -9999, 9999, 9999])
  return b
}

function dawn() {
  const b = new Blocks()
  const water = 640
  const spec = { cx: 800, half: 440, crown: 396, foot: 566, water, rx: 176, left: 330, right: 1270 }
  sky(b, 120, 250)
  b.ink('warm', box(-10, 330, W + 20, water - 330), { fade: 'rise', tint: 0.62 })
  b.ink('blue', hill(FAR, water), { tint: 0.34, fade: 'mist' })
  b.line(curve(FAR, 3), 2)
  const near = hill(twin(1240, water, 1.36), water)
  b.cut(near).ink('green', near, { grain: true, fade: 'mist' }).line(curve(twin(1240, water, 1.36), 4), 3)
  const west = hill([[-20, 470], [60, 440], [150, 452], [250, 520], [360, 590], [420, 640]], water)
  b.cut(west).ink('green', west, { grain: true, fade: 'mist' }).line(west.slice(0, 21), 3)
  mist(b, [[930, 470, 330, 22], [1010, 488, 420, 20], [1180, 446, 330, 18], [40, 536, 250, 20], [-40, 552, 220, 18], [480, 432, 210, 15], [390, 446, 190, 13]])
  // the sun, low in the opening of the arch
  const sun = arc(800, 598, 92, 92, -207, 27, 22)
  b.cut(sun).ink('warm', sun, { grain: true })
  b.cut(box(-10, water, W + 20, H - water))
  b.ink('blue', box(-10, water, W + 20, H - water), { tint: 0.42, fade: 'shore' })
  bridge(b, spec)
  mirrored(b, spec, { depth: 0.6 })
  // its light on the water
  for (let i = 0; i < 9; i++) {
    const s = lens(800 + 26 * (hash(i + 4) - 0.5), water + 9 + i * 15, 168 - i * 13 + 30 * hash(i), 9)
    b.cut(s, { from: ['blue'], soft: true }).ink('warm', s, { soft: true, tint: 0.95 })
  }
  b.shape([[-20, 604], [120, 598], [250, 578], [352, 566], [372, 640], [450, 664], [430, 674], [320, 660], [250, 662], [120, 676], [-20, 690]], { ink: 'green', grain: true, w: 3 })
  b.shape([[1240, 566], [1360, 572], [1480, 590], [1630, 584], [1630, 690], [1500, 668], [1380, 654], [1290, 652], [1180, 676], [1160, 668], [1230, 640]], { ink: 'green', grain: true, w: 3 })
  cottage(b, 128, 604, 1.02)
  cottage(b, 236, 588, 0.74, { flip: true, roof: 'blue', tint: 0.5 })
  pine(b, 1322, 592, 1.04)
  reeds(b, 290, 664, 10, 80, { seed: 5 })
  reeds(b, 1400, 664, 12, 90, { seed: 2, lean: -0.26 })
  person(b, 640, deckOf(spec)(640) - 1, 0.5, { coat: 'blue', hat: 'warm', staff: true, pack: 'green' })
  boat(b, 1130, 706, 0.86, { flip: true })
  ripples(b, { x0: 20, x1: 1580, y0: 676, y1: 1410, n: 40, seed: 3 })
  birds(b, [[560, 250], [600, 232], [634, 256], [1040, 300], [1074, 288]])
  return { b, top: 120, focus: 820 }
}

const ROAD = { cx: 800, half: 960, crown: 420, foot: 610, water: 890, rx: 300, ry: 330, ring: 40, gap: 74, course: 36, k: 1.25, left: -20, right: 1620, rail: 0 }
export const road = deckOf(ROAD)
function travellers() {
  const b = new Blocks()
  sky(b, 90, 210)
  const far = [[-20, 420], [160, 380], [330, 330], [470, 352], [640, 402], [820, 372], [980, 392], [1160, 420], [1400, 380], [1640, 410]]
  b.ink('blue', hill(far, 640), { tint: 0.4, grain: true, fade: 'mist' }).line(curve(far, 3), 2)
  const hills = twin(420, 560, 1.45)
  b.cut(hill(hills, 640)).ink('green', hill(hills, 640), { grain: true, fade: 'mist' }).line(curve(hills, 4), 3)
  mist(b, [[90, 424, 330, 20], [10, 442, 300, 18], [560, 400, 260, 16]])
  cloud(b, 1120, 232, 1.1)
  cloud(b, 570, 190, 0.72, { flip: true })
  // the river seen through the opening
  b.cut(box(400, 560, 800, H))
  b.ink('blue', box(400, 690, 800, H - 690), { tint: 0.62, fade: 'shore' })
  const bank = hill([[420, 676], [540, 650], [650, 628], [760, 640], [880, 664], [1000, 652], [1180, 640]], 694)
  b.shape(bank, { ink: 'green', grain: true, w: 2.6 })
  cottage(b, 676, 646, 0.62, { roof: 'warm', tint: 0.85 })
  cottage(b, 738, 656, 0.5, { roof: 'blue', tint: 0.6 })
  boat(b, 900, 722, 0.74)
  ripples(b, { x0: 500, x1: 1100, y0: 712, y1: 870, n: 9, seed: 4 })
  bridge(b, ROAD)
  b.ink('blue', [...arc(800, 890, 300, 330, -180, 0, 18), ...arc(800, 890, 268, 286, 0, -180, 18)], { tint: 0.75 })
  b.cut(box(-20, 890, W + 40, H))
  b.ink('blue', box(-20, 890, W + 40, H), { tint: 0.5, fade: 'shore' })
  pine(b, 1500, 606, 1.25)
  // what grows between the stones
  for (const [x, y] of [[180, 640], [436, 560], [1210, 620], [1330, 700], [300, 760], [1450, 800]]) reeds(b, x, y, 4, 34, { seed: x, lean: 0.5 })
  person(b, 1290, road(1290), 1.16, { flip: true, coat: 'blue', tint: 0.85, hat: 'warm', pack: 'warm' })
  cart(b, 1020, road(1020), 1.12, { flip: true })
  person(b, 922, road(922), 1.14, { flip: true, coat: 'green', legs: 0.6 })
  person(b, 560, road(560), 1.18, { coat: 'blue', tint: 0.5, skirt: true, brolly: 'warm' })
  person(b, 500, road(500), 0.76, { coat: 'warm', legs: 0.7 })
  person(b, 250, road(250), 1.16, { coat: 'green', hat: 'green', staff: true, pack: 'blue' })
  birds(b, [[760, 236], [800, 220], [838, 242]])
  ripples(b, { x0: 20, x1: 1580, y0: 910, y1: 1410, n: 24, seed: 8 })
  return { b, top: 90, focus: 880 }
}
// the one who walks a little farther with every step, and the near rail they walk behind
export function walker() {
  const b = loose()
  person(b, 0, 0, 1.2, { coat: 'warm', hat: 'warm', staff: true, pack: 'green', legs: 0.8 })
  return b
}
export function nearRail() {
  const b = loose()
  railing(b, { deck: (x) => road(x) + 14, L: -20, R: 1620, rail: 40, gap: 74, k: 1.2, cx: 800 })
  return b
}

// where the stalls stand: one for each project, up to six
export const places = (n) => {
  const count = Math.max(1, Math.min(6, n))
  const w = [250, 230, 196, 160, 136, 116][count - 1]
  return Array.from({ length: count }, (_, i) => ({ x: 860 + (count === 1 ? 0 : (i / (count - 1) - 0.5) * (640 - w)), y: 668 + (i % 2 ? 0 : 12), w, h: count > 4 ? 176 : 200, n: i }))
}
function market(n) {
  const b = new Blocks()
  const spec = { cx: 470, half: 380, crown: 330, foot: 470, water: 540, rx: 142, ring: 22, rail: 36, gap: 50, course: 23, left: 60, right: 900, k: 0.9 }
  const deck = deckOf(spec)
  sky(b, 120, 190, 0.9)
  const far = up(FAR, 60)
  b.ink('blue', hill(far, 560), { tint: 0.34, fade: 'mist' }).line(curve(far, 3), 2)
  const hills = twin(1020, 560, 1.5)
  b.cut(hill(hills, 560)).ink('green', hill(hills, 560), { grain: true, fade: 'mist', tint: 0.9 }).line(curve(hills, 4), 3)
  mist(b, [[700, 400, 330, 18], [780, 416, 420, 18], [1240, 388, 300, 18], [60, 380, 200, 14]])
  b.cut(box(-20, 540, W + 40, H))
  b.ink('blue', box(-20, 540, W + 40, 200), { tint: 0.55, fade: 'shore' })
  bridge(b, spec)
  mirrored(b, spec, { depth: 0.5, cuts: 9 })
  person(b, 380, deck(380), 0.62, { coat: 'green', hat: 'warm', pack: 'blue' })
  person(b, 640, deck(640), 0.6, { flip: true, coat: 'blue', skirt: true })
  // the bank: grass above, trodden ground below
  b.shape([[780, 470], [900, 462], [1100, 476], [1300, 468], [1640, 474], [1640, 1440], [-20, 1440], [-20, 660], [160, 640], [330, 628], [470, 600], [600, 560], [690, 500]], { ink: 'green', tint: 0.92, grain: true, w: 3 })
  b.shape([[-20, 716], [240, 690], [520, 664], [800, 650], [1200, 642], [1640, 650], [1640, 1440], [-20, 1440]], { ink: 'warm', tint: 0.2, grain: true, w: 2.4 })
  cottage(b, 1330, 520, 1.15, { tint: 0.8 })
  cottage(b, 1510, 500, 0.86, { roof: 'blue', tint: 0.55, flip: true })
  pine(b, 1450, 664, 1.5, { flip: true })
  reeds(b, 300, 642, 12, 76, { seed: 4 })
  if (n) places(n).forEach((p) => stall(b, p))
  // people looking on
  person(b, 380, 758, 1.26, { coat: 'blue', tint: 0.85, skirt: true })
  person(b, 440, 766, 0.84, { coat: 'warm', legs: 0.6 })
  person(b, 1270, 752, 1.26, { flip: true, coat: 'green', hat: 'warm', pack: 'warm' })
  for (let i = 0; i < 40; i++) {
    const x = 30 + 1540 * hash(i * 3.7)
    const y = 730 + 680 * hash(i * 9.1)
    b.line([[x, y], [x + 12, y - 3], [x + 26, y + 1]], 2)
  }
  return { b, top: 120, focus: 805 }
}
// the banner that stands over whichever stall is being talked about
export function banner() {
  const b = loose()
  b.shape(box(-3, -152, 6, 152), { ink: 'warm', tint: 0.6, w: 1.8 })
  b.shape([[4, -148], [40, -144], [37, -110], [42, -72], [39, -40], [4, -44]], { ink: 'warm', w: 2.6 })
  b.shape(disc(22, -95, 11, 12, 10), { soft: true, w: 2 })
  b.solid(disc(0, -156, 6, 6, 8), { soft: true })
  return b
}

function rain() {
  const b = new Blocks()
  const water = 624
  const spec = { cx: 1000, half: 640, crown: 300, foot: 520, water, rx: 236, ring: 30, rail: 48, gap: 68, course: 30, left: 330, right: 1660, dark: 0.3, k: 1.1 }
  const deck = deckOf(spec)
  sky(b, 80, 540)
  b.ink('blue', box(-10, 300, W + 20, 340), { tint: 0.24 })
  b.ink('blue', hill(up(FAR, 20), water), { tint: 0.3 })
  b.ink('blue', hill(twin(330, water, 1.5), water), { tint: 0.5, grain: true })
  b.cut(box(-10, water, W + 20, H - water))
  b.ink('blue', box(-10, water, W + 20, H - water), { tint: 0.62, fade: 'shore' })
  bridge(b, spec)
  mirrored(b, spec, { depth: 0.46, tint: 0.42, cuts: 11 })
  const slope = [[-20, 540], [120, 526], [300, 518], [372, 520], [404, 580], [470, 626], [540, 640], [500, 652], [380, 652], [300, 662], [120, 684], [-20, 700]]
  b.shape(slope, { ink: 'green', grain: true, w: 3 })
  b.ink('blue', slope, { tint: 0.4 })
  cottage(b, 120, 552, 1.1, { roof: 'blue', tint: 0.7, lamp: true })
  person(b, 800, deck(800), 0.94, { coat: 'blue', tint: 0.7, brolly: 'warm', legs: 0.6 })
  person(b, 900, deck(900), 0.92, { coat: 'green', brolly: 'green', legs: 0.6 })
  person(b, 1130, deck(1130), 0.94, { flip: true, coat: 'blue', tint: 0.9, brolly: 'blue', legs: 0.6 })
  boat(b, 720, 690, 0.95, { rower: false, tint: 0.7 })
  reeds(b, 180, 676, 17, 118, { seed: 7, lean: 0.42 })
  reeds(b, 1480, 720, 12, 130, { seed: 11, lean: 0.42 })
  // rings where the drops land
  for (let i = 0; i < 30; i++) {
    const r = 15 + 20 * hash(i)
    b.line(arc(30 + 1540 * hash(i * 5.3 + 2), 660 + 740 * hash(i * 2.9 + 1) ** 1.1, r, r * 0.3, 20, 340, 12), 2)
  }
  // the rain itself: straight and light, cut out of the inks
  for (let i = 0; i < 184; i++) {
    const x = Math.round(-20 + 1680 * hash(i * 1.37 + 9))
    const y = Math.round(-40 + 1420 * hash(i * 4.21 + 3))
    const l = Math.round(90 + 150 * hash(i * 8.3))
    const d = `M${x} ${y}h2l-${Math.round(l * 0.07)} ${l}h-2z`
    for (const k of i % 2 ? ['blue', 'warm', 'green'] : ['blue']) b.add(k, d, 0.72, [x, y, x, y], 'cut')
  }
  return { b, top: 80, focus: 900 }
}

function snowfall() {
  const b = new Blocks()
  sky(b, 100, 270, 0.9)
  b.ink('blue', box(-10, 200, W + 20, 260), { tint: 0.16 })
  const far = hill(up(FAR, 40), 560)
  b.shape(far, { w: 2.2 }).ink('blue', far, { tint: 0.2, fade: 'rise' })
  const hills = hill(twin(1130, 520, 1.45), 580)
  b.shape(hills, { w: 2.8 }).ink('blue', hills, { tint: 0.34, fade: 'rise' })
  for (let i = 0; i < 26; i++) {
    const x = 760 + 740 * hash(i * 3.1)
    const y = 420 + 110 * hash(i * 1.9)
    b.line([[x, y], [x - 5, y + 15]], 2)
    b.line([[x + 4, y + 3], [x + 8, y + 15]], 1.8)
  }
  // the river, dark between white banks
  b.cut(box(-20, 560, W + 40, H))
  b.ink('blue', [[-20, 566], [400, 556], [800, 552], [1200, 556], [1640, 566], [1640, 660], [1200, 640], [800, 634], [400, 640], [-20, 664]], { tint: 0.95, grain: true })
  for (let i = 0; i < 12; i++) b.cut(lens(60 + 1500 * hash(i * 2.7), 578 + 56 * hash(i * 6.1), 90 + 90 * hash(i), 5), { from: ['blue'], soft: true })
  const field = curve([[-20, 640], [180, 646], [380, 622], [560, 632], [1040, 632], [1220, 620], [1420, 644], [1640, 634]], 4)
  b.cut([...field, [1640, 1440], [-20, 1440]]).line(field, 3)
  // the bridge end on: its deck climbs, narrows and drops out of sight behind the crown
  const L = curve([[560, 700], [600, 632], [636, 560], [676, 482], [712, 424], [736, 402]], 3)
  const R = L.map(([x, y]) => [1600 - x, y])
  for (const [side, s] of [[L, 1], [R, -1]]) {
    const out = side.map(([x, y], i) => [x - s * (34 - i * 1.2), y + 84 - i * 3])
    b.shape([...side, ...[...out].reverse()], { ink: 'blue', tint: 0.4, w: 2.6 })
    for (let i = 2; i < side.length - 1; i += 2) b.line([side[i], out[i]], 1.9)
  }
  b.shape([...L, ...curve([[736, 402], [800, 392], [864, 402]], 3).slice(1, -1), ...[...R].reverse()], { w: 2.6 })
  b.ink('blue', [...L.slice(4), [752, 401], [724, 470], [690, 560], [650, 690], [560, 700]], { tint: 0.2 })
  // steps across it, showing where the wind has cleared them
  for (let i = 2; i < L.length - 2; i += 1.5) {
    const j = Math.floor(i)
    const [x, y] = [(L[j][0] + L[Math.min(L.length - 1, j + (i % 1 ? 1 : 0))][0]) / 2, (L[j][1] + L[Math.min(L.length - 1, j + (i % 1 ? 1 : 0))][1]) / 2]
    const w = 800 - x
    const [p, q] = [0.94 - 0.5 * hash(i * 4.4), 0.94 - 0.6 * hash(i * 9.2)]
    for (const [u, v] of [[-0.94, -p * 0.5], [q * 0.42, 0.94]]) b.line(along((t) => y - 7 * (1 - ((t - 800) / w) ** 2), 800 + u * w, 800 + v * w, 24), 2.3)
  }
  // someone on the crown, going away
  person(b, 804, 428, 0.92, { coat: 'blue', tint: 0.85, skirt: true, brolly: 'warm' })
  // rails, larger as they come nearer, each with its line of snow
  for (const s of [-1, 1]) {
    const p = (t) => {
      const q = t * (L.length - 1)
      const i = Math.min(L.length - 2, Math.floor(q))
      const f = q - i
      const x = L[i][0] + (L[i + 1][0] - L[i][0]) * f
      return [s < 0 ? x : 1600 - x, L[i][1] + (L[i + 1][1] - L[i][1]) * f, 92 - 58 * t]
    }
    const ts = Array.from({ length: 15 }, (_, i) => 1 - i / 14)
    const bar = (a, c) => [...ts.map((t) => [p(t)[0], p(t)[1] - p(t)[2] * a]), ...[...ts].reverse().map((t) => [p(t)[0], p(t)[1] - p(t)[2] * c])]
    b.shape(bar(0.56, 0.44), { ink: 'warm', w: 1.9 })
    b.shape(bar(1, 0.86), { ink: 'warm', grain: true, w: 2.2 })
    b.shape(bar(1.12, 0.98), { w: 2 })
    for (let i = 0; i < 8; i++) {
      const [x, y, h] = p(1 - (i / 7) ** 1.25)
      const w = h * 0.17
      const big = i === 7
      b.shape(box(x - w / 2, y - h * (big ? 1.36 : 1.12), w, h * (big ? 1.4 : 1.16)), { ink: 'warm', w: 2.1 })
      b.shape(disc(x, y - h * (big ? 1.4 : 1.16), w * 0.86, w * 0.6, 9), { soft: true, w: 2 })
    }
  }
  // the road, only its edges showing, and one line of footprints
  const verge = [[556, 706], [500, 780], [452, 900], [420, 1100], [400, 1440]]
  b.line(curve(verge, 5), 2.6)
  b.line(curve([[1044, 706], [1110, 780], [1170, 900], [1210, 1100], [1236, 1440]], 5), 2.6)
  b.ink('blue', [...curve(verge, 3), [440, 1440], [470, 1080], [505, 900], [560, 780], [596, 712]], { tint: 0.18 })
  for (let i = 0; i < 28; i++) {
    const t = i / 27
    b.ink('blue', disc(800 + (i % 2 ? 1 : -1) * (5 + 15 * t) + 26 * Math.sin(t * 5), 450 + 970 * t ** 1.5, 3 + 8 * t, 2 + 5.4 * t, 8), { soft: true, tint: 0.62 })
  }
  cottage(b, 300, 664, 1.5, { snow: true, lamp: true })
  pine(b, 1290, 668, 1.22, { snow: true, flip: true })
  bare(b, 90, 690, 1.35, { seed: 3 })
  bare(b, 1490, 680, 1.1, { seed: 8, flip: true })
  for (const [x, y, w] of [[230, 780, 340], [1360, 800, 380], [180, 1010, 300], [1430, 1040, 300], [700, 1130, 240], [980, 940, 200]]) b.ink('blue', lens(x, y, w, 16), { tint: 0.2, soft: true })
  for (let i = 0; i < 150; i++) {
    const r = 2.6 + 4 * hash(i * 2.3)
    b.cut(disc(1600 * hash(i * 1.93 + 5), 100 + 540 * hash(i * 3.71 + 2), r, r, 6), { soft: true })
  }
  return { b, top: 100, focus: 762 }
}

function moonlight() {
  const b = new Blocks()
  const water = 690
  const spec = { cx: 860, half: 1000, crown: 268, foot: 470, water, rx: 318, ry: 330, ring: 42, rail: 46, gap: 78, course: 35, left: -20, right: 1620, dark: 0.82, k: 1.25 }
  const deck = deckOf(spec)
  b.ink('blue', box(-10, -10, W + 20, 720), { grain: true, tint: 0.7 })
  sky(b, 108, 320)
  // what is seen through the opening
  b.cut(disc(958, 486, 82, 82, 24), { soft: true })
  const hills = twin(800, 690, 0.95)
  b.ink('blue', hill(hills, water), { tint: 0.85 }).line(curve(hills, 4), 2.6)
  b.solid(hill([[500, 668], [640, 652], [760, 660], [900, 648], [1060, 658], [1200, 650]], water))
  for (const [x, y] of [[640, 670], [664, 668], [1040, 672]]) b.cut(box(x, y - 8, 9, 10)).ink('warm', box(x, y - 8, 9, 10))
  mist(b, [[600, 588, 210, 12], [660, 604, 260, 11]])
  b.cut(box(-10, water, W + 20, H - water))
  b.ink('blue', box(-10, water, W + 20, H - water), { tint: 0.88, grain: true })
  bridge(b, spec)
  b.ink('key', [...arc(860, water, 318, 330, -180, 0, 20), ...arc(880, water, 282, 296, 0, -180, 20)], { tint: 0.78 })
  // the bridge's shadow on the river, and the moon's path through it
  b.ink('blue', [[-20, water], [542, water], [560, 760], [500, 850], [-20, 880]], { tint: 0.6 })
  b.ink('blue', [[1178, water], [1620, water], [1620, 880], [1230, 850], [1160, 760]], { tint: 0.6 })
  for (let i = 0; i < 26; i++) {
    const t = i / 26
    b.cut(lens(958 + 46 * (hash(i * 3) - 0.5), 704 + 690 * t, 150 - 40 * t + 70 * hash(i * 7), 8 + 5 * t), { from: ['blue'], soft: true })
  }
  // two lanterns on the bridge, a boat below
  for (const x of [626, 1094]) {
    b.line([[x, deck(x) - 40], [x, deck(x) - 128], [x + 20, deck(x) - 132]], 5, { taper: 0.2 })
    b.shape(disc(x + 20, deck(x) - 108, 14, 20, 10), { ink: 'warm', soft: true, w: 2.4 })
  }
  person(b, 800, deck(800) - 2, 0.98, { coat: 'blue', tint: 0.6, hat: 'warm', staff: true })
  boat(b, 706, 728, 1, { lamp: true, tint: 0.8 })
  for (let i = 0; i < 5; i++) {
    const s = lens(776 + 8 * hash(i), 748 + i * 13, 50 - i * 6, 7)
    b.cut(s, { from: ['blue'], soft: true }).ink('warm', s, { soft: true })
  }
  for (let i = 0; i < 46; i++) {
    const r = 1.6 + 2 * hash(i)
    b.cut(disc(1600 * hash(i * 2.17 + 1), 112 + 140 * hash(i * 5.39 + 4), r, r, 5))
  }
  for (let i = 0; i < 26; i++) {
    const x = 60 + 1500 * hash(i * 6.1)
    if (Math.abs(x - 958) > 130) b.cut(lens(x, 730 + 670 * hash(i * 2.3), 80 + 80 * hash(i), 3.4), { from: ['blue'], soft: true, tint: 0.7 })
  }
  return { b, top: 108, focus: 826 }
}

export const DRAW = { about: dawn, experience: travellers, projects: market, skills: rain, education: snowfall, contact: moonlight }
