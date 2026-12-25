// The third leaf: a heart, the main vessels going out from it, and the organs, which are printed only when a
// project needs one. Everything finer is scattered by a fixed throw of the dice, the same for everybody.
import { across, at, closed, dice, edge, mirror, shade, stem, tube } from './engrave'
import { FINGERS } from './body'

const MAIN = {
  arch: [[-3, 238, 6], [-7, 216, 6.4], [3, 199, 6.4], [14, 210, 6], [13, 236, 5.6]],
  aorta: [[13, 232, 5.6], [10, 270, 5.4], [5, 330, 5], [2, 396, 4.6]],
  iliac: [[2, 392, 4], [18, 414, 3.8], [36, 438, 3.6], [47, 462, 3.4]],
  femoral: [[47, 460, 3.4], [51, 500, 3.2], [44, 550, 3], [35, 594, 2.8], [41, 630, 2.6], [47, 652, 2.4]],
  tibial: [[47, 650, 2.4], [55, 694, 2.1], [51, 754, 1.8], [42, 814, 1.4], [38, 838, 1]],
  subclavian: [[5, 199, 3.8], [20, 179, 3.8], [50, 174, 3.6], [80, 190, 3.4]],
  brachial: [[79, 189, 3.4], [92, 226, 3.1], [105, 280, 2.8], [121, 330, 2.6]],
  radial: [[121, 328, 2.2], [139, 364, 1.9], [153, 408, 1.7], [165, 450, 1.4]],
  carotid: [[5, 199, 3.2], [13, 176, 3], [17, 150, 2.8], [21, 122, 2.4]],
  temporal: [[21, 124, 2.2], [31, 98, 1.8], [33, 70, 1.4], [25, 44, 0.8]],
}
const THIN = {
  tibial: [[[45, 652], [30, 694], [27, 754], [31, 816], [30, 846]]],
  radial: [[[121, 330], [121, 364], [135, 410], [150, 450]]],
  temporal: [[[21, 124], [16, 98], [10, 66], [4, 40]]],
}

export function vessels() {
  const out = []
  const roll = dice(41)
  // fine branches off a vessel, alternately to either side
  const twigs = (line, n, len, from = 0.1) => {
    let d = ''
    for (let i = 0; i < n; i++) {
      const t = from + ((1 - from) * (i + roll() * 0.7)) / n
      const [p, q] = [at(line, t), at(line, Math.min(1, t + 0.02))]
      const a = Math.atan2(q[1] - p[1], q[0] - p[0]) + (i % 2 ? 1 : -1) * (0.5 + roll() * 0.5)
      const l = len * (0.6 + roll() * 0.7)
      const b = a + (roll() - 0.5) * 1.2
      const m = [p[0] + Math.cos(a) * l * 0.5, p[1] + Math.sin(a) * l * 0.5]
      const e = [m[0] + Math.cos(b) * l * 0.5, m[1] + Math.sin(b) * l * 0.5]
      d += stem([p, m, e], 1.5, 0.2)
      const c = b + (i % 3 ? 0.8 : -0.8)
      d += stem([m, [m[0] + Math.cos(c) * l * 0.3, m[1] + Math.sin(c) * l * 0.3]], 0.9, 0.2)
    }
    return d
  }
  const form = (st, n) => {
    const r = tube(st)
    return { edge: edge(r), hatch: across(r, n, { depth: 0.62, w: 0.95 }) }
  }
  const LEN = { iliac: 20, femoral: 30, tibial: 15, subclavian: 17, brachial: 18, radial: 12, carotid: 9, temporal: 10 }
  for (const k of ['r', 'l']) {
    const m = k === 'r' ? 1 : -1
    for (const name of ['temporal', 'carotid', 'radial', 'brachial', 'subclavian', 'tibial', 'femoral', 'iliac']) {
      const st = MAIN[name].map(([x, y, w]) => [x * m, y, w])
      const line = st.map(([x, y]) => [x, y])
      let fine = twigs(line, name === 'femoral' ? 13 : 8, LEN[name])
      // the companion vein, a thinner line beside it
      if (name !== 'temporal' && name !== 'carotid') fine += stem(line.map(([x, y]) => [x + 6.5 * m, y + 2]), 1.7, 1)
      for (const l of THIN[name] || []) {
        const own = k === 'r' ? l : mirror(l)
        fine += stem(own, 3, 1.2) + twigs(own, 8, LEN[name] * 0.8)
      }
      if (name === 'radial') for (const l of k === 'r' ? FINGERS : FINGERS.map(mirror)) fine += stem([[162 * m, 462], l[0], l[1], l[2]], 1.6, 0.4)
      if (name === 'tibial') for (let i = 0; i < 5; i++) fine += stem([[(38 + i) * m, 832], [(31 + i * 7) * m, 848], [(26 + i * 11) * m, 861 - i]], 1.4, 0.3)
      out.push({ key: `${name}-${k}`, forms: [{ edge: '', hatch: fine }, form(st, name === 'femoral' ? 48 : 22)] })
    }
  }
  const aorta = MAIN.aorta
  out.push({ key: 'aorta', forms: [{ edge: '', hatch: twigs(aorta.map(([x, y]) => [x, y]), 16, 34, 0.12) }, form(aorta, 46)] })
  const heart = [[-8, 224], [8, 220], [26, 230], [34, 250], [30, 272], [18, 284], [2, 274], [-14, 262], [-20, 242]]
  const grooves = [[[10, 222], [16, 246], [20, 280]], [[16, 246], [26, 254], [30, 266]], [[-14, 236], [0, 244], [15, 244]]]
  out.push({ key: 'heart', forms: [{ edge: closed(heart), hatch: shade(heart, { gap: 3.2, depth: 0.62, w: 1.25, bow: 4 }) + grooves.map((l) => stem(l, 1.6, 0.5)).join('') }] })
  out.push({ key: 'arch', forms: [form(MAIN.arch, 26)] })
  return out
}

const LUNG = [[17, 200], [30, 189], [46, 204], [58, 240], [64, 276], [55, 292], [40, 286], [37, 252], [27, 224]]
const KIDNEY = [[31, 342], [43, 340], [52, 354], [50, 374], [39, 384], [29, 376], [34, 363], [28, 352]]
// [name, outline, where its vessel enters, where its label points, lines inside it]
const ORGANS = [
  ['lung-l', mirror(LUNG), [-22, 232], [-50, 252], [[[-24, 232], [-40, 244], [-50, 270]], [[-36, 240], [-42, 222], [-38, 206]]]],
  ['stomach', [[14, 298], [28, 290], [46, 294], [55, 314], [48, 338], [26, 352], [4, 350], [-2, 340], [16, 334], [28, 320], [22, 308]], [16, 320], [46, 322], [[[22, 296], [38, 312], [34, 334], [10, 344]]]],
  ['liver', [[-64, 300], [-42, 289], [-8, 290], [16, 296], [6, 312], [-16, 322], [-36, 338], [-56, 342], [-67, 322]], [-6, 312], [-48, 314], [[[-16, 292], [-20, 306], [-17, 320]]]],
  ['kidney-r', KIDNEY, [31, 362], [44, 362], [[[36, 350], [41, 362], [37, 376]]]],
  ['lung-r', LUNG, [28, 220], [52, 250], [[[26, 220], [42, 240], [52, 270]], [[38, 236], [44, 222], [40, 208]]]],
  ['kidney-l', mirror(KIDNEY), [-31, 362], [-44, 362], [[[-36, 350], [-41, 362], [-37, 376]]]],
  ['bowel', [[-30, 396], [-10, 390], [12, 391], [32, 398], [36, 416], [24, 434], [2, 440], [-22, 435], [-36, 416]], [0, 400], [-24, 416], [[[-28, 402], [-8, 398], [14, 400], [28, 406], [20, 414], [-6, 410], [-28, 414], [-24, 424], [2, 420], [26, 422], [14, 431], [-14, 430]]]],
  ['spleen', [[58, 300], [68, 298], [73, 314], [68, 332], [59, 328], [60, 314]], [60, 314], [67, 316], []],
  ['thyroid', [[-13, 144], [-6, 142], [0, 151], [6, 142], [13, 144], [13, 158], [6, 163], [0, 157], [-6, 163], [-13, 158]], [0, 158], [-9, 152], []],
  ['cerebrum', [[0, 24], [22, 28], [33, 42], [35, 60], [22, 70], [0, 72], [-22, 70], [-35, 60], [-33, 42], [-22, 28]], [12, 71], [-22, 46], [[[0, 26], [1, 48], [0, 70]], [[-28, 40], [-16, 36], [-20, 48], [-8, 46], [-12, 58], [-26, 58]], [[28, 40], [16, 36], [20, 48], [8, 46], [12, 58], [26, 58]]]],
]
export const ORGAN_COUNT = ORGANS.length

// Where each vessel is labelled, and where a branch to an organ leaves it. Ordered from the heart outward.
export const POSTS = [
  { part: 'arch', at: [12, 204], tap: [13, 214] },
  { part: 'aorta', at: [4, 340], tap: [6, 318], side: -1 },
  { part: 'subclavian-r', at: [46, 174], tap: [16, 184] },
  { part: 'carotid-l', at: [-17, 150], tap: [-13, 176] },
  { part: 'iliac-r', at: [30, 430], tap: [9, 402] },
  { part: 'brachial-l', at: [-101, 262], tap: [-30, 178] },
  { part: 'femoral-r', at: [48, 530], tap: [16, 412] },
  { part: 'femoral-l', at: [-48, 530], tap: [-12, 412] },
  { part: 'temporal-r', at: [32, 84], tap: [17, 146] },
  { part: 'radial-l', at: [-143, 376], tap: [-20, 180] },
  { part: 'tibial-r', at: [54, 706], tap: [20, 416] },
  { part: 'tibial-l', at: [-54, 720], tap: [-18, 416] },
]

export function organ(i) {
  const [name, ring, , point, lines] = ORGANS[i]
  const big = name.startsWith('lung') || name === 'liver' || name === 'cerebrum' || name === 'bowel'
  return { key: name, at: point, forms: [{ edge: closed(ring), hatch: shade(ring, { gap: big ? 3.6 : 3, depth: 0.55, w: 1.2, bow: 3.5 }) + lines.map((l) => stem(l, 1.5, 0.6)).join('') }] }
}

// Hands out organs one by one, each time the free one nearest the vessel that has to feed it.
export function assignOrgans(taps) {
  const free = new Set(ORGANS.keys())
  return taps.map((tap) => {
    let best = -1
    let least = Infinity
    for (const i of free) {
      const [, , [x, y]] = ORGANS[i]
      const cost = i * 7 + (tap ? Math.hypot(x - tap[0], y - tap[1]) : 0)
      if (cost < least) [best, least] = [i, cost]
    }
    free.delete(best)
    return best
  })
}

// The branch from a vessel to its organ.
export function feeder(tap, i) {
  const [x, y] = ORGANS[i][2]
  const [dx, dy] = [x - tap[0], y - tap[1]]
  const bend = Math.abs(dx) < 8 ? 9 : 0
  return stem([tap, [tap[0] + dx * 0.3 + bend, tap[1] + dy * 0.55], [tap[0] + dx * 0.7 + bend, tap[1] + dy * 0.9], [x, y]], 3.4, 2)
}
