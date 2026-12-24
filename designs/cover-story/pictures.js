// The magazine's pictures. Each is drawn from the words of its own headline:
// a disc for each word, a bar for each letter, a step for each letter of the longest word,
// a slab for each word throwing a hard shadow, or the first letter, cropped.
// Everything is a hard-edged shape, either solid or filled with a halftone dot screen.
import { roughWidth } from './type'

export const hash = (text) => {
  let h = 2166136261
  for (const ch of String(text)) h = Math.imul(h ^ ch.codePointAt(0), 16777619)
  return h >>> 0
}
const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

const disc = (x, y, r) => {
  const p = new Path2D()
  p.arc(x, y, r, 0, Math.PI * 2)
  return p
}
const poly = (...pts) => {
  const p = new Path2D()
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)))
  p.closePath()
  return p
}
const rect = (x, y, w, h) => poly([x, y], [x + w, y], [x + w, y + h], [x, y + h])

// Darkness running from a at (x0, y0) to b at (x1, y1).
const linear = (x0, y0, x1, y1, a = 0, b = 1) => {
  const dx = x1 - x0
  const dy = y1 - y0
  const l = dx * dx + dy * dy || 1
  return (x, y) => a + (b - a) * clamp(((x - x0) * dx + (y - y0) * dy) / l)
}
// Darkness of a ball lit from (lx, ly).
const ball = (lx, ly, reach, a = 0, b = 1) => (x, y) => a + (b - a) * clamp(Math.hypot(x - lx, y - ly) / reach) ** 1.5

// Fills a shape with round dots on a slanted grid, larger where `tone` is darker.
function screen(g, path, tone, color, [x0, y0, x1, y1]) {
  const { ctx, cell, W, H } = g
  const a = Math.PI / 4
  const cos = Math.cos(a) * cell
  const sin = Math.sin(a) * cell
  x0 = Math.max(x0, 0) - cell
  y0 = Math.max(y0, 0) - cell
  x1 = Math.min(x1, W) + cell
  y1 = Math.min(y1, H) + cell
  ctx.save()
  if (path) ctx.clip(path)
  ctx.fillStyle = color
  ctx.beginPath()
  // the grid is laid over the whole picture, so the dots of neighbouring shapes line up
  const span = Math.ceil((W + H) / cell) + 2
  for (let i = -span; i < span; i++) {
    for (let j = -span; j < span; j++) {
      const x = i * cos - j * sin
      const y = i * sin + j * cos
      if (x < x0 || x > x1 || y < y0 || y > y1) continue
      // behind a headline the greys are pushed to plain ink or plain paper, so its letters keep their edges
      const t = clamp(tone(x, y))
      const r = cell * 0.74 * Math.sqrt(clamp(0.5 + (t - 0.5) * g.press(x, y)))
      if (r < cell * 0.09) continue
      ctx.moveTo(x + r, y)
      ctx.arc(x, y, r, 0, Math.PI * 2)
    }
  }
  ctx.fill()
  ctx.restore()
}
const solid = (g, path, color) => {
  g.ctx.fillStyle = color
  g.ctx.fill(path)
}

const wordsIn = (title) => String(title).split(/[\s\-–/]+/).filter(Boolean)
const lettersIn = (title) => [...String(title)].filter((c) => /[\p{L}\p{N}]/u.test(c))

// Where a second disc crosses the first solid one, its screen is printed in reverse.
function crossing(g, first, d) {
  const { ctx, ink, paper } = g
  ctx.save()
  ctx.clip(first.path)
  // the outline covers the hairline that the paper-coloured disc left along its edge
  ctx.strokeStyle = ink
  ctx.lineWidth = 2.5
  ctx.stroke(d.path)
  solid(g, d.path, ink)
  screen(g, d.path, d.tone, paper, d.box)
  ctx.restore()
}
const makeDisc = (x, y, r, light = [-0.5, -0.6], a = 0.02, b = 1) => ({
  path: disc(x, y, r),
  tone: ball(x + r * light[0], y + r * light[1], r * 1.65, a, b),
  box: [x - r, y - r, x + r, y + r],
})
function printDiscs(g, list) {
  const [first, ...rest] = list
  solid(g, first.path, g.ink)
  for (const d of rest) {
    solid(g, d.path, g.paper)
    screen(g, d.path, d.tone, g.ink, d.box)
  }
  for (const d of rest) crossing(g, first, d)
}

function discs(g, title) {
  const { W, H, rnd } = g
  const u = Math.min(W, H)
  const words = wordsIn(title).slice(0, 5)
  const list = words.map((w, i) => {
    const r = u * clamp(0.2 + 0.034 * [...w].length, 0.24, 0.5) * (words.length === 1 ? 1.15 : 1)
    const t = words.length === 1 ? 0.5 : i / (words.length - 1)
    const flip = g.flip ? 1 - t : t
    return makeDisc(W * (0.22 + 0.56 * flip) + u * 0.08 * (rnd() - 0.5), H * (0.26 + 0.5 * t) + u * 0.08 * (rnd() - 0.5), r, g.flip ? [0.5, -0.6] : [-0.5, -0.6])
  })
  // one word still gets something to overlap: its own shadow
  if (list.length === 1) list.push(makeDisc(W * 0.74, H * 0.74, u * 0.4, [-0.7, -0.7]))
  printDiscs(g, list)
}

function bars(g, title) {
  const { W, H, ink } = g
  const letters = lettersIn(title).slice(0, 26)
  const widths = letters.map((c) => 0.25 + roughWidth(c))
  const total = widths.reduce((a, b) => a + b, 0)
  let x = 0
  letters.forEach((c, i) => {
    const w = (widths[i] / total) * W
    const h = hash(c.toLowerCase()) % 100
    const mid = H * (0.25 + 0.5 * (h / 100))
    if (i % 3 === 0) {
      // a solid bar, cut off hard at the height its letter gives
      solid(g, i % 2 ? rect(x, mid, w, H) : rect(x, 0, w, mid), ink)
      const [a, b] = i % 2 ? [mid, 0] : [mid, H]
      screen(g, rect(x, Math.min(a, b), w, Math.abs(b - a)), linear(0, a, 0, b, 0.55, 0.03), ink, [x, 0, x + w, H])
    } else {
      const [a, b] = i % 2 ? [H, H * 0.1] : [0, H * 0.9]
      screen(g, rect(x, 0, w, H), linear(0, a, 0, b, 1.05, 0.04), ink, [x, 0, x + w, H])
    }
    x += w
  })
}

function stairs(g, title) {
  const { W, H, ink, paper } = g
  const longest = wordsIn(title).reduce((a, b) => ([...b].length > [...a].length ? b : a), '')
  const n = clamp([...longest].length, 3, 11)
  const u = Math.min(W, H)
  // the light behind the stairs
  const cx = g.flip ? W * 0.7 : W * 0.3
  solid(g, disc(cx, H * 0.27, u * 0.2), ink)
  const w = W / n
  for (let i = 0; i < n; i++) {
    const k = g.flip ? n - 1 - i : i
    const x = i * w
    const top = H * (0.9 - (0.72 * (k + 0.6)) / n)
    const step = rect(x, top, w + 0.5, H - top)
    solid(g, step, paper)
    screen(g, step, linear(g.flip ? x + w : x, top, g.flip ? x : x + w, top + w * 0.5, 0.02, 1), ink, [x, top, x + w, H])
    // the shadow each tread throws down its riser
    const s = g.flip ? [[x, top], [x + w, top], [x, top + H * 0.34]] : [[x, top], [x + w, top], [x + w, top + H * 0.34]]
    solid(g, poly(...s), ink)
  }
}

function slabs(g, title) {
  const { W, H, ink, paper, rnd } = g
  const words = wordsIn(title).slice(0, 5)
  const n = words.length
  const floor = H * 0.7
  // the wall falls away into the dark
  screen(g, null, linear(g.flip ? W : 0, 0, g.flip ? 0 : W, floor, 0.02, 0.62), ink, [0, 0, W, floor])
  const gap = W / (n + 0.6)
  words.forEach((word, i) => {
    const len = [...word].length
    const w = gap * (n === 1 ? 0.36 : 0.44)
    const x = gap * (i + 0.45) + (g.flip ? 0 : -gap * 0.1)
    const top = floor - H * clamp(0.16 + 0.045 * len + 0.05 * rnd(), 0.2, 0.62)
    const run = (g.flip ? -1 : 1) * W * 0.95
    // the hard shadow on the floor
    solid(g, poly([x, floor], [x + w, floor], [x + w + run, floor + (H - floor) * 2.2], [x + run, floor + (H - floor) * 2.2]), ink)
    solid(g, rect(x, top, w, floor - top), paper)
    const lit = w * 0.55
    solid(g, g.flip ? rect(x, top, w - lit, floor - top) : rect(x + lit, top, w - lit, floor - top), ink)
    screen(g, rect(g.flip ? x + w - lit : x, top, lit, floor - top), linear(0, top, 0, floor, 0.04, 0.5), ink, [x, top, x + w, floor])
  })
}

// A cropped giant letter (or a number) with a long shadow behind it.
function letter(g, title) {
  const { ctx, W, H, ink, family } = g
  const text = g.text || (lettersIn(title)[0] || '').toUpperCase()
  const size = Math.max(W * 0.9, H) * (text.length > 1 ? (text.length > 2 ? 0.62 : 0.95) : 1.35)
  const font = `${size}px ${family}`
  ctx.font = font
  const wide = ctx.measureText(text).width
  const x = g.flip ? W * 1.06 - wide : -W * 0.06
  const y = H * 0.93
  // the shadow: the letter dragged down a slope, kept as a mask over a dot screen
  const mask = document.createElement('canvas')
  mask.width = ctx.canvas.width
  mask.height = ctx.canvas.height
  const m = mask.getContext('2d')
  if (m) {
    m.setTransform(ctx.getTransform())
    m.font = font
    m.fillStyle = '#000'
    const far = Math.max(W, H) * 0.9
    const step = Math.max(2, far / 260)
    for (let d = 0; d < far; d += step) m.fillText(text, x + (g.flip ? -d : d), y - d * 0.62)
    m.globalCompositeOperation = 'source-in'
    const tone = linear(g.flip ? W : 0, H, g.flip ? 0 : W, H * 0.1, 0.8, 0.05)
    const dots = document.createElement('canvas')
    dots.width = mask.width
    dots.height = mask.height
    const d = dots.getContext('2d')
    d.setTransform(ctx.getTransform())
    screen({ ...g, ctx: d }, null, tone, ink, [0, 0, W, H])
    m.setTransform(1, 0, 0, 1, 0, 0)
    m.drawImage(dots, 0, 0)
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(mask, 0, 0)
    ctx.restore()
  }
  ctx.font = font
  ctx.fillStyle = ink
  ctx.fillText(text, x, y)
}

// The front: up to three discs, one for each word of the name, the first solid.
// The lower corner on the reading side stays clear for the cover lines.
function front(g, title) {
  const { W, H } = g
  const u = Math.min(W, H)
  const n = clamp(wordsIn(title).length, 1, 3)
  const at = (x, y, r, light) => makeDisc(W * (g.flip ? 1 - x : x), H * y, u * r, light && [g.flip ? -light[0] : light[0], light[1]])
  const list =
    W > H
      ? [at(0.6, 0.47, 0.4), at(0.88, 0.86, 0.33, [-0.4, -0.7]), at(0.3, 0.3, 0.2, [0.4, -0.6])]
      : [at(0.62, 0.5, 0.45), W < 600 ? at(0.98, 0.61, 0.28, [-0.4, -0.7]) : at(0.95, 0.78, 0.34, [-0.4, -0.7]), at(0.2, 0.27, 0.24, [0.4, -0.6])]
  // the third lies under the first line of the name, so it is solid too: dots would fray the letters
  list[2].tone = () => 1
  printDiscs(g, list.slice(0, n === 1 ? 2 : n))
}

// The other front: one edge of darkness, falling across the page.
function shade(g) {
  const { W, H, ink } = g
  const X = (x) => W * (g.flip ? 1 - x : x)
  screen(g, poly([X(0.18), 0], [X(1), 0], [X(1), H], [X(0.86), H]), linear(X(0.3), H * 0.5, X(0.75), H * 0.2, 0.7, 0.02), ink, [0, 0, W, H])
  solid(g, poly([X(0.36), 0], [X(0.68), 0], [X(1), H * 0.62], [X(1), H], [X(0.86), H]), ink)
}

// A single lit disc in the upper corner. The rest of the page stays plain, for the pull quote.
function lamp(g) {
  const { W, H } = g
  const u = Math.min(W, H)
  const d = makeDisc(g.flip ? W * 0.84 : W * 0.16, H * 0.1, u * 0.52, g.flip ? [-0.35, 0.5] : [0.35, 0.5], 1, 0.02)
  screen(g, d.path, d.tone, g.ink, d.box)
}

const KINDS = { discs, bars, stairs, slabs, letter, front, shade, lamp }
export const CYCLE = ['stairs', 'discs', 'bars', 'letter', 'slabs']

function speckle() {
  const c = document.createElement('canvas')
  c.width = c.height = 220
  const x = c.getContext('2d')
  const rnd = random(7)
  for (let i = 0; i < 15000; i++) {
    const dark = rnd() < 0.5
    x.globalAlpha = (0.04 + rnd() * 0.22) * (dark ? 0.6 : 1)
    x.fillStyle = dark ? '#0a0a0a' : '#f6f5f1'
    x.fillRect(Math.floor(rnd() * 220), Math.floor(rnd() * 220), 1, 1)
  }
  return c
}

// spec: { kind, title, text, reverse, flip, detail }
// lines: the boxes of the headline's lines, measured from the picture's corner
export function draw(canvas, spec, { ink, paper, grain, family, lines = [] }) {
  const W = canvas.clientWidth
  const H = canvas.clientHeight
  const ctx = canvas.getContext('2d')
  if (!W || !H || !ctx) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(W * dpr)
  canvas.height = Math.round(H * dpr)
  const [fg, bg] = spec.reverse ? [paper, ink] : [ink, paper]
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  // a continued story prints an enlargement of the same picture
  const z = spec.detail ? 1.9 : 1
  const tx = -(z - 1) * W * (spec.detail % 2 ? 0.75 : 0.25)
  const ty = -(z - 1) * H * 0.45
  ctx.translate(tx, ty)
  ctx.scale(z, z)
  const press = (x, y) => {
    const px = x * z + tx
    const py = y * z + ty
    return lines.some((r) => px > r[0] && px < r[2] && py > r[1] && py < r[3]) ? 40 : 1
  }
  const big = Math.sqrt(W * H)
  const g = { press, ctx, W, H, ink: fg, paper: bg, family, flip: spec.flip, text: spec.text, rnd: random(hash(spec.title)), cell: clamp(big / 62, 7, 17) }
  KINDS[spec.kind](g, spec.title)
  if (grain) {
    const pattern = ctx.createPattern(speckle(), 'repeat')
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = pattern
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
}

// Gives the canvas's memory back while its spread is far away.
export const wipe = (canvas) => {
  canvas.width = canvas.height = 1
}
