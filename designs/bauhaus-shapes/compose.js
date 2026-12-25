// The poster compositions. Every shape gets a place for each of the three formats:
//   w  wide sheet: x and y in hundredths of the sheet, d (its box) in units of --u
//   t  upright sheet: the same
//   p  phone sheet, taller than the screen: x in hundredths of the width, y and d in units of --u (the width)
// and the angle it lies at, which is the same in all three.
import { ems } from './geometry'

const TILT = { circle: -53, poly: -27, half: -146, ring: 128 }
const TRI = [-47, -22, -74, -100, -12]

// Places for the large shapes, by how many there are of them.
const BIG = {
  3: {
    w: { about: [20.5, 37, 0.58], work: [45, 61, 0.67], projects: [65.5, 29, 0.64] },
    t: { about: [33, 26.5, 0.55], work: [69, 51.6, 0.64], projects: [25.5, 62.5, 0.54] },
  },
  2: {
    w: [
      [27, 43, 0.72],
      [56, 53, 0.78],
    ],
    t: [
      [36, 27, 0.68],
      [58, 56, 0.76],
    ],
  },
  1: { w: [[41, 48, 0.95]], t: [[50, 47, 0.9]] },
}
// equal weight for more sides: a many-sided shape of the same width looks heavier than a square
const weigh = (sides) => (1 + Math.sqrt(2 / ((sides / 2) * Math.sin((2 * Math.PI) / sides)))) / 2

// the dotted arc (x, y, width) and the upright thin line (x, length), by the number of large shapes
const LINES = {
  3: { w: [20.5, 37, 0.78, 47.5, 27], t: [33, 26.5, 0.74, 63, 20] },
  2: { w: [27, 43, 0.9, 79, 36], t: [36, 27, 0.86, 76, 22] },
  1: { w: [41, 48, 1.14, 9.5, 93], t: [50, 47, 0.98, 2.5, 96] },
  0: { w: [20.5, 37, 0.78, 47.5, 27], t: [33, 26.5, 0.74, 63, 20] },
}

// The further triangles stand where the rest leaves room: `bars` and `half` say what else is on the sheet.
const small = (bars, half) => ({
  w: [
    [90, 15.5, 0.31],
    ...(bars ? [] : [[78.5, 58, 0.26]]),
    half ? [29.5, 86, 0.2] : [9, 76, 0.24],
    [41, 13.5, 0.2],
    [93.5, 57, 0.17],
  ],
  t: [
    [84, 19.5, 0.3],
    [91.5, 74, 0.22],
    [11.5, 46.5, 0.22],
    bars ? [95, 37, 0.19] : [50, 85, 0.24],
  ],
})

export function compose({ shapes, rtl, caption, line }) {
  const big = shapes.filter((s) => ['about', 'work', 'projects'].includes(s.id))
  const order = ['about', 'work', 'projects'].filter((id) => big.some((s) => s.id === id))
  const smalls = shapes.filter((s) => s.kind === 'tri' && s.id !== 'projects')
  const bars = shapes.filter((s) => s.kind === 'bar')
  const places = {}

  big.forEach((s) => {
    const slot = (m) => (order.length === 3 ? BIG[3][m][s.id] : BIG[order.length][m][order.indexOf(s.id)])
    const f = s.kind === 'poly' ? weigh(s.sides) : 1
    const [w, t] = [slot('w'), slot('t')]
    if (order.length === 3 && s.sides > 4) return (places[s.id] = { a: TILT.poly, w: [w[0] + 2.5, w[1], w[2] * f], t: [t[0], t[1] + 0.5, t[2] * f] })
    places[s.id] = { a: s.kind === 'tri' ? TRI[0] : TILT[s.kind], w: [w[0], w[1], w[2] * f], t: [t[0], t[1], t[2] * f] }
  })
  const half = shapes.find((s) => s.kind === 'half')
  const room = small(bars.length > 0, half)
  smalls.forEach((s, i) => {
    places[s.id] = { a: TRI[(i + 1) % TRI.length], w: room.w[i], t: room.t[i] }
  })
  // parallel bars; up to three stand loosely, more close up into a ladder that climbs to the right. Each is at least as long as its name
  const packed = bars.length > 3
  bars.forEach((s, i) => {
    const n = ems(s.faces[0].print)
    const rhythm = [0.56, 0.42, 0.5, 0.34, 0.46, 0.38][i]
    const long = (least, most, by = 1) => Math.min(most, Math.max(rhythm * by, least))
    places[s.id] = {
      a: -62,
      w: packed ? [61 + i * 5, 72 - i * 1.4, long(n * 0.033 + 0.07, 0.6, 0.86)] : [63.5 + i * 6, 72 + (i % 2) * 4, long(n * 0.033 + 0.07, 0.72)],
      t: packed ? [43 + i * 6.2, 86 - i * 1.2, long(n * 0.028 + 0.05, 0.5, 0.6)] : [46 + i * 7.6, 85 + (i % 2) * 1.6, long(n * 0.028 + 0.05, 0.6, 0.64)],
      p: [0, 0, long(n * 0.049 + 0.1, 0.86)],
    }
  })
  if (half) places[half.id] = { a: TILT.half, w: [11, 84, 0.42], t: [19, 90, 0.36] }
  const dial = shapes.find((s) => s.kind === 'ring')
  if (dial) places[dial.id] = { a: TILT.ring }

  // the phone sheet is laid from the top down, large shapes swinging from side to side and just touching
  const lines = (text, size) => Math.ceil((ems(text) * size) / 330)
  let y = (16 + caption.reduce((n, c) => n + lines(c, 17) * 22, 0) + (line ? 10 + Math.min(4, lines(line, 23)) * 27 : 0) + 74) / 390
  const put = (s, x, d, over = 0.07) => {
    places[s.id].p = [x, y + d / 2, d]
    y += d * (1 - over)
  }
  const swing = { circle: [43, 0.8], poly: [52, 0.99], tri: [45, 0.96] }
  big.forEach((s) => put(s, swing[s.kind][0], swing[s.kind][1] * (s.kind === 'poly' ? weigh(s.sides) : 1), s.kind === 'poly' ? 0.13 : 0.1))
  smalls.forEach((s, i) => {
    places[s.id].p = [i % 2 ? 27 : 72, y + 0.24, 0.5]
    y += i % 2 || i === smalls.length - 1 ? 0.42 : 0.2
  })
  if (smalls.length % 2) y -= 0.14 // the last small triangle stands on the right, so there is room on the left
  if (half) put(half, 35, 0.72, 0.16)
  if (bars.length) {
    const rows = Math.ceil(bars.length / 3)
    bars.forEach((s, i) => {
      const row = Math.floor(i / 3)
      const n = Math.min(3, bars.length - row * 3)
      places[s.id].p = [50 + ((i % 3) - (n - 1) / 2) * 25, y + 0.36 + row * 0.62 + (i % 3) * 0.06, places[s.id].p[2]]
    })
    y += 0.8 + (rows - 1) * 0.62
  }
  if (dial) {
    if (!bars.length) y += 0.1
    const tall = Math.max(150, dial.faces.length * 44 + 40) / 390
    places[dial.id].p = [0, y + tall / 2, 0]
    y += tall
  }

  const floor = Math.max(y, ...Object.values(places).filter((p) => p.p[2]).map((p) => p.p[1] + p.p[2] / 2))
  const head = big.length ? places[order[0]].p : null
  const [ax, ay, aw, vx, vh] = LINES[order.length].w
  const [bx, by, bw, ux, uh] = LINES[order.length].t
  const decor = { '--wax': ax, '--way': ay, '--waw': aw, '--wvx': vx, '--wvh': vh, '--tax': bx, '--tay': by, '--taw': bw, '--tvx': ux, '--tvh': uh }
  if (head) Object.assign(decor, { '--pax': head[0], '--pay': head[1].toFixed(3), '--paw': (head[2] + 0.2).toFixed(3), '--parc': order[0] === 'about' ? '-12deg' : '78deg' })

  if (rtl)
    for (const p of Object.values(places)) {
      p.a = -p.a
      for (const m of ['w', 't', 'p']) if (p[m]) p[m] = [100 - p[m][0], p[m][1], p[m][2]]
    }
  return { places, tall: floor + 0.04, decor }
}
