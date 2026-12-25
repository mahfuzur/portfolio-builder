// The property table: a dozen papier-mâché objects, each drawn in a box 100 by 100 standing on y = 100.
import { arched, blob, box, cut, dark, light, oval, poly } from './brush'

const PROPS = [
  function globe(b, p) {
    b.part(poly([34, 100], [66, 100], [58, 90], [42, 90]), p.wood, { size: 3 })
    b.line([[50, 92], [50, 80]], p.brass, 4)
    b.part(oval(50, 45, 33), p.main, { size: 6, angle: 20 })
    b.part(blob([28, 30], [44, 20], [56, 30], [48, 46], [34, 50]), p.sand, { size: 4 })
    b.part(blob([56, 48], [74, 40], [78, 56], [64, 68]), p.leaf, { size: 4 })
    b.curve('M50 6A39 39 0 1 1 22 73', p.brass, 3.4, 1)
    b.stroke(30, 32, 40, 20, 5, p.cream, { a: 0.4 })
  },
  function lantern(b, p) {
    const g = b.ctx.createRadialGradient(50, 58, 4, 50, 58, 48)
    g.addColorStop(0, 'rgba(255,214,120,.6)')
    g.addColorStop(1, 'rgba(255,214,120,0)')
    b.ctx.fillStyle = g
    b.ctx.fillRect(0, 10, 100, 90)
    b.curve('M34 28Q50 -8 66 28', p.umber, 3, 1)
    b.part(poly([30, 34], [42, 20], [58, 20], [70, 34]), p.rust, { size: 4 })
    b.part(box(32, 34, 36, 52), p.glow, { size: 5, angle: 90 })
    b.part(blob([50, 44], [58, 62], [50, 74], [42, 62]), '#fff4cf', { size: 3, edge: 0.3 })
    for (const x of [32, 50, 68]) b.line([[x, 34], [x, 86]], p.umber, 3)
    b.part(box(26, 86, 48, 14), p.rust, { size: 4 })
  },
  function hatbox(b, p) {
    b.part(box(18, 48, 64, 52), p.rose, { angle: 90, size: 6 })
    for (let x = 24; x < 82; x += 12) b.stroke(x, 50, x, 99, 4, p.cream, { a: 0.75 })
    b.part(box(14, 38, 72, 15), p.main, { size: 4 })
    b.part(blob([50, 38], [28, 18], [20, 34], [44, 39]), p.brass, { size: 3 })
    b.part(blob([50, 38], [72, 16], [82, 32], [56, 39]), p.brass, { size: 3 })
    b.part(oval(50, 36, 5), light(p.brass, 0.2), { size: 2 })
  },
  function books(b, p) {
    const colors = [p.rust, p.main, p.sand, p.deep]
    ;[[14, 84, 74, 16], [20, 69, 66, 15], [12, 56, 68, 13], [24, 42, 58, 14]].forEach(([x, y, w, h], i) => {
      b.part(box(x, y, w, h), colors[i], { size: 4 })
      b.part(box(x + w - 9, y + 2.5, 11, h - 5), p.cream, { size: 2 })
      b.line([[x + 9, y], [x + 9, y + h]], p.brass, 1.6)
      b.line([[x + 14, y], [x + 14, y + h]], p.brass, 1.6)
    })
    b.part(poly([30, 41], [48, 32], [74, 36], [58, 44]), p.cream, { size: 3 })
  },
  function birdcage(b, p) {
    b.fill(cut('M22 90V48A28 34 0 0 1 78 48V90Z', 22, 14, 56, 76), p.deep, { size: 6, a: 0.4 })
    b.part(blob([42, 60], [52, 50], [64, 58], [76, 70], [56, 70]), p.rust, { size: 3 })
    b.line([[34, 71], [66, 71]], p.sand, 2)
    for (let i = 0; i <= 6; i++) b.curve(`M${22 + i * 9.33} 90V48Q${22 + i * 9.33} 22 50 13`, p.brass, 2, 1)
    b.curve('M22 58H78M44 10a6 6 0 1 1 12 0', p.brass, 2.2, 1)
    b.part(box(17, 88, 66, 12), p.brass, { size: 3 })
  },
  function clock(b, p) {
    b.part(poly([14, 100], [86, 100], [80, 90], [20, 90]), p.wood, { size: 3 })
    b.part(arched(24, 22, 52, 68), p.wood, { size: 5, angle: 90 })
    b.part(oval(50, 50, 20), p.cream, { size: 4 })
    b.edge(oval(50, 50, 21), p.brass, 3, 1)
    for (let i = 0; i < 12; i++) {
      const [c, s] = [Math.cos(i * 0.5236), Math.sin(i * 0.5236)]
      b.line([[50 + c * 15, 50 + s * 15], [50 + c * 18, 50 + s * 18]], p.ink, 1.5)
    }
    b.line([[50, 50], [50, 36]], p.ink, 2)
    b.line([[50, 50], [60, 55]], p.ink, 2.6)
    b.part(oval(50, 18, 5, 6), p.brass, { size: 2 })
  },
  function teapot(b, p) {
    b.curve('M24 58Q4 44 10 74Q14 84 28 82', dark(p.main, 0.6), 7, 1)
    b.curve('M24 58Q4 44 10 74Q14 84 28 82', p.main, 4.6, 1)
    b.part(poly([72, 76], [90, 50], [97, 48], [94, 60], [80, 90]), p.main, { size: 3 })
    b.part(blob([20, 66], [30, 44], [70, 44], [82, 66], [70, 100], [32, 100]), p.main, { size: 6 })
    b.dabs(50, 70, 18, 10, 14, 1.8, [p.rose, p.cream, p.rust])
    b.part(blob([32, 47], [50, 32], [68, 47], [50, 51]), light(p.main, 0.15), { size: 3 })
    b.part(oval(50, 33, 5), p.brass, { size: 2 })
    b.stroke(30, 60, 36, 50, 4, p.cream, { a: 0.6 })
  },
  function vase(b, p) {
    for (const [x, y, c] of [[50, 14, p.rust], [32, 24, p.rose], [68, 22, p.cream], [22, 40, p.rust], [78, 40, p.rose], [44, 32, p.cream], [60, 36, p.rust]]) {
      b.curve(`M50 62Q${(x + 50) / 2} 50 ${x} ${y}`, p.moss, 2, 1)
      b.dabs(x, y, 7, 7, 12, 3, [c, light(c, 0.25), dark(c, 0.2)])
    }
    b.dabs(50, 48, 24, 9, 16, 2.6, [p.leaf, p.moss])
    b.part(cut('M36 56H64Q58 64 66 74Q74 92 60 100H40Q26 92 34 74Q42 64 36 56Z', 26, 56, 48, 44), p.cream, { size: 5, angle: 80 })
    b.curve('M31 82Q50 90 69 82M32 78Q50 86 68 78', p.main, 2, 1)
  },
  function trunk(b, p) {
    b.part(cut('M10 56Q10 34 30 34H70Q90 34 90 56Z', 10, 34, 80, 22), p.wood, { size: 5 })
    b.part(box(10, 56, 80, 44), p.wood, { size: 6 })
    for (const x of [18, 74]) b.part(box(x, 35, 8, 65), p.brass, { size: 3, angle: 90 })
    b.part(box(8, 53, 84, 6), p.brass, { size: 3 })
    b.part(box(43, 52, 14, 16), light(p.brass, 0.2), { size: 3 })
    b.part(oval(50, 60, 2), p.ink, { size: 1 })
    b.part(poly([28, 72], [42, 70], [43, 82], [29, 84]), p.main, { size: 3 })
  },
  function telescope(b, p) {
    for (const x of [28, 52, 74]) b.line([[50, 58], [x, 100]], p.umber, 5)
    for (const x of [28, 52, 74]) b.line([[50, 58], [x, 100]], p.wood, 3)
    b.part(poly([10, 62], [15, 72], [46, 58], [41, 47]), p.brass, { size: 3, angle: -26 })
    b.part(poly([38, 48], [44, 60], [74, 45], [67, 32]), p.main, { size: 4, angle: -26 })
    b.part(poly([64, 31], [73, 47], [94, 36], [85, 20]), p.brass, { size: 4, angle: -26 })
    b.part(oval(50, 56, 5), p.umber, { size: 2 })
  },
  function candles(b, p) {
    for (const [x, y] of [[20, 38], [50, 26], [80, 38]]) {
      b.ctx.fillStyle = 'rgba(255,220,130,.3)'
      b.ctx.fill(oval(x, y - 18, 13).path)
      b.part(blob([x, y - 28], [x + 5, y - 14], [x, y - 9], [x - 5, y - 14]), p.glow, { size: 2, edge: 0.3 })
      b.part(box(x - 4, y - 9, 8, 20), p.cream, { angle: 90, size: 3 })
      b.part(box(x - 8, y + 10, 16, 4), p.brass, { size: 2 })
    }
    b.curve('M20 52Q20 68 50 68Q80 68 80 52M50 40V92', dark(p.brass, 0.6), 6, 1)
    b.curve('M20 52Q20 68 50 68Q80 68 80 52M50 40V92', p.brass, 4, 1)
    b.part(blob([28, 101], [38, 90], [62, 90], [72, 101]), p.brass, { size: 3 })
  },
  function crown(b, p) {
    b.part(blob([10, 92], [16, 76], [84, 76], [90, 92], [84, 102], [16, 102]), p.main, { size: 5 })
    for (const x of [12, 88]) b.part(oval(x, 88, 4), p.brass, { size: 2 })
    b.part(poly([24, 78], [17, 40], [36, 58], [50, 28], [64, 58], [83, 40], [76, 78]), p.brass, { size: 5, angle: 80 })
    b.part(box(23, 68, 54, 12), light(p.brass, 0.15), { size: 3 })
    for (const [x, y, c] of [[17, 38, p.rust], [50, 26, p.rust], [83, 38, p.rust], [36, 74, p.main], [50, 74, p.rust], [64, 74, p.main]]) b.part(oval(x, y, 4), c, { size: 2 })
  },
]

export function prop(b, p, i) {
  PROPS[i % PROPS.length](b, p)
}

// a stretch of the long table, W by H, its cloth hanging in folds. `ends` says which sides stop here.
export function table(b, W, H, color, trim) {
  const top = H * 0.1
  b.part(box(0, top * 0.6, W, H - top * 0.6 - 2), color, { angle: 90, size: 14, jitter: 0.2 })
  for (let x = 6; x < W; x += 15 + b.rand() * 16) b.stroke(x, top + 4, x + b.jig(4), H - 4, 8, b.rand() < 0.5 ? dark(color, 0.45) : light(color, 0.22), { a: 0.42 })
  b.part(box(-4, 0, W + 8, top), light(color, 0.2), { size: 5 })
  b.line([[0, H - 9], [W, H - 9]], trim, 3)
  for (let x = 2; x < W; x += 5) b.line([[x, H - 8], [x + b.jig(1), H - 1]], trim, 1.6, 0.8)
}

// the small round table that stands apart
export function sideTable(b, W, H, color, trim) {
  b.line([[W / 2, H * 0.2], [W / 2, H - 6]], '#4a2d1c', 9, 1)
  b.part(poly([W * 0.14, H * 0.08], [W * 0.86, H * 0.08], [W * 0.93, H * 0.78], [W * 0.5, H * 0.88], [W * 0.07, H * 0.78]), color, { angle: 90, size: 10 })
  b.line([[W * 0.07, H * 0.76], [W * 0.5, H * 0.86], [W * 0.93, H * 0.76]], trim, 3)
  b.part(oval(W / 2, H * 0.09, W * 0.38, H * 0.07), light(color, 0.2), { size: 6 })
  b.part(blob([W * 0.24, H], [W * 0.4, H * 0.93], [W * 0.6, H * 0.93], [W * 0.76, H]), '#4a2d1c', { size: 4 })
}
