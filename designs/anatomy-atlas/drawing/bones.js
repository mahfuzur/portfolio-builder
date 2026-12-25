// The first leaf. Drawn back to front; each bone hides what lies behind it on the same leaf.
import { across, along, closed, curve, edge, fibres, mirror, mx, oval, shade, stem, tube } from './engrave'
import { FINGERS, hand } from './body'

const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

// A long bone: a tube shaded on its right, with one or two lines down the shaft.
function shaft(st, n) {
  const r = tube(st)
  return { edge: edge(r), hatch: across(r, n, { depth: 0.58, w: 1.25 }) + along(r, 0.3, 0.14, 0.82, 0.8) }
}
const plate = (pts, opt) => ({ edge: closed(pts), hatch: shade(pts, opt) })
const flip = (st) => st.map(([x, y, w]) => [-x, y, w])

export function bones() {
  const out = []
  const add = (key, ...forms) => out.push({ key, forms })
  const sides = [['r', (p) => p], ['l', mirror]]

  // the backs of the ribs, seen through the front
  const W = [36, 50, 60, 66, 70, 72, 72, 70, 66, 60]
  const back = []
  const front = []
  W.forEach((w, i) => {
    const y0 = 165 + i * 15
    const ym = y0 + 20 + i * 2.6
    const ye = i < 7 ? 180 + i * 13 : 272 + (i - 7) * 15
    const xe = i < 7 ? 11 : 18 + (i - 7) * 12
    for (const m of [1, -1]) {
      const turn = (l) => l.map(([x, y, t]) => [x * m, y, t])
      back.push(tube(turn([[12, y0, 2.6], [w * 0.5, y0 - 1, 2.6], [w * 0.88, y0 + 8, 2.6], [w, ym, 2.4]])))
      front.push(tube(turn([[w, ym - 4, 2.6], [w - 4, ym + 13, 3.6], [w * 0.68, ym + 20 + i * 0.6, 3.8], [w * 0.36 + xe * 0.5, (ym + 22 + ye) / 2 + 5, 3.5], [xe, ye, 3.2]])))
    }
  })
  for (const m of [1, -1])
    for (const [y, l] of [[318, 44], [331, 34]]) back.push(tube([[13 * m, y, 2.4], [l * 0.7 * m, y + 6, 2.4], [l * m, y + 20, 1.2]]))
  add('ribs', { edge: back.map(edge).join(''), hatch: back.map((r) => fibres(r, 2, { w: 0.7 })).join('') })

  for (const [k, side] of sides) {
    const blade = side([[54, 176], [88, 174], [95, 190], [84, 206], [75, 236], [66, 250], [58, 220]])
    add('scapula-' + k, plate(blade, { gap: 3.6, depth: 0.7, w: 1 }))
  }

  // the spine, from the skull down
  const spine = []
  for (let i = 0; i < 24; i++) {
    const [y, w, h] = i < 7 ? [124 + i * 6, 8.5 + i * 0.4, 4.6] : i < 19 ? [167 + (i - 7) * 12.6, 10 + (i - 7) * 0.4, 10] : [320 + (i - 19) * 16, 15 + (i - 19) * 1.2, 13]
    const box = [[-w, y], [0, y - 1], [w, y], [w * 0.84, y + h / 2], [w, y + h], [0, y + h + 1], [-w, y + h], [-w * 0.84, y + h / 2]]
    const wing = i > 18 ? stem([[-w, y + 5], [-w - 9, y + 3]], 3, 1) + stem([[w, y + 5], [w + 9, y + 3]], 3, 1) : ''
    spine.push({ edge: closed(box), hatch: shade(box, { gap: 2.4, depth: 0.55, w: 0.95, bow: 0.8, slope: 0 }) + wing })
  }
  add('spine', { edge: spine.map((v) => v.edge).join(''), hatch: spine.map((v) => v.hatch).join('') })
  const sacrum = [[-24, 401], [0, 398], [24, 401], [18, 420], [8, 440], [0, 452], [-8, 440], [-18, 420]]
  const holes = [408, 418, 428].flatMap((y, i) => [oval(9 - i * 1.8, y, 1.8, 1.8), oval(-9 + i * 1.8, y, 1.8, 1.8)])
  add('spine', { edge: closed(sacrum), hatch: shade(sacrum, { gap: 3, depth: 0.5, w: 1 }) + holes.map(closed).join('') })

  add('ribs', { edge: front.map(edge).join(''), hatch: front.map((r) => fibres(r, 3, { w: 0.9 }) + across(r, 13, { depth: 0.7, w: 0.8 })).join('') })
  const sternum = [[-14, 171], [0, 174], [14, 171], [9, 188], [8, 200], [10, 234], [8, 264], [0, 284], [-8, 264], [-10, 234], [-8, 200], [-9, 188]]
  add('sternum', plate(sternum, { gap: 3, depth: 0.5, w: 1, bow: 1 }))

  for (const [k, side] of sides) {
    const put = (st) => (k === 'r' ? st : flip(st))
    // hip
    const wing = side([[18, 408], [28, 390], [50, 379], [74, 384], [83, 402], [76, 420], [66, 434], [50, 434], [32, 428]])
    const ring = side([[50, 430], [68, 432], [66, 450], [54, 470], [42, 472], [30, 458], [6, 454], [3, 443], [24, 440]])
    const gap = side(oval(43, 452, 9, 6.5))
    add('pelvis-' + k, plate(ring, { gap: 3.2, depth: 0.55, w: 1 }), { edge: closed(gap), hatch: '' }, plate(wing, { gap: 3.4, depth: 0.62, w: 1.15, bow: 5 }))
    const crest = side([[24, 402], [38, 392], [56, 388], [72, 394]])
    add('pelvis-' + k, { edge: '', hatch: stem(crest, 1.2, 0.4) })

    // leg
    add('fibula-' + k, shaft(put([[60, 642, 5], [61, 664, 3], [60, 700, 2.8], [57, 760, 2.8], [54, 798, 3.6], [53, 816, 5]]), 40))
    add('tibia-' + k, shaft(put([[43, 628, 15], [42, 638, 16], [41, 658, 9], [41, 700, 7], [41, 760, 6], [41, 796, 7.5], [41, 812, 10]]), 52))
    const toes = [0, 1, 2, 3, 4].map((i) => {
      const [a, b, c] = [[33 + i * 5.2, 826], [27 + i * 9, 849 - (i > 2 ? (i - 2) * 1.5 : 0)], [25 + i * 11.4, 864 - i * 1.4]]
      const w = i ? 2.6 : 3.8
      const cut = lerp(b, c, 0.12)
      return [put([[...a, w], [...lerp(a, b, 0.5), w * 0.7], [...b, w * 1.1]]), put([[...cut, w], [...lerp(cut, c, 0.5), w * 0.75], [...c, w * 0.95]])]
    }).flat()
    add('foot-' + k, ...toes.map((st) => shaft(st, 6)), plate(side([[29, 814], [44, 811], [57, 815], [60, 826], [46, 830], [30, 828]]), { gap: 3, w: 1 }))
    const neck = put([[60, 436, 7], [68, 441, 6.5], [77, 450, 8]])
    add('femur-' + k, shaft(neck, 8), shaft(put([[77, 440, 6], [75, 454, 10], [71, 480, 7.6], [63, 530, 6.6], [54, 578, 7.4], [48, 602, 12], [45, 616, 18], [44, 624, 15]]), 66), plate(side(oval(58, 436, 9.5, 9.5)), { gap: 2.8, w: 1 }))
    add('patella-' + k, plate(side(oval(44, 612, 9, 10)), { gap: 2.8, w: 1 }))

    // arm
    add('ulna-' + k, shaft(put([[120, 326, 6.5], [123, 338, 6.5], [130, 368, 4.6], [141, 408, 3.6], [149, 438, 3.4], [151, 446, 4.4]]), 40))
    add('radius-' + k, shaft(put([[135, 334, 6.4], [137, 344, 4.4], [146, 376, 4.6], [155, 412, 4.8], [162, 436, 6.6], [165, 446, 8.4]]), 40))
    add('humerus-' + k, shaft(put([[90, 180, 11], [92, 192, 12.5], [96, 212, 8], [102, 250, 6.4], [111, 290, 6.6], [120, 316, 10], [126, 330, 15]]), 56))
    const wrist = [[-8, 3], [0, 2], [8, 2], [-9, 11], [-2, 11], [6, 10], [12, 9]].map((p) => side(oval(...hand(p), 3.8, 3.9)))
    add('hand-' + k, { edge: wrist.map(closed).join(''), hatch: wrist.map((o) => shade(o, { gap: 2.2, w: 0.8, bow: 0.5 })).join('') })
    const rays = FINGERS.flatMap((l, i) => {
      const thumb = i === 4
      const root = hand(thumb ? [13, 12] : [-9 + i * 6.4, 16])
      const [m, e] = [l[1], l[2]]
      const k0 = thumb ? l[1] : l[0]
      const joints = thumb ? [root, k0, e] : [root, lerp(k0, m, 0.12), lerp(m, e, -0.05), lerp(m, e, 0.52), e]
      return joints.slice(1).map((q, j) => {
        const [a, b] = [lerp(joints[j], q, 0.07), lerp(joints[j], q, 0.93)]
        const w = (thumb ? 3.4 : 2.9) - j * 0.35
        return put([[...a, w], [...lerp(a, b, 0.5), w * 0.62], [...b, w]])
      })
    })
    add('hand-' + k, ...rays.map((st) => shaft(st, 5)))
    add('clavicle-' + k, shaft(put([[13, 175, 5.4], [30, 169, 4], [52, 169, 3.6], [70, 168, 4], [88, 171, 5.4]]), 18))
  }

  // the skull, seen from behind: a dome and its seams, no face
  const half = [[0, 20], [22, 24], [35, 39], [38, 60], [34, 80], [22, 94]]
  const dome = [...half, [0, 99], ...[...half].reverse().slice(0, -1).map(mx)]
  const seam = (l) => {
    const z = []
    for (let i = 0; i < l.length - 1; i++) for (let j = 0; j < 9; j++) z.push([...lerp(l[i], l[i + 1], j / 9)])
    return `M${z.map(([x, y], i) => `${(x + (i % 2 ? 1 : -1) * 0.7).toFixed(1)} ${(y + (i % 2 ? 1.3 : -1.3)).toFixed(1)}`).join('L')}`
  }
  const jaw = [[[-31, 82], [-29, 104], [-16, 121], [0, 126], [16, 121], [29, 104], [31, 82]], [[-22, 90], [-20, 102], [-11, 111], [0, 114], [11, 111], [20, 102], [22, 90]]]
  add('skull', { edge: edge(jaw), hatch: across([jaw[1], jaw[0]], 40, { depth: 0.6, w: 1 }) }, {
    edge: closed(dome),
    hatch: shade(dome, { gap: 3.4, depth: 0.42, w: 1.2, bow: 5, slope: 0.1 }),
    line: seam([[0, 24], [0, 54], [-20, 72], [-32, 84]]) + seam([[0, 54], [20, 72], [32, 84]]) + curve([[-14, 90], [0, 86], [14, 90]]),
  })
  return out
}
