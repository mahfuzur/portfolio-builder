// Ten shapes that could stand for anything, built from dark faces and lines of light.
// Each is written in its own metres: standing on y = 0, about 11 high.
const TAU = Math.PI * 2

// Collects faces and lines, and knows how to turn a prism into both.
export function builder() {
  const lines = []
  const faces = []
  const seg = (a, b, w = 0.05, tone = 0, light = 1) => lines.push({ a, b, w, tone, light })
  const tri = (a, b, c, shade) => faces.push({ a, b, c, shade })
  const quad = (a, b, c, d, shade) => {
    tri(a, b, c, shade)
    tri(a, c, d, shade)
  }
  const ring = (n, r, y, turn = 0, cx = 0, cz = 0, sx = 1, sz = 1) =>
    Array.from({ length: n }, (_, i) => {
      const t = turn + (i / n) * TAU
      return [cx + Math.cos(t) * r * sx, y, cz + Math.sin(t) * r * sz]
    })
  // a solid between two outlines with the same number of corners
  const solid = (low, high, { w = 0.05, tone = 0, cap = true, foot = true, ribs = true, light = 1 } = {}) => {
    const n = low.length
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      quad(low[i], low[j], high[j], high[i], 0.12 + 0.5 * Math.abs(Math.sin((i / n) * Math.PI)))
      if (foot) seg(low[i], low[j], w, tone, light)
      seg(high[i], high[j], w, tone, light)
      if (ribs) seg(low[i], high[i], w, tone, light)
      if (cap && i > 0 && i < n - 1) tri(high[0], high[i], high[i + 1], 0.75)
    }
  }
  const box = (cx, y0, cz, x, y, z, o) => {
    const at = (h) => [
      [cx - x / 2, h, cz + z / 2],
      [cx + x / 2, h, cz + z / 2],
      [cx + x / 2, h, cz - z / 2],
      [cx - x / 2, h, cz - z / 2],
    ]
    solid(at(y0), at(y0 + y), o)
  }
  const cone = (n, r0, r1, y0, y1, o = {}) => solid(ring(n, r0, y0, o.turn, o.cx, o.cz), ring(n, r1, y1, o.turn, o.cx, o.cz), o)
  // a flat outline given depth
  const slab = (points, z0, z1, o = {}) => {
    const { w = 0.05, tone = 0, light = 1, every = 1 } = o
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length]
      seg([...p, z0], [...q, z0], w, tone, light)
      seg([...p, z1], [...q, z1], w * 0.8, tone, light * 0.6)
      if (i % every === 0) seg([...p, z0], [...p, z1], w * 0.8, tone, light * 0.7)
      quad([...p, z0], [...q, z0], [...q, z1], [...p, z1], 0.5)
    })
  }
  return { lines, faces, seg, tri, quad, ring, solid, box, cone, slab }
}

const arch = (b, r) => {
  const outer = 3.9
  const inner = 2.5
  const legs = 5.2 + r
  const n = 18
  const bow = (rad, y0) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(Math.PI - (i / n) * Math.PI) * rad, y0 + Math.sin((i / n) * Math.PI) * rad])
  const out = [[-outer, 0], ...bow(outer, legs), [outer, 0]]
  const inn = [[-inner, 0], ...bow(inner, legs), [inner, 0]]
  for (const [z, light] of [[1.1, 1], [-1.1, 0.55]]) {
    for (let i = 0; i < out.length - 1; i++) {
      b.seg([...out[i], z], [...out[i + 1], z], 0.06, 0, light)
      b.seg([...inn[i], z], [...inn[i + 1], z], 0.06, 0, light)
      b.quad([...out[i], z], [...out[i + 1], z], [...inn[i + 1], z], [...inn[i], z], z > 0 ? 0.25 : 0.1)
      if (i > 0 && i % 2 === 1) b.seg([...out[i], z], [...inn[i], z], 0.035, 1, light * 0.8)
    }
    for (const y of [1.3, 2.6, 3.9]) for (const s of [-1, 1]) b.seg([s * outer, y, z], [s * inner, y, z], 0.035, 1, light * 0.8)
  }
  for (let i = 0; i < out.length - 1; i++) {
    b.quad([...out[i], 1.1], [...out[i + 1], 1.1], [...out[i + 1], -1.1], [...out[i], -1.1], 0.5)
    b.quad([...inn[i], 1.1], [...inn[i + 1], 1.1], [...inn[i + 1], -1.1], [...inn[i], -1.1], 0.7)
    if (i % 3 === 1) b.seg([...inn[i], 1.1], [...inn[i], -1.1], 0.035, 0, 0.6)
  }
}
const tower = (b, r) => {
  const turn = Math.PI / 4
  const wide = (y) => 2.5 * (1 - y / 11) ** 1.35 + 0.55
  const floors = [0, 1.5, 2.9, 4.2, 5.4, 6.5, 7.5, 8.4]
  floors.slice(0, -1).forEach((y, i) => {
    const low = b.ring(4, wide(y), y, turn)
    const high = b.ring(4, wide(floors[i + 1]), floors[i + 1], turn)
    b.solid(low, high, { w: 0.055, cap: i === floors.length - 2, foot: i === 0 })
    for (let k = 0; k < 4; k++) {
      b.seg(low[k], high[(k + 1) % 4], 0.03, 1, 0.75)
      b.seg(low[(k + 1) % 4], high[k], 0.03, 1, 0.75)
    }
  })
  b.box(0, 8.4, 0, 2.1, 0.5, 2.1, { w: 0.05, tone: 1 })
  b.cone(4, 0.6, 0.04, 8.9, 12.4 + r, { w: 0.05, turn })
}
const pyramid = (b, r) => {
  const turn = Math.PI / 4
  const top = 8.4 + r
  b.cone(4, 6, 0.01, 0, top, { w: 0.07, turn })
  for (let i = 1; i < 8; i++) {
    const y = (top * i) / 8
    const ring = b.ring(4, 6 * (1 - i / 8), y, turn)
    ring.forEach((p, k) => b.seg(p, ring[(k + 1) % 4], 0.035, 1, 0.85))
  }
}
const dome = (b, r) => {
  const n = 14
  b.cone(n, 4.6, 4.6, 0, 1.4, { w: 0.05, tone: 1 })
  const R = 4.3
  let low = b.ring(n, R, 1.4)
  for (let i = 1; i <= 6; i++) {
    const t = (i / 6) * (Math.PI / 2) * 0.97
    const high = b.ring(n, Math.cos(t) * R, 1.4 + Math.sin(t) * (R + 1 + r))
    b.solid(low, high, { w: 0.045, cap: i === 6, foot: i === 1 })
    low = high
  }
  b.seg([0, 6.6 + r, 0], [0, 10 + r, 0], 0.06, 1)
}
const steps = (b, r) => {
  for (let i = 0; i < 6; i++) b.box(0, i * 1.45, 0, 8.6 - i * 1.4, 1.45, 8.6 - i * 1.4, { w: 0.055, tone: i % 2, foot: i === 0 })
  b.cone(4, 0.7, 0.02, 8.7, 11 + r, { w: 0.05, turn: Math.PI / 4 })
}
const ring = (b, r) => {
  const n = 28
  const cy = 5.7
  const at = (rad, i, z) => [Math.cos((i / n) * TAU) * rad, cy + Math.sin((i / n) * TAU) * rad, z]
  for (let i = 0; i < n; i++) {
    for (const [z, light] of [[0.7, 1], [-0.7, 0.55]]) {
      b.seg(at(5, i, z), at(5, i + 1, z), 0.06, 0, light)
      b.seg(at(3.7, i, z), at(3.7, i + 1, z), 0.06, 1, light)
      if (i % 2 === 0) b.seg(at(5, i, z), at(3.7, i, z), 0.03, 0, light * 0.8)
      b.quad(at(5, i, z), at(5, i + 1, z), at(3.7, i + 1, z), at(3.7, i, z), z > 0 ? 0.25 : 0.1)
    }
    b.quad(at(5, i, 0.7), at(5, i + 1, 0.7), at(5, i + 1, -0.7), at(5, i, -0.7), 0.5)
    b.quad(at(3.7, i, 0.7), at(3.7, i + 1, 0.7), at(3.7, i + 1, -0.7), at(3.7, i, -0.7), 0.7)
  }
  b.box(0, 0, 0, 5.4, 1.1 + r * 0.2, 2.6, { w: 0.05 })
}
const needles = (b, r) => {
  for (const [x, z, h, s] of [[-2.6, 0.6, 7.4, 1], [0.3, -0.8, 11 + r, 1.25], [2.9, 0.9, 5.8, 0.9]]) {
    const o = { turn: Math.PI / 4, cx: x, cz: z }
    b.cone(4, s * 1.25, s * 0.8, 0, h * 0.86, { ...o, w: 0.055 })
    b.cone(4, s * 0.8, 0.02, h * 0.86, h, { ...o, w: 0.055, tone: 1 })
    for (let y = 1.2; y < h * 0.8; y += 1.5) {
      const q = b.ring(4, s * (1.25 - (0.45 * y) / (h * 0.86)), y, o.turn, x, z)
      q.forEach((p, k) => b.seg(p, q[(k + 1) % 4], 0.03, 1, 0.7))
    }
  }
}
const colonnade = (b, r) => {
  b.box(0, 0, 0, 9.6, 0.7, 3.6, { w: 0.05 })
  for (let i = 0; i < 5; i++) b.cone(8, 0.62, 0.5, 0.7, 6.4, { cx: -3.9 + i * 1.95, cz: 0.6, w: 0.035, tone: 1, foot: false })
  b.box(0, 6.4, 0, 9.6, 1.1, 3.6, { w: 0.055 })
  const roof = [[-5, 7.5], [5, 7.5], [0, 10 + r]]
  b.slab(roof, 1.9, -1.7, { w: 0.06 })
  b.tri([-5, 7.5, 1.9], [5, 7.5, 1.9], [0, 10 + r, 1.9], 0.25)
}
const stair = (b, r) => {
  b.cone(6, 0.55, 0.4, 0, 11 + r, { w: 0.05 })
  const n = 26
  for (let i = 0; i < n; i++) {
    const t = i * 0.42
    const y = 0.4 + i * 0.38
    const p = (rad, a, h) => [Math.cos(t + a) * rad, y + h, Math.sin(t + a) * rad]
    b.solid([p(0.5, 0, 0), p(3.4, 0, 0), p(3.4, 0.36, 0), p(0.5, 0.36, 0)], [p(0.5, 0, 0.22), p(3.4, 0, 0.22), p(3.4, 0.36, 0.22), p(0.5, 0.36, 0.22)], { w: 0.035, tone: 1, ribs: false })
  }
}
const crystal = (b, r) => {
  b.box(0, 0, 0, 4.4, 0.8, 4.4, { w: 0.05, tone: 1 })
  const n = 7
  b.cone(n, 0.4, 3.1, 1.3, 6, { w: 0.06, cap: false, foot: false })
  b.cone(n, 3.1, 1.7, 6, 8.2 + r, { w: 0.06, foot: false, cap: false })
  b.cone(n, 1.7, 0.03, 8.2 + r, 10.8 + r, { w: 0.05, tone: 1, foot: false })
}

export const SHAPES = [arch, tower, pyramid, dome, needles, ring, steps, colonnade, stair, crystal]
