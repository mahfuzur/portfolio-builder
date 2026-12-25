// The eight building details a project can be drawn as. They are ordinary pieces of any building and
// say nothing about the project itself; the notes beside them do that.
// Each is drawn on a 400 by 400 field that is seen through a circle, and names six points a leader line can start from.
import { pen } from './pen'

const HATCH = 11

function bricks(p, x0, y0, x1, y1, inside, h = 24, w = 62) {
  for (let y = y0, n = 0; y <= y1; y += h, n++) {
    let from = null
    for (let x = x0; x <= x1; x += 4) {
      const clear = !inside(x, y)
      if (clear && from === null) from = x
      if ((!clear || x + 4 > x1) && from !== null) {
        if (x - from > 6) p.line('thin', from, y, x, y)
        from = null
      }
    }
    for (let x = x0 + (n % 2 ? w / 2 : 0); x <= x1; x += w) if (!inside(x, y + 2) && !inside(x, y + h - 2)) p.line('thin', x, y, x, Math.min(y + h, y1))
  }
}

function arch() {
  const p = pen()
  const [cx, cy, a, b] = [200, 262, 104, 164]
  p.arc('wall', cx, cy, a, 180, 360).arc('wall', cx, cy, b, 180, 360)
  const n = 11
  for (let i = 0; i <= n; i++) {
    const t = Math.PI + (i * Math.PI) / n
    p.line('line', cx + a * Math.cos(t), cy + a * Math.sin(t), cx + b * Math.cos(t), cy + b * Math.sin(t))
  }
  for (let i = 1; i < n; i += 2) {
    const ring = [0, 0.33, 0.66, 1].map((f) => Math.PI + ((i + f) * Math.PI) / n)
    p.hatch('hatch', [...ring.map((t) => [cx + a * Math.cos(t), cy + a * Math.sin(t)]), ...ring.reverse().map((t) => [cx + b * Math.cos(t), cy + b * Math.sin(t)])], HATCH)
  }
  p.rect('line', cx - b - 14, cy, b - a + 26, 24).rect('line', cx + a - 12, cy, b - a + 26, 24)
  p.line('wall', cx - a, cy + 24, cx - a, 420).line('wall', cx + a, cy + 24, cx + a, 420)
  bricks(p, -10, 22, 410, 420, (x, y) => (Math.hypot(x - cx, y - cy) < b + 1 && y <= cy) || (y > cy - 2 && y < cy + 25 && Math.abs(x - cx) < b + 14) || (Math.abs(x - cx) < a && y >= cy))
  p.line('centre', cx, 20, cx, 400).line('centre', 60, cy, 340, cy)
  p.line('dim', cx, cy, cx + a * Math.cos(-0.9), cy + a * Math.sin(-0.9)).tick('dim', cx + a * Math.cos(-0.9), cy + a * Math.sin(-0.9), 8)
  return { p, anchors: [[200, 128], [318, 170], [330, 275], [84, 170], [70, 330], [252, 196]] }
}

function stair() {
  const p = pen()
  const steps = []
  for (let i = 0; i < 8; i++) steps.push([20 + i * 50, 372 - i * 38], [20 + i * 50, 334 - i * 38])
  steps.push([430, 68])
  p.poly('wall', steps)
  const under = [[430, 128], [38, 426]]
  p.poly('wall', under)
  p.hatch('hatch', [...steps, ...under], HATCH)
  for (let i = 0; i < 8; i++) p.poly('line', [[12 + i * 50, 334 - i * 38], [12 + i * 50, 326 - i * 38], [70 + i * 50, 326 - i * 38]])
  for (let i = 0; i < 8; i++) p.line('line', 45 + i * 50, 326 - i * 38, 45 + i * 50, 212 - i * 38).line('line', 51 + i * 50, 326 - i * 38, 51 + i * 50, 208 - i * 38)
  p.line('wall', -20, 262, 420, -72).line('wall', -20, 249, 420, -85)
  p.line('dash', -10, 326, 420, 0)
  p.line('dim', 170, 372, 220, 372).line('dim', 170, 220, 170, 384).line('dim', 220, 182, 220, 384).tick('dim', 170, 372, 8).tick('dim', 220, 372, 8)
  p.line('centre', 0, 398, 400, 94)
  return { p, anchors: [[148, 130], [248, 100], [300, 113], [330, 190], [196, 372], [96, 232]] }
}

function footing() {
  const p = pen()
  const shape = [[164, -10], [164, 214], [122, 214], [122, 254], [76, 254], [76, 306], [324, 306], [324, 254], [278, 254], [278, 214], [236, 214], [236, -10]]
  p.poly('wall', shape).hatch('hatch', shape, HATCH)
  p.rect('line', 60, 306, 280, 22)
  p.line('wall', -10, 120, 164, 120).line('wall', 236, 92, 410, 92).line('line', 236, 110, 410, 110)
  p.box('hatch', 236, 92, 180, 18, 8, -45)
  for (let x = 4; x < 160; x += 40) for (let i = 0; i < 3; i++) p.line('thin', x + i * 9, 122, x + i * 9 - 16, 142)
  for (let x = 246; x < 400; x += 26) p.circle('thin', x, 124, 8).circle('thin', x + 13, 138, 7)
  p.circle('line', 44, 268, 24).circle('line', 44, 268, 17)
  for (const [x, y, z] of [[12, 250, 8], [16, 290, 9], [38, 306, 7], [62, 236, 7], [40, 226, 9], [20, 224, 6], [4, 272, 7], [66, 218, 6]]) p.circle('thin', x, y, z)
  p.line('dash', 150, 120, 150, 210).line('dash', 150, 210, 112, 210).line('dash', 112, 210, 112, 246).line('dash', 112, 246, 62, 246)
  p.line('centre', 200, 6, 200, 396)
  p.line('dim', 76, 360, 324, 360).line('dim', 76, 334, 76, 372).line('dim', 324, 334, 324, 372).tick('dim', 76, 360, 9).tick('dim', 324, 360, 9)
  for (const x of [110, 155, 200, 245, 290]) p.circle('line', x, 290, 4)
  return { p, anchors: [[214, 60], [320, 100], [300, 280], [44, 268], [112, 226], [90, 318]] }
}

function truss() {
  const p = pen()
  const member = (x1, y1, x2, y2, t) => {
    const l = Math.hypot(x2 - x1, y2 - y1)
    const [nx, ny] = [((y1 - y2) / l) * t, ((x2 - x1) / l) * t]
    p.line('wall', x1 + nx, y1 + ny, x2 + nx, y2 + ny).line('wall', x1 - nx, y1 - ny, x2 - nx, y2 - ny)
    p.line('centre', x1, y1, x2, y2)
  }
  member(-20, 268, 178, 110, 13)
  member(420, 268, 222, 110, 13)
  member(-20, 290, 420, 290, 14)
  p.line('wall', 184, 112, 184, 276).line('wall', 216, 112, 216, 276)
  member(184, 236, 98, 194, 9)
  member(216, 236, 302, 194, 9)
  p.poly('line', [[200, 62], [252, 104], [238, 152], [162, 152], [148, 104]], true)
  p.poly('line', [[152, 262], [248, 262], [258, 318], [142, 318]], true)
  for (const [x, y] of [[176, 108], [224, 108], [200, 90], [186, 136], [214, 136], [200, 116], [166, 290], [186, 290], [214, 290], [234, 290], [186, 274], [214, 274]]) p.circle('line', x, y, 5)
  for (const s of [-1, 1]) p.line('thin', 200 + s * 4, 46, 200 + s * 236, 236).line('thin', 200 + s * 4, 34, 200 + s * 236, 224)
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) p.rect('thin', 200 + s * (30 + i * 36) - 8, 54 + i * 29, 16, 16)
  p.box('hatch', 142, 304, 116, 14, 8)
  p.line('dim', 200, 350, 420, 350).line('dim', 200, 326, 200, 364).tick('dim', 200, 350, 9)
  p.line('dim', -20, 350, 200, 350)
  return { p, anchors: [[226, 130], [320, 188], [272, 214], [240, 304], [110, 164], [90, 290]] }
}

function win() {
  const p = pen()
  const [x, y, w, h] = [112, 104, 176, 206]
  p.rect('wall', x, y, w, h).rect('line', x + 12, y + 12, w - 24, h - 24)
  for (const c of [1 / 3, 2 / 3]) p.line('line', x + w * c - 3, y + 12, x + w * c - 3, y + h - 12).line('line', x + w * c + 3, y + 12, x + w * c + 3, y + h - 12)
  p.line('line', x + 12, y + h / 2 - 3, x + w - 12, y + h / 2 - 3).line('line', x + 12, y + h / 2 + 3, x + w - 12, y + h / 2 + 3)
  p.rect('wall', x - 34, y - 42, w + 68, 42).box('hatch', x - 34, y - 42, w + 68, 42, HATCH)
  p.poly('wall', [[x - 22, y + h], [x + w + 22, y + h], [x + w + 28, y + h + 18], [x - 28, y + h + 18]], true)
  p.line('dash', x + w - 12, y + 12, x + 12, y + h / 2).line('dash', x + 12, y + h / 2, x + w - 12, y + h - 12)
  bricks(p, -10, 20, 410, 412, (a, b) => (a > x - 1 && a < x + w + 1 && b > y - 2 && b < y + h + 2) || (a > x - 35 && a < x + w + 35 && b > y - 43 && b < y + 1) || (a > x - 30 && a < x + w + 30 && b > y + h - 2 && b < y + h + 19), 22, 58)
  for (let i = 0; i < 4; i++) p.line('thin', x + 22 + i * 9, y + 64 + i * 6, x + 46 + i * 4, y + 34 + i * 6)
  p.line('centre', 200, 24, 200, 390)
  p.line('dim', x, 366, x + w, 366).line('dim', x, 338, x, 378).line('dim', x + w, 338, x + w, 378).tick('dim', x, 366, 9).tick('dim', x + w, 366, 9)
  return { p, anchors: [[288, 82], [264, 150], [232, 250], [296, 318], [92, 82], [140, 262]] }
}

function spiral() {
  const p = pen()
  p.circle('wall', 200, 200, 146).circle('wall', 200, 200, 134).circle('wall', 200, 200, 22).circle('line', 200, 200, 14)
  const n = 18
  for (let i = 0; i < n - 1; i++) {
    const t = (i / n) * 2 * Math.PI
    p.line(i > 11 ? 'dash' : 'line', 200 + 22 * Math.cos(t), 200 + 22 * Math.sin(t), 200 + 134 * Math.cos(t), 200 + 134 * Math.sin(t))
  }
  p.arc('dim', 200, 200, 88, 8, 232).poly('dim', [[200 + 88 * Math.cos(4.05) - 16, 200 + 88 * Math.sin(4.05) + 2], [200 + 88 * Math.cos(4.05), 200 + 88 * Math.sin(4.05)], [200 + 88 * Math.cos(4.05) - 2, 200 + 88 * Math.sin(4.05) + 17]])
  p.circle('line', 200 + 88 * Math.cos(0.14), 200 + 88 * Math.sin(0.14), 6)
  const corner = (sx, sy) => {
    const pts = [[200 + sx * 158, 200 + sy * 230], [200 + sx * 158, 200 + sy * 158], [200 + sx * 230, 200 + sy * 158], [200 + sx * 230, 200 + sy * 178], [200 + sx * 178, 200 + sy * 178], [200 + sx * 178, 200 + sy * 230]]
    p.poly('wall', pts)
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) corner(sx, sy)
  p.poly('wall', [[42, -10], [42, 42], [358, 42], [358, -10]]).poly('wall', [[24, -10], [24, 410]]).poly('wall', [[376, -10], [376, 410]])
  p.box('hatch', 42, 22, 316, 20, HATCH).box('hatch', 24, 22, 18, 380, HATCH).box('hatch', 358, 22, 18, 380, HATCH)
  p.line('centre', 14, 200, 386, 200).line('centre', 200, 14, 200, 386)
  return { p, anchors: [[200, 178], [300, 160], [335, 200], [270, 260], [120, 120], [92, 270]] }
}

function eaves() {
  const p = pen()
  p.poly('wall', [[232, 420], [232, 176]]).poly('wall', [[292, 420], [292, 176]]).box('hatch', 232, 200, 60, 220, HATCH)
  p.rect('wall', 226, 176, 72, 26).line('line', 226, 176, 298, 202).line('line', 298, 176, 226, 202)
  p.poly('wall', [[92, 282], [420, 64]]).poly('wall', [[104, 318], [92, 282]]).poly('wall', [[104, 318], [420, 108]])
  p.line('line', 84, 272, 420, 48)
  for (let i = 0; i < 9; i++) {
    const [x, y] = [70 + i * 40, 268 - i * 26.7]
    p.poly('line', [[x, y], [x + 54, y - 36], [x + 50, y - 43], [x - 4, y - 8]], true)
  }
  p.arc('wall', 62, 300, 26, 0, 180).arc('line', 62, 300, 21, 0, 180).line('line', 36, 300, 88, 300).line('wall', 57, 326, 57, 420).line('wall', 67, 326, 67, 420)
  p.line('wall', 292, 236, 420, 236).line('line', 292, 248, 420, 248)
  let zig = []
  for (let i = 0; i <= 14; i++) zig.push([294 + i * 9, i % 2 ? 214 : 233])
  p.poly('thin', zig)
  for (const y of [260, 300, 340, 380]) p.line('thin', 232, y, 292, y)
  p.line('dash', 206, 250, 206, 410).line('dash', 206, 250, 226, 236)
  p.line('centre', 262, 130, 262, 404)
  return { p, anchors: [[300, 108], [350, 224], [272, 190], [280, 320], [62, 312], [150, 222]] }
}

function joint() {
  const p = pen()
  // isometric: x runs right and down, y left and down, z up
  const at = (x, y, z) => [200 + (x - y) * 0.866, 214 + (x + y) * 0.5 - z]
  const face = (layer, ...c) => p.poly(layer, c.map((q) => at(...q)), true)
  const block = (x, y, z, a, b, c) => {
    face('wall', [x, y, z + c], [x + a, y, z + c], [x + a, y + b, z + c], [x, y + b, z + c])
    face('wall', [x + a, y, z + c], [x + a, y + b, z + c], [x + a, y + b, z], [x + a, y, z])
    face('wall', [x, y + b, z + c], [x + a, y + b, z + c], [x + a, y + b, z], [x, y + b, z])
    p.hatch('hatch', [at(x, y + b, z + c), at(x + a, y + b, z + c), at(x + a, y + b, z), at(x, y + b, z)], HATCH, 80)
  }
  block(-40, -40, -230, 80, 80, 200)
  block(-18, -18, -30, 36, 36, 34)
  block(-40, -260, 74, 80, 480, 62)
  for (const [x, y] of [[-18, 18], [18, 18], [18, -18]]) p.line('dash', ...at(x, y, 4), ...at(x, y, 74))
  for (const [x, y] of [[-40, 40], [40, 40], [40, -40]]) p.line('centre', ...at(x, y, -30), ...at(x, y, 74))
  block(120, -14, -28, 60, 28, 14)
  p.line('dash', ...at(40, 0, -21), ...at(120, 0, -21))
  face('line', [40, -16, -14], [40, 16, -14], [40, 16, -30], [40, -16, -30])
  const g = at(40, 220, 105)
  p.circle('line', g[0] + 26, g[1] - 34, 5).circle('line', g[0] + 60, g[1] - 54, 5)
  return { p, anchors: [at(18, 18, 0), at(180, 0, -20), at(40, 10, -110), at(40, -120, 110), at(10, 130, 136), at(-20, 40, -140)] }
}

const DRAWINGS = [arch, stair, joint, win, footing, spiral, eaves, truss]

// the n-th detail: past the eighth the set starts again, turned the other way round
export function motif(n) {
  const { p, anchors } = DRAWINGS[n % DRAWINGS.length]()
  const flip = Math.floor(n / DRAWINGS.length) % 2 === 1
  return { layers: p.layers, flip, anchors: flip ? anchors.map(([x, y]) => [400 - x, y]) : anchors }
}
