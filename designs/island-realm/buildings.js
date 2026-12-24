// Fourteen buildings, one for each kind of work in match.js. Each is drawn around
// its own middle, about four units wide, with its door towards +z.
import { AMBER, BRICK, DARK_WOOD, INK, LIME, OCHRE, PALE_WOOD, SEA, SLATE, STONE, WOOD, slab } from './kit.js'
import { planks } from './boat.js'

const PAVING = '#c9b590'
const GLASS = '#cfe9ea'

export function pane(k, glow, x, y, z, w = 0.5, h = 0.6, frame = LIME, light = AMBER) {
  k.box(w + 0.14, h + 0.14, 0.06, frame, x, y - 0.07, z)
  glow.box(w, h, 0.06, light, x, y, z + 0.02)
  k.box(0.045, h, 0.07, frame, x, y, z + 0.025)
  k.box(w, 0.045, 0.07, frame, x, y + h / 2, z + 0.025)
}
function door(k, x, y, z, color, w = 0.62, h = 1.15, frame = LIME) {
  k.box(w + 0.16, h + 0.08, 0.06, frame, x, y, z)
  k.box(w, h, 0.08, color, x, y, z + 0.01)
  k.box(0.06, 0.06, 0.08, OCHRE, x + w * 0.32, y + h * 0.48, z + 0.03)
}
function pot(k, x, z, bloom = OCHRE, y = 0) {
  k.cyl(0.17, 0.12, 0.26, '#b4583b', x, y, z, 7)
  k.ball(0.22, '#5e9148', x, y + 0.4, z, 0)
  for (let i = 0; i < 4; i++) k.ball(0.07, bloom, x + Math.cos(i * 1.7) * 0.18, y + 0.5 + (i % 2) * 0.08, z + Math.sin(i * 1.7) * 0.16, 0)
}
// a striped awning that leans out over a window
function awning(k, x, y, z, w, out, colors, n = 8) {
  for (let i = 0; i < n; i++) {
    const cx = x - w / 2 + ((i + 0.5) * w) / n
    k.geo(slab(w / n, 0.05, Math.hypot(out, 0.42)), colors[i % 2], cx, y - 0.21, z + out / 2, Math.atan2(0.42, out), 0, 0)
    k.box(w / n, 0.2, 0.04, colors[i % 2], cx, y - 0.6, z + out)
  }
}
function crateOf(k, x, z, colors, y = 0) {
  k.box(0.62, 0.3, 0.46, PALE_WOOD, x, y, z)
  for (let i = 0; i < 6; i++) k.ball(0.11, colors[i % colors.length], x - 0.19 + (i % 3) * 0.19, y + 0.33, z - 0.1 + Math.floor(i / 3) * 0.2, 0)
}
function bench(k, x, z, ry = 0, y = 0) {
  k.group(x, y, z, ry, () => {
    k.box(1.1, 0.07, 0.36, PALE_WOOD, 0, 0.36, 0)
    k.box(1.1, 0.26, 0.06, PALE_WOOD, 0, 0.55, -0.18)
    for (const s of [-1, 1]) k.box(0.07, 0.4, 0.34, INK, s * 0.44, 0, 0)
  })
}

function school(k, glow) {
  k.box(4.2, 0.14, 2.9, PAVING, 0, -0.06, 0.3)
  k.box(3.8, 1.5, 1.7, '#ecd9ae', 0, 0.08, -0.3)
  k.box(3.86, 0.3, 1.76, BRICK, 0, 0.08, -0.3)
  k.gableEnds(3.8, 0.95, 1.7, '#ecd9ae', 0, 1.58, -0.3)
  k.gable(4.2, 1.08, 2.3, '#8f4a35', 0, 1.5, -0.3, 10, '#7d3f2d')
  for (const x of [-1.45, -0.8, 0.8, 1.45]) pane(k, glow, x, 0.66, 0.56, 0.38, 0.62)
  // the bell tower over the door
  k.box(1.02, 2.9, 0.7, LIME, 0, 0.08, 0.4)
  door(k, 0, 0.08, 0.76, SEA, 0.56, 1.1, OCHRE)
  k.cyl(0.27, 0.27, 0.05, '#fffaf0', 0, 1.98, 0.77, 12, Math.PI / 2)
  k.beam([0, 2, 0.81], [0, 2.17, 0.81], 0.035, INK)
  k.beam([0, 2, 0.81], [0.12, 2.0, 0.81], 0.035, INK)
  for (const x of [-0.42, 0.42]) for (const z of [0.14, 0.66]) k.box(0.1, 0.66, 0.1, LIME, x, 2.98, z)
  k.cone(0.2, 0.32, OCHRE, 0, 3.06, 0.4, 8)
  k.ball(0.07, INK, 0, 3.08, 0.4, 0)
  k.geo(slab(1.1, 0.08, 0.8), '#8f4a35', 0, 3.66, 0.4)
  k.cone(0.84, 0.8, '#8f4a35', 0, 3.68, 0.4, 4, Math.PI / 4)
  // squares chalked on the yard
  for (const [x, z] of [[-1.7, 1.0], [-1.7, 1.36], [-1.88, 1.72], [-1.52, 1.72], [-1.7, 2.08]]) k.box(0.3, 0.03, 0.3, '#fffaf0', x, 0.07, z - 0.4)
  bench(k, 1.5, 1.35, 0, 0.08)
}

function clinic(k, glow) {
  k.box(4.2, 0.14, 3, '#cfc8b8', 0, -0.06, 0.2)
  k.box(3.6, 1.7, 2, '#f7f4ea', 0, 0.08, -0.2)
  k.box(3.72, 0.2, 2.12, SEA, 0, 1.72, -0.2)
  k.box(1.5, 1.05, 1.4, '#f7f4ea', -0.8, 1.9, -0.35)
  k.box(1.6, 0.16, 1.5, SEA, -0.8, 2.94, -0.35)
  k.box(0.7, 0.22, 0.08, SEA, -0.8, 2.32, 0.38)
  k.box(0.22, 0.7, 0.08, SEA, -0.8, 2.08, 0.38)
  for (const x of [-1.25, 0.95, 1.42]) pane(k, glow, x, 0.62, 0.82, 0.36, 0.66)
  // a wide door under a canopy, with a ramp
  k.box(1.0, 1.24, 0.06, SLATE, 0, 0.08, 0.82)
  for (const s of [-1, 1]) glow.box(0.4, 1.06, 0.06, GLASS, s * 0.23, 0.14, 0.85)
  k.box(1.5, 0.1, 0.9, SEA, 0, 1.42, 1.2)
  for (const s of [-1, 1]) k.box(0.07, 1.36, 0.07, LIME, s * 0.66, 0.08, 1.56)
  k.geo(slab(1.2, 0.08, 0.7), '#b8b0a0', 0, 0.06, 1.8, 0.1, 0, 0)
  bench(k, 1.35, 1.35, 0, 0.08)
  pot(k, -1.75, 1.3, '#fffaf0', 0.08)
}

function shop(k, glow) {
  k.box(4, 0.14, 3, PAVING, 0, -0.06, 0.25)
  k.box(3.2, 2.7, 1.9, '#d9a441', 0, 0.08, -0.3)
  k.box(3.4, 0.2, 2.1, LIME, 0, 2.74, -0.3)
  k.box(2.1, 0.5, 0.2, LIME, 0, 2.9, 0.6)
  k.box(1.8, 0.3, 0.22, SEA, 0, 3, 0.62)
  // the window with goods in it
  k.box(1.8, 1.1, 0.06, LIME, -0.55, 0.38, 0.67)
  glow.box(1.64, 0.94, 0.06, AMBER, -0.55, 0.46, 0.69)
  ;[SEA, BRICK, '#7ba05b', OCHRE].forEach((c, i) => k.box(0.2, 0.26 + (i % 2) * 0.16, 0.06, c, -1.15 + i * 0.4, 0.46, 0.73))
  door(k, 1, 0.08, 0.67, BRICK)
  awning(k, 0, 2.05, 0.66, 3.2, 0.85, [BRICK, LIME], 9)
  for (const x of [-0.9, 0, 0.9]) pane(k, glow, x, 2.1, 0.66, 0.34, 0.4)
  crateOf(k, -1.5, 1.35, ['#e2703a', '#eab648'], 0.08)
  crateOf(k, -0.75, 1.4, ['#a9bf4a'], 0.08)
  // a sign that swings from the corner
  k.beam([1.6, 2.2, 0.6], [2.15, 2.2, 0.6], 0.05, INK)
  k.cyl(0.24, 0.24, 0.06, OCHRE, 1.95, 1.84, 0.6, 10, Math.PI / 2)
}

function office(k, glow) {
  k.box(4, 0.16, 3, '#b9a583', 0, -0.06, 0.1)
  k.box(3.2, 3.5, 2, BRICK, 0, 0.08, -0.3)
  for (const y of [1.3, 2.45]) k.box(3.32, 0.12, 2.12, LIME, 0, y, -0.3)
  k.box(3.44, 0.2, 2.24, LIME, 0, 3.56, -0.3)
  k.box(0.9, 0.5, 0.8, SLATE, -0.8, 3.76, -0.5)
  for (let f = 0; f < 3; f++) for (let i = 0; i < 4; i++) if (f || i !== 1) pane(k, glow, -1.17 + i * 0.78, 0.5 + f * 1.13, 0.72, 0.42, 0.6)
  door(k, -0.39, 0.08, 0.72, SEA)
  k.box(1.05, 0.09, 0.66, SEA, -0.39, 1.38, 1)
  for (const s of [-1, 1]) {
    k.box(0.5, 0.36, 0.5, STONE, s * 1.5, 0.08, 1.2)
    k.ball(0.34, '#6c9147', s * 1.5, 0.72, 1.2, 1)
  }
  bench(k, 0.55, 1.35, 0, 0.08)
}

function studio(k, glow) {
  // a steep roof down to the ground, glazed at the front
  k.box(3.8, 0.14, 3, PAVING, 0, -0.05, 0.1)
  const H = 3.1
  for (const s of [-1, 1]) {
    k.geo(slab(0.12, Math.hypot(1.55, H), 2.5), s > 0 ? SEA : '#37898c', s * 0.77, H / 2 + 0.05, -0.1, 0, 0, s * Math.atan2(1.55, H))
    k.geo(slab(0.06, 0.9, 0.8), '#bfe0dc', s * 0.9, H * 0.47, -0.2, 0, 0, s * Math.atan2(1.55, H))
  }
  k.tri([-1.46, 0.08, 0.95], [1.46, 0.08, 0.95], [0, 3, 0.95], '#efe0c0')
  k.tri([1.46, 0.08, -1.21], [-1.46, 0.08, -1.21], [0, 3, -1.21], '#efe0c0')
  door(k, 0.48, 0.08, 0.97, BRICK, 0.56, 1.15)
  pane(k, glow, -0.42, 0.55, 0.97, 0.6, 0.72)
  pane(k, glow, 0, 1.75, 0.97, 0.36, 0.42)
  // a drawing board outside, a ladder and paint pots
  k.group(-1.75, 0.02, 1.1, 0.35, () => {
    for (const x of [-0.4, 0.4]) k.beam([x, 0, 0.1], [x, 1.05, -0.1], 0.07, WOOD)
    k.geo(slab(1.05, 0.05, 0.75), PALE_WOOD, 0, 0.98, 0, 0.6, 0, 0)
    k.geo(slab(0.8, 0.02, 0.54), '#fffaf0', 0, 1.02, 0.01, 0.6, 0, 0)
    k.geo(slab(0.5, 0.022, 0.05), BRICK, -0.05, 1.05, 0, 0.6, 0.3, 0)
    k.geo(slab(0.3, 0.022, 0.05), SEA, 0.1, 1.0, 0.12, 0.6, -0.5, 0)
  })
  for (const x of [1.4, 1.74]) k.beam([x + 0.32, 0, 0.9], [x - 0.78, 2.3, 0.35], 0.06, WOOD)
  for (let i = 1; i < 7; i++) k.beam([1.72 - i * 0.153, i * 0.33, 0.9 - i * 0.078], [2.06 - i * 0.153, i * 0.33, 0.9 - i * 0.078], 0.045, WOOD)
  for (const [x, z, c] of [[1.15, 1.45, BRICK], [1.5, 1.6, OCHRE], [0.98, 1.8, SEA]]) {
    k.cyl(0.14, 0.13, 0.24, '#9aa3a4', x, 0.06, z, 9)
    k.cyl(0.12, 0.12, 0.03, c, x, 0.29, z, 9)
  }
}

function farm(k, glow) {
  k.box(2.9, 1.5, 2, '#a5452f', -0.45, 0, -0.3)
  // a barn roof with a break in it, the ridge running front to back
  const at = (s, a, b) => {
    const mx = (a[0] + b[0]) / 2
    const my = (a[1] + b[1]) / 2
    k.geo(slab(Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.05, 0.1, 2.4), SLATE, -0.45 + s * mx, my, -0.3, 0, 0, s * Math.atan2(b[1] - a[1], b[0] - a[0]))
  }
  for (const s of [-1, 1]) {
    at(s, [1.62, 1.4], [1.02, 2.4])
    at(s, [1.02, 2.4], [0, 2.95])
  }
  for (const [z, f] of [[0.7, 1], [-1.3, -1]]) {
    const p = [[-1.9, 1.5], [1, 1.5], [0.5, 2.36], [-0.45, 2.86], [-1.4, 2.36]].map(([x, y]) => [x, y, z])
    for (let i = 1; i < 4; i++) f > 0 ? k.tri(p[0], p[i], p[i + 1], '#a5452f') : k.tri(p[0], p[i + 1], p[i], '#a5452f')
  }
  k.box(1.2, 1.3, 0.06, LIME, -0.45, 0, 0.72)
  k.box(1.06, 1.2, 0.07, '#8b3726', -0.45, 0.03, 0.73)
  for (const s of [-1, 1]) k.beam([-0.45 - s * 0.5, 0.08, 0.79], [-0.45 + s * 0.5, 1.18, 0.79], 0.08, LIME)
  k.box(0.07, 1.2, 0.08, LIME, -0.45, 0.03, 0.76)
  pane(k, glow, -0.45, 1.78, 0.71, 0.42, 0.42)
  for (const x of [-1.5, 0.6]) pane(k, glow, x, 0.62, 0.71, 0.32, 0.36)
  // silo, bales, fence
  k.cyl(0.58, 0.62, 2.9, '#cfc8b8', 1.75, 0, -0.7, 12)
  for (const y of [0.8, 1.6, 2.4]) k.cyl(0.62, 0.62, 0.06, STONE, 1.75, y, -0.7, 12)
  k.ball(0.6, BRICK, 1.75, 2.9, -0.7, 1, 1, 0.7, 1)
  for (const [x, y, z] of [[1.3, 0.3, 0.75], [1.9, 0.3, 0.95], [1.6, 0.8, 0.85]]) k.cyl(0.3, 0.3, 0.6, y > 0.5 ? '#e6c25e' : '#dcb44e', x, y - 0.3, z, 10, Math.PI / 2, 0, 0)
  for (let i = 0; i < 5; i++) k.box(0.08, 0.6, 0.08, WOOD, -2.2 + i * 0.75, 0, 1.75)
  for (const y of [0.22, 0.44]) k.box(3.1, 0.07, 0.05, PALE_WOOD, -0.7, y, 1.78)
}

function ship(k, glow) {
  // hauled out on a slip for the winter, ladder against the side
  for (const x of [-1.3, 0, 1.3]) {
    k.box(0.2, 0.2, 1.9, DARK_WOOD, x, 0, 0)
    for (const s of [-1, 1]) k.beam([x, 0.1, s * 0.85], [x, 0.95, s * 0.52], 0.1, WOOD)
  }
  k.group(0, 0.28, 0, 0, () => {
    planks(k, 5, 1, 1.3, ['#23566a', '#28606f', '#2f6f7c', '#f0e6d0', BRICK, '#f0e6d0'])
    planks(k, 5, 1, 1.3, ['#23566a'], 0.92)
    k.box(3.5, 0.08, 1.4, PALE_WOOD, 0, 0.95, 0)
    k.box(1.5, 0.95, 1.05, LIME, -0.75, 1.02, 0)
    k.box(1.72, 0.1, 1.26, BRICK, -0.75, 1.97, 0)
    k.box(0.9, 0.6, 0.8, LIME, -0.9, 2.06, 0)
    k.box(1.06, 0.09, 0.96, BRICK, -0.9, 2.66, 0)
    for (const x of [-1.2, -0.75, -0.3]) glow.box(0.28, 0.34, 0.04, AMBER, x, 1.4, 0.53)
    for (const x of [-1.12, -0.7]) glow.box(0.26, 0.28, 0.04, AMBER, x, 2.24, 0.41)
    k.cyl(0.16, 0.18, 0.6, OCHRE, -1.45, 2.06, 0, 8)
    k.beam([0.95, 1, 0], [0.95, 4.1, 0], 0.1, WOOD)
    k.beam([0.95, 1.7, 0], [2, 3.1, 0], 0.07, WOOD)
    k.beam([0.95, 4, 0], [2.5, 1.7, 0], 0.025, INK)
    k.beam([0.95, 4, 0], [-1.3, 2.75, 0], 0.025, INK)
    k.tri([0.98, 4.02, 0], [0.98, 3.66, 0], [0.4, 3.84, 0.06], OCHRE)
    k.tri([0.98, 4.02, 0], [0.4, 3.84, 0.06], [0.98, 3.66, 0], OCHRE)
  })
  for (const x of [0.35, 0.68]) k.beam([x, 0, 1.55], [x, 1.75, 0.95], 0.06, PALE_WOOD)
  for (let i = 1; i < 6; i++) k.beam([0.35, i * 0.3, 1.55 - i * 0.103], [0.68, i * 0.3, 1.55 - i * 0.103], 0.045, PALE_WOOD)
  for (const [x, z] of [[-1.7, 1.5], [-1.2, 1.7]]) {
    k.cyl(0.26, 0.26, 0.55, SEA, x, 0, z, 9)
    k.cyl(0.275, 0.275, 0.06, LIME, x, 0.26, z, 9)
  }
}

function cafe(k, glow) {
  k.box(4.2, 0.14, 3.2, PAVING, 0, -0.06, 0.3)
  k.box(2.7, 1.6, 1.8, '#f0e2c4', -0.5, 0.08, -0.4)
  k.gableEnds(2.7, 0.95, 1.8, '#f0e2c4', -0.5, 1.68, -0.4)
  k.gable(3.1, 1.1, 2.4, '#3d6f73', -0.5, 1.58, -0.4, 9, '#356266')
  k.box(0.6, 3.1, 0.6, BRICK, 0.55, 0.08, -0.7)
  k.box(0.72, 0.14, 0.72, LIME, 0.55, 3.16, -0.7)
  // the hatch, with loaves on the sill
  k.box(1.5, 0.95, 0.06, LIME, -0.95, 0.72, 0.52)
  glow.box(1.36, 0.8, 0.06, AMBER, -0.95, 0.8, 0.54)
  k.box(1.7, 0.08, 0.42, PALE_WOOD, -0.95, 0.66, 0.68)
  for (let i = 0; i < 5; i++) k.ball(0.13, i % 2 ? '#b9763a' : '#cf8f4c', -1.5 + i * 0.28, 0.82, 0.72, 1, 1.3, 0.8, 0.8)
  awning(k, -0.95, 1.95, 0.52, 1.7, 0.7, [OCHRE, LIME], 6)
  door(k, 0.35, 0.08, 0.52, BRICK, 0.56, 1.2)
  // two tables under parasols
  for (const [x, z, c] of [[1.55, 0.9, BRICK], [0.9, 1.65, OCHRE]]) {
    k.cyl(0.4, 0.4, 0.06, LIME, x, 0.62, z, 10)
    k.cyl(0.04, 0.05, 1.85, WOOD, x, 0.06, z, 6)
    k.cone(0.85, 0.42, [c, c, LIME, LIME], x, 1.72, z, 8)
    for (const a of [0.6, 2.9]) k.cyl(0.15, 0.15, 0.36, SEA, x + Math.cos(a) * 0.58, 0.06, z + Math.sin(a) * 0.4, 8)
  }
  pot(k, -1.95, 0.85, '#e0563f', 0.08)
}

function factory(k, glow) {
  k.box(4.4, 0.14, 3, '#bfb5a2', 0, -0.06, 0.1)
  k.box(3.7, 1.5, 2.1, '#c98a5a', -0.1, 0.08, -0.3)
  // saw-tooth roof, lit from its upright sides
  for (let i = 0; i < 3; i++) {
    const x0 = -1.95 + i * 1.233
    const x1 = x0 + 1.233
    k.quad([x0, 1.58, 0.75], [x0, 1.58, -1.35], [x0, 2.5, -1.35], [x0, 2.5, 0.75], SLATE)
    glow.box(0.04, 0.6, 1.7, AMBER, x0 - 0.03, 1.74, -0.3)
    k.quad([x0, 2.5, 0.75], [x0, 2.5, -1.35], [x1, 1.58, -1.35], [x1, 1.58, 0.75], '#8a9296')
    k.quad([x0, 2.5, 0.75], [x1, 1.58, 0.75], [x1, 1.58, -1.35], [x0, 2.5, -1.35], SLATE)
    k.tri([x0, 1.58, 0.75], [x1, 1.58, 0.75], [x0, 2.5, 0.75], '#c98a5a')
    k.tri([x0, 1.58, -1.35], [x0, 2.5, -1.35], [x1, 1.58, -1.35], '#c98a5a')
  }
  k.box(1.2, 1.2, 0.06, LIME, -1, 0.08, 0.77)
  for (let i = 0; i < 6; i++) k.box(1.06, 0.16, 0.07, i % 2 ? SEA : '#2a7377', -1, 0.1 + i * 0.18, 0.79)
  door(k, 1.45, 0.08, 0.76, BRICK, 0.5, 1.1)
  for (const x of [0.12, 0.76]) pane(k, glow, x, 0.62, 0.76, 0.44, 0.56)
  k.cyl(0.24, 0.36, 4.1, BRICK, 1.45, 0, -1, 10)
  for (const y of [3.1, 3.7]) k.cyl(0.29, 0.3, 0.16, LIME, 1.45, y, -1, 10)
  // a cart of timber by the door
  k.box(1.1, 0.1, 0.6, PALE_WOOD, -0.7, 0.36, 1.5)
  for (const s of [-1, 1]) for (const z of [1.18, 1.82]) k.cyl(0.18, 0.18, 0.08, INK, -0.7 + s * 0.36, 0.22, z, 10, Math.PI / 2)
  for (let i = 0; i < 4; i++) k.box(1.3, 0.1, 0.12, i % 2 ? '#d9b381' : WOOD, -0.7, 0.46 + Math.floor(i / 3) * 0.1, 1.32 + (i % 3) * 0.18)
}

function theatre(k, glow) {
  k.box(4, 0.14, 3.2, '#cfc3ab', 0, -0.06, 0.2)
  k.box(3.2, 2.5, 1.9, '#8f3b46', 0, 0.08, -0.5)
  k.box(3.4, 0.18, 2.1, LIME, 0, 2.5, -0.5)
  k.box(1.9, 0.9, 1.4, '#7d323c', 0, 2.68, -0.7)
  k.box(2.05, 0.14, 1.55, LIME, 0, 3.58, -0.7)
  // columns and a gable in front, bulbs along the canopy
  for (let i = 0; i < 3; i++) k.box(3 - i * 0.24, 0.12, 0.5 + i * 0.1, i % 2 ? '#d8ceb8' : LIME, 0, 0.06 + i * 0.12, 1.25 - i * 0.16)
  for (const x of [-1.2, -0.42, 0.42, 1.2]) {
    k.cyl(0.13, 0.15, 1.75, LIME, x, 0.3, 0.85, 9)
    k.box(0.36, 0.1, 0.36, LIME, x, 2.0, 0.85)
  }
  k.box(3.1, 0.24, 0.7, OCHRE, 0, 2.08, 0.72)
  k.tri([-1.6, 2.32, 1.06], [1.6, 2.32, 1.06], [0, 3.05, 1.06], LIME)
  k.quad([-1.6, 2.32, 1.06], [0, 3.05, 1.06], [0, 3.05, 0.4], [-1.6, 2.32, 0.4], '#d8ceb8')
  k.quad([1.6, 2.32, 1.06], [1.6, 2.32, 0.4], [0, 3.05, 0.4], [0, 3.05, 1.06], '#d8ceb8')
  // two masks, one up and one down
  for (const s of [-1, 1]) k.ball(0.2, s > 0 ? OCHRE : SEA, s * 0.26, 2.58, 1.1, 1, 0.8, 1, 0.3)
  for (let i = 0; i < 9; i++) glow.ball(0.07, AMBER, -1.4 + i * 0.35, 2.2, 1.12, 0)
  for (const x of [-0.8, 0, 0.8]) {
    k.box(0.52, 1.35, 0.06, DARK_WOOD, x, 0.3, 0.46)
    glow.box(0.32, 0.8, 0.06, AMBER, x, 0.62, 0.48)
  }
  for (const s of [-1, 1]) {
    k.box(0.5, 0.86, 0.08, INK, s * 1.8, 0.12, 1.1, 0, s * -0.3, 0)
    k.box(0.38, 0.7, 0.08, s > 0 ? SEA : OCHRE, s * 1.8, 0.2, 1.13, 0, s * -0.3, 0)
  }
}

function library(k, glow) {
  k.box(4, 0.14, 3.2, '#cfc3ab', 0, -0.06, 0.2)
  k.box(3.4, 2, 2, '#ddd2ba', 0, 0.08, -0.5)
  k.box(3.6, 0.2, 2.2, STONE, 0, 2.08, -0.5)
  k.cyl(0.95, 1, 0.55, '#ddd2ba', 0, 2.28, -0.5, 12)
  k.cyl(1.08, 1.08, 0.12, STONE, 0, 2.8, -0.5, 12)
  k.ball(0.92, SEA, 0, 2.9, -0.5, 2, 1, 0.85, 1)
  k.cyl(0.1, 0.12, 0.34, LIME, 0, 3.62, -0.5, 7)
  k.ball(0.1, OCHRE, 0, 4.02, -0.5, 0)
  for (const x of [-1.25, -0.72, 0.72, 1.25]) {
    pane(k, glow, x, 0.62, 0.52, 0.3, 1.05)
    k.cyl(0.22, 0.22, 0.08, LIME, x, 1.72, 0.54, 10, Math.PI / 2)
  }
  door(k, 0, 0.32, 0.52, DARK_WOOD, 0.62, 1.25, STONE)
  // the steps are books
  ;[[2.1, BRICK], [1.75, SEA], [1.4, OCHRE]].forEach(([w, c], i) => {
    k.box(w, 0.12, 0.62, '#fffaf0', 0, 0.1 + i * 0.11 - 0.02, 1.3 - i * 0.22)
    k.box(w + 0.1, 0.035, 0.68, c, 0, 0.19 + i * 0.11, 1.3 - i * 0.22)
  })
  // an open book on a stand
  k.box(0.12, 0.8, 0.12, WOOD, 1.6, 0.06, 1.25)
  for (const s of [-1, 1]) k.geo(slab(0.4, 0.05, 0.5), '#fffaf0', 1.6 + s * 0.18, 0.94, 1.28, 0.5, 0, s * 0.2)
  bench(k, -1.55, 1.3, 0.2, 0.08)
}

function greenhouse(k, glow) {
  k.box(4.2, 0.14, 3, PAVING, 0, -0.06, 0.2)
  const pale = ['#c4e2da', '#b4d8d0', '#d2ebe4']
  k.box(3.1, 0.42, 1.9, BRICK, 0, 0.08, -0.3)
  k.box(3, 1.15, 1.8, pale, 0, 0.5, -0.3)
  k.gableEnds(3, 1, 1.8, '#c4e2da', 0, 1.65, -0.3)
  k.gable(3.1, 1.06, 2, '#bcdcd5', 0, 1.63, -0.3, 7, LIME)
  k.box(3.2, 0.1, 0.12, LIME, 0, 2.68, -0.3)
  for (let i = 0; i <= 7; i++) for (const s of [-1, 1]) k.box(0.06, 1.2, 0.06, LIME, -1.5 + i * 0.4285, 0.48, -0.3 + s * 0.92)
  for (const s of [-1, 1]) k.box(3.1, 0.08, 0.08, LIME, 0, 1.62, -0.3 + s * 0.92)
  // green shapes against the glass, and one lamp inside
  for (let i = 0; i < 6; i++) {
    const x = -1.28 + i * 0.43 + (i > 2 ? 0.42 : 0)
    if (x < 1.4) k.ball(0.18 + (i % 3) * 0.05, ['#5e9148', '#77a553', '#4c7f4a'][i % 3], x, 0.8 + (i % 2) * 0.24, 0.6, 0, 0.9, 1.3, 0.3)
  }
  door(k, 0.21, 0.08, 0.64, SEA, 0.52, 1.35)
  for (const x of [-0.65, 1.06]) glow.box(0.34, 0.3, 0.04, AMBER, x, 1.24, 0.625)
  // beds and a can
  for (const x of [-1.35, 1.45]) {
    k.box(1.1, 0.26, 0.6, WOOD, x, 0.06, 1.3)
    k.box(1, 0.06, 0.5, '#5b4032', x, 0.29, 1.3)
    for (let i = 0; i < 5; i++) k.ball(0.12, i % 2 ? '#7fa551' : '#5e9148', x - 0.4 + i * 0.2, 0.42, 1.24 + (i % 2) * 0.14, 0)
    for (let i = 0; i < 3; i++) k.ball(0.06, x > 0 ? '#e0563f' : '#f0b43c', x - 0.3 + i * 0.3, 0.56, 1.36, 0)
  }
  k.cyl(0.14, 0.16, 0.28, SEA, 0.3, 0.08, 1.65, 8)
  k.beam([0.42, 0.18, 1.65], [0.66, 0.4, 1.65], 0.045, SEA)
}

function lab(k, glow) {
  k.box(4.2, 0.14, 3, '#cfc8b8', 0, -0.06, 0.2)
  // a round house with a dome that opens
  k.cyl(1.2, 1.25, 2, '#f2ecdd', -0.6, 0.08, -0.3, 14)
  k.cyl(1.32, 1.32, 0.16, SLATE, -0.6, 2.04, -0.3, 14)
  k.ball(1.2, ['#8fa9ad', '#9db5b8', '#86a0a5'], -0.6, 2.2, -0.3, 2, 1, 0.92, 1)
  k.group(-0.6, 2.2, -0.3, 0.5, () => {
    for (let i = 1; i < 6; i++) k.geo(slab(0.4, 0.1, 0.36), INK, 0, Math.sin(i * 0.26) * 1.12, Math.cos(i * 0.26) * 1.2, Math.PI / 2 - i * 0.26, 0, 0)
    k.beam([0, 0.5, 0.7], [0, 1.15, 1.75], 0.3, LIME)
    k.beam([0, 1.12, 1.7], [0, 1.24, 1.9], 0.38, OCHRE)
  })
  k.box(1.9, 1.35, 1.6, '#e3d6ba', 1.1, 0.08, -0.35)
  k.box(2.04, 0.14, 1.74, SEA, 1.1, 1.42, -0.35)
  for (const x of [0.92, 1.55]) pane(k, glow, x, 0.55, 0.46, 0.4, 0.54)
  door(k, -0.6, 0.08, 0.92, SEA, 0.56, 1.15)
  for (const x of [-1.32, 0.12]) glow.box(0.28, 0.44, 0.1, AMBER, x, 0.8, 0.66)
  // a mast with cups that turn in the wind, and a rain gauge
  k.beam([1.75, 1.5, -0.8], [1.75, 3, -0.8], 0.05, INK)
  for (let i = 0; i < 3; i++) k.ball(0.1, BRICK, 1.75 + Math.cos(i * 2.1) * 0.3, 3, -0.8 + Math.sin(i * 2.1) * 0.3, 0)
  k.box(0.5, 0.05, 0.5, PALE_WOOD, 1.5, 0.75, 1.3)
  for (const s of [-1, 1]) k.box(0.07, 0.7, 0.4, WOOD, 1.5 + s * 0.18, 0.06, 1.3)
  ;[SEA, OCHRE, BRICK].forEach((c, i) => k.cyl(0.03 + i * 0.012, 0.09, 0.22, c, 1.34 + i * 0.17, 0.8, 1.3, 7))
}

function station(k, glow) {
  k.box(4.4, 0.3, 1.9, '#c9b590', 0, -0.06, -0.4)
  k.box(4.4, 0.06, 0.14, LIME, 0, 0.23, 0.42)
  k.box(2.6, 1.35, 1.2, '#e2c48c', -0.4, 0.24, -0.6)
  k.gableEnds(2.6, 0.75, 1.2, '#e2c48c', -0.4, 1.59, -0.6)
  k.gable(3, 0.9, 1.8, BRICK, -0.4, 1.48, -0.6, 8, '#a34b34')
  for (const x of [-1.3, 0.5]) pane(k, glow, x, 0.72, 0.02, 0.42, 0.56)
  door(k, -0.4, 0.24, 0.02, SEA, 0.56, 1.08)
  // the clock
  k.box(0.7, 3.1, 0.7, LIME, 1.4, 0.2, -0.6)
  k.cyl(0.26, 0.26, 0.05, '#fffaf0', 1.4, 2.72, -0.24, 12, Math.PI / 2)
  k.beam([1.4, 2.74, -0.2], [1.4, 2.92, -0.2], 0.035, INK)
  k.beam([1.4, 2.74, -0.2], [1.54, 2.68, -0.2], 0.035, INK)
  k.cone(0.62, 0.7, BRICK, 1.4, 3.3, -0.6, 4, Math.PI / 4)
  // a short piece of track with one small carriage on it
  for (let i = 0; i < 9; i++) k.box(0.2, 0.06, 0.95, DARK_WOOD, -2.2 + i * 0.55, 0, 1.25)
  for (const z of [0.95, 1.55]) k.box(4.8, 0.08, 0.07, SLATE, 0, 0.05, z)
  k.box(1.9, 0.75, 0.86, SEA, -1.0, 0.3, 1.25)
  k.box(1.86, 0.34, 0.8, LIME, -1.0, 1.04, 1.25)
  k.box(2.05, 0.1, 0.98, SLATE, -1.0, 1.36, 1.25)
  for (let i = 0; i < 4; i++) glow.box(0.32, 0.26, 0.04, AMBER, -1.68 + i * 0.45, 1.07, 1.66)
  k.box(1.94, 0.07, 0.9, OCHRE, -1.0, 0.7, 1.25)
  for (const x of [-1.6, -0.4]) for (const z of [0.93, 1.57]) k.cyl(0.18, 0.18, 0.08, INK, x, 0.2, z, 10, Math.PI / 2)
  ;[['#8a5a3a', 0.5], [OCHRE, 0.36]].forEach(([c, w], i) => k.box(w, 0.32, 0.24, c, 0.75 + i * 0.46, 0.24, 0.2))
}

export const DRAW = { school, clinic, shop, office, studio, farm, ship, cafe, factory, theatre, library, greenhouse, lab, station }
