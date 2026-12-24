// What stands in the clearing: one prop for the résumé's first interest that
// match.js knows, or a bench. Drawn around its own middle, seen from the south.
import { AMBER, BRICK, DARK_WOOD, INK, LIME, OCHRE, PALE_WOOD, SEA, SLATE, STONE, WOOD, slab } from './kit.js'

const RUG = '#c9b590'

function stool(k, x, z, color = BRICK) {
  k.cyl(0.22, 0.22, 0.08, color, x, 0.42, z, 9)
  for (const a of [0.5, 2.6, 4.7]) k.beam([x + Math.cos(a) * 0.12, 0.44, z + Math.sin(a) * 0.12], [x + Math.cos(a) * 0.2, 0.05, z + Math.sin(a) * 0.2], 0.05, WOOD)
}
function table(k, x, z, w, d, h = 0.8) {
  k.box(w, 0.08, d, PALE_WOOD, x, h, z)
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.08, h, 0.08, WOOD, x + a * (w / 2 - 0.1), 0.05, z + b * (d / 2 - 0.1))
}
function deck(k, w = 4.2, d = 2.7) {
  k.box(w, 0.12, d, '#8a6a4c', 0, -0.05, 0)
  const n = Math.round(w / 0.42)
  for (let i = 0; i < n; i++) k.box(w / n - 0.04, 0.03, d - 0.06, i % 2 ? '#b08a5e' : '#a37e53', -w / 2 + ((i + 0.5) * w) / n, 0.07, 0)
}

function swim(k, glow) {
  deck(k)
  // a changing hut in stripes
  k.group(-0.75, 0.1, -0.45, 0.12, () => {
    for (let i = 0; i < 7; i++) k.box(0.22, 1.75, 1.3, i % 2 ? LIME : SEA, -0.66 + i * 0.22, 0, 0)
    k.tri([-0.77, 1.75, 0.65], [0.77, 1.75, 0.65], [0, 2.4, 0.65], LIME)
    k.tri([0.77, 1.75, -0.65], [-0.77, 1.75, -0.65], [0, 2.4, -0.65], LIME)
    k.group(0, 0, 0, Math.PI / 2, () => k.gable(1.7, 0.78, 1.95, BRICK, 0, 1.68, 0))
    k.box(0.62, 1.4, 0.06, LIME, 0, 0, 0.66)
    k.box(0.5, 1.3, 0.07, '#efe0c0', 0, 0, 0.68)
    glow.box(0.2, 0.2, 0.05, AMBER, 0, 0.98, 0.71)
    k.cyl(0.1, 0.1, 0.04, SEA, 0, 1.98, 0.68, 8, Math.PI / 2)
  })
  // a ring on a post, a towel on a rail, a board
  k.box(0.1, 1.5, 0.1, WOOD, 0.75, 0.1, -0.3)
  for (let i = 0; i < 12; i++) {
    const p = (a) => [0.75 + Math.cos(a) * 0.34, 1.12 + Math.sin(a) * 0.34, -0.18]
    k.beam(p((i / 12) * Math.PI * 2), p(((i + 1.15) / 12) * Math.PI * 2), 0.15, i % 3 ? LIME : BRICK)
  }
  for (const x of [1.2, 1.95]) k.box(0.07, 0.95, 0.07, WOOD, x, 0.1, 0.3)
  k.box(0.85, 0.06, 0.06, WOOD, 1.575, 1.0, 0.3)
  k.box(0.46, 0.62, 0.08, OCHRE, 1.55, 0.46, 0.3)
  for (const y of [0.56, 0.72]) k.box(0.47, 0.06, 0.09, LIME, 1.55, y, 0.3)
  k.ball(0.24, [BRICK, LIME, SEA], 0.55, 0.32, 0.8, 1)
  k.box(0.7, 0.05, 1.1, '#e9b9a0', -0.9, 0.1, 0.75, 0, 0.3, 0)
}

function garden(k, glow) {
  for (const [x, z, c] of [[-1.3, 0.55, '#d8453a'], [0.1, 0.75, '#eab648'], [-1.2, -0.55, '#9a5b8f']]) {
    k.box(1.2, 0.3, 0.8, WOOD, x, -0.05, z)
    k.box(1.08, 0.06, 0.68, '#5b4032', x, 0.22, z)
    for (let i = 0; i < 6; i++) {
      const px = x - 0.4 + (i % 3) * 0.4
      const pz = z - 0.16 + Math.floor(i / 3) * 0.32
      k.beam([px, 0.25, pz], [px, 0.95, pz], 0.03, PALE_WOOD)
      k.ball(0.17, i % 2 ? '#5e9148' : '#77a553', px, 0.55, pz, 0, 1, 1.4, 1)
      k.ball(0.07, c, px + 0.13, 0.5 + (i % 3) * 0.13, pz + 0.1, 0)
    }
  }
  // a shed, a barrow and a can
  k.group(1.35, 0, -0.55, -0.2, () => {
    k.box(1.3, 1.45, 1.1, '#6f9a94', 0, 0, 0)
    k.gableEnds(1.3, 0.5, 1.1, '#6f9a94', 0, 1.45, 0)
    k.gable(1.6, 0.62, 1.5, SLATE, 0, 1.38, 0)
    k.box(0.52, 1.15, 0.06, LIME, -0.25, 0, 0.56)
    glow.box(0.3, 0.32, 0.05, AMBER, 0.36, 0.72, 0.56)
  })
  k.box(0.7, 0.26, 0.5, BRICK, 1.1, 0.24, 0.9, 0, 0.3, 0)
  k.cyl(0.17, 0.17, 0.08, INK, 0.72, 0.12, 1.0, 10, Math.PI / 2)
  for (const s of [-1, 1]) k.beam([1.4, 0.36, 0.8 + s * 0.2], [1.95, 0.5, 0.6 + s * 0.2], 0.05, WOOD)
  for (let i = 0; i < 4; i++) k.ball(0.13, '#5e9148', 0.95 + (i % 2) * 0.26, 0.56, 0.8 + Math.floor(i / 2) * 0.2, 0)
}

function tent(k, glow) {
  const W = 1.15
  const H = 1.7
  const D = 1.3
  const cloth = [OCHRE, '#d0913a']
  k.group(-0.65, 0, -0.35, 0.35, () => {
    for (const s of [-1, 1]) {
      const a = [s * W, 0.05, D]
      const b = [s * W, 0.05, -D]
      const c = [0, H, -D]
      const d = [0, H, D]
      s > 0 ? k.quad(a, b, c, d, cloth[0]) : k.quad(a, d, c, b, cloth[1])
      s > 0 ? k.quad(a, d, c, b, '#b87d2f') : k.quad(a, b, c, d, '#b87d2f')
      // the door flaps, tied back
      k.tri([s * W, 0.05, D], [0, H, D], [s * 0.45, 0.05, D + 0.12], LIME)
      k.tri([s * W, 0.05, D], [s * 0.45, 0.05, D + 0.12], [0, H, D], LIME)
      k.beam([0, H, s * D], [0, 0, s * (D + 0.9)], 0.025, LIME)
    }
    k.tri([-W, 0.05, -D], [0, H, -D], [W, 0.05, -D], cloth[1])
    k.beam([0, H, -D - 0.1], [0, H, D + 0.1], 0.06, WOOD)
    k.box(0.7, 0.14, 1.5, SEA, 0, 0.05, 0.1)
    glow.ball(0.11, AMBER, 0, 1.15, 0.7, 1)
  })
  // a fire, a log, a pack and two sticks
  for (let i = 0; i < 7; i++) k.ball(0.13, STONE, 1.15 + Math.cos(i * 0.9) * 0.42, 0.04, 0.55 + Math.sin(i * 0.9) * 0.42, 0)
  for (let i = 0; i < 3; i++) k.beam([1.15 + Math.cos(i * 2.1) * 0.28, 0.05, 0.55 + Math.sin(i * 2.1) * 0.28], [1.15 - Math.cos(i * 2.1) * 0.08, 0.4, 0.55 - Math.sin(i * 2.1) * 0.08], 0.09, DARK_WOOD)
  glow.cone(0.17, 0.44, '#ff9a4a', 1.15, 0.12, 0.55, 5)
  k.cyl(0.2, 0.22, 1.2, WOOD, 1.7, -0.4, -0.3, 8, Math.PI / 2, 0.9, 0)
  k.box(0.42, 0.56, 0.3, BRICK, 0.6, 0.02, -0.75, -0.15, 0.2, 0)
  k.cyl(0.12, 0.12, 0.46, LIME, 0.6, 0.6, -0.78, 8, 0, 0, Math.PI / 2)
  for (const x of [0.98, 1.1]) k.beam([x, 0, -0.5], [x - 0.16, 1.15, -0.85], 0.035, PALE_WOOD)
}

function bicycle(k, glow) {
  k.box(3.4, 0.1, 1.8, RUG, 0, -0.05, 0)
  const wheel = (x) => {
    for (let i = 0; i < 14; i++) {
      const p = (a) => [x + Math.cos(a) * 0.5, 0.58 + Math.sin(a) * 0.5, 0.2]
      k.beam(p((i / 14) * Math.PI * 2), p(((i + 1.1) / 14) * Math.PI * 2), 0.075, INK)
      if (i % 2) k.beam([x, 0.58, 0.2], p((i / 14) * Math.PI * 2), 0.018, LIME)
    }
  }
  wheel(-0.85)
  wheel(0.75)
  const A = [-0.85, 0.58, 0.2]
  const B = [-0.12, 0.55, 0.2]
  const C = [-0.38, 1.22, 0.2]
  const D = [0.5, 1.26, 0.2]
  for (const [a, b] of [[A, B], [B, C], [C, A], [C, D], [B, D]]) k.beam(a, b, 0.075, BRICK)
  k.beam([0.42, 1.48, 0.2], [0.75, 0.58, 0.2], 0.075, BRICK)
  k.beam([0.42, 1.48, 0.0], [0.42, 1.48, 0.44], 0.06, INK)
  k.beam(C, [-0.44, 1.4, 0.2], 0.06, INK)
  k.box(0.34, 0.08, 0.2, DARK_WOOD, -0.46, 1.4, 0.2)
  k.cyl(0.15, 0.15, 0.05, OCHRE, -0.12, 0.52, 0.27, 9, Math.PI / 2)
  k.box(0.36, 0.28, 0.4, PALE_WOOD, 0.75, 1.2, 0.2)
  // a rail to lean on, and a signpost
  for (const x of [-1.1, 1.0]) k.box(0.09, 0.8, 0.09, WOOD, x, 0, -0.2)
  k.box(2.3, 0.08, 0.08, WOOD, -0.05, 0.76, -0.2)
  k.box(0.12, 2.3, 0.12, WOOD, 1.7, 0, -0.5)
  k.box(0.9, 0.24, 0.06, SEA, 1.95, 1.85, -0.42, 0, 0.15, 0)
  k.box(0.8, 0.24, 0.06, OCHRE, 1.5, 1.5, -0.42, 0, -0.15, 0)
  glow.ball(0.12, AMBER, 1.7, 2.4, -0.5, 1)
}

function music(k, glow) {
  k.cyl(1.9, 1.95, 0.14, '#8a6a4c', 0, -0.03, 0, 10)
  k.cyl(1.82, 1.82, 0.03, '#b08a5e', 0, 0.11, 0, 10)
  // a small bandstand roof on four posts
  for (const x of [-1.25, 1.25]) for (const z of [-0.95, 0.95]) k.box(0.1, 2.25, 0.1, LIME, x, 0.1, z)
  k.cone(2.15, 0.9, [BRICK, BRICK, LIME, LIME], 0, 2.32, 0, 8, Math.PI / 8)
  k.ball(0.12, OCHRE, 0, 3.26, 0, 0)
  for (const x of [-0.7, 0, 0.7]) glow.ball(0.08, AMBER, x, 2.26, 0.85, 0)
  // a guitar on a stand
  k.group(-0.62, 0.14, 0.1, 0.3, () => {
    k.ball(0.34, '#c9803c', 0, 0.36, 0, 1, 1, 0.9, 0.3)
    k.ball(0.26, '#c9803c', 0, 0.72, -0.03, 1, 1, 0.9, 0.35)
    k.cyl(0.09, 0.09, 0.03, INK, 0, 0.55, 0.1, 9, Math.PI / 2)
    k.beam([0, 0.75, 0.05], [0, 1.6, -0.14], 0.08, DARK_WOOD)
    k.box(0.15, 0.22, 0.06, DARK_WOOD, 0, 1.55, -0.16)
    for (const s of [-1, 1]) k.beam([s * 0.05, 0.4, -0.12], [s * 0.3, 0, -0.34], 0.045, INK)
  })
  // a drum, a stool, sheet music
  k.cyl(0.36, 0.36, 0.5, SEA, 0.72, 0.14, -0.3, 12)
  for (const y of [0.16, 0.58]) k.cyl(0.38, 0.38, 0.06, LIME, 0.72, y, -0.3, 12)
  k.group(0, 0.1, 0.25, 0, () => stool(k, 0.12, -0.35))
  k.beam([0.55, 0.12, 0.7], [0.55, 1.15, 0.62], 0.05, INK)
  k.geo(slab(0.62, 0.44, 0.04), '#fffaf0', 0.55, 1.28, 0.62, -0.35, 0, 0)
  for (let i = 0; i < 3; i++) k.geo(slab(0.48, 0.02, 0.045), INK, 0.55, 1.2 + i * 0.09, 0.6 + i * -0.03, -0.35, 0, 0)
}

function easel(k, glow) {
  k.box(3.6, 0.1, 2.2, RUG, 0, -0.05, 0)
  k.group(-0.55, 0, -0.1, 0.25, () => {
    for (const s of [-1, 1]) k.beam([s * 0.55, 0, 0.35], [s * 0.12, 2.3, -0.1], 0.08, WOOD)
    k.beam([0, 0, -0.75], [0, 2.1, -0.12], 0.08, WOOD)
    k.box(1.2, 0.08, 0.16, WOOD, 0, 0.72, 0.22)
    k.geo(slab(1.5, 1.15, 0.06), '#fffaf0', 0, 1.4, 0.12, -0.19, 0, 0)
    // a view of a hill and a sun, in five flat shapes
    k.group(0, 1.4, 0.165, 0, () => {
      k.geo(slab(1.3, 0.95, 0.03), '#9fd0d0', 0, 0, 0, -0.19, 0, 0)
      k.geo(slab(1.3, 0.34, 0.035), '#7b9f52', 0, -0.3, 0.06, -0.19, 0, 0)
      k.tri([-0.5, -0.16, 0.06], [0.2, -0.16, 0.06], [-0.12, 0.26, -0.02], '#8d8781')
      k.cyl(0.13, 0.13, 0.02, OCHRE, 0.36, 0.2, 0.0, 10, Math.PI / 2)
    })
  })
  table(k, 1.05, -0.2, 1.0, 0.6, 0.7)
  ;[BRICK, OCHRE, SEA, '#7ba05b'].forEach((c, i) => k.cyl(0.09, 0.08, 0.18, c, 0.7 + i * 0.22, 0.78, -0.3 + (i % 2) * 0.16, 8))
  k.cyl(0.1, 0.09, 0.2, LIME, 1.42, 0.78, -0.05, 8)
  for (let i = 0; i < 3; i++) k.beam([1.42, 0.85, -0.05], [1.36 + i * 0.07, 1.25, -0.1 + i * 0.03], 0.03, WOOD)
  stool(k, 0.35, 0.65, SEA)
  for (const [x, z, c] of [[1.75, 0.6, '#e8b7a0'], [1.9, 0.52, '#a9cbbf']]) k.geo(slab(0.7, 0.8, 0.05), c, x, 0.4, z, -0.25, -0.35, 0)
  k.box(0.09, 2.4, 0.09, WOOD, -1.65, 0, -0.75)
  glow.ball(0.13, AMBER, -1.65, 2.5, -0.75, 1)
}

function telescope(k, glow) {
  deck(k, 3.6, 2.5)
  k.group(-0.2, 0.1, -0.1, -0.45, () => {
    for (const a of [0.5, 2.6, 4.7]) k.beam([0, 1.25, 0], [Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62], 0.08, WOOD)
    k.ball(0.15, INK, 0, 1.3, 0, 1)
    k.beam([-0.75, 0.95, 0], [0.35, 1.72, 0], 0.26, LIME)
    k.beam([0.3, 1.68, 0], [1.05, 2.2, 0], 0.36, SEA)
    k.beam([1.02, 2.18, 0], [1.14, 2.27, 0], 0.42, OCHRE)
    k.beam([-0.95, 0.8, 0], [-0.72, 0.97, 0], 0.15, INK)
  })
  stool(k, -1.15, 0.45)
  k.box(0.6, 0.5, 0.6, PALE_WOOD, 1.25, 0.1, 0.3)
  for (const s of [-1, 1]) k.geo(slab(0.27, 0.03, 0.4), '#1f3358', 1.25 + s * 0.135, 0.64, 0.3, 0, 0, s * 0.1)
  for (const [x, z] of [[1.08, 0.2], [1.2, 0.4], [1.34, 0.22], [1.42, 0.42]]) k.box(0.04, 0.03, 0.04, OCHRE, x, 0.655, z)
  k.box(0.09, 1.1, 0.09, WOOD, 1.55, 0.1, -0.85)
  glow.box(0.18, 0.24, 0.18, AMBER, 1.55, 1.2, -0.85)
  k.cone(0.2, 0.16, INK, 1.55, 1.44, -0.85, 4, Math.PI / 4)
}

function camera(k, glow) {
  k.box(3.6, 0.1, 2.2, RUG, 0, -0.05, 0)
  // a plate camera on three legs, looking at a painted backdrop
  k.group(0.75, 0, 0.25, -2.35, () => {
    for (const a of [0.4, 2.5, 4.6]) k.beam([0, 1.1, 0], [Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55], 0.075, WOOD)
    k.box(0.6, 0.6, 0.3, DARK_WOOD, 0, 1.12, -0.25)
    for (let i = 0; i < 4; i++) k.box(0.5 - i * 0.05, 0.5 - i * 0.05, 0.1, i % 2 ? '#8f3b46' : '#a5474f', 0, 1.17 + i * 0.025, -0.05 + i * 0.1)
    k.box(0.46, 0.46, 0.08, DARK_WOOD, 0, 1.19, 0.36)
    k.cyl(0.13, 0.15, 0.2, OCHRE, 0, 1.32, 0.48, 10, Math.PI / 2)
    k.geo(slab(0.74, 0.05, 0.6), INK, 0, 1.76, -0.45, -0.4, 0, 0)
  })
  k.group(-0.75, 0, -0.55, 0.45, () => {
    for (const s of [-1, 1]) k.box(0.08, 2.2, 0.08, WOOD, s * 0.95, 0, 0)
    k.box(2, 0.08, 0.08, WOOD, 0, 2.16, 0)
    k.box(1.8, 2.05, 0.05, '#e9c9a4', 0, 0.08, 0.02)
    for (let i = 0; i < 5; i++) k.box(0.36, 0.5 + (i % 2) * 0.26, 0.05, i % 2 ? '#7fa79a' : '#94b8a8', -0.72 + i * 0.36, 0.08, 0.06)
    k.cyl(0.2, 0.2, 0.04, '#f6ecd8', 0.45, 1.55, 0.06, 12, Math.PI / 2)
    stool(k, 0, 0.55, SEA)
  })
  // prints drying on a line
  for (const x of [0.5, 1.75]) k.box(0.07, 1.5, 0.07, WOOD, x, 0, -0.8)
  k.beam([0.5, 1.44, -0.8], [1.75, 1.44, -0.8], 0.02, INK)
  ;['#fffaf0', '#dce6df', '#fffaf0'].forEach((c, i) => k.box(0.26, 0.32, 0.02, c, 0.8 + i * 0.34, 1.1, -0.8))
  glow.ball(0.11, AMBER, 1.75, 1.62, -0.8, 1)
}

function games(k, glow) {
  k.cyl(1.75, 1.8, 0.1, RUG, 0, -0.05, 0, 11)
  k.box(1.5, 0.1, 1.5, DARK_WOOD, 0, 0.72, 0)
  k.cyl(0.2, 0.4, 0.72, WOOD, 0, 0, 0, 8)
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) k.box(0.165, 0.025, 0.165, (i + j) % 2 ? LIME : SEA, (i - 3.5) * 0.165, 0.82, (j - 3.5) * 0.165)
  const piece = (i, j, c, h) => {
    const x = (i - 3.5) * 0.165
    const z = (j - 3.5) * 0.165
    k.cyl(0.035, 0.065, h, c, x, 0.84, z, 7)
    k.ball(0.055, c, x, 0.86 + h, z, 0)
  }
  for (const [i, j, h] of [[0, 7, 0.2], [2, 6, 0.12], [3, 7, 0.3], [4, 5, 0.12], [6, 6, 0.12], [7, 7, 0.2], [5, 4, 0.24]]) piece(i, j, OCHRE, h)
  for (const [i, j, h] of [[0, 0, 0.2], [1, 2, 0.12], [4, 0, 0.3], [3, 2, 0.12], [6, 1, 0.12], [7, 0, 0.2], [2, 3, 0.24]]) piece(i, j, INK, h)
  for (const [x, z, c] of [[0, 1.3, BRICK], [0, -1.3, SEA], [1.35, 0.1, OCHRE]]) stool(k, x, z, c)
  // a lamp over the board
  k.beam([-1.3, 0, -0.6], [-1.3, 2.6, -0.6], 0.1, WOOD)
  k.beam([-1.3, 2.55, -0.6], [-0.2, 2.55, -0.1], 0.07, WOOD)
  k.cone(0.34, 0.26, BRICK, -0.2, 2.24, -0.1, 9)
  glow.ball(0.13, AMBER, -0.2, 2.2, -0.1, 1)
}

function ball(k, glow) {
  k.box(4, 0.06, 2.5, '#86a44d', 0, -0.03, 0)
  k.box(4, 0.02, 0.07, '#fffaf0', 0, 0.03, -0.75)
  for (const x of [-1.95, 1.95]) k.box(0.07, 0.02, 2.4, '#fffaf0', x, 0.03, 0)
  // a goal with a net, a ball, a corner flag and a bench
  for (const x of [-1.2, 1.2]) k.box(0.11, 1.5, 0.11, '#fffaf0', x, 0, -0.75)
  k.box(2.51, 0.11, 0.11, '#fffaf0', 0, 1.5, -0.75)
  for (let i = 0; i <= 8; i++) k.beam([-1.2 + i * 0.3, 1.5, -0.8], [-1.2 + i * 0.3, 0, -1.4], 0.02, LIME)
  for (let i = 1; i < 6; i++) k.beam([-1.2, i * 0.27, -1.4 + i * 0.11], [1.2, i * 0.27, -1.4 + i * 0.11], 0.02, LIME)
  k.ball(0.24, ['#fffaf0', '#fffaf0', '#fffaf0', INK], -0.35, 0.25, 0.4, 1)
  k.box(0.05, 1.3, 0.05, LIME, 1.85, 0, 1.05)
  k.box(0.42, 0.28, 0.03, BRICK, 1.64, 1.02, 1.05)
  k.box(1.1, 0.07, 0.34, PALE_WOOD, -1.3, 0.38, 0.95, 0, 0.3, 0)
  for (const s of [-1, 1]) k.box(0.08, 0.38, 0.3, INK, -1.3 + s * 0.42, 0, 0.95 - s * 0.13, 0, 0.3, 0)
  k.box(0.09, 2.6, 0.09, WOOD, -1.9, 0, -0.9)
  glow.ball(0.14, AMBER, -1.9, 2.7, -0.9, 1)
}

function stove(k, glow) {
  k.box(3.8, 0.1, 2.3, RUG, 0, -0.05, 0)
  // a round oven with a fire in it
  k.box(1.4, 0.7, 1.2, STONE, -0.85, 0, -0.35)
  k.ball(0.72, ['#d8b48a', '#cfa87c'], -0.85, 0.86, -0.35, 1, 1, 0.85, 0.9)
  k.cyl(0.13, 0.15, 0.9, BRICK, -0.85, 1.25, -0.55, 8)
  k.box(0.56, 0.44, 0.1, INK, -0.85, 0.72, 0.28)
  glow.box(0.4, 0.28, 0.06, '#ff9a4a', -0.85, 0.76, 0.32)
  for (let i = 0; i < 5; i++) k.cyl(0.08, 0.08, 0.7, i % 2 ? WOOD : PALE_WOOD, -1.15 + (i % 3) * 0.18, -0.2 + Math.floor(i / 3) * 0.15, 0.72, 7, Math.PI / 2)
  table(k, 0.95, 0.1, 1.5, 0.8)
  k.cyl(0.24, 0.2, 0.2, SEA, 0.5, 0.88, 0.05, 10)
  for (let i = 0; i < 3; i++) k.ball(0.14, i % 2 ? '#b9763a' : '#cf8f4c', 0.95 + i * 0.22, 0.96, 0.2 - (i % 2) * 0.2, 1, 1.3, 0.8, 0.8)
  k.cyl(0.16, 0.16, 0.24, BRICK, 1.5, 0.88, -0.12, 9)
  k.beam([1.62, 1.02, -0.12], [1.78, 1.12, -0.12], 0.05, BRICK)
  k.beam([-0.05, 0, -0.5], [-0.05, 1.7, -0.7], 0.05, PALE_WOOD)
  k.box(0.34, 0.4, 0.05, PALE_WOOD, -0.05, 1.6, -0.7)
  stool(k, 1.0, 0.95, SEA)
}

function books(k, glow) {
  k.cyl(1.8, 1.85, 0.1, '#b35c46', 0, -0.05, 0, 12)
  k.cyl(1.5, 1.5, 0.03, '#d8a07c', 0, 0.05, 0, 12)
  // a shelf out of doors, a deep chair and a lamp
  k.group(-0.75, 0.05, -0.65, 0.25, () => {
    k.box(1.6, 2, 0.08, WOOD, 0, 0, -0.18)
    for (const x of [-0.8, 0.8]) k.box(0.08, 2, 0.4, WOOD, x, 0, 0)
    for (const y of [0, 0.64, 1.28, 1.95]) k.box(1.6, 0.07, 0.4, WOOD, 0, y, 0)
    const inks = [BRICK, SEA, OCHRE, LIME, '#3b5f8a', '#7ba05b']
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) if ((r * 9 + i) % 8 !== 7) k.box(0.11 + (i % 3) * 0.02, 0.38 + ((i * 7 + r) % 4) * 0.04, 0.26, inks[(i * 5 + r) % 6], -0.66 + i * 0.165, 0.07 + r * 0.64, 0.02)
  })
  k.group(0.85, 0.05, 0.1, -0.5, () => {
    k.box(0.95, 0.36, 0.85, SEA, 0, 0.12, 0)
    k.box(0.95, 0.85, 0.22, SEA, 0, 0.4, -0.36, -0.12, 0, 0)
    for (const s of [-1, 1]) k.box(0.2, 0.62, 0.85, '#2a7377', s * 0.5, 0.1, 0)
    k.box(0.6, 0.1, 0.55, OCHRE, 0, 0.48, 0.1)
    for (const s of [-1, 1]) k.geo(slab(0.2, 0.03, 0.3), '#fffaf0', s * 0.1, 0.62, 0.14, 0, 0, s * 0.15)
  })
  k.box(0.08, 2.1, 0.08, INK, 1.6, 0, -0.75)
  k.cone(0.34, 0.36, LIME, 1.6, 2.05, -0.75, 9)
  glow.ball(0.14, AMBER, 1.6, 2.04, -0.75, 1)
}

function maps(k, glow) {
  k.box(3.8, 0.1, 2.3, RUG, 0, -0.05, 0)
  // a table with a chart rolled out on it, and a signpost to everywhere
  table(k, -0.35, 0.15, 1.9, 1.15, 0.78)
  k.box(1.6, 0.03, 0.9, '#efe0b8', -0.35, 0.87, 0.15)
  for (const [x, z, r, c] of [[-0.7, 0.05, 0.22, '#9dbb72'], [-0.1, 0.25, 0.28, '#b5c47e'], [0.15, -0.08, 0.14, '#9dbb72']]) k.cyl(r, r, 0.02, c, x, 0.895, z, 7)
  for (let i = 0; i < 6; i++) k.box(0.07, 0.02, 0.03, BRICK, -0.7 + i * 0.16, 0.92, 0.08 + Math.sin(i) * 0.08)
  for (const s of [-1, 1]) k.cyl(0.07, 0.07, 0.94, '#e2cf9f', -0.35 + s * 0.82, 0.44, 0.15, 8, Math.PI / 2)
  k.cyl(0.13, 0.13, 0.06, OCHRE, 0.3, 0.9, 0.42, 10)
  k.box(0.13, 2.7, 0.13, WOOD, 1.4, 0, -0.45)
  ;[[2.2, 0.2, SEA, 0.35], [1.86, -0.35, OCHRE, -0.3], [1.52, 0.5, BRICK, 0.3], [1.18, -0.1, LIME, -0.25]].forEach(([y, ry, c, x]) => k.box(0.95, 0.24, 0.06, c, 1.4 + x, y, -0.36, 0, ry, 0))
  glow.ball(0.12, AMBER, 1.4, 2.8, -0.45, 1)
  k.box(0.7, 0.42, 0.44, DARK_WOOD, 1.05, 0, 0.65)
  for (const x of [0.85, 1.25]) k.box(0.07, 0.44, 0.46, OCHRE, x, 0, 0.65)
  stool(k, -1.55, 0.6, SEA)
}

function bench(k, glow) {
  k.cyl(1.7, 1.75, 0.1, RUG, 0, -0.05, 0, 11)
  k.group(0, 0, 0.1, 0.1, () => {
    for (let i = 0; i < 3; i++) k.box(2.1, 0.07, 0.15, PALE_WOOD, 0, 0.48, -0.17 + i * 0.18)
    for (let i = 0; i < 3; i++) k.box(2.1, 0.14, 0.06, PALE_WOOD, 0, 0.66 + i * 0.2, -0.32 - i * 0.03)
    for (const s of [-1, 1]) {
      k.box(0.1, 0.5, 0.5, INK, s * 0.85, 0, 0)
      k.box(0.1, 1.2, 0.08, INK, s * 0.85, 0, -0.37)
      k.box(0.1, 0.07, 0.5, WOOD, s * 0.98, 0.74, 0)
    }
    k.box(0.5, 0.16, 0.1, BRICK, 0.5, 0.56, -0.18, -0.2, 0, 0)
  })
  k.box(0.11, 2.4, 0.11, WOOD, -1.4, 0, -0.5)
  k.beam([-1.4, 2.32, -0.5], [-0.85, 2.32, -0.3], 0.07, WOOD)
  glow.ball(0.14, AMBER, -0.85, 2.12, -0.3, 1)
  for (let i = 0; i < 9; i++) k.ball(0.09, [BRICK, OCHRE, '#fffaf0'][i % 3], 1.2 + Math.cos(i * 2.3) * 0.4, 0.2, -0.5 + Math.sin(i * 2.3) * 0.35, 0)
  for (let i = 0; i < 5; i++) k.ball(0.16, '#6c9147', 1.2 + Math.cos(i * 1.3) * 0.32, 0.08, -0.5 + Math.sin(i * 1.3) * 0.28, 0)
}

export const PROP = { swim, garden, tent, bicycle, music, easel, telescope, camera, games, ball, stove, books, maps, bench }
