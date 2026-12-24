// The fixed landmarks: everything on the island that is not a workplace (see
// buildings.js) or a hobby (see hobbies.js). Each is drawn where it stands.
import { DoubleSide, Group, Mesh, MeshBasicMaterial } from 'three'
import { hullPoint, planks } from './boat.js'
import { pane } from './buildings.js'
import { AMBER, BRICK, DARK_WOOD, INK, Kit, LIME, OCHRE, PALE_WOOD, SEA, STONE, TEAL, WOOD, mesh, paint, slab, trunk } from './kit.js'
import { CLOTH, MARKET, TOOLS, stallSpots } from './places.js'

/* ---------- cottage ---------- */

export function cottage(k, glow, { accent }) {
  k.group(-4, 1.5, 14.5, 0.06, () => {
    k.box(5, 0.24, 3.8, '#c9b89a', 0, -0.12, 0.2)
    k.box(3.6, 1.6, 2.2, '#f6ead0', 0, 0.12, -0.3)
    k.box(3.66, 0.28, 2.26, STONE, 0, 0.12, -0.3)
    k.gableEnds(3.6, 1.35, 2.2, '#f6ead0', 0, 1.72, -0.3)
    k.gable(4.1, 1.55, 2.9, accent, 0, 1.58, -0.3, 11, accent)
    k.box(4.14, 0.13, 0.22, DARK_WOOD, 0, 3.06, -0.3)
    k.box(0.52, 1.5, 0.52, STONE, 1.1, 2.3, -0.75)
    k.box(0.64, 0.12, 0.64, LIME, 1.1, 3.8, -0.75)
    for (const s of [-1, 1]) k.cyl(0.09, 0.11, 0.2, BRICK, 1.1 + s * 0.13, 3.9, -0.75, 7)
    // a porch over the door
    k.box(0.92, 1.36, 0.08, LIME, 0, 0.12, 0.8)
    k.box(0.74, 1.24, 0.1, SEA, 0, 0.12, 0.82)
    glow.box(0.26, 0.26, 0.06, AMBER, 0, 0.94, 0.86)
    k.box(0.06, 0.06, 0.08, OCHRE, 0.24, 0.66, 0.88)
    for (const s of [-1, 1]) k.box(0.1, 1.55, 0.1, LIME, s * 0.68, 0.1, 1.5)
    k.group(0, 0, 0, Math.PI / 2, () => {
      k.gable(1.1, 0.5, 1.8, accent, -1.12, 1.6, 0)
    })
    k.tri([-0.72, 1.66, 1.6], [0.72, 1.66, 1.6], [0, 2.04, 1.6], LIME)
    for (const x of [-1.22, 1.22]) {
      pane(k, glow, x, 0.72, 0.82, 0.6, 0.66)
      for (const s of [-1, 1]) k.box(0.22, 0.82, 0.05, SEA, x + s * 0.5, 0.64, 0.83)
      k.box(0.86, 0.16, 0.2, WOOD, x, 0.46, 0.94)
      for (let i = 0; i < 6; i++) k.ball(0.08, i % 2 ? '#f0b43c' : '#fffaf0', x - 0.33 + i * 0.13, 0.67, 0.96, 0)
    }
    // stepping up to it: a bench, a woodpile, a low fence
    k.box(1.1, 0.08, 0.36, PALE_WOOD, -1.25, 0.42, 1.38)
    for (const s of [-1, 1]) k.box(0.08, 0.34, 0.3, WOOD, -1.25 + s * 0.42, 0.1, 1.38)
    for (let i = 0; i < 9; i++) k.cyl(0.12, 0.12, 0.6, i % 2 ? '#d9b381' : PALE_WOOD, 2.15, -0.06 + Math.floor(i / 3) * 0.21, -0.8 + (i % 3) * 0.24, 7, 0, 0, Math.PI / 2)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) k.box(0.1, 0.56, 0.06, '#fffaf0', s * (0.85 + i * 0.36), -0.04, 2.1)
      k.box(1.7, 0.07, 0.05, '#fffaf0', s * 1.55, 0.3, 2.07)
    }
  })
}

/* ---------- desk under the tree ---------- */

export function desk(k, glow, { books }) {
  k.group(3.2, 1.5, 11, 0, () => {
    const bark = '#7d5a40'
    k.cyl(0.32, 0.5, 1.7, bark, -1.1, -0.1, -0.9, 8)
    for (const [x, y, z] of [[-2.2, 3.1, -1.1], [-0.1, 3.3, -0.5], [-1.0, 3.5, -1.9]]) k.beam([-1.1, 1.4, -0.9], [x, y, z], 0.2, bark)
    for (const [x, y, z, r, c] of [
      [-2.3, 3.3, -1.0, 1.15, '#5f8f3f'], [-0.1, 3.5, -0.6, 1.2, '#6f9c45'], [-1.1, 4.2, -1.3, 1.3, '#7dab4c'], [-1.0, 3.2, -2.1, 1.05, '#568539'], [-1.5, 3.4, -0.1, 0.8, '#6a9842'],
    ]) k.ball(r, c, x, y, z, 1, 1, 0.72, 1)
    // a lamp hung from a branch, for later
    k.beam([0.75, 3.2, 0.05], [0.75, 2.45, 0.05], 0.025, INK)
    k.beam([-0.1, 3.2, -0.5], [0.8, 3.25, 0.08], 0.07, bark)
    k.cone(0.2, 0.18, INK, 0.75, 2.34, 0.05, 8)
    glow.ball(0.11, AMBER, 0.75, 2.32, 0.05, 1)
    k.box(1.9, 0.09, 0.95, PALE_WOOD, 0.7, 0.85, 0.2)
    for (const x of [-0.12, 1.52]) for (const z of [-0.15, 0.55]) k.box(0.1, 0.86, 0.1, WOOD, x, 0, z)
    // a stack of books: taller for more schools
    ;[BRICK, SEA, OCHRE, LIME, '#3b5f8a', '#6c9147'].slice(0, books).forEach((c, i) => k.box(0.46 - i * 0.02, 0.1, 0.34, c, 0.12, 0.94 + i * 0.1, 0.2, 0, i * 0.3 - 0.4, 0))
    for (const s of [-1, 1]) k.geo(slab(0.3, 0.03, 0.4), '#fffaf0', 0.8 + s * 0.15, 0.97, 0.3, 0, 0, s * 0.12)
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(0.19, 0.012, 0.018, '#5e8f97', 0.8 + s * 0.15, 0.99, 0.18 + i * 0.075)
    // a globe on a foot
    k.cyl(0.12, 0.16, 0.06, DARK_WOOD, 1.38, 0.94, 0.05, 9)
    k.beam([1.38, 0.98, 0.05], [1.38, 1.12, 0.05], 0.05, DARK_WOOD)
    k.ball(0.23, ['#3f98a2', '#3f98a2', '#a9b04f'], 1.38, 1.3, 0.05, 1)
    k.box(0.5, 0.08, 0.36, BRICK, 0.7, 0.46, 1.05)
    for (const x of [0.52, 0.88]) for (const z of [0.93, 1.17]) k.box(0.06, 0.46, 0.06, WOOD, x, 0, z)
    // a slate on an easel, with the three shapes everyone starts from
    k.group(2.2, 0, -0.5, -0.5, () => {
      k.beam([-0.55, 0, 0.18], [-0.35, 1.9, -0.05], 0.08, WOOD)
      k.beam([0.55, 0, 0.18], [0.35, 1.9, -0.05], 0.08, WOOD)
      k.beam([0, 0, -0.6], [0, 1.8, -0.08], 0.08, WOOD)
      k.box(1.35, 0.95, 0.06, '#28443f', 0, 0.75, 0.1)
      k.cyl(0.14, 0.14, 0.03, LIME, -0.4, 1.2, 0.14, 12, Math.PI / 2)
      k.tri([-0.13, 1.1, 0.15], [0.17, 1.1, 0.15], [0.02, 1.36, 0.15], LIME)
      k.box(0.24, 0.24, 0.03, LIME, 0.42, 1.1, 0.14)
      for (const [y, w] of [[0.95, 0.9], [0.85, 0.6]]) k.box(w, 0.025, 0.03, LIME, (w - 0.95) / 2, y, 0.14)
    })
  })
}

/* ---------- market and lookout ---------- */

// the square itself: paving, a few poles and the lamps strung between them
export function square(k, glow, { stalls }) {
  const spots = stallSpots(stalls)
  const half = Math.max(1.6, ...spots.map(([x]) => Math.abs(x) + 1.2))
  k.group(...MARKET, 0, () => {
    k.cyl(half * 0.98, half, 0.12, '#cdb88e', 0.1, -0.08, 0.3, 16)
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4
      const r = Math.sqrt(i / 22) * half * 0.9
      k.cyl(0.24, 0.24, 0.03, i % 2 ? '#d9c8a2' : '#bfa97e', 0.1 + Math.cos(a) * r, 0.03, 0.3 + Math.sin(a) * r, 6, 0, i)
    }
    const z = stalls > 4 ? 0.1 : -1
    const ends = [-half + 0.15, half + 0.05]
    for (const x of ends) k.box(0.1, 3.4, 0.1, WOOD, x, -0.1, z)
    const n = Math.round(half * 2.4)
    let from = [ends[0], 3.25, z]
    for (let i = 1; i <= n; i++) {
      const t = i / n
      const to = [ends[0] + (ends[1] - ends[0]) * t, 3.25 - Math.sin(t * Math.PI) * 0.5, z]
      k.beam(from, to, 0.025, INK)
      if (i < n) glow.ball(0.085, AMBER, to[0], to[1] - 0.1, to[2], 0)
      from = to
    }
  })
}

// one stall for one project; each has its own cloth and its own goods
export function stall(k, glow, i, [sx, sz]) {
  const cloth = CLOTH[i % CLOTH.length]
  k.group(MARKET[0] + sx, MARKET[1], MARKET[2] + sz, ((i * 5) % 7) * 0.02 - 0.06, () => {
    for (const x of [-0.8, 0.8]) {
      k.box(0.08, 2.1, 0.08, LIME, x, 0, -0.5)
      k.box(0.08, 1.7, 0.08, LIME, x, 0, 0.62)
    }
    const n = 8
    for (let j = 0; j < n; j++) {
      const c = j % 2 ? LIME : cloth
      const x = -0.92 + (j + 0.5) * (1.84 / n)
      k.geo(slab(1.84 / n, 0.05, 1.42), c, x, 1.92, 0.08, 0.3, 0, 0)
      k.box(1.84 / n, 0.18, 0.04, c, x, 1.53, 0.76)
    }
    k.box(1.6, 0.72, 0.5, WOOD, 0, 0.02, 0.3)
    for (let j = 0; j < 5; j++) k.box(0.05, 0.6, 0.03, DARK_WOOD, -0.64 + j * 0.32, 0.06, 0.56)
    k.box(1.74, 0.07, 0.66, PALE_WOOD, 0, 0.74, 0.3)
    k.box(1.6, 1.1, 0.06, '#b98d5f', 0, 0.02, -0.5)
    k.beam([0, 1.85, 0.1], [0, 1.5, 0.1], 0.02, INK)
    glow.ball(0.1, AMBER, 0, 1.44, 0.1, 1)
    const y = 0.81
    const goods = i % 8
    if (goods === 0) for (let j = 0; j < 12; j++) k.ball(0.11, j % 6 < 3 ? '#e2703a' : '#a9bf4a', -0.56 + (j % 6) * 0.22, y + 0.08, 0.2 + Math.floor(j / 6) * 0.2, 0)
    if (goods === 1) for (let j = 0; j < 6; j++) k.cyl(0.1, 0.08, 0.2 + (j % 3) * 0.08, [LIME, SEA, OCHRE][j % 3], -0.55 + j * 0.22, y, 0.28 + (j % 2) * 0.12, 8)
    if (goods === 2) for (let j = 0; j < 5; j++) k.cyl(0.09, 0.09, 0.5, CLOTH[(j * 3 + 1) % 8], -0.5 + j * 0.25, y - 0.16, 0.3, 8, Math.PI / 2)
    if (goods === 3) for (let j = 0; j < 4; j++) {
      k.cyl(0.13, 0.1, 0.16, BRICK, -0.5 + j * 0.34, y, 0.3, 7)
      k.ball(0.16, '#77a553', -0.5 + j * 0.34, y + 0.26, 0.3, 0, 1, 1.2, 1)
    }
    if (goods === 4) for (let j = 0; j < 7; j++) k.box(0.1, 0.3 + (j % 3) * 0.05, 0.24, CLOTH[(j * 5) % 8], -0.48 + j * 0.15, y, 0.28, 0, 0, j === 6 ? -0.3 : 0)
    if (goods === 5) for (let j = 0; j < 3; j++) {
      k.box(0.36, 0.42, 0.05, DARK_WOOD, -0.46 + j * 0.46, y, 0.22, -0.18, 0, 0)
      k.box(0.27, 0.32, 0.06, ['#9fd0d0', '#e6c25e', '#d97b53'][j], -0.46 + j * 0.46, y + 0.05, 0.22, -0.18, 0, 0)
    }
    if (goods === 6) for (let j = 0; j < 6; j++) k.ball(0.13, j % 2 ? '#b9763a' : '#cf8f4c', -0.5 + j * 0.2, y + 0.07, 0.24 + (j % 2) * 0.16, 1, 1.3, 0.75, 0.8)
    if (goods === 7) for (let j = 0; j < 4; j++) {
      k.cyl(0.1, 0.12, 0.26, SEA, -0.5 + j * 0.34, y, 0.3, 8)
      for (let f = 0; f < 3; f++) k.ball(0.07, ['#e0563f', '#f0b43c', '#fffaf0'][(f + j) % 3], -0.5 + j * 0.34 + Math.cos(f * 2.1) * 0.09, y + 0.36, 0.3 + Math.sin(f * 2.1) * 0.09, 0)
    }
    if (i % 3 === 0) k.box(0.5, 0.3, 0.4, PALE_WOOD, -1.0, 0.02, 0.85, 0, 0.3, 0)
  })
}

export function lookout(k, glow, { accent }) {
  k.group(-5.7, 2.2, 3.3, 0.35, () => {
    k.cyl(1.35, 1.45, 0.2, STONE, 0, -0.1, 0, 9)
    const foot = 0.95
    const top = 0.62
    const at = (sx, sz, t) => [sx * (foot + (top - foot) * t), 0.1 + 3.5 * t, sz * (foot + (top - foot) * t)]
    const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]]
    corners.forEach(([a, b], i) => {
      const [c, d] = corners[(i + 1) % 4]
      k.beam(at(a, b, 0), at(a, b, 1), 0.15, WOOD)
      for (let s = 0; s < 2; s++) {
        k.beam(at(a, b, s / 2), at(c, d, (s + 1) / 2), 0.07, PALE_WOOD)
        k.beam(at(c, d, s / 2), at(a, b, (s + 1) / 2), 0.07, PALE_WOOD)
      }
    })
    k.box(1.9, 0.14, 1.9, PALE_WOOD, 0, 3.6, 0)
    for (const [a, b] of corners) k.box(0.1, 1.7, 0.1, LIME, a * 0.82, 3.7, b * 0.82)
    for (const s of [-1, 1]) {
      k.box(1.7, 0.08, 0.07, LIME, 0, 4.3, s * 0.82)
      k.box(0.07, 0.08, 1.7, LIME, s * 0.82, 4.3, 0)
      for (let i = 0; i < 6; i++) k.box(0.05, 0.5, 0.05, LIME, -0.6 + i * 0.24, 3.76, s * 0.82)
      for (let i = 0; i < 6; i++) k.box(0.05, 0.5, 0.05, LIME, s * 0.82, 3.76, -0.6 + i * 0.24)
    }
    k.cone(1.62, 1.05, accent, 0, 5.36, 0, 4, Math.PI / 4)
    k.beam([0, 6.3, 0], [0, 7.2, 0], 0.06, WOOD)
    k.tri([0.02, 7.2, 0], [0.02, 6.8, 0], [0.75, 7, 0.1], OCHRE)
    k.tri([0.02, 7.2, 0], [0.75, 7, 0.1], [0.02, 6.8, 0], OCHRE)
    glow.box(0.24, 0.32, 0.24, AMBER, 0, 4.95, 0)
    // a spyglass on the rail, and the ladder up
    k.beam([0.5, 4.5, 0.6], [1.15, 4.68, 0.95], 0.13, SEA)
    k.beam([0.55, 3.7, 0.65], [0.7, 4.5, 0.72], 0.06, INK)
    for (const x of [-0.24, 0.24]) k.beam([x, 0, 1.65], [x, 3.75, 0.92], 0.07, WOOD)
    for (let i = 1; i < 10; i++) k.beam([-0.24, i * 0.37, 1.65 - i * 0.072], [0.24, i * 0.37, 1.65 - i * 0.072], 0.05, WOOD)
  })
}

/* ---------- workshop ---------- */

export function workshop(k, glow, { tools }) {
  k.group(-7.5, 1.8, -5.3, 0, () => {
    k.box(6.4, 0.14, 3.2, '#b9a583', -0.2, -0.06, -0.3)
    for (const x of [-3.1, -0.2, 2.7]) {
      k.box(0.16, 2.5, 0.16, WOOD, x, 0, 1.0)
      k.box(0.16, 3.0, 0.16, WOOD, x, 0, -1.6)
    }
    k.box(6.0, 2.4, 0.1, '#d8c7a4', -0.2, 0.08, -1.62) // back wall
    k.box(0.1, 2.3, 2.4, '#cdb78d', -3.14, 0.08, -0.4)
    k.beam([-3.4, 2.5, 1.0], [3.0, 2.5, 1.0], 0.16, DARK_WOOD)
    k.beam([-3.4, 3.0, -1.6], [3.0, 3.0, -1.6], 0.16, DARK_WOOD)
    k.geo(slab(6.9, 0.12, 3.4), SEA, -0.2, 2.9, -0.3, 0.19, 0, 0)
    for (let i = 0; i < 12; i++) k.geo(slab(0.07, 0.1, 3.42), '#286f73', -3.45 + i * 0.59, 3.0, -0.3, 0.19, 0, 0)
    // the tool wall: one tool per skill, grouped and painted by kind
    k.box(3.5, 1.3, 0.05, '#7d5236', -1.35, 1.0, -1.54)
    const wall = tools.flatMap((n, kind) => Array.from({ length: n }, () => kind)).slice(0, 18)
    wall.forEach((kind, i) => {
      const x = -1.35 + (i - (wall.length - 1) / 2) * Math.min(0.3, 3.2 / wall.length)
      const l = 0.42 + ((i * 7) % 5) * 0.09
      const c = TOOLS[kind % TOOLS.length]
      k.box(0.07, l, 0.05, PALE_WOOD, x, 1.12, -1.48)
      if (i % 3 === 0) k.box(0.21, 0.14, 0.08, c, x, 1.12 + l, -1.47)
      else if (i % 3 === 1) k.box(0.13, 0.3, 0.05, c, x, 1.06 + l, -1.47)
      else k.cyl(0.1, 0.1, 0.06, c, x, 1.12 + l, -1.47, 8, Math.PI / 2)
    })
    // bench with vice, saw and shavings
    k.box(2.6, 0.12, 0.8, PALE_WOOD, -1.7, 0.82, -1.0)
    for (const x of [-2.85, -0.55]) for (const z of [-1.3, -0.7]) k.box(0.12, 0.8, 0.12, WOOD, x, 0.04, z)
    k.box(0.3, 0.2, 0.24, '#51606a', -0.75, 0.94, -0.85)
    k.box(0.9, 0.1, 0.16, '#d9b381', -1.9, 0.94, -0.95)
    // drawing table with the plan on it
    k.geo(slab(1.5, 0.07, 1.0), WOOD, 1.4, 1.02, -0.7, 0.42, 0, 0)
    for (const x of [0.8, 2.0]) k.box(0.1, 0.95, 0.1, DARK_WOOD, x, 0, -0.7)
    k.geo(slab(1.25, 0.02, 0.8), '#2d5f93', 1.4, 1.075, -0.69, 0.42, 0, 0)
    k.geo(slab(0.9, 0.022, 0.03), '#dfeaf2', 1.4, 1.085, -0.7, 0.42, 0, 0)
    k.geo(slab(0.03, 0.022, 0.5), '#dfeaf2', 1.4, 1.085, -0.69, 0.42, 0, 0)
    // lamps under the roof
    for (const x of [-1.6, 1.2]) {
      k.beam([x, 2.75, -0.4], [x, 2.35, -0.4], 0.03, INK)
      k.cone(0.24, 0.2, INK, x, 2.2, -0.4, 8)
      glow.ball(0.1, AMBER, x, 2.18, -0.4, 0)
    }
    // timber stack, barrel
    for (let i = 0; i < 7; i++) k.box(2.0, 0.12, 0.22, i % 2 ? '#d9b381' : PALE_WOOD, 3.2 - (i % 2) * 0.1, 0.02 + Math.floor(i / 3) * 0.13, -1.1 + (i % 3) * 0.26 - (i > 5 ? -0.2 : 0), 0, 0.03 * i, 0)
    k.cyl(0.3, 0.27, 0.65, WOOD, -3.6, 0, 1.2, 9)
    k.cyl(0.31, 0.31, 0.06, INK, -3.6, 0.42, 1.2, 9)
  })
}

// The boat in the yard grows while the card is read: drawing, ribs, planks, lamp.
const YARD = [-7.3, 1.8, -2.4]
export function boatyard() {
  const group = new Group()
  group.position.set(...YARD)
  const L = 4.2
  const B = 0.8
  const D = 0.75
  const trestles = new Kit(21)
  for (const x of [-1.1, 1.1]) {
    trestles.box(0.12, 0.12, 1.5, WOOD, x, 0.42, 0)
    for (const s of [-1, 1]) {
      trestles.beam([x - 0.2, 0, s * 0.62], [x, 0.45, s * 0.5], 0.08, DARK_WOOD)
      trestles.beam([x + 0.2, 0, s * 0.62], [x, 0.45, s * 0.5], 0.08, DARK_WOOD)
    }
  }
  trestles.box(L * 0.94, 0.1, 0.12, DARK_WOOD, 0, 0.53, 0)
  const base = mesh(trestles, paint(), 'trestles')

  const sheet = new Kit(22, 0)
  sheet.box(4.8, 0.03, 2.2, '#2d5f93', 0, 0.07, 0)
  const line = '#dbe9f3'
  for (let i = 0; i < 24; i++) {
    const u0 = -1 + i / 12
    const u1 = -1 + (i + 1) / 12
    for (const s of [1, -1]) {
      const a = hullPoint(u0, s, L, B, D)
      const b = hullPoint(u1, s, L, B, D)
      sheet.beam([a[0], 0.105, a[2]], [b[0], 0.105, b[2]], 0.035, line)
    }
  }
  sheet.beam([-L / 2, 0.105, 0], [L / 2, 0.105, 0], 0.03, line)
  for (let i = -3; i <= 3; i++) sheet.beam([i * 0.5, 0.105, -0.8], [i * 0.5, 0.105, 0.8], 0.02, line)
  const plan = mesh(sheet, paint(), 'plan')
  plan.castShadow = false

  const ribs = []
  for (let i = 0; i < 9; i++) {
    const u = -0.86 + (i * 1.72) / 8
    const k = new Kit(30 + i)
    for (let j = -5; j < 5; j++) {
      const a = hullPoint(u, j / 5, L, B, D, 0.94)
      const b = hullPoint(u, (j + 1) / 5, L, B, D, 0.94)
      k.beam(a, b, 0.075, '#e0b67d')
    }
    const m = mesh(k, paint(), 'rib')
    m.position.y = 0.6
    ribs.push(m)
  }

  const hull = new Kit(40, 0.06)
  planks(hull, L, B, D, ['#8f3b2a', '#a5432f', '#b04a34', '#e8dcc0', '#dd9f3d', '#e8dcc0'])
  const skin = mesh(hull, paint({ side: DoubleSide }), 'skin')
  skin.position.y = 0.6

  const lamp = new Kit(41)
  lamp.box(0.08, 2.9, 0.08, DARK_WOOD, 0, 0, -1.35)
  lamp.beam([0, 2.85, -1.35], [0, 2.85, 0], 0.08, DARK_WOOD)
  lamp.beam([0, 2.85, 0], [0, 2.4, 0], 0.03, INK)
  lamp.cone(0.26, 0.22, OCHRE, 0, 2.2, 0, 8)
  const inspect = new Group()
  inspect.add(mesh(lamp, paint(), 'inspect'))
  const bulb = new Kit(42, 0)
  bulb.ball(0.13, AMBER, 0, 2.17, 0, 1)
  const bulbMesh = new Mesh(bulb.build(), new MeshBasicMaterial({ vertexColors: true }))
  inspect.add(bulbMesh)
  group.add(base, plan, ...ribs, skin, inspect)
  return { group, plan, ribs, skin, inspect, L }
}

/* ---------- harbour ---------- */

function boathouse(k, glow, x, y, z, ry, w, color, flip) {
  k.group(x, y, z, ry, () => {
    for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) k.box(0.14, 2.4, 0.14, DARK_WOOD, (sx * (w - 0.3)) / 2, -2.3, sz * 1.0)
    k.box(w + 0.3, 0.14, 2.9, PALE_WOOD, 0, 0, 0.1)
    k.box(w, 1.5, 2.3, color, 0, 0.14, 0)
    for (let i = 0; i <= 8; i++) k.box(0.035, 1.5, 2.34, DARK_WOOD, -w / 2 + (w * i) / 8, 0.14, 0)
    // the ridge runs front to back
    k.group(0, 0, 0, Math.PI / 2, () => {
      k.gableEnds(2.3, 0.95, w, color, 0, 1.64, 0)
      k.gable(2.8, 1.12, w + 0.5, '#4a5358', 0, 1.56, 0)
    })
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(0.11, 1.5, 0.11, LIME, (sx * w) / 2, 0.14, sz * 1.15)
    k.beam([-w / 2 - 0.2, 1.56, 1.42], [0, 2.62, 1.42], 0.1, LIME)
    k.beam([w / 2 + 0.2, 1.56, 1.42], [0, 2.62, 1.42], 0.1, LIME)
    k.box(0.62, 1.05, 0.06, LIME, flip * 0.42, 0.14, 1.17)
    k.box(0.5, 0.95, 0.08, '#3c4a50', flip * 0.42, 0.16, 1.18)
    k.box(0.56, 0.56, 0.06, LIME, -flip * 0.42, 0.62, 1.17)
    glow.box(0.42, 0.42, 0.06, AMBER, -flip * 0.42, 0.69, 1.19)
    k.box(0.04, 0.44, 0.07, LIME, -flip * 0.42, 0.68, 1.2)
    k.box(0.44, 0.04, 0.07, LIME, -flip * 0.42, 0.88, 1.2)
  })
}

export function harbour(k, glow, { rand, plots }) {
  // the pier
  for (let i = 0; i < 26; i++) k.box(0.3, 0.09, 2.5, i % 3 ? PALE_WOOD : '#b88a5b', 17.6 + i * 0.335, 0.96 + (rand() - 0.5) * 0.03, -3.8)
  for (let x = 18.2; x < 26.4; x += 2) for (const z of [-4.95, -2.65]) k.cyl(0.11, 0.13, 4, DARK_WOOD, x, -2.6, z, 6)
  for (let x = 20.2; x < 26.4; x += 2) k.cyl(0.16, 0.13, 0.36, INK, x, 1.03, -2.7, 7)
  // a boathouse, until a job takes its place on the quay
  if (!plots[3]) boathouse(k, glow, 18.9, 1.1, -7.6, Math.PI / 2 - 0.12, 2.2, OCHRE, 1)
  // what a small harbour has lying about: crates, barrels, floats
  const crate = (x, y, z, s, c, ry) =>
    k.group(x, y, z, ry, () => {
      k.box(s, s * 0.72, s, c, 0, 0, 0)
      for (const t of [0, 0.31, 0.62]) k.box(s * 1.05, s * 0.11, s * 1.05, PALE_WOOD, 0, t * s, 0)
      for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(s * 0.12, s * 0.74, s * 0.12, WOOD, (a * s) / 2, 0, (b * s) / 2)
    })
  const cols = ['#e7cda0', '#6fa7a5', '#d97b53']
  ;[[21.6, 0, -4.5], [22.4, 0, -4.45], [22, 1, -4.5], [19.2, 0, -3]].forEach(([x, l, z], i) => crate(x, 1.05 + l * 0.6, z, 0.8, cols[i % 3], (rand() - 0.5) * 0.3))
  for (const [x, z] of [[25.2, -4.5], [25.6, -4]]) {
    k.cyl(0.26, 0.26, 0.6, SEA, x, 1.05, z, 9)
    k.cyl(0.275, 0.275, 0.06, LIME, x, 1.35, z, 9)
  }
  for (let i = 0; i < 6; i++) k.ball(0.14, i % 2 ? '#e8793a' : '#f1c34d', 20.6 + i * 0.2, 1.1 + (i % 3) * 0.12, -2.95 + (i % 2) * 0.16, 0)
}

export function crane() {
  const k = new Kit(55)
  k.cyl(0.4, 0.5, 0.4, '#5b656a', 0, 0, 0, 8)
  k.beam([0, 0.3, 0], [0, 3.6, 0], 0.24, OCHRE)
  const base = mesh(k, paint(), 'crane')
  const a = new Kit(56)
  a.box(0.7, 0.6, 0.7, OCHRE, -0.25, 3.1, 0)
  a.box(0.5, 0.5, 0.9, '#5b656a', -0.9, 3.15, 0)
  a.beam([0.1, 3.5, 0.14], [3.6, 5.0, 0], 0.12, OCHRE)
  a.beam([0.1, 3.5, -0.14], [3.6, 5.0, 0], 0.12, OCHRE)
  a.beam([-0.2, 4.4, 0], [3.4, 4.95, 0], 0.04, INK)
  a.beam([-0.2, 3.6, 0], [-0.2, 4.4, 0], 0.08, OCHRE)
  const arm = new Group()
  arm.add(mesh(a, paint(), 'crane'))
  const l = new Kit(57)
  l.beam([0, 0, 0], [0, 2.0, 0], 0.03, INK)
  l.box(0.86, 0.6, 0.86, '#6fa7a5', 0, -0.7, 0)
  for (const t of [0, 0.25, 0.5]) l.box(0.9, 0.08, 0.9, PALE_WOOD, 0, -0.7 + t, 0)
  for (const [x, z] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) l.beam([x, -0.12, z], [0, 0.5, 0], 0.025, INK)
  const load = mesh(l, paint(), 'crane')
  load.position.set(3.55, 2.9, 0)
  arm.add(load)
  const group = new Group()
  group.position.set(23.9, 1.0, -3.9)
  group.add(base, arm)
  arm.rotation.y = -0.9
  return { group, arm, load }
}

export function cutter() {
  const k = new Kit(60, 0.05)
  planks(k, 5.4, 1.05, 1.15, ['#2b4c5a', '#2f5666', '#33606f', '#efe6d3', '#c0452e', '#efe6d3'])
  planks(k, 5.4, 1.05, 1.15, ['#2b4c5a'], 0.93)
  k.box(3.6, 0.08, 1.5, PALE_WOOD, 0, 0.75, 0)
  k.box(1.3, 1.1, 1.1, LIME, -1.0, 0.8, 0)
  k.box(1.5, 0.12, 1.3, '#c0452e', -1.0, 1.9, 0)
  k.cyl(0.14, 0.16, 0.6, OCHRE, -1.3, 2.0, 0.2, 7)
  k.beam([0.7, 0.8, 0], [0.7, 3.6, 0], 0.09, WOOD)
  k.beam([0.7, 1.4, 0], [1.9, 2.9, 0], 0.07, WOOD)
  k.beam([0.7, 3.5, 0], [2.6, 1.5, 0], 0.02, INK)
  k.beam([0.7, 3.5, 0], [-2.5, 1.5, 0], 0.02, INK)
  k.box(0.6, 0.3, 0.5, PALE_WOOD, 1.4, 0.83, 0.2)
  const m = mesh(k, paint({ side: DoubleSide }), 'cutter')
  const g = new Kit(61, 0)
  for (const x of [-1.35, -0.75]) for (const s of [-1, 1]) g.box(0.32, 0.36, 0.03, AMBER, x, 1.35, s * 0.56)
  m.userData.glow = g
  return m
}

// a rowing boat by the southern shore
export function rowboat() {
  const k = new Kit(80)
  planks(k, 3.4, 0.62, 0.5, [WOOD, WOOD, '#7a4d31', SEA, LIME, LIME])
  for (const x of [-0.7, 0.25]) k.box(0.3, 0.06, 1.05, PALE_WOOD, x, 0.34, 0)
  for (const s of [-1, 1]) {
    k.beam([-0.2, 0.62, s * 0.5], [0.7, 0.36, s * 1.5], 0.05, PALE_WOOD)
    k.box(0.36, 0.04, 0.16, PALE_WOOD, 0.8, 0.32, s * 1.62, 0, s * -0.8, 0)
  }
  return mesh(k, paint({ side: DoubleSide }), 'rowboat')
}

export function sailboat(color) {
  const k = new Kit(81)
  planks(k, 3, 0.5, 0.5, ['#f3ead8', color])
  k.beam([0.1, 0.3, 0], [0.1, 3.4, 0], 0.07, WOOD)
  k.tri([0.0, 0.8, 0], [0.0, 3.3, 0], [-1.35, 0.8, 0.12], LIME)
  k.tri([0.2, 0.8, 0], [1.3, 0.8, 0.1], [0.2, 2.9, 0], color)
  return mesh(k, paint({ side: DoubleSide }), 'sail')
}

/* ---------- lighthouse and gate ---------- */

export function lighthouse(k, glow, { accent }) {
  const x = -20.8
  const z = -13
  k.group(x, 2.8, z, 0, () => {
    k.cyl(1.9, 2.1, 0.4, STONE, 0, -0.15, 0, 12)
    const H = 7.4
    const n = 6
    for (let i = 0; i < n; i++) {
      const a = 1.35 - 0.6 * (i / n)
      const b = 1.35 - 0.6 * ((i + 1) / n)
      k.cyl(b, a, H / n, i === 1 || i === 4 ? accent : '#f7f1e4', 0, 0.2 + (H * i) / n, 0, 14)
    }
    for (const [y, a] of [[1.9, 0.5], [3.9, 0.9], [5.9, 0.3]]) k.group(0, y, 0, a, () => glow.box(0.26, 0.44, 0.1, AMBER, 0, 0, 1.24 - y * 0.082))
    k.box(0.62, 1.1, 0.2, TEAL, 0, 0.2, 1.3)
    k.cyl(1.12, 0.85, 0.24, INK, 0, 7.55, 0, 14)
    for (let i = 0; i < 12; i++) k.box(0.04, 0.42, 0.04, INK, Math.cos((i * Math.PI) / 6) * 1.04, 7.78, Math.sin((i * Math.PI) / 6) * 1.04)
    k.cyl(1.07, 1.07, 0.05, INK, 0, 8.2, 0, 14)
    glow.cyl(0.5, 0.5, 0.95, '#ffe3a3', 0, 7.82, 0, 10)
    for (let i = 0; i < 6; i++) k.box(0.06, 1.0, 0.06, INK, Math.cos((i * Math.PI) / 3) * 0.6, 7.8, Math.sin((i * Math.PI) / 3) * 0.6)
    k.cone(0.92, 0.8, accent, 0, 8.78, 0, 12)
    k.ball(0.14, INK, 0, 9.62, 0, 0)
    // keeper's cottage
    k.group(2.4, -0.05, 0.9, -0.35, () => {
      k.box(2.0, 1.2, 1.5, '#f7f1e4', 0, 0, 0)
      k.gableEnds(2.0, 0.7, 1.5, '#f7f1e4', 0, 1.2, 0)
      k.gable(2.3, 0.82, 1.95, '#4a5358', 0, 1.14, 0)
      k.box(0.3, 0.8, 0.3, '#a5563f', 0.6, 1.5, -0.2)
      k.box(0.44, 0.82, 0.05, TEAL, -0.45, 0, 0.77)
      glow.box(0.46, 0.42, 0.05, AMBER, 0.42, 0.5, 0.77)
    })
  })
}

export function gate(k, glow, { accent }) {
  // on the western shore, open towards the sea
  k.group(-17.4, 1.3, 9, Math.PI / 2, () => {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) k.box(0.95 - i * 0.03, 0.5, 0.95 - i * 0.03, i % 2 ? '#b3aa9b' : '#a29888', s * 1.75, i * 0.5 - 0.1, 0, 0, i * 0.05 * s, 0)
      k.box(1.2, 0.18, 1.2, '#8b8275', s * 1.75, 2.9, 0)
      k.box(0.09, 0.5, 0.09, INK, s * 1.75, 3.08, 0)
      glow.box(0.34, 0.42, 0.34, AMBER, s * 1.75, 3.2, 0)
      k.cone(0.34, 0.26, INK, s * 1.75, 3.62, 0, 4, Math.PI / 4)
      // low wall
      for (let i = 0; i < 4; i++) k.box(0.92, 0.62 - i * 0.07, 0.5, i % 2 ? '#a89e8f' : '#978d7f', s * (2.7 + i * 0.86), -0.12 - i * 0.1, 0)
      // open leaves
      k.group(s * 1.26, 0, 0.1, s * -0.35, () => {
        for (let i = 0; i < 5; i++) k.box(0.13, 1.75 - i * 0.12, 0.07, accent, 0, 0.12, 0.22 + i * 0.22)
        k.beam([0.02, 0.5, 0.1], [0.02, 0.5, 1.25], 0.1, DARK_WOOD)
        k.beam([0.02, 1.2, 0.1], [0.02, 1.2, 1.25], 0.1, DARK_WOOD)
      })
    }
    // the arch
    const n = 12
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI
      const b = ((i + 1) / n) * Math.PI
      const p = (t, r) => [-Math.cos(t) * 1.75 * r, 3.0 + Math.sin(t) * 1.25 * r, 0]
      k.beam(p(a, 1), p(b, 1), 0.26, accent)
      k.beam(p(a, 0.82), p(b, 0.82), 0.1, OCHRE)
    }
    k.beam([0, 4.0, 0], [0, 3.7, 0], 0.03, INK)
    glow.ball(0.2, AMBER, 0, 3.6, 0, 1)
  })
  // jetty beyond it
  for (let i = 0; i < 16; i++) k.box(0.3, 0.09, 1.5, i % 3 ? PALE_WOOD : '#b88a5b', -19.4 - i * 0.34, 0.72, 9)
  for (let x = -20.2; x > -25; x -= 1.6) for (const s of [-1, 1]) k.cyl(0.09, 0.1, 3.4, DARK_WOOD, x, -2.3, 9 + s * 0.68, 6)
}

/* ---------- the walker ---------- */

// a turned wooden figure in a bright coat, with no face
export function walker(accent, lamp) {
  const group = new Group()
  const k = new Kit(90, 0.02)
  k.geo(trunk(0.13, 0.28, 0.62), accent, 0, 0.68, 0)
  k.cyl(0.15, 0.17, 0.12, TEAL, 0, 0.93, 0, 8)
  k.ball(0.17, '#d9a873', 0, 1.15, 0, 1)
  // a straw hat with a wide brim
  k.cyl(0.33, 0.37, 0.04, '#ead7a0', 0, 1.23, 0, 11)
  k.cyl(0.15, 0.19, 0.17, '#e3cd90', 0, 1.26, 0, 9)
  k.cyl(0.192, 0.2, 0.05, TEAL, 0, 1.265, 0, 9)
  k.box(0.26, 0.34, 0.14, TEAL, 0, 0.56, -0.24)
  k.beam([0.2, 0.86, 0.02], [0.32, 0.62, 0.24], 0.085, accent)
  k.beam([-0.2, 0.86, 0.02], [-0.28, 0.52, 0.02], 0.085, accent)
  k.beam([0.32, 0.62, 0.26], [0.32, 0.48, 0.26], 0.02, INK)
  const body = mesh(k, paint(), 'walker')
  const g = new Kit(91, 0)
  g.ball(0.095, lamp, 0.32, 0.4, 0.26, 1)
  const lantern = new Mesh(g.build(), new MeshBasicMaterial({ vertexColors: true }))
  const legs = [-1, 1].map((s) => {
    const l = new Kit(92)
    l.box(0.11, 0.4, 0.12, INK, 0, -0.4, 0)
    l.box(0.12, 0.07, 0.2, DARK_WOOD, 0, -0.42, 0.04)
    const m = mesh(l, paint(), 'walker')
    m.position.set(s * 0.1, 0.42, 0)
    return m
  })
  group.add(body, lantern, ...legs)
  group.scale.setScalar(1.18)
  return { group, body, legs }
}
