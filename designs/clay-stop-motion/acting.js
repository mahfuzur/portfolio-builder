// What everything does on every pose. No tweening: a pose is looked up or counted, struck, and held.
// p is a whole number. Each function returns the figure and where the loose pieces of its set are.

const WALK = [
  { footL: [-17, 0], footR: [17, -3], left: [-52, -70], right: [70, -80], lean: 3, up: 0 },
  { footL: [2, -15], footR: [2, 0], left: [-64, -62], right: [62, -62], lean: 5, up: -5 },
  { footL: [20, -3], footR: [-17, 0], left: [-70, -82], right: [50, -66], lean: 3, up: 0 },
  { footL: [4, 0], footR: [0, -15], left: [-62, -64], right: [64, -60], lean: 5, up: -5 },
]
// the pose `p` of a list that has run out goes round again from `back`
const turn = (list, p, back = 0) => (p < list.length ? list[p] : list[back + ((p - back) % (list.length - back))])

/* ---- the opening: a placard is planted, then a wave, then a gesture for every further card ---- */
export const ABOUT_START = 9
export const ABOUT_BEAT = 7
const GRIP = { left: [-80, -132], right: [80, -132] }
const WAVE = [
  { right: [84, -186], left: [-64, -64], lean: -3, look: 0.2 },
  { right: [104, -172], left: [-66, -60], lean: -1, look: 0.2 },
  { right: [82, -190], left: [-64, -64], lean: -4, look: 0.2 },
  { right: [106, -170], left: [-66, -62], lean: 0, look: 0.2 },
]
const TELL = [
  { right: [112, -118], left: [-60, -70], lean: 4, look: 0.8 },
  { right: [120, -124], left: [-58, -72], lean: 6, look: 0.9 },
  { right: [116, -116], left: [-58, -70], lean: 5, look: 0.9 },
  { right: [40, -84], left: [-40, -84], lean: 0, look: 0, nod: 2 },
  { right: [70, -100], left: [-70, -100], lean: -2, look: -0.3 },
  { right: [66, -92], left: [-68, -104], lean: 1, look: -0.2 },
  { right: [66, -62], left: [-66, -62], lean: 0, look: 0.1 },
]
export function about(p) {
  const plant = [
    { ...GRIP, lift: 30, tilt: 0 },
    { ...GRIP, lift: 33, tilt: -1.5, lean: -3, footL: [0, 0], footR: [0, -12], look: -0.3 },
    { ...GRIP, lift: 33, tilt: 1.5, lean: 3, footL: [0, -12], footR: [0, 0], look: 0.3 },
    { ...GRIP, lift: 42, tilt: 0, sy: 1.05, sx: 0.96, left: [-80, -142], right: [80, -142], nod: -4 },
    { ...GRIP, lift: 16, tilt: 0.5, sy: 0.94, sx: 1.05, left: [-80, -126], right: [80, -126] },
    { ...GRIP, lift: 0, tilt: 0, sy: 0.84, sx: 1.12, left: [-76, -122], right: [76, -122], nod: 3 },
    { ...GRIP, lift: 0, tilt: 0, sy: 1.03, sx: 0.98 },
    { lift: 0, tilt: 0, left: [-70, -84], right: [72, -90] },
    { lift: 0, tilt: 0, left: [-66, -62], right: [78, -150], look: 0.2 },
  ]
  if (p < plant.length) return { fig: { at: [320, 552], s: 1.28, ...plant[p] }, lift: plant[p].lift, tilt: plant[p].tilt }
  const q = p - ABOUT_START
  const beat = Math.floor(q / ABOUT_BEAT)
  const act = beat === 0 ? turn(WAVE, q % ABOUT_BEAT) : TELL[q % ABOUT_BEAT]
  return { fig: { at: [320, 552], s: 1.28, ...act }, lift: 0, tilt: 0 }
}

/* ---- the staircase ---- */
const RUN = [190, 150, 124, 102, 86, 72]
const RISE = [72, 66, 60, 52, 46, 42]
export const STAIR_START = 3
export const STAIR_BEAT = 6
export function stairs(n, landing) {
  const w = RUN[n - 1]
  const r = RISE[n - 1]
  const x0 = Math.min(588 - n * w, 320)
  const base = landing ? 474 : 512
  return { w, r, x0, base, right: x0 + n * w, land: landing ? { x: 34, y: 474, w: x0 + n * w - 34, h: 40 } : null, step: (i) => ({ x: x0 + i * w, y: base - (i + 1) * r }) }
}
export function climb(p, n, landing) {
  const g = stairs(n, landing)
  const s = 0.82
  const from = [Math.max(76, g.x0 - 100), landing ? 482 : 536]
  const spot = (i) => (i < 0 ? from : [g.step(i).x + g.w / 2 - 4, g.step(i).y + 8])
  const q = p - STAIR_START
  if (q < 0) {
    const w = WALK[(p + 1) % 4]
    return { fig: { s, ...w, at: [from[0] - (STAIR_START - p) * 12, from[1] + w.up], look: 0.6 }, on: 0 }
  }
  const i = Math.min(n - 1, Math.floor(q / STAIR_BEAT))
  const k = q - i * STAIR_BEAT
  const a = spot(i - 1)
  const b = spot(i)
  if (k === 0) return { fig: { s, at: a, sy: 0.88, sx: 1.08, lean: -3, left: [-74, -66], right: [72, -70], look: 0.7, nod: -3 }, on: i }
  if (k === 1) return { fig: { s, at: [a[0] + (b[0] - a[0]) * 0.4, b[1] - 12], sy: 1.07, sx: 0.95, lean: 7, footL: [-12, -6], footR: [14, -22], left: [-76, -140], right: [78, -150], look: 0.8, nod: -4 }, on: i }
  if (k === 2) return { fig: { s, at: b, sy: 0.86, sx: 1.1, lean: 4, left: [-80, -92], right: [80, -92], look: 0.5, nod: 3 }, on: i + 1 }
  const last = i === n - 1
  const rest = last
    ? [
        { left: [-66, -62], right: [66, -62], look: 0 },
        { left: [-76, -176], right: [76, -178], lean: -2, look: 0, sy: 1.03, nod: -4 },
        { left: [-86, -168], right: [66, -184], lean: 3, look: 0.1, nod: -4 },
        { left: [-70, -182], right: [86, -170], lean: -3, look: -0.1, nod: -4 },
      ]
    : [
        { left: [-66, -62], right: [70, -70], look: 0.2 },
        { left: [-60, -70], right: [108, -122], lean: 3, look: 0.8 },
        { left: [-60, -68], right: [112, -116], lean: 4, look: 0.8 },
      ]
  return { fig: { s, at: b, ...turn(rest, k - 3, last ? 1 : 0) }, on: i + 1 }
}

/* ---- the shelf ---- */
export const SHELF_START = 1
export const SHELF_BEAT = 7
export function shelf(n) {
  const rows = n > 4 ? 2 : 1
  const per = rows === 2 ? Math.ceil(n / 2) : n
  const size = rows === 2 ? (per > 3 ? 0.98 : 1.08) : [1.5, 1.5, 1.3, 1.08][n - 1]
  const gap = rows === 2 ? (per > 3 ? 98 : 124) : [200, 170, 128, 98][n - 1]
  const width = Math.max(1, per) * gap + 26
  const mid = 418
  const ys = rows === 2 ? [388, 226] : [346]
  return {
    boards: ys.map((y) => ({ x: mid - width / 2, y, w: width })),
    slot: (i) => ({ x: mid - width / 2 + 13 + gap * ((i % per) + 0.5), y: ys[Math.floor(i / per)], s: size }),
  }
}
export function fill(p, n) {
  const g = shelf(n)
  const base = { at: [116, 552], s: 1 }
  const q = p - SHELF_START
  if (q < 0) return { fig: { ...base, look: -0.4, left: [-70, -66], right: [62, -66] }, placed: 0, piece: null }
  const i = Math.min(n - 1, Math.floor(q / SHELF_BEAT))
  const k = q - i * SHELF_BEAT
  const to = g.slot(i)
  const poses = [
    // stoops to the heap, rolls a ball, pulls it into shape, lifts it, and it hops to its place
    [{ sy: 0.8, sx: 1.12, lean: -8, left: [-78, -26], right: [-30, -34], look: -0.8, nod: 5 }, { x: 58, y: 536, s: 0.5, raw: true }],
    [{ left: [-28, -78], right: [32, -84], look: 0, nod: 6, lean: -2 }, { x: 118, y: 500, s: 0.72, raw: true, turn: -20 }],
    [{ left: [-36, -84], right: [30, -74], look: 0.1, nod: 6, lean: 2 }, { x: 118, y: 506, s: 0.72, turn: 8 }],
    [{ left: [-6, -196], right: [52, -196], look: 0.4, nod: -6, sy: 1.05, sx: 0.96 }, { x: 140, y: 344, s: 0.9 }],
    [{ left: [-24, -178], right: [92, -176], look: 0.8, nod: -5, lean: 7 }, { x: (140 + to.x) / 2, y: Math.min(344, to.y) - 62, s: (0.9 + to.s) / 2, turn: 14 }],
    [{ left: [-66, -66], right: [104, -130], look: 0.9, nod: -3, lean: 5 }, { x: to.x, y: to.y, s: to.s, flat: 0.8 }],
    [{ left: [-62, -66], right: [70, -72], look: 0.7, nod: -2 }, { x: to.x, y: to.y, s: to.s }],
  ]
  if (k < poses.length) return { fig: { ...base, ...poses[k][0] }, placed: i, piece: poses[k][1], which: i }
  return { fig: { ...base, ...turn(CHEER, k - poses.length) }, placed: n, piece: null }
}
const CHEER = [
  { left: [-70, -160], right: [74, -164], look: 0.5, nod: -4, sy: 1.03 },
  { left: [-84, -150], right: [66, -176], look: 0.5, nod: -4, lean: 3 },
  { left: [-66, -174], right: [86, -152], look: 0.4, nod: -4, lean: -3 },
]

/* ---- the rack of tools ---- */
export const RACK = 7
export const RACK_START = 1
export const RACK_BEAT = 7
export function rack(n) {
  const gap = Math.min(76, 390 / Math.max(1, n))
  const w = Math.max(210, n * gap + 40)
  const x = Math.min(612 - w, 424 - w / 2)
  return { x, w, y: 372, slot: (i) => x + w / 2 + (i - (n - 1) / 2) * gap, s: Math.min(1, gap / 56) }
}
export function pick(p, n, cards) {
  const g = rack(n)
  const base = { at: [128, 552], s: 1.08 }
  const q = p - RACK_START
  if (q < 0) return { fig: { ...base, look: 0.5 }, out: -1 }
  const beat = Math.min(cards - 1, Math.floor(q / RACK_BEAT))
  const k = q - beat * RACK_BEAT
  // more groups than tools: the figure only points at the paper for the rest
  if (beat >= n) return { fig: { ...base, ...TELL[k % 7] }, out: -1 }
  const hx = 128 + 74 * 1.08
  const from = { x: g.slot(beat), y: g.y, turn: 0 }
  const seq = [
    [{ right: [96, -140], left: [-62, -66], lean: 8, look: 0.9, footL: [-10, 0] }, { ...from, y: from.y - 26, turn: -4 }],
    [{ right: [100, -168], left: [-64, -70], lean: 6, look: 0.9, footL: [-10, 0] }, { x: (from.x + hx) / 2 + 20, y: 300, turn: -22 }],
    [{ right: [74, -166], left: [-60, -66], look: 0.6, nod: -4 }, { x: hx, y: 372, turn: 6, tag: true }],
    [{ right: [76, -174], left: [-58, -70], look: 0.6, nod: -5, lean: -3 }, { x: hx + 2, y: 362, turn: -5, tag: true }],
    [{ right: [74, -164], left: [-60, -66], look: 0.5, nod: -4, lean: 1 }, { x: hx, y: 372, turn: 7, tag: true }],
    [{ right: [76, -170], left: [-60, -68], look: 0.1, nod: 0 }, { x: hx + 1, y: 366, turn: 2, tag: true }],
  ]
  if (k < seq.length || beat === cards - 1) {
    const [pose, tool] = seq[Math.min(k, seq.length - 1)]
    return { fig: { ...base, ...pose }, out: beat, tool }
  }
  return { fig: { ...base, right: [100, -156], left: [-62, -66], lean: 6, look: 0.8 }, out: beat, tool: { x: (from.x + hx) / 2 + 20, y: 318, turn: 16 } }
}

/* ---- the book ---- */
export const BOOK_START = 4
export const BOOK_BEAT = 8
export function read(p) {
  const base = { at: [274, 566], s: 1.32 }
  const hold = { left: [-130, -62], right: [130, -62] }
  const open = [
    { ...hold, left: [-58, -70], right: [58, -70], wide: 0.42, look: 0, nod: 8 },
    { ...hold, left: [-64, -72], right: [64, -72], wide: 0.5, look: 0, nod: 6, sy: 0.96, sx: 1.03 },
    { ...hold, left: [-106, -66], right: [106, -66], wide: 0.82, look: 0, nod: 4 },
    { ...hold, wide: 1, look: -0.6, nod: 9 },
  ]
  if (p < open.length) return { fig: { ...base, ...open[p] }, wide: open[p].wide, leaf: null, turned: 0 }
  const q = p - BOOK_START
  const k = q % BOOK_BEAT
  const lines = [
    { look: -0.8, nod: 9 },
    { look: -0.2, nod: 9 },
    { look: 0.5, nod: 10 },
    { look: -0.7, nod: 13 },
    { look: 0.4, nod: 13, lean: 1 },
    { look: 0.7, nod: 6, right: [112, -112] },
    { look: 0, nod: 4, right: [44, -150] },
    { look: -0.7, nod: 6, right: [120, -80] },
  ]
  return { fig: { ...base, ...hold, ...lines[k] }, wide: 1, leaf: k === 5 ? 0.75 : k === 6 ? 0.05 : k === 7 ? -0.8 : null, turned: Math.floor((q + 1) / BOOK_BEAT) }
}

/* ---- the postbox ---- */
export const POST_LENGTH = 26
export function post(p) {
  const s = 1.06
  const y = 552
  const STEPS = 9
  if (p < STEPS) {
    const w = WALK[p % 4]
    const x = 74 + p * 26
    return { fig: { s, ...w, at: [x, y + w.up], look: 0.7, right: [62, -108], left: w.left }, letter: { x: x + 78, y: y - 124 + w.up, turn: -6 + (p % 2) * 5 }, flag: 0 }
  }
  const x = 74 + STEPS * 26
  const acts = [
    [{ right: [62, -108], look: 0.7, sy: 0.97 }, { x: x + 78, y: y - 124, turn: -4 }],
    [{ right: [84, -146], look: 0.8, nod: -4, lean: 4 }, { x: x + 106, y: y - 168, turn: 0 }],
    [{ right: [104, -148], look: 0.9, nod: -4, lean: 9 }, { x: x + 140, y: y - 172, turn: 0, cut: 0.62 }],
    [{ right: [112, -146], look: 0.9, nod: -4, lean: 11 }, { x: x + 156, y: y - 172, turn: 0, cut: 0.25 }],
    [{ right: [108, -140], look: 0.9, nod: -2, lean: 7 }, null],
    [{ right: [76, -84], look: 0.6, sy: 0.95, sx: 1.03 }, null],
    [{ right: [70, -76], look: 0.8, nod: -6 }, null],
    [{ right: [66, -62], look: 0.8, nod: -6 }, null],
  ]
  const k = p - STEPS
  const flag = k < 5 ? 0 : k === 5 ? 0.5 : 1
  if (k < acts.length) return { fig: { s, at: [x, y], ...acts[k][0] }, letter: acts[k][1], flag }
  return { fig: { s, at: [x, y], ...turn(WAVE, k - acts.length) }, letter: null, flag }
}
