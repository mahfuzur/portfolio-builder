// Grows a plant to fit a sheet. One unit is one pixel of the sheet it lies on, so the drawing is made
// again whenever the sheet changes size, from the same seed: the same plant, pressed a little differently.
// Nothing here is random on its own, and nothing is drawn that model.js did not list.

const DEG = Math.PI / 180
const r1 = (n) => Math.round(n * 10) / 10
const clamp = (n, a, b) => Math.min(b, Math.max(a, n))

export function chance(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// a smooth line through points
function smooth(pts) {
  let d = ''
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, e] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]]
    d += `C${r1(b[0] + (c[0] - a[0]) / 6)} ${r1(b[1] + (c[1] - a[1]) / 6)} ${r1(c[0] - (e[0] - b[0]) / 6)} ${r1(c[1] - (e[1] - b[1]) / 6)} ${r1(c[0])} ${r1(c[1])}`
  }
  return d
}
const through = (pts) => `M${r1(pts[0][0])} ${r1(pts[0][1])}${smooth(pts)}`
const angular = (pts) => pts.map((p, i) => `${i ? 'L' : 'M'}${r1(p[0])} ${r1(p[1])}`).join('')

/* ---------- leaves ----------
   A leaf lies along x from its base at 0 to its tip at L. Only one half is made: the other is the same
   shape turned over the midrib, which is also how it folds. */
const hump = (u, skew) => Math.sin(Math.PI * Math.pow(u, skew))
const KINDS = {
  ovate: { w: 0.27, f: (u) => hump(u, 0.72) * (1 - 0.35 * u ** 5) },
  lance: { w: 0.135, f: (u) => hump(u, 0.8) },
  toothed: { w: 0.25, f: (u) => hump(u, 0.75), teeth: 11 },
  lobed: { w: 0.27, f: (u) => hump(u, 1.1) ** 0.7 * (0.66 + 0.34 * Math.cos(Math.PI * 2 * (4 * u - 0.45))) },
  spoon: { w: 0.22, f: (u) => hump(u, 1.75) * 0.94 + 0.08 * hump(u, 0.8) },
  heart: { w: 0.36, pts: [[0, 0], [-0.07, 0.07], [-0.1, 0.18], [-0.03, 0.3], [0.13, 0.36], [0.33, 0.33], [0.55, 0.23], [0.76, 0.11], [0.9, 0.035], [1, 0]] },
  frond: { w: 0.3, leaflets: 7 },
  palm: { w: 0.45 },
}
export const SHAPES = ['ovate', 'lobed', 'lance', 'heart', 'frond', 'toothed', 'palm', 'spoon']

function blade(cx, len, w, angle) {
  // a leaflet from (cx,0), leaning forward
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const at = (x, y) => `${r1(cx + x * c - y * s)} ${r1(x * s + y * c)}`
  return `M${at(0, 0)}C${at(len * 0.2, w)} ${at(len * 0.65, w * 0.95)} ${at(len, 0)}C${at(len * 0.7, -w * 0.8)} ${at(len * 0.25, -w)} ${at(0, 0)}Z`
}

export function leaf(shape, L) {
  const k = KINDS[shape]
  const w = k.w * L
  if (shape === 'frond') {
    let half = ''
    let veins = ''
    const n = k.leaflets
    for (let i = 0; i < n; i++) {
      const u = 0.12 + (0.7 * i) / (n - 1)
      const len = w * 1.12 * (0.62 + 0.38 * Math.sin(Math.PI * (0.28 + 0.72 * u)) - 0.42 * u * u)
      half += blade(u * L, len, L * 0.043, 57 * DEG)
      veins += `M${r1(u * L)} 0L${r1(u * L + len * 0.86 * Math.cos(57 * DEG))} ${r1(len * 0.86 * Math.sin(57 * DEG))}`
    }
    half += `M${r1(L * 0.8)} 0C${r1(L * 0.86)} ${r1(L * 0.06)} ${r1(L * 0.94)} ${r1(L * 0.045)} ${r1(L)} 0Z`
    return { half, veins, w }
  }
  if (shape === 'palm') {
    const p = (x, y) => `${r1(x * L)} ${r1(y * L)}`
    const half = `M${p(0.1, 0)}C${p(0.06, 0.03)} ${p(0.02, 0.04)} ${p(-0.02, 0.05)}C${p(-0.02, 0.16)} ${p(-0.1, 0.27)} ${p(-0.08, 0.39)}C${p(0.03, 0.36)} ${p(0.17, 0.29)} ${p(0.25, 0.17)}C${p(0.31, 0.29)} ${p(0.43, 0.41)} ${p(0.62, 0.46)}C${p(0.63, 0.34)} ${p(0.56, 0.2)} ${p(0.46, 0.11)}C${p(0.6, 0.155)} ${p(0.82, 0.11)} ${p(1, 0)}Z`
    const veins = `M${p(0.1, 0)}L${p(0.53, 0.39)}M${p(0.1, 0)}L${p(-0.03, 0.32)}M${p(0.31, 0.19)}L${p(0.45, 0.26)}M${p(0.5, 0)}L${p(0.68, 0.08)}M${p(0.64, 0)}L${p(0.8, 0.055)}`
    return { half, veins, w }
  }
  let pts
  if (k.pts) pts = k.pts.map(([x, y]) => [x * L, y * L])
  else if (k.teeth) {
    pts = [[0, 0]]
    for (let i = 1; i <= k.teeth; i++) {
      const u = (i - 0.15) / (k.teeth + 0.6)
      pts.push([u * L, k.f(u) * w], [(u + 0.012) * L, k.f(u + 0.012) * w * 0.84])
    }
    pts.push([L, 0])
  } else {
    pts = []
    const n = shape === 'lobed' ? 34 : 14
    for (let i = 0; i <= n; i++) pts.push([(i / n) * L, Math.max(0, k.f(i / n)) * w])
    pts[n][1] = 0
  }
  const edge = k.teeth ? angular(pts) : through(pts)
  const reach = (x) => {
    for (let i = 1; i < pts.length; i++) if (pts[i][0] >= x && pts[i - 1][0] <= x) return pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * (x - pts[i - 1][0])) / (pts[i][0] - pts[i - 1][0] || 1)
    return 0
  }
  let veins = ''
  const n = shape === 'lance' ? 7 : 6
  for (let i = 0; i < n; i++) {
    const a = (0.07 + (0.74 * i) / n) * L
    const b = a + (shape === 'lance' ? 0.16 : 0.13) * L
    const y = reach(b) * 0.86
    if (y > 2) veins += `M${r1(a)} 0Q${r1((a + b) / 2 + L * 0.01)} ${r1(y * 0.42)} ${r1(b)} ${r1(y)}`
  }
  return { half: `${edge}Z`, veins, w }
}

/* ---------- stems, roots and tape ---------- */

// a cubic from its four points: where it is and which way it runs
const cubic = ([a, b, c, d]) => (t) => {
  const m = 1 - t
  const at = (i) => m * m * m * a[i] + 3 * m * m * t * b[i] + 3 * m * t * t * c[i] + t * t * t * d[i]
  const to = (i) => 3 * m * m * (b[i] - a[i]) + 6 * m * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i])
  return { x: at(0), y: at(1), a: Math.atan2(to(1), to(0)) / DEG }
}

// a line that thins from w0 to w1
function taper(points, w0, w1) {
  const n = points.length - 1
  const side = (sign) =>
    points.map((p, i) => {
      const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(n, i + 1)]]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const w = ((w0 + ((w1 - w0) * i) / n) / 2) * sign
      return [p[0] - ((b[1] - a[1]) / l) * w, p[1] + ((b[0] - a[0]) / l) * w]
    })
  const back = side(-1).reverse()
  return `${through(side(1))}L${r1(back[0][0])} ${r1(back[0][1])}${smooth(back)}Z`
}

// a root in its own frame, running along x from 0 to len
function strand(rnd, len, w, wander) {
  const pts = []
  const phase = rnd() * 6
  for (let i = 0; i <= 7; i++) pts.push([(len * i) / 7, Math.sin(phase + i * 1.25) * wander * (i / 7) - Math.sin(phase) * wander * (i / 7)])
  return { d: taper(pts, w, 0.5), pts }
}

const hit = (box, p, pad) => box && p.x > box.x - pad && p.x < box.x + box.w + pad && p.y > box.y - pad && p.y < box.y + box.h + pad

// does this leaf stay on the sheet, clear of the label and the stamp?
function fits(sheet, x, y, angle, L, w) {
  const [c, s] = [Math.cos(angle * DEG), Math.sin(angle * DEG)]
  for (const u of [0.15, 0.4, 0.7, 1])
    for (const v of u === 1 ? [0] : [-w, 0, w]) {
      const p = { x: x + c * u * L - s * v, y: y + s * u * L + c * v }
      if (p.x < 14 || p.x > sheet.W - 14 || p.y < 14 || p.y > sheet.H - 10) return false
      if (hit(sheet.label, p, 12) || hit(sheet.stamp, p, 6)) return false
    }
  return true
}

const TONES = 3 // how faded: each leaf takes one of the sheet's dried greens

export function grow(sheet, box) {
  const rnd = chance(sheet.seed)
  const size = { ...box }
  // on a mirrored sheet the plant is grown as usual and turned over at the end, so it needs its obstacles turned first
  const turn = (b) => b && { ...b, x: box.W - b.x - b.w }
  if (box.flip) {
    size.label = turn(box.label)
    size.stamp = turn(box.stamp)
  }
  const make = { leafy: plant, flowering: plant, sprig: plant, reserved: plant, leaves: compare, rootstock: rootstock }[sheet.type]
  const art = make(sheet, size, rnd)
  art.W = box.W
  art.H = box.H
  art.flip = Boolean(box.flip)
  return art
}

function plant(sheet, box, rnd) {
  const { W, H, label } = box
  const blades = sheet.type === 'reserved' ? Array.from({ length: 5 }, (_, i) => ({ id: `leaf-${i}`, kind: 'leaf' })) : sheet.parts.filter((p) => p.kind === 'leaf')
  const flower = sheet.parts.find((p) => p.kind === 'flower' && !p.small)
  const buds = sheet.parts.filter((p) => p.small)
  const root = sheet.parts.find((p) => p.kind === 'root')
  const n = blades.length
  const arch = sheet.type === 'sprig'
  const least = Math.min(W, H)
  const under = label && label.y < H ? label : null // the label lies on the drawing, not below it
  const rootLen = root ? clamp(H * 0.13, 44, 104) : 0

  // the more there is to say, the taller it grew
  const units = n + (flower ? 1.6 : 0)
  const R = flower ? clamp(least * (n < 2 ? 0.23 : n < 5 ? 0.19 : 0.15), 42, 118) : 0
  const room = H - rootLen - 30
  const wish = room * (arch ? 0.8 : clamp(0.32 + units * 0.105, 0.4, 1))
  const topPad = 26 + (flower ? R * 0.92 : 0)
  // a short plant is mounted towards the middle of the sheet
  const spare = Math.max(0, room - topPad - wish)
  const by = H - rootLen - 24 - spare * (under ? 0.36 : 0.42)
  const high = Math.max(topPad, by - wish)
  const foot = W * (arch ? 0.27 : under ? 0.3 : 0.44) + (rnd() - 0.5) * W * 0.05
  const bx = under ? Math.max(58, Math.min(foot, under.x - (root ? 56 : 30))) : foot // never behind the label
  const lean = arch ? 0.34 : under ? 0.14 + rnd() * 0.12 : (rnd() - 0.4) * 0.2
  let tx = bx + W * lean
  if (flower) tx = clamp(tx, R + 18, W - R - 18)
  // a flower keeps clear of the stamp: beside it if the sheet is wide enough, otherwise below
  let ty = high
  if (flower && box.stamp && hit(box.stamp, { x: tx, y: ty }, R + 4)) {
    const beside = box.stamp.x + box.stamp.w + R + 8
    if (beside <= W - R - 14) tx = beside
    else ty = Math.min(by - 60, box.stamp.y + box.stamp.h + R + 8)
  }
  const h = by - ty
  const bend = (rnd() < 0.5 ? -1 : 1) * Math.max(W * (0.05 + rnd() * 0.05), h * 0.075)
  const line = arch
    ? cubic([[bx, by], [bx - W * 0.07, by - h * 0.5], [bx + W * 0.03, ty + h * 0.1], [tx, ty + h * 0.05]])
    : cubic([[bx, by], [bx + bend, by - h * 0.36], [tx - bend * 0.9, ty + h * 0.34], [tx, ty]])

  const end = n && !flower ? 0.86 : 1 // the last leaf stands on the tip
  const pts = Array.from({ length: 19 }, (_, i) => {
    const p = line((i / 18) * end)
    return [p.x, p.y]
  })
  const thick = clamp(least * 0.0115, 3.6, 8) + (n > 4 ? 0.8 : 0)
  const shape = sheet.type === 'reserved' ? 'ovate' : arch ? 'ovate' : SHAPES[(sheet.grow + (sheet.type === 'flowering' ? 2 : 0) + Math.floor(chance(sheet.seed.split('/')[0])() * SHAPES.length)) % SHAPES.length]
  const slim = shape === 'lance' ? 1.22 : shape === 'heart' || shape === 'palm' ? 0.86 : 1

  const parts = []
  const side = rnd() < 0.5 ? 1 : -1
  const first = under ? 0.32 : 0.22
  const lateral = flower ? n : n - 1
  const last = lateral < 4 ? 0.66 : flower ? 0.7 : 0.74
  const ratio = KINDS[shape].w
  const top = line(1)
  // what is already lying on the sheet: ellipses, so that no two leaves cover each other for long
  const laid = flower ? [{ x: top.x, y: top.y, c: 1, s: 0, a: R * 1.04, b: R * 1.04 }] : []
  const clear = (x, y, angle, L) => {
    const [c, q] = [Math.cos(angle * DEG), Math.sin(angle * DEG)]
    for (const u of [0.3, 0.55, 0.8, 1])
      for (const v of u === 1 ? [0] : [-0.85, 0, 0.85]) {
        const [px, py] = [x + c * u * L - q * v * ratio * L, y + q * u * L + c * v * ratio * L]
        for (const o of laid) {
          const [dx, dy] = [px - o.x, py - o.y]
          if (((dx * o.c + dy * o.s) / o.a) ** 2 + ((dy * o.c - dx * o.s) / o.b) ** 2 < 1) return false
        }
      }
    return true
  }
  const size = least * clamp(0.52 - n * 0.032, 0.28, 0.5) * slim * (H > W * 1.5 ? 1.1 : arch ? 1.12 : 1)
  // the leaf on the tip is laid first, then the others from the top down, each turned or trimmed until it has room
  const made = blades
    .map((b, i) => ({ b, i }))
    .reverse()
    .map(({ b, i }) => {
      const terminal = i === n - 1 && !flower
      const t = terminal ? end : lateral < 2 ? (first + last) / 2 : first + ((last - first) * i) / (lateral - 1)
      const p = line(t)
      const jitter = (rnd() - 0.5) * 10
      const full = size * (terminal ? 0.94 : 0.92 + rnd() * 0.16)
      const lay = (s) => {
        let angle = p.a + (terminal ? (arch ? 8 : 0) : s * (54 - 10 * t + jitter))
        let L = full
        let foot
        let stalk
        const place = () => {
          stalk = L * (shape === 'heart' || shape === 'palm' ? 0.24 : 0.09) + thick * 0.4
          foot = terminal ? p : { x: p.x + Math.cos(angle * DEG) * stalk, y: p.y + Math.sin(angle * DEG) * stalk }
        }
        place()
        for (let k = 0; k < 60; k++) {
          const inside = fits(box, foot.x, foot.y, angle, L, L * ratio)
          if (inside && (terminal || clear(foot.x, foot.y, angle, L))) break
          const off = Math.abs(angle - p.a)
          if (inside && off < 92 && k % 3) angle += s * 4
          else if (!inside && !terminal && off > 26 && k % 2) angle -= s * 3.4
          else L *= 0.955
          place()
        }
        return { s, angle, L, foot, stalk }
      }
      // leaves alternate, unless there is no room for a fair-sized one on its own side
      let spot = lay(i % 2 ? -side : side)
      if (!terminal && spot.L < full * 0.62) {
        const other = lay(-spot.s)
        if (other.L > spot.L * 1.25) spot = other
      }
      const { s, angle, L, foot, stalk } = spot
      laid.push({ x: foot.x + Math.cos(angle * DEG) * L * 0.5, y: foot.y + Math.sin(angle * DEG) * L * 0.5, c: Math.cos(angle * DEG), s: Math.sin(angle * DEG), a: L * 0.52, b: L * ratio * 1.02 })
      const petiole = terminal ? '' : `M${r1(p.x)} ${r1(p.y)}Q${r1(p.x + Math.cos((angle - s * 16) * DEG) * stalk * 0.6)} ${r1(p.y + Math.sin((angle - s * 16) * DEG) * stalk * 0.6)} ${r1(foot.x)} ${r1(foot.y)}`
      return { ...b, x: foot.x, y: foot.y, angle, L, t: t / end, petiole, stem: thick * 0.62, tone: Math.floor(rnd() * TONES), up: rnd() < 0.5 ? 1 : -1, ...leaf(shape, L), shape, node: p, side: s, lateral: !terminal, tip: { x: foot.x + Math.cos(angle * DEG) * L, y: foot.y + Math.sin(angle * DEG) * L } }
    })
  parts.push(...made.reverse())

  if (flower) parts.push({ ...flower, ...blossom(rnd, sheet, R), x: top.x, y: top.y, angle: top.a, t: 1, tip: { x: top.x, y: top.y } })
  // a small flower stands in the angle between the stem and the leaf that names it, on the far side if that is taken
  buds.forEach((b, i) => {
    const l = parts[b.at]
    const p = l.lateral ? l.node : line(end * 0.6)
    const r = clamp(least * 0.062, 22, 34)
    const s = l.lateral ? -l.side : side
    let turned = s
    const wide = (k) => p.a + turned * (44 + (k % 7) * 9)
    let a = wide(0)
    const reach = r * 2.9 + i * r
    // turned outward until it lies clear of the leaves, on the other side of the stem if need be
    for (let k = 0; k < 14; k++) {
      turned = k < 7 ? s : -s
      a = wide(k)
      const [fx, fy] = [p.x + Math.cos(a * DEG) * reach, p.y + Math.sin(a * DEG) * reach]
      if (fits(box, fx, fy, a, r, r) && laid.every((o) => Math.hypot(fx - o.x, fy - o.y) > r + o.b)) break
    }
    const x = p.x + Math.cos(a * DEG) * reach
    const y = p.y + Math.sin(a * DEG) * reach
    parts.push({ ...b, ...blossom(rnd, { ...sheet, grow: 0 }, r), x, y, angle: a, t: l.lateral ? l.t : 0.6, petiole: `M${r1(p.x)} ${r1(p.y)}Q${r1(p.x + Math.cos((a + turned * 14) * DEG) * reach * 0.55)} ${r1(p.y + Math.sin((a + turned * 14) * DEG) * reach * 0.55)} ${r1(x)} ${r1(y)}`, stem: thick * 0.5, tip: { x, y } })
  })

  const base = line(0)
  if (root) parts.unshift({ ...root, x: base.x, y: base.y, angle: 90, t: 0, ...fibres(rnd, root.n, rootLen, thick), tip: { x: base.x, y: base.y + 5 }, hit: { x: -8, w: rootLen + 16, h: Math.max(60, rootLen * 1.15) } })

  // tape: across the stem, wherever no leaf joins it
  const nodes = parts.filter((p) => p.lateral || p.small).map((p) => p.t * end)
  const spots = []
  for (const want of h > 380 ? [0.1, 0.47, flower ? 0.78 : 0.84] : [0.12, 0.6]) {
    let best = want
    let gap = -1
    for (let t = Math.max(0.05, want - 0.12); t <= Math.min(end - 0.06, want + 0.12); t += 0.02) {
      const g = Math.min(0.09, ...nodes.map((k) => Math.abs(k - t))) - Math.abs(t - want) * 0.1
      if (g > gap) [gap, best] = [g, t]
    }
    const p = line(best)
    spots.push({ x: p.x, y: p.y, angle: p.a + 90 + (rnd() - 0.5) * 16, w: thick * 3 + 24, t: best / end })
  }
  return { stem: taper(pts, thick, thick * 0.5), line: through(pts), width: thick + 8, cut: root ? null : { x: base.x, y: base.y, w: thick }, parts, tapes: spots }
}

// Petals are listed by the angle they open to. Closed, they are bunched to about a quarter of it.
const BLOOMS = ['rosette', 'umbel', 'daisy', 'bell', 'double']
function blossom(rnd, sheet, R) {
  const kind = BLOOMS[(sheet.grow || 0) % BLOOMS.length]
  const petal = (len, w, notch) =>
    notch
      ? `M0 0C${r1(len * 0.2)} ${r1(w * 0.5)} ${r1(len * 0.55)} ${r1(w * 1.15)} ${r1(len * 0.93)} ${r1(w * 0.55)}Q${r1(len)} ${r1(w * 0.28)} ${r1(len * 0.93)} 0Q${r1(len)} ${r1(-w * 0.28)} ${r1(len * 0.93)} ${r1(-w * 0.55)}C${r1(len * 0.55)} ${r1(-w * 1.15)} ${r1(len * 0.2)} ${r1(-w * 0.5)} 0 0Z`
      : `M0 0C${r1(len * 0.25)} ${r1(w)} ${r1(len * 0.75)} ${r1(w)} ${r1(len)} 0C${r1(len * 0.75)} ${r1(-w)} ${r1(len * 0.25)} ${r1(-w)} 0 0Z`
  const ring = (n, d, spread, tone, turn = 0) => Array.from({ length: n }, (_, i) => ({ d, a: r1((spread >= 360 ? -180 + (360 * (i + 0.5)) / n : -spread / 2 + (spread * i) / (n - 1)) + turn + (rnd() - 0.5) * 7), s: r1((0.94 + rnd() * 0.1) * 100) / 100, tone }))
  if (kind === 'umbel') {
    const n = 9
    return { flower: kind, R, petals: ring(n, '', 158, 0).map((p, i) => ({ ...p, ray: R * (0.8 + 0.2 * Math.cos((p.a * Math.PI) / 220)), dot: R * (0.15 + 0.03 * (i % 2)) })) }
  }
  if (kind === 'daisy') return { flower: kind, R, disc: R * 0.22, petals: ring(17, petal(R, R * 0.105), 360, 0) }
  if (kind === 'bell') return { flower: kind, R, petals: [...ring(4, petal(R * 1.02, R * 0.3), 112, 1), ...ring(3, petal(R * 0.94, R * 0.3), 62, 0)] }
  if (kind === 'double') return { flower: kind, R, disc: R * 0.13, petals: [...ring(8, petal(R, R * 0.3), 360, 1), ...ring(6, petal(R * 0.62, R * 0.24), 360, 0, 14)] }
  return { flower: kind, R, disc: R * 0.15, petals: ring(5, petal(R, R * 0.46, true), 360, 0) }
}

// one strand for each year, spread like a hand; folded, they hang together
function fibres(rnd, n, len, thick) {
  const strands = Array.from({ length: n }, (_, i) => {
    const l = len * (n === 1 ? 1 : 0.7 + rnd() * 0.3)
    return { d: strand(rnd, l, n === 1 ? thick * 1.05 : thick * 0.62, 5).d, a: n === 1 ? 0 : r1(-52 + (104 * i) / (n - 1) + (rnd() - 0.5) * 8) }
  })
  return { strands }
}

// Skills: single leaves in rows, a row to a shape.
function compare(sheet, box, rnd) {
  const { W, H, label } = box
  const bottom = label && label.y < H ? label.y - 18 : H - 14
  const rows = sheet.rows.length
  const head = box.stamp && box.stamp.y < H * 0.25 ? box.stamp.y + box.stamp.h + 4 : 12
  const share = Math.min((bottom - head - 4) / rows, 230)
  const most = Math.max(1, ...sheet.rows.map((g) => g.words.length))
  const col = (W - 52) / Math.max(4, most)
  const left = (W - col * most) / 2
  const stalk = clamp(share * 0.16, 12, 28)
  const turn = Math.floor(chance(sheet.seed.split('/')[0])() * SHAPES.length)
  const shapes = sheet.rows.map((g) => SHAPES[(g.shape + turn) % SHAPES.length])
  const long = shapes.map((k) => Math.min(share - stalk - 30, (col - 8) / (KINDS[k].w * 2)))
  const rowH = Math.min(share, Math.max(...long) + stalk + 58)
  const top = Math.max(head, (bottom - rowH * rows) * 0.45)
  const parts = sheet.parts.map((p) => {
    const shape = shapes[p.row]
    const L = long[p.row] * (0.9 + rnd() * 0.1)
    const x = left + col * (p.col + 0.5)
    const y = top + rowH * (p.row + 1) - 14 - stalk
    const angle = -90 + (rnd() - 0.5) * 9
    return { ...p, x, y, angle, L, t: 0.2 + 0.1 * p.col, petiole: `M${r1(x + (rnd() - 0.5) * 6)} ${r1(y + stalk)}Q${r1(x - 1)} ${r1(y + stalk * 0.4)} ${r1(x)} ${r1(y)}`, stem: 3, tone: Math.floor(rnd() * TONES), up: rnd() < 0.5 ? 1 : -1, ...leaf(shape, L), shape, tip: { x: x + Math.cos(angle * DEG) * L, y: y + Math.sin(angle * DEG) * L }, base: y + stalk }
  })
  return { parts, tapes: parts.map((p) => ({ x: p.x, y: (p.y + p.base) / 2 + 2, angle: (rnd() - 0.5) * 12, w: 30, t: p.t })), rules: sheet.rows.slice(1).map((_, i) => r1(top + rowH * (i + 1))) }
}

// Education: the stem is cut short and the roots are the specimen.
function rootstock(sheet, box, rnd) {
  const { W, H, label } = box
  const under = label && label.y < H ? label : null
  const n = sheet.parts.length
  const cx = W * (under ? (n === 1 ? 0.36 : 0.42) : 0.5)
  const cy = Math.min(H * 0.27, 210)
  const thick = clamp(Math.min(W, H) * 0.03, 10, 17)
  const stem = [0, 1, 2, 3, 4].map((i) => [cx + Math.sin(i * 0.9) * 3, cy - (i * (cy - 34)) / 4])
  const parts = sheet.parts.map((p, i) => {
    let angle = n === 1 ? 90 + (under ? 4 : 0) : 138 - (96 * i) / (n - 1)
    let len = (H - cy) * (n === 1 ? 0.86 : 0.8)
    const w = n === 1 ? thick * 1.9 : thick * 0.95
    // room for the root and for the tag at its end
    const crowded = () => hit(box.label, { x: cx + Math.cos(angle * DEG) * (len + 8), y: cy + Math.sin(angle * DEG) * (len + 8) }, 50) || !fits(box, cx, cy, angle, len + 22, 26)
    for (let k = 0; k < 60 && crowded(); k++) {
      if (k % 3 === 0 && angle < 100) angle += 2
      else len *= 0.97
    }
    const main = strand(rnd, len, w, 12)
    const laterals = []
    const m = Math.round(clamp(len / 21, 7, 20))
    for (let j = 0; j < m; j++) {
      const u = 0.06 + (0.86 * j) / m
      const at = main.pts[Math.floor(u * 7)]
      const nx = main.pts[Math.floor(u * 7) + 1]
      const f = u * 7 - Math.floor(u * 7)
      const l = Math.min(len * 0.27, 96) * (0.55 + rnd() * 0.45) * (1 - 0.45 * u)
      laterals.push({ x: r1(at[0] + (nx[0] - at[0]) * f), y: r1(at[1] + (nx[1] - at[1]) * f), a: (j % 2 ? 1 : -1) * Math.round(42 + rnd() * 26), d: strand(rnd, l, 2.4, 4).d })
    }
    const [c, s] = [Math.cos(angle * DEG), Math.sin(angle * DEG)]
    const on = ([px, py]) => ({ x: cx + c * px - s * py, y: cy + s * px + c * py })
    return { ...p, x: cx, y: cy, angle, L: len, main: main.d, laterals, t: 0.4, end: on(main.pts[7]), tip: on(main.pts[n === 1 ? 3 : 4]), hit: { x: len * 0.1, w: len * 0.92, h: n === 1 ? 110 : clamp(300 / n, 48, 80) } }
  })
  return { stem: taper(stem, thick * 1.15, thick * 0.85), line: through(stem), width: thick + 14, cut: { x: stem[4][0], y: stem[4][1], w: thick * 0.85 }, crown: { x: cx, y: cy, r: thick * (n === 1 ? 1 : 1.15) }, parts, tapes: [{ x: cx + 1, y: cy * 0.55, angle: 4, w: thick + 34, t: 0.3 }] }
}
