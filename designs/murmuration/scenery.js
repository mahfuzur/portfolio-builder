// The marsh, drawn once per size as flat silhouettes: a far shore, a stand of trees on a bank, a moored
// punt, and the reeds. All of it comes from fixed seeds, so it is the same marsh on every visit.
import { random } from './shapes'

const TAU = Math.PI * 2
const LAMP = 0.955 // where along the bank the lamp stands: .wooded .lamp in the stylesheet follows it

function sheet(canvas, w, h) {
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  const g = canvas.getContext('2d')
  if (!g) return null
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.clearRect(0, 0, w, h)
  g.lineCap = 'round'
  g.lineJoin = 'round'
  return g
}

export function paintShore(canvas, w, h, color) {
  const g = sheet(canvas, w, h)
  if (!g) return
  const rand = random(11)
  for (const [tall, alpha] of [[1, 0.34], [0.55, 0.5]]) {
    g.globalAlpha = alpha
    g.fillStyle = color
    g.beginPath()
    g.moveTo(0, h)
    const a = rand() * 9
    for (let x = 0; x <= w; x += 3) {
      const wood = Math.max(0, Math.sin(x * 0.006 + a)) * 0.5 + Math.max(0, Math.sin(x * 0.017 + a * 2)) * 0.25
      g.lineTo(x, h - h * tall * (0.12 + wood + (wood > 0.12 ? rand() * 0.12 : rand() * 0.02)))
    }
    g.lineTo(w, h)
    g.fill()
  }
}

function branch(g, rand, x, y, a, len, width, depth) {
  const bend = (rand() - 0.5) * 0.35
  const mx = x + Math.cos(a) * len * 0.5
  const my = y + Math.sin(a) * len * 0.5
  const ex = mx + Math.cos(a + bend) * len * 0.5
  const ey = my + Math.sin(a + bend) * len * 0.5
  g.lineWidth = Math.max(0.55, width)
  g.beginPath()
  g.moveTo(x, y)
  g.quadraticCurveTo(mx, my, ex, ey)
  g.stroke()
  if (depth === 0) {
    // the last leaves
    for (let i = 0; i < 2; i++) {
      g.beginPath()
      g.arc(ex + (rand() - 0.5) * 5, ey + (rand() - 0.5) * 5, 0.7 + rand() * 1.1, 0, TAU)
      g.fill()
    }
    return
  }
  const kids = rand() < 0.35 ? 3 : 2
  for (let i = 0; i < kids; i++) {
    const side = kids === 2 ? (i ? 1 : -1) : i - 1
    const up = (-Math.PI / 2 - (a + bend)) * 0.13
    branch(g, rand, ex, ey, a + bend + side * (0.24 + rand() * 0.34) + up, len * (0.7 + rand() * 0.16), width * 0.66, depth - 1)
  }
}

// `label` is the height of the bank face that carries the words, `face` its width.
export function paintTrees(canvas, w, h, { label, face, foot }, ink, back) {
  const g = sheet(canvas, w, h)
  if (!g) return
  const floor = h - foot - label
  const tall = floor
  const rand = random(29)
  const grow = (list, color, depth) => {
    g.strokeStyle = g.fillStyle = color
    for (const [x, size, tilt] of list) {
      const t = tall * size
      branch(g, rand, x * face, floor + 8, -Math.PI / 2 + tilt, t * 0.27, Math.max(1.4, t * 0.034), depth)
    }
  }
  const deep = tall > 110 ? 6 : 5
  grow([[0.2, 0.62, 0.05], [0.5, 0.66, -0.04], [0.72, 0.52, 0.06], [0.88, 0.4, 0]], back, deep)
  grow([[0.06, 0.86, 0.06], [0.33, 0.9, -0.05], [0.6, 0.76, 0.05], [0.8, 0.5, 0.08]], ink, deep)
  // the bank
  g.fillStyle = ink
  g.beginPath()
  g.moveTo(0, floor + 2)
  for (let x = 0; x <= face; x += 6) g.lineTo(x, floor + 1.5 + Math.sin(x * 0.05) * 1.6 + rand() * 1.4)
  g.bezierCurveTo(face + (w - face) * 0.3, floor + 4, face + (w - face) * 0.25, h - foot - 5, w, h - foot + 1)
  g.lineTo(w, h - foot + 3)
  g.lineTo(0, h - foot + 3)
  g.fill()
  // short grass along its top
  g.strokeStyle = ink
  for (let x = 2; x < face; x += 4) {
    g.lineWidth = 1
    g.beginPath()
    g.moveTo(x, floor + 4)
    g.lineTo(x + (rand() - 0.5) * 5, floor - 2 - rand() * 6)
    g.stroke()
  }
  // the post its lamp hangs on
  g.lineWidth = 3
  g.beginPath()
  g.moveTo(face * LAMP, floor + 6)
  g.lineTo(face * LAMP + 1.5, floor - Math.min(46, tall * 0.5))
  g.stroke()
  mirror(g, w * 0.94, h, foot, ink)
}

// what stands on the water, broken up in it
function mirror(g, w, h, foot, ink) {
  g.fillStyle = ink
  for (let y = 3; y < foot; y += 4) {
    const t = y / foot
    g.globalAlpha = 0.34 * (1 - t)
    g.fillRect(t * 16, h - foot + y, w - t * 30, 2)
  }
  g.globalAlpha = 1
}

export function paintPunt(canvas, w, h, { label, foot }, ink) {
  const g = sheet(canvas, w, h)
  if (!g) return
  const top = h - foot - label
  const base = h - foot + 2
  const end = Math.min(26, w * 0.09)
  g.fillStyle = g.strokeStyle = ink
  // the hull, flat-bottomed, square at both ends
  g.beginPath()
  g.moveTo(1, top - 5)
  g.quadraticCurveTo(w / 2, top + 5, w - 1, top - 5)
  g.lineTo(w - 3, top + 3)
  g.quadraticCurveTo(w - end * 0.5, base - 8, w - end, base)
  g.lineTo(end, base)
  g.quadraticCurveTo(end * 0.5, base - 8, 3, top + 3)
  g.closePath()
  g.fill()
  // the mooring pole it is tied to, and the pole laid along it
  g.lineWidth = 4
  g.beginPath()
  g.moveTo(end * 0.55, base + 4)
  g.lineTo(end * 0.55 - 3, 6)
  g.stroke()
  g.lineWidth = 1.2
  g.beginPath()
  g.moveTo(end * 0.55 - 2, top - 16)
  g.quadraticCurveTo(end + 8, top - 2, end + 22, top - 1)
  g.stroke()
  g.lineWidth = 2.4
  g.beginPath()
  g.moveTo(w * 0.3, top - 1)
  g.lineTo(w * 0.97, top - 15)
  g.stroke()
  mirror(g, w - end, h, foot, ink)
}

function reed(g, rand, x, base, tall, lean) {
  const ex = x + lean
  const ey = base - tall
  g.lineWidth = 0.9 + rand() * 0.7
  g.beginPath()
  g.moveTo(x, base)
  g.quadraticCurveTo(x + lean * 0.1, base - tall * 0.6, ex, ey)
  g.stroke()
  // one or two long leaves
  const leaves = tall > 40 ? 2 : 1
  for (let i = 0; i < leaves; i++) {
    const at = 0.25 + rand() * 0.45
    const sx = x + lean * at * at
    const sy = base - tall * at
    const side = rand() < 0.5 ? -1 : 1
    const l = tall * (0.22 + rand() * 0.2)
    g.beginPath()
    g.moveTo(sx, sy)
    g.quadraticCurveTo(sx + side * l * 0.3, sy - l * 0.9, sx + side * l * 0.85, sy - l * 0.55)
    g.quadraticCurveTo(sx + side * l * 0.35, sy - l * 0.66, sx, sy + 2.5)
    g.fill()
  }
  // the plume hangs to the side the wind goes
  if (rand() < 0.72) {
    const p = Math.min(46, 9 + tall * 0.17)
    const nod = p * (0.35 + rand() * 0.3)
    const hairs = Math.round(10 + p * 0.7)
    for (let i = 0; i < hairs; i++) {
      // from the stem, over the nodding tip
      const t = i / (hairs - 1)
      const sx = ex - lean * 0.1 * (1 - t) + nod * t * t
      const sy = ey + p * 0.55 * (1 - t) - p * 0.22 * Math.sin(t * 2.4)
      const l = p * (0.2 + 0.34 * Math.sin(0.5 + t * 2.3)) * (0.7 + rand() * 0.5)
      const a = -0.5 + t * 1.1 + (rand() - 0.5) * 0.7
      g.lineWidth = 0.7 + p * 0.018
      g.beginPath()
      g.moveTo(sx, sy)
      g.quadraticCurveTo(sx + Math.cos(a) * l * 0.6, sy + Math.sin(a) * l * 0.5, sx + Math.cos(a) * l, sy + Math.sin(a) * l + l * 0.42)
      g.stroke()
    }
  }
}

// Reeds from `from` to `to`; `crest(x)` says how tall they stand there, from 0 to 1.
export function paintReeds(canvas, w, h, { from = 0, to = w, step = 6, seed = 3, crest = () => 1 }, color) {
  const g = sheet(canvas, w, h)
  if (!g) return
  const rand = random(seed)
  g.strokeStyle = g.fillStyle = color
  for (let x = from; x < to; x += step * (0.5 + rand())) {
    const tall = (h - 10) * crest(x) * (0.5 + rand() * 0.5)
    if (tall > 5) reed(g, rand, x, h + 2, tall, (0.05 + rand() * 0.16) * tall)
  }
}
