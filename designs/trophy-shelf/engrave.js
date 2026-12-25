// Engine-turned line patterns for the banners. The title decides everything: the kind of
// pattern, where its centre lies and, by its number of letters, how many lobes it has.
import { hash } from './model'

export const W = 960
export const H = 420

function random(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const n1 = (v) => Math.round(v * 10) / 10
// a smooth curve that passes between its points
const line = (p, close) => {
  const mid = (a, b) => `${n1((a[0] + b[0]) / 2)} ${n1((a[1] + b[1]) / 2)}`
  const n = p.length
  let d = `M${close ? mid(p[n - 1], p[0]) : `${n1(p[0][0])} ${n1(p[0][1])}`}`
  for (let i = close ? 0 : 1; i < (close ? n : n - 1); i++) d += `Q${n1(p[i][0])} ${n1(p[i][1])} ${mid(p[i], p[(i + 1) % n])}`
  return close ? d : `${d}L${n1(p[n - 1][0])} ${n1(p[n - 1][1])}`
}
const TAU = Math.PI * 2

const ring = (cx, cy, r, steps) => line(Array.from({ length: steps }, (_, i) => { const a = (i / steps) * TAU; const q = r(a); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q] }), true)

const PATTERNS = [
  // rosette: lobed rings, each turned a little against the last
  ({ cx, cy, lobes, twist }) =>
    Array.from({ length: 44 }, (_, i) => {
      const R = 16 + i * 13
      const a = Math.min(R * 0.16, 13)
      return ring(cx, cy, (t) => R + a * Math.cos(lobes * t + i * twist), lobes * 8)
    }),
  // tide: level lines that swell where they pass the centre
  ({ cx, lobes, twist, r }) => {
    const k = 0.012 + lobes * 0.0011
    const wide = 210 + r * 90
    return Array.from({ length: 48 }, (_, i) =>
      line(Array.from({ length: 97 }, (_, j) => { const x = j * 10; const swell = Math.exp(-(((x - cx) / wide) ** 2)); return [x, i * 10 - 25 + (4 + 24 * swell) * Math.sin(x * k + i * twist * 0.8)] }))
    )
  },
  // lattice: two families of waves crossing
  ({ lobes, twist }) => {
    const out = []
    for (const s of [1, -1])
      for (let i = -14; i < 48; i++)
        out.push(line(Array.from({ length: 49 }, (_, j) => { const y = j * 9 - 4; return [i * 22 + s * (y - H / 2) * 0.62 + H / 4 + 9 * Math.sin(y * (0.02 + lobes * 0.0016) + i * twist * s), y] })))
    return out
  },
  // sway: rays that waver on their way out
  ({ cx, cy, lobes, twist }) =>
    Array.from({ length: 120 }, (_, i) => {
      const a = (i / 120) * TAU
      return line(Array.from({ length: 44 }, (_, j) => { const q = 22 + j * 20; const b = a + (0.05 + 0.05 * Math.sin(q * 0.004)) * Math.sin(q * (0.018 + lobes * 0.0006) + (i % 2 ? twist * 4 : 0)); return [cx + Math.cos(b) * q, cy + Math.sin(b) * q] }))
    }),
  // two stones: rings round two centres, meeting
  ({ cx, cy, r }) => {
    const gap = 110 + r * 90
    return [-1, 1].flatMap((s) => Array.from({ length: 40 }, (_, i) => ring(cx + s * gap * 0.5, cy + s * 26, () => 9 + i * 13, 72)))
  },
  // lens: level lines bent as if through a glass ball
  ({ cx, cy, r }) => {
    const R = 168 + r * 34
    return Array.from({ length: 58 }, (_, i) => {
      const y = i * 8 - 18
      return line(Array.from({ length: 121 }, (_, j) => { const x = j * 8; const q = ((x - cx) ** 2 + (y - cy) ** 2) / (R * R); const pull = q < 1 ? (1 - q) ** 1.15 : 0; return [x, y + (y - cy) * pull * 0.85 + 7 * Math.sin(x * 0.02 + i * 0.12) * (1 - pull)] }))
    })
  },
]

export function engrave(title) {
  const h = hash(title)
  const rand = random(h)
  const letters = (String(title).match(/\p{L}/gu) || []).length
  const lobes = Math.max(5, Math.min(24, letters))
  const o = { cx: 640 + rand() * 170, cy: 170 + rand() * 70, lobes, twist: 0.12 + rand() * 0.5, r: rand() }
  return PATTERNS[h % PATTERNS.length](o)
}
