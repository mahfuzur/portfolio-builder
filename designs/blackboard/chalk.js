// Chalk on slate, drawn with 2D canvas. The grain is a fixed tile, so it behaves like
// the tooth of a real board: the same bumps catch the chalk wherever a stroke passes.

// The four sticks in the tray. The board sets these from the design's settings before it draws.
export const COLORS = {
  white: [243, 240, 228],
  yellow: [244, 212, 106],
  blue: [152, 202, 224],
  pink: [243, 164, 156],
}

export function rng(seed) {
  let s = seed >>> 0 || 1
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hash(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619)
  return h >>> 0
}

const TILE = 256
let field = null

// two octaves of tiling value noise plus fine speckle, 0..1
function noiseField() {
  if (field) return field
  const rand = rng(77)
  const octave = (cells) => {
    const g = Array.from({ length: cells * cells }, rand)
    return (x, y) => {
      const fx = (x / TILE) * cells
      const fy = (y / TILE) * cells
      const x0 = Math.floor(fx)
      const y0 = Math.floor(fy)
      const tx = fx - x0
      const ty = fy - y0
      const at = (i, j) => g[(j % cells) * cells + (i % cells)]
      const a = at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx
      const b = at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx
      return a * (1 - ty) + b * ty
    }
  }
  const coarse = octave(64)
  const mid = octave(128)
  field = new Float32Array(TILE * TILE)
  for (let y = 0; y < TILE; y++)
    for (let x = 0; x < TILE; x++) field[y * TILE + x] = coarse(x, y) * 0.3 + mid(x, y) * 0.4 + rand() * 0.3
  return field
}

function tile([r, g, b], alphaOf) {
  const c = document.createElement('canvas')
  c.width = c.height = TILE
  const ctx = c.getContext('2d')
  const img = ctx.createImageData(TILE, TILE)
  const n = noiseField()
  for (let i = 0; i < n.length; i++) {
    img.data[i * 4] = r
    img.data[i * 4 + 1] = g
    img.data[i * 4 + 2] = b
    img.data[i * 4 + 3] = alphaOf(n[i]) * 255
  }
  ctx.putImageData(img, 0, 0)
  return c
}

// '#rgb' or '#rrggbb' to [r, g, b]
export function rgb(hex) {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1, 7)
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}

const step = (a, b, v) => Math.max(0, Math.min(1, (v - a) / (b - a)))
const GRAIN = {
  core: (n) => step(0.3, 0.42, n) * 0.96,
  edge: (n) => step(0.5, 0.6, n) * 0.85,
  text: (n) => 0.8 + step(0.3, 0.45, n) * 0.2,
}
const tiles = new Map()
const patterns = new WeakMap()

export function pattern(ctx, color, kind) {
  let p = patterns.get(ctx)
  if (!p) patterns.set(ctx, (p = {}))
  // keyed by the colour itself, so chalk colours changed in the settings get tiles of their own
  const key = COLORS[color].join() + kind
  if (!p[key]) {
    if (!tiles.has(key)) tiles.set(key, tile(COLORS[color], GRAIN[kind]))
    p[key] = ctx.createPattern(tiles.get(key), 'repeat')
    p[key].setTransform(new DOMMatrix().scale(kind === 'text' ? 0.5 : 0.62))
  }
  return p[key]
}

// Even spacing lets us draw "the first n points" at a steady hand speed.
export const SPACING = 4

export function resample(pts, wobble = 0, seed = 1) {
  const out = [pts[0]]
  let [px, py] = pts[0]
  let need = SPACING
  for (let i = 1; i < pts.length; i++) {
    let [x, y] = pts[i]
    let d = Math.hypot(x - px, y - py)
    while (d >= need) {
      const t = need / d
      px += (x - px) * t
      py += (y - py) * t
      out.push([px, py])
      d = Math.hypot(x - px, y - py)
      need = SPACING
    }
    need -= d
    px = x
    py = y
  }
  out.push(pts[pts.length - 1])
  if (!wobble) return out
  const a = seed % 7
  const b = seed % 11
  return out.map(([x, y], i) => [
    x + (Math.sin(i * 0.13 + a) + Math.sin(i * 0.31 + b) * 0.5) * wobble,
    y + (Math.sin(i * 0.11 + b) + Math.sin(i * 0.37 + a) * 0.5) * wobble,
  ])
}

const CHUNK = 6

// Draw points [from..to] of a resampled stroke. Two passes: a broken, wider edge and a denser core.
export function chalkLine(ctx, pts, color, width, from = 0, to = pts.length - 1, specks = true) {
  if (to <= from && pts.length > 2) return
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const edge = pattern(ctx, color, 'edge')
  const core = pattern(ctx, color, 'core')
  for (let i = from; i < Math.max(to, from + 1); i += CHUNK) {
    const end = Math.min(i + CHUNK, pts.length - 1)
    const stop = Math.min(end, Math.max(to, from + 1))
    const press = 0.94 + Math.sin(i * 0.09 + pts.length) * 0.12
    ctx.beginPath()
    ctx.moveTo(pts[i][0], pts[i][1])
    for (let k = i + 1; k <= stop; k++) ctx.lineTo(pts[k][0], pts[k][1])
    ctx.strokeStyle = edge
    ctx.lineWidth = width * 1.25 * press
    ctx.stroke()
    ctx.strokeStyle = core
    ctx.lineWidth = width * 0.86 * press
    ctx.stroke()
  }
  if (!specks) return
  ctx.fillStyle = `rgba(${COLORS[color].join()},.45)`
  for (let i = from; i < to; i++) {
    const r = ((i * 7919 + pts.length * 104729) % 997) / 997
    if (r > 0.3) continue
    const off = (r / 0.3 - 0.5) * width * 2.6
    const [x, y] = pts[i]
    ctx.fillRect(x + off, y - off * 0.7 + (r * 40 % 5), 0.9, 0.9)
  }
}

// The slate itself: tooth, old wipe arcs, and dust that never quite washed off.
export function paintSlate(canvas, w, h) {
  const k = 0.75
  canvas.width = Math.round(w * k)
  canvas.height = Math.round(h * k)
  const ctx = canvas.getContext('2d')
  ctx.scale(k, k)
  const rand = rng(41)
  ctx.lineCap = 'round'
  for (let i = 0; i < 26; i++) {
    const cx = rand() * w
    const cy = h * (0.3 + rand() * 1.1)
    const r = 160 + rand() * 420
    const a = -Math.PI * (0.95 - rand() * 0.4)
    const bristles = 7
    for (let j = 0; j < bristles; j++) {
      ctx.beginPath()
      ctx.arc(cx, cy, r + j * 11 + rand() * 5, a, a + 0.7 + rand() * 0.8)
      ctx.strokeStyle = `rgba(226,232,222,${0.006 + rand() * 0.014})`
      ctx.lineWidth = 6 + rand() * 12
      ctx.stroke()
    }
  }
  for (let i = 0; i < 14; i++) {
    const x = rand() * w
    const y = rand() * h
    const r = 120 + rand() * 260
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, 'rgba(230,236,226,.035)')
    g.addColorStop(1, 'rgba(230,236,226,0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }
  // two tiles at unrelated scales, so the repeat never lines up
  const tooth = ctx.createPattern(tile([232, 236, 226], (n) => step(0.5, 0.95, n) * 0.1), 'repeat')
  for (const [scale, turn] of [[0.9, 0.3], [1.37, 1.1]]) {
    tooth.setTransform(new DOMMatrix().rotate(turn * 57).scale(scale))
    ctx.fillStyle = tooth
    ctx.fillRect(0, 0, w, h)
  }
}
