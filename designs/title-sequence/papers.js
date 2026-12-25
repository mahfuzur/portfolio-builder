// The seven pieces of paper and every arrangement they make.
// A frame is 100 units high and W wide (239 for the wide frame, 100 for the square, 80 for the upright),
// so one set of numbers serves the drawing, the lettering laid over it and the still pictures.
// The colours, the order in the pile and the wobble of the cut edges belong to the paper and never change:
// only where its points stand does.

export const CROPS = { w: 239, s: 100, t: 80 }
export const COLORS = ['blue', 'bone', 'mustard', 'orange', 'blue', 'bone', 'black']
// The pile from the bottom up. On the first and last card black closes the pile, so that seven papers read as
// one bar and one full stop; in between, the three small papers lie on top of it.
export const PILE = { open: [0, 1, 2, 6, 3, 4, 5], shut: [0, 1, 2, 3, 4, 5, 6] }
export const TABLE = -1 // what lies under all seven: the orange card
const [BLUE, BONE, MUSTARD, ORANGE, BLUE2, BONE2, BLACK] = [0, 1, 2, 3, 4, 5, 6]
const EACH = 24 // points on one side of a piece
export const POINTS = EACH * 4
export const CORNER = { tl: 0, tr: EACH, br: EACH * 2, bl: EACH * 3 }

// ---- pieces. Each is four sides, clockwise from the top left, so any piece can become any other.
const quad = (ax, ay, bx, by, cx, cy, dx, dy) => [
  [[ax, ay], [bx, by]],
  [[bx, by], [cx, cy]],
  [[cx, cy], [dx, dy]],
  [[dx, dy], [ax, ay]],
]
const rect = (x, y, w, h) => quad(x, y, x + w, y, x + w, y + h, x, y + h)
const arc = (cx, cy, r, from, to, n = 12) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
  })
const disc = (cx, cy, r) => [arc(cx, cy, r, 225, 315), arc(cx, cy, r, -45, 45), arc(cx, cy, r, 45, 135), arc(cx, cy, r, 135, 225)]
const dome = (cx, base, r) => [arc(cx, base, r, 225, 315), arc(cx, base, r, -45, 0, 6), [[cx + r, base], [cx - r, base]], arc(cx, base, r, 180, 225, 6)]
// a sheet with a round head
const arch = (x, y, w, base) => {
  const r = w / 2
  return [arc(x + r, y + r, r, 180, 360, 16), [[x + w, y + r], [x + w, base]], [[x + w, base], [x, base]], [[x, base], [x, y + r]]]
}
// a sheet with a doorway cut out of its underside
const door = (x, y, w, h, t) => {
  const s = rect(x, y, w, h)
  s[2] = [[x + w, y + h], [x + w - t, y + h], [x + w - t, y + t], [x + t, y + t], [x + t, y + h], [x, y + h]]
  return s
}
// a sheet with a round arch cut out of its underside
const bridge = (x, y, w, h, cx, r) => {
  const s = rect(x, y, w, h)
  s[2] = [[x + w, y + h], ...arc(cx, y + h, r, 0, -180, 14), [x, y + h]]
  return s
}
// a long strip turning on a pin
const blade = (px, py, deg, len, w) => {
  const a = (deg * Math.PI) / 180
  const [cx, cy] = [Math.cos(a), -Math.sin(a)]
  const [nx, ny] = [(-cy * w) / 2, (cx * w) / 2]
  const [ex, ey] = [px + cx * len, py + cy * len]
  return quad(ex + nx, ey + ny, ex - nx, ey - ny, px - nx * 0.5, py - ny * 0.5, px + nx * 0.5, py + ny * 0.5)
}
const moved = (shape, dx, dy) => shape.map((side) => side.map(([x, y]) => [x + dx, y + dy]))

// ---- the arrangements. Each gives its seven pieces and the box its lettering stands in:
// `over` is the paper the lettering is printed on (its colour picks the ink), `ride` the paper it moves with.
const ARRANGE = {
  // One off-centre bar: the whole pile, a hair out of register. A name that needs two lines gets two bars.
  bar(W, up, { two, y1 = 40, y2 = 78, len1 = 0.7, from2 = 0.2 } = {}) {
    const lean = 0.5
    if (!two) {
      const y = up ? 58 : 63
      const bar = quad(-6, y + lean, W * 0.83, y, W * 0.835, y + 9.5, -6, y + 11.5)
      const off = [[3.6, 2.6], [2.5, 1.7], [1.4, 0.9], [0.4, 0.3], [0.3, 0.2], [0.2, 0.1], [0, 0]]
      return { shapes: off.map(([x, y]) => moved(bar, x, y)) }
    }
    const t = up ? 5.2 : 6
    const a = quad(-6, y1 + lean, W * len1, y1, W * len1 + 0.5, y1 + t, -6, y1 + t + lean)
    const b = quad(W * from2, y2, W + 6, y2 + lean, W + 6, y2 + t + lean * 1.4, W * from2 - 0.6, y2 + t + 0.6)
    return {
      shapes: [moved(b, -1.8, 1.7), moved(a, 2.2, 1.4), moved(b, -1, 0.9), moved(b, 0, 0), a, moved(b, 0, 0), b],
    }
  },

  // The bar's underside is pushed up into a doorway.
  door(W, up) {
    const [x, y, w, t] = up ? [W * 0.17, 13, W * 0.77, 6] : [104, 9, 116, 10]
    return {
      shapes: [
        rect(-3, -3, W + 6, 106),
        rect(x + 1, y + 1, w - 2, 106 - y),
        quad(x - (up ? W * 0.13 : 34), y + 9, x + 1, y + 1, x + 1, 104, x - (up ? W * 0.13 : 34), 111),
        up ? disc(W * 0.1, 8, W * 0.055) : disc(38, 30, 14),
        disc(x - (up ? W * 0.03 : 7), 60, up ? 1.3 : 2.6),
        up ? rect(-3, 95, x + 1, 9) : rect(-3, 91, 62, 13),
        door(x, y, w, 106 - y, t),
      ],
      box: { x: x + t + (up ? 4 : 7), y: y + t + (up ? 4 : 6), w: w - 2 * t - (up ? 8 : 14), h: 94 - y - t - (up ? 4 : 6), over: BONE, ride: BONE },
    }
  },

  // The doorway splits into a row of columns; the widest carries the credit.
  columns(W, up) {
    if (up)
      return {
        shapes: [
          rect(-3, 58, W + 6, 46),
          rect(W * 0.09, 71, W * 0.13, 33),
          rect(W * 0.28, 81, W * 0.14, 23),
          rect(W * 0.48, 67, W * 0.12, 37),
          rect(W * 0.965, -3, W * 0.1, 61),
          rect(W * 0.66, 77, W * 0.12, 27),
          rect(W * 0.07, 8, W * 0.86, 56),
        ],
        box: { x: W * 0.13, y: 12.5, w: W * 0.74, h: 47, over: BLACK, ride: BLACK },
      }
    return {
      shapes: [rect(118, -3, 124, 106), rect(146, 16, 15, 90), rect(167, 34, 18, 70), rect(191, 7, 13, 98), rect(-3, -3, 9, 106), rect(210, 47, 18, 58), rect(16, 9, 118, 82)],
      box: { x: 24, y: 16, w: 102, h: 68, over: BLACK, ride: BLACK },
    }
  },

  // The columns shear into a staircase.
  stairs(W, up) {
    const tops = up ? [94, 88, 81, 74, 66, 56] : [91, 80, 68, 52, 36, 17]
    const w = W / 6
    const step = (n) => rect(n * w - (n ? 0 : 3), tops[n], w + (n % 5 ? 0.4 : 3), 106 - tops[n])
    return {
      shapes: [step(0), step(1), step(2), up ? disc(W - w / 2, 67, w * 0.27) : disc(W - w / 2, 38, 9.5), step(4), step(3), step(5)],
      box: up ? { x: W * 0.08, y: 7, w: W * 0.82, h: 44, over: TABLE, ride: BLUE2 } : { x: 14, y: 9, w: 102, h: 57, over: TABLE, ride: BLUE2 },
    }
  },

  bridge(W, up) {
    const y = up ? 70 : 69
    const cx = up ? W * 0.6 : 158
    const r = up ? W * 0.21 : 25
    return {
      shapes: [
        rect(-3, -3, W + 6, 106),
        rect(-3, 93, W + 6, 11),
        up ? disc(W * 0.8, 69, W * 0.16) : disc(200, 48, 27),
        quad(cx - r * 0.62, 86, cx + r * 0.62, 86, cx + r * 0.42, 95, cx - r * 0.42, 95),
        up ? disc(W * 0.17, 85, W * 0.06) : disc(66, 86, 6.5),
        rect(-3, y + 3.2, W + 6, up ? 1.4 : 1.9),
        bridge(-4, y, W + 8, 106 - y, cx, r),
      ],
      box: up ? { x: W * 0.08, y: 7, w: W * 0.84, h: 44, over: BLUE, ride: BLACK } : { x: 14, y: 9, w: 146, h: 55, over: BLUE, ride: BLACK },
    }
  },

  window(W, up) {
    if (up) {
      const w = W * 0.19
      const x = (n) => W * 0.08 + n * W * 0.217
      return {
        shapes: [rect(-3, -3, W + 6, 106), rect(-3, -3, W + 6, 80), rect(x(0), 60, w, 26), rect(x(1), 56, w, 26), rect(x(2), 60, w, 26), disc(x(3) + w / 2, 70, w * 0.28), rect(x(3), 57, w, 30)],
        box: { x: W * 0.08, y: 7, w: W * 0.84, h: 45, over: BONE, ride: ORANGE },
      }
    }
    return {
      shapes: [rect(-3, -3, W + 6, 106), rect(-3, -3, 191, 106), rect(136, 9, 35, 38), rect(176, 13, 35, 35), rect(137, 52, 34, 39), quad(170, 60, 180, 60, 180, 84, 170, 84), rect(176, 53, 37, 36)],
      box: { x: 14, y: 10, w: 108, h: 80, over: BONE, ride: ORANGE },
    }
  },

  fan(W, up) {
    const [px, py] = up ? [W * 0.98, 104] : [228, 112]
    const len = up ? W * 0.56 : 116
    const w = up ? W * 0.13 : 21
    return {
      shapes: [
        rect(-3, -3, W + 6, 106),
        rect(-3, -3, W + 6, 99),
        rect(-3, -3, W + 6, 91),
        blade(px, py, 162, len * (up ? 1.2 : 1.06), w),
        blade(px, py, up ? 122 : 121, len, w),
        blade(px, py, up ? 98 : 99, len * (up ? 0.86 : 0.98), w),
        blade(px, py, up ? 143 : 142, len * (up ? 1.12 : 1.04), w),
      ],
      box: up ? { x: W * 0.08, y: 7, w: W * 0.84, h: 42, over: MUSTARD, ride: BLACK } : { x: 14, y: 10, w: 112, h: 58, over: MUSTARD, ride: BLACK },
    }
  },

  sails(W, up) {
    if (up)
      return {
        shapes: [
          rect(-3, 60, W + 6, 44),
          rect(-3, -3, W + 6, 91),
          disc(W * 0.14, 70, W * 0.075),
          quad(W * 0.49, 60, W * 0.51, 60, W * 0.51, 88, W * 0.22, 88),
          quad(W * 0.86, 70, W * 0.88, 70, W * 0.98, 88, W * 0.74, 88),
          rect(W * 0.55, 76, W * 0.13, 2.4),
          quad(W * 0.54, 54, W * 0.56, 54, W * 0.8, 88, W * 0.54, 88),
        ],
        box: { x: W * 0.08, y: 7, w: W * 0.84, h: 42, over: BONE, ride: BLUE2 },
      }
    return {
      shapes: [rect(-3, 60, W + 6, 44), rect(-3, -3, W + 6, 90), disc(140, 26, 9), quad(170, 24, 172, 24, 172, 87, 128, 87), quad(219, 44, 221, 44, 238, 87, 200, 87), rect(180, 66, 22, 4.5), quad(177, 7, 179, 7, 216, 87, 177, 87)],
      box: { x: 14, y: 10, w: 110, h: 70, over: BONE, ride: BLUE2 },
    }
  },

  blocks(W, up) {
    if (up)
      return {
        shapes: [
          rect(-3, 60, W + 6, 44),
          rect(-3, -3, W + 6, 94),
          rect(W * 0.12, 78, W * 0.5, 13),
          quad(W * 0.66, 66, W * 0.86, 68, W * 0.84, 91, W * 0.64, 91),
          disc(W * 0.36, 57.5, W * 0.06),
          dome(W * 0.36, 78, W * 0.075),
          rect(W * 0.22, 63, W * 0.3, 15),
        ],
        box: { x: W * 0.08, y: 7, w: W * 0.84, h: 42, over: BONE, ride: BLACK },
      }
    return {
      shapes: [rect(-3, 60, W + 6, 44), rect(-3, -3, W + 6, 92), rect(132, 63, 62, 26), quad(198, 42, 226, 45, 223, 89, 196, 89), disc(166, 22, 11), dome(163, 63, 11), rect(143, 33, 42, 30)],
      box: { x: 14, y: 10, w: 110, h: 70, over: BONE, ride: BLACK },
    }
  },

  discs(W, up) {
    const base = up ? 113 : 110
    const cx = up ? W * 0.6 : 184
    const r = up ? W * 0.29 : 52
    const k = [1, 0.82, 0.65, 0.34, 0.21, 0.1, 0.49] // largest first, in the order of the pile
    return {
      shapes: k.map((n) => disc(cx + (1 - n) * r * 0.42, base - r * n - (1 - n) * r * 0.36, r * n)),
      box: up ? { x: W * 0.08, y: 7, w: W * 0.84, h: 46, over: TABLE, ride: BLUE } : { x: 14, y: 10, w: 112, h: 78, over: TABLE, ride: BLUE },
    }
  },

  weave(W, up) {
    if (up)
      return {
        shapes: [
          rect(-3, -3, W + 6, 106),
          rect(-3, -3, W * 0.96 + 3, 106),
          rect(-3, -3, W * 0.91 + 3, 106),
          rect(W * 0.16, 56, W * 0.12, 48),
          rect(W * 0.56, 61, W * 0.13, 43),
          rect(W * 0.08, 82, W * 0.74, 6.5),
          rect(W * 0.06, 67, W * 0.8, 8),
        ],
        box: { x: W * 0.08, y: 7, w: W * 0.8, h: 43, over: MUSTARD, ride: BLACK },
      }
    return {
      shapes: [rect(-3, -3, W + 6, 106), rect(-3, -3, 234, 106), rect(-3, -3, 225, 106), rect(142, -3, 18, 106), rect(184, 14, 16, 90), rect(130, 63, 84, 12), rect(126, 28, 88, 17)],
      box: { x: 14, y: 10, w: 106, h: 78, over: MUSTARD, ride: BLACK },
    }
  },

  hills(W, up) {
    if (up)
      return {
        shapes: [
          rect(-3, -3, W + 6, 106),
          dome(W * 0.84, 104, W * 0.33),
          dome(W * 0.5, 104, W * 0.27),
          dome(W * 0.2, 104, W * 0.2),
          dome(W * 0.5, 104, W * 0.11),
          disc(W * 0.13, 64, W * 0.055),
          dome(W * 0.76, 104, W * 0.12),
        ],
        box: { x: W * 0.08, y: 7, w: W * 0.84, h: 44, over: BLUE, ride: MUSTARD },
      }
    return {
      shapes: [rect(-3, -3, W + 6, 106), dome(212, 104, 56), dome(150, 104, 42), dome(98, 104, 25), dome(150, 104, 17), disc(168, 22, 9), dome(196, 104, 19)],
      box: { x: 14, y: 9, w: 122, h: 54, over: BLUE, ride: MUSTARD },
    }
  },

  ribbons(W, up) {
    const lean = up ? W * 0.5 : 58
    const top = up ? 58 : -3
    const band = (x, w) => quad(x + lean, top, x + w + lean, top, x + w, 104, x, 104)
    const at = up ? [0.02, 0.2, 0.38, 0.05, 0.225, 0.6, 0.56].map((n) => n * W) : [96, 126, 156, 101, 131, 191, 186]
    const wide = up ? [0.18, 0.18, 0.18, 0.045, 0.045, 0.04, 0.18].map((n) => n * W) : [30, 30, 30, 7, 7, 6, 34]
    return {
      shapes: at.map((x, n) => band(x, wide[n])),
      box: up ? { x: W * 0.08, y: 7, w: W * 0.84, h: 46, over: TABLE, ride: BLACK } : { x: 14, y: 10, w: 98, h: 62, over: TABLE, ride: BLACK },
    }
  },

  arches(W, up) {
    if (up)
      return {
        shapes: [
          rect(-3, -3, W + 6, 106),
          rect(-3, -3, W + 6, 98),
          arch(W * 0.08, 66, W * 0.19, 95),
          arch(W * 0.29, 60, W * 0.19, 95),
          arch(W * 0.5, 66, W * 0.19, 95),
          arch(W * 0.77, 69, W * 0.1, 95),
          arch(W * 0.71, 57, W * 0.22, 95),
        ],
        box: { x: W * 0.08, y: 7, w: W * 0.84, h: 45, over: BONE, ride: ORANGE },
      }
    return {
      shapes: [rect(-3, -3, W + 6, 106), rect(-3, -3, W + 6, 95), arch(132, 40, 22, 92), arch(157, 24, 23, 92), arch(183, 40, 20, 92), arch(211, 34, 11, 92), arch(206, 12, 22, 92)],
      box: { x: 14, y: 10, w: 108, h: 76, over: BONE, ride: ORANGE },
    }
  },

  // One poster to a department. The papers left over become the strips pasted across them.
  crew(W, up, { n = 3 } = {}) {
    const use = [[BLACK], [BLUE, BLACK], [BLUE, MUSTARD, BLACK], [BLUE, BONE, BLACK, MUSTARD], [BLUE, BONE, BLACK, MUSTARD, BLUE2], [BLUE, BONE, BLACK, MUSTARD, BLUE2, BONE2]][n - 1]
    const shapes = []
    const boxes = []
    const pads = []
    const top = up ? (n > 4 ? 11.5 : 14) : 20
    const x0 = up ? W * 0.05 : 12
    const size = up ? (100.5 - top) / n : (W - 2 * x0) / n
    use.forEach((p, i) => {
      if (up) {
        const y = top + i * size
        const dx = [0, 2.4, -1.2, 1.6, 0.4, 2][i]
        const foot = i === n - 1 ? 104 : y + size
        shapes[p] = quad(x0 + dx, y, W - x0 + dx, y + 0.6, W - x0 + dx, foot + 0.6, x0 + dx, foot)
        pads.push([x0 + dx, y, W - 2 * x0, size])
        boxes.push({ x: x0 + W * 0.04 + 2.4, y: y + (n > 4 ? 1.2 : 1.6 + size * 0.05), w: W * 0.8, h: n > 4 ? size - 1.8 : size * 0.86 - 2.2, over: p, ride: p })
      } else {
        const x = x0 + i * size
        const y = top - [0, 6, 2, 8, 1, 5][i]
        shapes[p] = quad(x, y + 0.8, x + size, y, x + size, 104, x, 104)
        pads.push([x, y, size, 104 - y])
        boxes.push({ x: x + (n > 4 ? 4 : 6.5), y: y + 7, w: size - (n > 4 ? 7 : 12), h: 85 - y, over: p, ride: p })
      }
    })
    let k = 0
    COLORS.forEach((c, p) => {
      if (shapes[p]) return
      // a strip goes on a poster of another colour that lies lower in the pile, or stands clear on the card
      const rank = PILE.open
      const j = use.findIndex((q, i) => rank.indexOf(q) < rank.indexOf(p) && COLORS[q] !== c && !pads[i].taken)
      if (j >= 0) {
        const [x, y, w, h] = pads[j]
        pads[j].taken = true
        shapes[p] = up ? rect(x + w - 2.6, y, 2.6, h) : rect(x, 97.5, w, 7)
      } else {
        shapes[p] = up ? rect(W * (0.62 + k * 0.1), -3, W * 0.055, 9 + k * 2) : rect(W - 60 + k * 13, -3, 7, 9 + k * 2)
        k++
      }
    })
    return { shapes, boxes, box: up ? { x: W * 0.08, y: n > 4 ? 3.4 : 4.6, w: W * 0.5, h: 7, over: TABLE, ride: use[0] } : { x: 12, y: 5, w: 90, h: 9, over: TABLE, ride: use[0] } }
  },

  // What it all rests on: a shelf, with a few spines leaning on it.
  shelf(W, up) {
    if (up)
      return {
        shapes: [
          rect(-3, -3, W + 6, 106),
          rect(-3, -3, W + 6, 98),
          rect(-3, -3, W + 6, 90),
          rect(W * 0.7, 63, W * 0.09, 24),
          quad(W * 0.52, 65, W * 0.6, 62.5, W * 0.68, 87, W * 0.6, 87),
          rect(W * 0.8, 64, W * 0.13, 3),
          rect(W * 0.8, 57, W * 0.13, 30),
        ],
        box: { x: W * 0.08, y: 7, w: W * 0.84, h: 46, over: MUSTARD, ride: BLACK },
      }
    return {
      shapes: [rect(-3, -3, W + 6, 106), rect(-3, -3, W + 6, 95), rect(-3, -3, W + 6, 84), rect(183, 26, 14, 55), quad(149, 34, 162, 29, 181, 81, 168, 81), rect(199, 26, 23, 6), rect(199, 14, 23, 67)],
      box: { x: 14, y: 10, w: 130, h: 64, over: MUSTARD, ride: BLACK },
    }
  },

  // One large sheet held by its corners.
  corners(W, up) {
    const m = up ? W * 0.07 : 18
    const c = up ? W * 0.24 : 44
    const h = up ? 17 : 34
    return {
      shapes: [
        quad(m - 3, 9, W - m + 1, 5, W - m + 4, 93, m, 97),
        quad(m, 6, W - m, 8, W - m - 1, 95, m + 2, 92),
        quad(-3, -3, c, -3, c - 0.5, -2.5, -3, h),
        quad(W - c, -3, W + 3, -3, W + 3, h + 4, W - c + 0.5, -2.5),
        quad(W + 3, 100 - h, W + 3, 100 - h, W + 3, 103, W - c - 4, 103),
        disc(up ? W * 0.055 : 12, up ? 95 : 90, up ? 1.7 : 4),
        quad(-3, 96 - h, -3, 96 - h, c + 6, 103, -3, 103),
      ],
      box: up ? { x: W * 0.15, y: 20, w: W * 0.7, h: 60, over: BONE, ride: BONE } : { x: 50, y: 17, w: 142, h: 66, over: BONE, ride: BONE },
    }
  },

  pennants(W, up) {
    const flag = (x, w, len) => quad(x, -3, x + w, -3, x + w * 0.52, len, x + w * 0.48, len)
    const f = up
      ? [null, [0.03, 0.2, 30], [0.24, 0.2, 40], [0.45, 0.18, 26], [0.285, 0.11, 22], [0.83, 0.15, 24], [0.62, 0.21, 45]]
      : [null, [126, 24, 52], [147, 26, 84], [172, 22, 46], [153, 14, 44], [219, 19, 40], [194, 27, 72]]
    return {
      shapes: f.map((v) => (v ? flag(up ? v[0] * W : v[0], up ? v[1] * W : v[1], v[2]) : rect(-3, -3, W + 6, 106))),
      box: up ? { x: W * 0.08, y: 50, w: W * 0.84, h: 43, over: BLUE, ride: BLACK, end: true } : { x: 14, y: 10, w: 112, h: 80, over: BLUE, ride: BLACK },
    }
  },

  // The black paper unrolls from bar to bar and the last credits climb it.
  roll(W, up) {
    const [l, r] = up ? [W * 0.075, W * 0.925] : [46, 193]
    const s = up ? W * 0.018 : 6
    return {
      shapes: [
        rect(up ? r - 1 : r - 2, -3, up ? W : 60, 106),
        rect(up ? r + s : 202, -3, s, 106),
        rect(up ? r + s * 2 : 216, -3, up ? s : 10, 106),
        rect(up ? r + s * 3 : 226, -3, up ? s : 4, 106),
        rect(-3, -3, up ? l * 0.34 + 3 : 18, 106),
        rect(up ? l * 0.55 : 26, -3, up ? s : 8, 106),
        rect(l, -3, r - l, 106),
      ],
      box: up ? { x: l + W * 0.05, y: 0, w: r - l - W * 0.1, h: 100, over: BLACK, ride: BLACK } : { x: l + 12, y: 0, w: r - l - 24, h: 100, over: BLACK, ride: BLACK },
    }
  },

  road(W, up) {
    const y = up ? 67 : 64
    const vx = up ? W * 0.56 : 172
    return {
      shapes: [
        rect(-3, -3, W + 6, 106),
        dome(up ? W * 0.22 : 126, y + 2, up ? W * 0.1 : 10),
        rect(-3, y, W + 6, 42),
        dome(up ? W * 0.8 : 206, y, up ? W * 0.15 : 25),
        dome(up ? W * 0.12 : 78, up ? 93 : 90, up ? W * 0.05 : 7),
        up ? disc(W * 0.5, 55.5, W * 0.04) : disc(214, 20, 7),
        quad(vx - 0.6, y, vx + 0.6, y, vx + (up ? W * 0.4 : 62), 104, vx - (up ? W * 0.46 : 74), 104),
      ],
      box: up ? { x: W * 0.08, y: 7, w: W * 0.84, h: 42, over: BLUE, ride: MUSTARD } : { x: 14, y: 9, w: 152, h: 46, over: BLUE, ride: MUSTARD },
    }
  },

  // Everything gathers into one disc: the full stop after the last name.
  stop(W, up, { x = W / 2, y = 50, r = 5 } = {}) {
    return { shapes: [[0.5, 0.35], [-0.3, 0.3], [0.2, -0.2], [0, 0], [0, 0], [0, 0], [0, 0]].map(([dx, dy]) => disc(x + dx * r * 0.18, y + dy * r * 0.18, r)) }
  },
}

export function arrange(name, crop, options) {
  const W = CROPS[crop]
  return ARRANGE[name](W, crop !== 'w', options)
}

// ---- points
const hash = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
// The wobble of a hand-held pair of scissors: a short straight cut, a small turn, the next cut.
const CUT = 6
const WOBBLE = COLORS.map((_, p) =>
  Array.from({ length: POINTS }, (_, i) => {
    const at = (k, d) => hash(p * 91 + (k % (POINTS / CUT)) * 7 + d * 3.3) - 0.5
    const k = Math.floor(i / CUT)
    const f = (i % CUT) / CUT
    return [0, 1].map((d) => (at(k, d) * (1 - f) + at(k + 1, d) * f) * 0.95)
  })
)

function sample(side) {
  const len = []
  let total = 0
  for (let i = 1; i < side.length; i++) total += len[i - 1] = Math.hypot(side[i][0] - side[i - 1][0], side[i][1] - side[i - 1][1]) + 1e-6
  // every corner of the side keeps a point of its own; the rest are shared out by length
  const share = len.map(() => 1)
  for (let left = EACH - share.length; left > 0; left--) {
    let best = 0
    for (let i = 1; i < len.length; i++) if (len[i] / share[i] > len[best] / share[best]) best = i
    share[best]++
  }
  const out = []
  share.forEach((n, i) => {
    for (let k = 0; k < n; k++) out.push([side[i][0] + ((side[i + 1][0] - side[i][0]) * k) / n, side[i][1] + ((side[i + 1][1] - side[i][1]) * k) / n])
  })
  return out
}

// The outline of paper `p` as [x, y, x, y, …], cut edges and all. `mirror` is for right-to-left scripts.
export function outline(shape, p, W, mirror) {
  const pts = shape.flatMap(sample)
  const out = new Float32Array(POINTS * 2)
  // a small piece is cut with smaller strokes, or a disc the size of a coin would come out as a crumb
  const xs = pts.map((q) => q[0])
  const ys = pts.map((q) => q[1])
  const steady = Math.min(1, Math.max(0.08, Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 34))
  pts.forEach(([x, y], i) => {
    const px = x + WOBBLE[p][i][0] * steady
    out[i * 2] = mirror ? W - px : px
    out[i * 2 + 1] = y + WOBBLE[p][i][1] * steady
  })
  return out
}

// The same outline for a still picture, with only the points that matter.
export function pathOf(shape, p, W, mirror) {
  const pts = outline(shape, p, W, mirror)
  const keep = []
  for (let i = 0; i < POINTS; i++) {
    const a = (i + POINTS - 1) % POINTS
    const b = (i + 1) % POINTS
    const cross = (pts[i * 2] - pts[a * 2]) * (pts[b * 2 + 1] - pts[i * 2 + 1]) - (pts[i * 2 + 1] - pts[a * 2 + 1]) * (pts[b * 2] - pts[i * 2])
    const long = Math.hypot(pts[i * 2] - pts[a * 2], pts[i * 2 + 1] - pts[a * 2 + 1]) * Math.hypot(pts[b * 2] - pts[i * 2], pts[b * 2 + 1] - pts[i * 2 + 1])
    if (Math.abs(cross) > 0.008 * long) keep.push(`${pts[i * 2].toFixed(1)} ${pts[i * 2 + 1].toFixed(1)}`)
  }
  return `M${keep.join('L')}Z`
}
