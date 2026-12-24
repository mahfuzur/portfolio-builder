import { hash, seeded } from './strokes'
import { mix } from './pigments'

/*
 * The canvas at the top of the page, composed around wherever the name landed.
 * The boxes are in CSS pixels: the bare field, the taped corner, and one per line of the name.
 */
export function heroStrokes(P, { W, H, lines, field, card, mirror }) {
  // a page that reads from the right gets the same picture turned round
  const box = (r) => (mirror ? { ...r, x: W - r.x - r.w } : r)
  const f = box(field)
  const names = lines.map(box)
  const last = names[names.length - 1]
  const first = names[0]
  const lh = names.length > 1 ? last.y - first.y : last.h * 0.86
  const L = f.x - f.w * 0.08
  const R = f.x + f.w * 1.05
  const wide = f.w > 760 && f.w > f.h && !(card?.w > f.w * 0.9)
  // on a tall screen the text sits across the bottom, so the picture stops above it
  const bottom = wide || !card ? f.y + f.h : card.y
  const nameEnd = Math.max(last.y + last.h * 0.8 + lh * 0.24, f.y + (bottom - f.y) * 0.46)
  const S = (pts, r, c, at, d, more) => ({ p: pts.map(([x, y]) => [(mirror ? W - x : x) / W, y / H]), r: r / H, c, at, d, ...more })
  const out = []

  // blue goes in first, across the lettering, back and forth
  const top = f.y - 10
  const rows = Math.max(3, Math.min(6, Math.round((nameEnd - top) / Math.max(lh * 0.5, 60))))
  const gap = (nameEnd - top) / rows
  for (let i = 0; i < rows; i++) {
    const y = top + gap * (i + 0.5)
    const flip = i % 2
    const x0 = flip ? R : L
    const x1 = flip ? L : R
    out.push(
      S([[x0, y + gap * 0.1], [L + (R - L) * 0.35, y - gap * 0.14], [L + (R - L) * 0.7, y + gap * 0.1], [x1, y - gap * 0.05]], gap * 0.74, i % 3 === 1 ? P.PRU : P.DEEP, 0.15 + i * 0.26, 0.85, { dry: i === rows - 1 ? 0.4 : 0.12, seed: i * 2.1 + 1 })
    )
  }
  const t = 0.15 + rows * 0.26

  // then the ground below it, which is where the picture opens up
  const low = bottom - nameEnd
  const x = (k) => f.x + f.w * k
  const y = (k) => nameEnd + low * k
  const u = Math.min(low, f.w * (wide ? 0.32 : 0.8))
  out.push(
    S([[x(wide ? 0.3 : -0.06), y(0.22)], [x(0.6), y(0.12)], [x(1.05), y(0.24)]], u * 0.17, P.CEL, t, 0.9, { seed: 2.2 }),
    S([[x(1.06), y(0.56)], [x(0.74), y(0.47)], [x(wide ? 0.42 : 0.04), y(0.6)]], u * 0.21, P.NAP, t + 0.25, 0.9, { seed: 5.4 }),
    S([[x(wide ? 0.46 : -0.04), y(0.92)], [x(0.78), y(0.85)], [x(1.05), y(0.94)]], u * 0.17, P.OCHRE, t + 0.45, 0.9, { seed: 7.9 })
  )
  // one red gesture, up out of the ground and into the blue
  if (wide) {
    // it keeps clear of the last line of the name when there is room beside it
    const clear = last.x + last.w + f.w * 0.1
    const rx = clear < x(0.88) ? Math.max(clear, x(0.8)) : x(0.84)
    const reach = clear < x(0.88) ? last.y + lh * 0.3 : y(0.02)
    out.push(
      S([[x(0.54), y(0.9)], [x(0.7), y(0.44)], [rx, reach], [x(0.965), reach - lh * 0.08]], Math.max(lh * 0.23, f.h * 0.055), P.VER, t + 0.8, 1.35, { seed: 3.3, dry: 0.95, body: 1.2 })
    )
  } else {
    out.push(
      S([[x(0.04), y(0.66)], [x(0.34), y(0.24)], [x(0.74), y(0.1)], [x(0.9), y(0.42)], [x(0.6), y(0.7)]], u * 0.13, P.VER, t + 0.8, 1.35, { seed: 3.3, dry: 0.95, body: 1.2 })
    )
  }
  // and the blue runs
  const rand = seeded(41)
  for (let i = 0; i < (wide ? 7 : 4); i++) {
    const dx = x(0.08 + (wide ? 0.58 : 0.8) * rand())
    const len = low * (0.16 + rand() * 0.34)
    out.push(S([[dx, nameEnd - gap * 0.3], [dx + 1, nameEnd + len]], 3 + rand() * 3.5, [P.DEEP[0]], t + (wide ? 0.5 : 1.6) + rand() * 0.7, 1.4 + rand() * 1.1, { run: true, dry: 0, body: 1.1 }))
  }
  return out
}

/* The study on the easel: a sailing boat, first drawn, then painted, then corrected. 4:5. */
export const STUDY_STAGES = [0, 4.6, 8]
export const study = (P) => [
  { p: [[-0.1, 0.08], [0.5, 0.05], [1.1, 0.09]], r: 0.1, c: P.CEL, at: 0, d: 0.6 },
  { p: [[1.1, 0.24], [0.5, 0.22], [-0.1, 0.25]], r: 0.1, c: P.CEL, at: 0.3, d: 0.6 },
  { p: [[-0.1, 0.41], [0.5, 0.38], [1.1, 0.42]], r: 0.1, c: P.NAP, at: 0.6, d: 0.6 },
  { p: [[1.1, 0.55], [0.5, 0.54], [-0.1, 0.56]], r: 0.07, c: P.NAP, at: 0.9, d: 0.6 },
  { p: [[-0.1, 0.64], [0.3, 0.625], [0.7, 0.64], [1.1, 0.625]], r: 0.035, c: P.SAGE, at: 1.15, d: 0.5 },
  { p: [[1.1, 0.74], [0.5, 0.725], [-0.1, 0.74]], r: 0.075, c: P.PRU, at: 1.4, d: 0.6, dry: 0.3 },
  { p: [[-0.1, 0.86], [0.5, 0.84], [1.1, 0.87]], r: 0.08, c: P.DEEP, at: 1.7, d: 0.6, dry: 0.3 },
  { p: [[1.1, 0.97], [0.5, 0.96], [-0.1, 0.98]], r: 0.07, c: P.DEEP, at: 1.95, d: 0.6, dry: 0.3 },
  // sails, from the mast outwards
  { p: [[0.545, 0.2], [0.56, 0.42], [0.565, 0.645]], r: 0.032, c: P.LINEN, at: 2.4, d: 0.4, dry: 0.12, body: 1.2 },
  { p: [[0.575, 0.27], [0.625, 0.45], [0.65, 0.645]], r: 0.036, c: P.LINEN, at: 2.55, d: 0.4, dry: 0.12, body: 1.2 },
  { p: [[0.6, 0.34], [0.69, 0.5], [0.745, 0.635]], r: 0.032, c: P.LINEN, at: 2.7, d: 0.4, dry: 0.15, body: 1.2 },
  { p: [[0.475, 0.25], [0.445, 0.45], [0.43, 0.64]], r: 0.03, c: P.OCHRE, at: 2.9, d: 0.35, dry: 0.15, body: 1.2 },
  { p: [[0.455, 0.36], [0.4, 0.5], [0.365, 0.64]], r: 0.034, c: P.OCHRE, at: 3, d: 0.35, dry: 0.15, body: 1.2 },
  { p: [[0.435, 0.42], [0.365, 0.54], [0.3, 0.635]], r: 0.03, c: P.OCHRE, at: 3.1, d: 0.35, dry: 0.15, body: 1.2 },
  { p: [[0.51, 0.7], [0.51, 0.13]], r: 0.0075, c: P.INKS, at: 3.2, d: 0.35, dry: 0 },
  { p: [[0.52, 0.142], [0.58, 0.152], [0.64, 0.14]], r: 0.016, c: P.VER, at: 3.45, d: 0.2, dry: 0, taper: true },
  { p: [[0.14, 0.695], [0.28, 0.745], [0.5, 0.76], [0.74, 0.745], [0.9, 0.685]], r: 0.036, c: P.INKS, at: 3.4, d: 0.5, dry: 0.1, body: 1.2 },
  // a stray mark, left in on purpose
  { p: [[0.14, 0.87], [0.4, 0.835]], r: 0.024, c: P.VER, at: 4.15, d: 0.35, dry: 0.5 },
  // the correction: work the stray mark back in, then the last lights
  { p: [[0.04, 0.87], [0.3, 0.845], [0.58, 0.835]], r: 0.048, c: P.PRU, at: 5.7, d: 0.6, dry: 0.05 },
  { p: [[0.52, 0.85], [0.28, 0.865], [0.06, 0.86]], r: 0.042, c: P.DEEP, at: 6.1, d: 0.5, dry: 0.4 },
  { p: [[0.42, 0.825], [0.55, 0.815], [0.7, 0.825]], r: 0.012, c: P.LINEN, at: 6.6, d: 0.4, taper: true },
  { p: [[0.48, 0.872], [0.57, 0.867], [0.65, 0.873]], r: 0.01, c: P.NAP, at: 6.85, d: 0.3, taper: true },
  { p: [[0.19, 0.71], [0.34, 0.745], [0.54, 0.753]], r: 0.007, c: P.VER, at: 7.1, d: 0.5, dry: 0.2, taper: true },
]

/* ---------- small works ---------- */

const pick = (rand, list) => list[Math.floor(rand() * list.length)]

// Each composition is a way of arranging marks: (P, rand) => strokes. The title decides everything in it.
const COMPOSITIONS = [
  function bands(P, rand) {
    const cs = [P.PRU, P.NAP, P.CEL, P.DEEP, P.OCHRE, P.SAGE]
    const n = 4 + Math.floor(rand() * 3)
    const from = Math.floor(rand() * 6)
    const tilt = (rand() - 0.5) * 0.12
    const out = []
    for (let i = 0; i < n; i++) {
      const y = 0.09 + (0.82 * i) / (n - 1)
      const flip = i % 2
      out.push({ p: [[flip ? 1.08 : -0.08, y + tilt], [0.5, y - 0.02], [flip ? -0.08 : 1.08, y - tilt]], r: (0.55 / n) * (0.8 + rand() * 0.5), c: cs[(from + i) % 6], at: i * 0.2, d: 0.6, dry: 0.5 })
    }
    const x = 0.24 + rand() * 0.5
    out.push({ p: [[x, 0.88], [x + 0.05, 0.5], [x + (rand() - 0.5) * 0.3, 0.1]], r: 0.05 + rand() * 0.03, c: P.VER, at: n * 0.2 + 0.2, d: 0.6, dry: 0.7, body: 1.2 })
    return out
  },
  function uprights(P, rand) {
    const out = [
      { p: [[-0.08, 0.3], [1.08, 0.26]], r: 0.3, c: P.LINEN, at: 0, d: 0.5, dry: 0.1 },
      { p: [[1.08, 0.78], [-0.08, 0.8]], r: 0.28, c: P.CEL, at: 0.15, d: 0.5, dry: 0.1 },
    ]
    const n = 6 + Math.floor(rand() * 5)
    const red = Math.floor(rand() * n)
    for (let i = 0; i < n; i++) {
      const x = 0.1 + (0.8 * i) / (n - 1)
      const top = 0.08 + rand() * 0.42
      out.push({ p: [[x + (rand() - 0.5) * 0.04, 0.94 - rand() * 0.14], [x, 0.5], [x + (rand() - 0.5) * 0.05, top]], r: (0.3 / n) * (0.8 + rand() * 0.7), c: i === red ? P.VER : pick(rand, [P.PRU, P.DEEP, P.PRU, P.MID, P.OCHRE]), at: 0.5 + i * 0.12, d: 0.4, dry: 0.6, body: 1.1 })
    }
    return out
  },
  function loop(P, rand) {
    const ground = pick(rand, [P.NAP, P.CEL, P.PRU])
    const dark = ground === P.PRU
    const out = [0.14, 0.5, 0.86].map((y, i) => ({ p: [[i % 2 ? 1.08 : -0.08, y], [0.5, y - 0.03], [i % 2 ? -0.08 : 1.08, y]], r: 0.22, c: ground, at: i * 0.18, d: 0.5, dry: 0.15 }))
    const turns = 1.5 + rand() * 1.4
    const pts = []
    const a0 = rand() * 6.3
    for (let i = 0; i <= 30; i++) {
      const f = i / 30
      const a = a0 + f * turns * Math.PI * 2
      const r = 0.36 - 0.2 * f
      pts.push([0.5 + Math.cos(a) * r + (f - 0.5) * 0.14, 0.5 + Math.sin(a) * r * 1.02])
    }
    out.push({ p: pts, r: 0.055 + rand() * 0.03, c: dark ? P.NAP : P.PRU, at: 0.65, d: 1.3, dry: 0.6, body: 1.2 })
    const a = rand() * 6.3
    out.push({ p: [[0.5 + Math.cos(a) * 0.1, 0.5 + Math.sin(a) * 0.1], [0.5 + Math.cos(a) * 0.12 + 0.07, 0.52 + Math.sin(a) * 0.1]], r: 0.09, c: P.VER, at: 1.9, d: 0.25, dry: 0.2, body: 1.25 })
    return out
  },
  function blocks(P, rand) {
    const cs = [P.PRU, P.NAP, P.LINEN, P.CEL, P.DEEP, P.OCHRE, P.SAGE]
    const cols = 2 + Math.floor(rand() * 2)
    const rows = 3 + Math.floor(rand() * 2)
    const red = Math.floor(rand() * cols * rows)
    const out = []
    let k = Math.floor(rand() * 7)
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c
        const y = (r + 0.5) / rows + (rand() - 0.5) * 0.03
        const x0 = c / cols + 0.05
        const x1 = (c + 1) / cols - 0.05
        out.push({ p: [[x0, y], [(x0 + x1) / 2, y - 0.012], [x1, y + 0.01]], r: (0.5 / rows) * 0.92, c: i === red ? P.VER : cs[(k += 1 + Math.floor(rand() * 2)) % 7], at: i * 0.13, d: 0.35, dry: 0.45, body: 1.1 })
      }
    return out
  },
  function sweeps(P, rand) {
    const out = [
      { p: [[-0.08, 0.2], [1.08, 0.16]], r: 0.24, c: P.PRU, at: 0, d: 0.5, dry: 0.2 },
      { p: [[1.08, 0.52], [-0.08, 0.5]], r: 0.24, c: P.DEEP, at: 0.15, d: 0.5, dry: 0.2 },
      { p: [[-0.08, 0.86], [1.08, 0.84]], r: 0.24, c: P.PRU, at: 0.3, d: 0.5, dry: 0.2 },
    ]
    const n = 4 + Math.floor(rand() * 3)
    const flip = rand() < 0.5
    const cs = [P.NAP, P.CEL, P.VER, P.LINEN, P.OCHRE, P.CEL]
    const from = Math.floor(rand() * 6)
    for (let i = 0; i < n; i++) {
      const o = -0.25 + (1.1 * i) / n
      const p = [[o - 0.1, 1.02], [o + 0.22, 0.6 - rand() * 0.1], [o + 0.62, -0.04]]
      out.push({ p: flip ? p.map(([x, y]) => [1 - x, y]) : p, r: 0.035 + rand() * 0.06, c: cs[(from + i) % 6], at: 0.7 + i * 0.2, d: 0.6, dry: 0.8, body: 1.15 })
    }
    return out
  },
  function shoal(P, rand) {
    const ground = [[P.CEL, P.SAGE, P.PRU], [P.PRU, P.MID, P.DEEP], [P.NAP, P.OCHRE, P.NAP]][Math.floor(rand() * 3)]
    const out = ground.map((c, i) => ({ p: [[i % 2 ? 1.08 : -0.08, 0.15 + i * 0.35], [0.5, 0.12 + i * 0.35], [i % 2 ? -0.08 : 1.08, 0.16 + i * 0.35]], r: 0.22, c, at: i * 0.18, d: 0.55, dry: 0.2 }))
    const n = 34 + Math.floor(rand() * 40)
    const wave = 4 + rand() * 5
    const phase = rand() * 6
    const cs = ground[0] === P.NAP ? [P.PRU, P.DEEP, P.VER, P.LINEN] : [P.LINEN, P.NAP, P.VER, P.NAP, P.LINEN]
    for (let i = 0; i < n; i++) {
      const f = (i + rand()) / n
      const y = 0.5 + 0.24 * Math.sin(f * wave + phase) + (rand() - 0.5) * 0.34
      const slope = 0.03 * Math.cos(f * wave + phase)
      const l = 0.03 + rand() * 0.025
      out.push({ p: [[0.04 + f * 0.92 - l, y - slope], [0.04 + f * 0.92, y], [0.04 + f * 0.92 + l, y + slope]], r: 0.02 + rand() * 0.018, c: pick(rand, cs), at: 0.75 + f * 1.3, d: 0.14, dry: 0.4, body: 1.3, taper: true })
    }
    return out
  },
]
const LOOKS = ['Horizontal bands crossed by one red stroke', 'A row of upright strokes', 'One long looping stroke', 'A patchwork of short, square strokes', 'Diagonal sweeps over blue', 'A shoal of small bright marks']

// Every title keeps its own picture; a neighbour with the same composition is moved on to the next.
export function studies(titles) {
  const used = []
  return titles.map((title, i) => {
    const seed = hash(`${title}#${titles.slice(0, i).filter((t) => t === title).length}`)
    let k = seed % COMPOSITIONS.length
    for (let n = 0; n < COMPOSITIONS.length && used.slice(-4).includes(k); n++) k = (k + 1) % COMPOSITIONS.length
    used.push(k)
    return { seed, k, ratio: [0.82, 1, 1.22, 0.9, 1.1][(seed >>> 8) % 5], label: LOOKS[k] }
  })
}
export const smallWork = (P, { seed, k }) => {
  const rand = seeded(seed)
  return COMPOSITIONS[k](P, rand).map((s) => ({ seed: rand() * 11, ...s }))
}

/* A long picture that is still being worked on: paint thins out to pencil towards the end. */
export function unfinished(P, title) {
  const seed = hash(title)
  return ({ w, h }) => {
    const rand = seeded(seed)
    const tall = w < h * 1.6
    const n = tall ? 4 : 6
    const cs = [P.DEEP, P.PRU, P.MID, P.SAGE, P.CEL, P.NAP]
    const out = []
    const edge = (i) => 0.5 + 0.2 * Math.sin(i * 2.3 + (seed % 7)) + (rand() - 0.5) * 0.08
    for (let i = 0; i < n; i++) {
      const y = 0.1 + (0.8 * i) / (n - 1)
      out.push({ p: [[-0.04, y + (rand() - 0.5) * 0.05], [0.25, y - 0.03], [edge(i), y + (rand() - 0.5) * 0.05]], r: 0.56 / n, c: cs[(i + (seed % 3)) % 6], at: i * 0.22, d: 0.8, dry: 0.95, seed: rand() * 11 })
    }
    const m = tall ? 5 : 9
    for (let i = 0; i < m; i++) {
      const x = 0.05 + (0.6 * (i + rand() * 0.5)) / m
      const top = 0.14 + rand() * 0.4
      out.push({ p: [[x, 0.84 - rand() * 0.15], [x + 0.012, (top + 0.8) / 2], [x + 0.03, top]], r: 0.022 + rand() * 0.035, c: i % 4 === 2 ? P.VER : pick(rand, [P.NAP, P.LINEN, P.CEL, P.OCHRE]), at: 1.5 + i * 0.13, d: 0.4, dry: 0.7, body: 1.2, seed: rand() * 11 })
    }
    return out
  }
}

/* One kite for each thing the person does outside work, on a wind from the left. */
export const kites = (P, n) => ({ w, h }) => {
  const rand = seeded(n * 17 + 5)
  const out = []
  const k = w / h
  const cs = [P.PRU, P.VER, P.LINEN, P.SAGE, P.MID]
  const others = [P.CEL, P.LINEN, P.PRU, P.VER, P.LINEN]
  const size = Math.min(0.2, (0.36 * k) / n)
  for (let i = 0; i < n; i++) {
    const cx = (i + 0.62) / (n + 0.25)
    const cy = 0.3 + (i % 2 ? 0.16 : 0) + (rand() - 0.5) * 0.06
    const a = 0.35 + (rand() - 0.5) * 0.3
    // u runs down the kite's spine, v across it, both in kite sizes
    const at = (u, v) => [cx + ((-Math.sin(a) * u + Math.cos(a) * v) * size) / k, cy + (Math.cos(a) * u + Math.sin(a) * v) * size]
    const t = 0.2 + i * 0.35
    // four panels, each laid in with strokes that run along its outer edge
    ;[
      [-0.8, -0.74, cs],
      [-0.8, 0.74, others],
      [1.72, -0.74, cs],
      [1.72, 0.74, others],
    ].forEach(([tip, side, c], j) =>
      [0.84, 0.52, 0.2].forEach((f, q) =>
        out.push({ p: [at(-0.25 + tip * f, side * 0.03), at(-0.25, side * f)], r: size * (q === 2 ? 0.14 : 0.125) * (j > 1 ? 1.12 : 0.95), c: c[i % 5], at: t + j * 0.08 + q * 0.04, d: 0.25, dry: 0.1, body: 1.15, seed: rand() * 10 })
      )
    )
    out.push(
      { p: [at(-1.05, 0), at(1.55, 0)], r: size * 0.028, c: P.INKS, at: t + 0.5, d: 0.2, dry: 0 },
      { p: [at(-0.25, -0.72), at(-0.32, 0), at(-0.25, 0.72)], r: size * 0.028, c: P.INKS, at: t + 0.55, d: 0.2, dry: 0 }
    )
    // the tail, with a few bows, and the string
    const tail = [at(1.55, 0), at(2.1, 0.22), at(2.6, -0.12), at(3.1, 0.18)]
    out.push({ p: tail, r: size * 0.03, c: P.INKS, at: t + 0.7, d: 0.35, dry: 0.1, steady: true })
    tail.slice(1).forEach(([x, y], j) => out.push({ p: [[x - (size * 0.14) / k, y - size * 0.05], [x + (size * 0.14) / k, y + size * 0.05]], r: size * 0.075, c: j % 2 ? others[i % 5] : P.VER, at: t + 0.85 + j * 0.08, d: 0.1, dry: 0, taper: true, body: 1.2 }))
    out.push({ p: [at(-0.25, 0), [cx - 0.35 / n, 0.8], [cx - 0.9 / n - 0.03, 1.04]], r: size * 0.014, c: P.INKS, at: t + 0.75, d: 0.5, dry: 0.2, steady: true })
  }
  return out
}

// The tones of one family of skills: the same pigment, let down with more and more white.
export const FAMILIES = ['prussian', 'vermilion', 'naples', 'celadon']
export function tones(P, family, i, n) {
  const base = [P.PRU, P.VER, P.OCHRE, P.SAGE][family % 4]
  const t = n > 1 ? (i / (n - 1)) * 0.62 : 0
  return base.map((c) => mix(c, P.LINEN[0], t))
}
