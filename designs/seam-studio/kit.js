// Twenty plain forms, one of which stands on each tile of the track, and the
// small arrangements that stand in for project pictures. Nothing here is about
// anybody: a form is picked by the owner's setting, by a word in the job title,
// or in turn.
import { arc, draw, lift, rect, seeded } from './solid'

// Each form stands on the floor at (0, 0), about 200 wide and 230 high at most. Up is negative.
export const FORMS = {
  house: (g) => {
    g.box('butter', -72, -96, 144, 96, { z: [0, 70] })
    g.solid('ink', [[-90, -96], [0, -172], [90, -96]], { z: [-6, 76] })
    g.flat('ink', rect(-50, -58, 34, 58))
    g.flat('pale', rect(8, -66, 42, 34))
  },
  desk: (g) => {
    g.box('ink', 78, -78, 12, 78, { z: [30, 60], cross: false })
    g.box('ink', -100, -90, 200, 12, { z: [0, 70] })
    g.box('ink', -90, -78, 12, 78, { z: [0, 12], cross: false })
    g.box('butter', 32, -78, 54, 60, { z: [4, 50] })
    g.flat('ink', rect(50, -62, 18, 5), 4)
    g.flat('ink', rect(50, -36, 18, 5), 4)
    g.box('ink', -34, -108, 14, 18, { z: [30, 40], cross: false })
    g.box('butter', -80, -176, 106, 70, { z: [28, 40] })
    g.flat('white', rect(-70, -166, 86, 50), 28)
  },
  tower: (g) => {
    g.box('butter', -48, -206, 96, 206, { z: [0, 70] })
    g.box('ink', -58, -220, 116, 14, { z: [-8, 78] })
    for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) g.flat(r === 1 && c ? 'pale' : 'ink', rect(-30 + c * 36, -186 + r * 40, 24, 24))
    g.flat('ink', rect(-12, -28, 24, 28))
  },
  bridge: (g) => {
    g.solid('butter', [
      [[-130, -92], [130, -92], [130, 0], [-130, 0]],
      [[-104, 0], ...arc(-58, -20, 46, 180, 360), [-12, 0]],
      [[12, 0], ...arc(58, -20, 46, 180, 360), [104, 0]],
    ], { z: [0, 60] })
    g.box('ink', -140, -106, 280, 14, { z: [-6, 66] })
    for (const x of [-120, -40, 40, 120]) g.box('ink', x - 3, -136, 6, 30, { z: [-4, 2], cross: false })
    g.box('ink', -140, -142, 280, 7, { z: [-4, 2], cross: false })
  },
  tent: (g) => {
    g.box('ink', -3, -188, 6, 40, { z: [0, 5], cross: false })
    g.flat('ink', [[3, -188], [40, -177], [3, -166]])
    g.solid('butter', [[-104, 0], [0, -152], [104, 0]], { z: [0, 90] })
    g.flat('ink', [[-32, 0], [0, -104], [32, 0]])
  },
  ship: (g) => {
    g.box('butter', 8, -166, 30, 50, { z: [14, 40] })
    g.flat('ink', rect(8, -154, 30, 10), 14)
    g.box('pale', -58, -116, 124, 44, { z: [6, 48] })
    for (const x of [-36, 0, 36]) g.flat('ink', arc(x + 4, -94, 8), 6)
    g.solid('ink', [[-122, -72], [126, -72], [92, 0], [-88, 0]], { z: [0, 54] })
    g.flat('butter', [[-113, -52], [117, -52], [112, -42], [-107, -42]])
  },
  tree: (g) => {
    g.box('ink', -8, -90, 16, 90, { z: [10, 26], cross: false })
    g.disc('butter', 0, -138, 66, { z: [4, 34] })
    g.disc('butter', 56, -92, 32, { z: [-2, 20] })
    g.disc('ink', -52, -86, 26, { z: [-4, 14] })
  },
  lamp: (g) => {
    g.disc('butter', -40, -204, 11, { z: [10, 24] })
    g.box('ink', -44, -196, 8, 190, { z: [12, 20], cross: false })
    g.solid('butter', [[-78, -196], [-2, -196], [22, -130], [-102, -130]], { z: [0, 30] })
    g.box('ink', -82, -10, 84, 10, { z: [0, 40] })
    g.box('pale', 28, -56, 76, 56, { z: [0, 44] })
    g.box('ink', 20, -68, 92, 12, { z: [-6, 50] })
  },
  books: (g) => {
    g.box('ink', -92, -34, 176, 34, { z: [0, 70] })
    g.box('butter', -78, -70, 172, 36, { z: [0, 66] })
    g.flat('ink', rect(-54, -58, 60, 10))
    g.box('pale', -100, -100, 150, 30, { z: [6, 66] })
    g.solid('butter', [[-46, -100], [-22, -100], [18, -196], [-6, -206]], { z: [10, 60] })
    g.box('ink', 24, -172, 26, 102, { z: [10, 60] })
  },
  stall: (g) => {
    g.box('ink', 84, -170, 9, 170, { z: [40, 50], cross: false })
    g.box('butter', -88, -74, 176, 74, { z: [0, 50] })
    g.box('ink', -98, -86, 196, 12, { z: [-8, 56] })
    for (const [x, t] of [[-50, 'butter'], [-14, 'pale'], [22, 'butter']]) g.disc(t, x, -101, 15, { z: [10, 26] })
    g.box('ink', -93, -170, 9, 84, { z: [0, 10], cross: false })
    g.box('ink', 84, -170, 9, 84, { z: [0, 10], cross: false })
    for (let i = 0; i < 6; i++) {
      const x = -108 + i * 36
      g.solid(i % 2 ? 'pale' : 'ink', [[x, -200], [x + 36, -200], ...arc(x + 18, -168, 18, 0, 180, 8)], { z: [-14, 30], cross: i === 0 || i === 5 })
    }
  },
  school: (g) => {
    g.box('butter', -118, -86, 236, 86, { z: [0, 60] })
    g.box('butter', -38, -132, 76, 132, { z: [-14, 60] })
    g.solid('ink', [[-52, -132], [0, -178], [52, -132]], { z: [-20, 64] })
    g.flat('white', arc(0, -106, 16), -14)
    g.flat('ink', [[-1.5, -118], [1.5, -118], [1.5, -107], [9, -107], [9, -104], [-1.5, -104]], -14)
    g.flat('ink', rect(-15, -56, 30, 56), -14)
    for (const x of [-100, -68, 48, 80]) g.flat('ink', rect(x, -62, 20, 30))
  },
  crane: (g) => {
    g.box('butter', -64, -26, 88, 26, { z: [0, 60] })
    g.box('ink', -30, -206, 20, 180, { z: [18, 38] })
    g.box('ink', -96, -214, 210, 13, { z: [18, 38] })
    g.box('butter', -96, -201, 38, 34, { z: [12, 44] })
    g.box('ink', 87, -201, 4, 84, { z: [26, 30], cross: false })
    g.box('butter', 62, -118, 54, 44, { z: [10, 46] })
    g.solid('ink', [[-20, -238], [-14, -238], [50, -214], [-84, -214]], { z: [24, 30], cross: false })
  },
  windmill: (g) => {
    g.solid('butter', [[-34, -150], [34, -150], [54, 0], [-54, 0]], { z: [0, 56] })
    g.solid('ink', [[-42, -150], ...arc(0, -150, 42, 180, 360)], { z: [-4, 60] })
    g.flat('ink', rect(-14, -40, 28, 40))
    for (const a of [28, 118, 208, 298]) {
      const c = Math.cos((a * Math.PI) / 180)
      const s = Math.sin((a * Math.PI) / 180)
      const turn = (pts) => pts.map(([x, y]) => [x * c - y * s, -150 + x * s + y * c])
      g.solid('pale', turn([[12, -4], [92, -4], [92, 20], [12, 20]]), { z: [-22, -18], cross: false })
      g.flat('ink', turn([[0, -5], [96, -5], [96, 1], [0, 1]]), -22)
    }
    g.disc('ink', 0, -150, 11, { z: [-32, -18] })
  },
  gate: (g) => {
    g.box('butter', -96, -158, 36, 158, { z: [0, 46] })
    g.box('butter', 60, -158, 36, 158, { z: [0, 46] })
    g.box('ink', -118, -178, 236, 20, { z: [-6, 52] })
    g.box('ink', -100, -204, 200, 12, { z: [0, 46] })
    g.box('ink', -14, -192, 28, 14, { z: [8, 38], cross: false })
    g.disc('ink', 0, -126, 24, { z: [12, 26] })
    g.box('ink', -2, -158, 4, 10, { z: [16, 20], cross: false })
  },
  ladder: (g) => {
    g.box('butter', -4, -164, 100, 164, { z: [30, 90] })
    g.box('ink', -14, -178, 120, 14, { z: [24, 96] })
    const rail = (x) => [[x, 0], [x + 9, 0], [x + 69, -196], [x + 60, -196]]
    for (let i = 1; i < 7; i++) g.box('ink', -92 + i * 8.6, -i * 28, 48, 7, { z: [8, 14], cross: false })
    g.solid('ink', rail(-98), { z: [6, 14] })
    g.solid('ink', rail(-50), { z: [6, 14] })
  },
  easel: (g) => {
    g.solid('ink', [[2, -190], [12, -190], [44, 0], [34, 0]], { z: [46, 54], cross: false })
    g.solid('ink', [[-14, -214], [-4, -214], [-64, 0], [-76, 0]], { z: [10, 18], cross: false })
    g.solid('ink', [[4, -214], [14, -214], [76, 0], [64, 0]], { z: [10, 18], cross: false })
    g.box('butter', -80, -176, 160, 112, { z: [0, 12] })
    g.flat('white', rect(-68, -164, 136, 88))
    g.flat('ink', [[-68, -76], [-26, -128], [4, -96], [26, -118], [68, -76]])
    g.flat('butter', arc(40, -142, 11))
    g.box('ink', -88, -64, 176, 9, { z: [-8, 14] })
  },
  bench: (g) => {
    g.box('ink', 62, -190, 9, 190, { z: [60, 70], cross: false })
    g.solid('butter', [[42, -190], [91, -190], [104, -152], [29, -152]], { z: [44, 82] })
    g.box('butter', -108, -112, 190, 20, { z: [36, 42] })
    g.box('butter', -108, -84, 190, 16, { z: [36, 42] })
    g.box('ink', -92, -112, 10, 112, { z: [30, 36], cross: false })
    g.box('ink', 56, -112, 10, 112, { z: [30, 36], cross: false })
    g.box('butter', -108, -56, 190, 12, { z: [-6, 38] })
    g.box('ink', -92, -44, 10, 44, { z: [-4, 4], cross: false })
    g.box('ink', 56, -44, 10, 44, { z: [-4, 4], cross: false })
  },
  cart: (g) => {
    g.solid('ink', [[84, -106], [124, -146], [131, -139], [84, -92]], { z: [24, 32], cross: false })
    g.box('pale', -58, -146, 58, 50, { z: [12, 50] })
    g.box('ink', 6, -128, 48, 34, { z: [16, 50] })
    g.solid('butter', [[-102, -98], [92, -98], [76, -36], [-86, -36]], { z: [0, 60] })
    g.disc('ink', -46, -30, 30, { z: [-12, 0] })
    g.disc('ink', 44, -30, 30, { z: [-12, 0] })
    g.flat('pale', arc(-46, -30, 10), -12)
    g.flat('pale', arc(44, -30, 10), -12)
  },
  oven: (g) => {
    g.box('ink', 34, -214, 34, 90, { z: [24, 54] })
    g.solid('butter', [[-96, 0], [-96, -72], ...arc(0, -72, 96, 180, 360), [96, 0]], { z: [0, 70] })
    g.flat('ink', [[-46, -48], ...arc(0, -64, 46, 180, 360), [46, -48]])
    g.flat('butter', [[-20, -48], [-14, -72], [-4, -60], [4, -86], [14, -62], [22, -48]])
    g.box('ink', -106, -48, 212, 12, { z: [-14, 74] })
  },
  clock: (g) => {
    g.solid('ink', [[-54, -206], [0, -236], [54, -206]], { z: [-4, 48] })
    g.box('butter', -44, -206, 88, 194, { z: [0, 44] })
    g.box('ink', -56, -12, 112, 12, { z: [-6, 50] })
    g.flat('white', arc(0, -160, 32))
    g.flat('ink', [[-2, -184], [2, -184], [2, -161], [17, -153], [15, -149], [-2, -158]])
    g.flat('ink', rect(-24, -112, 48, 84))
    g.flat('butter', arc(4, -52, 11))
    g.flat('butter', rect(2, -112, 4, 52))
  },
}
const NAMES = Object.keys(FORMS)

// words in a job title or a course that suggest a form. Checked in this order.
const HINTS = [
  [/teach|tutor|lectur|professor|school|student|train(er|ing)/i, 'school'],
  [/bak(er|ery|ing)|chef|cook|kitchen|pastry|pizz/i, 'oven'],
  [/garden|landscape|forest|plant|ecolog|farm|horticult/i, 'tree'],
  [/architect|construct|site manager|civil|structur/i, 'crane'],
  [/design|artist|illustrat|paint|creative|art director|graphic/i, 'easel'],
  [/writ|editor|journal|librar|research|author|translat|histor/i, 'books'],
  [/shop|sales|retail|market|store|vendor|buyer/i, 'stall'],
  [/ship|sailor|marine|port|naval|captain|harbou?r/i, 'ship'],
  [/driver|logistic|deliver|transport|warehouse|courier/i, 'cart'],
  [/develop|software|engineer|program|data|analyst|account|admin|secretar/i, 'desk'],
  [/junior|assistant|intern|trainee|apprentice/i, 'ladder'],
  [/manag|director|head of|lead|chief|principal|founder|president/i, 'tower'],
  [/guide|tour|travel|scout|event/i, 'tent'],
  [/energy|electric|power|climate/i, 'windmill'],
  [/nurse|doctor|care|therap|clinic|social/i, 'house'],
]

// One form for each chapter. The same form does not come back within five tiles.
export function pickForms(chapters, chosen) {
  const want = chosen && typeof chosen === 'object' ? chosen : {}
  const out = []
  let turn = 0
  for (const c of chapters) {
    const near = out.slice(-5)
    const set = [want[c.place], want[c.title]].find((k) => typeof k === 'string' && Object.hasOwn(FORMS, k))
    let form = set
    if (!form && c.kind === 'earlier') form = 'books'
    if (!form) form = HINTS.filter(([re, f]) => re.test(c.title) && !near.includes(f)).map(([, f]) => f)[0]
    if (!form && c.kind === 'school') form = ['school', 'books', 'clock'].find((f) => !near.includes(f))
    while (!form) {
      const f = NAMES[turn++ % NAMES.length]
      if (!near.includes(f)) form = f
    }
    out.push(form)
  }
  return out
}

// A square tile, 400 by 400: a form, and in front of it a stretch of track.
// Every stretch starts and ends level at the same height, so any tile can follow any other.
export const TILE = 400
export const RAIL = 316
const FLOOR = 366
const DIPS = [() => 0, (t) => 22 * Math.sin(Math.PI * t) ** 2, (t) => -20 * Math.sin(Math.PI * t) ** 2, (t) => 16 * Math.sin(Math.PI * t) ** 2 * Math.sin(2 * Math.PI * t)]
export const railAt = (i, t) => RAIL + DIPS[i % DIPS.length](t)

// A run of rail from x0 to x1. It reaches a little past both ends, so tiles join without a gap.
function rail(g, front, i, x0 = 0, x1 = TILE) {
  const steps = i % DIPS.length ? 24 : 1
  const line = (up) => [
    [x0 - 8, RAIL + up],
    ...Array.from({ length: steps + 1 }, (_, k) => [x0 + ((x1 - x0) * k) / steps, railAt(i, k / steps) + up]),
    [x1 + 8, RAIL + up],
  ]
  for (let x = x0 + 70; x < x1; x += 260) {
    const y = railAt(i, (x - x0) / TILE)
    g.box('ink', x - 5, y + 9, 10, FLOOR - y - 9, { z: [-5, 5], cross: false })
  }
  g.solid('pale', [...line(0), ...line(9).reverse()], { z: [-16, 16], cross: false })
  g.solid('ink', [...line(-7), ...line(0).reverse()], { z: [13, 16], cross: false })
  front.solid('ink', [...line(-4), ...line(5).reverse()], { z: [-19, -16], cross: false })
}

// bare track, with nothing standing on it
export function stretch(x) {
  const g = draw()
  const front = draw()
  g.floor(0, x, FLOOR)
  rail(g, front, 0, 0, x)
  return [...g.parts, ...front.parts]
}

// the edge of a tile: a thin square with a cross at each corner, and the floor line
const frame = (g) => {
  g.mark(`M0 ${TILE}V0H${TILE}V${TILE}` + [[0, 0], [TILE, 0], [0, TILE], [TILE, TILE]].map(([x, y]) => `M${x - 9} ${y}h18M${x} ${y - 9}v18`).join(''))
  g.floor(0, TILE, FLOOR)
}

export function tile(form, i) {
  const g = draw()
  const front = draw()
  const own = draw()
  FORMS[form](own)
  // the form is drawn round (0, 0) and set down behind the track
  const [ox, oy] = lift([180, FLOOR], 40)
  frame(g)
  g.shadow(80, 300, FLOOR, 40, 100, 40)
  g.parts.push({ move: [ox, oy], parts: own.parts })
  g.dimV(FLOOR - 270, FLOOR, 24)
  g.dimH(70, 330, 386)
  rail(g, front, i)
  return { back: g.parts, front: front.parts }
}

// the last tile, where nothing has been built yet: posts and an empty plot
export function plot(i) {
  const g = draw()
  const front = draw()
  const [ox, oy] = lift([0, FLOOR], 30)
  frame(g)
  g.box('pale', 96 + ox, oy - 190, 200, 190, { z: [0, 70] })
  g.axis(196 + ox, oy - 95, 74)
  g.dimV(FLOOR - 199, FLOOR, 60, 100)
  g.dimH(111, 311, 130, 170)
  rail(g, front, i)
  return { back: g.parts, front: front.parts }
}

// A project's picture: three to five of ramp, wheel, hoop and block, arranged by its title.
export const GLYPH = { w: 300, h: 180 }
export function glyph(title) {
  const rnd = seeded(title)
  const g = draw()
  const front = draw()
  const floor = 150
  const n = 3 + Math.floor(rnd() * 3)
  const room = 262 / n
  const kinds = ['ramp', 'wheel', 'hoop', 'block']
  let last = ''
  const seen = []
  g.floor(0, 300, floor)
  const start = Math.floor(rnd() * 4)
  for (let i = 0; i < n; i++) {
    let kind = i < 2 ? kinds[(start + i * (1 + Math.floor(rnd() * 2))) % 4] : kinds[Math.floor(rnd() * 4)]
    if (kind === last) kind = kinds[(kinds.indexOf(kind) + 1) % 4]
    last = kind
    seen.push(kind)
    const x = 12 + i * room
    const w = room - 8
    const tall = 0.45 + rnd() * 0.55
    const tone = ['butter', 'ink', 'butter', 'pale'][Math.floor(rnd() * 4)]
    if (kind === 'block') {
      const h = 34 + tall * 78
      g.shadow(x, x + w * 0.9, floor, 0, 30, 14)
      g.box(tone, x, floor - h, w * 0.9, h, { z: [0, 34] })
      if (rnd() > 0.4) g.flat(tone === 'ink' ? 'butter' : 'ink', rect(x + w * 0.2, floor - h + 14, w * 0.36, 12))
      if (rnd() > 0.45) g.disc('butter', x + w * 0.42, floor - h - 10, 10, { z: [10, 14] })
    } else if (kind === 'wheel') {
      const r = Math.min(w * 0.52, 26 + tall * 20)
      g.shadow(x + r * 0.5, x + r * 1.6, floor, 0, 20, 12)
      g.disc(tone === 'pale' ? 'ink' : tone, x + r, floor - r, r, { z: [4, 24] })
      g.flat('pale', arc(x + r, floor - r, r * 0.45), 4)
      g.flat('ink', arc(x + r, floor - r, r * 0.14), 4)
    } else if (kind === 'ramp') {
      const h = 30 + tall * 60
      const down = rnd() > 0.5
      g.shadow(x, x + w, floor, 0, 30, 12)
      g.solid(tone, down ? [[x, floor - h], [x + w, floor], [x, floor]] : [[x + w, floor - h], [x + w, floor], [x, floor]], { z: [0, 34] })
      const [mx, my] = lift([x + w * (down ? 0.36 : 0.64), floor - h * 0.64], 17)
      g.disc('butter', mx + (down ? 5 : -5), my - 10, 10, { z: [0, 4] })
    } else {
      const r = 24 + tall * 14
      const cx = x + w * 0.45
      g.box('ink', cx - 1, floor - 24, 7, 24, { z: [-3, 3], cross: false })
      g.hoop(tone === 'pale' ? 'ink' : tone, cx, floor - 20 - r, r, true, 9)
      front.hoop(tone === 'pale' ? 'ink' : tone, cx, floor - 20 - r, r, false, 9)
    }
  }
  g.dimH(14, 14 + n * room - 8, floor + 16)
  return { back: g.parts, front: front.parts, of: seen.join(', ') }
}
export { NAMES }
