// The four cover paintings, in flat gouache: shapes with uneven edges and dry-brush streaks.
// Everything is built from numbers with a fixed seed, so the server and the browser draw the same picture.
// The canvas is 400 x 720. A wider cover loses some of the sky at the top, never the foot.

function dice(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const n1 = (v) => Math.round(v * 10) / 10

// a polygon whose edges were painted by hand
function rough(points, amp = 1.2, seed = 1, step = 9) {
  const r = dice(seed)
  const out = []
  points.forEach(([x0, y0], i) => {
    const [x1, y1] = points[(i + 1) % points.length]
    const len = Math.hypot(x1 - x0, y1 - y0)
    const k = Math.max(1, Math.round(len / step))
    const nx = -(y1 - y0) / (len || 1)
    const ny = (x1 - x0) / (len || 1)
    for (let j = 0; j < k; j++) {
      const t = j / k
      const d = (r() - 0.5) * 2 * amp * (j ? 1 : 0.4)
      out.push(`${n1(x0 + (x1 - x0) * t + nx * d)} ${n1(y0 + (y1 - y0) * t + ny * d)}`)
    }
  })
  return `M${out.join('L')}Z`
}

// points run through a smooth curve, for figures and moons
function smooth(points, per = 4) {
  const n = points.length
  const out = []
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [points[(i + n - 1) % n], points[i], points[(i + 1) % n], points[(i + 2) % n]]
    if (b[2]) {
      out.push([b[0], b[1]])
      if (c[2]) continue
    }
    for (let j = b[2] ? 1 : 0; j < per; j++) {
      const t = j / per
      const f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)
      out.push([f(0), f(1)])
    }
  }
  return out
}
const round = (cx, cy, rx, ry = rx, k = 28) => Array.from({ length: k }, (_, i) => [cx + Math.cos((i / k) * Math.PI * 2) * rx, cy + Math.sin((i / k) * Math.PI * 2) * ry])
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]

// many long thin marks of a nearly dry brush, as one path
function streaks({ x, y, w, h, angle = 0, n, len, thick, seed }) {
  const r = dice(seed)
  const c = Math.cos((angle * Math.PI) / 180)
  const s = Math.sin((angle * Math.PI) / 180)
  let d = ''
  for (let i = 0; i < n; i++) {
    const cx = x + r() * w
    const cy = y + r() * h
    const l = (len * (0.4 + r() * 0.9)) / 2
    const t = thick * (0.4 + r() * 0.9)
    const at = (a, b) => `${n1(cx + a * c - b * s)} ${n1(cy + a * s + b * c)}`
    d += `M${at(-l, 0)}L${at(-l * 0.5, -t * 0.6)}L${at(l * 0.2, -t * (0.3 + r() * 0.4))}L${at(l, -t * 0.1)}L${at(l * 0.5, t * 0.5)}L${at(-l * 0.4, t * (0.3 + r() * 0.3))}Z`
  }
  return d
}

// Someone in a long coat and a hat, seen from behind. One hundred units tall, feet at 0, 0.
const FIGURE = [
  [-6, -96], [-2, -99], [2, -97.5], [6, -98.5], [8, -94], [8.6, -91], [14, -89.6], [14.2, -88], [8, -87], [7, -83], [5, -80.5],
  [9, -79.5], [15, -76], [18.5, -70], [20.5, -58], [21, -48], [17.5, -41], [16, -40], [17.5, -26], [20.5, -12, 1], [13, -10.5], [8.6, -11.5, 1],
  [8.2, -4], [9.6, -1.4], [9.2, 0, 1], [2.4, 0, 1], [2.6, -5], [1.4, -12, 1], [-1.6, -12, 1], [-2.6, -5], [-2.4, 0, 1], [-9.4, 0, 1], [-9.6, -1.6], [-8, -4], [-8.4, -11.6, 1],
  [-14, -10], [-19, -12.5, 1], [-16.6, -27], [-15.6, -40], [-18, -42], [-20.6, -48], [-20, -59], [-17.6, -71], [-14, -76.4], [-8, -79.6], [-5.4, -80.6],
  [-7, -83], [-8, -87], [-14.4, -87.6], [-14, -89.4], [-8.4, -91.2],
]
const figure = (x, y, h, lean = 0) => smooth(FIGURE).map(([a, b]) => [x + (a * h) / 100 + (lean * -b * h) / 10000, y + (b * h) / 100])
// the long shadow the same figure throws, away from the light
const shadow = (x, y, h, slant, squash) => smooth(FIGURE).map(([a, b]) => [x + (a * h) / 100 + (-b * h * slant) / 100, y + (-b * h * squash) / 100])

const s = (fill, d, o) => ({ fill, d, o })

function street() {
  const wall = [[0, 250], [96, 236], [96, 590], [0, 612]]
  const cone = [[288, 318], [316, 318], [420, 640], [110, 640]]
  return [
    s('tealDark', rough(rect(-10, -10, 420, 740), 0)),
    s('teal', streaks({ x: 60, y: 60, w: 360, h: 420, angle: -14, n: 80, len: 170, thick: 9, seed: 3 }), 0.55),
    s('tealLight', streaks({ x: 180, y: 230, w: 220, h: 190, angle: -14, n: 34, len: 110, thick: 6, seed: 9 }), 0.35),
    // roofs across the street
    s('slate', rough([[92, 452], [122, 452], [122, 420], [150, 402], [178, 420], [178, 446], [214, 446], [214, 408], [226, 408], [226, 396], [236, 396], [236, 408], [262, 408], [262, 436], [300, 436], [300, 414], [352, 414], [352, 390], [376, 390], [376, 414], [410, 414], [410, 600], [92, 600]], 1.2, 5)),
    s('yellow', [rect(136, 440, 9, 14), rect(154, 440, 9, 14), rect(238, 430, 9, 13), rect(330, 432, 10, 14), rect(330, 462, 10, 14)].map((q, i) => rough(q, 0.7, 20 + i, 5)).join(''), 0.8),
    // the near house, in red
    s('red', rough(wall, 1.6, 7)),
    s('redDark', streaks({ x: 0, y: 250, w: 88, h: 330, angle: -5, n: 46, len: 56, thick: 4, seed: 12 }), 0.75),
    s('ink', [[[16, 300], [44, 296], [44, 360], [16, 365]], [[60, 293], [82, 290], [82, 353], [60, 357]], [[16, 402], [44, 397], [44, 458], [16, 464]], [[60, 394], [82, 390], [82, 450], [60, 454]], [[24, 512], [66, 505], [66, 594], [24, 603]]].map((q, i) => rough(q, 1, 30 + i, 7)).join('')),
    s('ink', rough([[90, 232], [100, 230], [100, 592], [90, 594]], 1, 40)),
    // wet street
    s('inkSoft', rough([[-10, 606], [96, 584], [410, 566], [410, 730], [-10, 730]], 1.4, 44)),
    s('tealDark', streaks({ x: 0, y: 590, w: 400, h: 120, angle: -2, n: 60, len: 90, thick: 5, seed: 45 }), 0.9),
    // the light
    s('yellow', rough(cone, 2.4, 50, 12), 0.34),
    s('yellow', rough([[293, 318], [311, 318], [372, 640], [176, 640]], 2.4, 52, 12), 0.42),
    s('yellow', rough(round(262, 612, 150, 32), 2.6, 54), 0.9),
    s('yellowLight', rough(round(272, 609, 104, 19), 2.2, 56), 0.9),
    s('yellow', streaks({ x: 120, y: 640, w: 260, h: 60, angle: 0, n: 30, len: 90, thick: 3.4, seed: 57 }), 0.7),
    s('yellowLight', rough(round(302, 316, 34, 30), 2, 58), 0.45),
    // the lamp
    s('ink', rough([[352, 640], [354, 312], [348, 290], [330, 280], [306, 284], [306, 292], [329, 288], [342, 296], [345, 312], [342, 640]], 0.8, 60)),
    s('ink', rough([[336, 640], [340, 612], [356, 612], [360, 640]], 0.8, 61)),
    s('ink', rough([[282, 312], [290, 292], [314, 292], [322, 312]], 0.8, 62)),
    s('crease', rough(round(302, 316, 14, 9, 16), 0.8, 63)),
    // the figure and its shadow
    s('ink', rough(shadow(236, 616, 190, -0.62, 0.4), 1.2, 70), 0.8),
    s('ink', rough(figure(236, 618, 226), 0.7, 71, 5)),
    s('yellow', rough([[259, 448], [269, 455], [276, 474], [280, 500], [281, 512], [277, 500], [271, 476], [262, 458]], 0.6, 72, 5), 0.95),
    s('yellow', rough([[268, 417], [255, 409.6], [253, 401], [256, 409], [269, 414.6]], 0.4, 73, 5)),
    s('yellow', rough([[274, 532], [282, 588], [277, 590], [271, 534]], 0.6, 74, 6), 0.75),
  ]
}

function windowLit() {
  const panes = [[176, 372, 56, 74], [242, 372, 56, 74], [176, 456, 56, 86], [242, 456, 56, 86]]
  const dark = [[34, 372, 84, 150], [340, 372, 84, 150], [34, 160, 84, 120], [178, 160, 120, 120], [340, 160, 84, 120]]
  return [
    s('tealDark', rough(rect(-10, -10, 420, 740), 0)),
    s('teal', streaks({ x: 0, y: 0, w: 400, h: 720, angle: 2, n: 170, len: 100, thick: 8, seed: 4 }), 0.6),
    // courses of brick, caught here and there
    s('tealLight', Array.from({ length: 66 }, (_, i) => rough(rect(((i * 83) % 392) - 8, 130 + Math.floor((i * 37) % 58) * 9.6, 20, 6), 0.8, 80 + i, 7)).join(''), 0.42),
    s('ink', dark.map((q, i) => rough(rect(...q), 1.4, 10 + i)).join('')),
    s('teal', dark.map(([x, y, w, h], i) => rough([[x + 8, y + h - 8], [x + 8, y + 40], [x + 34, y + 8], [x + 52, y + 8]], 1.2, 15 + i)).join(''), 0.35),
    // light thrown on the wall
    s('yellow', rough([[150, 344], [324, 344], [352, 380], [352, 560], [326, 604], [148, 604], [120, 560], [120, 380]], 4, 21, 8), 0.2),
    s('red', rough(rect(158, 352, 158, 204), 1.6, 22)),
    s('yellow', rough(rect(172, 366, 130, 180), 1.2, 23)),
    s('yellowLight', rough(round(262, 414, 44, 50), 3, 24), 0.85),
    s('yellowLight', streaks({ x: 184, y: 400, w: 106, h: 120, angle: 86, n: 34, len: 60, thick: 5, seed: 25 }), 0.5),
    // curtains
    s('red', rough([[172, 366], [206, 366], [200, 420], [186, 470], [180, 546], [172, 546]], 1.4, 26)),
    s('red', rough([[302, 366], [276, 366], [280, 420], [292, 470], [296, 546], [302, 546]], 1.4, 27)),
    s('redDark', streaks({ x: 176, y: 412, w: 14, h: 100, angle: 86, n: 12, len: 70, thick: 3, seed: 28 }) + streaks({ x: 288, y: 412, w: 10, h: 100, angle: 94, n: 9, len: 70, thick: 3, seed: 29 }), 0.8),
    // someone at the window
    s('ink', rough(figure(238, 672, 252).filter(([, y]) => y < 546), 0.8, 30, 5)),
    // the frame
    s('ink', panes.map(([x, y, w, h], i) => rough([[x - 5, y - 6], [x + w + 5, y - 6], [x + w + 5, y + h + 5], [x - 5, y + h + 5], [x - 5, y - 6], [x, y], [x, y + h], [x + w, y + h], [x + w, y], [x, y]], 0.5, 31 + i, 8)).join('')),
    s('crease', rough([[148, 552], [326, 552], [330, 568], [144, 568]], 1.2, 36)),
    s('redDark', rough([[144, 568], [330, 568], [324, 578], [150, 578]], 1.2, 37)),
    // the fire stair
    s('ink', rough(rect(-10, 598, 420, 9), 0.9, 40) + rough(rect(-10, 566, 130, 4), 0.6, 41) + rough(rect(352, 566, 60, 4), 0.6, 42) + Array.from({ length: 9 }, (_, i) => rough(rect(4 + i * 14, 566, 3, 36), 0.5, 43 + i)).join('') + Array.from({ length: 5 }, (_, i) => rough(rect(354 + i * 13, 566, 3, 36), 0.5, 55 + i)).join('')),
    s('ink', rough([[352, 598], [364, 598], [250, 740], [238, 740]], 0.9, 60) + rough([[386, 598], [398, 598], [284, 740], [272, 740]], 0.9, 61) + Array.from({ length: 8 }, (_, i) => rough(rect(338 - i * 14, 616 + i * 17, 46, 4), 0.5, 62 + i)).join('')),
    s('yellow', rough([[160, 600], [312, 600], [312, 603], [160, 603]], 0.6, 75), 0.9),
  ]
}

function road() {
  return [
    s('red', rough(rect(-10, -10, 420, 740), 0)),
    s('redDark', streaks({ x: 0, y: 0, w: 400, h: 330, angle: -3, n: 100, len: 190, thick: 11, seed: 5 }), 0.62),
    s('redLight', streaks({ x: 0, y: 300, w: 400, h: 210, angle: -2, n: 60, len: 170, thick: 7, seed: 6 }), 0.55),
    s('yellow', rough(round(216, 446, 108), 2, 8)),
    s('yellowLight', rough(round(204, 436, 82, 86), 3, 9), 0.75),
    s('yellow', streaks({ x: 150, y: 380, w: 130, h: 130, angle: -20, n: 26, len: 56, thick: 5, seed: 10 }), 0.55),
    // cloud bars across the moon
    s('red', rough([[84, 420], [180, 412], [262, 418], [212, 428], [120, 430]], 1.4, 11) + rough([[196, 462], [300, 452], [384, 458], [310, 470], [240, 472]], 1.4, 12)),
    // hills
    s('teal', rough([[-10, 512], [40, 492], [92, 500], [150, 484], [214, 502], [270, 488], [330, 470], [410, 490], [410, 730], [-10, 730]], 2, 14)),
    s('tealDark', rough([[-10, 540], [70, 520], [150, 514], [216, 516], [290, 512], [360, 520], [410, 512], [410, 730], [-10, 730]], 2, 15)),
    s('teal', streaks({ x: 0, y: 530, w: 400, h: 180, angle: 6, n: 80, len: 70, thick: 5, seed: 16 }), 0.6),
    // the road
    s('slate', rough([[208, 514], [222, 514], [236, 548], [330, 730], [40, 730], [190, 548]], 1.6, 18)),
    s('inkSoft', streaks({ x: 120, y: 560, w: 160, h: 160, angle: 90, n: 30, len: 60, thick: 4, seed: 19 }), 0.8),
    s('yellow', [[213.6, 524, 2, 9], [212, 541, 3, 12], [209, 562, 4.4, 17], [205, 590, 6, 25], [199, 630, 8, 38], [190, 688, 11, 60]].map(([x, y, w, h], i) => rough([[x, y], [x + w, y], [x + w * 0.9 - h * 0.05, y + h], [x - w * 0.2 - h * 0.05, y + h]], 0.5, 20 + i, 7)).join('')),
    // poles and wires
    s('ink', [[356, 300, 640, 7, 60], [300, 398, 566, 4.4, 34], [268, 450, 536, 3, 20], [250, 478, 522, 2, 12]].map(([x, y0, y1, w, a], i) => rough(rect(x, y0, w, y1 - y0), 0.6, 30 + i) + rough(rect(x + w / 2 - a / 2, y0 + a * 0.24, a, w * 0.7), 0.5, 40 + i)).join('')),
    s('ink', 'M330 315Q316 392 285 407L285.6 408Q318 394 332 316ZM388 315Q340 420 317 407L317 408.4Q342 424 390 317ZM285 407Q276 452 259 455L259.4 456Q278 454 286.6 408ZM410 268Q398 306 388 315L389 316.6Q400 308 412 272ZM330 315Q380 330 412 300L412 302Q380 333 331 317Z'),
    // someone walking home
    s('ink', rough(shadow(204, 590, 120, -0.3, 0.5), 1, 50), 0.85),
    s('ink', rough(figure(204, 592, 166), 0.6, 51, 4)),
    s('yellow', rough([[224, 470], [230, 476], [236, 492], [239, 512], [234, 494], [228, 480]], 0.4, 52, 4), 0.95),
    s('ink', rough([[168, 526], [150, 524], [148, 554], [178, 557], [180, 528]], 0.8, 53)),
    // grass at the near edge
    s('ink', Array.from({ length: 54 }, (_, i) => { const r = dice(300 + i); const left = i % 2; const x = left ? r() * 78 : 316 + r() * 90; const h = 14 + r() * 30; const y = 726 - r() * 30; const l = (r() - 0.5) * 18; return `M${n1(x - 2.4)} ${n1(y)}L${n1(x + l)} ${n1(y - h)}L${n1(x + 2.4)} ${n1(y)}Z` }).join('')),
  ]
}

function door() {
  return [
    s('redDark', rough(rect(-10, -10, 420, 740), 0)),
    s('red', streaks({ x: 0, y: 0, w: 400, h: 600, angle: 88, n: 130, len: 150, thick: 10, seed: 3 }), 0.55),
    // wallpaper stripes
    s('ink', [14, 58, 102, 330, 374].map((x, i) => rough(rect(x, -10, 5, 594), 0.8, 5 + i)).join(''), 0.35),
    s('ink', rough([[-10, 596], [410, 596], [410, 730], [-10, 730]], 1.4, 12)),
    s('tealDark', streaks({ x: 0, y: 604, w: 400, h: 110, angle: 0, n: 60, len: 130, thick: 4, seed: 13 }), 0.9),
    s('teal', rough(rect(-10, 576, 420, 20), 1, 14)),
    // the frame, and the lit room beyond
    s('teal', rough(rect(134, 282, 176, 318), 1.4, 16)),
    s('tealLight', rough(rect(134, 282, 8, 318), 0.9, 17) + rough(rect(134, 282, 176, 7), 0.9, 18), 0.8),
    s('yellow', rough(rect(150, 298, 144, 302), 1, 20)),
    s('yellowLight', rough([[158, 304], [232, 304], [232, 600], [158, 600]], 2, 21), 0.8),
    s('yellow', streaks({ x: 154, y: 352, w: 82, h: 200, angle: 88, n: 34, len: 84, thick: 6, seed: 22 }), 0.6),
    // light across the boards
    s('yellow', rough([[150, 598], [238, 598], [196, 730], [-4, 730]], 1.8, 24), 0.95),
    s('yellowLight', rough([[160, 600], [216, 600], [150, 730], [50, 730]], 2.2, 25), 0.7),
    s('yellow', rough([[238, 598], [250, 598], [262, 730], [196, 730]], 1.8, 26), 0.25),
    // the door, ajar
    s('tealDark', rough([[294, 298], [236, 318], [236, 626], [294, 600]], 1.1, 28)),
    s('teal', rough([[284, 318], [248, 330], [248, 440], [284, 432]], 0.9, 29) + rough([[284, 452], [248, 461], [248, 602], [284, 587]], 0.9, 30)),
    s('yellow', rough([[236, 318], [240, 316.6], [240, 624], [236, 626]], 0.6, 31)),
    s('yellow', rough(round(245, 468, 4.6, 5, 12), 0.4, 32)),
    // someone on the threshold
    s('ink', rough(shadow(186, 612, 190, -0.72, 0.62), 1.2, 40), 0.9),
    s('ink', rough(figure(190, 614, 214), 0.7, 41, 5)),
    s('yellow', rough([[169, 452], [160, 458], [154, 474], [150, 500], [149, 512], [153, 498], [158, 478], [167, 460]], 0.6, 42, 5), 0.95),
    // a chair in the dark
    s('ink', rough([[330, 470], [338, 468], [344, 556], [392, 552], [394, 562], [386, 564], [390, 650], [382, 650], [376, 566], [350, 568], [352, 664], [343, 664], [340, 566]], 1, 44)),
    s('ink', rough([[332, 478], [392, 470], [393, 478], [333, 487]], 0.8, 45) + rough([[334, 504], [392, 497], [393, 504], [335, 512]], 0.8, 46) + rough([[386, 466], [393, 465], [396, 556], [389, 556]], 0.8, 47)),
  ]
}

const SCENES = { street, window: windowLit, road, door }
export const ALT = {
  street: 'A figure in a long coat under a street lamp at night',
  window: 'A figure at a lit window at night',
  road: 'A figure on a road toward a low moon',
  door: 'A figure in a doorway, light falling through a door left ajar',
}
const cache = {}
export const paint = (name) => (cache[name] ||= SCENES[name]())

// Wear, drawn over the painting on a 400 x 640 sheet stretched to the cover.
function wear() {
  const r = dice(77)
  const flecks = []
  const fleck = (x, y, a) => {
    const k = 5 + Math.floor(r() * 4)
    flecks.push(`M${Array.from({ length: k }, (_, i) => { const t = (i / k) * Math.PI * 2; const d = a * (0.4 + r() * 0.8); return `${n1(x + Math.cos(t) * d)} ${n1(y + Math.sin(t) * d * 0.8)}` }).join('L')}Z`)
  }
  for (let i = 0; i < 90; i++) {
    const side = i % 4
    const deep = Math.pow(r(), 3) * 16
    const along = r()
    const a = 0.5 + Math.pow(r(), 2) * 2.4
    if (side === 0) fleck(400 - deep, along * 640, a)
    else if (side === 1) fleck(along * 400, 640 - deep, a)
    else if (side === 2) fleck(along * 400, deep, a)
    else fleck(deep, along * 640, a)
  }
  // the corners have lost their colour
  for (const [x, y] of [[400, 0], [400, 640], [0, 640], [0, 0]]) for (let i = 0; i < 16; i++) fleck(x + (x ? -1 : 1) * Math.pow(r(), 2) * 30, y + (y ? -1 : 1) * Math.pow(r(), 2) * 30, 1 + r() * 3.4)
  for (let i = 0; i < 46; i++) fleck(27 + (r() - 0.5) * 9, r() * 640, 0.5 + r() * 1.3)

  // the crease beside the spine: where the cover has been bent back a thousand times
  const left = []
  const right = []
  for (let y = 0; y <= 640; y += 8) {
    const x = 27 + Math.sin(y / 90) * 1.2 + (r() - 0.5) * 1.6
    const w = 0.4 + Math.pow(r(), 2) * 2.6
    left.push(`${n1(x - w)} ${y}`)
    right.unshift(`${n1(x + w)} ${y}`)
  }
  const crease = `M${[...left, ...right].join('L')}Z`
  const line = (points, w, seed) => {
    const q = dice(seed)
    const a = []
    const b = []
    points.forEach(([x0, y0], i) => {
      const next = points[i + 1]
      if (!next) return
      for (let j = 0; j < 9; j++) {
        const t = j / 9
        const x = x0 + (next[0] - x0) * t + (q() - 0.5) * 2
        const y = y0 + (next[1] - y0) * t + (q() - 0.5) * 2
        const d = w * q()
        a.push(`${n1(x - d)} ${n1(y - d)}`)
        b.unshift(`${n1(x + d)} ${n1(y + d)}`)
      }
    })
    return `M${[...a, ...b].join('L')}Z`
  }
  return {
    flecks: flecks.join(''),
    crease,
    folds: line([[322, 640], [362, 596], [400, 570]], 1.1, 5) + line([[27, 206], [44, 198], [70, 201]], 0.7, 6) + line([[27, 424], [52, 431], [84, 428]], 0.7, 7),
    faint: line([[400, 52], [372, 30], [352, 0]], 0.8, 8) + line([[250, 640], [268, 604], [262, 566]], 0.5, 9),
  }
}
export const WEAR = wear()
