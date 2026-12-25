// Hills, rocks, water and trees, each made of a few kinds of brush mark.
import { curve, dabs, drift, line, mix, patch, random, stroke, veil, wash } from './ink'

const TAU = Math.PI * 2
const at = (pts, t) => pts[Math.max(0, Math.min(pts.length - 1, Math.round(t * (pts.length - 1))))]

// The skyline of a hill: a few big shoulders, then the small unevenness of ground.
function skyline(r, x, w, top, base, peak, steep) {
  const h = base - top
  const p = x + w * peak
  const L = p - x
  const R = x + w - p
  const j = (n) => r.in(-n, n)
  const up = (q, v) => [q, base - h * v]
  // four ways a hill can stand: with a stepped shoulder, as a leaning crag, twin-topped, or long and low on one side
  const pts = [
    () => [up(x, 0), up(x + L * (0.3 + j(0.05)), 0.2 * steep), up(x + L * (0.52 + j(0.04)), 0.5 + j(0.06)), up(x + L * (0.7 + j(0.03)), 0.56 + j(0.04)), up(x + L * 0.87, 0.9), up(p, 1), up(p + R * 0.14, 0.93), up(p + R * 0.3, 0.64 + j(0.05)), up(p + R * (0.5 + j(0.04)), 0.54 + j(0.05)), up(p + R * 0.74, 0.2 * steep), up(x + w, 0)],
    () => [up(x, 0), up(x + L * 0.4, 0.14), up(x + L * 0.68, 0.34 + j(0.05)), up(x + L * 0.8, 0.78 + j(0.05)), up(x + L * 0.93, 0.97), up(p, 1), up(p + R * 0.2, 0.86), up(p + R * 0.42, 0.72 + j(0.05)), up(p + R * 0.56, 0.42 + j(0.05)), up(p + R * 0.78, 0.22), up(x + w, 0)],
    () => [up(x, 0), up(x + L * 0.26, 0.24), up(x + L * 0.42, 0.62 + j(0.05)), up(x + L * 0.54, 0.7 + j(0.04)), up(x + L * 0.7, 0.55), up(x + L * 0.88, 0.93), up(p, 1), up(p + R * 0.16, 0.8), up(p + R * 0.36, 0.46 + j(0.05)), up(p + R * 0.66, 0.26), up(x + w, 0)],
    () => [up(x, 0), up(x + L * 0.34, 0.42 + j(0.05)), up(x + L * 0.62, 0.66), up(x + L * 0.84, 0.95), up(p, 1), up(p + R * 0.12, 0.82), up(p + R * 0.24, 0.52 + j(0.05)), up(p + R * 0.4, 0.44), up(p + R * 0.55, 0.28), up(p + R * 0.8, 0.17), up(x + w, 0)],
  ][Math.floor(r() * 4)]()
  const s = r.in(0, 90)
  const k = Math.min(1.5, h * 0.035)
  return curve(pts, 1).map(([a, b], i, all) => {
    const mid = Math.sin((Math.PI * i) / (all.length - 1))
    return [a, b + mid * k * (drift(a * 0.34 + s) + 0.5 * drift(a * 1.1 + s))]
  })
}

// A hill nobody will ever reach: one wet stroke of thin ink, and at most a breath of a line.
export function farHill(r, { x, w, top, base, tone = 0.2, peak = r.in(0.35, 0.65), edge = true }) {
  const sky = skyline(r, x, w, top, base, peak, r.in(0.8, 1.05))
  const marks = [wash([...sky, [x + w, base], [x, base]], tone, { rim: 0.3 })]
  if (edge) {
    const n = sky.length
    marks.push(stroke(sky.slice(Math.floor(n * 0.36), Math.floor(n * 0.68)), 0.45, 0.3, { dry: 0.5 }))
  }
  return patch(marks, { time: 1.7 })
}

// Rock is drawn by its folds: a line runs down from the skyline, and dry strokes hang from its shaded side.
function folds(r, sky, base, count, tone, scale) {
  const marks = []
  const moss = []
  const n = sky.length
  for (let i = 0; i < count; i++) {
    const t = mix(0.27, 0.74, (i + r.in(0.25, 0.75)) / count)
    const [sx, sy] = at(sky, t)
    const room = base - sy
    if (room < 9 * scale) continue
    const long = room * r.in(0.42, 0.74)
    const lean = (t - 0.5) * 1.1 + r.in(-0.22, 0.22)
    const pts = [[sx, sy + 0.4]]
    const steps = 5
    for (let k = 1; k <= steps; k++) {
      const q = k / steps
      pts.push([sx + lean * long * q + Math.sin(k * 2.2 + i) * 1.5 * scale, sy + long * q * (1 - 0.08 * Math.sin(k * 3))])
    }
    const spine = curve(pts, 0.8)
    marks.push(stroke(spine, 1.05 * scale, 0.72 * tone, { shape: 'lift', dry: 0.35 }))
    // the hanging strokes: long near the top, short and few lower down
    const side = lean >= 0 ? 1 : -1
    const many = Math.round(long / (2.3 * scale))
    for (let k = 0; k < many; k++) {
      const q = (k + r.in(0.1, 0.9)) / many
      const [px, py] = at(spine, q * 0.92)
      const l = r.in(3.5, 8.5) * scale * (1 - q * 0.45)
      const a = side * r.in(0.32, 0.62) + lean * 0.4
      const s = [[px, py], [px + Math.sin(a) * l * 0.55, py + Math.cos(a) * l * 0.5], [px + Math.sin(a * 1.15) * l, py + Math.cos(a) * l]]
      marks.push(stroke(curve(s, 0.7), r.in(0.8, 1.9) * scale, r.in(0.28, 0.55) * tone, { shape: 'flick', dry: r.in(0.45, 0.85), fine: k % 2 === 1 }))
    }
    if (r() < 0.8) {
      const [mx, my] = at(spine, r.in(0.05, 0.3))
      moss.push([mx, my])
    }
  }
  // moss: flat dots that sit along the skyline in small gatherings
  const spots = []
  for (let i = 0; i < count + 2; i++) moss.push(at(sky, r.in(0.28, 0.72)))
  for (const [mx, my] of moss) {
    const k = Math.floor(r.in(3, 8))
    for (let i = 0; i < k; i++) spots.push([mx + r.in(-3.4, 3.4) * scale, my + r.in(-0.7, 1.4) * scale, r.in(0.45, 0.95) * scale, r.in(-0.3, 0.3), 0.55])
  }
  return { marks, spots, n }
}

// A hill near enough to have a face: pale wash, dark ridge, folds, moss, and small trees on its shoulder.
export function hill(r, { x, w, top, base, tone = 1, peak = r.in(0.35, 0.65), scale = 1, trees = 5, count = Math.max(3, Math.round(w / 11)), time = 3.4 }) {
  const sky = skyline(r, x, w, top, base, peak, r.in(0.85, 1.05))
  const body = [...sky, [x + w, base], [x, base]]
  const marks = [veil(body, 1), wash(body, 0.27 * tone, { rim: 0.5 })]
  // a second, darker wash in the lee of the peak
  const lee = sky.slice(Math.floor(sky.length * 0.5), Math.floor(sky.length * 0.86))
  const [lx, ly] = lee[0]
  marks.push(wash([...lee, [lee.at(-1)[0], base - (base - top) * 0.12], [lx + w * 0.02, base - (base - top) * 0.2], [lx - w * 0.01, mix(ly, base, 0.5)]], 0.3 * tone, { rim: 0 }))
  // the ridge itself, lifted and set down again
  const n = sky.length
  // it is let go well above the foot, where the mist is
  const cuts = [r.in(0.13, 0.2), r.in(0.31, 0.37), r.in(0.56, 0.62), r.in(0.78, 0.86)]
  for (let i = 0; i < 3; i++) {
    const part = sky.slice(Math.floor(n * cuts[i]), Math.floor(n * (cuts[i + 1] + 0.012)))
    marks.push(stroke(i === 0 ? part.reverse() : part, (i === 1 ? 1.7 : 1.35) * scale, (i === 1 ? 0.92 : 0.8) * tone, { shape: i === 1 ? 'press' : 'lift', dry: i === 1 ? 0.1 : 0.45 }))
  }
  const f = folds(r, sky, base, count, tone, scale)
  marks.push(...f.marks, dabs(f.spots, 0.78 * tone))
  for (let i = 0; i < trees; i++) {
    const [tx, ty] = at(sky, r.in(0.24, 0.8))
    marks.push(...tuft(r, tx, ty + 0.4, r.in(3, 5.4) * scale, 0.75 * tone))
  }
  return patch(marks, { time })
}

// A distant tree: a short trunk and a few flat dabs.
export function tuft(r, x, y, h, tone) {
  const lean = r.in(-0.12, 0.12) * h
  const spots = []
  for (let i = 0; i < 9; i++) {
    const q = r.in(0.35, 1.08)
    spots.push([x + lean * q + r.in(-1, 1) * h * 0.3 * (1.25 - q), y - h * q, r.in(0.12, 0.2) * h, 0, 0.5])
  }
  return [stroke(line([[x, y], [x + lean, y - h]], 0.8), h * 0.07 + 0.12, tone, { shape: 'lift' }), dabs(spots, tone * 0.85)]
}

// Boulders. Never round: three planes, the lower one dark.
export function rock(r, { x, y, w, h, tone = 1 }) {
  const j = (n) => r.in(-n, n)
  const top = [[x, y], [x + w * (0.06 + j(0.03)), y - h * 0.5], [x + w * (0.24 + j(0.04)), y - h * (0.88 + j(0.06))], [x + w * (0.5 + j(0.05)), y - h], [x + w * (0.76 + j(0.04)), y - h * (0.7 + j(0.08))], [x + w * 0.95, y - h * (0.32 + j(0.08))], [x + w, y]]
  const rim = line(top, 0.6).map(([a, b]) => [a, b + 0.35 * drift(a * 0.9 + y)])
  const shape = [...rim, [x + w * 0.6, y + h * 0.06]]
  const edge = [x + w * (0.44 + j(0.06)), y - h * (0.52 + j(0.05))]
  const marks = [
    veil(shape, 1, 'flat'),
    wash(shape, 0.2 * tone, { fade: 'flat', rim: 0.4 }),
    wash(line([edge, [x + w * 0.95, y - h * 0.32], [x + w, y], [x + w * 0.5, y + h * 0.03]], 1), 0.26 * tone, { fade: 'flat', rim: 0 }),
    stroke(rim.slice(0, Math.floor(rim.length * 0.56)), 1.15 * Math.sqrt(h / 12), 0.92 * tone, { shape: 'press', dry: 0.1 }),
    stroke(rim.slice(Math.floor(rim.length * 0.52)), 1.35 * Math.sqrt(h / 12), 0.92 * tone, { shape: 'lift', dry: 0.25 }),
    stroke(line([[x + w * 0.24, y - h * 0.86], edge, [x + w * (0.5 + j(0.05)), y - h * 0.1]], 0.6), 0.75, 0.7 * tone, { shape: 'lift', dry: 0.4 }),
  ]
  for (let i = 0; i < 7; i++) {
    const q = i / 7
    const a = [mix(edge[0], x + w * 0.9, q), mix(edge[1], y - h * 0.3, q)]
    marks.push(stroke(curve([a, [a[0] + w * 0.03, a[1] + h * 0.18], [a[0] + w * (0.02 + j(0.03)), a[1] + h * r.in(0.28, 0.42)]], 0.6), r.in(0.9, 1.8) * Math.sqrt(h / 14), 0.5 * tone, { shape: 'flick', dry: 0.7, fine: i % 2 === 1 }))
  }
  const spots = []
  for (let i = 0; i < 7; i++) {
    const [a, b] = at(rim, r.in(0.12, 0.8))
    spots.push([a + j(0.8), b + j(0.6), r.in(0.35, 0.8), 0, 0.6])
  }
  marks.push(dabs(spots, 0.85 * tone))
  return patch(marks, { time: 1.6 })
}

// Still water: a few long lines with more paper than ink.
export function water(r, { x, w, y0, y1, count = 7, tone = 0.42 }) {
  const marks = []
  for (let i = 0; i < count; i++) {
    const q = count === 1 ? 0.5 : i / (count - 1)
    const y = mix(y0, y1, q) + r.in(-0.6, 0.6)
    const l = r.in(0.24, 0.6) * w * (0.6 + 0.4 * q)
    const s = x + r.in(0, 1) * (w - l)
    const seed = r.in(0, 99)
    const pts = []
    for (let a = 0; a <= l; a += 1.2) pts.push([s + a, y + 0.42 * drift(a * 0.16 + seed) + 0.14 * drift(a * 0.6 + seed)])
    if (pts.length > 3) marks.push(stroke(pts, r.in(0.32, 0.62), tone * r.in(0.7, 1), { shape: 'lift', dry: 0.3 }))
  }
  return patch(marks, { time: 1.8 })
}

// A shore: the near edge of the ground, with a little wash under it and grass in places.
export function shore(r, { x, w, y, rise = 3, tone = 0.8, grass = 5 }) {
  const seed = r.in(0, 99)
  const pts = []
  for (let a = 0; a <= w; a += 1) {
    const ends = Math.sin((Math.PI * a) / w) ** 0.5
    pts.push([x + a, y - rise * ends * (0.6 + 0.4 * drift(a * 0.07 + seed)) + 0.4 * drift(a * 0.5 + seed)])
  }
  const n = pts.length
  const marks = [wash([...pts, [x + w * 0.8, y + 5], [x + w * 0.2, y + 5]], 0.2 * tone, { rim: 0.2 })]
  for (const [a, b] of [[0.04, 0.42], [0.4, 0.72], [0.75, 0.97]]) marks.push(stroke(pts.slice(Math.floor(n * a), Math.floor(n * b)), 0.75, 0.75 * tone, { shape: 'lift', dry: 0.45 }))
  for (let i = 0; i < grass; i++) marks.push(...reeds(r, at(pts, r.in(0.08, 0.92)), r.in(2, 4.4), tone * 0.8))
  return patch(marks, { time: 1.8 })
}

export function reeds(r, [x, y], h, tone) {
  return Array.from({ length: Math.floor(r.in(4, 8)) }, () => {
    const a = r.in(-0.55, 0.55)
    const l = h * r.in(0.6, 1.1)
    const s = x + r.in(-0.9, 0.9)
    return stroke(curve([[s, y], [s + a * l * 0.35, y - l * 0.65], [s + a * l, y - l]], 0.5), 0.34, tone, { shape: 'flick', fine: true })
  })
}

// ---- the three trees -----------------------------------------------------

export function pine(r, { x, y, h, lean = r.pick([-1, 1]) * r.in(0.1, 0.2), tone = 1, time = 3.2 }) {
  const k = h / 50
  const trunk = curve([[x, y], [x + lean * h * 0.55, y - h * 0.26], [x + lean * h * 0.25, y - h * 0.5], [x + lean * h * 0.95, y - h * 0.76], [x + lean * h * 0.8, y - h * 0.98]], 0.8)
  const marks = []
  const wide = 4 * k
  const bark = trunk.map(([a, b], i) => [a, b, 1 - (i / trunk.length) * 0.78])
  marks.push(veil([...bark.map(([a, b, q]) => [a - (wide / 2) * q, b]), ...bark.map(([a, b, q]) => [a + (wide / 2) * q, b]).reverse()], 1, 'flat'))
  marks.push(wash([...bark.map(([a, b, q]) => [a - (wide / 2) * q, b]), ...bark.map(([a, b, q]) => [a + (wide / 2) * q, b]).reverse()], 0.36 * tone, { fade: 'flat', rim: 0 }))
  marks.push(stroke(bark.map(([a, b, q]) => [a - (wide / 2) * q, b]), 1.1 * k, 0.92 * tone, { shape: 'lift', dry: 0.2 }))
  marks.push(stroke(bark.map(([a, b, q]) => [a + (wide / 2) * q, b]), 1.5 * k, 0.95 * tone, { shape: 'lift', dry: 0.3 }))
  // bark: open rings
  for (let i = 0; i < 11; i++) {
    const q = i / 11
    const [a, b, z] = bark[Math.floor(q * (bark.length - 1))]
    const s = wide * 0.3 * z
    const ox = r.in(-0.3, 0.3) * s
    marks.push(stroke(curve([[a + ox - s * 0.7, b], [a + ox, b - s * 0.9], [a + ox + s * 0.7, b - s * 0.1]], 0.4), 0.5 * k, 0.7 * tone, { shape: 'lift', fine: true }))
  }
  // roots
  for (const d of [-1, 1]) marks.push(stroke(curve([[x + d * wide * 0.4, y - 2 * k], [x + d * wide * 1.1, y + 0.4 * k], [x + d * wide * 2, y + 1.2 * k]], 0.6), 1.1 * k, 0.85 * tone, { shape: 'flick', dry: 0.2 }))
  const pads = []
  const arms = [[0.42, -1, 0.3], [0.56, 1, 0.34], [0.68, -1, 0.3], [0.8, 1, 0.25], [0.9, -1, 0.18], [1, 1, 0.08]]
  for (const [q, side, reachOut] of arms) {
    const [a, b] = at(trunk, q)
    const l = reachOut * h * r.in(0.85, 1.15)
    const d = side * Math.sign(lean || 1)
    const end = [a + d * l, b - l * r.in(-0.05, 0.22)]
    marks.push(stroke(curve([[a, b], [a + d * l * 0.45, b - l * r.in(0.02, 0.16)], end], 0.6), 1.25 * k * (1.1 - q * 0.4), 0.92 * tone, { shape: 'lift', dry: 0.1 }))
    pads.push([a + d * l * 0.5, b - l * 0.1 - 1.4 * k, l * 0.55 + 3 * k], [end[0], end[1] - 0.8 * k, l * 0.34 + 3.4 * k])
  }
  for (const [cx, cy, s] of pads) {
    const s0 = r.in(0, 90)
    marks.push(wash(Array.from({ length: 30 }, (_, i) => { const t = (i / 30) * TAU; const q = 0.82 + 0.3 * drift(i * 0.55 + s0); return [cx + Math.cos(t) * s * 0.92 * q, cy + s * 0.02 + Math.sin(t) * s * 0.24 * q] }), 0.17 * tone, { fade: 'flat', rim: 0 }))
    // needles open like a fan from each knuckle
    const fans = Math.max(4, Math.round(s / (1.05 * k)))
    for (let i = 0; i < fans; i++) {
      const t = (i + r.in(0.2, 0.8)) / fans
      const px = cx + (t * 2 - 1) * s * 0.86
      const py = cy + s * 0.24 * (1 - (t * 2 - 1) ** 2) * r.in(-0.8, 0.9) + s * 0.08
      const l = r.in(2.5, 3.7) * k
      for (let n = 0; n < 7; n++) {
        const g = mix(-1.35, 1.35, n / 6) + r.in(-0.1, 0.1)
        marks.push(stroke([[px, py], [px + Math.sin(g) * l * 0.5, py - Math.cos(g) * l * 0.45], [px + Math.sin(g) * l, py - Math.cos(g) * l * 0.84]], 0.42 * k, 0.86 * tone, { shape: 'flick', fine: n % 2 === 1 }))
      }
    }
  }
  return patch(marks, { time })
}

export function bamboo(r, { x, y, h, stems = 4, spread = 26, tone = 1, time = 3 }) {
  const marks = []
  const leaves = []
  for (let i = 0; i < stems; i++) {
    const far = i % 2 === 1
    const t = tone * (far ? 0.38 : 0.86)
    const sx = x + ((i + 0.5) / stems - 0.5) * spread + r.in(-2, 2)
    const lean = r.in(-0.1, 0.16)
    const tall = h * (far ? r.in(0.86, 1) : r.in(0.72, 0.94))
    const wide = (far ? 1.35 : 2) * (h / 80)
    const joints = 6
    let q0 = 0
    for (let j = 0; j < joints; j++) {
      const q1 = q0 + (1 - q0) / (joints - j) * r.in(0.86, 1.08)
      const p = (q) => [sx + lean * tall * q * q, y - tall * q]
      const seg = line([p(q0 + 0.008), p((q0 + q1) / 2), p(Math.min(1, q1) - 0.008)], 0.8)
      marks.push(stroke(seg, wide * (1 - q0 * 0.4), t, { shape: 'press', dry: far ? 0.2 : 0.24 }))
      const [jx, jy] = p(Math.min(1, q1))
      if (j < joints - 1) marks.push(stroke(curve([[jx - wide * 0.7, jy - 0.3], [jx, jy + 0.35], [jx + wide * 0.75, jy - 0.35]], 0.4), 0.5, t, { shape: 'lift' }))
      if (j > 1) {
        const d = r.pick([-1, 1])
        const twig = [[jx, jy], [jx + d * 4, jy - 4.5], [jx + d * 8.5, jy - 6.5]]
        marks.push(stroke(curve(twig, 0.6), 0.42, t, { shape: 'lift' }))
        leaves.push([twig[2], d, t], [twig[1], -d * 0.4, t], [[jx + d * 2, jy - 2.4], d, t * 0.9])
      }
      q0 = q1
    }
    leaves.push([[sx + lean * tall, y - tall], lean > 0 ? 1 : -1, t], [[sx + lean * tall, y - tall + 2], -1, t])
  }
  for (const [[lx, ly], d, t] of leaves) {
    const n = Math.floor(r.in(3, 6))
    for (let i = 0; i < n; i++) {
      const a = d * r.in(0.25, 1.25) + (i - n / 2) * 0.34
      const l = r.in(6, 11) * (h / 85)
      const end = [lx + Math.sin(a) * l, ly + Math.cos(a) * l * 0.8]
      marks.push(stroke(curve([[lx, ly], [mix(lx, end[0], 0.5) + 0.5 * d, mix(ly, end[1], 0.5) - 0.5], end], 0.6), r.in(1.25, 1.9) * (h / 85), t, { shape: 'leaf' }))
    }
  }
  return patch(marks, { time })
}

export function plum(r, { x, y, h, lean = r.pick([-1, 1]), tone = 1, time = 3.2 }) {
  const marks = []
  const blossoms = []
  const limb = (from, angle, long, wide, depth) => {
    // plum wood turns at a corner and never sweeps
    const pts = [from]
    let a = angle
    let [px, py] = from
    const steps = 3
    for (let i = 0; i < steps; i++) {
      const l = (long / steps) * r.in(0.8, 1.2)
      px += Math.sin(a) * l
      py -= Math.cos(a) * l
      pts.push([px, py])
      a += r.in(0.25, 0.55) * (i % 2 ? -1 : 1) * (depth % 2 ? 1 : -1)
    }
    const path = line(pts, 0.7).map(([a1, b1], i) => [a1 + 0.35 * drift(i * 0.3 + px), b1 + 0.35 * drift(i * 0.33 + py)])
    marks.push(stroke(path, wide, tone * (depth ? 0.9 : 0.94), { shape: 'lift', dry: depth === 0 ? 0.5 : depth === 1 ? 0.25 : 0 }))
    if (depth < 3) {
      const kids = depth === 0 ? 5 : depth === 1 ? 3 : 2
      for (let i = 0; i < kids; i++) {
        const q = mix(0.34, 1, (i + r.in(0.3, 0.9)) / kids)
        const s = i % 2 ? 1 : -1
        limb(at(path, q), angle * 0.6 + s * r.in(0.35, 0.95), long * r.in(0.42, 0.62), wide * 0.42, depth + 1)
      }
    }
    if (depth > 0) for (let i = 0; i < (depth === 3 ? 1 : 2); i++) if (r() < 0.8) blossoms.push(at(path, r.in(0.3, 1)))
  }
  limb([x, y], lean * 0.22, h * 0.72, 4.4 * (h / 60), 0)
  const petals = []
  const rims = []
  const hearts = []
  for (const [bx, by] of blossoms) {
    const s = r.in(0.75, 1.2) * (h / 55)
    const turn = r.in(0, 2)
    const open = r() > 0.28
    const n = open ? 5 : 2
    for (let i = 0; i < n; i++) {
      const a = turn + (i / 5) * TAU
      petals.push([bx + Math.cos(a) * s, by + Math.sin(a) * s * 0.9, s * 0.72, a, 0.86])
    }
    if (open) {
      hearts.push([bx, by, s * 0.24, 0, 1])
      for (let i = 0; i < 4; i++) { const a = turn + 0.6 + i * 1.6; rims.push([bx + Math.cos(a) * s * 0.62, by + Math.sin(a) * s * 0.62, s * 0.13, 0, 1]) }
    }
  }
  marks.push(dabs(petals, 0.3 * tone, { red: true }), dabs(hearts, 0.85 * tone), dabs(rims, 0.75 * tone, { fine: true }))
  return patch(marks, { time })
}
