// The sketch library: generic subjects, each drawn in a 440 x 440 square from
// rough lines. A project or a job finds its sketch by the words in its title;
// when nothing fits, a thumbnail of boxes and arrows is made up from its name.
import { arc, hash, random } from './rough'

export const box = (p, x, y, w, h, o = {}) => {
  const b = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
  p.mask(b, o.fill)
  if (o.hatch) p.hatch(b, o.hatch)
  p.rect(x, y, w, h, o)
}
const shape = (p, pts, o = {}) => {
  p.mask(pts)
  if (o.hatch) p.hatch(pts, o.hatch)
  p.poly(pts, o)
}
const blob = (p, pts, o = {}) => {
  p.mask(pts)
  if (o.hatch) p.hatch(pts, o.hatch)
  p.curve([...pts, pts[0], pts[1]], o)
}
const round = (p, x, y, rx, ry = rx, o = {}) => {
  const pts = arc(x, y, rx, ry, 0, 345, 18)
  p.mask(pts)
  if (o.hatch) p.hatch(pts, o.hatch)
  p.ellipse(x, y, rx, ry, o)
}
const ground = (p, y = 400, o = {}) => p.line(10, y, 430, y - 2, { w: 2.8, ...o })
const ripples = (p, x, y, w, n, o = {}) => {
  for (let i = 0; i < n; i++) {
    const a = x + ((i * 37) % 50)
    const l = w - ((i * 53) % 90)
    p.curve([[a, y + i * 17], [a + l * 0.25, y - 5 + i * 17], [a + l * 0.5, y + 3 + i * 17], [a + l * 0.75, y - 4 + i * 17], [a + l, y + i * 17]], { c: 'blue', w: 2, passes: 1, ...o })
  }
}
const cloud = (p, x, y, k = 1, o = {}) =>
  blob(p, [[0, 34], [-14, 18], [6, 4], [24, -14], [54, -16], [70, 0], [96, 2], [104, 22], [90, 36], [46, 38]].map(([a, b]) => [x + a * k, y + b * k]), { w: 2, ...o })
const leaf = (p, x, y, a, l, o = {}) => {
  const c = Math.cos(a)
  const s = Math.sin(a)
  const at = (u, v) => [x + u * c - v * s, y + u * s + v * c]
  const pts = [at(0, 0), at(l * 0.35, -l * 0.2), at(l * 0.7, -l * 0.16), at(l, 0), at(l * 0.7, l * 0.16), at(l * 0.35, l * 0.2)]
  p.mask(pts)
  if (o.hatch) p.hatch(pts, { gap: 6, ...o.hatch })
  p.curve([...pts, pts[0]], { w: 2.2, ...o })
  p.trace([at(0, 0), at(l * 0.9, 0)], { w: 1.4, passes: 1 })
}
const lines = (p, x, y, w, n, gap = 18, o = {}) => {
  for (let i = 0; i < n; i++) p.line(x, y + i * gap, x + w * [1, 0.86, 0.94, 0.62, 0.9, 0.74][i % 6], y + i * gap, { w: 2, passes: 1, ...o })
}
const tick = (p, x, y, k = 1, o = {}) => p.trace([[x, y], [x + 8 * k, y + 10 * k], [x + 26 * k, y - 16 * k]], { c: 'red', w: 3, ...o })
// a treetop: a ring of small bumps
const crown = (p, x, y, r, o) => {
  const n = r > 50 ? 9 : 7
  const pts = []
  for (let i = 0; i < n; i++)
    [[0.06, 0.9], [0.3, 1.06], [0.7, 1.08], [0.94, 0.92]].forEach(([d, k]) => {
      const a = ((i + d) / n) * Math.PI * 2 + r
      pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k * 0.94])
    })
  blob(p, pts, { a: 0.8, ...o })
}

// name: [what a screen reader says, keywords, drawing]
const SKETCHES = {
  bridge: ['a bridge over water', 'bridge boardwalk walkway pier crossing viaduct footbridge causeway jetty', (p) => {
    p.curve([[10, 210], [120, 190], [220, 184], [320, 190], [430, 210]], { w: 3 })
    p.curve([[10, 236], [120, 216], [220, 210], [320, 216], [430, 236]], { w: 2.6 })
    p.hatch([[10, 212], [120, 192], [220, 186], [320, 192], [430, 212], [430, 234], [320, 214], [220, 208], [120, 214], [10, 234]], { gap: 7, angle: 80 })
    p.curve([[10, 160], [120, 140], [220, 134], [320, 140], [430, 160]], { w: 2.4 })
    for (let i = 0; i < 12; i++) {
      const x = 22 + i * 36
      const d = ((x - 220) / 210) ** 2 * 26
      p.line(x, 134 + d, x, 186 + d, { w: 1.8, passes: 1 })
    }
    ;[[92, 218], [220, 212], [348, 218]].forEach(([x, y]) => {
      box(p, x - 13, y, 26, 130, { hatch: { gap: 7, angle: 50 } })
      p.line(x - 13, y + 60, x - 60, y + 4, { w: 2 })
      p.line(x + 13, y + 60, x + 60, y + 4, { w: 2 })
    })
    ripples(p, 14, 330, 390, 5)
    cloud(p, 70, 50)
    cloud(p, 290, 32, 0.8)
    ;[[200, 78], [230, 66], [256, 84]].forEach(([x, y]) => p.curve([[x - 11, y - 5], [x - 4, y - 7], [x, y], [x + 6, y - 8], [x + 12, y - 5]], { w: 1.8, passes: 1 }))
    ;[36, 50, 402, 416].forEach((x, i) => p.curve([[x, 340], [x + (i % 2 ? 5 : -5), 310], [x + (i % 2 ? 12 : -8), 282]], { w: 2 }))
  }],
  scales: ['a pair of scales', 'scales law legal justice court policy compliance balance ethics audit tax', (p) => {
    p.line(220, 60, 220, 350, { w: 4 })
    p.line(212, 90, 212, 346, { w: 1.8, passes: 1 })
    round(p, 220, 54, 15, 15, { hatch: { c: 'red', gap: 5 } })
    p.curve([[72, 122], [140, 96], [220, 88], [300, 84], [370, 92]], { w: 4 })
    ;[[72, 122, 74], [370, 92, 74]].forEach(([x, y, r], i) => {
      p.line(x, y, x - 58, y + 130, { w: 1.8 })
      p.line(x, y, x + 58, y + 130, { w: 1.8 })
      const bowl = [[x - r, y + 130], ...arc(x, y + 130, r, 44, 180, 0, 8)]
      shape(p, bowl, { w: 2.6, hatch: { c: i ? 'blue' : 'ink', gap: 6 } })
    })
    box(p, 36, 212, 34, 38, { hatch: { c: 'red', gap: 5 } })
    box(p, 74, 222, 28, 28, { w: 2.2 })
    round(p, 370, 204, 17, 17, { hatch: { c: 'yellow', gap: 5, w: 2.2 } })
    shape(p, [[150, 372], [172, 346], [268, 346], [290, 372]], { w: 2.6, hatch: { gap: 6 } })
    shape(p, [[122, 398], [128, 372], [312, 372], [318, 398]], { w: 2.6 })
    ground(p)
  }],
  map: ['a folded map with a dotted route', 'map maps atlas navigation route travel tourism geography place places survey city town district plan', (p) => {
    const folds = [[[30, 96], [122, 66], [122, 350], [30, 382]], [[122, 66], [220, 98], [220, 382], [122, 350]], [[220, 98], [318, 66], [318, 350], [220, 382]], [[318, 66], [410, 96], [410, 382], [318, 350]]]
    folds.forEach((f, i) => shape(p, f, { w: 2.6, hatch: i % 2 ? { gap: 12, w: 1, angle: 70, o: 0.45 } : null }))
    p.curve([[34, 210], [80, 190], [124, 214], [180, 252], [224, 238], [280, 204], [330, 226], [406, 204]], { c: 'blue', w: 3 })
    p.curve([[34, 230], [82, 210], [126, 234], [180, 270], [226, 258], [282, 224], [332, 246], [406, 224]], { c: 'blue', w: 2 })
    ;[[70, 330], [92, 312], [118, 306], [146, 312], [170, 326], [198, 330], [226, 318], [248, 300], [268, 284], [292, 280], [314, 270], [330, 160], [336, 184], [334, 208], [330, 232], [322, 252]].forEach(([x, y]) => p.line(x, y, x + 10, y - 5, { c: 'red', w: 3.2, passes: 1 }))
    p.trace([[58, 322], [76, 342]], { c: 'red', w: 4 })
    p.trace([[76, 322], [58, 342]], { c: 'red', w: 4 })
    blob(p, [[330, 146], [308, 112], [312, 84], [332, 74], [352, 84], [354, 112]], { w: 2.6, hatch: { c: 'red', gap: 5 } })
    round(p, 332, 102, 9, 9, { w: 2 })
    ;[[60, 140], [84, 128], [160, 140], [184, 154], [250, 140]].forEach(([x, y]) => p.trace([[x - 11, y + 14], [x, y - 8], [x + 11, y + 14]], { w: 2 }))
    ;[[160, 196], [366, 290], [384, 304], [362, 316]].forEach(([x, y]) => p.rect(x, y, 13, 11, { w: 1.6 }))
  }],
  letter: ['an open envelope with a letter', 'letter mail email newsletter message post postal inbox campaign correspondence invitation', (p) => {
    p.poly([[56, 210], [220, 96], [384, 210]], { w: 2.6 })
    p.hatch([[56, 210], [220, 96], [384, 210]], { gap: 8 })
    const page = [[104, 60], [330, 50], [340, 300], [112, 306]]
    shape(p, page, { w: 2.4 })
    lines(p, 134, 96, 172, 6, 20)
    p.curve([[136, 226], [160, 210], [176, 232], [196, 212], [220, 226]], { c: 'blue', w: 2.8 })
    const front = [[56, 210], [220, 308], [384, 210], [384, 390], [56, 390]]
    p.mask(front)
    p.poly(front, { w: 2.8 })
    p.trace([[58, 388], [180, 286]], { w: 2.2 })
    p.trace([[382, 388], [260, 286]], { w: 2.2 })
    p.hatch([[58, 386], [180, 288], [220, 308], [260, 288], [382, 386]], { gap: 11, w: 1.1, o: 0.5 })
    box(p, 284, 70, 34, 40, { w: 2, hatch: { c: 'red', gap: 5 } })
  }],
  toolbox: ['a toolbox', 'toolbox tool tools toolkit repair maintenance kit utility fix workshop joinery carpentry builder construction', (p) => {
    p.trace([[128, 210], [128, 128], [312, 128], [312, 210]], { w: 5 })
    p.trace([[142, 210], [142, 142], [298, 142], [298, 210]], { w: 2 })
    // hammer, screwdriver and rule, sticking out
    shape(p, [[70, 210], [96, 74], [110, 78], [88, 210]], { w: 2.2, hatch: { c: 'yellow', gap: 5, w: 2 } })
    shape(p, [[64, 66], [74, 44], [140, 58], [138, 82]], { w: 2.4, hatch: { gap: 4 } })
    shape(p, [[334, 210], [330, 104], [352, 104], [356, 210]], { w: 2.2, hatch: { c: 'red', gap: 5 } })
    p.line(341, 104, 340, 44, { w: 4 })
    shape(p, [[212, 210], [214, 90], [244, 90], [244, 210]], { w: 2.2 })
    for (let y = 102; y < 206; y += 12) p.line(215, y, y % 24 ? 224 : 230, y, { w: 1.6, passes: 1 })
    box(p, 36, 206, 368, 50, { w: 2.8 })
    box(p, 52, 256, 336, 142, { w: 2.8, hatch: { c: 'blue', gap: 9, angle: 45 } })
    box(p, 194, 238, 52, 44, { w: 2.6 })
    p.line(208, 262, 232, 262, { w: 3 })
    ground(p)
  }],
  plant: ['a potted plant', 'plant plants garden gardens gardening grow leaf green botanical nursery flower florist schoolyard yard farm crop allotment', (p) => {
    p.curve([[220, 290], [214, 220], [222, 150], [216, 70]], { w: 3.4 })
    p.curve([[219, 250], [176, 214], [128, 200]], { w: 2.4 })
    p.curve([[219, 226], [268, 186], [316, 170]], { w: 2.4 })
    ;[[216, 74, -1.6, 62], [217, 112, -2.5, 78], [219, 122, -0.55, 80], [216, 170, 3.6, 76], [222, 176, -0.2, 70], [130, 200, 3.4, 72], [168, 210, -1.9, 66], [314, 170, -0.5, 74], [272, 184, 0.9, 62], [218, 244, 0.5, 64]].forEach(([x, y, a, l], i) =>
      leaf(p, x, y, a, l, { hatch: i % 3 ? { angle: 30 + i * 20 } : { c: 'blue', angle: 40 } })
    )
    shape(p, [[134, 306], [146, 398], [294, 398], [306, 306]], { w: 2.8, hatch: { c: 'red', gap: 8, angle: 80 } })
    box(p, 124, 280, 192, 30, { w: 2.8 })
    ground(p)
    shape(p, [[338, 398], [334, 356], [372, 356], [368, 398]], { w: 2, hatch: { gap: 6 } })
    p.curve([[352, 356], [350, 336], [340, 326]], { w: 2 })
    p.curve([[353, 344], [362, 332], [372, 330]], { w: 2 })
  }],
  tree: ['trees in a park with a bench', 'tree trees park parks forest wood woods woodland orchard nature landscape grove', (p) => {
    p.curve([[176, 398], [186, 330], [178, 250]], { w: 3 })
    p.curve([[216, 398], [206, 330], [210, 250]], { w: 3 })
    p.hatch([[178, 396], [188, 330], [182, 250], [208, 250], [204, 330], [214, 396]], { gap: 5, angle: 80 })
    crown(p, 118, 200, 66, { w: 2.6, hatch: { gap: 9, angle: 40 } })
    crown(p, 262, 196, 74, { w: 2.6, hatch: { gap: 9, angle: 40 } })
    crown(p, 192, 124, 92, { w: 2.8, hatch: { gap: 11, angle: -45 } })
    p.hatch(arc(214, 146, 60, 54, -30, 130, 8), { c: 'blue', gap: 7 })
    crown(p, 384, 290, 38, { w: 2.2, hatch: { gap: 7 } })
    p.line(384, 324, 384, 396, { w: 3 })
    // the bench
    ;[312, 326, 344].forEach((y) => p.line(38, y, 138, y - 2, { w: 3 }))
    p.trace([[48, 306], [52, 396]], { w: 2.6 })
    p.trace([[128, 306], [124, 396]], { w: 2.6 })
    ground(p)
    p.curve([[230, 398], [270, 414], [330, 416], [420, 432]], { w: 2, passes: 1 })
    ;[[286, 392], [300, 390], [316, 393]].forEach(([x, y]) => p.line(x, y, x + 3, y - 14, { w: 1.8, passes: 1 }))
  }],
  house: ['a house', 'house home homes housing cottage cabin shed barn estate property rental hotel hostel villa', (p) => {
    box(p, 80, 200, 280, 196, { w: 2.8 })
    shape(p, [[52, 206], [136, 84], [304, 84], [388, 206]], { w: 2.8, hatch: { c: 'red', gap: 9, angle: -58 } })
    box(p, 280, 50, 36, 70, { w: 2.4, hatch: { gap: 6 } })
    p.curve([[298, 44], [290, 26], [306, 14], [298, -4]], { w: 2, passes: 1 })
    box(p, 192, 288, 56, 108, { w: 2.4, hatch: { c: 'blue', gap: 6 } })
    p.ellipse(238, 344, 3, 3, { w: 2, passes: 1 })
    ;[[106, 236], [278, 236], [106, 316], [278, 316]].forEach(([x, y], i) => {
      box(p, x, y, 56, 48, { w: 2.2, hatch: i === 1 ? { c: 'yellow', gap: 5, w: 2.4, o: 1 } : null })
      p.line(x + 28, y, x + 28, y + 48, { w: 1.6, passes: 1 })
      p.line(x, y + 24, x + 56, y + 24, { w: 1.6, passes: 1 })
    })
    ground(p, 398)
    crown(p, 34, 356, 32, { w: 2.2, hatch: { gap: 7 } })
    crown(p, 404, 364, 26, { w: 2.2, hatch: { gap: 7 } })
  }],
  boat: ['a sailing boat', 'boat boats ship ships harbour harbor ferry sea port sail sailing marina ocean coast fishing maritime yacht dock', (p) => {
    p.line(216, 40, 216, 300, { w: 3.6 })
    const main = [[226, 54], [350, 268], [226, 276]]
    shape(p, main, { w: 2.6, hatch: { gap: 11, angle: 64, w: 1.1 } })
    shape(p, [[206, 78], [206, 274], [96, 270]], { w: 2.6, hatch: { c: 'red', gap: 9, angle: -62 } })
    p.trace([[216, 40], [250, 48], [216, 58]], { c: 'red', w: 2.4 })
    const hull = [[62, 296], [386, 288], [340, 352], [116, 356]]
    shape(p, hull, { w: 3, hatch: { gap: 7, angle: 8 } })
    p.line(76, 312, 374, 304, { w: 2 })
    ripples(p, 8, 364, 400, 4)
    round(p, 372, 84, 30, 30, { c: 'red', w: 2, hatch: { c: 'yellow', gap: 6, w: 2.2 } })
    ;[[60, 90], [92, 76], [48, 130]].forEach(([x, y]) => p.curve([[x - 13, y - 6], [x - 5, y - 9], [x, y], [x + 7, y - 10], [x + 15, y - 6]], { w: 2, passes: 1 }))
  }],
  book: ['a stack of books, one lying open', 'book books library reading publishing publisher story stories manual documentation docs handbook editor novel writing archive', (p) => {
    p.curve([[222, 190], [170, 150], [104, 150], [46, 168]], { w: 2.8 })
    p.curve([[222, 190], [276, 146], [340, 146], [398, 162]], { w: 2.8 })
    p.trace([[46, 168], [40, 54]], { w: 2.6 })
    p.trace([[398, 162], [402, 48]], { w: 2.6 })
    p.curve([[40, 54], [104, 36], [172, 42], [222, 78]], { w: 2.6 })
    p.curve([[402, 48], [340, 32], [272, 38], [222, 78]], { w: 2.6 })
    p.line(222, 78, 222, 190, { w: 2.6 })
    p.hatch([[196, 60], [222, 78], [222, 188], [196, 170]], { gap: 6, angle: 80 })
    for (let i = 0; i < 5; i++) {
      p.curve([[62, 74 + i * 18], [106, 62 + i * 18], [i === 4 ? 140 : 188, 72 + i * 18]], { w: 1.8, passes: 1 })
      if (i > 2) p.curve([[252, 74 + i * 18], [320, 56 + i * 18], [384, 66 + i * 18]], { w: 1.8, passes: 1 })
    }
    p.hatch([[258, 66], [330, 52], [334, 96], [260, 108]], { c: 'blue', gap: 6 })
    ;[[70, 212, 300, 50, 'red'], [96, 262, 290, 44, null], [56, 306, 310, 48, 'blue'], [84, 354, 270, 44, null]].forEach(([x, y, w, h, c]) => {
      box(p, x, y, w, h, { w: 2.8, hatch: c ? { gap: 8, c } : null })
      p.line(x + 30, y, x + 30, y + h, { w: 2, passes: 1 })
      p.line(x + 42, y, x + 42, y + h, { w: 2, passes: 1 })
    })
    ground(p)
  }],
  camera: ['a camera', 'camera photo photos photography photographer film video image images picture cinema movie footage', (p) => {
    shape(p, [[148, 130], [170, 84], [270, 84], [292, 130]], { w: 2.6, hatch: { gap: 7 } })
    box(p, 40, 128, 360, 230, { w: 3 })
    p.hatch([[42, 180], [398, 180], [398, 312], [42, 312]], { gap: 7, angle: 62, w: 1.2 })
    p.line(40, 180, 400, 178, { w: 2.2 })
    p.line(40, 312, 400, 311, { w: 2.2 })
    round(p, 220, 246, 92, 92, { w: 3 })
    round(p, 220, 246, 72, 72, { w: 2.2, hatch: { gap: 6 } })
    round(p, 220, 246, 46, 46, { w: 2.4, hatch: { c: 'blue', gap: 5 } })
    p.curve([[196, 228], [204, 214], [222, 208]], { w: 3, passes: 1 })
    box(p, 60, 106, 52, 24, { w: 2.4, hatch: { c: 'red', gap: 5 } })
    box(p, 328, 142, 50, 26, { w: 2 })
    p.curve([[42, 150], [2, 210], [14, 320], [70, 396], [150, 414]], { w: 3.4 })
    p.curve([[398, 150], [434, 214], [426, 330], [380, 396]], { w: 3.4 })
  }],
  music: ['a guitar', 'music musician song songs audio sound concert band guitar record radio podcast choir orchestra festival', (p) => {
    const body = [[176, 224], [142, 240], [138, 268], [106, 296], [92, 344], [122, 396], [186, 408], [236, 380], [250, 334], [278, 318], [290, 284], [262, 246], [222, 232]]
    blob(p, body, { w: 3, hatch: { c: 'red', gap: 9 } })
    round(p, 200, 300, 34, 34, { w: 2.6, hatch: { gap: 4 } })
    shape(p, [[210, 288], [336, 78], [354, 90], [232, 302]], { w: 2.6, hatch: { gap: 12, angle: 32 } })
    shape(p, [[332, 76], [352, 30], [388, 52], [358, 92]], { w: 2.6 })
    ;[[344, 44], [354, 62], [374, 50], [366, 72]].forEach(([x, y]) => p.ellipse(x, y, 4, 4, { w: 1.8, passes: 1 }))
    ;[0, 5, 10].forEach((d) => p.line(146 + d, 356 + d * 0.6, 338 + d, 80 + d * 0.6, { w: 1.3, passes: 1 }))
    p.line(134, 344, 164, 366, { w: 5 })
    ;[[66, 130, 1], [350, 230, 0.8]].forEach(([x, y, k]) => {
      p.hatch(arc(x, y + 50 * k, 13, 10, 0, 330, 10), { c: 'blue', gap: 3, w: 2.4, o: 1 })
      p.ellipse(x, y + 50 * k, 14, 10, { c: 'blue', w: 2.2 })
      p.trace([[x + 13, y + 48 * k], [x + 13, y - 20], [x + 38, y - 10], [x + 38, y + 10]], { c: 'blue', w: 2.8 })
    })
  }],
  cup: ['a cup and a coffee pot', 'cup cafe café coffee tea kitchen restaurant food bar bistro barista drink brewery dining catering cook chef', (p) => {
    shape(p, [[222, 170], [244, 104], [350, 104], [372, 170]], { w: 2.6, hatch: { gap: 7 } })
    shape(p, [[222, 172], [372, 172], [392, 396], [204, 396]], { w: 3, hatch: { c: 'blue', gap: 10, angle: 70 } })
    p.ellipse(297, 94, 12, 11, { w: 2.6 })
    p.trace([[222, 176], [184, 150], [198, 206]], { w: 2.8 })
    p.curve([[374, 190], [426, 196], [430, 290], [388, 330]], { w: 5 })
    const cup = [[50, 296], [192, 296], [180, 366], [152, 392], [90, 392], [62, 366]]
    shape(p, cup, { w: 3 })
    p.hatch([[130, 300], [190, 300], [178, 364], [150, 390], [120, 390]], { gap: 6 })
    p.ellipse(121, 296, 71, 13, { w: 2.4 })
    p.curve([[52, 312], [18, 312], [20, 352], [62, 356]], { w: 3.4 })
    p.ellipse(120, 400, 96, 10, { w: 2.4 })
    ;[88, 120, 152].forEach((x, i) => p.curve([[x, 270], [x - 11, 246], [x + 9, 222], [x - 4, 190 - (i % 2) * 18]], { c: 'red', w: 2.4 }))
    ground(p, 412)
  }],
  bread: ['a loaf of bread', 'bread bakery baker bake baking pastry flour loaf cake patisserie', (p) => {
    const loaf = [[46, 330], [40, 256], [84, 196], [170, 164], [270, 162], [356, 196], [402, 258], [394, 330], [220, 346]]
    blob(p, loaf, { w: 3 })
    p.hatch([[48, 326], [44, 290], [392, 290], [390, 326], [220, 344]], { gap: 6 })
    ;[112, 186, 260, 334].forEach((x, i) => {
      const cut = [[x - 30, 262 - i * 2], [x - 12, 208], [x + 18, 186], [x + 10, 232], [x - 8, 266]]
      p.mask(cut)
      p.hatch(cut, { c: 'yellow', gap: 5, w: 2.4, o: 1 })
      p.curve([...cut, cut[0]], { w: 2.4 })
    })
    p.curve([[14, 356], [120, 352], [330, 354], [428, 350]], { w: 3 })
    p.curve([[14, 372], [120, 370], [330, 372], [428, 366]], { w: 2.4 })
    p.trace([[14, 356], [14, 372]], { w: 2.4 })
    p.trace([[428, 350], [428, 366]], { w: 2.4 })
    // an ear of wheat
    p.curve([[60, 120], [150, 84], [252, 74]], { w: 2.6 })
    for (let i = 0; i < 7; i++) {
      const x = 150 + i * 17
      const y = 84 - i * 1.6
      leaf(p, x, y, -0.95, 34, { hatch: { c: 'yellow', gap: 5, w: 2 } })
      leaf(p, x, y, 0.75, 34, { hatch: { c: 'yellow', gap: 5, w: 2 } })
    }
    ;[[180, 136], [220, 128], [262, 138]].forEach(([x, y], i) => p.curve([[x, y], [x - 7, y - 10], [x + 6, y - 18]], { c: 'red', w: 2, passes: 1 }))
  }],
  shop: ['a shop front with an awning', 'shop shops store stores market marketplace retail retailer commerce ecommerce checkout boutique grocery deli kiosk sales', (p) => {
    box(p, 50, 130, 340, 266, { w: 3 })
    box(p, 74, 60, 292, 44, { w: 2.6 })
    p.curve([[110, 84], [150, 74], [190, 92], [230, 74], [270, 90], [326, 78]], { c: 'red', w: 3 })
    for (let i = 0; i < 8; i++) {
      const x = 34 + i * 46.5
      const s = [[x + 8, 122], [x + 50 - 3.5, 122], [x + 46.5, 178], ...arc(x + 23, 178, 23, 16, 0, 180, 5), [x, 178]]
      p.mask(s)
      if (i % 2) p.hatch(s, { c: 'red', gap: 5 })
      p.trace([...s, s[0]], { w: 2.2 })
    }
    box(p, 76, 218, 170, 124, { w: 2.6 })
    p.hatch([[80, 222], [150, 222], [84, 300]], { c: 'blue', gap: 8 })
    ;[[96, 304, 30, 36], [136, 288, 24, 52], [172, 310, 40, 30]].forEach(([x, y, w, h], i) => box(p, x, y, w, h, { w: 2, hatch: i === 1 ? { c: 'yellow', gap: 5, w: 2.2 } : null }))
    box(p, 278, 218, 84, 178, { w: 2.6, hatch: { gap: 11, w: 1.1 } })
    box(p, 292, 234, 56, 74, { w: 2 })
    p.ellipse(352, 316, 4, 4, { w: 2.4, passes: 1 })
    ground(p, 398)
  }],
  chart: ['a chart with rising bars', 'chart charts data analytics analysis dashboard report reporting finance financial bank statistics metrics accounting insight insights research forecast', (p) => {
    p.trace([[50, 40], [48, 380], [420, 378]], { w: 3.4 })
    ;[70, 126, 104, 180, 214, 262].forEach((h, i) => {
      const x = 76 + i * 56
      const b = [[x, 378 - h], [x + 36, 378 - h], [x + 36, 378], [x, 378]]
      p.hatch(b, { c: i === 5 ? 'red' : 'blue', gap: 6, angle: i % 2 ? 50 : -50, w: 1.7 })
      p.trace([[x, 378], ...b.slice(0, 3)], { w: 2.6 })
    })
    ;[120, 200, 280].forEach((y) => p.line(40, y, 56, y, { w: 2, passes: 1 }))
    p.arrow([[74, 280], [140, 212], [190, 232], [262, 148], [310, 130], [386, 58]], { c: 'red', w: 3.4, head: 22 })
    p.ellipse(376, 128, 36, 24, { c: 'red', w: 2 })
    ;[88, 146, 200, 256, 312, 368].forEach((x) => p.line(x - 6, 396, x + 12, 396, { w: 2, passes: 1 }))
  }],
  window: ['a sketch of a screen layout', 'app apps application web website site websites platform software interface portal browser online digital frontend saas ux ui', (p) => {
    box(p, 26, 60, 388, 300, { w: 3 })
    p.line(26, 100, 414, 99, { w: 2.4 })
    ;[48, 68, 88].forEach((x) => p.ellipse(x, 80, 6, 6, { w: 2, passes: 1 }))
    p.rect(118, 70, 220, 20, { w: 1.8, passes: 1 })
    box(p, 46, 120, 92, 220, { w: 2.2 })
    lines(p, 60, 146, 60, 6, 28)
    box(p, 158, 120, 236, 98, { w: 2.4, hatch: { c: 'blue', gap: 8 } })
    ;[158, 240, 322].forEach((x, i) => box(p, x, 236, 72, 62, { w: 2.2, hatch: i === 1 ? { gap: 7 } : null }))
    lines(p, 160, 318, 220, 2, 16)
    p.ellipse(276, 268, 52, 44, { c: 'red', w: 2.6 })
    p.arrow([[330, 380], [324, 340], [306, 306]], { c: 'red', w: 2.6 })
    const cur = [[214, 158], [214, 206], [226, 196], [235, 214], [243, 210], [234, 192], [250, 190]]
    shape(p, cur, { w: 2.4 })
  }],
  phone: ['a phone', 'phone mobile ios android smartphone handheld sms call calls telephone', (p) => {
    box(p, 124, 24, 192, 372, { w: 3.2 })
    box(p, 140, 66, 160, 280, { w: 2.2 })
    p.line(200, 46, 240, 46, { w: 3 })
    p.ellipse(220, 371, 12, 12, { w: 2.4 })
    box(p, 154, 82, 132, 84, { w: 2.2, hatch: { c: 'blue', gap: 7 } })
    lines(p, 156, 188, 126, 3, 18)
    box(p, 154, 244, 62, 44, { w: 2.2 })
    box(p, 224, 244, 62, 44, { w: 2.2, hatch: { c: 'yellow', gap: 5, w: 2.4 } })
    box(p, 176, 304, 90, 28, { w: 2.4, hatch: { c: 'red', gap: 5 } })
    ;[[340, 90, 30], [340, 90, 52]].forEach(([x, y, r]) => p.curve(arc(x - 10, y, r, r, -48, 48, 5), { c: 'red', w: 2.8 }))
    ;[[100, 300, 30], [100, 300, 52]].forEach(([x, y, r]) => p.curve(arc(x + 10, y, r, r, 132, 228, 5), { c: 'red', w: 2.8 }))
    ground(p, 412)
  }],
  gears: ['gear wheels', 'gear gears engine machine machinery automation automated system systems factory process pipeline mechanical industrial robotics infrastructure manufacturing engineering', (p) => {
    const gear = (x, y, r, n, o) => {
      const pts = []
      for (let i = 0; i < n; i++)
        [[0, 0.86], [0.2, 1], [0.5, 1], [0.7, 0.86]].forEach(([d, k]) => {
          const a = ((i + d) / n) * Math.PI * 2
          pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k])
        })
      shape(p, pts, { w: 2.8, ...o })
      round(p, x, y, r * 0.5, r * 0.5, { w: 2.4 })
      round(p, x, y, r * 0.18, r * 0.18, { w: 2.4, hatch: { gap: 4 } })
      ;[0.4, 2.5, 4.6].forEach((a) => p.line(x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2, x + Math.cos(a) * r * 0.48, y + Math.sin(a) * r * 0.48, { w: 3 }))
    }
    gear(158, 178, 136, 12, { hatch: { gap: 9 } })
    gear(320, 316, 96, 9, { hatch: { c: 'blue', gap: 8, angle: 40 } })
    gear(338, 104, 58, 7, { hatch: { c: 'red', gap: 6 } })
    p.arrow([[60, 366], [100, 396], [160, 398], [206, 378]], { c: 'red', w: 2.8 })
  }],
  bulb: ['a light bulb', 'bulb idea ideas innovation energy electric electricity light lighting lamp lantern lanterns power solar', (p) => {
    const glass = [[176, 300], [168, 256], [126, 214], [112, 156], [138, 96], [194, 64], [254, 66], [308, 100], [330, 158], [314, 214], [274, 256], [266, 300]]
    p.mask(glass)
    p.hatch([[270, 88], [308, 104], [328, 158], [312, 212], [272, 254], [264, 296], [246, 296], [256, 240], [290, 200], [298, 150]], { gap: 6 })
    p.curve(glass, { w: 3 })
    p.line(176, 300, 266, 298, { w: 2.6 })
    p.curve([[200, 298], [204, 232], [182, 186], [206, 170], [220, 200], [236, 170], [258, 186], [240, 232], [244, 298]], { c: 'red', w: 2.6 })
    ;[306, 324, 342].forEach((y) => p.trace([[178, y + 4], [266, y - 4], [268, y + 12], [180, y + 20], [178, y + 4]], { w: 2.4 }))
    shape(p, [[190, 364], [256, 358], [240, 388], [206, 390]], { w: 2.6, hatch: { gap: 4 } })
    ;[-160, -130, -100, -72, -44, -14].forEach((a) => {
      const [[x0, y0], [x1, y1]] = [arc(220, 160, 138, 132, a, a, 1)[0], arc(220, 160, 186, 172, a, a, 1)[0]]
      p.line(x0, y0, x1, y1, { c: 'yellow', w: 5 })
    })
  }],
  lighthouse: ['a lighthouse', 'lighthouse beacon signal guide guidance rescue safety alert monitoring watch emergency', (p) => {
    shape(p, [[176, 340], [196, 132], [258, 132], [280, 340]], { w: 3 })
    ;[[182, 282, 274, 276, 270, 232, 186, 238], [192, 196, 265, 190, 261, 152, 195, 158]].forEach((b) => p.hatch([[b[0], b[1]], [b[2], b[3]], [b[4], b[5]], [b[6], b[7]]], { c: 'red', gap: 5 }))
    p.line(182, 282, 274, 278, { w: 2 })
    p.line(187, 238, 269, 234, { w: 2 })
    box(p, 184, 116, 88, 18, { w: 2.6 })
    box(p, 202, 70, 52, 46, { w: 2.6, hatch: { c: 'yellow', gap: 5, w: 2.6, o: 1 } })
    shape(p, [[194, 70], [228, 36], [262, 70]], { w: 2.6, hatch: { gap: 5 } })
    p.line(262, 84, 430, 52, { c: 'yellow', w: 4 })
    p.line(262, 104, 430, 138, { c: 'yellow', w: 4 })
    p.line(194, 84, 20, 40, { c: 'yellow', w: 4 })
    p.line(194, 104, 20, 146, { c: 'yellow', w: 4 })
    const rock = [[60, 372], [110, 344], [168, 332], [288, 332], [350, 350], [394, 374]]
    p.mask(rock)
    p.hatch(rock, { gap: 7 })
    p.trace(rock, { w: 3 })
    ripples(p, 8, 378, 400, 3)
    p.hatch([[212, 340], [212, 306], [242, 306], [242, 340]], { gap: 4 })
  }],
  clock: ['a clock', 'clock time schedule scheduling calendar booking bookings timetable history planner event events reservation appointment timing', (p) => {
    round(p, 220, 220, 172, 172, { w: 3.4 })
    round(p, 220, 220, 152, 152, { w: 2 })
    p.hatch([...arc(220, 220, 170, 170, 20, 110, 8), ...arc(220, 220, 154, 154, 110, 20, 8)], { gap: 5 })
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      const k = i % 3 ? 134 : 122
      p.line(220 + Math.cos(a) * k, 220 + Math.sin(a) * k, 220 + Math.cos(a) * 146, 220 + Math.sin(a) * 146, { w: i % 3 ? 2.4 : 4.4 })
    }
    p.hatch([[220, 220], ...arc(220, 220, 112, 112, -90, -28, 6)], { c: 'blue', gap: 7 })
    p.arrow([[220, 220], [220, 106]], { w: 4, head: 18 })
    p.arrow([[220, 220], [298, 178]], { w: 5, head: 18 })
    p.line(220, 220, 156, 318, { c: 'red', w: 2.4 })
    round(p, 220, 220, 9, 9, { w: 3 })
  }],
  key: ['a key and a padlock', 'key keys lock security secure auth authentication privacy password vault safe access protection identity', (p) => {
    p.curve([[256, 214], [256, 132], [288, 92], [334, 92], [364, 132], [364, 214]], { w: 6 })
    p.curve([[274, 214], [274, 140], [296, 112], [326, 112], [346, 140], [346, 214]], { w: 2.4 })
    box(p, 226, 212, 170, 146, { w: 3.2, hatch: { c: 'yellow', gap: 8, w: 2.4 } })
    round(p, 311, 272, 15, 15, { w: 2.6, hatch: { gap: 3 } })
    p.hatch([[304, 284], [318, 284], [322, 322], [300, 322]], { gap: 3 })
    p.poly([[304, 284], [318, 284], [322, 322], [300, 322]], { w: 2 })
    round(p, 96, 140, 58, 58, { w: 3.2, hatch: { c: 'blue', gap: 7 } })
    round(p, 90, 132, 24, 24, { w: 2.6 })
    const shaft = [[112, 192], [132, 184], [198, 356], [178, 364]]
    shape(p, shaft, { w: 3, hatch: { c: 'blue', gap: 7 } })
    shape(p, [[172, 346], [148, 356], [140, 334], [164, 324]], { w: 2.6 })
    shape(p, [[158, 310], [138, 318], [130, 298], [150, 290]], { w: 2.6 })
    ground(p, 392)
  }],
  train: ['a tram at a stop', 'train trains tram trams rail railway station depot transit transport bus commute metro mobility vehicle', (p) => {
    p.line(10, 72, 430, 66, { w: 2, passes: 1 })
    p.trace([[196, 108], [230, 70], [262, 108]], { w: 2.6 })
    box(p, 40, 128, 360, 212, { w: 3.2 })
    shape(p, [[60, 128], [82, 104], [358, 104], [382, 128]], { w: 2.6, hatch: { gap: 6 } })
    ;[62, 146, 294].forEach((x) => box(p, x, 156, 72, 74, { w: 2.4, hatch: { c: 'blue', gap: 9 } }))
    box(p, 230, 156, 52, 170, { w: 2.4 })
    p.line(256, 156, 256, 326, { w: 1.8, passes: 1 })
    p.hatch([[42, 252], [228, 252], [228, 286], [42, 286]], { c: 'red', gap: 6 })
    p.hatch([[284, 252], [398, 252], [398, 286], [284, 286]], { c: 'red', gap: 6 })
    p.line(42, 252, 398, 250, { w: 2 })
    p.line(42, 286, 398, 286, { w: 2 })
    round(p, 376, 310, 10, 10, { w: 2.2, hatch: { c: 'yellow', gap: 4, w: 2.4 } })
    ;[106, 160, 308, 358].forEach((x) => round(p, x, 352, 24, 24, { w: 2.8, hatch: { gap: 5 } }))
    p.line(8, 380, 432, 378, { w: 3 })
    for (let x = 24; x < 420; x += 36) p.line(x, 384, x - 10, 402, { w: 2.2, passes: 1 })
  }],
  school: ['a blackboard and a school desk', 'school schools education learning learn student students course courses university college academy teaching teacher training tutor class classroom', (p) => {
    box(p, 60, 40, 320, 190, { w: 3.4 })
    p.rect(74, 54, 292, 162, { w: 1.8, passes: 1 })
    p.hatch([[76, 56], [364, 56], [364, 214], [76, 214]], { gap: 13, w: 1, o: 0.5 })
    p.poly([[110, 176], [160, 96], [210, 176]], { c: 'blue', w: 2.8 })
    p.ellipse(290, 118, 36, 36, { c: 'red', w: 2.8 })
    p.line(290, 118, 324, 106, { c: 'red', w: 2.2 })
    p.curve([[238, 186], [262, 176], [286, 192], [310, 176], [340, 188]], { w: 2.6 })
    p.line(96, 232, 344, 232, { w: 4 })
    shape(p, [[96, 306], [130, 276], [318, 276], [350, 306]], { w: 3, hatch: { c: 'yellow', gap: 8, w: 2.2 } })
    box(p, 98, 306, 252, 24, { w: 2.6 })
    p.trace([[114, 330], [106, 398]], { w: 3 })
    p.trace([[334, 330], [342, 398]], { w: 3 })
    shape(p, [[190, 288], [218, 272], [252, 286], [226, 300]], { w: 2.2 })
    round(p, 160, 270, 14, 13, { w: 2.4, hatch: { c: 'red', gap: 4 } })
    p.curve([[160, 258], [162, 250], [170, 248]], { w: 2, passes: 1 })
    ground(p)
  }],
  heart: ['a stethoscope and a heart', 'heart health healthcare hospital care clinic medical medicine nurse nursing doctor patient patients wellbeing therapy dental veterinary', (p) => {
    const heart = [[236, 354], [150, 276], [128, 212], [152, 166], [202, 164], [236, 204], [270, 164], [322, 166], [344, 212], [322, 276]]
    blob(p, heart, { w: 3.2, hatch: { c: 'red', gap: 9 } })
    const beat = [[136, 246], [194, 246], [210, 216], [232, 292], [252, 226], [266, 246], [338, 246]]
    p.trace(beat, { w: 3.6 })
    p.curve([[78, 40], [58, 70], [70, 130], [106, 152], [140, 128], [148, 70], [128, 40]], { w: 4.4 })
    p.line(78, 40, 92, 36, { w: 6 })
    p.line(128, 40, 114, 36, { w: 6 })
    p.curve([[106, 152], [96, 220], [66, 300], [104, 384], [220, 408], [340, 396], [390, 340]], { w: 4.4 })
    round(p, 394, 312, 28, 28, { w: 3, hatch: { c: 'blue', gap: 6 } })
    round(p, 394, 312, 14, 14, { w: 2.2 })
  }],
  flask: ['laboratory glassware', 'flask science scientific lab labs laboratory chemistry chemical biology experiment experiments physics pharma test tests testing', (p) => {
    shape(p, [[170, 70], [170, 180], [70, 372], [84, 394], [330, 394], [342, 372], [242, 180], [242, 70]], { w: 3.2 })
    p.line(156, 68, 256, 66, { w: 5 })
    p.hatch([[122, 276], [290, 270], [340, 372], [330, 392], [86, 392], [72, 372]], { c: 'blue', gap: 8 })
    p.curve([[122, 276], [164, 266], [206, 280], [250, 266], [292, 272]], { c: 'blue', w: 2.8 })
    ;[[160, 330, 13], [208, 306, 9], [250, 344, 16], [204, 232, 8], [214, 196, 6]].forEach(([x, y, r]) => p.ellipse(x, y, r, r, { w: 2.2 }))
    ;[120, 148].forEach((y) => p.line(172, y, 194, y, { w: 2, passes: 1 }))
    shape(p, [[348, 160], [348, 372], ...arc(368, 374, 20, 20, 180, 0, 6), [388, 160]], { w: 2.8 })
    p.hatch([[350, 270], [386, 268], [386, 376], [368, 392], [350, 376]], { c: 'red', gap: 5 })
    p.line(340, 158, 396, 157, { w: 4 })
    p.curve([[204, 50], [194, 34], [212, 20], [202, 2]], { c: 'red', w: 2.4 })
    ground(p)
  }],
  people: ['a small group of people', 'people team community communities social network group club volunteers charity association council neighbourhood neighborhood together meeting hiring', (p) => {
    ;[[96, 190, 40, 'ink'], [344, 190, 40, 'blue'], [220, 146, 52, 'red']].forEach(([x, y, r, c]) => {
      const body = [...arc(x, y + r * 3.6, r * 1.85, r * 2.3, 180, 360, 10), [x + r * 1.85, 396], [x - r * 1.85, 396]]
      p.mask(body)
      p.hatch(body, { gap: 9, c, angle: c === 'blue' ? 45 : -45 })
      p.trace([[x - r * 1.85, 396], ...body.slice(0, 11), [x + r * 1.85, 396]], { w: 3, a: 0.7 })
      round(p, x, y, r, r * 1.12, { w: 3 })
      p.hatch(arc(x, y - r * 0.2, r * 0.95, r * 0.92, 185, 355, 8), { gap: 5, angle: 74, w: 1.8 })
    })
    const say = [[250, 30], [388, 24], [394, 82], [330, 86], [306, 108], [304, 88], [254, 86]]
    shape(p, say, { w: 2.6 })
    lines(p, 270, 48, 100, 2, 18, { c: 'blue' })
    ground(p, 398)
  }],
  globe: ['a globe on a stand', 'globe world global international language languages translation translator export earth foreign abroad', (p) => {
    round(p, 214, 184, 136, 136, { w: 3.2 })
    ;[[[130, 112], [170, 92], [208, 106], [196, 146], [158, 162], [150, 210], [118, 196], [104, 156]], [[232, 164], [280, 148], [318, 170], [304, 220], [268, 262], [240, 230]], [[250, 86], [290, 100], [300, 122], [262, 124]], [[156, 256], [196, 250], [204, 286], [176, 294]]].forEach((c, i) => {
      p.hatch(c, { c: i % 2 ? 'blue' : 'ink', gap: 6 })
      p.curve([...c, c[0], c[1]], { w: 2.4 })
    })
    p.ellipse(214, 184, 134, 44, { w: 1.4, passes: 1 })
    p.ellipse(214, 184, 54, 134, { w: 1.4, passes: 1 })
    p.curve(arc(214, 184, 160, 160, -72, 108, 10), { w: 4.4 })
    p.line(264, 34, 246, 58, { w: 4 })
    p.line(164, 334, 178, 312, { w: 4 })
    p.line(224, 344, 224, 374, { w: 6 })
    shape(p, [[142, 398], [170, 372], [278, 372], [306, 398]], { w: 3, hatch: { c: 'red', gap: 6 } })
    ground(p)
  }],
  rain: ['rain falling into a pond', 'rain water pond river lake canal flood drainage wetland marsh pool swimming stream sewage irrigation weather puddle climate', (p) => {
    cloud(p, 110, 90, 2.1, { w: 3, hatch: { gap: 9 } })
    ;[[96, 196], [146, 206], [196, 198], [246, 208], [296, 198], [120, 246], [172, 252], [222, 248], [272, 254], [322, 238]].forEach(([x, y]) => p.line(x, y, x - 12, y + 32, { c: 'blue', w: 3 }))
    p.ellipse(214, 348, 184, 46, { w: 3 })
    p.hatch(arc(214, 348, 180, 43, 0, 345, 20), { c: 'blue', gap: 9, angle: 4 })
    ;[[150, 340, 30], [270, 356, 38], [222, 326, 20]].forEach(([x, y, r]) => p.ellipse(x, y, r, r * 0.32, { w: 2.2 }))
    ;[[34, 344], [50, 352], [390, 340], [406, 346], [376, 366]].forEach(([x, y], i) => {
      p.curve([[x, y + 20], [x + 2, y - 30], [x + (i % 2 ? 14 : -10), y - 82]], { w: 2.4 })
      p.hatch(arc(x + (i % 2 ? 14 : -10), y - 88, 6, 16, 0, 330, 8), { gap: 3, w: 2 })
      p.ellipse(x + (i % 2 ? 14 : -10), y - 88, 6, 16, { w: 2 })
    })
  }],
  mountain: ['a mountain with a path', 'mountain mountains quarry trail trails hill hills hiking path climb climbing alpine valley walk walking outdoor expedition chalk', (p) => {
    const ridge = [[6, 330], [78, 220], [110, 250], [196, 78], [262, 206], [292, 172], [432, 330]]
    p.mask(ridge)
    p.trace(ridge, { w: 3.2 })
    p.hatch([[196, 78], [262, 206], [292, 172], [428, 328], [280, 328], [232, 220]], { gap: 8, angle: 62 })
    p.hatch([[78, 220], [110, 250], [150, 328], [96, 328]], { gap: 8, angle: 62 })
    p.trace([[168, 134], [184, 152], [198, 130], [212, 154], [228, 138]], { w: 2.6 })
    p.trace([[196, 78], [196, 40]], { w: 2.6 })
    p.poly([[196, 40], [232, 50], [196, 62]], { c: 'red', w: 2.4 })
    p.hatch([[196, 40], [232, 50], [196, 62]], { c: 'red', gap: 4 })
    round(p, 352, 86, 32, 32, { w: 2.2, hatch: { c: 'yellow', gap: 6, w: 2.4 } })
    ;[[60, 410], [100, 392], [146, 384], [184, 366], [172, 344], [140, 326], [156, 300], [186, 280], [190, 250], [176, 222], [190, 196], [198, 164]].forEach(([x, y], i, l) => {
      const n = l[i + 1]
      if (n) p.line(x, y, x + (n[0] - x) * 0.55, y + (n[1] - y) * 0.55, { c: 'red', w: 3.2, passes: 1 })
    })
    ground(p, 332, { w: 2.2 })
    ;[[300, 390, 1], [340, 400, 1.3], [386, 388, 0.9]].forEach(([x, y, k]) => {
      shape(p, [[x - 20 * k, y], [x, y - 66 * k], [x + 20 * k, y]], { w: 2.4, hatch: { c: 'blue', gap: 6 } })
      p.line(x, y, x, y + 14, { w: 3 })
    })
  }],
  easel: ['a painting on an easel', 'easel art arts artist paint painting gallery design designer exhibition illustration museum creative graphic brand branding poster mural', (p) => {
    p.line(222, 18, 224, 60, { w: 4 })
    p.line(204, 50, 86, 410, { w: 4.4 })
    p.line(240, 50, 360, 410, { w: 4.4 })
    p.line(222, 300, 222, 400, { w: 3.4 })
    box(p, 88, 62, 268, 214, { w: 3.4 })
    p.rect(102, 76, 240, 186, { w: 1.6, passes: 1 })
    p.hatch([[104, 200], [160, 158], [206, 190], [270, 146], [340, 196], [340, 260], [104, 260]], { c: 'blue', gap: 8 })
    p.curve([[104, 200], [160, 158], [206, 190], [270, 146], [340, 196]], { w: 2.8 })
    round(p, 290, 112, 22, 22, { c: 'red', w: 2.2, hatch: { c: 'yellow', gap: 5, w: 2.4 } })
    box(p, 76, 278, 292, 18, { w: 3, hatch: { gap: 7 } })
    blob(p, [[330, 340], [372, 322], [424, 338], [430, 372], [396, 380], [386, 398], [342, 392], [322, 366]], { w: 2.8 })
    ;[[350, 350, 'red'], [376, 340, 'blue'], [404, 352, 'yellow'], [352, 374, 'ink']].forEach(([x, y, c]) => p.hatch(arc(x, y, 9, 8, 0, 330, 8), { c, gap: 3, w: 2.6, o: 1 }))
    ground(p, 414)
  }],
  parcel: ['a tied parcel', 'parcel package packages delivery deliveries logistics warehouse shipping courier box inventory stock storage supply cargo freight', (p) => {
    const top = [[64, 160], [224, 96], [384, 156], [222, 228]]
    const left = [[64, 160], [222, 228], [222, 396], [70, 322]]
    const right = [[222, 228], [384, 156], [378, 318], [222, 396]]
    shape(p, top, { w: 3 })
    shape(p, left, { w: 3, hatch: { gap: 10, w: 1.1 } })
    shape(p, right, { w: 3, hatch: { gap: 6, angle: 50 } })
    p.trace([[144, 194], [146, 360]], { c: 'red', w: 4 })
    p.trace([[144, 194], [304, 126]], { c: 'red', w: 4 })
    p.trace([[142, 128], [304, 192], [300, 358]], { c: 'red', w: 4 })
    p.curve([[224, 160], [180, 106], [150, 110], [168, 142], [224, 160], [270, 100], [306, 98], [288, 134], [224, 160]], { c: 'red', w: 3.4 })
    box(p, 86, 238, 44, 50, { w: 2 })
    lines(p, 92, 252, 30, 3, 12, { w: 1.6 })
    p.arrow([[20, 90], [44, 60], [90, 50], [120, 74]], { c: 'blue', w: 3 })
  }],
  greenhouse: ['a glasshouse', 'greenhouse glasshouse conservatory orangery pavilion hall building buildings tower architecture architect', (p) => {
    p.curve([[60, 200], [96, 116], [220, 66], [344, 116], [380, 200]], { w: 3.2 })
    p.trace([[60, 200], [60, 396]], { w: 3.2 })
    p.trace([[380, 200], [380, 396]], { w: 3.2 })
    p.line(60, 200, 380, 198, { w: 2.8 })
    p.line(60, 300, 380, 299, { w: 2 })
    ;[[124, 98], [172, 78], [220, 66], [268, 78], [316, 98]].forEach(([x, y]) => p.line(x, y, x, 396, { w: 2.2 }))
    p.hatch([[62, 202], [122, 202], [64, 290]], { c: 'blue', gap: 8 })
    p.hatch([[270, 202], [314, 202], [272, 280]], { c: 'blue', gap: 8 })
    box(p, 190, 280, 60, 116, { w: 2.8 })
    p.line(220, 280, 220, 396, { w: 2 })
    ;[[92, 390, -1.7, 80], [92, 390, -1.1, 60], [148, 392, -1.5, 100], [148, 392, -2.1, 60], [292, 392, -1.6, 90], [292, 392, -0.9, 56], [346, 390, -1.5, 76], [346, 390, -2.2, 56]].forEach(([x, y, a, l], i) => leaf(p, x, y, a, l, { hatch: i % 2 ? { c: 'red' } : {} }))
    p.line(220, 66, 220, 34, { w: 2.6 })
    p.ellipse(220, 28, 7, 7, { w: 2.4 })
    ground(p, 398)
  }],
}

const INDEX = Object.entries(SKETCHES).map(([id, [, words]]) => [id, new Set(words.split(' '))])
const wordsOf = (text) => String(text || '').toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+/gu) || []

export const SKETCH_NAMES = Object.keys(SKETCHES)

// The sketch whose keywords best fit the texts, earlier texts counting for more.
// A sketch already used in this book is passed over.
export function pickSketch(texts, used = new Set()) {
  for (const text of texts) {
    const words = wordsOf(text)
    let best = null
    for (const [id, keys] of INDEX) {
      if (used.has(id)) continue
      // the last matching word wins ties: in "Orchard Lane Bridge" it is a bridge
      const at = words.reduce((n, w, i) => (keys.has(w) || (w.endsWith('s') && keys.has(w.slice(0, -1))) ? n + 10 + i : n), 0)
      if (at && (!best || at > best[1])) best = [id, at]
    }
    if (best) return best[0]
  }
  return null
}

// 440 x 440, no two alike: boxes and arrows, the way anybody plans anything
export const thumbnail = (seed) => (p) => {
  const r = random(seed + 11)
  const pick = (a, b) => a + Math.floor(r() * (b - a + 1))
  const rows = pick(2, 3)
  const spots = []
  const red = pick(0, 3)
  const blue = pick(1, 4)
  for (let y = 0; y < rows; y++) {
    const cols = pick(1, rows === 2 ? 2 : 3)
    const cw = 420 / cols
    const rh = 400 / rows
    for (let x = 0; x < cols; x++) {
      const w = Math.min(cw - 44, 90 + r() * 90)
      const h = Math.min(rh - 52, 54 + r() * 60)
      spots.push({ x: 10 + cw * x + (cw - w) / 2 + (r() - 0.5) * 24, y: 22 + rh * y + (rh - h) / 2, w, h, row: y })
    }
  }
  spots.forEach((b, i) => {
    const hatch = i === red ? { c: 'red', gap: 7 } : i === blue ? { c: 'blue', gap: 7 } : r() > 0.6 ? { gap: 9 } : null
    const kind = Math.floor(r() * 4)
    if (kind === 0) round(p, b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, { w: 2.8, hatch })
    else if (kind === 1) shape(p, [[b.x + b.w / 2, b.y - 8], [b.x + b.w, b.y + b.h / 2], [b.x + b.w / 2, b.y + b.h + 8], [b.x, b.y + b.h / 2]], { w: 2.8, hatch })
    else {
      box(p, b.x, b.y, b.w, b.h, { w: 2.8, hatch })
      if (!hatch) lines(p, b.x + 14, b.y + 18, b.w - 30, Math.floor((b.h - 18) / 16), 16)
    }
  })
  spots.slice(1).forEach((b, i) => {
    const a = spots[i]
    const o = { w: 2.6, head: 16, c: i % 3 === 2 ? 'red' : 'ink' }
    if (a.row === b.row) {
      const y = (a.y + a.h / 2 + b.y + b.h / 2) / 2
      p.arrow([[a.x + a.w + 5, y], [(a.x + a.w + b.x) / 2, y - 8], [b.x - 6, y]], o)
    } else {
      const from = [a.x + a.w / 2, a.y + a.h + 10]
      const to = [b.x + b.w / 2, b.y - 12]
      p.arrow([from, [from[0] + (to[0] - from[0]) * 0.25, from[1] + (to[1] - from[1]) * 0.6], to], o)
    }
  })
  const l = spots[spots.length - 1]
  p.ellipse(l.x + l.w / 2, l.y + l.h / 2, l.w * 0.68, l.h * 0.78, { c: 'red', w: 2.2 })
  tick(p, 404, 36, 1.2)
}

const made = new Map()
const once = (key, build) => {
  if (!made.has(key)) made.set(key, build())
  return made.get(key)
}

export const subject = (id, seed) => (SKETCHES[id] ? SKETCHES[id][2] : once(`t${seed}`, () => thumbnail(seed)))
export const describe = (id) => (SKETCHES[id] ? `Pencil sketch of ${SKETCHES[id][0]}` : 'Pencil thumbnail of boxes and arrows')

// 472 x 690: a whole page for one subject. The big study, then the small ones people
// make round it: a thumbnail in a frame, a plan, and the pencils tried on the paper.
export const study = (id, seed) =>
  once(`s${id}:${seed}`, () => {
    const main = subject(id, seed)
    return (p) => {
      main(p.place(16, 44, 1))
      const flip = seed % 2
      const x1 = flip ? 330 : 14
      const x2 = flip ? 190 : 154
      box(p, x1, 556, 124, 106, { w: 2 })
      main(p.place(x1 + 14, 560, 0.215))
      box(p, x2, 566, 96, 82, { w: 1.8 })
      thumbnail(seed + 5)(p.place(x2 + 6, 568, 0.19))
      const x3 = flip ? 22 : 300
      ;['ink', 'red', 'yellow', 'blue'].forEach((c, i) => {
        const x = x3 + i * 36
        p.hatch([[x, 578], [x + 28, 574], [x + 30, 626], [x + 2, 630]], { c, gap: 4.6, angle: -50 + i * 12, w: 1.8, o: 0.95 })
      })
      p.curve([[x3, 652], [x3 + 40, 646], [x3 + 90, 654], [x3 + 140, 647]], { w: 1.8, passes: 1 })
    }
  })

// 120 x 100: the same subject as a small mark on the route
export const mark = (id, seed) => once(`m${id}:${seed}`, () => (p) => {
    // a patch of clean paper, so the dotted line does not run through it
    p.mask(arc(60, 50, 50, 44, 0, 345, 16))
    subject(id, seed)(p.place(12, 2, 0.22))
  })
