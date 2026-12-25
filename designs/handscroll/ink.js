// The brush. A small set of marks (wash, stroke, dabs) and two ways of putting them down:
// on a canvas, a little at a time, and as a still SVG for a page whose scripts are off.
// Marks are measured in hundredths of the paper's height, so a landscape grows with the scroll.
// Everything is worked out from a seed: the same résumé always gets the same painting.

export const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n))
export const mix = (a, b, t) => a + (b - a) * t
const smooth = (t) => t * t * (3 - 2 * t)

export function random(text) {
  let h = 1779033703
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 3432918353) ^ (h >>> 13)
  const next = () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  next.in = (a, b) => a + (b - a) * next()
  next.pick = (list) => list[Math.floor(next() * list.length)]
  return next
}

const cell = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
// smooth noise between -1 and 1
export const drift = (x) => {
  const i = Math.floor(x)
  return mix(cell(i), cell(i + 1), smooth(x - i)) * 2 - 1
}

// A curve through a few points
export function curve(points, step = 1) {
  if (points.length < 3) return line(points, step)
  const out = []
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] || p2
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step))
    for (let k = 0; k < n; k++) {
      const t = k / n
      const f = (a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t * t * t)
      out.push([f(0), f(1)])
    }
  }
  out.push(points.at(-1))
  return out
}
export function line(points, step = 1) {
  const out = []
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i], points[i + 1]]
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step))
    for (let k = 0; k < n; k++) out.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)])
  }
  out.push(points.at(-1))
  return out
}

// How hard the brush is pressed along a stroke
const PRESS = {
  even: () => 1,
  press: (t) => 0.55 + 0.45 * Math.cos(t * 5.2) ** 2 * (1 - t * 0.35) + (t < 0.08 ? 0.15 : 0), // down, lighter, down again
  flick: (t) => clamp(t * 9, 0.35, 1) * (1 - t) ** 0.8, // set down and whipped away
  leaf: (t) => Math.sin(Math.PI * clamp(t) ** 0.72) ** 0.9 + 0.06,
  lift: (t) => clamp(t * 7, 0.2, 1) * (1 - t * 0.55),
}

// ---- marks ---------------------------------------------------------------

// pts, w: full width at full pressure; tone: how dark, 0 to 1; dry: 0 wet, 1 nearly out of ink
export const stroke = (pts, w, tone = 1, { shape = 'press', dry = 0, red = false, fine = false } = {}) => ({ kind: 'stroke', pts, w, tone, shape, dry, red, fine })
export const dabs = (list, tone = 1, { red = false, fine = false } = {}) => ({ kind: 'dabs', list, tone, red, fine })
// shape: a closed outline; fade: 'down' runs out towards the bottom, 'flat' is one tone, 'up' the reverse
export const wash = (shape, tone, { fade = 'down', rim = 0.5, red = false } = {}) => ({ kind: 'wash', shape, tone, fade, rim, red })
// bare paper left in front of what is behind it
export const veil = (shape, tone = 1, fade = 'down') => ({ kind: 'veil', shape, tone, fade })

const reach = (m) => {
  const pad = m.kind === 'stroke' ? m.w : m.kind === 'wash' ? 2 : 0
  const pts = m.kind === 'dabs' ? m.list.flatMap(([x, y, r]) => [[x - r, y - r], [x + r, y + r]]) : m.pts || m.shape
  let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [x, y] of pts) {
    a = Math.min(a, x)
    b = Math.min(b, y)
    c = Math.max(c, x)
    d = Math.max(d, y)
  }
  return [a - pad, b - pad, c + pad, d + pad]
}

// A patch is one thing painted in one go: a hill, a tree, a house. Washes first, then lines, then dots.
export function patch(marks, { time = 2, wait = 0 } = {}) {
  const wet = marks.filter((m) => m.kind === 'wash' || m.kind === 'veil')
  const dark = marks.filter((m) => m.kind === 'stroke' || m.kind === 'dabs')
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const m of marks) {
    const [a, b, c, d] = reach(m)
    x0 = Math.min(x0, a)
    y0 = Math.min(y0, b)
    x1 = Math.max(x1, c)
    y1 = Math.max(y1, d)
  }
  return { x0: x0 - 1, y0: Math.max(-1, y0 - 1), x1: x1 + 1, y1: Math.min(101, y1 + 1), wet, dark, time, wait }
}
export const shift = (p, dx) => ({ ...p, dx: (p.dx || 0) + dx })

// ---- canvas --------------------------------------------------------------

const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`

// Points along a stroke in pixels, with the normal, the half width and how far along it is.
function ready(m, k, ox, oy) {
  const src = m.pts
  const n = src.length
  const out = []
  let len = 0
  for (let i = 1; i < n; i++) len += Math.hypot(src[i][0] - src[i - 1][0], src[i][1] - src[i - 1][1])
  let run = 0
  const seed = src[0][0] * 3.7 + src[0][1] * 1.9
  for (let i = 0; i < n; i++) {
    const a = src[Math.max(0, i - 1)]
    const b = src[Math.min(n - 1, i + 1)]
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    if (i) run += Math.hypot(src[i][0] - src[i - 1][0], src[i][1] - src[i - 1][1])
    const t = len ? run / len : 0
    const rough = 1 + 0.16 * drift(run * 1.3 + seed) + 0.08 * drift(run * 5 + seed)
    out.push({ x: (src[i][0] - ox) * k, y: (src[i][1] - oy) * k, nx: -(b[1] - a[1]) / d, ny: (b[0] - a[0]) / d, h: Math.max(0.3, (m.w / 2) * k * PRESS[m.shape](t) * rough), t, run })
  }
  return { pts: out, seed, len }
}

function layStroke(ctx, m, r, from, to, colour) {
  const { pts, seed } = r
  const last = pts.length - 1
  const a = Math.max(0, Math.floor(from * last))
  const b = Math.min(last, Math.ceil(to * last))
  if (b <= a) return
  const ribbon = (inner, side, tone) => {
    ctx.fillStyle = rgba(colour, tone)
    ctx.beginPath()
    for (let i = a; i <= b; i++) {
      const p = pts[i]
      ctx.lineTo(p.x + p.nx * p.h * inner, p.y + p.ny * p.h * inner)
    }
    for (let i = b; i >= a; i--) {
      const p = pts[i]
      ctx.lineTo(p.x - p.nx * p.h * side, p.y - p.ny * p.h * side)
    }
    ctx.fill()
  }
  if (!m.dry) return ribbon(1, 1, m.tone)
  // a dry brush: hairs that lose touch with the paper, more of them as the ink runs out
  const body = pts[Math.floor(last / 3)].h
  const hairs = body < 2.2 ? 1 : clamp(Math.round(body * 1.6), 4, 18)
  if (hairs === 1) {
    // too thin to show single hairs: the line breaks up along its length instead
    const { pts: all } = r
    ctx.fillStyle = rgba(colour, m.tone)
    ctx.beginPath()
    for (let i = a; i < b; i++) {
      const p = all[i]
      const q = all[i + 1]
      if (0.86 - m.dry * (0.3 + p.t * 0.6) + 0.55 * drift(p.run * 0.5 + seed) < 0) continue
      ctx.moveTo(p.x + p.nx * p.h, p.y + p.ny * p.h)
      ctx.lineTo(q.x + q.nx * q.h, q.y + q.ny * q.h)
      ctx.lineTo(q.x - q.nx * q.h, q.y - q.ny * q.h)
      ctx.lineTo(p.x - p.nx * p.h, p.y - p.ny * p.h)
    }
    return ctx.fill()
  }
  for (let j = 0; j < hairs; j++) {
    const o = (j / (hairs - 1)) * 2 - 1
    let open = false
    ctx.beginPath()
    for (let i = a; i <= b; i++) {
      const p = pts[i]
      const ink = 0.72 - m.dry * (0.35 + p.t * 0.75) - Math.abs(o) * 0.22 + 0.62 * drift(p.run * 0.55 + j * 17.3 + seed) + 0.3 * drift(p.run * 2.6 + j * 5.1)
      const on = ink > 0
      const x = p.x + p.nx * p.h * o
      const y = p.y + p.ny * p.h * o
      if (on && open) ctx.lineTo(x, y)
      else if (on) ctx.moveTo(x, y)
      open = on
    }
    ctx.strokeStyle = rgba(colour, m.tone * (0.75 + 0.25 * cell(j + seed)))
    ctx.lineWidth = Math.max(0.6, ((body * 2) / hairs) * 1.35)
    ctx.stroke()
  }
}

function layDabs(ctx, m, k, ox, oy, from, to, colour) {
  const a = Math.floor(from * m.list.length)
  const b = Math.floor(to * m.list.length + 1e-6)
  ctx.fillStyle = rgba(colour, m.tone)
  for (let i = a; i < b; i++) {
    const [x, y, r, turn = 0, flat = 0.6] = m.list[i]
    ctx.beginPath()
    ctx.ellipse((x - ox) * k, (y - oy) * k, Math.max(0.5, r * k), Math.max(0.4, r * k * flat), turn, 0, 7)
    ctx.fill()
  }
}

function trace(ctx, shape, k, ox, oy, loose, seed) {
  ctx.beginPath()
  shape.forEach(([x, y], i) => {
    const dx = loose * drift(i * 0.31 + seed) + loose * 0.5 * drift(i * 1.7 + seed * 2)
    const dy = loose * drift(i * 0.31 + seed + 50) + loose * 0.5 * drift(i * 1.7 + seed * 3)
    ctx.lineTo((x + dx - ox) * k, (y + dy - oy) * k)
  })
  ctx.closePath()
}
const span = (shape) => {
  let a = Infinity
  let b = -Infinity
  for (const [, y] of shape) {
    a = Math.min(a, y)
    b = Math.max(b, y)
  }
  return [a, b]
}
const blank = (w, h) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
const STOPS = { down: [[0, 1], [0.3, 0.7], [0.62, 0.26], [0.85, 0.06], [1, 0]], up: [[0, 0], [0.4, 0.25], [1, 1]], flat: [[0, 1], [1, 0.85]] }

// Several loose sheets of thin colour on top of each other, as water carries it: soft inside, uneven at the rim.
function layWash(ctx, m, k, ox, oy, colours) {
  const colour = m.kind === 'veil' ? colours.paper : m.red ? colours.seal : colours.ink
  const [top, bottom] = span(m.shape)
  const run = (target, tint, alpha, y = oy) => {
    const g = target.createLinearGradient(0, (top - y) * k, 0, (bottom - y) * k)
    for (const [at, a] of STOPS[m.fade]) g.addColorStop(at, rgba(tint, a * alpha))
    return g
  }
  if (m.kind === 'veil') {
    ctx.fillStyle = run(ctx, colour, m.tone)
    trace(ctx, m.shape, k, ox, oy, 0, 0)
    return ctx.fill()
  }
  const sheets = 9
  const each = 1 - (1 - m.tone) ** (1 / sheets)
  // laid on a sheet of its own first, so that running out towards the bottom stays smooth
  const xs = m.shape.map((p) => p[0])
  const [ax, ay] = [Math.min(...xs) - 4, top - 4]
  const own = blank(Math.ceil((Math.max(...xs) + 4 - ax) * k), Math.ceil((bottom + 4 - ay) * k))
  const c = own.getContext('2d')
  c.fillStyle = rgba(colour, each)
  const loose = Math.min(2.6, (bottom - top) * 0.07)
  for (let i = 0; i < sheets; i++) {
    trace(c, m.shape, k, ax, ay, loose * (0.25 + i / sheets), i * 9.7 + m.shape[0][0])
    c.fill()
  }
  if (m.rim) {
    // colour settles at the edge as it dries
    c.strokeStyle = rgba(colour, m.tone * 0.5 * m.rim)
    c.lineWidth = Math.max(0.7, 0.32 * k)
    trace(c, m.shape, k, ax, ay, loose * 0.3, m.shape[0][0])
    c.stroke()
  }
  c.globalCompositeOperation = 'destination-in'
  c.fillStyle = run(c, [0, 0, 0], 1, ay)
  c.fillRect(0, 0, own.width, own.height)
  ctx.drawImage(own, (ax - ox) * k, (ay - oy) * k)
}

// The tooth of the paper: tiny specks where the wash did not take.
let tooth
function grain() {
  if (tooth) return tooth
  tooth = blank(256, 256)
  const c = tooth.getContext('2d')
  const px = c.createImageData(256, 256)
  const r = random('tooth')
  for (let i = 0; i < 256 * 256; i++) px.data[i * 4 + 3] = r() ** 4 * 130
  c.putImageData(px, 0, 0)
  return tooth
}

// Paints one patch on its own canvas, up to a point in time. Lines are only ever added to;
// a wash is laid down dark, spreads, and dries lighter.
export function painter(canvas, p, k, colours) {
  const ctx = canvas.getContext('2d')
  const w = Math.max(1, Math.ceil((p.x1 - p.x0) * k))
  const h = Math.max(1, Math.ceil((p.y1 - p.y0) * k))
  canvas.width = w
  canvas.height = h
  ctx.lineJoin = 'round'
  const washes = p.wet.some((m) => m.kind === 'wash')
  const soak = p.wet.length ? (washes ? 0.42 : 0.12) : 0 // the share of the time that belongs to the washes
  const lengths = p.dark.map((m) => (m.kind === 'dabs' ? 2 + m.list.length * 0.5 : 2 + m.pts.length))
  const total = lengths.reduce((a, b) => a + b, 0) || 1
  let sum = 0
  const plan = p.dark.map((m, i) => {
    const from = sum / total
    sum += lengths[i]
    return { m, from, to: sum / total, done: 0, r: null }
  })
  let sheet = null
  let bare = null
  const soakUp = () => {
    bare = blank(w, h)
    sheet = blank(w, h)
    const a = bare.getContext('2d')
    const b = sheet.getContext('2d')
    for (const m of p.wet) layWash(m.kind === 'veil' ? a : b, m, k, p.x0, p.y0, colours)
    b.globalCompositeOperation = 'destination-out'
    b.fillStyle = b.createPattern(grain(), 'repeat')
    b.fillRect(0, 0, w, h)
  }
  let dried = !p.wet.length
  const wet = (t) => {
    if (!sheet) soakUp()
    ctx.clearRect(0, 0, w, h)
    if (t < 1) {
      // spreading from where the brush first touched
      ctx.save()
      ctx.globalAlpha = clamp(t * 3)
      ctx.drawImage(sheet, 0, 0)
      ctx.globalAlpha = clamp(1 - t * 1.4) * 0.5
      ctx.drawImage(sheet, 0, 0)
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'destination-in'
      const edge = smooth(clamp(t * 1.5)) * 1.3
      const g = ctx.createLinearGradient(0, h * 0.2, w, h * 0.5)
      g.addColorStop(clamp(edge - 0.3), 'rgba(0,0,0,1)')
      g.addColorStop(clamp(edge), 'rgba(0,0,0,0)')
      ctx.fillStyle = edge >= 1.3 ? '#000' : g
      ctx.fillRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'destination-over'
      ctx.globalAlpha = clamp(t * 2)
      ctx.drawImage(bare, 0, 0)
      ctx.restore()
      return
    }
    ctx.drawImage(bare, 0, 0)
    ctx.drawImage(sheet, 0, 0)
    bare = sheet = null
    dried = true
  }
  return (time) => {
    const t = clamp(time)
    if (!dried) {
      wet(soak ? clamp(t / soak) : 1)
      if (!dried) return
    }
    const u = clamp((t - soak) / (1 - soak))
    for (const s of plan) {
      if (s.done >= 1 || u <= s.from) continue
      const to = clamp((u - s.from) / (s.to - s.from))
      const colour = s.m.red ? colours.seal : colours.ink
      if (s.m.kind === 'dabs') layDabs(ctx, s.m, k, p.x0, p.y0, s.done, to, colour)
      else {
        s.r = s.r || ready(s.m, k, p.x0, p.y0)
        layStroke(ctx, s.m, s.r, s.done, to, colour)
      }
      s.done = to
      if (to >= 1) s.r = null
    }
  }
}

// ---- SVG, for a page without scripts ---------------------------------------

const f = (n) => Math.round(n * 10) / 10
const thin = (pts, every) => pts.filter((_, i) => i % every === 0 || i === pts.length - 1)
const outline = (m) => {
  const { pts } = ready({ ...m, pts: thin(m.pts, m.pts.length > 14 ? 4 : 2) }, 1, 0, 0)
  const a = pts.map((p) => `${f(p.x + p.nx * p.h)} ${f(p.y + p.ny * p.h)}`)
  const b = pts.map((p) => `${f(p.x - p.nx * p.h)} ${f(p.y - p.ny * p.h)}`).reverse()
  return `M${[...a, ...b].join('L')}Z`
}

// Returns [{ d, tone, colour, fade }], near enough to what the canvas shows. Fine marks are left out.
export function still(patches) {
  const out = []
  for (const p of patches) {
    const move = (pts) => (p.dx ? pts.map(([x, y]) => [x + p.dx, y]) : pts)
    for (const m of p.wet) out.push({ d: `M${thin(move(m.shape), 3).map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`, tone: m.tone, colour: m.kind === 'veil' ? 'paper' : m.red ? 'seal' : 'ink', fade: m.fade })
    const byTone = new Map()
    for (const m of p.dark) {
      if (m.fine) continue
      const key = `${m.red ? 'seal' : 'ink'} ${f(m.tone * (m.dry ? 0.7 : 1))}`
      const d = m.kind === 'dabs' ? move(m.list).map(([x, y], i) => { const r = m.list[i][2]; return `M${f(x - r)} ${f(y)}a${f(r)} ${f(r * 0.6)} 0 1 0 ${f(r * 2)} 0a${f(r)} ${f(r * 0.6)} 0 1 0 ${f(-r * 2)} 0` }).join('') : outline({ ...m, pts: move(m.pts) })
      byTone.set(key, (byTone.get(key) || '') + d)
    }
    for (const [key, d] of byTone) out.push({ d, colour: key.split(' ')[0], tone: Number(key.split(' ')[1]) })
  }
  return out
}
