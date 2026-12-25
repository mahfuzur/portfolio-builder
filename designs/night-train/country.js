// The dark country between the stops, worked out from a few sums of waves. Nothing here is a real place.
// Five silhouettes, one path for each stretch of each, and one more path for the lit windows in it.
// Shapes are all drawn clockwise, so that where two overlap they join instead of cutting a hole.
import { LEAD_IN, LEG, PLATFORM, SIGNAL, stopAt } from './journey'

export const SPEEDS = [0.125, 0.22, 0.4, 0.65, 1]
const PIECE = 125
const VIEW = 118 // half of the widest window, with something to spare

// What each kind of country is made of: height of ridge and hills, and how high the ground of the wood and the hedges lies.
const LANDS = {
  farm: { ridge: 7, hills: 5, wood: 77.4, near: 89 },
  forest: { ridge: 11, hills: 9, wood: 77.6, near: 90 },
  lake: { ridge: 15, hills: 3, wood: 104, near: 94 },
  moor: { ridge: 22, hills: 13, wood: 78, near: 89 },
  village: { ridge: 9, hills: 6, wood: 77.8, near: 90 },
  town: { ridge: 6, hills: 4, wood: 77, near: 88 },
}
const LEGS = ['farm', 'forest', 'lake', 'moor', 'village']

const r = (n) => Math.round(n * 100) / 100
const chance = (n, salt = 0) => {
  const v = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453
  return v - Math.floor(v)
}
const wave = (x, seed) => (Math.sin(x * 0.055 + seed) + 0.55 * Math.sin(x * 0.121 + seed * 2.3) + 0.3 * Math.sin(x * 0.27 + seed * 4.1)) / 1.85
const crag = (x, seed) => 1 - Math.abs(Math.sin(x * 0.031 + seed)) * 0.75 - Math.abs(Math.sin(x * 0.083 + seed * 1.7)) * 0.25

// ---- shapes -------------------------------------------------------------

const box = (x, y, w, h) => `M${r(x)} ${r(y)}h${r(w)}v${r(h)}h${r(-w)}z`
const ball = (x, y, a, b = a) => `M${r(x - a)} ${r(y)}a${r(a)} ${r(b)} 0 1 1 ${r(a * 2)} 0a${r(a)} ${r(b)} 0 1 1 ${r(-a * 2)} 0z`
const fir = (x, y, h) => {
  const w = h * 0.24
  return `M${r(x - w)} ${r(y - h * 0.08)}L${r(x - w * 0.42)} ${r(y - h * 0.42)}H${r(x - w * 0.7)}L${r(x - w * 0.24)} ${r(y - h * 0.7)}H${r(x - w * 0.42)}L${r(x)} ${r(y - h)}L${r(x + w * 0.42)} ${r(y - h * 0.7)}H${r(x + w * 0.24)}L${r(x + w * 0.7)} ${r(y - h * 0.42)}H${r(x + w * 0.42)}L${r(x + w)} ${r(y - h * 0.08)}z${box(x - h * 0.025, y - h * 0.1, h * 0.05, h * 0.2)}`
}
const oak = (x, y, h, n) => box(x - h * 0.035, y - h * 0.5, h * 0.07, h * 0.56) + ball(x, y - h * 0.66, h * 0.34, h * 0.33) + ball(x - h * 0.25, y - h * 0.52, h * (0.2 + chance(n, 1) * 0.06)) + ball(x + h * 0.27, y - h * 0.5, h * (0.18 + chance(n, 2) * 0.08))
const poplar = (x, y, h) => ball(x, y - h * 0.52, h * 0.12, h * 0.48) + box(x - h * 0.02, y - h * 0.1, h * 0.04, h * 0.16)
const gable = (x, y, w, h, rise) => `M${r(x)} ${r(y)}V${r(y - h)}L${r(x + w / 2)} ${r(y - h - rise)}L${r(x + w)} ${r(y - h)}V${r(y)}z`
const barn = (x, y, w, h, rise) => `M${r(x)} ${r(y)}V${r(y - h)}L${r(x + w * 0.12)} ${r(y - h - rise)}H${r(x + w * 0.88)}L${r(x + w)} ${r(y - h)}V${r(y)}z`

// ---- the lie of the land ------------------------------------------------

export function makeCountry(kinds) {
  const count = kinds.length
  const land = (i) => (i === count - 1 && kinds[i] === 'contact' ? 'town' : LEGS[Math.max(0, Math.min(i, count - 1)) % LEGS.length])
  const end = count ? stopAt(count - 1) : 0
  // which leg a point of the line belongs to, and the slow change from one kind of country to the next
  const legOf = (X) => (count ? Math.max(0, Math.min(count - 1, X < LEAD_IN ? 0 : Math.floor((X - LEAD_IN) / LEG) + 1)) : 0)
  const mixed = (X, key) => {
    const i = legOf(X)
    const here = LANDS[land(i)][key]
    const from = i ? stopAt(i - 1) : -1e9
    const t = Math.min(1, (X - from) / 150)
    if (!i || t >= 1) return here
    const s = t * t * (3 - 2 * t)
    return LANDS[land(i - 1)][key] * (1 - s) + here * s
  }
  const kind = (X) => land(legOf(X))

  const heights = [
    (x, X) => 66 - mixed(X, 'ridge') * (0.25 + (mixed(X, 'ridge') > 14 ? crag(x, 1.1) : 0.5 + wave(x, 1.1) * 0.5)),
    (x, X) => 75 - mixed(X, 'hills') * (0.5 + wave(x * 1.1, 3.4) * 0.5),
    (x, X) => mixed(X, 'wood') + wave(x * 1.3, 5.2) * 1.4,
    (x, X) => mixed(X, 'near') + wave(x * 1.2, 7.9) * 1.1,
    (x) => 96.5 + wave(x * 1.6, 2.2) * 0.5,
  ]

  // what stands on the ground of each layer at step n: [outline, lit windows]
  const standing = [
    () => null,
    (n, x, y, X) => {
      const k = kind(X)
      if (n % 2 && k === 'forest') return [fir(x, y + 0.6, 3 + chance(n, 3) * 2.4)]
      if (n % 5 === 0 && k !== 'lake' && k !== 'moor') return [ball(x, y, 1.6 + chance(n, 1) * 1.6, 1.4) + ball(x + 2.2, y + 0.3, 1.5, 1.2)]
      if (n % 9 === 4 && (k === 'village' || k === 'town' || k === 'farm')) return [box(x - 0.8, y - 0.9, 2, 2), box(x, y - 0.3, 0.5, 0.5) + (n % 2 ? box(x - 3.6, y + 0.7, 0.45, 0.45) : '')]
      return null
    },
    (n, x, y, X) => {
      const k = kind(X)
      const c = chance(n, 5)
      if (y > 90) return null
      if (k === 'forest') return n % 2 ? [fir(x + c * 2, y + 1, 11 + c * 11)] : [fir(x + c, y + 1, 8 + c * 7) + (c > 0.7 ? oak(x + 3, y + 1, 9, n) : '')]
      if (k === 'farm') {
        if (n % 11 === 6) return [barn(x, y + 1, 13, 5, 3.6) + gable(x + 13, y + 1, 6.4, 5.4, 3.4) + box(x + 15.4, y - 8.6, 1.1, 3) + oak(x - 6, y + 1, 11, n), box(x + 14.4, y - 2.6, 1.2, 1.5) + box(x + 17, y - 2.6, 1.2, 1.5)]
        if (n % 11 > 6 && n % 11 < 10) return null
        return c > 0.5 ? [oak(x + c * 2, y + 1, 6 + c * 6, n)] : c > 0.28 ? [poplar(x, y + 1, 10 + c * 12)] : null
      }
      if (k === 'moor') return n % 7 === 3 ? [fir(x, y + 1, 7 + c * 5) + fir(x + 2.6, y + 1, 6)] : n % 13 === 8 ? [box(x, y - 2, 7, 3.2) + box(x + 1, y - 3, 2, 1.4) + box(x + 5, y - 5, 1.6, 4)] : null
      if (k === 'lake') return n % 3 === 0 ? [oak(x, y + 1, 7 + c * 5, n)] : null
      // houses: a few in a village, a whole street in the town
      if (k === 'village' && n % 4 === 3) return [oak(x + 1, y + 1, 8 + c * 5, n)]
      const w = 6 + c * 3
      const h = k === 'town' ? 6 + chance(n, 8) * 9 : 4.4 + c * 2
      const top = y + 1 - h
      const rise = k === 'town' && n % 3 === 0 ? 0.01 : 3
      let glow = ''
      for (let a = 0; a < 2; a++) for (let b = 0; b < Math.floor(h / 3.4); b++) if (chance(n * 7 + a * 3 + b, 9) > 0.45) glow += box(x + 1.3 + a * (w - 3.8), top + 1.1 + b * 3.2, 1.1, 1.5)
      let d = gable(x, y + 1, w, h, rise) + box(x + w * 0.68, top - rise * 0.75, 1, 2.2)
      if (k === 'town' && n % 8 === 5) d += box(x + 2, top - 13, 1.7, 14) // a works chimney
      if (k === 'town' && n % 13 === 2) d += box(x + 1, top - 7, 0.5, 8) + box(x + 5, top - 7, 0.5, 8) + barn(x - 0.6, top - 6, 7.6, 4, 1.4) // a water tank on legs
      return [d, glow]
    },
    (n, x, y, X) => {
      const k = kind(X)
      const c = chance(n, 11)
      if (k === 'lake') return [n % 2 ? `M${r(x)} ${r(y + 1)}L${r(x + 0.5)} ${r(y - 5 - c * 4)}L${r(x + 0.8)} ${r(y + 1)}zM${r(x + 1.2)} ${r(y + 1)}L${r(x + 2.2)} ${r(y - 4 - c * 3)}L${r(x + 1.9)} ${r(y + 1)}z` : ball(x, y + 0.6, 3, 1.4)]
      if (k === 'farm' && n % 9 === 2) return [`M${r(x)} ${r(y + 1)}Q${r(x)} ${r(y - 6)} ${r(x + 3)} ${r(y - 6)}T${r(x + 6)} ${r(y + 1)}z`]
      if (k === 'moor' || k === 'farm') return [box(x, y - 3.4, 0.55, 4.6) + box(x - 0.2, y - 2.9, 6.4, 0.3) + box(x - 0.2, y - 1.5, 6.4, 0.3)]
      if (k === 'forest') return c > 0.55 ? [fir(x, y + 1, 9 + c * 9)] : [ball(x, y + 0.4, 3.4, 1.8 + c * 2)]
      return [ball(x, y + 0.5, 3.6, 1.6 + c * 1.6) + ball(x + 3, y + 0.6, 3, 1.4 + chance(n, 2))]
    },
    (n, x, y) => [`M${r(x)} ${r(y + 1)}l${r(0.5 + chance(n, 1))} ${r(-2 - chance(n, 3) * 2.2)}l0.5 ${r(2.4)}zM${r(x + 1.4)} ${r(y + 1)}l${r(-0.7)} ${r(-1.6 - chance(n, 4) * 1.6)}l1.3 1.6z`],
  ]
  const STEP = [9, 3.1, 7.4, 6, 2.7]

  const layers = SPEEDS.map((k, l) => {
    const from = -VIEW
    const to = end * k + VIEW
    const pieces = []
    for (let a = from; a < to; a += PIECE) {
      let d = `M${r(a - 0.2)} 132`
      const step = l === 0 ? 2.5 : 3
      for (let x = a - 0.2; x < a + PIECE + step; x += step) {
        const px = Math.min(x, a + PIECE + 0.2)
        d += `L${r(px)} ${r(heights[l](px, px / k))}`
      }
      d += `V132z`
      let lit = ''
      for (let n = Math.ceil(a / STEP[l]); n * STEP[l] < a + PIECE; n++) {
        const x = n * STEP[l]
        const made = standing[l](n + 400, x, heights[l](x, x / k), x / k)
        if (made) {
          d += made[0]
          lit += made[1] || ''
        }
      }
      pieces.push({ x: a, d, lit })
    }
    return { speed: k, pieces }
  })

  return { layers, lines: wires(count, end), size: PIECE }
}

// Telegraph poles and their wires, broken off wherever there is a platform.
function wires(count, end) {
  const gaps = Array.from({ length: count }, (_, i) => stopAt(i))
  const out = []
  let a = -VIEW - 4 // so that no pole stands in the middle of the first view
  for (const g of [...gaps, null]) {
    const b = g === null ? (count ? null : VIEW + 30) : g - PLATFORM - 6
    if (b !== null) {
      const n = Math.max(1, Math.round((b - a) / 74))
      const poles = Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
      let wood = ''
      let wire = ''
      poles.forEach((x, i) => {
        wood += box(x - 0.75, 9, 1.5, 92) + box(x - 5, 13, 10, 0.9) + box(x - 4, 18.4, 8, 0.9)
        for (const [dx, y] of [[-4.4, 11.4], [3.8, 11.4], [-3.4, 16.8], [2.8, 16.8]]) {
          wood += box(x + dx, y, 0.7, 1.7)
          if (i < n) wire += `M${r(x + dx + 0.35)} ${y}Q${r((x + poles[i + 1]) / 2 + dx)} ${y + 9} ${r(poles[i + 1] + dx + 0.35)} ${y}`
        }
      })
      out.push({ wood, wire, x: a })
    }
    if (g !== null) a = g + PLATFORM + 6
  }
  // past the last platform the dark simply goes on
  return { out, signal: count ? LEAD_IN - SIGNAL : null, end }
}
