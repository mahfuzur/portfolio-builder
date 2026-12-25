// The fourth leaf: a cord down the middle and lines running out from it.
import { at, closed, dice, stem } from './engrave'
import { FINGERS } from './body'

export function nerves() {
  const out = []
  const roll = dice(7)
  const hairs = (line, n, len) => {
    let d = ''
    for (let i = 0; i < n; i++) {
      const t = 0.08 + (0.9 * (i + roll() * 0.6)) / n
      const [p, q] = [at(line, t), at(line, Math.min(1, t + 0.02))]
      const a = Math.atan2(q[1] - p[1], q[0] - p[0]) + (i % 2 ? 1 : -1) * (0.35 + roll() * 0.4)
      const l = len * (0.7 + roll() * 0.7)
      const wave = (roll() - 0.5) * 0.7
      d += stem([p, [p[0] + Math.cos(a) * l * 0.5, p[1] + Math.sin(a) * l * 0.5], [p[0] + Math.cos(a + wave) * l, p[1] + Math.sin(a + wave) * l]], 1, 0.2)
    }
    return d
  }
  for (const k of ['r', 'l']) {
    const m = k === 'r' ? 1 : -1
    const S = (l) => l.map(([x, y]) => [x * m, y])
    // from the neck to the arm: strands that plait and part again
    let arm = ''
    ;[138, 147, 156, 165].forEach((y, i) => (arm += stem(S([[3, y], [22, y + 10 - i], [48, 176 + ((i * 5) % 9)], [78, 192 + i * 2]]), 1.8, 1.8)))
    const long = [
      [[78, 192], [100, 230], [116, 280], [135, 326], [152, 376], [167, 446]],
      [[78, 195], [94, 234], [107, 284], [124, 332], [141, 384], [158, 450]],
      [[78, 198], [86, 240], [97, 290], [112, 330], [126, 384], [148, 450]],
    ].map(S)
    const fingers = k === 'r' ? FINGERS : FINGERS.map(S)
    for (const l of long) arm += stem(l, 2.8, 1.4) + hairs(l, 13, 20)
    ;[[0, 4], [1, 2], [1, 3], [2, 1], [2, 0]].forEach(([n, i]) => (arm += stem([long[n][5], fingers[i][0], fingers[i][1], fingers[i][2]], 1.3, 0.3)))
    out.push({ key: `arm-${k}`, forms: [{ edge: '', hatch: arm }] })

    // between the ribs
    let ribs = ''
    for (let i = 0; i < 11; i++) {
      const y = 176 + i * 13.4
      const w = Math.min(69, 44 + i * 5) - Math.max(0, i - 7) * 2
      const l = S([[4, y], [w * 0.5, y + 1], [w * 0.92, y + 13], [w * 0.96, y + 26], [w * 0.66, y + 36 + i * 0.5]])
      ribs += stem(l, 1.7, 0.4) + hairs(l, 5, 10)
    }
    out.push({ key: `ribs-${k}`, forms: [{ edge: '', hatch: ribs }] })

    let leg = ''
    const runs = [
      [[4, 352], [28, 392], [57, 436], [64, 490], [58, 550], [50, 600]],
      [[4, 372], [22, 412], [36, 446], [30, 500], [22, 560], [22, 620], [22, 690], [28, 770], [30, 826]],
      [[4, 392], [24, 426], [47, 466], [49, 540], [44, 612], [52, 660], [60, 710], [55, 770], [48, 830]],
    ].map(S)
    runs.forEach((l, i) => (leg += stem(l, i === 2 ? 4.2 : 2.6, 1) + hairs(l, i ? 19 : 12, 24)))
    for (let i = 0; i < 5; i++) leg += stem(S([[47 - i * 2, 826], [38 + i * 6, 846], [27 + i * 11, 861 - i * 1.4]]), 1.2, 0.3)
    out.push({ key: `leg-${k}`, forms: [{ edge: '', hatch: leg }] })
    out.push({ key: `head-${k}`, forms: [{ edge: '', hatch: [0, 1, 2, 3].map((i) => stem(S([[6, 94 + i * 6], [22, 92 + i * 5], [34 - i * 3, 80 + i * 9]]), 1.4, 0.3)).join('') }] })
  }
  // the cord
  let ticks = ''
  for (let y = 100; y < 400; y += 6.6) ticks += stem([[-3, y], [3, y + 1.4]], 1.2, 0.5)
  const tail = [-12, -7, -2.5, 2.5, 7, 12].map((x) => stem([[x * 0.2, 398], [x * 0.7, 420], [x, 446]], 1.4, 0.3)).join('')
  out.push({ key: 'cord', forms: [{ edge: 'M-3.400 80L-3.400 396L0 408L3.400 396L3.400 80Z', hatch: ticks + tail }] })
  const half = [[0, 23], [18, 26], [30, 37], [34, 54], [28, 70], [14, 78]]
  const ring = [...half, [0, 80], ...half.slice(1).reverse().map(([x, y]) => [-x, y])]
  // folds: nested wandering lines, turned over for the other half
  const folds = [
    [[4, 32], [12, 30], [16, 38], [8, 42], [6, 50], [14, 52]],
    [[22, 34], [24, 42], [17, 47], [22, 54], [30, 50]],
    [[5, 58], [12, 60], [18, 58], [20, 66], [12, 70], [5, 68]],
    [[28, 58], [25, 63], [26, 68]],
  ]
  const inside = [...folds, ...folds.map((l) => l.map(([x, y]) => [-x, y]))].map((l) => stem(l, 1.6, 1)).join('')
  out.push({ key: 'brain', forms: [{ edge: closed(ring), hatch: inside + stem([[0, 24], [0.6, 50], [0, 78]], 2, 1.2) }] })
  return out
}

// Where a line to the margin leaves the figure, best first. Left and right by turns.
export const ENDS = [
  { part: 'brain', at: [24, 44] },
  { part: 'arm-l', at: [-100, 232] },
  { part: 'arm-r', at: [116, 282] },
  { part: 'leg-l', at: [-62, 476] },
  { part: 'leg-r', at: [49, 540] },
  { part: 'head-l', at: [-30, 84] },
  { part: 'ribs-r', at: [66, 218] },
  { part: 'arm-l', at: [-140, 384] },
  { part: 'arm-r', at: [150, 372] },
  { part: 'leg-l', at: [-50, 600] },
  { part: 'leg-r', at: [59, 706] },
  { part: 'leg-l', at: [-54, 770] },
]
