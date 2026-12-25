// The pencil, and the small stage it draws.
// A drawing is made on a sheet of 1600 by 900. Everything is seeded, so the same seed always gives the same
// tracing, and a second seed gives the slightly different one that makes the lines "boil".

export function rng(seed) {
  let a = seed >>> 0 || 1
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const hash = (text) => {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return h >>> 0
}

export const W = 1600
export const H = 900
const n = Math.round
const lerp = (a, b, t) => a + (b - a) * t
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])

// keep only the part of a line that is on the sheet or close to it
function clip(a, b, m = 160) {
  let t0 = 0
  let t1 = 1
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  for (const [p, q] of [[-dx, a[0] + m], [dx, W + m - a[0]], [-dy, a[1] + m], [dy, H + m - a[1]]]) {
    if (!p && q < 0) return null
    if (!p) continue
    const r = q / p
    if (p < 0) t0 = Math.max(t0, r)
    else t1 = Math.min(t1, r)
    if (t0 >= t1) return null
  }
  return [[a[0] + dx * t0, a[1] + dy * t0], [a[0] + dx * t1, a[1] + dy * t1]]
}

// Points at an even distance along a line of any shape.
function even(pts, step) {
  let len = 0
  for (let i = 1; i < pts.length; i++) len += dist(pts[i - 1], pts[i])
  // a straight line needs few points, a small round shape enough to stay round
  const k = Math.max(pts.length > 4 ? 13 : 2, Math.min(90, Math.round(len / step)))
  const out = [pts[0]]
  let i = 1
  let done = 0
  for (let j = 1; j < k; j++) {
    const want = (len * j) / k
    while (i < pts.length - 1 && done + dist(pts[i - 1], pts[i]) < want) done += dist(pts[i - 1], pts[i++])
    const l = dist(pts[i - 1], pts[i]) || 1
    const t = Math.min(1, (want - done) / l)
    out.push([lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)])
  }
  out.push(pts[pts.length - 1])
  return [out, len]
}

// a soft curve through a few points
export function bend(pts, closed) {
  const at = (i) => (closed ? pts[(i + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))])
  const out = []
  const last = closed ? pts.length : pts.length - 1
  for (let i = 0; i < last; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    for (let j = 0; j < 6; j++) {
      const t = j / 6
      out.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)))
    }
  }
  out.push(closed ? out[0] : pts[pts.length - 1])
  return out
}

// `weight` is how thick a line is, in sheet units: small frames need a thick one, the enlarged frame a thin one.
export function pencil(seed, weight) {
  const r = rng(seed)
  const j = (a) => (r() * 2 - 1) * a
  const ops = [] // in the order they are laid down: { k, d }
  const under = [] // the blue construction, which shows through everything
  const put = (list, k, d) => {
    const last = list[list.length - 1]
    if (last && last.k === k) last.d += d
    else list.push({ k, d })
  }

  // One stroke: an outline that starts thin, presses down, wavers and lifts off.
  const run = (raw, wide, amp) => {
    const [pts, len] = even(raw, Math.max(26, weight * 4.6))
    if (len < weight * 0.4) return ''
    const [f1, f2, p1, p2] = [r() * 2 + 1, r() * 4 + 3, r() * 6.3, r() * 6.3]
    const bow = j(Math.min(len * 0.007, weight * 0.8))
    const left = []
    const right = []
    const end = Math.min(len * 0.3, weight * 5)
    pts.forEach((p, i) => {
      const u = i / (pts.length - 1)
      const a = pts[Math.max(0, i - 1)]
      const b = pts[Math.min(pts.length - 1, i + 1)]
      const l = dist(a, b) || 1
      const nx = -(b[1] - a[1]) / l
      const ny = (b[0] - a[0]) / l
      const off = (Math.sin(u * f1 * 6.3 + p1) * 0.6 + Math.sin(u * f2 * 6.3 + p2) * 0.4) * amp + Math.sin(u * 3.14) * bow
      const press = Math.min(1, 0.32 + (u * len) / end, 0.22 + ((1 - u) * len) / end)
      const half = (wide / 2) * press * (0.86 + 0.2 * Math.sin(u * f2 * 5 + p1) + j(0.1))
      left.push([p[0] + nx * (off + half), p[1] + ny * (off + half)])
      right.push([p[0] + nx * (off - half), p[1] + ny * (off - half)])
    })
    const loop = [...left, ...right.reverse()]
    let [x, y] = loop[0].map(n)
    let d = `M${x} ${y}l`
    let sep = ''
    for (let i = 1; i < loop.length; i++) {
      const [a, b] = loop[i].map(n)
      const [dx, dy] = [a - x, b - y]
      if (!dx && !dy) continue
      d += `${dx < 0 ? '' : sep}${dx}${dy < 0 ? '' : ' '}${dy}`
      sep = ' '
      x = a
      y = b
    }
    return d + 'z'
  }

  const stroke = (raw, o = {}) => {
    const pts = raw.filter(Boolean)
    if (pts.length < 2) return
    if (pts.every((p) => p[0] < -60 || p[0] > W + 60 || p[1] < -60 || p[1] > H + 60)) return
    const w = weight * (o.w || 1)
    if (o.blue) return put(under, 'blue', run(pts, weight * 0.62 * (o.w || 1), weight * 0.35))
    const k = o.soft ? 'soft' : 'line'
    put(ops, k, run(pts, w, weight * 0.26))
    // gone over a second time, not quite on the same line
    if (!o.once) put(ops, 'soft', run(pts.map(([x, y]) => [x + j(weight * 0.5), y + j(weight * 0.5)]), w * 0.62, weight * 0.45))
  }

  const line = (a, b, o = {}) => {
    const c = clip(a, b)
    if (!c) return
    // strokes run a little past their corner
    const l = dist(...c) || 1
    const past = Math.min(weight * (o.blue ? 5 : 0.9), l * (o.blue ? 0.2 : 0.08)) * (0.5 + r() * 0.8)
    const ux = ((c[1][0] - c[0][0]) / l) * past
    const uy = ((c[1][1] - c[0][1]) / l) * past
    stroke([[c[0][0] - ux, c[0][1] - uy], [c[1][0] + ux, c[1][1] + uy]], o)
  }

  const area = (pts) => {
    let [x, y] = pts[0].map(n)
    let d = `M${x} ${y}l`
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = pts[i].map(n)
      d += `${i > 1 && a - x >= 0 ? ' ' : ''}${a - x}${b - y < 0 ? '' : ' '}${b - y}`
      x = a
      y = b
    }
    return d + 'z'
  }
  const near = (pts) => pts.filter(Boolean).map(([x, y]) => [Math.max(-400, Math.min(W + 400, x)), Math.max(-400, Math.min(H + 400, y))])
  // sheet-coloured, to hide what is behind
  const blank = (raw) => {
    const pts = near(raw)
    if (pts.length > 2) put(ops, 'blank', area(pts))
  }

  // The side of the lead: broad strokes laid next to each other across a shape. `k` is 1, 2 or 3, light to dark.
  const shade = (raw, k = 1, angle = -52) => {
    const pts = near(raw)
    if (pts.length < 3) return
    const gap = Math.max(15, weight * 1.5)
    const c = Math.cos((-angle * Math.PI) / 180)
    const s = Math.sin((-angle * Math.PI) / 180)
    const rot = pts.map(([x, y]) => [x * c - y * s, x * s + y * c])
    const ys = rot.map((p) => p[1])
    const back = (x, y) => `${n(x * c + y * s)} ${n(-x * s + y * c)}`
    const max = Math.max(...ys)
    let d = ''
    let flip = false
    for (let y = Math.min(...ys) + gap * 0.5; y < max; y += gap * (0.9 + r() * 0.25)) {
      const xs = []
      for (let i = 0; i < rot.length; i++) {
        const [x0, y0] = rot[i]
        const [x1, y1] = rot[(i + 1) % rot.length]
        if (y0 <= y !== y1 <= y) xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0))
      }
      xs.sort((a, b) => a - b)
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const a = xs[i] + j(gap * 0.35)
        const b = xs[i + 1] + j(gap * 0.35)
        if (b - a < gap * 0.4) continue
        d += `M${flip ? back(b, y) : back(a, y)}L${flip ? back(a, y + j(3)) : back(b, y + j(3))}`
      }
      flip = !flip
    }
    if (d) put(ops, `t${k}`, d)
  }

  return { r, j, weight, ops, under, stroke, line, blank, shade }
}

// ---------- the stage ----------
// Metres: x to the right, y up, z away from the camera. The camera stands at (0, 1.5, 0) and looks along z.
export function stage(seed, weight) {
  const p = pencil(seed, weight)
  let C
  const cam = (o = {}) => {
    const c = { x: 0, y: 1.5, z: 0, yaw: 0, pitch: 0, f: 1400, ...o }
    C = { ...c, cy: Math.cos(c.yaw), sy: Math.sin(c.yaw), cp: Math.cos(c.pitch), sp: Math.sin(c.pitch) }
  }
  cam()
  const eye = ([x, y, z]) => {
    const dx = x - C.x
    const dy = y - C.y
    const dz = z - C.z
    const X = dx * C.cy - dz * C.sy
    const Z = dx * C.sy + dz * C.cy
    return [X, dy * C.cp - Z * C.sp, dy * C.sp + Z * C.cp]
  }
  const flat = ([X, Y, Z]) => [W / 2 + (C.f * X) / Z, H / 2 - (C.f * Y) / Z]
  const NEAR = 0.25
  const at = (q) => {
    const e = eye(q)
    return e[2] > NEAR ? flat(e) : null
  }
  const cut = (a, b) => {
    const t = (NEAR - a[2]) / (b[2] - a[2])
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), NEAR]
  }
  const line = (a, b, o) => {
    let [p0, p1] = [eye(a), eye(b)]
    if (p0[2] <= NEAR && p1[2] <= NEAR) return
    if (p0[2] <= NEAR) p0 = cut(p0, p1)
    else if (p1[2] <= NEAR) p1 = cut(p1, p0)
    p.line(flat(p0), flat(p1), o)
  }
  const curve = (pts, o = {}) => {
    const q = bend(pts, o.closed).map(at).filter(Boolean)
    if (q.length > 1) p.stroke(q, o)
  }
  // a flat shape: hides what is behind, may be shaded, then gets its edges
  const poly = (pts, o = {}) => {
    const src = pts.map(eye)
    const q = []
    src.forEach((a, i) => {
      const b = src[(i + 1) % src.length]
      if (a[2] > NEAR) q.push(a)
      if (a[2] > NEAR !== b[2] > NEAR) q.push(cut(a, b))
    })
    if (q.length < 3) return
    const f = q.map(flat)
    if (f.every((c) => c[0] < -50) || f.every((c) => c[0] > W + 50) || f.every((c) => c[1] < -50) || f.every((c) => c[1] > H + 50)) return
    if (!o.open) p.blank(f)
    if (o.tone) p.shade(f, o.tone, o.angle)
    if (o.edge !== false) f.forEach((c, i) => p.line(c, f[(i + 1) % f.length], o))
  }
  // a box standing at x, y with its front at z
  const box = (x, y, z, w, h, d, o = {}) => {
    const [l, r, b, t, k] = [x - w / 2, x + w / 2, y, y + h, z + d]
    const s = { w: o.w, once: o.once, soft: o.soft }
    const side = o.side ?? 1
    if (C.y > t) poly([[l, t, z], [r, t, z], [r, t, k], [l, t, k]], { ...s, tone: o.top })
    if (C.y < b) poly([[l, b, z], [r, b, z], [r, b, k], [l, b, k]], { ...s, tone: side })
    if (C.x < l) poly([[l, b, z], [l, b, k], [l, t, k], [l, t, z]], { ...s, tone: side, angle: o.angle })
    if (C.x > r) poly([[r, b, z], [r, b, k], [r, t, k], [r, t, z]], { ...s, tone: side, angle: o.angle })
    if (C.z < z) poly([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], { ...s, tone: o.front, angle: o.angle })
    if (o.blue) {
      line([l, b, z], [r, b, z], { blue: 1 })
      line([l, t, z], [r, t, z], { blue: 1 })
      line([l, b, z], [l, b, k], { blue: 1 })
      line([r, b, z], [r, b, k], { blue: 1 })
      line([l, t, k], [r, t, k], { blue: 1 })
    }
  }
  const scale = (q) => {
    const e = eye(q)
    return e[2] > NEAR ? C.f / e[2] : 0
  }
  // the horizon, and blue lines running to the middle of it
  const horizon = (o = {}) => {
    const e = eye([C.x + C.sy * 1e4, 0, C.z + C.cy * 1e4])
    const y = flat(e)[1]
    p.line([-60, y], [W + 60, y], { blue: 1 })
    if (o.line !== false) p.line([-40, y + p.j(3)], [W + 40, y + p.j(3)], { soft: o.soft, once: 1 })
    const vx = o.vx === undefined ? W / 2 - C.f * Math.tan(C.yaw) : o.vx
    if (o.rays !== 0) for (const k of o.rays || [-1500, -500, 450, 1500]) p.line([vx, y], [vx + k * 2.4, y + 1500], { blue: 1 })
    return y
  }
  // a circle on a wall (facing us) or lying down
  const ring = (x, y, z, rx, ry, o = {}) => {
    const pts = Array.from({ length: 11 }, (_, i) => {
      const a = (i / 10) * 6.5 + (o.from ?? 0.6)
      return o.lying ? [x + Math.cos(a) * rx, y, z + Math.sin(a) * ry] : [x + Math.cos(a) * rx, y + Math.sin(a) * ry, z]
    })
    const q = bend(pts).map(at).filter(Boolean)
    if (q.length < 4) return
    if (o.fill !== false && !o.blue) p.blank(q)
    if (o.tone) p.shade(q, o.tone)
    p.stroke(q, o)
  }

  // ---------- the peg people ----------
  // Never a face: an oval head with its blue centre lines, a coat, two legs, two arms. The person the board is
  // about wears the shaded coat.
  const HANDS = {
    stand: [[0.27, 0.7], [-0.27, 0.7]],
    reach: [[0.36, 1.72], [-0.27, 0.72]],
    point: [[0.66, 1.3], [-0.26, 0.72]],
    hold: [[0.36, 1.02], [0.2, 0.98]],
    cheer: [[0.36, 1.84], [-0.36, 1.84]],
    think: [[0.16, 1.36], [-0.05, 1.0]],
    carry: [[0.3, 0.98], [-0.3, 0.98]],
    write: [[0.42, 1.18], [-0.24, 0.76]],
  }
  const peg = (x, z, o = {}) => {
    const y = o.y || 0
    const k = scale([x, y, z]) * (o.s || 1)
    const foot = at([x, y, z])
    if (!foot || k <= 0) return
    const dir = o.face || 1
    const lean = o.lean || 0
    const L = ([a, b]) => [foot[0] + (a + lean * b) * k * dir, foot[1] - b * k]
    const tiny = k * 1.7 < weight * 9
    const tone = o.hero ? 2 : o.tone || 0
    const low = o.sit ? 0.42 : 0.6
    const wide = o.sit ? 0.27 : 0.25
    // shadow on the ground
    if (!o.sit && !o.float) p.shade(bend([[-0.3, 0.02], [0, -0.06], [0.5, -0.05], [0.75, 0.02], [0.4, 0.07], [0, 0.06]], true).map(L), 1, -8)
    const ph = o.phase
    const hands = (o.hands || HANDS[o.pose || 'stand']).map((h) => h)
    if (ph !== undefined && !o.hands && !o.pose) {
      hands[0] = [0.05 - Math.sin(ph) * 0.3, 0.76]
      hands[1] = [-0.05 + Math.sin(ph) * 0.3, 0.76]
    }
    const arm = ([hx, hy], sx) => {
      const bendy = hy > 1.3 ? 0.06 : -0.05
      p.stroke(bend([[sx, 1.27], [(sx + hx) / 2 + (sx > 0 ? 0.05 : -0.05), (1.27 + hy) / 2 + bendy], [hx, hy]]).map(L), { w: tiny ? 0.9 : 1.15 })
      if (!tiny) p.stroke(bend([[hx - 0.03, hy], [hx + 0.02, hy + 0.04], [hx + 0.05, hy], [hx, hy - 0.04]], true).map(L), { once: 1 })
    }
    if (!o.sit && !o.float) {
      const s = ph === undefined ? 0.11 : Math.sin(ph) * 0.3
      const legs = [[0.1, s], [-0.1, ph === undefined ? -0.11 : -s]]
      legs.forEach(([a, f], i) => {
        const up = ph === undefined ? 0 : Math.max(0, Math.cos(ph) * (i ? -1 : 1)) * 0.1
        p.stroke([L([a, 0.66]), L([(a + f) / 2 + (ph === undefined ? 0 : 0.05), 0.33 + up / 2]), L([f, up]), L([f + 0.11, up])], { w: 1.1, once: tiny })
      })
    }
    if (!tiny || o.pose || o.hands) arm(hands[1], -0.15)
    const coat = bend([[0, 1.37], [0.13, 1.33], [0.18, 1.14], [wide - 0.04, 0.9], [wide, low], [0, low - 0.03], [-wide, low], [-wide + 0.04, 0.9], [-0.18, 1.14], [-0.13, 1.33]], true).map(L)
    p.blank(coat)
    if (tone) p.shade(coat, tone, o.angle || -58)
    p.stroke(coat, { once: tiny })
    const head = bend(Array.from({ length: 8 }, (_, i) => [0.02 + Math.cos(i * 0.785) * 0.135, 1.53 + Math.sin(i * 0.785) * 0.168]), true).map(L)
    p.blank(head)
    p.stroke(head, { once: tiny })
    if (!tiny || o.pose || o.hands) arm(hands[0], 0.15)
    if (!tiny) {
      // the construction under the figure
      p.stroke(bend([[-0.13, 1.5], [0.03, 1.47], [0.16, 1.51]]).map(L), { blue: 1 })
      p.stroke(bend([[0.04, 1.76], [0.08, 1.53], [0.03, 1.32]]).map(L), { blue: 1 })
      p.stroke([L([0.02, 1.36]), L([0, 0.55]), L([0, 0])], { blue: 1 })
      p.stroke([L([-0.24, 1.29]), L([0.24, 1.29])], { blue: 1 })
      p.stroke(bend([[-0.2, 1.5], [0, 1.76], [0.2, 1.56], [0.04, 1.3], [-0.17, 1.38]]).map(L), { blue: 1 })
    }
    return { hand: L(hands[0]), other: L(hands[1]), L, k }
  }

  return { ...p, cam, at, line, curve, poly, box, ring, horizon, peg, scale, paper: p, camera: () => C }
}

// ---------- arrows for camera moves, drawn over the frame ----------
export function moves(kind, seed, weight) {
  const p = pencil(seed, weight)
  const arrow = (x, y, dx, dy, len, wide) => {
    // a fat outlined arrow from (x, y), pointing along (dx, dy)
    const q = ([a, b]) => [x + dx * a - dy * b, y + dy * a + dx * b]
    const s = [[0, -wide * 0.34], [len * 0.58, -wide * 0.42], [len * 0.56, -wide], [len, 0], [len * 0.56, wide], [len * 0.58, wide * 0.42], [0, wide * 0.34]].map(q)
    p.blank(s)
    p.shade(s, 1)
    s.forEach((a, i) => p.line(a, s[(i + 1) % s.length], { w: 0.9, once: 1 }))
  }
  const u = Math.max(30, weight * 3.6)
  if (kind === 'in' || kind === 'out') {
    const m = [250, 150]
    for (const [cx, cy] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const sx = cx ? -1 : 1
      const sy = cy ? -1 : 1
      const a = [cx ? W - 60 : 60, cy ? H - 40 : 40]
      const b = [cx ? W - m[0] : m[0], cy ? H - m[1] : m[1]]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      const d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
      if (kind === 'in') arrow(a[0], a[1], d[0], d[1], l * 0.8, u * 0.8)
      else arrow(b[0], b[1], -d[0], -d[1], l * 0.8, u * 0.8)
      p.line([b[0], b[1]], [b[0] + sx * 110, b[1]], { w: 0.8, once: 1 })
      p.line([b[0], b[1]], [b[0], b[1] + sy * 80], { w: 0.8, once: 1 })
    }
  } else if (kind === 'left') arrow(420, H - 90, -1, 0, 330, u)
  else if (kind === 'right') arrow(W - 420, H - 90, 1, 0, 330, u)
  else if (kind === 'up') arrow(W - 110, 400, 0, -1, 320, u)
  else if (kind === 'down') arrow(W - 110, 90, 0, 1, 320, u)
  return p.ops
}
