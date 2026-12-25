// Every silhouette in the box, cut for this design. Units: a standing figure is about 240 tall.
// The origin is the middle of the foot of the puppet, and up is negative.
import { trace } from './outline'

const round = (x, y, r, n = 14, ry = r) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2 - 2.36
  return [x + Math.cos(a) * r, y + Math.sin(a) * ry]
})
const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
const gem = (x, y, r, tall = 1.4) => [[x - r, y], [x, y - r * tall], [x + r, y], [x, y + r * tall]]
// a window of panes with thin bars left between them
const panes = (x, y, w, h, cols, rows, bar = 4) => {
  const pw = (w - bar * (cols - 1)) / cols
  const ph = (h - bar * (rows - 1)) / rows
  return Array.from({ length: cols * rows }, (_, i) => box(x + (i % cols) * (pw + bar), y + Math.floor(i / cols) * (ph + bar), pw, ph))
}
// an opening with a round head; y is its foot
const arch = (x, y, w, h) => trace(`M${x - w / 2} ${y - h + w / 2} C${x - w / 2} ${y - h + w * 0.22} ${x - w * 0.28} ${y - h} ${x} ${y - h} C${x + w * 0.28} ${y - h} ${x + w / 2} ${y - h + w * 0.22} ${x + w / 2} ${y - h + w / 2} L${x + w / 2} ${y} L${x - w / 2} ${y}`)
const spread = (a, b, n, make) => Array.from({ length: n }, (_, i) => make(a + ((b - a) * i) / Math.max(1, n - 1), i))
const dots = (a, b, n, y, r = 2.6) => spread(a, b, n, (x) => round(x, y, r, 8))
const slits = (a, b, n, y, w, h, lean = 0) => spread(a, b, n, (x) => [[x - w / 2 + lean, y], [x + w / 2 + lean, y], [x + w / 2 - lean, y + h], [x - w / 2 - lean, y + h]])
const leaf = (x, y, size, turn) => {
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  return trace('M-10 0 Q0 -7 10 0 Q0 7 -10 0').slice(0, -1).map(([a, b]) => [x + ((a * c - b * s) * size) / 10, y + ((a * s + b * c) * size) / 10])
}
const shape = (outline, ...holes) => ({ outline: typeof outline === 'string' ? trace(outline) : outline, holes: holes.flat() })
// the right half of a line that is the same on both sides, given its left half from the foot upward
const both = (left) => {
  const l = trace(left)
  return [...l, ...l.slice().reverse().map(([x, y]) => [-x, y])]
}

/* ------------------------------------------------------------------ places */

const house = shape(
  'M-98 0 L-98 -124 L-122 -116 L-118 -130 L-6 -232 L34 -196 L34 -246 L29 -246 L29 -256 L65 -256 L65 -246 L60 -246 L60 -172 L116 -130 L122 -116 L98 -124 L98 0',
  [arch(-46, -2, 38, 78)],
  panes(18, -84, 52, 46, 2, 2),
  [round(-6, -168, 15, 16)],
  dots(-76, 76, 11, -112),
  slits(-34, 22, 5, -140, 4, 12),
  [round(-36, -38, 2.4, 8)],
)

const school = shape(
  both('M-158 0 L-158 -116 L-172 -110 L-140 -166 L-46 -166 L-46 -230 L-58 -226 L-36 -258 L-24 -258 L-24 -290 L-32 -288 L0 -326'),
  [trace('M-15 -262 L-15 -278 C-15 -290 -8 -294 0 -294 C8 -294 15 -290 15 -278 L15 -262')],
  [trace('M-9 -266 C-5 -270 -6 -284 0 -284 C6 -284 5 -270 9 -266')],
  [round(0, -204, 19, 20)],
  [[[-1.6, -219], [1.6, -219], [1.6, -205], [10, -199], [8, -196], [-1.6, -202]]],
  [arch(0, 0, 40, 84)],
  panes(-142, -92, 30, 60, 1, 3),
  panes(-100, -92, 30, 60, 1, 3),
  panes(70, -92, 30, 60, 1, 3),
  panes(112, -92, 30, 60, 1, 3),
  dots(-140, -56, 7, -112),
  dots(56, 140, 7, -112),
  slits(-34, 34, 7, -164, 4, 14),
)

const ward = shape(
  'M-150 0 L-150 -138 L-156 -138 L-156 -150 L-74 -150 L-74 -246 L-82 -246 L-82 -260 L-40 -260 L-40 -278 L40 -278 L40 -260 L82 -260 L82 -246 L74 -246 L74 -150 L156 -150 L156 -138 L150 -138 L150 0',
  [trace('M-8 -238 L8 -238 L8 -224 L22 -224 L22 -208 L8 -208 L8 -194 L-8 -194 L-8 -208 L-22 -208 L-22 -224 L-8 -224')],
  slits(-56, -40, 2, -236, 6, 40),
  slits(40, 56, 2, -236, 6, 40),
  slits(-54, 54, 7, -178, 10, 30),
  slits(-134, -92, 4, -122, 8, 26),
  slits(92, 134, 4, -122, 8, 26),
  slits(-134, -92, 4, -80, 8, 26),
  slits(92, 134, 4, -80, 8, 26),
  slits(-50, 50, 6, -122, 10, 26),
  panes(-26, -72, 52, 72, 2, 1, 5),
  dots(-60, 60, 11, -84),
  dots(-138, -88, 6, -36),
  dots(88, 138, 6, -36),
)

const workshop = shape(
  'M-152 0 L-152 -196 L-72 -136 L-72 -196 L8 -136 L8 -196 L78 -143 L84 -296 L78 -296 L78 -310 L122 -310 L122 -296 L116 -296 L124 -104 L152 -104 L152 0',
  [[[-140, -170], [-96, -137], [-140, -137]]],
  [[[-60, -170], [-16, -137], [-60, -137]]],
  [[[20, -170], [64, -137], [20, -137]]],
  slits(92, 108, 2, -286, 5, 14),
  dots(-136, 60, 15, -122),
  panes(-136, -92, 84, 92, 4, 2, 5),
  [round(10, -66, 25, 22)],
  [spread(0, 31, 32, (_, i) => {
    const a = (i / 32) * Math.PI * 2
    const r = i % 4 < 2 ? 19 : 14
    return [10 + Math.cos(a) * r, -66 + Math.sin(a) * r]
  })],
  [round(10, -66, 6)],
  panes(70, -78, 62, 34, 3, 1),
  slits(74, 130, 5, -28, 4, 14),
)

const shop = shape(
  'M-120 0 L-120 -84 C-124 -76 -136 -76 -146 -86 L-126 -136 L-118 -136 L-118 -220 L-126 -220 L-126 -234 L-66 -234 C-56 -256 -36 -270 0 -270 C36 -270 56 -256 66 -234 L126 -234 L126 -220 L118 -220 L118 -196 L166 -196 L166 -190 L152 -190 L152 -183 C164 -180 168 -172 168 -164 C168 -154 160 -146 149 -146 C138 -146 130 -154 130 -164 C130 -172 134 -180 146 -183 L146 -190 L118 -190 L118 -136 L126 -136 L146 -86 C136 -76 124 -76 120 -84 L120 0',
  [round(149, -164, 9, 12)],
  slits(-108, 108, 9, -128, 10, 34),
  panes(-104, -72, 118, 52, 3, 1, 4),
  panes(38, -74, 46, 74, 1, 1),
  dots(-100, 10, 9, -10),
  [arch(-70, -152, 28, 50), arch(0, -152, 28, 50), arch(70, -152, 28, 50)],
  [round(0, -246, 9, 12)],
  dots(-104, 104, 15, -224, 2.4),
)

const tower = (x, y, w, cols, rows, lit) => Array.from({ length: cols * rows }, (_, i) => i).filter((i) => !lit.includes(i)).map((i) => {
  const step = w / cols
  return box(x + (i % cols) * step + 3, y + Math.floor(i / cols) * 21, step - 6, 13)
})
const office = shape(
  'M-94 0 L-94 -204 L-74 -204 L-74 -268 L-38 -268 L-38 -296 L-4 -296 L-1 -346 L1 -346 L4 -296 L30 -296 L30 -268 L62 -268 L62 -132 L132 -132 L132 0',
  slits(-24, 18, 4, -288, 5, 14),
  tower(-68, -256, 124, 6, 2, [3, 7]),
  tower(-86, -198, 144, 7, 7, [2, 12, 17, 23, 24, 33, 40, 46, 47, 48]),
  tower(68, -120, 58, 3, 3, [4]),
  panes(-60, -44, 74, 44, 3, 1, 5),
  panes(76, -44, 42, 44, 2, 1, 4),
  dots(34, 56, 3, -40),
)

// the ribs of the glasshouse are what is left between its panes
const under = (x) => (Math.abs(x) < 78 ? 156 + 88 * Math.sqrt(Math.max(0, 1 - (x / 80) ** 2)) : 74 + 56 * Math.sqrt(Math.max(0, 1 - ((Math.abs(x) - 78) / 84) ** 2)))
const glass = (a, b, lo, hi) => {
  const top = spread(a, b, 6, (x) => [x, -Math.min(hi, under(x) - 9)])
  return Math.min(under(a), under(b)) - 9 > lo + 6 ? [[...top, [b, -lo], [a, -lo]]] : []
}
const glasshouse = shape(
  both('M-164 0 L-164 -76 C-164 -108 -124 -130 -78 -132 L-78 -156 C-78 -216 -40 -244 -5 -246 L-5 -262 C-10 -268 -6 -278 0 -280'),
  [-74, -44, -14, 18, 48].flatMap((x) => [[168, 260], [124, 162], [76, 118]].flatMap(([lo, hi]) => glass(x, x + 26, lo, hi))),
  [-156, -130, -104].flatMap((x) => [glass(x, x + 21, 70, 140), glass(-x - 21, -x, 70, 140)].flat()),
  panes(-154, -64, 71, 46, 3, 1, 5),
  panes(83, -64, 71, 46, 3, 1, 5),
  [arch(0, 0, 44, 66)],
  panes(-70, -66, 40, 50, 1, 1),
  panes(30, -66, 40, 50, 1, 1),
  // seedlings inside, dark again within the light
  [-128, -104, 104, 128].map((x) => trace(`M${x - 2} -18 L${x - 1.5} -34 Q${x - 15} -34 ${x - 14} -48 Q${x - 2} -46 ${x} -37 Q${x + 3} -52 ${x + 14} -54 Q${x + 14} -38 ${x + 2} -34 L${x + 2} -18`)),
  dots(-152, -88, 8, -8),
  dots(88, 152, 8, -8),
)

const hall = shape(
  // with a pennant on the pole
  'M-174 0 L-174 -12 L-160 -12 L-160 -24 L-146 -24 L-146 -164 L-158 -164 L-158 -182 L-2 -252 L-2 -314 L2 -314 L48 -298 L2 -282 L2 -252 L158 -182 L158 -164 L146 -164 L146 -24 L160 -24 L160 -12 L174 -12 L174 0',
  spread(-108, 108, 5, (x) => arch(x, -24, 34, 118)),
  spread(-108, 108, 5, (x) => box(x - 17, -159, 34, 5)),
  [round(0, -206, 16, 18)],
  [gem(0, -206, 7)],
  dots(-108, -34, 6, -190, 2.6),
  dots(34, 108, 6, -190, 2.6),
  slits(-138, 138, 18, -176, 3, 9),
  dots(-150, 150, 21, -7, 2.2),
)

const fan = (x, y, r0, r1, n) => Array.from({ length: n }, (_, i) => {
  const a = Math.PI + (i / n) * Math.PI + 0.05
  const b = Math.PI + ((i + 1) / n) * Math.PI - 0.05
  return [...spread(a, b, 5, (t) => [x + Math.cos(t) * r1, y + Math.sin(t) * r1]), ...spread(b, a, 4, (t) => [x + Math.cos(t) * r0, y + Math.sin(t) * r0])]
})
const depot = shape(
  'M-172 0 L-172 -92 L-180 -92 C-176 -172 -124 -206 -62 -206 C-4 -206 34 -178 48 -140 L48 -250 L38 -246 L80 -306 L122 -246 L112 -250 L112 -112 L168 -112 L182 -92 L166 -96 L166 0',
  fan(-62, -92, 34, 98, 9),
  fan(-62, -92, 8, 28, 5),
  [round(80, -220, 21, 22)],
  [[[78, -236], [82, -236], [82, -222], [92, -216], [90, -212], [78, -219]]],
  [arch(-126, 0, 44, 74), arch(-62, 0, 52, 78), arch(2, 0, 44, 74)],
  slits(66, 94, 3, -180, 6, 40),
  dots(60, 100, 6, -122),
  [arch(80, 0, 26, 78)],
  panes(120, -76, 34, 40, 2, 1),
  dots(122, 156, 5, -20),
)

// for school years: a tall doorway with one leaf swung open
const doorway = shape(
  'M-124 0 L-124 -16 L-104 -16 L-104 -240 L-114 -240 L-114 -254 L-100 -254 C-96 -310 -52 -340 -10 -346 L-10 -356 L0 -372 L10 -356 L10 -346 C52 -340 96 -310 100 -254 L114 -254 L114 -240 L104 -240 L104 -16 L124 -16 L124 0',
  [arch(0, 0, 104, 246)],
  Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI + ((i + 0.5) / 13) * Math.PI
    const r = [66, 86].map((d) => [[a - 0.07, d], [a + 0.07, d]].map(([t, q]) => [Math.cos(t) * q, -194 + Math.sin(t) * q * 1.12 - 14]))
    return [r[0][0], r[1][0], r[1][1], r[0][1]]
  }),
  spread(-222, -44, 8, (y) => gem(-78, y, 6)),
  spread(-222, -44, 8, (y) => gem(78, y, 6)),
  dots(-94, -62, 4, -246, 2.4),
  dots(62, 94, 4, -246, 2.4),
  dots(-112, -62, 5, -8, 2.2),
  dots(62, 112, 5, -8, 2.2),
)

export const PLACES = { workshop, school, ward, shop, office, glasshouse, hall, depot }

/* -------------------------------------------------------------- the others */

const crown = () => {
  const pts = trace('M-30 0 C-14 -10 -12 -40 -13 -118')
  for (let i = 0; i <= 90; i++) {
    const a = 1.72 + (i / 90) * (Math.PI * 2 - 0.3)
    const r = 104 + 11 * Math.abs(Math.sin(a * 4.5 + 0.6)) + 6 * Math.sin(a * 2 + 1)
    pts.push([Math.cos(a) * r, -214 + Math.sin(a) * r * 0.96])
  }
  return [...pts, ...trace('M13 -118 C12 -40 14 -10 30 0')]
}
const tree = shape(
  crown(),
  Array.from({ length: 34 }, (_, i) => {
    const a = i * 2.39996
    const r = 16 + 13.4 * Math.sqrt(i) * 1.02
    return leaf(Math.cos(a) * r, -216 + Math.sin(a) * r * 0.94, 8 + (i % 3) * 1.6, a + 0.5)
  }),
  slits(-3, 5, 2, -92, 2.6, 52, 1),
)

const boat = shape(
  'M-112 -6 C-98 -20 -88 -20 -78 -10 L-92 -44 L-10 -44 L-10 -58 L-82 -58 C-60 -96 -34 -140 -8 -186 L-8 -196 L-4 -196 L-4 -190 L26 -182 L-4 -172 C36 -140 62 -100 72 -58 L-4 -58 L-4 -44 L98 -50 C94 -34 86 -20 76 -10 C88 -20 98 -20 112 -6 L112 6 L-112 6',
  [trace('M-66 -66 C-50 -96 -32 -126 -16 -152 L-16 -118 L-50 -66')],
  [trace('M-40 -66 L-16 -104 L-16 -66')],
  spread(-66, -140, 5, (y, i) => box(6, y - 7, 46 - i * 9, 5)),
  dots(-76, 80, 12, -34),
  slits(-58, 58, 7, -22, 14, 4),
  slits(-90, 90, 9, -2, 12, 3),
)

const bird = shape(
  'M-92 -62 L-70 -70 C-66 -86 -48 -92 -34 -82 C-22 -76 -10 -74 2 -74 C10 -96 34 -116 74 -124 C70 -102 60 -84 44 -66 C62 -62 82 -62 108 -72 L94 -56 L110 -44 C84 -36 58 -34 36 -36 C10 -26 -24 -28 -48 -46 C-58 -54 -66 -58 -92 -62',
  [round(-54, -74, 3, 9)],
  spread(0, 1, 5, (_, i) => leaf(20 + i * 9, -84 - i * 6, 10 - i, -0.9)),
  dots(-32, 28, 7, -46),
  slits(66, 84, 3, -58, 3, 12),
)
const post = shape(
  'M-92 -66 L-96 -58 L-154 -50 L-146 -4 L-84 -14 L-90 -56 L-70 -60 C-60 -52 -52 -46 -44 -40 C-24 -26 10 -24 36 -36 C58 -34 84 -36 110 -44 L94 -56 L108 -72 C82 -62 62 -62 48 -64 C78 -86 92 -122 90 -166 C62 -160 34 -146 20 -120 C14 -142 0 -160 -24 -170 C-32 -136 -26 -104 -10 -76 C-20 -76 -26 -78 -34 -82 C-48 -92 -66 -86 -70 -72',
  [round(-54, -74, 3, 9)],
  spread(0, 1, 5, (_, i) => leaf(40 + i * 9, -92 - i * 13, 13 - i, -1.0)),
  [leaf(-10, -104, 11, 1.2), leaf(-14, -130, 11, 1.3)],
  dots(-32, 28, 7, -46),
  slits(66, 84, 3, -58, 3, 12),
  [[[-147, -46], [-120, -31], [-96, -53], [-101, -52], [-120, -36], [-142, -47]]],
  [[[-141, -11], [-126, -27], [-123, -27], [-136, -11]]],
  [[[-91, -18], [-113, -29], [-110, -31], [-91, -22]]],
)

/* ------------------------------------------------------- things held up */

const bridge = shape(
  'M-124 0 L-124 -44 C-108 -52 -92 -58 -76 -62 L-76 -128 L-82 -128 L-70 -142 L-58 -128 L-64 -128 L-64 -66 C-24 -76 24 -76 64 -66 L64 -128 L58 -128 L70 -142 L82 -128 L76 -128 L76 -62 C92 -58 108 -52 124 -44 L124 0 L104 0 C98 -20 50 -48 0 -48 C-50 -48 -98 -20 -104 0',
  spread(-52, 52, 9, (x) => gem(x, -61 + (x / 52) ** 2 * 4, 3.4)),
  dots(-112, -86, 4, -38),
  dots(86, 112, 4, -38),
  slits(-70, -70, 1, -118, 4, 40),
  slits(70, 70, 1, -118, 4, 40),
)
const book = shape(
  'M-112 -6 L-118 -116 C-80 -134 -34 -130 0 -108 C34 -130 80 -134 118 -116 L112 -6 C76 -20 34 -18 6 -2 L-6 -2 C-34 -18 -76 -20 -112 -6',
  [102, 86, 70, 54, 38].map((y, i) => trace(`M-104 -${y + 1} C-74 -${y + 10} -40 -${y + 8} ${i === 4 ? -46 : -14} -${y - 5} L${i === 4 ? -46 : -14} -${y - 11} C-40 -${y + 2} -74 -${y + 4} -104 -${y - 5}`)),
  [102, 86].map((y) => trace(`M14 -${y - 5} C40 -${y + 8} 74 -${y + 10} 104 -${y + 1} L104 -${y - 5} C74 -${y + 4} 40 -${y + 2} 14 -${y - 11}`)),
  [trace('M30 -30 L30 -60 C50 -72 80 -74 98 -66 L97 -34 C76 -42 50 -40 30 -30')],
  [trace('M40 -42 L56 -60 L66 -50 L76 -62 L90 -44 C74 -48 56 -48 40 -42')],
)
const loaf = shape(
  'M-112 -4 C-128 -40 -122 -84 -84 -96 C-50 -112 50 -112 84 -96 C122 -84 128 -40 112 -4 C60 4 -60 4 -112 -4',
  spread(-66, 66, 4, (x) => trace(`M${x - 16} -48 C${x - 14} -66 ${x - 2} -80 ${x + 16} -88 C${x + 8} -74 ${x} -60 ${x - 4} -44`)),
  dots(-94, 94, 14, -24, 2.8),
  dots(-86, 86, 11, -13, 2),
)
const gear = (x, y, r, teeth, start = 0) => Array.from({ length: teeth * 4 }, (_, i) => {
  const a = start + (i / (teeth * 4)) * Math.PI * 2
  const q = i % 4 < 2 ? r : r * 0.8
  return [x + Math.cos(a) * q, y + Math.sin(a) * q]
})
const machine = shape(
  'M-112 0 L-112 -16 L-96 -16 L-96 -104 L-84 -104 L-84 -136 L-92 -136 L-92 -148 L-52 -148 L-52 -136 L-60 -136 L-60 -104 L22 -104 L22 -126 C22 -150 62 -150 62 -126 L62 -104 L92 -104 L92 -72 L118 -72 L118 -84 L128 -84 L128 -48 L118 -48 L118 -60 L92 -60 L92 -16 L112 -16 L112 0',
  [round(-42, -58, 36, 26)],
  [gear(-42, -58, 30, 9)],
  [round(-42, -58, 11, 14)],
  [round(38, -46, 24, 22)],
  [gear(38, -46, 19, 7, 0.2)],
  [round(38, -46, 7, 12)],
  slits(20, 76, 7, -92, 4, 14),
  dots(-90, 90, 13, -8, 2.4),
  [round(42, -124, 8, 12)],
)
const plant = shape(
  'M-40 0 L-50 -50 L-58 -50 L-58 -64 L-5 -64 C-6 -76 -8 -84 -12 -92 C-40 -84 -72 -96 -84 -128 C-52 -136 -26 -122 -12 -102 C-22 -130 -16 -160 6 -182 C26 -158 24 -128 6 -102 C22 -120 50 -130 86 -116 C72 -86 36 -80 8 -90 C6 -82 5 -74 5 -64 L58 -64 L58 -50 L50 -50 L40 0',
  [leaf(-46, -112, 24, 0.45), leaf(5, -146, 24, -1.57), leaf(46, -104, 24, -0.32)],
  spread(-34, 34, 5, (x) => gem(x, -28, 6)),
  dots(-44, 44, 9, -57, 2.2),
  dots(-30, 30, 6, -9, 2.2),
)
const lamp = shape(
  both('M-46 0 L-46 -10 C-24 -14 -8 -20 -5 -34 L-5 -88 L-72 -88 L-40 -168 L-6 -168 L-6 -180'),
  slits(-46, 46, 6, -152, 8, 52).map((q, i) => [[q[0][0] * 0.62, -156], [q[1][0] * 0.62, -156], [q[2][0] * 1.12, -98], [q[3][0] * 1.12, -98]]),
  dots(-30, 30, 7, -5, 2),
)
const jar = shape(
  both('M-34 0 L-34 -8 C-70 -34 -84 -80 -54 -112 C-42 -124 -32 -130 -30 -146 L-42 -146 L-42 -160'),
  spread(-48, 48, 6, (x) => gem(x, -72, 7)),
  dots(-46, 46, 11, -94, 2.6),
  dots(-46, 46, 11, -50, 2.6),
  slits(-30, 30, 7, -36, 3, 16),
  slits(-20, 20, 5, -138, 3, 12),
)
const kite = shape(
  'M-14 -14 L-18 -26 L-6 -22 L-70 -108 L0 -190 L70 -108 L6 -22 L18 -26 L14 -14 L28 -8 L22 0 L6 -6 L2 -14 L0 -12 L-4 -4 L-20 -4 L-24 -12',
  [[[-54, -108], [-5, -165], [-5, -112]]],
  [[[5, -165], [54, -108], [5, -112]]],
  [[[-52, -99], [-5, -102], [-5, -36]]],
  [[[5, -102], [52, -99], [5, -36]]],
  [round(-20, -124, 6)], [round(20, -124, 6)], [gem(-19, -84, 6)], [gem(19, -84, 6)],
)
const bell = shape(
  both('M-12 0 C-16 -8 -14 -16 -8 -20 L-76 -20 L-76 -32 C-56 -46 -52 -72 -48 -104 C-44 -134 -26 -148 -9 -150 C-16 -160 -12 -174 0 -176'),
  dots(-60, 60, 13, -27, 2.4),
  slits(-36, 36, 7, -62, 5, 20),
  dots(-38, 38, 8, -76, 2.6),
  spread(-24, 24, 4, (x) => gem(x, -100, 6)),
  [round(0, -163, 5, 10)],
)
const model = shape(
  'M-120 0 L-120 -12 L-84 -12 L-84 -78 L-94 -74 L-46 -122 L2 -74 L-6 -78 L-6 -46 L6 -46 L6 -148 L-2 -148 L36 -176 L74 -148 L66 -148 L66 -12 L78 -12 L78 -28 C62 -34 64 -58 84 -64 C104 -58 106 -34 90 -28 L90 -12 L120 -12 L120 0',
  panes(-70, -66, 48, 26, 3, 1),
  [round(-46, -90, 7, 12)],
  [arch(-46, -12, 16, 22)],
  panes(16, -136, 40, 84, 2, 4, 5),
  panes(20, -42, 32, 30, 1, 1),
  dots(-110, 110, 19, -6, 2.2),
)

export const OBJECTS = { bridge, book, loaf, machine, plant, lamp, jar, kite, bell, model }

/* -------------------------------------------------------------- the figure */
// Cut in pieces and pinned at the joints. Each piece hangs from its pin at 0,0.

const HEADS = {
  jacket: 'M-7 6 L-6 -6 C-20 -10 -23 -26 -19 -38 C-13 -52 8 -54 16 -42 C20 -36 20 -28 20 -22 C18 -10 12 -6 7 -4 L8 6',
  coat: 'M-7 6 L-7 -2 L-22 -4 C-30 -22 -26 -46 -8 -51 C10 -55 22 -44 21 -28 C20 -14 16 -8 7 -4 L8 6',
  skirt: 'M-7 6 L-6 -4 C-18 -8 -22 -22 -19 -32 C-32 -28 -40 -40 -33 -50 C-27 -58 -15 -55 -13 -46 C-4 -53 12 -51 17 -40 C21 -30 20 -12 7 -4 L8 6',
  chair: 'M-7 6 L-6 -5 C-14 -4 -20 -9 -20 -15 C-28 -18 -28 -29 -23 -33 C-26 -42 -19 -50 -11 -49 C-6 -57 6 -57 10 -51 C19 -52 25 -43 21 -36 C25 -28 22 -10 7 -4 L8 6',
}
const BODIES = {
  jacket: shape('M-21 12 C-24 -14 -27 -44 -22 -70 C-19 -82 -8 -87 1 -87 C12 -87 21 -81 23 -70 C27 -44 25 -14 23 12', dots(-14, 16, 6, 4, 2), slits(8, 8, 1, -62, 2.6, 26), [round(8, -26, 2.4, 8)], [round(8, -16, 2.4, 8)]),
  coat: shape('M-37 46 C-28 14 -23 -10 -23 -34 C-24 -52 -24 -64 -20 -74 C-16 -84 -6 -87 1 -87 C12 -87 20 -82 23 -72 C26 -56 25 -46 23 -32 C24 -8 30 16 36 46', dots(-28, 28, 9, 38, 2.3), spread(-22, 22, 5, (x) => gem(x, 24, 4.4)), spread(-62, -8, 5, (y) => round(9, y, 2.2, 8)), slits(-12, -12, 1, -6, 12, 3)),
  skirt: shape('M-46 64 C-36 30 -20 8 -17 -14 C-24 -40 -24 -62 -20 -74 C-16 -84 -6 -87 1 -87 C12 -87 20 -82 22 -72 C25 -56 22 -34 18 -14 C22 8 38 30 46 64', dots(-38, 38, 12, 56, 2.3), spread(-30, 30, 6, (x) => gem(x, 38, 5)), slits(-18, 18, 5, 8, 3, 18), dots(-10, 14, 5, -14, 1.9), dots(-6, 14, 4, -76, 1.8)),
}
BODIES.chair = BODIES.jacket
const thigh = shape('M-9 0 C-9 -12 9 -12 9 0 L7 56 C7 63 -7 63 -7 56', [round(0, 56, 1.8, 8)])
const shin = shape('M-7 0 C-7 -8 7 -8 7 0 L5 44 C10 46 18 48 22 53 L22 56 L-6 56 L-5 44', slits(0, 0, 1, 38, 7, 2.4))
const upper = shape('M-8 0 C-8 -11 8 -11 8 0 L6 42 C6 49 -6 49 -6 42', [round(0, 42, 1.8, 8)], [round(0, 0, 2, 8)])
const lower = shape('M-6 0 C-6 -8 6 -8 6 0 L4.5 30 C9 32 9 36 6 38 C8 44 5 50 0 50 C-5 50 -7 44 -5 36 L-4.5 30', slits(0, 0, 1, 25, 6, 2.4))
const stool = shape('M-24 0 L-19 -44 L-26 -44 L-26 -52 L26 -52 L26 -44 L19 -44 L24 0 L18 0 L15 -24 L-15 -24 L-18 0', [[[-14, -44], [14, -44], [15, -30], [-15, -30]]])
const wheel = shape(round(0, 0, 38, 36), Array.from({ length: 10 }, (_, i) => {
  const at = (k, r) => [Math.cos(((i + k) / 10) * Math.PI * 2) * r, Math.sin(((i + k) / 10) * Math.PI * 2) * r]
  return [at(0.09, 32), at(0.5, 33), at(0.91, 32), at(0.72, 9), at(0.28, 9)]
}), [round(0, 0, 3, 8)])
// seat, back, push handle, foot plate and small front wheel
const seat = shape('M-32 -6 L-28 -98 L-42 -100 L-42 -106 L-22 -104 L-24 -52 L22 -52 L46 -8 L58 -8 L58 -2 L42 -2 L36 -12 C38 -2 32 5 25 5 C18 5 13 -1 14 -8 C15 -14 20 -17 25 -16 L12 -42 L-24 -42 L-26 -6')

export const FIGURE = { heads: Object.fromEntries(Object.entries(HEADS).map(([k, d]) => [k, shape(trace(d).map(([x, y]) => [x * 0.84, y * 0.84 + 1]))])), bodies: BODIES, thigh, shin, upper, lower, stool, wheel, seat }

// stands in for the figure when no person is wanted on the paper
const lantern = shape(
  'M-40 -22 L-40 -34 L-30 -40 L-34 -134 L-44 -138 L-26 -162 L-12 -168 L-14 -176 C-34 -188 -26 -222 0 -222 C26 -222 34 -188 14 -176 L12 -168 L26 -162 L44 -138 L34 -134 L30 -40 L40 -34 L40 -22',
  [trace('M-9 -178 C-20 -190 -16 -211 0 -211 C16 -211 20 -190 9 -178')],
  [trace('M-24 -128 L24 -128 L21 -46 L-21 -46')],
  [trace('M0 -112 C14 -92 18 -80 13 -68 C10 -60 -10 -60 -13 -68 C-18 -80 -8 -92 0 -112')],
  [trace('M0 -90 C6 -80 7 -74 0 -70 C-7 -74 -6 -80 0 -90')],
  dots(-30, 30, 7, -29, 2.3),
  dots(-26, 26, 6, -143, 2.3),
)

// the outline of the figure in one piece, for its mark on the paper and its card
const standing = shape('M-22 0 L-17 -62 L-36 -66 C-30 -100 -24 -120 -24 -150 C-24 -180 -16 -196 -6 -198 C-20 -202 -24 -222 -18 -236 C-10 -250 12 -250 19 -236 C24 -222 18 -202 8 -198 C18 -196 24 -180 24 -150 C24 -120 30 -100 36 -66 L17 -62 L26 0 L8 0 L2 -58 L-2 -58 L-6 0')
const seated = shape('M-28 -8 C-46 -20 -46 -56 -28 -68 L-34 -160 L-22 -160 C-20 -172 -14 -182 -6 -184 C-20 -188 -24 -208 -18 -222 C-10 -236 12 -236 19 -222 C24 -208 18 -188 8 -184 C18 -182 24 -166 24 -136 L22 -74 L62 -66 L70 -12 L82 -4 L60 0 L48 -44 L30 -46 C32 -24 20 -2 -6 0 C-16 0 -22 -3 -28 -8')

export const CAST = { house, tree, boat, bird, post, doorway, lantern, standing, seated }

/* ------------------------------------------------------- the tree of words */

// How wide a word is when printed, near enough to cut its leaf.
export const measure = (text, size) => {
  let w = 0
  for (const c of text) w += c.codePointAt(0) > 0x2e80 ? 1 : /[A-Zmw@%]/.test(c) ? 0.74 : /[ilj.,'ft ]/.test(c) ? 0.33 : 0.52
  return w * size
}

// Lays every group of words along its own boughs, left and right of the trunk. A bough holds what fits; words
// that find no room stay on the caption card. `room` is { width, top, foot, size }, all in the units above.
export function wordTree(groups, { width, top, foot, size, least }) {
  const row = size * 2.5
  const most = Math.max(1, Math.floor((top - foot) / row))
  const half = width / 2
  const gap = size * 0.5
  const trunk = 13
  const rows = []
  const share = Math.max(1, Math.floor(most / Math.max(1, groups.length)))
  let spare = Math.max(0, most - share * groups.length)
  groups.slice(0, most).forEach((words, g) => {
    let used = 0
    let line = null
    for (const text of words) {
      // a long word is cut a little smaller before it is given up
      const own = Math.min(size, (half - trunk) / (measure(text, 1) + 1.9))
      if (own < least) continue
      const w = own * (measure(text, 1) + 1.9)
      const side = line && line.left <= line.right ? 'left' : 'right'
      const pick = line && [side, side === 'left' ? 'right' : 'left'].find((k) => line[k] + w + gap <= half)
      if (!line || !pick) {
        if (used >= share) {
          if (!spare) break
          spare--
        }
        used++
        line = { g, left: trunk, right: trunk, leaves: [] }
        rows.push(line)
      }
      const k = pick || 'right'
      line.leaves.push({ text, w, size: own, x: (k === 'left' ? -1 : 1) * (line[k] + w / 2) })
      line[k] += w + gap
    }
  })
  // the first group sits at the top
  const n = rows.length
  const step = n ? Math.min(row * 1.3, (top - foot) / n) : row
  const lift = 0.13 // boughs rise toward their ends, and the words with them
  const turn = (Math.atan(lift) * 180) / Math.PI
  const leaves = []
  const plain = []
  const ys = rows.map((r, i) => {
    const y = -(foot + (n - i - 0.5) * step)
    r.leaves.forEach((l) => leaves.push({ ...l, y: y - Math.abs(l.x) * lift, h: size * 2, turn: l.x < 0 ? turn : -turn, key: `${i}-${leaves.length}` }))
    for (const side of [-1, 1]) {
      // small leaves with nothing on them, at the end of each bough
      const end = Math.max(trunk + 34, r[side < 0 ? 'left' : 'right'] - gap * 1.4)
      if (end + size * 1.4 <= half + gap) for (const a of [-64, -14, 40]) plain.push({ x: side * end, y: y - end * lift, turn: side < 0 ? 180 - a : a, len: size * (a === -14 ? 1.9 : 1.5) })
    }
    return y
  })
  const peak = (ys[0] ?? -200) - size * 1.5
  for (const a of [-150, -90, -30]) plain.push({ x: 0, y: peak + 4, turn: a, len: size * 1.9 })
  const bough = (r, y, side) => {
    const end = Math.max(trunk + 34, r[side < 0 ? 'left' : 'right'] - gap)
    const at = (x, dy) => [side * x, y - x * lift + dy]
    const line = [at(6, 26), at(12, 13), at(24, 5), at(end, 1.5), at(end, -1.5), at(24, -4), at(12, -7), at(6, -16)]
    return side < 0 ? line : line.reverse()
  }
  const all = rows.map((r, i) => [r, ys[i]])
  const outline = [
    ...trace('M-34 0 C-16 -8 -12 -26 -9 -60'),
    ...all.slice().reverse().flatMap(([r, y]) => bough(r, y, -1)),
    [-2, peak], [2, peak],
    ...all.flatMap(([r, y]) => bough(r, y, 1)),
    ...trace('M9 -60 C12 -26 16 -8 34 0'),
  ]
  return { shape: { outline, holes: slits(-2, 4, 2, -52, 2.4, 34, 1) }, leaves, plain }
}

// A leaf big enough for its word.
export const wordLeaf = (w, h) => {
  const a = w / 2
  const b = h / 2
  return `M${-a} 0C${-a * 0.8} ${-b * 0.9} ${-a * 0.55} ${-b} 0 ${-b}C${a * 0.55} ${-b} ${a * 0.8} ${-b * 0.9} ${a} 0C${a * 0.8} ${b * 0.9} ${a * 0.55} ${b} 0 ${b}C${-a * 0.55} ${b} ${-a * 0.8} ${b * 0.9} ${-a} 0Z`
}

export const plainLeaf = (len) => `M0 0C${len * 0.25} ${-len * 0.34} ${len * 0.7} ${-len * 0.3} ${len} 0C${len * 0.7} ${len * 0.3} ${len * 0.25} ${len * 0.34} 0 0Z`
