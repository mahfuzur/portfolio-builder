// Drawings that belong to the book itself rather than to any one item in it.
import { arc, random } from './rough'
import { box } from './library'

// ---- the opening: somebody at a desk by a window, seen from behind. 508 x 640
const VIEWS = {
  rooftops(p) {
    const roofs = [[80, 196, 62, 26], [136, 168, 58, 34], [196, 204, 50, 22], [240, 178, 54, 30], [296, 156, 56, 36], [348, 198, 46, 24], [386, 176, 44, 30]]
    roofs.forEach(([x, y, w, h], i) => {
      const x2 = Math.min(x + w, 430)
      const roof = [[x, y], [(x + x2) / 2, y - h], [x2, y]]
      p.mask([[x, 252], [x, y], [(x + x2) / 2, y - h], [x2, y], [x2, 252]])
      p.trace([[x, 250], [x, y], [(x + x2) / 2, y - h], [x2, y], [x2, 250]], { w: 1.9 })
      p.line(x, y, x2, y, { w: 1.4, passes: 1 })
      p.hatch(roof, { gap: 5, c: i % 3 === 1 ? 'red' : 'ink', angle: i % 2 ? 60 : -60, w: 1.1 })
      for (let yy = y + 12; yy < 236; yy += 21) for (let xx = x + 10; xx < x2 - 14; xx += 18) p.rect(xx, yy, 7, 9, { w: 1.1, passes: 1, a: 0.5 })
    })
    ;[[176, 138, 10, 18], [336, 126, 10, 20]].forEach(([x, y, w, h]) => box(p, x, y, w, h, { w: 1.6 }))
  },
  hills(p) {
    p.curve([[80, 176], [130, 138], [180, 160], [236, 118], [300, 150], [356, 122], [430, 160]], { w: 2 })
    p.hatch([[180, 160], [236, 118], [300, 150], [290, 184], [214, 188]], { gap: 7, angle: 60, w: 1.1, o: 0.6 })
    const near = [[80, 214], [140, 186], [210, 204], [290, 180], [360, 200], [430, 186]]
    p.curve(near, { w: 2.2 })
    p.hatch([...near, [430, 250], [80, 250]], { gap: 11, angle: 12, c: 'blue', w: 1.3, o: 0.7 })
    ;[[112, 200], [128, 194], [330, 194], [346, 198], [362, 201]].forEach(([x, y]) => {
      p.mask([[x - 8, y + 12], [x, y - 22], [x + 8, y + 12]])
      p.hatch([[x - 8, y + 12], [x, y - 22], [x + 8, y + 12]], { gap: 4 })
      p.poly([[x - 8, y + 12], [x, y - 22], [x + 8, y + 12]], { w: 1.5 })
    })
  },
  sea(p) {
    p.line(80, 158, 430, 157, { w: 2 })
    ;[176, 194, 212, 232].forEach((y, i) => {
      for (let x = 92 + i * 13; x < 400; x += 74 + i * 6) p.curve([[x, y], [x + 11, y - 5], [x + 24, y + 1], [x + 38, y - 4]], { c: 'blue', w: 1.9, passes: 1 })
    })
    p.curve([[80, 158], [104, 134], [136, 130], [160, 146], [178, 157]], { w: 1.8 })
    p.hatch([[80, 158], [104, 134], [136, 130], [160, 146], [178, 157]], { gap: 5 })
    const sail = [[312, 112], [342, 156], [312, 158]]
    p.mask(sail)
    p.poly(sail, { w: 1.9 })
    p.poly([[306, 120], [306, 158], [284, 157]], { w: 1.7 })
    p.hatch([[306, 120], [306, 158], [284, 157]], { gap: 4, c: 'red' })
    p.poly([[278, 163], [348, 162], [336, 174], [290, 174]], { w: 2 })
  },
}
export const VIEW_NAMES = Object.keys(VIEWS)
const VIEW_TEXT = { rooftops: 'rooftops', hills: 'hills', sea: 'the sea' }
export const deskText = (view) => `Pencil drawing of a person at a desk, seen from behind, with ${VIEW_TEXT[view]} outside the window`

const desk = (view) => (p) => {
  // window
  p.rect(66, 28, 376, 236, { w: 2.6 })
  p.rect(78, 40, 352, 212, { w: 1.4, passes: 1 })
  p.ellipse(384, 76, 21, 21, { c: 'red', w: 2 })
  p.hatch(arc(384, 76, 18, 18, 0, 330, 11), { c: 'red', gap: 5, w: 1.4 })
  VIEWS[view](p)
  ;[[116, 78], [142, 66], [168, 84]].forEach(([x, y]) => p.curve([[x - 9, y - 4], [x - 4, y - 6], [x, y], [x + 5, y - 7], [x + 10, y - 4]], { w: 1.6, passes: 1, a: 0.6 }))
  p.line(254, 30, 254, 262, { w: 2.2 })
  p.line(50, 268, 458, 266, { w: 3 })
  // desk
  p.line(4, 414, 504, 412, { w: 3 })
  p.line(6, 426, 502, 425, { w: 1.6 })
  ;[[40, 46, 2.4], [56, 60, 1.6], [466, 462, 2.4], [450, 448, 1.6]].forEach(([a, b, w]) => p.trace([[a, 428], [b, 620]], { w }))
  // a drawing board, propped up
  box(p, 142, 288, 224, 126, { w: 2.4 })
  p.rect(152, 298, 34, 24, { w: 1.7 })
  p.hatch([[152, 298], [186, 298], [186, 322], [152, 322]], { c: 'blue', gap: 5 })
  p.arrow([[169, 326], [168, 338], [170, 350]], { w: 1.7, head: 8 })
  p.rect(152, 354, 34, 24, { w: 1.7 })
  ;[[318, 304, 36], [318, 318, 26], [318, 332, 32]].forEach(([x, y, w]) => p.line(x, y, x + w, y, { w: 2, passes: 1 }))
  p.ellipse(338, 364, 16, 16, { c: 'red', w: 2 })
  // plant
  p.poly([[66, 372], [112, 372], [105, 412], [74, 412]], { w: 2.2 })
  p.hatch([[66, 372], [112, 372], [105, 412], [74, 412]], { gap: 6, angle: 90, c: 'red', w: 1.4 })
  ;[[[89, 370], [84, 338], [62, 316]], [[89, 370], [92, 330], [88, 298]], [[89, 370], [100, 342], [122, 326]]].forEach((l) => p.curve(l, { w: 2 }))
  ;[[60, 312, -8], [88, 294, 0], [124, 322, 8]].forEach(([x, y, t]) => {
    p.curve([[x - t, y + 14], [x - 11, y], [x + t / 2, y - 18], [x + 10, y - 2], [x - t, y + 14]], { w: 1.8 })
    p.hatch([[x - 8, y], [x, y - 14], [x + 8, y - 2], [x - t, y + 10]], { gap: 4, w: 1.1 })
  })
  // lamp
  p.curve([[396, 412], [398, 402], [420, 399], [442, 402], [444, 412]], { w: 2.4 })
  p.trace([[420, 400], [452, 336], [408, 290]], { w: 2.6 })
  p.ellipse(452, 336, 4, 4, { w: 1.8, passes: 1 })
  const shade = [[414, 274], [430, 296], [384, 326], [368, 298]]
  p.mask(shade)
  p.hatch(shade, { gap: 4.5, angle: 20 })
  p.poly(shade, { w: 2.4 })
  // whoever keeps the book
  const body = [[142, 520], [146, 430], [166, 386], [214, 364], [234, 352], [274, 352], [294, 364], [342, 386], [362, 430], [366, 520]]
  p.mask(body)
  p.hatch([[146, 506], [150, 434], [168, 392], [212, 370], [254, 384], [296, 370], [340, 392], [358, 434], [362, 506]], { gap: 8, angle: -50, w: 1.5, c: 'blue' })
  p.curve(body, { w: 2.8 })
  p.curve([[218, 364], [236, 380], [272, 380], [290, 364]], { w: 2 })
  p.curve([[178, 430], [174, 466], [180, 506]], { w: 1.8, passes: 1 })
  p.curve([[330, 430], [334, 466], [328, 506]], { w: 1.8, passes: 1 })
  p.mask(arc(254, 310, 37, 46, 0, 360, 14))
  const hair = [...arc(254, 306, 37, 44, 150, 390, 9), [280, 340], [254, 350], [228, 340]]
  p.hatch(hair, { gap: 3.4, angle: 74, w: 1.9, o: 0.95 })
  p.hatch(hair, { gap: 6, angle: -20, w: 1.3 })
  p.ellipse(254, 308, 37, 45, { w: 2.4 })
  p.curve([[216, 302], [207, 304], [210, 322], [219, 324]], { w: 2 })
  p.curve([[292, 302], [301, 304], [298, 322], [289, 324]], { w: 2 })
  // chair
  const back = [[176, 470], [186, 452], [254, 446], [322, 452], [332, 470], [328, 556], [254, 564], [180, 556]]
  p.mask(back)
  p.hatch(back, { gap: 7, angle: 45, w: 1.3 })
  p.curve([...back, back[0]], { w: 2.6 })
  p.trace([[254, 564], [254, 606]], { w: 4 })
  p.trace([[202, 628], [254, 604], [306, 628]], { w: 3.4 })
  ;[202, 254, 306].forEach((x) => p.ellipse(x, 632, 6, 6, { w: 2.2 }))
  p.line(120, 641, 400, 640, { w: 1.6, passes: 1 })
}
const desks = Object.fromEntries(VIEW_NAMES.map((v) => [v, desk(v)]))
export const deskFor = (view) => desks[view]

// 472 x 290: the plan, half of it crossed out. Only squiggles: it says nothing.
export const plan = (p) => {
  const sheet = [[62, 22], [380, 10], [394, 268], [74, 280]]
  p.poly(sheet, { w: 2.4 })
  p.curve([[352, 12], [356, 34], [383, 38]], { w: 1.8 })
  ;[60, 100, 140, 180, 222].forEach((y, i) => {
    const end = [330, 300, 344, 262, 310][i]
    p.rect(94, y - 14, 20, 20, { w: 2 })
    p.curve([[134, y], [180, y - 6], [220, y + 2], [(220 + end) / 2, y - 5], [end, y - 3]], { w: 2.4, a: 2 })
    if (i === 1 || i === 2) p.curve([[126, y + 3], [170, y - 10], [214, y + 7], [262, y - 9], [end + 8, y + 2]], { w: 3.2, c: 'red' })
    if (i === 0 || i === 3) p.trace([[95, y - 4], [103, y + 6], [121, y - 20]], { c: 'red', w: 3 })
  })
  p.curve([[132, 124], [180, 119], [240, 125]], { c: 'red', w: 2, passes: 1 })
  p.arrow([[352, 124], [420, 130], [424, 196], [352, 212]], { c: 'red', w: 2.6 })
  p.hatch([[134, 216], [306, 208], [308, 228], [136, 234]], { c: 'yellow', gap: 5, w: 3.4, angle: 4, o: 0.9 })
  p.arrow([[408, 78], [434, 62], [448, 70], [468, 60]], { c: 'blue', w: 2.8 })
}

// a pencil standing on its end: 64 wide, as tall as asked
const pencils = new Map()
export function pencil(c, tall, seed) {
  const key = `${c}:${tall}:${seed}`
  if (!pencils.has(key))
    pencils.set(key, (p) => {
      const r = random(seed + 3)
      const top = 62
      const b = tall - 6
      const shaft = [[10, top + 46], [54, top + 46], [54, b - 34], [10, b - 34]]
      p.hatch([[10, top + 46], [21, top + 46], [21, b - 34], [10, b - 34]], { c, gap: 4, angle: 62, w: 2, o: 0.95 })
      p.hatch([[43, top + 46], [54, top + 46], [54, b - 34], [43, b - 34]], { c, gap: 4, angle: -62, w: 2, o: 0.95 })
      p.poly(shaft, { w: 2.4 })
      p.line(21, top + 48, 21, b - 36, { w: 1.2, passes: 1 })
      p.line(43, top + 48, 43, b - 36, { w: 1.2, passes: 1 })
      p.trace([[10, top + 46], [32, top], [54, top + 46]], { w: 2.4 })
      p.hatch([[25, top + 16], [32, top], [39, top + 16]], { c, gap: 2, w: 2.6, o: 1 })
      p.line(25, top + 16, 39, top + 16, { w: 1.4, passes: 1 })
      // ferrule and rubber
      p.rect(9, b - 34, 46, 16, { w: 2 })
      p.line(10, b - 26, 54, b - 26, { w: 1.2, passes: 1 })
      p.curve([[10, b - 18], [10, b - 4], [20, b], [44, b], [54, b - 4], [54, b - 18]], { w: 2.3 })
      p.hatch([[11, b - 17], [53, b - 17], [52, b - 3], [12, b - 3]], { c: 'red', gap: 5, w: 1.6 })
      // what it draws like
      const dx = r() > 0.5 ? 1 : -1
      p.curve([0, 1, 2, 3, 4, 5].map((i) => [32 + dx * (i % 2 ? 20 : -20) * (0.5 + r() * 0.5), top - 8 - i * 10]), { c, w: 2.6 })
    })
  return pencils.get(key)
}

// ---- the last spread: a tangle, pulled out into straight lines under each link
const knot = (x, y, k) => {
  const pts = []
  for (let i = 0; i <= 74; i++) {
    const a = i * 0.93
    const r = 58 + 22 * Math.sin(i * 0.37)
    pts.push([x + (Math.cos(a) * r + Math.cos(i * 0.29) * 34) * 1.12 * k, y + (Math.sin(a) * r * (0.72 + 0.28 * Math.sin(i * 0.21)) + Math.sin(i * 0.43) * 30) * k])
  }
  return pts
}
// whole left page, 620 x 800; the loose end leaves for the next page at height y
const tangles = new Map()
export function tangle(y) {
  if (!tangles.has(y))
    tangles.set(y, (p) => {
      p.curve([[74, 640], [112, 610], [128, 560], ...knot(286, 470, 1.55), [430, 520], [486, 470], [452, 400], [410, 340], [440, 268], [520, y + 8], [590, y], [654, y]], { w: 2.6, a: 1.4 })
      p.curve(knot(292, 474, 1.3).slice(8, 40), { c: 'blue', w: 2, a: 1.4 })
      p.curve([[150, 600], [230, 626], [330, 622], [420, 590]], { w: 1.6, passes: 1, c: 'soft' })
      p.hatch([[160, 604], [240, 622], [340, 620], [410, 594], [380, 634], [230, 640]], { gap: 7, o: 0.5 })
    })
  return tangles.get(y)
}
// 472 x 260, for the pad
export const smallTangle = (p) => p.curve([[2, 214], [28, 186], ...knot(200, 128, 1), [330, 160], [386, 176], [430, 214], [470, 236]], { w: 2.4, a: 1.4 })

// whole right page: in from the wire at the first line, and back and forth under every link
const strings = new Map()
export function string(ys) {
  const key = ys.join()
  if (!strings.has(key))
    strings.set(key, (p) => {
      const pts = [[-34, ys[0]], [30, ys[0] + 1]]
      ys.forEach((y, i) => {
        const run = [76, 220, 380, 530]
        const xs = i % 2 ? run.slice().reverse() : run
        xs.forEach((x) => pts.push([x, y + p.j(1.5)]))
        const next = ys[i + 1]
        if (next) pts.push(i % 2 ? [38, y + (next - y) * 0.3] : [568, y + (next - y) * 0.3], i % 2 ? [40, y + (next - y) * 0.78] : [566, y + (next - y) * 0.78])
      })
      const end = ys[ys.length - 1]
      const left = ys.length % 2 === 0
      const from = left ? 50 : 556
      if (end < 640) pts.push([from, end + 24], [left ? 110 : 500, end + 52], [left ? 200 : 410, end + 44])
      p.curve(pts, { w: 2.6, a: 0.7 })
      if (end < 640) plane(p.place(left ? 196 : 300, end + 6, 0.24))
    })
  return strings.get(key)
}

// 502 x 190
export const plane = (p) => {
  const tip = [470, 22]
  p.trace([tip, [330, 74], [378, 96], tip], { w: 2.6 })
  p.trace([[378, 96], [384, 142], [402, 106], tip], { w: 2.6 })
  p.trace([[402, 106], [440, 122], tip], { w: 2.6 })
  p.hatch([tip, [378, 96], [384, 142], [402, 106]], { gap: 5, c: 'blue' })
}

// ---- lines somebody else can finish. 472 x 300
export const STARTS = [
  (p) => {
    p.curve([[152, 214], [110, 196], [118, 146], [164, 144], [178, 92], [242, 82], [272, 118]], { w: 2.6, c: 'soft' })
    p.curve([[152, 214], [200, 216], [248, 215]], { w: 2.6, c: 'soft' })
  },
  (p) => {
    p.trace([[120, 220], [120, 110], [220, 50], [270, 82]], { w: 2.6, c: 'soft' })
    p.trace([[120, 220], [226, 219]], { w: 2.6, c: 'soft' })
    p.rect(150, 140, 40, 40, { w: 2.2, c: 'soft' })
  },
  (p) => {
    p.ellipse(230, 140, 80, 80, { w: 2.6, c: 'soft' })
    p.ellipse(204, 122, 4, 7, { w: 2.6, c: 'soft' })
  },
  (p) => {
    p.curve([[90, 210], [140, 150], [190, 176], [236, 96], [268, 140]], { w: 2.6, c: 'soft' })
    p.line(90, 212, 300, 210, { w: 2, c: 'soft' })
  },
]

// ---- small marks
export const underline = (p) => {
  p.curve([[4, 9], [80, 5], [170, 8], [260, 4], [296, 6]], { c: 'red', w: 3, a: 0.8 })
  p.curve([[60, 14], [150, 11], [244, 12]], { c: 'red', w: 2, passes: 1 })
}
export const rule = (p) => p.curve([[2, 6], [80, 4], [170, 7], [298, 5]], { w: 2.4, a: 0.7 })
export const smile = (p) => {
  p.ellipse(50, 50, 38, 38, { w: 2.6 })
  p.ellipse(37, 42, 2.6, 4, { w: 2.6, passes: 1 })
  p.ellipse(63, 42, 2.6, 4, { w: 2.6, passes: 1 })
  p.curve([[31, 58], [42, 70], [58, 70], [69, 57]], { w: 2.6 })
}

// ---- marks on the route, 120 x 100
export const schoolbooks = (p) => {
  ;[[14, 74, 92, 20, 'red'], [22, 54, 78, 20, 'blue'], [18, 35, 84, 19, null]].forEach(([x, y, w, h, c]) => box(p, x, y, w, h, { w: 2.3, hatch: c ? { gap: 5, c } : null }))
  const cap = [[60, 2], [100, 15], [60, 29], [20, 15]]
  p.mask(cap)
  p.poly(cap, { w: 2.4 })
  p.curve([[60, 15], [86, 20], [90, 38]], { w: 2, passes: 1, c: 'red' })
}
// a few small stops run together, standing for the years before
export const stretch = (p) => {
  p.mask(arc(60, 50, 46, 38, 0, 345, 16))
  ;[[26, 34], [54, 62], [88, 40]].forEach(([x, y], i) => {
    p.ellipse(x, y, 7, 7, { w: 2.4 })
    p.hatch(arc(x, y, 6, 6, 0, 330, 8), { c: ['red', 'blue', 'ink'][i], gap: 3, w: 2 })
  })
  ;[[34, 42, 46, 55], [62, 58, 80, 45], [10, 24, 18, 29], [97, 44, 108, 52]].forEach((l) => p.line(...l, { c: 'red', w: 2.6, passes: 1 }))
}
// 40 x 200: a stretch of trail, for narrow pages
export const trail = (p) => {
  for (let y = 6; y < 194; y += 20) p.line(20 + Math.sin(y / 30) * 9, y, 20 + Math.sin((y + 11) / 30) * 9, y + 11, { c: 'red', w: 3, passes: 1 })
}
