// Every drawing in the walk, cut from paper. x is the middle of a thing and y the ground it stands on.
import { between, blob, box, curve, dark, disc, label as fit, light, mix, pick, poly, seeded, slab } from './paper'

const WALLS = ['#e9cda6', '#d98e6b', '#c8d3b8', '#efe0c0', '#a8c4cd', '#dda99b', '#e3b95f', '#b9b4cc']
const ROOFS = ['#8d4f42', '#4f6b78', '#6d5a4b', '#a8573f', '#5b7060']
const WOOD = '#c69763'
const CARD = '#d9b283'

// ---- trees and small green things

// Each tree is one folded leaf: the half away from the light is a shade darker
export function roundTree(P, x, y, h, color, r) {
  P.cut(poly([[x - 3, y], [x - 2, y - h * 0.5], [x + 2, y - h * 0.5], [x + 3.5, y]]), '#73563c', 0.5)
  const a = h * 0.34
  const cy = y - h * 0.64
  const crown = blob(r, x, cy, a, h * 0.37, 10)
  P.cut(crown, color, 0.9)
  P.shade(box(x, y - h * 1.2, a * 1.4, h * 1.2), 0.12, crown)
  P.line([[x, y - h * 0.34], [x, cy - h * 0.2]], 'rgba(255,250,240,.32)', 1.3)
  for (const s of [-1, 1]) for (const k of [0, 0.13]) P.line([[x, cy + h * (0.12 - k)], [x + s * a * 0.45, cy - h * (0.02 + k)]], 'rgba(255,250,240,.24)', 1.1)
}
export function poplar(P, x, y, h, color) {
  P.cut(box(x - 2, y - h * 0.2, 4, h * 0.2), '#73563c', 0.4)
  const leaf = new Path2D()
  leaf.moveTo(x, y - h)
  leaf.bezierCurveTo(x + h * 0.2, y - h * 0.62, x + h * 0.17, y - h * 0.2, x, y - h * 0.1)
  leaf.bezierCurveTo(x - h * 0.17, y - h * 0.2, x - h * 0.2, y - h * 0.62, x, y - h)
  P.cut(leaf, color, 0.8)
  P.shade(box(x, y - h, h, h), 0.13, leaf)
  P.line([[x, y - h * 0.12], [x, y - h * 0.86]], 'rgba(255,250,240,.3)', 1.1)
}
export function bush(P, x, y, w, color, r) {
  const n = 3 + Math.floor(r() * 2)
  for (let i = 0; i < n; i++) {
    const s = (i / (n - 1) - 0.5) * w * 0.7
    P.cut(blob(r, x + s, y - w * 0.13, w * 0.27, w * between(r, 0.2, 0.32), 9), i % 2 ? color : dark(color, 0.08), 0.6)
  }
}
export function tuft(P, x, y, h, color, r, lift = 0.5) {
  const n = 5 + Math.floor(r() * 4)
  for (let i = 0; i < n; i++) {
    const lean = (i / (n - 1) - 0.5) * h * 0.95 + between(r, -3, 3)
    const tall = h * (1 - Math.abs(i / (n - 1) - 0.5) * 0.8) * between(r, 0.8, 1.05)
    const w = Math.max(1.5, h * 0.075)
    const b = new Path2D()
    const foot = x + lean * 0.22
    b.moveTo(foot - w, y)
    b.quadraticCurveTo(foot + lean * 0.1 - w * 0.6, y - tall * 0.6, x + lean, y - tall)
    b.quadraticCurveTo(foot + lean * 0.3 + w, y - tall * 0.5, foot + w, y)
    b.closePath()
    P.cut(b, i % 2 ? color : light(color, 0.1), lift, 0.2)
  }
}
export function flower(P, x, y, h, color, r) {
  P.line([[x, y], [x + 1.5, y - h]], '#46703f', 1.6)
  const n = 5
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + r()
    P.cut(disc(x + 1.5 + Math.cos(a) * 3.4, y - h + Math.sin(a) * 3.4, 2.9), color, 0.25, 0)
  }
  P.cut(disc(x + 1.5, y - h, 2), '#f5d98a', 0, 0)
}

// ---- buildings

function windows(P, r, x, y, w, h, cols, rows, lit) {
  const cw = w / cols
  const ch = h / rows
  const [ww, wh] = [Math.min(17, cw * 0.52), Math.min(23, ch * 0.62)]
  const arched = r() < 0.3
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const cx = x + cw * (i + 0.5)
      const top = y + ch * (j + 0.5) - wh / 2
      const p = new Path2D()
      p.moveTo(cx - ww / 2, top + wh)
      p.lineTo(cx - ww / 2, top)
      if (arched) p.quadraticCurveTo(cx, top - wh * 0.34, cx + ww / 2, top)
      else p.lineTo(cx + ww / 2, top)
      p.lineTo(cx + ww / 2, top + wh)
      p.closePath()
      P.hole(p, r() < lit ? '#ffe2a0' : '#4a606e')
      P.line([[cx, top], [cx, top + wh]], 'rgba(255,250,240,.6)', 1.2)
      P.cut(box(cx - ww / 2 - 2, top + wh, ww + 4, 2.4), '#fbf3e2', 0.3, 0)
    }
}

export function house(P, x, y, w, h, r, haze, lit) {
  const far = (c) => mix(c, haze, 0.3)
  const wall = far(pick(r, WALLS))
  const roof = far(pick(r, ROOFS))
  const [a, b] = [x - w / 2, x + w / 2]
  const kind = Math.floor(r() * 4)
  const rh = Math.min(46, w * between(r, 0.3, 0.46))
  if (kind < 3 && r() < 0.75) P.cut(slab(r, x + w * 0.2, y - h - rh * 0.95, 11, rh, 0.6), dark(roof, 0.12), 0.5)
  if (kind === 1) {
    // gable to the street: wall and gable are one sheet, the roof a folded strip over it
    P.cut(poly([[a, y], [a, y - h], [x, y - h - rh], [b, y - h], [b, y]]), wall, 1)
    P.cut(poly([[a - 6, y - h + 5], [x, y - h - rh - 7], [b + 6, y - h + 5], [b + 1, y - h + 10], [x, y - h - rh + 4], [a - 1, y - h + 10]]), roof, 0.8)
    P.hole(disc(x, y - h - rh * 0.36, 5.5), r() < lit ? '#ffe2a0' : '#4a606e')
  } else {
    P.cut(slab(r, a, y - h, w, h, 1), wall, 1)
    if (kind === 0) P.cut(poly([[a - 6, y - h + 2], [a + w * 0.14, y - h - rh * 0.8], [b - w * 0.14, y - h - rh * 0.8], [b + 6, y - h + 2]]), roof, 0.9)
    else if (kind === 2) {
      // steps up to the middle
      const s = w / 6
      P.cut(poly([[a - 2, y - h + 3], [a - 2, y - h - 7], [a + s, y - h - 7], [a + s, y - h - 17], [a + 2 * s, y - h - 17], [a + 2 * s, y - h - 27], [b - 2 * s, y - h - 27], [b - 2 * s, y - h - 17], [b - s, y - h - 17], [b - s, y - h - 7], [b + 2, y - h - 7], [b + 2, y - h + 3]]), dark(wall, 0.1), 0.8)
    } else {
      P.cut(slab(r, a - 5, y - h - 8, w + 10, 11, 0.8), roof, 0.8)
      P.cut(blob(r, x - w * 0.2, y - h - 12, 11, 8, 8), far('#6f9a5c'), 0.4)
    }
  }
  const rows = Math.max(1, Math.floor((h - 40) / 38))
  windows(P, r, a + 6, y - h + 8, w - 12, h - 50, Math.max(2, Math.round(w / 32)), rows, lit)
  // the ground floor: a door and one wide window, or two doors
  const door = far(pick(r, ['#8a4a3c', '#3f6170', '#567250', '#c98a3c']))
  const left = r() < 0.5
  const dx = left ? a + w * 0.24 : b - w * 0.24
  P.cut(box(dx - 9, y - 32, 18, 32), door, 0.5)
  P.cut(disc(dx + 5, y - 15, 1.4), '#f5d98a', 0, 0)
  const wx = left ? b - w * 0.32 : a + w * 0.32
  P.hole(box(wx - w * 0.2, y - 31, w * 0.4, 19), r() < lit ? '#ffe2a0' : '#4a606e')
  if (r() < 0.6) {
    // an awning, folded in three
    const [p, q] = [wx - w * 0.23, wx + w * 0.23]
    const cloth = far(pick(r, ['#c95f4a', '#4f8290', '#d9a441', '#7b9a62']))
    const awn = poly([[p + 3, y - 38], [q - 3, y - 38], [q, y - 27], [p, y - 27]])
    P.cut(awn, cloth, 0.8)
    for (const k of [1, 3]) P.shade(poly([[p + ((q - p) * k) / 5, y - 38], [p + ((q - p) * (k + 1)) / 5, y - 38], [p + ((q - p) * (k + 1)) / 5, y - 27], [p + ((q - p) * k) / 5, y - 27]]), 0.12)
  }
}

export function cottage(P, x, y, w, r, haze, lit) {
  const h = w * 0.46
  const far = (c) => mix(c, haze, 0.25)
  P.cut(box(x + w * 0.2, y - h - w * 0.36, 9, 24), far('#8b6a55'), 0.5)
  P.cut(slab(r, x - w / 2, y - h, w, h, 1), far(pick(r, WALLS)), 0.9)
  const roof = poly([[x - w * 0.6, y - h + 5], [x - w * 0.36, y - h - w * 0.32], [x + w * 0.36, y - h - w * 0.32], [x + w * 0.6, y - h + 5]])
  P.cut(roof, far(pick(r, ROOFS)), 0.9)
  windows(P, r, x - w * 0.46, y - h + 7, w * 0.5, h - 14, 2, 1, lit)
  P.cut(box(x + w * 0.18, y - h * 0.7, 14, h * 0.7), far('#7d4d3d'), 0.4)
}

export function windmill(P, x, y, h, haze) {
  const far = (c) => mix(c, haze, 0.28)
  const body = poly([[x - h * 0.17, y], [x - h * 0.1, y - h * 0.72], [x + h * 0.1, y - h * 0.72], [x + h * 0.17, y]])
  P.cut(body, far('#efe0c0'), 1)
  P.shade(box(x + h * 0.03, y - h, h, h), 0.1, body)
  P.cut(curve([[x - h * 0.15, y - h * 0.7], [x - h * 0.09, y - h * 0.88], [x + h * 0.09, y - h * 0.88], [x + h * 0.15, y - h * 0.7]]), far('#8d4f42'), 0.7)
  const c = [x, y - h * 0.76]
  for (let i = 0; i < 4; i++) {
    const a = 0.42 + (i * Math.PI) / 2
    const at = (d, s) => [c[0] + Math.cos(a) * d + Math.cos(a + 1.571) * s, c[1] + Math.sin(a) * d + Math.sin(a + 1.571) * s]
    P.line([c, at(h * 0.52, 0)], '#5f4a38', 2)
    P.cut(poly([at(h * 0.12, 0), at(h * 0.12, h * 0.1), at(h * 0.5, h * 0.12), at(h * 0.5, 0)]), far('#fbf3e2'), 0.5)
  }
  P.cut(disc(...c, 4), '#5f4a38', 0.3)
  P.cut(box(x - 7, y - 26, 14, 26), far('#7d4d3d'), 0.3)
}

export function workshops(P, x, y, w, r, haze, lit) {
  const far = (c) => mix(c, haze, 0.28)
  const h = 92
  const teeth = Math.round(w / 74)
  const t = w / teeth
  P.cut(box(x + w / 2 - 34, y - h - 104, 17, 110), far('#a8573f'), 0.8)
  P.cut(box(x + w / 2 - 37, y - h - 108, 23, 8), far('#8d4f42'), 0.5)
  for (let i = 0; i < teeth; i++) {
    const a = x - w / 2 + i * t
    P.cut(poly([[a, y - h + 4], [a, y - h - 38], [a + t, y - h + 4]]), far('#4f6b78'), 0.8)
    P.hole(poly([[a + 6, y - h - 4], [a + 6, y - h - 24], [a + t * 0.52, y - h - 4]]), '#dcecee')
  }
  P.cut(slab(r, x - w / 2, y - h, w, h, 1), far('#dd9f72'), 1)
  const doors = Math.max(1, teeth - 1)
  for (let i = 0; i < doors; i++) {
    const cx = x - w / 2 + (w / doors) * (i + 0.5)
    P.hole(box(cx - 25, y - 60, 50, 60), lit > 0.4 ? '#ffd98c' : '#4a4c4d')
    P.cut(box(cx - 25 - 13, y - 63, 26, 62), far('#3f6170'), 0.7)
    P.line([[cx - 35, y - 4], [cx - 15, y - 58]], 'rgba(255,250,240,.35)', 2)
  }
}

export function crane(P, x, y, h, haze) {
  const c = mix('#d9a441', haze, 0.2)
  for (const s of [-1, 1]) P.cut(poly([[x + s * 34 - 4, y], [x + s * 18 - 3, y - h], [x + s * 18 + 3, y - h], [x + s * 34 + 4, y]]), c, 0.8)
  P.cut(box(x - 70, y - h - 10, 140, 11), c, 1)
  P.line([[x + 48, y - h], [x + 48, y - h + 52]], '#33424c', 1.4)
  P.cut(slab(seeded(x), x + 34, y - h + 52, 28, 21, 1), mix(CARD, haze, 0.15), 0.8)
}

// ---- things beside the path

export function lamp(P, x, y, on) {
  P.cut(poly([[x - 5, y], [x - 2, y - 8], [x - 1.6, y - 112], [x + 1.6, y - 112], [x + 2, y - 8], [x + 5, y]]), '#33454f', 0.7)
  P.cut(poly([[x - 11, y - 134], [x, y - 145], [x + 11, y - 134]]), '#33454f', 0.6)
  if (on) {
    P.c.save()
    P.c.fillStyle = 'rgba(255,221,140,.2)'
    P.c.fill(disc(x, y - 123, 30))
    P.c.restore()
  }
  P.cut(poly([[x - 9, y - 133], [x + 9, y - 133], [x + 6, y - 112], [x - 6, y - 112]]), on ? '#ffe2a0' : '#eef3ee', 0.5)
}
export function bench(P, x, y) {
  for (const s of [-1, 1]) P.cut(box(x + s * 24 - 2, y - 20, 4, 20), '#4d5c60', 0.4)
  P.cut(box(x - 33, y - 22, 66, 6), WOOD, 0.6)
  P.cut(box(x - 33, y - 38, 66, 9), light(WOOD, 0.12), 0.6)
}
export function planter(P, x, y, r) {
  bush(P, x, y - 17, 44, '#6b9958', r)
  for (const d of [-12, 2, 14]) flower(P, x + d, y - 22, between(r, 6, 12), pick(r, ['#fbf3e2', '#f2c14e', '#dda9b8']), r)
  P.cut(poly([[x - 25, y - 21], [x + 25, y - 21], [x + 20, y], [x - 20, y]]), '#b56b4d', 0.8)
}
export function fence(P, x, y, w) {
  P.cut(box(x - w / 2, y - 24, w, 4), '#fbf3e2', 0.4)
  P.cut(box(x - w / 2, y - 12, w, 4), '#fbf3e2', 0.4)
  for (let a = x - w / 2 + 5; a < x + w / 2; a += 15) P.cut(poly([[a - 3.5, y], [a - 3.5, y - 29], [a, y - 34], [a + 3.5, y - 29], [a + 3.5, y]]), '#fbf3e2', 0.5)
}
export function milestone(P, x, y) {
  P.cut(curve([[x - 15, y + 8], [x - 15, y - 26], [x - 7, y - 37], [x + 7, y - 37], [x + 15, y - 26], [x + 15, y + 8]]), '#cbd0c9', 0.8)
  for (const d of [20, 13]) P.line([[x - 6, y - d], [x + 6, y - d]], 'rgba(35,48,58,.4)', 1.6)
}
export function timber(P, x, y, r) {
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) {
    const [cx, cy] = [x + (i - (3 - j) / 2) * 17, y - 8 - j * 14.5]
    P.cut(disc(cx, cy, 8.4), dark(WOOD, 0.24), 0.5)
    P.cut(disc(cx, cy, 6.4), light(WOOD, between(r, 0.1, 0.35)), 0, 0)
    P.c.strokeStyle = 'rgba(110,72,40,.4)'
    P.c.lineWidth = 0.9
    P.c.stroke(disc(cx + 0.6, cy, 3.3))
  }
}
export function trestle(P, x, y) {
  for (const s of [-1, 1]) {
    P.line([[x + s * 20, y - 32], [x + s * 27, y]], dark(WOOD, 0.3), 4)
    P.line([[x + s * 20, y - 32], [x + s * 13, y]], dark(WOOD, 0.2), 4)
  }
  P.cut(box(x - 31, y - 37, 62, 8), WOOD, 0.6)
  P.cut(poly([[x - 14, y - 44], [x + 44, y - 44], [x + 44, y - 37], [x - 14, y - 37]]), light(WOOD, 0.3), 0.6)
}
export function gate(P, x, y, r) {
  bush(P, x + 44, y, 84, '#4f7d49', r)
  bush(P, x + 108, y, 96, '#5f8d52', r)
  for (const s of [-34, 14]) P.cut(poly([[x + s - 5, y + 2], [x + s - 5, y - 52], [x + s, y - 60], [x + s + 5, y - 52], [x + s + 5, y + 2]]), '#8d6644', 0.8)
  for (const d of [14, 27, 40]) P.cut(box(x - 36, y - d - 4, 52, 6), WOOD, 0.5)
}

export function school(P, x, y, lit, coat) {
  const wall = '#efe0c0'
  const roof = '#5b7079'
  const w = 250
  for (const s of [-1, 1]) {
    const cx = x + s * 84
    P.cut(box(cx - 46, y - 72, 92, 72), wall, 1)
    P.cut(poly([[cx - 53, y - 69], [cx - 38, y - 98], [cx + 38, y - 98], [cx + 53, y - 69]]), roof, 0.9)
    windows(P, seeded('school' + s), cx - 40, y - 62, 80, 46, 3, 1, lit)
  }
  const front = poly([[x - 44, y], [x - 44, y - 98], [x, y - 134], [x + 44, y - 98], [x + 44, y]])
  P.cut(box(x - 13, y - 168, 26, 46), wall, 0.8)
  P.hole(box(x - 7, y - 160, 14, 19), '#4a606e')
  P.cut(curve([[x - 5, y - 146], [x - 3, y - 158], [x + 3, y - 158], [x + 5, y - 146]]), '#e3b95f', 0.3)
  P.cut(poly([[x - 20, y - 164], [x, y - 184], [x + 20, y - 164]]), roof, 0.8)
  P.line([[x, y - 180], [x, y - 206]], '#33454f', 1.8)
  P.cut(poly([[x + 1, y - 206], [x + 25, y - 200], [x + 1, y - 193]]), coat, 0.6)
  P.cut(front, light(wall, 0.35), 1.1)
  P.cut(poly([[x - 52, y - 94], [x, y - 139], [x + 52, y - 94], [x + 47, y - 89], [x, y - 128], [x - 47, y - 89]]), roof, 0.8)
  P.cut(disc(x, y - 91, 12), '#fffaf0', 0.6)
  P.line([[x, y - 91], [x, y - 99]], '#33454f', 1.7)
  P.line([[x, y - 91], [x + 6, y - 88]], '#33454f', 1.7)
  const door = new Path2D()
  door.moveTo(x - 17, y)
  door.lineTo(x - 17, y - 42)
  door.quadraticCurveTo(x, y - 62, x + 17, y - 42)
  door.lineTo(x + 17, y)
  door.closePath()
  P.hole(door, '#6d4637')
  P.line([[x, y - 1], [x, y - 51]], 'rgba(20,28,36,.5)', 1.4)
  P.cut(poly([[x - 25, y - 5], [x + 25, y - 5], [x + 29, y + 2], [x - 29, y + 2]]), '#cbd0c9', 0.5)
  return w
}

// ---- the arch at the start

export function arch(P, half, y, top, board, banner) {
  // four uprights: the pair behind is drawn first and a shade darker
  for (const [d, c] of [[-16, dark('#a5764a', 0.25)], [0, '#a5764a']])
    for (const s of [-1, 1]) {
      const x = s * half + (s < 0 ? -d : d)
      P.cut(poly([[x - 9, y + 6], [x - 7, top + 6], [x + 7, top + 6], [x + 9, y + 6]]), c, d ? 0.6 : 1.1)
      if (!d) {
        P.line([[x - 2, y - 20], [x - 1, top + 60]], 'rgba(80,48,24,.3)', 1.2)
        P.cut(poly([[x - s * 4, top + board + 38], [x - s * 40, top + board - 2], [x - s * 28, top + board - 2], [x - s * 4, top + board + 24]]), dark('#a5764a', 0.12), 0.6)
      }
    }
  const r = seeded('arch')
  const w = half + 30
  const bow = 13
  const plank = new Path2D()
  plank.moveTo(-w, top + 11)
  plank.quadraticCurveTo(0, top - bow, w, top + 11)
  plank.lineTo(w - 7, top + board / 2 + 5)
  plank.lineTo(w + 2, top + board + 3)
  plank.quadraticCurveTo(0, top + board - 5, -w - 2, top + board + 3)
  plank.lineTo(-w + 7, top + board / 2 + 5)
  plank.closePath()
  P.cut(plank, '#efd3a2', 1.7, 0.6)
  // the grain of the board
  for (let i = 0; i < 9; i++) {
    const gy = top + 16 + r() * (board - 26)
    const gx = between(r, -w + 20, w - 150)
    P.line([[gx, gy], [gx + 60, gy - 2], [gx + between(r, 90, 160), gy]], 'rgba(150,98,48,.2)', 1.3)
  }
  for (const s of [-1, 1]) for (const d of [0.32, 0.72]) P.cut(disc(s * (w - 24), top + board * d + 4, 3), '#7b5a3a', 0.3)
  if (!banner) return
  const by = top + board + 13
  const bw = half - 40
  for (const s of [-1, 1]) {
    P.line([[s * (half - 7), by - 8], [s * (bw + 14), by + 8]], '#5f4a38', 1.7)
    P.cut(poly([[s * (bw - 14), by + 10], [s * (bw + 20), by + 7], [s * (bw + 9), by + banner / 2 + 6], [s * (bw + 20), by + banner + 5], [s * (bw - 14), by + banner + 8]]), '#e2d3b4', 0.7)
  }
  const cloth = new Path2D()
  cloth.moveTo(-bw, by)
  cloth.quadraticCurveTo(0, by + 9, bw, by)
  cloth.lineTo(bw, by + banner)
  cloth.quadraticCurveTo(0, by + banner + 9, -bw, by + banner)
  cloth.closePath()
  P.cut(cloth, '#fffaf0', 1.3, 0.8)
}

// ---- signposts, crates, parcels, badges, the post box

const FONT = (size, face, weight = 700) => `${weight} ${size}px ${face}`

function lettering(P, rows, x, y, size, face, color, weight, rtl) {
  const { c } = P
  c.font = FONT(size, face, weight)
  c.fillStyle = color
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  c.direction = rtl ? 'rtl' : 'ltr'
  const step = size * 1.02
  rows.forEach((t, i) => c.fillText(t, x, y + (i - (rows.length - 1) / 2) * step + size * 0.32))
}

export function signSize(narrow) {
  return narrow ? { w: 172, h: 62, size: 22, y: 128 } : { w: 146, h: 50, size: 17.5, y: 118 }
}
export function sign(P, label, { narrow, read, face, coat, rtl, seed }) {
  const { w, h, size, y } = signSize(narrow)
  const r = seeded(seed)
  const way = rtl ? -1 : 1
  P.cut(poly([[-5, 2], [-4, -y - 12], [0, -y - 17], [4, -y - 12], [5, 2]]), '#8d6644', 0.9)
  P.cut(blob(r, 0, 1, 15, 5, 8), '#4f7d49', 0.4)
  const t = (r() - 0.5) * 3
  const plank = poly([[-w / 2, -y + t], [w / 2 - 16, -y - t], [w / 2 + 6, -y + h / 2 - t], [w / 2 - 16, -y + h - t], [-w / 2, -y + h + t], [-w / 2 + 6, -y + h / 2]].map(([a, b]) => [a * way, b]))
  P.cut(plank, read ? '#fff3d8' : '#e2b880', 1.2, 0.55)
  if (!read) for (const d of [0.2, 0.82]) P.line([[-w * 0.36, -y + h * d], [w * 0.32, -y + h * d - 1.5]], 'rgba(130,82,38,.28)', 1.2)
  P.cut(disc(way * (-w / 2 + 14), -y + h / 2, 2.4), '#7b5a3a', 0.2)
  const words = fit(P.c, label, face, w - 46, h - 8, size)
  lettering(P, words.rows, way * -1, -y + h / 2, words.size, face, '#33261a', 700, rtl)
  if (read) P.cut(poly([[3, -y - 16], [way * 26, -y - 27], [3, -y - 36]]), coat, 0.6)
  if (read) P.line([[1.5, -y - 12], [1.5, -y - 38]], '#5f4a38', 2)
}

// What stands up out of an opened crate: a small paper model made from the project's own name
function model(P, seed, y, s) {
  const r = seeded(seed)
  const tint = ['#e3b95f', '#d98e6b', '#7fa9b5', '#8bb074', '#dda9b8', '#fbf3e2'].sort(() => r() - 0.5)
  const at = [-26, 0, 25]
  at.forEach((x, i) => {
    const h = between(r, 34, 58) * (i === 1 ? 1.2 : 1) * s
    const c = tint[i]
    x *= s
    const k = Math.floor(r() * 6)
    if (k === 0) P.cut(poly([[x - 13, y], [x - 13, y - h * 0.6], [x, y - h], [x + 13, y - h * 0.6], [x + 13, y]]), c, 0.9)
    else if (k === 1) poplar(P, x, y, h * 1.1, '#6f9a5c')
    else if (k === 2) {
      P.line([[x, y], [x, y - h]], '#5f4a38', 2)
      P.cut(disc(x, y - h * 0.86, 13 * s), c, 0.9)
      P.hole(disc(x, y - h * 0.86, 5 * s), '#fffaf0')
    } else if (k === 3) P.cut(poly([[x - 15, y], [x - 15, y - h * 0.3], [x - 5, y - h * 0.3], [x - 5, y - h * 0.62], [x + 5, y - h * 0.62], [x + 5, y - h * 0.94], [x + 15, y - h * 0.94], [x + 15, y]]), c, 0.9)
    else if (k === 4) {
      const p = new Path2D()
      p.moveTo(x - 16, y)
      p.lineTo(x - 16, y - h * 0.5)
      p.bezierCurveTo(x - 14, y - h, x + 14, y - h, x + 16, y - h * 0.5)
      p.lineTo(x + 16, y)
      p.lineTo(x + 7, y)
      p.lineTo(x + 7, y - h * 0.4)
      p.quadraticCurveTo(x, y - h * 0.62, x - 7, y - h * 0.4)
      p.lineTo(x - 7, y)
      p.closePath()
      P.cut(p, c, 0.9)
    } else {
      P.line([[x, y], [x, y - h]], '#5f4a38', 2)
      P.cut(poly([[x, y - h], [x + 23, y - h + 7], [x + 14, y - h + 13], [x + 23, y - h + 20], [x, y - h + 22]]), c, 0.7)
    }
  })
}
export const crateSize = (narrow) => (narrow ? { w: 158, h: 82, size: 22 } : { w: 128, h: 66, size: 17.5 })
// up: how far out of the crate its model has come, 0 to 1
export function crate(P, label, { narrow, up, face, rtl, seed }) {
  const { w, h, size } = crateSize(narrow)
  const a = -w / 2
  if (up > 0) {
    P.cut(poly([[a + 4, -h + 3], [w / 2 - 4, -h + 3], [w / 2 + 5, -h - 30 * up - 5], [a + 14, -h - 30 * up - 9]]), dark(CARD, 0.2), 0.9)
    P.c.save()
    P.c.beginPath()
    P.c.rect(a - 30, -h - 200, w + 60, 206)
    P.c.clip()
    model(P, seed, -h + 4 + (1 - up) * 70, narrow ? 1.12 : 1)
    P.c.restore()
  }
  P.cut(box(a, -h, w, h), CARD, 1.2)
  for (const d of [0.25, 0.5, 0.75]) P.line([[a + 2, -h + h * d], [w / 2 - 2, -h + h * d]], 'rgba(92,60,32,.3)', 1.3)
  for (const s of [a - 1, w / 2 - 10]) P.cut(box(s, -h - 1, 11, h + 1), dark(CARD, 0.14), 0.5)
  if (!up) P.cut(box(a - 5, -h - 8, w + 10, 10), light(CARD, 0.12), 0.9)
  P.cut(slab(seeded(seed + 'label'), a + 15, -h + 9, w - 30, h - 18, 1.4), '#fffaf0', 0.5)
  const words = fit(P.c, label, face, w - 38, h - 22, size)
  lettering(P, words.rows, 0, -h / 2, words.size, face, '#33261a', 700, rtl)
}

export function kite(P, s, tint) {
  const p = poly([[0, -34 * s], [21 * s, -8 * s], [0, 30 * s], [-21 * s, -8 * s]])
  P.cut(p, tint, 1.1, 0.5)
  P.shade(box(0, -40 * s, 40 * s, 90 * s), 0.13, p)
  P.line([[0, -33 * s], [0, 29 * s]], 'rgba(60,44,30,.5)', 1.2)
  P.line([[-20 * s, -8 * s], [20 * s, -8 * s]], 'rgba(60,44,30,.5)', 1.2)
}
export function parcel(P, s) {
  const r = seeded('parcel')
  P.cut(slab(r, -19 * s, -14 * s, 38 * s, 28 * s, 1), '#c99a62', 1.1, 0.5)
  P.shade(box(-19 * s, 5 * s, 38 * s, 9 * s), 0.1)
  P.line([[0, -14 * s], [0, 14 * s]], '#fbf3e2', 2)
  P.line([[-19 * s, -1 * s], [19 * s, -1 * s]], '#fbf3e2', 2)
  for (const d of [-1, 1]) P.line([[0, -14 * s], [d * 8 * s, -21 * s], [d * 9 * s, -14 * s], [0, -14 * s]], '#fbf3e2', 1.7)
}

export const PATCH = ['#2f6f86', '#c2571f', '#5d7f33', '#8b4a7d', '#a77a13', '#3f5f9e', '#a33f4b', '#3d7d6a']
// The outline of a sewn patch: each group of skills has its own number of sides
export function patchPoints(shape, a) {
  const kind = shape % 6
  if (kind === 1) return [[-a * 0.85, -a * 0.9], [a * 0.85, -a * 0.9], [a * 0.85, a * 0.2], [0, a], [-a * 0.85, a * 0.2]]
  const [n, turn, wave] = [[6, 0, 0], 0, [4, 0, 0], [16, 0, 0.13], [5, -Math.PI / 2, 0], [8, Math.PI / 8, 0]][kind]
  return Array.from({ length: n }, (_, i) => {
    const t = turn + (i / n) * Math.PI * 2
    const d = a * (i % 2 ? 1 - wave : 1)
    return [Math.cos(t) * d, Math.sin(t) * d]
  })
}
export function patch(P, badge, a, face) {
  const color = PATCH[badge.shape % PATCH.length]
  P.cut(poly(patchPoints(badge.shape, a)), '#fffaf0', 0.8, 0)
  P.cut(poly(patchPoints(badge.shape, a * 0.86)), color, 0, 0)
  P.c.setLineDash([2.4, 1.8])
  P.c.strokeStyle = 'rgba(255,250,240,.75)'
  P.c.lineWidth = 0.9
  P.c.stroke(poly(patchPoints(badge.shape, a * 0.7)))
  P.c.setLineDash([])
  lettering(P, [[...badge.name][0].toLocaleUpperCase()], 0, 0.5, a * 0.95, face, '#fffaf0', 700, false)
}

export function postBox(P, y, open, coat, narrow) {
  const s = narrow ? 1.2 : 1.1
  const u = (n) => n * s
  P.cut(poly([[-u(5), y + 3], [-u(4), y - u(48)], [u(4), y - u(48)], [u(5), y + 3]]), '#8d6644', 0.9)
  P.cut(poly([[-u(4), y - u(20)], [-u(20), y - u(46)], [-u(13), y - u(46)], [-u(4), y - u(30)]]), dark('#8d6644', 0.15), 0.6)
  if (open) {
    P.cut(poly([[-u(16), y - u(70)], [u(8), y - u(76)], [u(12), y - u(116)], [-u(12), y - u(110)]]), '#fffaf0', 0.8)
    P.cut(poly([[-u(2), y - u(70)], [u(21), y - u(68)], [u(22), y - u(102)], [-u(1), y - u(104)]]), '#f3e2c0', 0.8)
    P.cut(disc(u(15), y - u(96), u(3.4)), coat, 0.2)
  }
  // a small house for letters: gabled roof, a slot, a door
  P.cut(box(-u(31), y - u(92), u(62), u(46)), '#2f6f86', 1.2)
  P.hole(box(-u(19), y - u(80), u(38), u(5.5)), '#18262f')
  P.cut(box(-u(15), y - u(70), u(30), u(18)), '#fffaf0', 0.4)
  P.line([[-u(15), y - u(70)], [0, y - u(60)], [u(15), y - u(70)]], '#2f6f86', 1.8)
  P.cut(poly([[-u(39), y - u(89)], [0, y - u(open ? 122 : 116)], [u(39), y - u(89)], [u(34), y - u(84)], [0, y - u(open ? 111 : 105)], [-u(34), y - u(84)]]), '#e3b95f', 0.9)
  P.line([[u(35), y - u(54)], [u(35), y - u(open ? 104 : 68)]], '#5f4a38', 2.4)
  P.cut(open ? box(u(35), y - u(106), u(20), u(13)) : box(u(35), y - u(68), u(13), u(20)), coat, 0.7)
}

// ---- the walker: hood, scarf, satchel, twenty units of coat, and no face

// for each leg of a stride: hip angle, knee bend; then the body's rise
const STRIDE = [
  [0.52, 0.05, -0.46, 0.2, 0],
  [0.26, 0.02, -0.3, 0.75, -1.6],
  [-0.06, 0, 0.18, 0.95, -1.2],
  [-0.46, 0.2, 0.52, 0.05, 0],
  [-0.3, 0.75, 0.26, 0.02, -1.6],
  [0.18, 0.95, -0.06, 0, -1.2],
]
export const POSES = { walk: STRIDE.length, idle: 4, jump: 1 }
export function walker(P, pose, frame, coat) {
  let [a, b, c, d, up] = STRIDE[frame % 6]
  if (pose === 'idle') [a, b, c, d, up] = [0.07, 0, -0.07, 0, 0]
  if (pose === 'jump') [a, b, c, d, up] = [0.75, 1.25, -0.25, 0.9, 0]
  const hip = -22 + up
  const leg = (h, k, color) => {
    const knee = [Math.sin(h) * 10.5, hip + Math.cos(h) * 10.5]
    const foot = [knee[0] + Math.sin(h - k) * 10.5, knee[1] + Math.cos(h - k) * 10.5]
    P.line([[0, hip], knee, foot], color, 5)
    P.cut(poly([[foot[0] - 3.4, foot[1] - 4], [foot[0] + 2.8, foot[1] - 4], [foot[0] + 7, foot[1] - 0.5], [foot[0] + 7, foot[1] + 2.2], [foot[0] - 3.4, foot[1] + 2.2]]), '#6d4a33', 0.3, 0.2)
  }
  const wave = pose === 'walk' ? Math.sin((frame / 6) * 6.283) * 3 : pose === 'idle' ? Math.sin((frame / 4) * 6.283) * 1.6 : -9
  // the scarf's end flies out behind
  const back = pose === 'idle' ? [-10, -33 + wave] : [-25, -45 + wave]
  P.cut(curve([[-3, -45 + up], [back[0] * 0.55, -46 + up + wave * 0.6], [back[0], back[1] + up - 3], [back[0] - 1, back[1] + up + 3.4], [back[0] * 0.55, -40 + up + wave * 0.6], [-3, -39 + up]]), '#fbe9bd', 0.5)
  leg(c, d, '#2a3a46')
  leg(a, b, '#3a4f5e')
  const h = up
  const hem = pose === 'jump' ? 3 : Math.abs(a) * 4
  const body = curve([[-7.5, -46 + h], [6.5, -46 + h], [8.4, -36 + h], [10 + hem * 0.6, -17 + h], [9 + hem * 0.6, -14.5 + h], [-10.5 - hem * 0.5, -14.5 + h], [-11 - hem * 0.5, -18 + h], [-8.8, -36 + h]])
  P.cut(body, coat, 0.8)
  P.shade(box(-20, -60, 19, 60), 0.13, body)
  P.line([[2.4, -40 + h], [3.4, -17 + h]], 'rgba(24,34,44,.3)', 1)
  // the satchel on its strap
  P.line([[5, -44 + h], [-9, -25 + h]], '#5f3f28', 2)
  P.cut(slab(seeded('bag'), -17, -28 + h, 13, 11.5, 0.5), '#8a5a36', 0.6)
  P.cut(poly([[-17.5, -28.5 + h], [-3.6, -28.5 + h], [-4.6, -22 + h], [-10.5, -20 + h], [-16.6, -22 + h]]), '#a97144', 0.3)
  // the near arm
  const swing = pose === 'jump' ? -2.2 : pose === 'idle' ? 0.08 : -a * 1.05
  const hand = [Math.sin(swing) * 16, -41 + h + Math.cos(swing) * 16]
  P.line([[0, -41 + h], hand], dark(coat, 0.16), 5.4)
  P.cut(disc(hand[0], hand[1], 2.8), '#fbe9bd', 0, 0)
  // hood up, scarf wound round: whoever it is keeps warm
  const hood = curve([[-9.5, -46 + h], [-11, -55 + h], [-7, -64 + h], [2, -66 + h], [8, -60 + h], [8.6, -52 + h], [6, -46 + h]])
  P.cut(hood, coat, 0.7)
  P.shade(box(-20, -70, 17, 40), 0.12, hood)
  P.cut(curve([[2.4, -47 + h], [1, -55 + h], [4.4, -61 + h], [8.2, -58 + h], [8.6, -51 + h], [7, -47 + h]]), '#33414b', 0, 0)
  P.cut(curve([[-9.5, -43 + h], [-9, -48.5 + h], [2, -50 + h], [9.5, -50 + h], [9.5, -44.5 + h], [2, -41.5 + h]]), '#fbe9bd', 0.6)
  P.line([[-5, -48 + h], [-4.4, -42.6 + h]], '#3f7488', 1.7)
  P.line([[2.6, -49 + h], [3, -42.6 + h]], '#3f7488', 1.7)
}
