// The paintbox: everything the backdrops and the small painted pictures are made of.
// A picture is a list of { d, fill } and { d, stroke, w } strokes on a 1600 by 900 sheet. The same seed always
// paints the same picture, on the server and in the browser.

export const W = 1600
export const H = 900
const FLOOR = H + 60

export function dice(seed) {
  let a = 2166136261
  for (const ch of String(seed)) a = Math.imul(a ^ ch.codePointAt(0), 16777619)
  const next = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  next.of = (lo, hi) => lo + (hi - lo) * next()
  next.pick = (list) => list[Math.floor(next() * list.length)]
  return next
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const mix = (a, b, t) => {
  const x = rgb(a)
  const y = rgb(b)
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
}

const n = Math.round
const P = (x, y) => `${n(x)} ${n(y)}`
const poly = (pts) => 'M' + pts.map(([x, y]) => P(x, y)).join('L') + 'Z'
const line = (pts) => 'M' + pts.map(([x, y]) => P(x, y)).join('L')
const oval = (x, y, rx, ry = rx) => `M${P(x - rx, y)}a${n(rx)} ${n(ry)} 0 1 0 ${n(2 * rx)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-2 * rx)} 0Z`

// One layer of paint. Strokes of one colour laid one after another become a single path.
export function sheet() {
  const marks = []
  const lay = (style, d) => {
    const key = `${style.fill || ''}|${style.stroke || ''}|${style.w || ''}|${style.o || ''}`
    const last = marks[marks.length - 1]
    if (last && last.key === key) last.d += d
    else marks.push({ ...style, key, d })
  }
  return {
    marks,
    fill: (color, d, o) => lay({ fill: color, o }, d),
    line: (color, w, d, o) => lay({ stroke: color, w, o }, d),
  }
}

// ---- land ----------------------------------------------------------------------------------

// The skyline of a range of hills: a height for every x. Both ends run down to the floor, so that a layer that
// travels in from the side arrives as land and not as a cut edge.
export function skyline(r, base, amp, { waves = 3, sharp = 0, lift = () => 0 } = {}) {
  const parts = Array.from({ length: waves + 2 }, (_, i) => [((i + 1) * r.of(0.8, 1.25) * Math.PI * 2) / W, r.of(0, 6.28), 1 / (i + 1.1)])
  const total = parts.reduce((t, p) => t + p[2], 0)
  return (x) => {
    let v = 0
    for (const [f, p, a] of parts) {
      const wave = Math.sin(x * f + p)
      v += a * (sharp ? wave * (1 - sharp) + (1 - 2 * Math.abs(wave)) * sharp : wave)
    }
    const end = Math.max(0, 70 - x, x - (W - 70)) / 70
    return base - (amp * v) / total - lift(x) + end * end * 420
  }
}

// a rounded rise in the ground, for a town or a mill to stand on
export const rise = (cx, width, height) => (x) => height * Math.exp(-(((x - cx) / width) ** 2))

export const landform = (f, step = 16) => {
  const pts = []
  for (let x = 0; x <= W; x += step) pts.push([x, f(x)])
  return `M0 ${FLOOR}L` + pts.map(([x, y]) => P(x, y)).join('L') + `L${W} ${FLOOR}Z`
}

const slope = (f, x) => (f(x + 6) - f(x - 6)) / 12

// Short strokes laid along the fall of the ground, as a brush would.
export function dabs(s, r, f, color, { count = 120, from = 0, to = 130, len = [14, 46], w = 3, o = 0.5, x0 = 40, x1 = W - 40 } = {}) {
  let d = ''
  for (let i = 0; i < count; i++) {
    const x = r.of(x0, x1)
    const y = f(x) + from + (to - from) * r() ** 1.6
    const l = r.of(...len)
    const k = slope(f, x) * 0.8
    d += `M${P(x, y)}q${n(l / 2)} ${n((k * l) / 2 - r.of(2, 7))} ${n(l)} ${n(k * l)}`
  }
  s.line(color, w, d, o)
}

// Gold heightening: runs of fine strokes down the lit side of a ridge. `sun` is where the light stands.
export function gild(s, r, f, color, { sun = 800, runs = 14, w = 1.3, o = 0.75, drop = [8, 30], x0 = 80, x1 = W - 80 } = {}) {
  let d = ''
  for (let i = 0; i < runs; i++) {
    let x = r.of(x0, x1)
    const lit = Math.sign(sun - x) || 1
    const count = 6 + n(r() * 16)
    const deep = r.of(...drop)
    for (let j = 0; j < count; j++) {
      const l = deep * Math.sin(((j + 0.6) / count) * Math.PI) * r.of(0.75, 1.1)
      const y = f(x) + 3
      d += `M${P(x, y)}q${n(-lit * l * 0.12)} ${n(l * 0.5)} ${n(-lit * l * 0.5)} ${n(l)}`
      x += r.of(5, 8)
    }
  }
  s.line(color, w, d, o)
}

// A strip of ground between two depths below the skyline: a field, a terrace, a stretch of road.
export function strip(f, xa, xb, ta, tb, lean = 0) {
  const top = []
  const low = []
  for (let i = 0; i <= 8; i++) {
    const x = xa + ((xb - xa) * i) / 8
    top.push([x, f(x) + ta])
    low.push([x + lean, f(x + lean) + tb])
  }
  return poly([...top, ...low.reverse()])
}

// A road that comes over a ridge and winds down it, widening as it nears.
export function road(f, x, { reach = 260, swing = 90, wide = 46, turns = 1.4, side = 1 } = {}) {
  const left = []
  const right = []
  for (let i = 0; i <= 26; i++) {
    const t = i / 26
    const cx = x + side * swing * Math.sin(t * Math.PI * turns) * (0.35 + t)
    const half = 2 + (wide / 2) * t ** 1.5
    const y = f(x) + 1 + reach * t ** 1.35
    left.push([cx - half, y])
    right.push([cx + half, y])
  }
  return poly([...left, ...right.reverse()])
}

// Snow, or light, on the upper part of a peak.
export function caps(s, r, f, color, { above, o = 0.85, depth = 70 }) {
  let d = ''
  let run = []
  const close = () => {
    if (run.length > 3) {
      const low = [...run].reverse().map(([x, y], i) => [x, y + (above - y) * 0.5 * (i % 2 ? 1.1 : 0.45) + r.of(0, depth * 0.12)])
      d += poly([...run, ...low])
    }
    run = []
  }
  for (let x = 70; x <= W - 70; x += 9) {
    const y = f(x)
    if (y < above) run.push([x, y])
    else close()
  }
  close()
  if (d) s.fill(color, d, o)
}

// ---- growing things ------------------------------------------------------------------------

export function crown(r, x, y, rx, ry, lumps = 9) {
  const spots = Array.from({ length: lumps }, () => 1 + r.of(-0.06, 0.06))
  let d = ''
  for (let i = 0; i <= lumps; i++) {
    const a = (i / lumps) * Math.PI * 2 + 0.3
    const k = spots[i % lumps]
    const to = P(x + rx * k * Math.cos(a), y + ry * k * Math.sin(a))
    const m = a - Math.PI / lumps
    d += i ? `Q${P(x + rx * 1.34 * Math.cos(m), y + ry * 1.34 * Math.sin(m))} ${to}` : `M${to}`
  }
  return d + 'Z'
}

// `lit` is -1 when the light comes from the left, 1 from the right.
export function tree(s, r, x, y, h, c, { lit = 1, slim = 1, leaf = 26 } = {}) {
  const rx = h * 0.34 * slim
  const ry = h * 0.4
  const cy = y - h * 0.62
  s.fill(c.trunk, poly([[x - h * 0.035, y + 3], [x - h * 0.02, cy], [x + h * 0.02, cy], [x + h * 0.045, y + 3]]))
  s.fill(c.dark, crown(r, x, cy, rx, ry))
  s.fill(c.mid, crown(r, x + lit * rx * 0.18, cy - ry * 0.14, rx * 0.72, ry * 0.72, 7))
  let gold = ''
  let light = ''
  for (let i = 0; i < leaf; i++) {
    const a = r.of(-2.7, -0.2)
    const k = Math.sqrt(r()) * 0.95
    const px = x + lit * rx * 0.2 + Math.cos(a) * rx * k
    const py = cy + Math.sin(a) * ry * k * 0.95 + ry * 0.12
    const l = h * r.of(0.03, 0.06)
    const mark = `M${P(px, py)}q${n(lit * l * 0.6)} ${n(-l * 0.5)} ${n(lit * l * 1.3)} ${n(l * 0.35)}`
    if (i % 3) light += mark
    else gold += mark
  }
  s.line(c.light, Math.max(1.4, h * 0.018), light, 0.8)
  s.line(c.gold, Math.max(1, h * 0.011), gold, 0.95)
}

export function poplar(s, r, x, y, h, c, lit = 1) {
  const w = h * 0.13
  s.fill(c.trunk, poly([[x - 2, y + 3], [x - 1, y - h * 0.3], [x + 2, y - h * 0.3], [x + 3, y + 3]]))
  s.fill(c.dark, `M${P(x, y - h)}C${P(x + w * 1.1, y - h * 0.7)} ${P(x + w * 1.3, y - h * 0.2)} ${P(x, y - h * 0.08)}C${P(x - w * 1.3, y - h * 0.2)} ${P(x - w * 1.1, y - h * 0.7)} ${P(x, y - h)}Z`)
  let light = ''
  let gold = ''
  for (let i = 0; i < 12; i++) {
    const t = r.of(0.18, 0.88)
    const px = x + lit * w * r.of(0, 0.62) * Math.sin(t * Math.PI)
    const m = `M${P(px, y - h * t)}q${n(lit * 3)} ${n(-h * 0.03)} ${n(lit * 1)} ${n(-h * 0.07)}`
    if (i % 3) light += m
    else gold += m
  }
  s.line(c.mid, Math.max(1.6, h * 0.018), light, 0.9)
  s.line(c.gold, 1.2, gold, 0.9)
}

export function pine(s, r, x, y, h, c, lit = 1) {
  const tiers = 6
  const w = h * 0.24
  const right = []
  const left = []
  for (let i = 0; i < tiers; i++) {
    const t = (i + 1) / tiers
    const yy = y - h * 0.08 - h * 0.92 * (1 - t)
    const ww = w * (0.24 + 0.76 * t) * r.of(0.88, 1.1)
    right.push([x + ww, yy + h * 0.035], [x + ww * 0.45, yy - h * 0.012])
    left.push([x - ww * r.of(0.88, 1.08), yy + h * 0.035], [x - ww * 0.45, yy - h * 0.012])
  }
  s.fill(c.trunk, poly([[x - h * 0.018, y + 4], [x - h * 0.012, y - h * 0.2], [x + h * 0.012, y - h * 0.2], [x + h * 0.022, y + 4]]))
  s.fill(c.dark, poly([[x, y - h], ...right, ...left.reverse()]))
  let light = ''
  let gold = ''
  for (let i = 0; i < 15; i++) {
    const t = r.of(0.14, 0.96)
    const px = x + lit * w * t * r.of(0.05, 0.6)
    const py = y - h * 0.06 - h * 0.92 * (1 - t)
    const m = `M${P(px, py)}q${n(lit * h * 0.02)} ${n(h * 0.008)} ${n(lit * h * 0.045)} ${n(h * 0.03)}`
    if (i % 4) light += m
    else gold += m
  }
  s.line(c.mid, Math.max(1.4, h * 0.014), light, 0.9)
  s.line(c.gold, Math.max(1, h * 0.007), gold, 0.9)
}

export const leaf = (x, y, len, a, fat = 0.24) => {
  const c = Math.cos(a)
  const q = Math.sin(a)
  const at = (u, v) => P(x + u * c - v * q, y + u * q + v * c)
  return `M${P(x, y)}Q${at(len * 0.45, -len * fat)} ${at(len, 0)}Q${at(len * 0.45, len * fat)} ${P(x, y)}Z`
}

// A bent stem with leaves down both sides: fern, ear of corn or twig, by its numbers.
export function frond(s, r, x, y, len, a, bend, c, { pairs = 9, leafLen = 0.26, fat = 0.2, open = 1, w = 3, gold = true } = {}) {
  const pts = []
  let px = x
  let py = y
  let ang = a
  const step = len / 14
  for (let i = 0; i <= 14; i++) {
    pts.push([px, py, ang])
    ang += bend / 14
    px += Math.cos(ang) * step
    py += Math.sin(ang) * step
  }
  s.line(c.dark, w, line(pts))
  let da = ''
  let li = ''
  let go = ''
  for (let i = 0; i < pairs; i++) {
    const t = 0.2 + (0.8 * i) / pairs
    const [qx, qy, qa] = pts[Math.min(14, n(t * 14))]
    const l = len * leafLen * (1 - t * 0.62) * r.of(0.85, 1.1)
    da += leaf(qx, qy, l, qa - open * 0.95, fat)
    li += leaf(qx, qy, l, qa + open * 0.95, fat)
    if (gold && i % 2) go += `M${P(qx, qy)}l${P(Math.cos(qa + open * 0.95) * l * 0.8, Math.sin(qa + open * 0.95) * l * 0.8)}`
  }
  s.fill(c.dark, da)
  s.fill(c.mid, li)
  if (go) s.line(c.gold, 1.2, go, 0.8)
}

export function grass(s, r, x0, x1, y, tall, c, count = 60) {
  let a = ''
  let b = ''
  let g = ''
  for (let i = 0; i < count; i++) {
    const x = r.of(x0, x1)
    const h = tall(x) * r.of(0.45, 1)
    const k = r.of(-0.32, 0.32) * h
    const d = `M${P(x - 4, y)}Q${P(x - 1, y - h * 0.6)} ${P(x + k, y - h)}Q${P(x + 5, y - h * 0.5)} ${P(x + 5, y)}Z`
    if (i % 3 === 0) b += d
    else a += d
    if (i % 6 === 0) g += `M${P(x + 2, y - h * 0.1)}Q${P(x + 2, y - h * 0.6)} ${P(x + k, y - h)}`
  }
  s.fill(c.dark, a)
  s.fill(c.mid, b)
  s.line(c.gold, 1.2, g, 0.8)
}

export function flower(s, x, y, size, color, heart) {
  let d = ''
  for (let i = 0; i < 5; i++) d += leaf(x, y, size, -Math.PI / 2 + (i * Math.PI * 2) / 5, 0.62)
  s.fill(color, d)
  s.fill(heart, oval(x, y, Math.max(2, size * 0.24)))
}

// ---- built things --------------------------------------------------------------------------

// c: { wall, shade, roof, roofShade, dark, glow, gold }
export function tower(s, x, y, w, h, c, { roof = 1, lit = 1, windows = 2, flag = false, teeth = false } = {}) {
  const l = x - w / 2
  const q = x + w / 2
  s.fill(c.wall, poly([[l - w * 0.05, y + 30], [l, y - h], [q, y - h], [q + w * 0.05, y + 30]]))
  const e = lit > 0 ? l : q
  s.fill(c.shade, poly([[e - lit * w * 0.05, y + 30], [e, y - h], [e + lit * w * 0.38, y - h], [e + lit * w * 0.33, y + 30]]))
  const over = w * 0.14
  if (teeth || !roof) {
    s.fill(c.wall, poly([[l - over, y - h], [l - over, y - h - w * 0.22], [q + over, y - h - w * 0.22], [q + over, y - h]]))
    let t = ''
    const unit = (w + over * 2) / 7
    for (let i = 0; i < 4; i++) t += poly([[l - over + i * 2 * unit, y - h - w * 0.2], [l - over + i * 2 * unit, y - h - w * 0.4], [l - over + (i * 2 + 1) * unit, y - h - w * 0.4], [l - over + (i * 2 + 1) * unit, y - h - w * 0.2]])
    s.fill(c.wall, t)
    s.line(c.gold, 1.4, `M${P(l - over, y - h)}L${P(q + over, y - h)}`, 0.9)
  }
  const top = y - h - (teeth ? w * 0.22 : 0)
  if (roof) {
    const rh = w * 1.35 * roof
    const rw = teeth ? w * 0.42 : w / 2 + over
    s.fill(c.roof, `M${P(x, top - rh)}Q${P(x + rw * 0.35, top - rh * 0.4)} ${P(x + rw, top + 2)}L${P(x - rw, top + 2)}Q${P(x - rw * 0.35, top - rh * 0.4)} ${P(x, top - rh)}Z`)
    s.fill(c.roofShade, `M${P(x, top - rh)}Q${P(x - lit * rw * 0.35, top - rh * 0.4)} ${P(x - lit * rw, top + 2)}L${P(x - lit * rw * 0.15, top + 2)}Z`)
    let g = ''
    for (let i = 1; i < 5; i++) g += `M${P(x + lit * rw * 0.03 * i, top - rh * 0.72)}L${P(x + lit * rw * 0.2 * i, top)}`
    s.line(c.gold, 1.2, g, 0.9)
    if (flag) {
      s.line(c.gold, 2, `M${P(x, top - rh + 2)}L${P(x, top - rh - w * 0.85)}`)
      s.fill(c.flag || c.roof, `M${P(x, top - rh - w * 0.85)}q${n(lit * w * 0.4)} ${n(-w * 0.12)} ${n(lit * w * 0.95)} ${n(w * 0.14)}q${n(-lit * w * 0.5)} ${n(w * 0.02)} ${n(-lit * w * 0.95)} ${n(w * 0.26)}Z`)
    }
  }
  let win = ''
  for (let i = 0; i < windows; i++) {
    const wy = y - h + (h * (i + 0.55)) / (windows + 0.4)
    const wx = x + lit * w * (i % 2 ? 0.2 : 0.08)
    const u = Math.max(2, w * 0.08)
    win += `M${P(wx - u, wy + u * 3)}L${P(wx - u, wy)}Q${P(wx, wy - u * 2)} ${P(wx + u, wy)}L${P(wx + u, wy + u * 3)}Z`
  }
  if (win) s.fill(c.glow || c.dark, win)
}

export function wall(s, x0, x1, y0, y1, h, c) {
  const at = (x) => y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
  s.fill(c.wall, poly([[x0, y0 + 40], [x0, y0 - h], [x1, y1 - h], [x1, y1 + 40]]))
  let t = ''
  const count = Math.max(3, n(Math.abs(x1 - x0) / 15))
  for (let i = 0; i < count; i++) {
    const a = x0 + ((x1 - x0) * i) / count
    const b = a + ((x1 - x0) / count) * 0.55
    t += poly([[a, at(a) - h + 1], [a, at(a) - h - 7], [b, at(b) - h - 7], [b, at(b) - h + 1]])
  }
  s.fill(c.wall, t)
  s.line(c.gold, 1.3, `M${P(x0, y0 - h + 6)}L${P(x1, y1 - h + 6)}`, 0.8)
  let m = ''
  for (let i = 0; i < count * 2; i++) {
    const a = x0 + ((x1 - x0) * (i + (i % 3) * 0.2)) / (count * 2)
    m += `M${P(a, at(a) - h * (0.2 + 0.5 * ((i * 7) % 5) * 0.2))}l${n(9)} 0`
  }
  s.line(c.shade, 1.6, m, 0.7)
}

export function house(s, x, y, w, c, { side = 1, chimney = false } = {}) {
  const h = w * 0.52
  const g = w * 0.42
  const d = w * 0.85 * side
  const l = x - (w * 0.3) * side
  const q = x + (w * 0.3) * side
  const ridge = [x, y - h - g]
  if (chimney) s.fill(c.shade, poly([[x + d * 0.5, y - h - g * 0.7], [x + d * 0.5, y - h - g * 1.4], [x + d * 0.66, y - h - g * 1.4], [x + d * 0.66, y - h - g * 0.7]]))
  s.fill(c.shade, poly([[q, y + 8], [q, y - h], [q + d, y - h], [q + d, y + 8]]))
  s.fill(c.wall, poly([[l, y + 8], [l, y - h], ridge, [q, y - h], [q, y + 8]]))
  s.fill(c.roof, poly([ridge, [x + d * 0.97, ridge[1]], [q + d + 5 * side, y - h + 4], [q + 4 * side, y - h + 4]]))
  let t = ''
  for (let i = 1; i < 7; i++) t += `M${P(x + (d * i) / 7, ridge[1] + 2)}L${P(q + (d * i) / 7 + 3 * side, y - h + 2)}`
  s.line(c.roofShade, 1.6, t, 0.8)
  s.line(c.gold, 1.6, `M${P(l - 3 * side, y - h + 4)}L${P(...ridge)}L${P(x + d * 0.97, ridge[1])}`, 0.95)
  const u = w * 0.06
  s.fill(c.glow || c.dark, poly([[x - u, y - h * 0.62], [x - u, y - h * 1.02], [x + u, y - h * 1.02], [x + u, y - h * 0.62]]) + poly([[q + d * 0.3, y - h * 0.35], [q + d * 0.3, y - h * 0.72], [q + d * 0.46, y - h * 0.72], [q + d * 0.46, y - h * 0.35]]) + poly([[q + d * 0.62, y - h * 0.35], [q + d * 0.62, y - h * 0.72], [q + d * 0.78, y - h * 0.72], [q + d * 0.78, y - h * 0.35]]))
}

export function mill(s, x, y, h, c, turn = 0.35) {
  const w = h * 0.34
  s.fill(c.wall, poly([[x - w * 0.55, y + 20], [x - w * 0.34, y - h * 0.72], [x + w * 0.34, y - h * 0.72], [x + w * 0.55, y + 20]]))
  s.fill(c.shade, poly([[x - w * 0.55, y + 20], [x - w * 0.34, y - h * 0.72], [x - w * 0.08, y - h * 0.72], [x - w * 0.16, y + 20]]))
  s.fill(c.roof, `M${P(x - w * 0.44, y - h * 0.7)}Q${P(x - w * 0.36, y - h * 0.98)} ${P(x, y - h)}Q${P(x + w * 0.36, y - h * 0.98)} ${P(x + w * 0.44, y - h * 0.7)}Z`)
  s.line(c.gold, 1.8, `M${P(x - w * 0.44, y - h * 0.7)}L${P(x + w * 0.44, y - h * 0.7)}`)
  s.fill(c.glow || c.dark, poly([[x - 5, y - h * 0.44], [x - 5, y - h * 0.52], [x + 5, y - h * 0.52], [x + 5, y - h * 0.44]]) + `M${P(x - 9, y + 16)}L${P(x - 9, y - h * 0.08)}Q${P(x, y - h * 0.18)} ${P(x + 9, y - h * 0.08)}L${P(x + 9, y + 16)}Z`)
  const cy = y - h * 0.8
  const L = h * 0.62
  let cloth = ''
  let spar = ''
  for (let i = 0; i < 4; i++) {
    const a = turn + (i * Math.PI) / 2
    const at = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, cy + Math.sin(a) * u + Math.cos(a) * v]
    cloth += poly([at(L * 0.2, 0), at(L, 0), at(L, L * 0.2), at(L * 0.2, L * 0.17)])
    spar += line([at(0, 0), at(L * 1.03, 0)])
    for (let j = 0; j < 6; j++) spar += line([at(L * (0.2 + j * 0.16), 0), at(L * (0.2 + j * 0.16), L * 0.185)])
    spar += line([at(L * 0.2, L * 0.17), at(L, L * 0.2)])
  }
  s.fill(c.cloth, cloth, 0.92)
  s.line(c.dark, 2, spar)
  s.fill(c.gold, oval(x, cy, h * 0.03))
}

export function arches(s, x0, x1, deck, feet, count, c, { thick = 16, lit = 1 } = {}) {
  const span = (x1 - x0) / count
  const pier = span * 0.17
  const floor = Math.max(feet(x0), feet(x1), feet((x0 + x1) / 2)) + 40
  // one outline: along the deck, down the far end, then up and over each arch on the way back
  let body = `M${P(x0 - 30, deck)}L${P(x1 + 30, deck)}L${P(x1 + 30, floor)}`
  let inner = ''
  for (let i = count - 1; i >= 0; i--) {
    const a = x0 + i * span + pier / 2
    const b = a + span - pier
    const spring = deck + thick + (b - a) * 0.52
    body += `L${P(b, floor)}L${P(b, spring)}Q${P(b, deck + thick)} ${P((a + b) / 2, deck + thick)}Q${P(a, deck + thick)} ${P(a, spring)}L${P(a, floor)}`
    const e = lit > 0 ? a : b
    inner += poly([[e, floor], [e, spring], [e + lit * 7, spring - (b - a) * 0.24], [e + lit * 7, floor]])
  }
  s.fill(c.wall, `${body}L${P(x0 - 30, floor)}Z`)
  s.fill(c.shade, inner)
  s.line(c.gold, 2, `M${P(x0 - 30, deck + 1)}L${P(x1 + 30, deck + 1)}`)
  let m = ''
  for (let i = 0; i < count * 3; i++) m += `M${P(x0 + ((x1 - x0) * i) / (count * 3), deck + 9)}l10 0`
  s.line(c.shade, 1.8, m, 0.8)
}

export function boat(s, x, y, w, c, lit = 1) {
  const h = w * 0.95
  s.line(c.dark, Math.max(2, w * 0.03), `M${P(x, y)}L${P(x, y - h)}`)
  s.fill(c.cloth, `M${P(x + 2, y - h * 0.94)}Q${P(x + lit * w * 0.58, y - h * 0.6)} ${P(x + lit * w * 0.44, y - h * 0.18)}L${P(x + 2, y - h * 0.18)}Z`)
  s.fill(c.clothShade, `M${P(x - lit * 3, y - h * 0.8)}Q${P(x - lit * w * 0.3, y - h * 0.45)} ${P(x - lit * w * 0.32, y - h * 0.2)}L${P(x - lit * 3, y - h * 0.2)}Z`)
  s.fill(c.dark, `M${P(x - w * 0.52, y - h * 0.12)}Q${P(x, y - h * 0.02)} ${P(x + w * 0.56, y - h * 0.15)}Q${P(x + w * 0.4, y + h * 0.14)} ${P(x, y + h * 0.14)}Q${P(x - w * 0.4, y + h * 0.14)} ${P(x - w * 0.52, y - h * 0.12)}Z`)
  s.line(c.gold, 1.6, `M${P(x - w * 0.5, y - h * 0.08)}Q${P(x, y + h * 0.02)} ${P(x + w * 0.54, y - h * 0.11)}`)
}

// A bird on the wing carrying a folded letter.
export function courier(s, x, y, w, c, dir = 1) {
  const p = (u, v) => P(x + dir * u * w, y + v * w)
  s.fill(c.body, `M${p(-0.5, 0.1)}Q${p(-0.1, -0.08)} ${p(0.3, -0.06)}Q${p(0.42, -0.14)} ${p(0.5, -0.04)}L${p(0.6, 0)}L${p(0.48, 0.04)}Q${p(0.2, 0.2)} ${p(-0.2, 0.12)}L${p(-0.62, 0.2)}Z`)
  s.fill(c.wing, `M${p(0.22, -0.02)}Q${p(0.1, -0.5)} ${p(-0.42, -0.66)}Q${p(-0.34, -0.3)} ${p(-0.16, 0.05)}Z`)
  s.fill(c.body, `M${p(0.2, 0)}Q${p(0.36, -0.44)} ${p(0.1, -0.72)}Q${p(-0.06, -0.34)} ${p(-0.02, 0.03)}Z`)
  s.line(c.gold, 1.4, `M${p(0.1, -0.1)}Q${p(0, -0.4)} ${p(-0.32, -0.56)}M${p(0.02, -0.04)}Q${p(-0.08, -0.28)} ${p(-0.3, -0.42)}`)
  s.fill(c.letter, `M${p(0.5, 0.02)}L${p(0.78, 0.06)}L${p(0.75, 0.24)}L${p(0.47, 0.2)}Z`)
  s.line(c.seal, 1.6, `M${p(0.5, 0.03)}L${p(0.62, 0.15)}L${p(0.78, 0.07)}`)
}

// ---- sky -----------------------------------------------------------------------------------

export function sunburst(s, x, y, size, gold, pale, { rays = 32, reach = 3.4, o = 0.7 } = {}) {
  let long = ''
  let short = ''
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + 0.05
    const c = Math.cos(a)
    const q = Math.sin(a)
    const at = (u, v = 0) => P(x + c * u - q * v, y + q * u + c * v)
    if (i % 2) long += `M${at(size * 1.32)}L${at(size * reach * (i % 4 === 1 ? 1 : 0.72))}`
    else short += `M${at(size * 1.25)}Q${at(size * 1.42, size * 0.09)} ${at(size * 1.6)}Q${at(size * 1.78, -size * 0.09)} ${at(size * 2)}`
  }
  s.line(gold, 1.6, long, o)
  s.line(gold, 2.4, short, o)
  s.fill(pale, oval(x, y, size))
  s.line(gold, 2.4, oval(x, y, size) + oval(x, y, size * 1.14))
}

export function cloud(s, r, x, y, w, color, edge, o = 0.8) {
  const lumps = 6
  let top = `M${P(x - w / 2, y)}`
  for (let i = 0; i < lumps; i++) {
    const a = x - w / 2 + (w * i) / lumps
    const b = a + w / lumps
    const h = Math.sin(((i + 0.5) / lumps) * Math.PI) * w * 0.17 * r.of(0.8, 1.2)
    const yb = i === lumps - 1 ? y : y - Math.sin(((i + 1) / lumps) * Math.PI) * w * 0.09
    top += `Q${P((a + b) / 2, y - h - w * 0.06)} ${P(b, yb)}`
  }
  s.fill(color, `${top}Q${P(x + w * 0.2, y + w * 0.035)} ${P(x - w / 2, y)}Z`, o)
  s.line(edge, 1.5, top, 0.7)
  let d = ''
  for (let i = 0; i < 5; i++) {
    const l = w * r.of(0.2, 0.45)
    const px = x + r.of(-0.55, 0.3) * w
    const py = y + r.of(4, w * 0.09)
    d += `M${P(px, py)}q${n(l / 2)} ${n(r.of(-4, 4))} ${n(l)} 0`
  }
  s.line(color, Math.max(2, w * 0.014), d, o * 0.8)
}

// long dry strokes across the sky
export function streaks(s, r, color, { count = 40, y0 = 60, y1 = 560, o = 0.25, w = 5 } = {}) {
  let d = ''
  for (let i = 0; i < count; i++) {
    const l = r.of(80, 340)
    d += `M${P(r.of(-40, W - 100), r.of(y0, y1))}q${n(l / 2)} ${n(r.of(-7, 7))} ${n(l)} ${n(r.of(-3, 3))}`
  }
  s.line(color, w, d, o)
}

export function stars(s, r, color, count = 90, floor = 520) {
  let dots = ''
  let big = ''
  for (let i = 0; i < count; i++) {
    const x = r.of(20, W - 20)
    const y = r.of(20, floor)
    if (i % 5) dots += oval(x, y, r.of(1, 2.4))
    else {
      const q = r.of(6, 12)
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4
        big += k ? 'L' : 'M'
        const u = k % 2 ? q * 0.28 : q
        big += P(x + Math.cos(a) * u, y + Math.sin(a) * u)
      }
      big += 'Z'
    }
  }
  s.fill(color, dots, 0.85)
  s.fill(color, big)
}

export { oval, poly, line }
