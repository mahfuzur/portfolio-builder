// The cut-outs: seven everyday objects and a pole to build the eighth, a ladder, built from simple solids, lit from the upper left and printed as a coarse
// halftone. Each solid is an outline plus a function saying how light it is at any point; dots of ink are laid
// where it is dark and dots of paper where it is light, their size following the tone.

const LIGHT = [-0.52, -0.46, 0.72]
const lit = (nx, ny) => {
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))
  return Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2])
}
const turn = (x, y, a, r) => [x + Math.cos(a) * r, y + Math.sin(a) * r]

// A rod between two points, round at both ends unless told otherwise.
function rod(x1, y1, x2, y2, r1, r2 = r1, { ends = [1, 1], dark = 0 } = {}) {
  const a = Math.atan2(y2 - y1, x2 - x1)
  const len = Math.hypot(x2 - x1, y2 - y1)
  const pts = []
  const arc = (x, y, r, from, round) => {
    const n = round ? 9 : 1
    for (let i = 0; i <= n; i++) pts.push(turn(x, y, from + (Math.PI * i) / n, r))
  }
  arc(x2, y2, r2, a - Math.PI / 2, ends[1])
  arc(x1, y1, r1, a + Math.PI / 2, ends[0])
  return {
    pts,
    tone(x, y) {
      const along = ((x - x1) * Math.cos(a) + (y - y1) * Math.sin(a)) / len
      const off = -(x - x1) * Math.sin(a) + (y - y1) * Math.cos(a)
      const s = Math.max(-1, Math.min(1, off / (r1 + (r2 - r1) * Math.max(0, Math.min(1, along)))))
      return lit(-Math.sin(a) * s, Math.cos(a) * s) - dark
    },
  }
}
const ball = (x, y, r, dark = 0) => ({
  pts: Array.from({ length: 40 }, (_, i) => turn(x, y, (i / 40) * Math.PI * 2, r)),
  tone: (px, py) => lit(((px - x) / r) * 0.96, ((py - y) / r) * 0.96) - dark,
})
// A flat face, its tone running from one end to the other: [x1, y1, tone1, x2, y2, tone2]
const face = (pts, [x1, y1, t1, x2, y2, t2]) => ({
  pts,
  tone(x, y) {
    const d = (x2 - x1) ** 2 + (y2 - y1) ** 2
    const k = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / d))
    return t1 + (t2 - t1) * k
  },
})
const oval = (x, y, rx, ry, a = 0, n = 40) =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2
    const [u, v] = [Math.cos(t) * rx, Math.sin(t) * ry]
    return [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]
  })

function gear(x, y, teeth, r, root) {
  const pts = []
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2
    const w = Math.PI / teeth
    pts.push(turn(x, y, a - w * 0.62, root), turn(x, y, a - w * 0.42, r), turn(x, y, a + w * 0.42, r), turn(x, y, a + w * 0.62, root))
  }
  return pts
}

// ---- the objects. `lines` are strokes of ink drawn over the dots.
const OBJECTS = {
  // an open hand, raised, coming out of a cuff
  hand: {
    box: [300, 420],
    parts: [
      face([[92, 424], [84, 338], [212, 330], [228, 424]], [84, 330, 0.3, 230, 424, 0.02]),
      face([[80, 346], [76, 316], [216, 306], [221, 337]], [76, 310, 1, 230, 340, 0.62]),
      rod(150, 322, 150, 262, 50, 58, { ends: [0, 0] }),
      rod(204, 262, 254, 186, 25, 20),
      rod(254, 186, 276, 134, 19, 15),
      rod(98, 190, 78, 112, 19, 17),
      rod(78, 112, 64, 58, 17, 14),
      rod(128, 176, 121, 86, 20, 18),
      rod(121, 86, 116, 24, 18, 15),
      rod(163, 176, 168, 82, 20, 18),
      rod(168, 82, 172, 16, 18, 15),
      rod(197, 186, 211, 106, 19, 17),
      rod(211, 106, 221, 46, 17, 14),
      { ...ball(142, 224, 100, 0.03), pts: [[82, 196], [98, 172], [128, 160], [164, 158], [198, 168], [218, 190], [226, 224], [222, 262], [204, 292], [184, 310], [116, 310], [98, 284], [84, 246]] },
    ],
    lines: ['M112 196C140 206 176 204 210 190', 'M94 226C126 240 168 236 208 214', 'M196 206C164 226 146 262 150 304', 'M80 128L96 122M66 82L80 78M111 98L131 97M107 62L127 61M158 92L178 93M161 54L182 55M200 116L220 120M207 78L227 82', 'M88 352L218 342'],
  },
  // a loudhailer, its mouth to the right
  megaphone: {
    box: [420, 320],
    parts: [
      rod(168, 196, 196, 292, 17, 15),
      rod(20, 160, 60, 160, 26, 26, { ends: [1, 0] }),
      rod(56, 160, 142, 160, 33, 45, { ends: [0, 0] }),
      rod(138, 160, 352, 160, 45, 138, { ends: [0, 0] }),
      { pts: oval(354, 160, 40, 142), tone: (x) => 0.62 - (x - 314) / 160 },
      { pts: oval(358, 160, 29, 118), tone: (x, y) => 0.05 + Math.max(0, (y - 130) / 420) },
      ball(352, 160, 24),
    ],
    lines: ['M142 115C132 140 132 180 142 205', 'M62 128C55 148 55 172 62 192', 'M232 78C214 130 214 190 232 242'],
  },
  // a bulb in its socket
  lamp: {
    box: [260, 380],
    parts: [
      { ...ball(130, 124, 116), pts: [...Array.from({ length: 27 }, (_, i) => turn(130, 124, Math.PI * 0.79 + (i / 26) * Math.PI * 1.42, 114)), [172, 262], [168, 276], [92, 276], [88, 262]] },
      rod(130, 274, 130, 298, 44, 44, { ends: [0, 0], dark: 0.12 }),
      rod(130, 298, 130, 318, 47, 45, { ends: [0, 0], dark: 0.22 }),
      rod(130, 318, 130, 338, 44, 38, { ends: [0, 0], dark: 0.22 }),
      rod(130, 338, 130, 358, 36, 20, { ends: [0, 0], dark: 0.34 }),
    ],
    lines: ['M112 274L98 156L114 138L122 164L130 138L138 164L146 138L162 156L148 274', 'M84 298L176 294M86 318L174 314M94 338L166 334'],
  },
  // an open-ended spanner, standing
  spanner: {
    box: [220, 460],
    parts: [
      rod(110, 128, 110, 372, 27, 23, { ends: [0, 0] }),
      face([[108, 128], [96, 356], [124, 356], [122, 128]], [96, 128, 0.12, 124, 356, 0.3]),
      { ...ball(110, 86, 84), pts: [[70, 8], [74, 74], [96, 94], [126, 94], [146, 74], [150, 8], [182, 36], [194, 78], [184, 122], [150, 152], [110, 162], [70, 152], [36, 122], [26, 78], [38, 36]] },
      { ...ball(110, 398, 52), pts: gear(110, 400, 18, 51, 49) },
      { pts: oval(110, 400, 24, 24, 0, 6), tone: () => 0.02 },
    ],
    lines: [],
  },
  // a cogwheel
  cog: {
    box: [400, 400],
    parts: [
      { ...ball(200, 200, 215, 0.04), pts: gear(200, 200, 14, 194, 158) },
      { pts: oval(200, 200, 128, 128), tone: (x, y) => 0.12 + (x + y - 220) / 900 },
      ...[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2 - 0.5
        return rod(...turn(200, 200, a, 30), ...turn(200, 200, a, 134), 24, 17, { ends: [0, 0] })
      }),
      ball(200, 200, 60),
      { pts: oval(200, 200, 25, 25), tone: () => 0.02 },
    ],
    lines: [],
  },
  // a book lying open
  book: {
    box: [440, 300],
    parts: [
      face([[14, 82], [214, 122], [226, 122], [426, 82], [432, 250], [226, 292], [214, 292], [8, 250]], [14, 80, 0.1, 430, 290, 0]),
      face([[24, 62], [90, 44], [160, 54], [220, 92], [220, 276], [160, 240], [90, 228], [20, 238]], [30, 60, 0.98, 226, 180, 0.2]),
      face([[416, 62], [350, 44], [280, 54], [220, 92], [220, 276], [280, 240], [350, 228], [420, 238]], [220, 180, 0.96, 430, 150, 0.52]),
    ],
    lines: [
      'M220 92V276',
      ...[0, 1, 2, 3, 4, 5].map((i) => `M46 ${84 + i * 24}C96 ${70 + i * 24} 146 ${78 + i * 24} 196 ${108 + i * 24}`),
      ...[0, 1, 2, 3, 4, 5].map((i) => `M394 ${84 + i * 24}C344 ${70 + i * 24} 294 ${78 + i * 24} 244 ${108 + i * 24}`),
    ],
  },
  // an alarm clock with two bells
  clock: {
    box: [320, 400],
    parts: [
      rod(92, 330, 62, 384, 15, 10),
      rod(228, 330, 258, 384, 15, 10),
      rod(160, 62, 160, 26, 8, 8),
      rod(134, 22, 186, 22, 11, 11),
      { ...ball(84, 78, 58), pts: [...Array.from({ length: 14 }, (_, i) => turn(84, 80, Math.PI * 0.79 + (i / 13) * Math.PI, 56))] },
      { ...ball(236, 78, 58), pts: [...Array.from({ length: 14 }, (_, i) => turn(236, 80, Math.PI * 1.21 + (i / 13) * Math.PI, 56))] },
      ball(160, 222, 142),
      { pts: oval(160, 222, 114, 114), tone: (x, y) => 1.02 - (x + y - 220) / 620 },
    ],
    lines: Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2
      return `M${turn(160, 222, a, 104).map(Math.round)}L${turn(160, 222, a, i % 3 ? 92 : 80).map(Math.round)}`
    }),
    thick: ['M160 222L108 176', 'M160 222L206 146'],
  },
  // a round pole: the rails and rungs of the ladder are cut from it
  pole: {
    box: [900, 24],
    parts: [rod(0, 12, 900, 12, 12, 12, { ends: [0, 0] })],
    lines: [],
  },
}

const inside = (pts, x, y) => {
  let hit = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]
    const [xj, yj] = pts[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

const PITCH = 8 // with rows 7 apart the dots sit on whole numbers and pack like honeycomb
const ROW = 7
const STEPS = 6
const path = (pts) => `M${pts.map(([x, y]) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`).join('L')}Z`

// Dots of one size share one path: each dot is a line of no length with a round cap.
function screen(part) {
  const ink = Array.from({ length: STEPS + 1 }, () => '')
  const paper = Array.from({ length: STEPS + 1 }, () => '')
  const xs = part.pts.map((p) => p[0])
  const ys = part.pts.map((p) => p[1])
  for (let r = Math.floor((Math.min(...ys) - 2) / ROW); r * ROW <= Math.max(...ys) + 2; r++)
    for (let c = Math.floor(Math.min(...xs) / PITCH); c * PITCH <= Math.max(...xs) + PITCH; c++) {
      const x = (c + (((r % 2) + 2) % 2) / 2) * PITCH
      const y = r * ROW
      if (!inside(part.pts, x, y)) continue
      const t = Math.max(0, Math.min(1, part.tone(x, y)))
      const k = Math.round(Math.abs(t - 0.5) * 2 * STEPS)
      if (k) (t < 0.5 ? ink : paper)[k] += `M${x} ${y}h0`
    }
  const width = (k) => +(PITCH * 1.2 * Math.sqrt(k / STEPS)).toFixed(1)
  const list = (group) => group.map((d, k) => ({ d, w: width(k) })).filter((g) => g.d)
  return { ink: list(ink), paper: list(paper) }
}

const printed = {}
export function print(name) {
  if (!printed[name]) {
    const o = OBJECTS[name]
    printed[name] = {
      box: o.box,
      parts: o.parts.map((p) => ({ d: path(p.pts), ...screen(p) })),
      lines: (o.lines || []).join(''),
      thick: (o.thick || []).join(''),
    }
  }
  return printed[name]
}
