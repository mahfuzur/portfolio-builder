// The drawing room. Every specimen is worked out here from words in the résumé, and from nothing else:
// the same words always give the same drawing. None of them is a real species.
//
// Only the right half is drawn; the left is its mirror image. A wing or a wing case is a "patch": a function
// that turns (u, v) into a point, where v runs from the root to the far edge and u runs across. A pattern is
// written once in (u, v), so the beetle of a job and the moth of a project can wear the same one.

export function hash(text) {
  let h = 2166136261
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return (h ^ (h >>> 16)) >>> 0
}

// a repeatable run of numbers between 0 and 1
export function dice(text) {
  let a = hash(text)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const n1 = (x) => Math.round(x * 10) / 10
const poly = (pts, close = true) => 'M' + pts.map(([x, y]) => `${n1(x)} ${n1(y)}`).join('L') + (close ? 'Z' : '')
const steps = (n, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))

// Colours are names of custom properties set in the stylesheet: tints of the six colours of the cabinet.
// ground, second, accent, body
export const SCHEMES = [
  ['green', 'green-d', 'brass-l', 'green-d'],
  ['maho', 'brass', 'lining', 'shadow'],
  ['brass', 'shadow', 'lining', 'maho'],
  ['shadow', 'green-l', 'brass', 'ink'],
  ['green-l', 'maho', 'shadow', 'maho'],
  ['rust', 'shadow', 'brass-l', 'shadow'],
  ['brass-l', 'green', 'maho', 'green-d'],
  ['pale', 'maho', 'green', 'shadow'],
  ['green-d', 'brass', 'green-l', 'ink'],
]

const WAVES = {
  plain: () => 0,
  zigzag: (u, k) => Math.abs(((u * k) % 1) * 2 - 1) - 0.5,
  scallop: (u, k) => Math.abs(Math.sin(u * k * Math.PI)) - 0.5,
}

// Every pattern is a list of marks in (u, v). `c` is 1 for the second colour and 2 for the accent.
// `d` is a small number that differs from title to title, so sisters are alike but not copies.
export const MOTIFS = {
  banded: (d) => [
    { band: [0.16, 0.3], c: 1 },
    { band: [0.44, 0.6 + d * 0.05], c: 1 },
    { band: [0.76, 0.88], c: 1 },
    { line: 0.37, c: 2 },
    { line: 0.69, c: 2 },
  ],
  zigzag: (d) => [
    { band: [0.24, 0.4], w: 'zigzag', k: 2 + Math.round(d), a: 0.12, c: 1 },
    { band: [0.6, 0.78], w: 'zigzag', k: 2 + Math.round(d), a: 0.12, c: 1 },
    { line: 0.5, w: 'zigzag', k: 2 + Math.round(d), a: 0.12, c: 2 },
    { line: 0.88, w: 'zigzag', k: 2 + Math.round(d), a: 0.08, c: 2 },
  ],
  spotted: (d) => [
    { spot: [0.34, 0.2], r: 7.5, c: 1 },
    { spot: [0.66, 0.36], r: 9 + d * 2, c: 1 },
    { spot: [0.3, 0.52], r: 8.5, c: 1 },
    { spot: [0.64, 0.68], r: 7.5, c: 1 },
    { spot: [0.34, 0.83], r: 5, c: 1 },
    { spot: [0.66, 0.36], r: 3.4, c: 2 },
    { spot: [0.3, 0.52], r: 3, c: 2 },
  ],
  eyed: (d) => [
    { band: [0, 0.16], c: 1 },
    { line: 0.24, c: 1 },
    { spot: [0.48, 0.55 + d * 0.06], r: 14, c: 1 },
    { spot: [0.48, 0.55 + d * 0.06], r: 9.5, c: 2 },
    { spot: [0.48, 0.55 + d * 0.06], r: 5, c: 1 },
    { band: [0.86, 0.93], w: 'scallop', k: 4, a: 0.05, c: 1 },
  ],
  striped: (d) => [
    { stripe: [0.16, 0.3], v: [0.06, 0.9], c: 1 },
    { stripe: [0.46, 0.6 + d * 0.04], v: [0.03, 0.84], c: 1 },
    { stripe: [0.78, 0.9], v: [0.08, 0.76], c: 1 },
    { stripe: [0.36, 0.39], v: [0.06, 0.86], c: 2 },
    { stripe: [0.68, 0.71], v: [0.06, 0.8], c: 2 },
  ],
  bordered: (d) => [
    { band: [0.78, 1], w: 'scallop', k: 4, a: -0.1, c: 1, open: true },
    { line: 0.66 + d * 0.03, w: 'scallop', k: 4, a: -0.1, c: 1 },
    { spot: [0.15, 0.9], r: 2.8, c: 2 },
    { spot: [0.39, 0.9], r: 2.8, c: 2 },
    { spot: [0.63, 0.9], r: 2.8, c: 2 },
    { spot: [0.87, 0.9], r: 2.2, c: 2 },
    { band: [0, 0.14], c: 1 },
    { spot: [0.5, 0.38], r: 4.5, c: 1 },
  ],
  chevron: (d) => [
    { band: [0.12, 0.22], tilt: 0.2, c: 1 },
    { band: [0.32, 0.42 + d * 0.03], tilt: 0.2, c: 1 },
    { band: [0.52, 0.62 + d * 0.03], tilt: 0.2, c: 1 },
    { band: [0.72, 0.8], tilt: 0.2, c: 1 },
    { line: 0.27, tilt: 0.2, c: 2 },
    { line: 0.47, tilt: 0.2, c: 2 },
    { line: 0.67, tilt: 0.2, c: 2 },
  ],
  saddle: (d) => [
    { band: [0.34, 0.68 + d * 0.04], w: 'scallop', k: 1, a: 0.1, c: 1 },
    { line: 0.27, w: 'scallop', k: 1, a: 0.1, c: 1 },
    { line: 0.78, w: 'scallop', k: 1, a: 0.1, c: 1 },
    { spot: [0.5, 0.54], r: 7, c: 2 },
    { spot: [0.5, 0.54], r: 3.2, c: 1 },
  ],
  chequered: () => {
    const out = []
    for (let r = 0; r < 6; r++) for (let q = 0; q < 3; q++) if ((r + q) % 2 === 0) out.push({ cell: [q / 3, (q + 1) / 3, 0.08 + r * 0.14, 0.08 + (r + 1) * 0.14], c: q === 1 && r % 4 === 1 ? 2 : 1 })
    return out
  },
  dipped: (d) => [
    { band: [0.56 + d * 0.05, 1], w: 'scallop', k: 2, a: 0.08, c: 1, open: true },
    { line: 0.48 + d * 0.05, w: 'scallop', k: 2, a: 0.08, c: 1 },
    { spot: [0.3, 0.76], r: 4.6, c: 2 },
    { spot: [0.66, 0.76], r: 4.6, c: 2 },
    { spot: [0.5, 0.24], r: 5, c: 1 },
  ],
}
export const MOTIF_NAMES = Object.keys(MOTIFS)

// Draws a list of marks on one patch. `size` scales the round marks to the patch.
function lay(marks, at, [, second, accent], size = 1, thin = 1.5) {
  const colour = (c) => (c === 2 ? accent : second)
  return marks.map((m) => {
    const wave = (u) => (m.w ? WAVES[m.w](u, m.k) * m.a : 0) + (m.tilt ? (0.5 - u) * -m.tilt : 0)
    if (m.band) {
      const us = steps(m.w ? 24 : 10)
      const top = us.map((u) => at(u, clamp(m.band[0] + wave(u), 0, 1)))
      const end = [...us].reverse().map((u) => at(u, m.open ? 1 : clamp(m.band[1] + wave(u), 0, 1)))
      return { d: poly([...top, ...end]), f: colour(m.c) }
    }
    if (m.line !== undefined) return { d: poly(steps(24).map((u) => at(u, clamp(m.line + wave(u), 0, 1))), false), s: colour(m.c), w: thin }
    if (m.stripe) {
      const vs = steps(14, ...m.v)
      return { d: poly([...vs.map((v) => at(m.stripe[0], v)), ...[...vs].reverse().map((v) => at(m.stripe[1], v))]), f: colour(m.c) }
    }
    if (m.cell) {
      const [a, b, p, q] = m.cell
      const vs = steps(3, p, q)
      return { d: poly([...vs.map((v) => at(a, v)), ...[...vs].reverse().map((v) => at(b, v))]), f: colour(m.c) }
    }
    const [x, y] = at(...m.spot)
    return { x: n1(x), y: n1(y), r: n1(m.r * size), f: colour(m.c) }
  })
}

// short strokes along the far side of a patch, the way an engraver puts a side in shadow
const hatch = (at, n, from, to, v0 = 0.06, v1 = 0.94) => ({
  d: steps(n, v0, v1).map((v, i) => poly([at(from + (i % 2) * 0.05, v), at(to, v)], false)).join(''),
  s: 'ink',
  w: 0.7,
  o: 0.5,
})
const seams = (at, us, v0, v1, o = 0.38) => ({ d: us.map((u) => poly(steps(14, v0, v1).map((v) => at(u, v)), false)).join(''), s: 'ink', w: 0.7, o })
const outline = (d, w = 1.4) => ({ d, s: 'ink', w })

function marksFor(motif, title) {
  return MOTIFS[motif](dice('marks ' + title)())
}

// A beetle: wing cases, shield, head and feelers. No legs.
export function beetle({ title, motif, scheme, small = false }) {
  const r = dice('beetle ' + title)
  const c = SCHEMES[scheme]
  const wide = small ? 40 + r() * 8 : 33 + r() * 13
  const long = small ? 78 + r() * 14 : 92 + r() * 20
  const belly = 0.36 + r() * 0.24
  const shoulder = 0.74 + r() * 0.16
  const point = 1.7 + r() * 1.5
  const shieldLong = small ? 20 + r() * 4 : 23 + r() * 10
  const shieldWide = wide * (0.78 + r() * 0.16)
  const headWide = shieldWide * (0.46 + r() * 0.16)
  const feeler = small ? 'short' : ['clubbed', 'swept', 'fan'][Math.floor(r() * 3)]
  const headLong = 12 + r() * 4
  const total = headLong + shieldLong + long
  const y0 = -total / 2 + (feeler === 'swept' ? 8 : 4) // top of the head
  const y1 = y0 + headLong
  const y2 = y1 + shieldLong

  const side = (t) => (t < belly ? shoulder + (1 - shoulder) * Math.sin((Math.PI / 2) * (t / belly)) : Math.pow(1 - Math.pow((t - belly) / (1 - belly), point), 1 / 1.9))
  const wing = (u, v) => [0.7 + v * v * 1.6 + u * wide * side(v), y2 + 1 + v * long]
  const vs = steps(26)
  const wingEdge = poly([...vs.map((v) => wing(0, v)), ...[...vs].reverse().map((v) => wing(1, v))])

  const top = headWide * 1.18
  const shieldAt = (u, v) => {
    const w = top + (shieldWide - top) * Math.sin((Math.PI / 2) * Math.min(1, v * 1.35))
    return [u * w, y1 + v * shieldLong + (v < 0.5 ? (1 - 2 * v) * u * u * 3 : 0)]
  }
  const sv = steps(12)
  const shieldEdge = poly([...sv.map((v) => shieldAt(0, v)), ...steps(6, 0, 1).reverse().map((u) => shieldAt(1 - u, 1)), ...[...sv].reverse().map((v) => shieldAt(1, v)), ...steps(6, 0, 1).map((u) => shieldAt(1 - u, 0))])
  const h = n1(headWide)
  const headEdge = `M0 ${n1(y0)}C${n1(h * 0.7)} ${n1(y0 - 1)} ${h} ${n1(y0 + headLong * 0.4)} ${n1(h * 0.95)} ${n1(y1 + 3)}L0 ${n1(y1 + 3)}Z`

  const half = []
  // feelers go under the head
  const fx = headWide * 0.72
  const fy = y0 + 4
  if (feeler === 'swept') {
    const out = 30 + r() * 14
    half.push({ d: `M${n1(fx)} ${n1(fy)}C${n1(fx + 10)} ${n1(fy - 20)} ${n1(wide + out * 0.5)} ${n1(fy - 14)} ${n1(wide + out * 0.62)} ${n1(fy + 34)}`, s: 'ink', w: 2 })
  } else if (feeler === 'fan') {
    half.push({ d: `M${n1(fx)} ${n1(fy)}Q${n1(fx + 8)} ${n1(fy - 3)} ${n1(fx + 13)} ${n1(fy - 9)}`, s: 'ink', w: 1.8 })
    half.push({ d: [-0.5, 0.05, 0.6].map((a) => `M${n1(fx + 13)} ${n1(fy - 9)}l${n1(Math.sin(a) * 13 + 3)} ${n1(-Math.cos(a) * 12)}`).join(''), s: 'ink', w: 3 })
  } else {
    const k = feeler === 'short' ? 0.8 : 1.25
    half.push({ d: `M${n1(fx)} ${n1(fy)}q${n1(9 * k)} ${n1(-3 * k)} ${n1(14 * k)} ${n1(-15 * k)}`, s: 'ink', w: 1.8 })
    half.push({ x: n1(fx + 14 * k), y: n1(fy - 15 * k), r: small ? 3 : 3.6, f: c[3] })
  }
  half.push({ d: headEdge, f: c[3] }, outline(headEdge))
  half.push({ x: n1(headWide * 0.66), y: n1(y0 + headLong * 0.55), r: 2.3, f: c[2] })
  half.push({ d: shieldEdge, f: c[3] })
  const [bx, by] = shieldAt(0.56, 0.52)
  half.push({ x: n1(bx), y: n1(by), r: small ? 3.4 : 3.8 + r() * 1.6, f: c[0] === c[3] ? c[2] : c[0] })
  if (!small) half.push({ d: poly(steps(8).map((u) => shieldAt(u * 0.94, 0.86)), false), s: c[2], w: 1.3 })
  half.push(outline(shieldEdge))
  half.push({ d: wingEdge, f: c[0] })
  half.push(...lay(marksFor(motif, title), wing, c, small ? 1.05 : wide / 40))
  half.push(seams(wing, small ? [0.5] : [0.14, 0.3, 0.46, 0.62, 0.78], 0.03, 0.9, small ? 0.25 : 0.32))
  if (!small) half.push(hatch(wing, 30, 0.86, 0.995, 0.05, 0.86))
  // a dull light on the shell
  half.push({ d: poly([...steps(8, 0.1, 0.46).map((v) => wing(0.6, v)), ...steps(8, 0.1, 0.46).reverse().map((v) => wing(0.7 - (v - 0.1) * 0.2, v))]), f: 'lining', o: 0.42 })
  half.push(outline(wingEdge, small ? 2 : 1.5))
  const k = small ? 7 : 6
  half.push({ d: `M0 ${n1(y2 - 0.5)}L${k} ${n1(y2 + 0.5)}L0 ${n1(y2 + k * 1.7)}Z`, f: c[3] }, outline(`M0 ${n1(y2 + k * 1.7)}L${k} ${n1(y2 + 0.5)}`))
  return { half, edge: [wingEdge, shieldEdge, headEdge], pin: [wide * 0.36, y2 + long * 0.13] }
}

const bez = (p, q, s, t) => [0, 1].map((i) => (1 - t) ** 2 * p[i] + 2 * t * (1 - t) * q[i] + t * t * s[i])

function wingPatch({ root, lead, tip, back, corner, trail, bulge, frill = 0, tail = 0 }) {
  return (u, v) => {
    const a = bez(root, lead, tip, v)
    const b = bez(back, trail, corner, v)
    const reach = v ** 3
    const out = bulge * Math.sin(Math.PI * u) + frill * Math.abs(Math.sin(u * 5 * Math.PI)) + (tail ? tail * Math.exp(-(((u - 0.72) / 0.11) ** 2)) : 0)
    // outwards means square to the far edge
    const ex = corner[0] - tip[0]
    const ey = corner[1] - tip[1]
    const l = Math.hypot(ex, ey)
    return [a[0] + (b[0] - a[0]) * u + (ey / l) * out * reach, a[1] + (b[1] - a[1]) * u + (-ex / l) * out * reach]
  }
}
const wingOutline = (at) =>
  poly([...steps(16).map((v) => at(0, v)), ...steps(40).map((u) => at(u, 1)), ...steps(16).reverse().map((v) => at(1, v))])

// A moth with its wings spread flat.
export function moth({ title, motif, scheme }) {
  const r = dice('moth ' + title)
  const c = SCHEMES[scheme]
  const span = 80 + r() * 12
  const lift = 40 + r() * 20
  const frill = r() > 0.55 ? 2.4 : 0
  const fore = wingPatch({ root: [4, -20], lead: [span * 0.42, -26 - lift * 0.62], tip: [span, -14 - lift], back: [4, -4], trail: [span * 0.4, 2], corner: [span * (0.72 + r() * 0.12), 8 + r() * 6], bulge: 5 + r() * 9, frill })
  const low = 50 + r() * 16
  const hind = wingPatch({ root: [4, -6], lead: [36, -8], tip: [span * 0.74, 14 + r() * 6], back: [4, 8], trail: [6, 36], corner: [16 + r() * 8, low], bulge: 20 + r() * 5, frill: frill * 1.2, tail: r() > 0.66 ? 20 : 0 })
  const marks = marksFor(motif, title)
  const foreEdge = wingOutline(fore)
  const hindEdge = wingOutline(hind)
  // the hind wing is quieter: the far marks only
  const quiet = marks.filter((m) => (m.band && m.band[0] >= 0.3) || m.line > 0.6 || (m.spot && m.spot[1] > 0.45) || (m.cell && m.cell[2] > 0.3) || (m.stripe && m.c === 1))

  const half = []
  const veins = [0.17, 0.34, 0.5, 0.66, 0.83]
  half.push({ d: hindEdge, f: c[0] }, { d: hindEdge, f: 'lining', o: 0.22 })
  half.push(...lay(quiet, hind, c, 0.8), seams(hind, veins, 0.1, 0.97), hatch(hind, 26, 0.78, 1, 0.12, 0.9), outline(hindEdge))
  half.push({ d: foreEdge, f: c[0] })
  half.push(...lay(marks, fore, c, 0.95), seams(fore, veins, 0.08, 0.98))
  // the front edge is thick and dark, the far edge has a fine double line
  half.push({ d: poly([...steps(14, 0, 0.97).map((v) => fore(0, v)), ...steps(14, 0, 0.97).reverse().map((v) => fore(0.075, v))]), f: c[3] })
  half.push({ d: poly(steps(40).map((u) => fore(u, 0.965)), false), s: 'ink', w: 0.7, o: 0.6 })
  half.push(outline(foreEdge))

  // feelers like small feathers
  const fx = 20 + r() * 8
  const fy = -58 - r() * 10
  const f = (t) => bez([3, -34], [6, -52], [fx, fy], t)
  half.push({ d: poly(steps(12).map(f), false), s: 'ink', w: 1.5 })
  half.push({
    d: steps(11, 0.2, 0.98).map((t) => {
      const [x, y] = f(t)
      const l = 7 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.04))
      return poly([[x - l * 0.55, y - l * 0.75], [x, y], [x + l, y - l * 0.1]], false)
    }).join(''),
    s: 'ink',
    w: 0.9,
  })

  const abdomen = 38 + r() * 12
  const bodyEdge = `M0 -4C9 -4 9.5 ${n1(abdomen * 0.45)} 0 ${n1(abdomen)}Z`
  half.push({ d: bodyEdge, f: c[3] })
  half.push({ d: [0.12, 0.3, 0.48, 0.66].map((t) => `M0 ${n1(t * abdomen)}Q5 ${n1(t * abdomen + 1.5)} ${n1(7.4 - t * 4)} ${n1(t * abdomen - 1)}`).join(''), s: c[2], w: 1.6 })
  half.push(outline(bodyEdge))
  const chest = 'M0 -28C12 -28 13 -6 0 0Z'
  half.push({ d: chest, f: c[1] === c[3] ? c[0] : c[1] })
  half.push({ d: 'M9.6 -19l-3.4 1M10 -15l-4 .8M9.4 -11l-4 .4M8 -7l-3.6 -.2', s: 'ink', w: 0.8, o: 0.6 }, outline(chest))
  const head = 'M0 -37C8 -37 8 -26 0 -26Z'
  half.push({ d: head, f: c[3] }, outline(head), { x: 4.6, y: -32, r: 1.8, f: c[2] })
  return { half, edge: [foreEdge, hindEdge, bodyEdge], pin: [0, -14] }
}

// A dragonfly: four narrow netted wings and a long body in rings.
export function dragonfly({ title, scheme }) {
  const r = dice('dragonfly ' + title)
  const c = SCHEMES[scheme]
  const span = 86 + r() * 8
  const fore = wingPatch({ root: [5, -34], lead: [span * 0.5, -52], tip: [span, -46 - r() * 8], back: [5, -25], trail: [span * 0.5, -16], corner: [span * 0.95, -30], bulge: 4 })
  const hind = wingPatch({ root: [5, -22], lead: [span * 0.5, -24], tip: [span * 0.93, -6 + r() * 6], back: [5, -11], trail: [span * 0.36, 24 + r() * 8], corner: [span * 0.82, 14], bulge: 5 })
  const patchAt = 0.42 + r() * 0.12
  const half = []
  const edges = [hind, fore].map((at) => {
    const edge = wingOutline(at)
    half.push({ d: edge, f: 'lining' }, { d: edge, f: c[0], o: 0.34 })
    half.push({ d: poly([...steps(8).map((u) => at(u, 0)), ...steps(8).reverse().map((u) => at(u, 0.17 + 0.05 * Math.cos(u * 3)))]), f: c[1], o: 0.85 })
    half.push({ d: poly([...steps(8, 0, 0.72).map((u) => at(u, patchAt + u * 0.04)), ...steps(8, 0, 0.72).reverse().map((u) => at(u, patchAt + 0.16 - u * 0.1))]), f: c[0], o: 0.9 })
    half.push(seams(at, [0.13, 0.36, 0.62, 0.82], 0.02, 0.98, 0.6))
    half.push({
      d: steps(20, 0.08, 0.97).map((v, i) => poly([at(0, v), at(0.36, v + 0.012)], false) + poly([at(0.36, v + (i % 2) * 0.02), at(1, v - 0.01)], false)).join(''),
      s: 'ink',
      w: 0.6,
      o: 0.45,
    })
    half.push({ d: poly([at(0, 0.84), at(0, 0.93), at(0.15, 0.935), at(0.15, 0.845)]), f: c[3] }, outline(edge, 1.2))
    return edge
  })
  // the long body
  const from = -14
  const to = 84
  const w = (t) => 5.4 - 3 * Math.sin(Math.PI * Math.min(1, t * 1.25)) + (t > 0.8 ? (t - 0.8) * 9 * (1 - t) * 5 : 0)
  const body = poly([...steps(24).map((t) => [w(t), from + (to - from) * t]), [0, to], [0, from]])
  half.push({ d: body, f: c[3] })
  for (let i = 0; i < 8; i++) {
    const a = 0.05 + i * 0.118
    half.push({ d: poly([...steps(4, a, a + 0.072).map((t) => [w(t) * 0.99, from + (to - from) * t]), [0, from + (to - from) * (a + 0.072)], [0, from + (to - from) * a]]), f: i % 2 ? c[0] : c[2] })
  }
  half.push(outline(body, 1.2))
  const chest = 'M0 -43C13 -43 13 -16 0 -11Z'
  half.push({ d: chest, f: c[0] }, { d: 'M3 -40Q9 -28 3 -14', s: c[2], w: 2.2 }, outline(chest))
  const eye = 'M0 -52C3 -57 14 -56 13 -48C12 -42 3 -41 0 -44Z'
  half.push({ d: eye, f: c[1] }, { d: 'M4.5 -52.5Q8 -54.5 10.4 -50.5', s: c[2], w: 1.6 }, outline(eye))
  return { half, edge: [...edges, body, chest, eye], pin: [0, -28] }
}

// One stretch of wood grain, as lines that lean on each other around a knot. In a box of 1000 by 100.
export function grain(seed, lines = 13) {
  const r = dice('grain ' + seed)
  const kx = 180 + r() * 640
  const ky = 24 + r() * 52
  const kr = 9 + r() * 11
  const p1 = r() * 6
  const p2 = r() * 6
  const out = []
  for (let i = 0; i < lines; i++) {
    const y = ((i + 0.2 + r() * 0.6) * 100) / lines
    const pts = steps(26, -10, 1010).map((x) => {
      const drift = Math.sin(x / 210 + p1) * 3.4 + Math.sin(x / 83 + p2) * 0.9
      const far = Math.exp(-(((x - kx) / (kr * 9)) ** 2))
      const push = Math.sign(y - ky || 1) * kr * far * Math.exp(-Math.abs(y - ky) / 26)
      return [x, y + drift + push]
    })
    out.push({ d: poly(pts, false), w: n1(0.7 + r() * 1.5) })
  }
  return { lines: out, knot: [n1(kx), n1(ky + Math.sin(kx / 210 + p1) * 3.4), n1(kr * 2.6), n1(kr * 0.42)] }
}
