// The archive stills. Each one is a list of shapes in grey tones on a 1600 x 900 sheet,
// drawn from a seed, so the same résumé always gets the same pictures. print.js turns a
// list into a halftone print (canvas) or a plain figure (SVG, for the page without scripts).
//
// A shape: { d, f, o, w, ink }
//   d    an SVG path
//   f    a grey from 0 (dark) to 1 (light), or a gradient:
//        { l: [x1, y1, x2, y2], s: [[offset, grey, opacity], …] } or { r: [cx, cy, r], s: … }
//   o    opacity
//   w    a line this wide instead of a filled shape
//   ink  true for the one colour laid over the print (the route on a map)

export const W = 1600
export const H = 900

export function hash(text) {
  let h = 2166136261
  for (const c of String(text)) {
    h ^= c.codePointAt(0)
    h = Math.imul(h, 16777619)
  }
  h ^= h >>> 15
  h = Math.imul(h, 2246822507)
  h ^= h >>> 13
  return h >>> 0
}

export function random(seed) {
  let a = hash(seed)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const n = (v) => Math.round(v)
const pt = (p) => `${n(p[0])} ${n(p[1])}`
const poly = (pts, open) => `M${pts.map(pt).join('L')}${open ? '' : 'Z'}`
const rect = (x, y, w, h) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z`
const oval = (x, y, a, b = a) => `M${n(x - a)} ${n(y)}a${n(a)} ${n(b)} 0 1 0 ${n(a * 2)} 0a${n(a)} ${n(b)} 0 1 0 ${n(-a * 2)} 0Z`
const down = (y1, y2, ...s) => ({ l: [0, y1, 0, y2], s })
const across = (x1, x2, ...s) => ({ l: [x1, 0, x2, 0], s })
const glow = (x, y, r, ...s) => ({ r: [x, y, r], s })
const FULL = rect(0, 0, W, H)

// a corner-to-page mapper for things lying on a table: centre, turn, then local points
const turned = (cx, cy, deg) => {
  const a = (deg * Math.PI) / 180
  const c = Math.cos(a)
  const s = Math.sin(a)
  return (x, y) => [cx + x * c - y * s, cy + x * s + y * c]
}

function sheet(seed) {
  const r = random(seed)
  const out = []
  const add = (d, f, o = 1, w = 0) => out.push({ d, f, o, w })
  const between = (a, b) => a + (b - a) * r()
  const pick = (list) => list[Math.floor(r() * list.length)]
  return { r, out, add, between, pick }
}

// a line of hills from one side to the other
function ridge(r, y, height, rough) {
  const k = [1.1 + r() * 0.9, 2.3 + r() * 1.6, 5 + r() * 3, 13 + r() * 8].map((f) => [f, r() * 6.28])
  const amp = [0.55, 0.3, 0.12 * rough, 0.05 * rough]
  return (x) => {
    let v = 0
    k.forEach(([f, p], i) => (v += Math.sin((x / W) * f * 6.28 + p) * amp[i]))
    return y - (v * 0.5 + 0.5) * height
  }
}
const ground = (line, step = 25) => {
  const pts = []
  for (let x = -50; x <= W + 50; x += step) pts.push([x, line(x)])
  return poly([...pts, [W + 50, H + 20], [-50, H + 20]])
}

// a leafy tree: a few dozen overlapping rounds in one path
function crown(r, x, y, size) {
  let d = ''
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28
    const q = Math.sqrt(r()) * size
    d += oval(x + Math.cos(a) * q * 0.95, y + Math.sin(a) * q * 0.72, size * (0.2 + r() * 0.2))
  }
  return d
}
function tree(S, x, y, size, tone) {
  const { r, add } = S
  const top = y - size * 1.75
  add(`M${n(x - size * 0.07)} ${n(y)}L${n(x - size * 0.03)} ${n(top + size * 0.4)}h${n(size * 0.08)}L${n(x + size * 0.09)} ${n(y)}Z`, tone * 0.7)
  add(crown(r, x, top + size * 0.35, size * 0.85), tone)
  add(crown(r, x + size * 0.22, top + size * 0.12, size * 0.45), tone + 0.13, 0.55)
}
// a bare winter tree, branch by branch
function bareTree(S, x, y, size, tone) {
  const { r, add } = S
  const paths = ['', '', '']
  const grow = (x0, y0, a, len, depth) => {
    const x1 = x0 + Math.cos(a) * len
    const y1 = y0 + Math.sin(a) * len
    paths[Math.min(2, 3 - Math.min(3, depth))] += `M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}`
    if (!depth) return
    const kids = depth > 2 ? 3 : 2
    for (let i = 0; i < kids; i++) grow(x1, y1, a + (i - (kids - 1) / 2) * 0.62 + (r() - 0.5) * 0.4, len * (0.62 + r() * 0.16), depth - 1)
  }
  grow(x, y, -1.57 + (r() - 0.5) * 0.12, size * 0.62, 4)
  paths.forEach((d, i) => d && add(d, tone, 1, [size * 0.05, size * 0.026, size * 0.013][i]))
}

function sky(S, horizon, dusk) {
  const { add, between, r } = S
  add(FULL, down(0, horizon, [0, dusk ? 0.2 : 0.5], [0.55, dusk ? 0.42 : 0.74], [1, dusk ? 0.78 : 0.97]))
  const sx = between(900, 1300)
  const sy = horizon - between(90, 230)
  add(FULL, glow(sx, sy, 620, [0, 1, 0.9], [0.14, 1, 0.5], [1, 1, 0]))
  add(oval(sx, sy, 38), 1, 0.95)
  for (let i = 0; i < 9; i++) {
    const y = between(40, horizon - 110)
    const x = between(-100, W)
    const w = between(260, 720)
    let d = ''
    for (let j = 0; j < 7; j++) d += oval(x + (j / 6) * w + (r() - 0.5) * 60, y + (r() - 0.5) * 16, between(60, 140), between(7, 24))
    add(d, i % 3 ? 0.97 : dusk ? 0.24 : 0.56, 0.16 + r() * 0.14)
  }
  return [sx, sy]
}

/* ---------- six compositions ---------- */

function walkingPoles({ add }) {
  const poles = [[330, 900, 560], [650, 805, 300], [812, 762, 176], [908, 742, 108], [966, 732, 70]]
  let posts = ''
  let wires = ''
  poles.forEach(([x, y, h], i) => {
    const t = h * 0.021
    posts += rect(x - t, y - h, t * 2, h + 12) + rect(x - h * 0.13, y - h * 0.94, h * 0.26, t * 1.3)
    if (!i) return
    const [x0, y0, h0] = poles[i - 1]
    for (const side of [-0.115, 0.115]) {
      const a = [x0 + h0 * side, y0 - h0 * 0.95]
      const b = [x + h * side, y - h * 0.95]
      wires += `M${pt(a)}Q${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2 + h0 * 0.12)} ${pt(b)}`
    }
  })
  wires += `M${n(330 - 65)} 368Q120 380 -40 250M${n(330 + 65)} 368Q170 380 -40 200`
  add(posts, 0.1)
  add(wires, 0.14, 0.85, 2.4)
}
// a fence following the ground, with a gap where the track goes through
function fence({ add }, near, dim) {
  let d = ''
  const tops = []
  for (let x = 40; x < W; x += 92) {
    if (x > 830 && x < 1010) continue
    const y = near(x) + 22
    d += rect(x - 6, y - 78, 12, 84)
    tops.push([x, y])
  }
  for (let i = 1; i < tops.length; i++) {
    const [a, b] = [tops[i - 1], tops[i]]
    if (b[0] - a[0] > 100) continue
    for (const up of [66, 36]) d += poly([[a[0], a[1] - up], [b[0], b[1] - up], [b[0], b[1] - up + 9], [a[0], a[1] - up + 9]])
  }
  add(d, 0.1 * dim)
}
// a plank jetty running out over the water, and a small boat tied to it
function jetty({ add, between }, dim) {
  const P = (x, z) => [560 + x / z, 575 + 330 / z]
  let posts = ''
  for (let i = 0; i < 9; i++) {
    const z = 1.02 + i * 0.36
    for (const side of [-190, 150]) {
      const [x, y] = P(side, z)
      posts += rect(x - 9 / z, y - 78 / z, 18 / z, 150 / z)
    }
  }
  add(poly([P(-250, 1), P(-250, 4), P(90, 4), P(90, 1)].map(([x, y]) => [x, y + 26])), 0.08, 0.4)
  add(poly([P(-190, 0.92), P(-190, 4), P(150, 4), P(150, 0.92)]), down(655, 930, [0, 0.8 * dim], [1, 0.5 * dim]))
  let gaps = ''
  for (let i = 0; i < 34; i++) {
    const z = 0.95 * Math.pow(4 / 0.95, i / 34)
    gaps += `M${pt(P(-190, z))}L${pt(P(150, z))}`
  }
  add(gaps, 0.12, 0.7, 2.6)
  add(posts, 0.1)
  const x = between(960, 1030)
  const y = 752
  add(oval(x + 70, y + 20, 130, 11), 0.08, 0.4)
  add(`M${n(x - 40)} ${y - 22}Q${n(x + 70)} ${y - 4} ${n(x + 200)} ${y - 30}Q${n(x + 176)} ${y + 18} ${n(x + 120)} ${y + 20}H${n(x)}Q${n(x - 30)} ${y + 8} ${n(x - 40)} ${y - 22}Z`, 0.11)
  add(`M${n(x - 32)} ${y - 13}Q${n(x + 70)} ${y + 4} ${n(x + 192)} ${y - 21}`, 0.9 * dim, 0.9, 5)
  add(`M${n(x + 60)} ${y - 8}L${n(x + 52)} ${y - 190}M${n(x - 40)} ${y - 22}Q${n(x - 150)} ${y + 20} ${n(x - 268)} ${y - 26}`, 0.1, 1, 4)
}

function landscape(seed, opt = {}) {
  const S = sheet(seed)
  const { r, add, between } = S
  const horizon = 560
  const [sx] = sky(S, horizon, opt.dusk)
  const dim = opt.dusk ? 0.72 : 1
  const far = [
    [horizon - 40, 170, 0.74, 0.9, 1.2],
    [horizon + 10, 130, 0.58, 0.82, 1],
    [horizon + 40, 90, 0.42, 0.7, 0.8],
  ]
  for (const [y, h, a, b, rough] of far) add(ground(ridge(r, y, h, rough)), down(y - h, y + 60, [0, a * dim], [1, b * dim]))
  // water or open fields in the middle distance
  if (opt.water ?? r() < 0.6) {
    add(rect(-20, 578, W + 40, 200), down(578, 780, [0, 0.95 * dim], [1, 0.6 * dim]))
    add(rect(sx - 70, 578, 150, 180), across(sx - 70, sx + 80, [0, 1, 0], [0.5, 1, 0.9], [1, 1, 0]))
    let d = ''
    for (let i = 0; i < 46; i++) {
      const y = 584 + Math.pow(r(), 1.6) * 170
      const w = between(30, 170) * ((y - 540) / 120)
      const x = between(-60, W)
      d += `M${n(x)} ${n(y)}h${n(w)}`
    }
    add(d, 0.4 * dim, 0.42, 3)
  } else {
    add(rect(-20, 575, W + 40, 220), down(575, 790, [0, 0.8 * dim], [1, 0.52 * dim]))
    let d = ''
    for (let i = -14; i < 30; i++) d += `M${n(700 + (i - 6) * 26)} 580L${n(700 + (i - 6) * 190)} 800`
    add(d, 0.34 * dim, 0.42, 4)
  }
  // a spit of land with trees and one house
  const bank = ridge(r, 640, 34, 1)
  const hx = between(1010, 1120)
  const spit = []
  for (let x = 820; x <= W + 60; x += 30) spit.push([x, bank(x) - Math.min(1, (x - 820) / 260) * 34 + 14])
  add(poly([...spit, [W + 60, 690], [1100, 684], [820, 652]]), down(590, 690, [0, 0.36 * dim], [1, 0.22 * dim]))
  for (let i = 0; i < 6; i++) tree(S, 1190 + i * 74 + between(-20, 20), 626 + between(-4, 8), between(38, 72), 0.2 * dim)
  // the bank and its trees again, upside down in the water
  add(poly([[850, 654], [1100, 684], [W + 60, 688], [W + 60, 742], [1240, 736], [1010, 700]]), down(660, 742, [0, 0.2 * dim, 0.75], [1, 0.3 * dim, 0]))
  const hy = 628
  add(poly([[hx, hy], [hx, hy - 46], [hx + 26, hy - 78], [hx + 52, hy - 46], [hx + 52, hy]]), 0.94 * dim)
  add(poly([[hx + 52, hy], [hx + 52, hy - 46], [hx + 132, hy - 46], [hx + 132, hy]]), 0.62 * dim)
  add(poly([[hx + 26, hy - 80], [hx + 108, hy - 80], [hx + 138, hy - 44], [hx + 52, hy - 44]]), 0.17)
  add(rect(hx + 98, hy - 98, 13, 24), 0.2)
  add(rect(hx + 18, hy - 34, 15, 34) + rect(hx + 68, hy - 34, 16, 15) + rect(hx + 102, hy - 34, 16, 15), 0.12)
  // the near ground, a track and a line of poles walking away
  const near = ridge(r, 790, 74, 0.7)
  const front = opt.front || 'poles'
  if (front === 'jetty') {
    add(rect(-20, 742, W + 40, 170), down(742, H, [0, 0.62 * dim], [1, 0.34 * dim]))
    let d = ''
    for (let i = 0; i < 34; i++) d += `M${n(between(-60, W))} ${n(between(750, 896))}h${n(between(80, 280))}`
    add(d, 0.2, 0.45, 4)
    jetty(S, dim)
    return S.out
  }
  add(ground(near), down(715, H, [0, 0.4 * dim], [0.35, 0.24 * dim], [1, 0.1]))
  add(`M560 ${H + 10}C680 830 890 800 1010 ${n(near(1010) + 6)}L1034 ${n(near(1034) + 6)}C960 806 860 840 860 ${H + 10}Z`, down(740, H, [0, 0.86 * dim], [1, 0.5 * dim]), 0.8)
  if (front === 'poles') walkingPoles(S)
  else {
    bareTree(S, 330, near(330) + 46, 560, 0.08)
    fence(S, near, dim)
  }
  let grass = ''
  for (let i = 0; i < 150; i++) {
    const x = between(-10, W)
    const y = between(near(x) + 20, H + 20)
    const h = between(10, 34) * ((y - 660) / 170)
    grass += `M${n(x)} ${n(y)}l${n((r() - 0.4) * 12)} ${n(-h)}`
  }
  add(grass, 0.5 * dim, 0.32, 2.4)
  return S.out
}

function street(seed, opt = {}) {
  const S = sheet(seed)
  const { r, add, between } = S
  const night = opt.dusk
  const vx = 930
  const vy = 540
  const P = (x, y, z) => [vx + x / z, vy + y / z]
  add(FULL, down(0, vy, [0, night ? 0.12 : 0.62], [1, night ? 0.5 : 0.98]))
  add(FULL, glow(vx, vy - 30, 640, [0, 1, night ? 0.7 : 1], [0.3, 1, night ? 0.25 : 0.6], [1, 1, 0]))
  const G = 420 // eye height above the road
  add(poly([P(-1500, G, 1), P(-1500, G, 30), P(1500, G, 30), P(1500, G, 1)]), down(vy, H, [0, 0.9], [0.25, night ? 0.4 : 0.66], [1, night ? 0.14 : 0.36]))
  // one side stands in shadow, the other takes the light
  const lit = r() < 0.5 ? -1 : 1
  for (const side of [-1, 1]) {
    const X = side * between(760, 860)
    const base = side === lit ? (night ? 0.34 : 0.72) : night ? 0.1 : 0.27
    let z = 0.62
    const houses = []
    while (z < 13) {
      const deep = z * between(1.35, 1.6)
      houses.push([z, deep, between(780, 1500), between(-0.07, 0.07)])
      z = deep
    }
    houses.reverse().forEach(([a, b, h, shade]) => {
      const mist = Math.min(0.42, Math.log(b) * 0.17) * (night ? 0.5 : 1)
      const tone = Math.max(0.05, Math.min(0.95, base + shade + mist))
      const [x1] = P(X, 0, a)
      const [x2] = P(X, 0, b)
      add(poly([P(X, G, a), P(X, G - h, a), P(X, G - h, b), P(X, G, b)]), across(x1, x2, [0, tone * 0.82], [1, tone + 0.07]))
      add(poly([P(X, G - h, a), P(X - side * 40, G - h - 34, a), P(X - side * 40, G - h - 34, b), P(X, G - h, b)]), Math.max(0.05, tone - 0.18))
      const floors = Math.floor((h - 240) / 215)
      const bays = Math.max(2, Math.round(Math.log(b / a) / 0.11))
      let panes = ''
      let sills = ''
      let glowing = ''
      for (let f = 0; f < floors; f++)
        for (let k = 0; k < bays; k++) {
          const za = a * Math.pow(b / a, (k + 0.26) / bays)
          const zb = a * Math.pow(b / a, (k + 0.74) / bays)
          const top = G - 330 - f * 215
          const quad = poly([P(X, top, za), P(X, top - 130, za), P(X, top - 130, zb), P(X, top, zb)])
          if (night && r() < 0.3) glowing += quad
          else panes += quad
          sills += poly([P(X, top + 14, za * 0.985), P(X, top, za * 0.985), P(X, top, zb * 1.015), P(X, top + 14, zb * 1.015)])
        }
      add(panes, side === lit ? tone * 0.4 : tone * 0.45 + 0.02)
      if (glowing) add(glowing, 0.97)
      add(sills, Math.min(1, tone + 0.18), 0.8)
      // the ground floor: a shop front with an awning
      let fronts = ''
      for (let k = 0; k < bays; k += 2) {
        const za = a * Math.pow(b / a, (k + 0.16) / bays)
        const zb = a * Math.pow(b / a, Math.min(bays, k + 1.7) / bays)
        fronts += poly([P(X, G - 24, za), P(X, G - 215, za), P(X, G - 215, zb), P(X, G - 24, zb)])
      }
      add(fronts, night ? 0.86 : tone * 0.36, night ? 0.8 : 1)
      if (r() < 0.75) {
        const out = -side * 105
        add(poly([P(X, G - 262, a * 1.03), P(X + out, G - 200, a * 1.03), P(X + out, G - 200, b * 0.97), P(X, G - 262, b * 0.97)]), Math.min(0.96, tone + 0.24))
      }
    })
    // pavement and kerb
    const K = side * (Math.abs(X) - 260)
    add(poly([P(X, G, 0.6), P(X, G, 16), P(K, G, 16), P(K, G, 0.6)]), down(vy, H, [0, 0.92], [1, night ? 0.24 : 0.52]))
    add(poly([P(K, G, 0.6), P(K, G + 22, 0.6), P(K, G + 22, 16), P(K, G, 16)]), 0.16, 0.7)
  }
  // lamps along the dark side, getting smaller
  const L = -lit * 560
  for (const z of [6.4, 4.2, 2.8, 1.85, 1.22]) {
    const [x, y] = P(L, G, z)
    const k = 1 / z
    add(rect(x - 5 * k, y - 640 * k, 10 * k, 640 * k) + rect(x - 11 * k, y - 110 * k, 22 * k, 110 * k) + `M${n(x)} ${n(y - 636 * k)}h${n(lit * 78 * k)}v${n(10 * k)}h${n(-lit * 78 * k)}Z`, night ? 0.06 : 0.12)
    const lx = x + lit * 82 * k
    const ly = y - 622 * k
    if (night) add(oval(lx, ly, 190 * k), glow(lx, ly, 190 * k, [0, 1, 0.9], [0.2, 1, 0.45], [1, 1, 0]))
    add(oval(lx, ly, 26 * k, 20 * k), night ? 1 : 0.86)
  }
  // rails down the middle, or just the wet shine of the road
  let rails = ''
  for (const x of [-190, -70, 80, 200]) rails += poly([P(x, G, 0.6), P(x + 11, G, 0.6), P(x + 11, G, 18), P(x, G, 18)])
  if (r() < 0.6) add(rails, night ? 0.72 : 0.95, 0.75)
  else add(poly([P(-120, G, 0.6), P(-40, G, 14), P(40, G, 14), P(190, G, 0.6)]), down(vy, H, [0, 1, 0.9], [1, 1, 0.12]))
  // two or three people a long way off, no more than marks
  for (let i = 0; i < 3; i++) {
    const z = between(2.7, 5)
    const [x, y] = P(between(-420, 420), G, z)
    const h = 250 / z
    add(`M${n(x - h * 0.13)} ${n(y)}L${n(x - h * 0.15)} ${n(y - h * 0.72)}Q${n(x)} ${n(y - h * 0.96)} ${n(x + h * 0.15)} ${n(y - h * 0.72)}L${n(x + h * 0.11)} ${n(y)}Z` + oval(x, y - h * 0.9, h * 0.075, h * 0.095), 0.12)
    add(poly([[x - h * 0.13, y], [x + h * 0.11, y], [x + lit * -h * 0.7 + h * 0.1, y + h * 0.46], [x + lit * -h * 0.7 - h * 0.1, y + h * 0.46]]), 0.1, 0.3)
  }
  return S.out
}

function room(seed, opt = {}) {
  const S = sheet(seed)
  const { r, add, between, pick } = S
  const dusk = opt.dusk
  // back wall, side walls, floor and ceiling of a plain work room
  const bx = 330
  const bw = 1010
  const by = 120
  const bh = 500
  const fl = by + bh
  add(FULL, dusk ? 0.2 : 0.4)
  add(rect(bx, by, bw, bh), across(bx, bx + bw, [0, dusk ? 0.34 : 0.56], [1, dusk ? 0.5 : 0.8]))
  add(poly([[0, -60], [bx, by], [bx, fl], [0, 850]]), across(0, bx, [0, 0.12], [1, dusk ? 0.24 : 0.4]))
  add(poly([[W, -60], [bx + bw, by], [bx + bw, fl], [W, 830]]), across(bx + bw, W, [0, 0.32], [1, 0.14]))
  add(poly([[0, -60], [bx, by], [bx + bw, by], [W, -60]]), down(0, by, [0, 0.2], [1, 0.46]))
  add(poly([[0, 850], [bx, fl], [bx + bw, fl], [W, 830], [W, H + 5], [0, H + 5]]), down(fl, H, [0, dusk ? 0.36 : 0.5], [1, 0.16]))
  let boards = ''
  for (let i = -4; i < 24; i++) boards += `M${n(bx + (i / 19) * bw)} ${fl}L${n(835 + (bx + (i / 19) * bw - 835) * 2.3)} ${H + 10}`
  add(boards, 0.1, 0.5, 3)
  add(`M${bx} ${fl - 26}h${bw}`, 0.24, 0.7, 5)
  // the window
  const wx = bx + between(430, 500)
  const ww = 330
  const wy = by + 66
  const wh = 268
  add(rect(wx - 16, wy - 16, ww + 32, wh + 32), dusk ? 0.24 : 0.4)
  add(rect(wx, wy, ww, wh), down(wy, wy + wh, [0, dusk ? 0.5 : 0.92], [1, 1]))
  const hills = ridge(r, wy + wh - 40, 54, 1)
  const view = []
  for (let x = wx; x <= wx + ww; x += 22) view.push([x, hills(x * 3)])
  add(poly([...view, [wx + ww, wy + wh], [wx, wy + wh]]), dusk ? 0.36 : 0.74)
  let bars = rect(wx + ww / 2 - 6, wy, 12, wh) + rect(wx, wy + wh * 0.36, ww, 9)
  bars += rect(wx + ww / 4 - 3, wy, 6, wh) + rect(wx + ww * 0.75 - 3, wy, 6, wh)
  add(bars, dusk ? 0.18 : 0.34)
  add(rect(wx - 26, wy + wh + 14, ww + 52, 17), 0.94)
  // light through it, lying across the floor
  add(poly([[wx, wy], [wx + ww, wy], [wx + ww - 40, H + 5], [wx - 520, H + 5]]), { l: [wx + ww, wy, wx - 260, H], s: [[0, 1, 0.42], [1, 1, 0.03]] })
  let patch = ''
  for (let i = 0; i < 4; i++) {
    const a = wx - 120 + i * 84
    patch += poly([[a, fl + 38], [a + 70, fl + 38], [a - 22 + i * 14, fl + 162], [a - 112 + i * 14, fl + 162]])
  }
  add(patch, 1, dusk ? 0.3 : 0.62)
  // shelves on the left of the back wall
  const shelves = pick([3, 4])
  for (let i = 0; i < shelves; i++) {
    const y = by + 98 + i * (340 / shelves)
    let books = ''
    let pale = ''
    let x = bx + 56
    while (x < bx + 330) {
      const w = between(9, 24)
      const h = between(42, 72)
      if (r() < 0.84) {
        if (r() < 0.3) pale += rect(x, y - h, w - 2, h)
        else books += rect(x, y - h, w - 2, h)
      }
      x += w
    }
    add(books, 0.2)
    add(pale, 0.86)
    add(rect(bx + 42, y, 304, 10), 0.13)
    add(rect(bx + 42, y + 10, 304, 16), 0.1, 0.28)
  }
  // pinned sheets to the right
  const px = wx + ww + 56
  if (px + 130 < bx + bw)
    for (let i = 0; i < 4; i++) {
      const at = turned(px + (i % 2) * 78 + 34, by + 130 + Math.floor(i / 2) * 116, between(-5, 5))
      add(poly([at(-31, -42), at(31, -42), at(31, 42), at(-31, 42)]), 0.97)
      add(poly([at(-20, 20), at(-8, -8), at(4, 8), at(20, -24)], true), 0.3, 0.9, 3)
    }
  // the long table under the window, and what is on it
  const ty = 566
  const tx = 690
  const tw = 720
  add(poly([[tx + 40, ty + 210], [tx + tw - 40, ty + 210], [tx + tw - 180, ty + 268], [tx - 180, ty + 268]]), 0.08, 0.42)
  add(poly([[tx + 46, ty - 26], [tx + tw - 46, ty - 26], [tx + tw, ty + 20], [tx, ty + 20]]), across(tx, tx + tw, [0, 0.6], [0.5, 0.96], [1, 0.62]))
  add(rect(tx, ty + 20, tw, 26), 0.17)
  add(rect(tx + 24, ty + 46, 20, 190) + rect(tx + tw - 44, ty + 46, 20, 190), 0.11)
  add(rect(tx + 88, ty + 40, 13, 130) + rect(tx + tw - 101, ty + 40, 13, 130), 0.16)
  const papers = turned(tx + 270, ty - 4, 0)
  add(poly([papers(-90, -12), papers(56, -14), papers(84, 14), papers(-82, 16)]), 1)
  add(rect(tx + 500, ty - 58, 34, 50) + rect(tx + 503, ty - 104, 4, 50) + rect(tx + 514, ty - 118, 4, 62) + rect(tx + 525, ty - 98, 4, 44), 0.13)
  // a lamp bent over the papers
  add(`M${tx + 120} ${ty - 4}L${tx + 92} ${ty - 128}L${tx + 178} ${ty - 206}`, 0.1, 1, 8)
  add(oval(tx + 120, ty - 2, 44, 11), 0.1)
  add(poly([[tx + 168, ty - 226], [tx + 204, ty - 194], [tx + 214, ty - 130], [tx + 132, ty - 178]]), 0.13)
  // the empty chair, turned to face the camera
  const cx = pick([560, 590, 610])
  const cy = 800
  add(oval(cx - 34, cy + 28, 170, 24), 0.05, 0.42)
  add(rect(cx - 76, cy - 176, 13, 208) + rect(cx + 64, cy - 176, 13, 208) + rect(cx - 56, cy - 160, 9, 160) + rect(cx + 48, cy - 160, 9, 160), 0.1)
  add(poly([[cx - 64, cy - 178], [cx + 64, cy - 178], [cx + 88, cy - 142], [cx - 88, cy - 142]]), down(cy - 178, cy - 142, [0, 0.74], [1, 0.56]))
  add(rect(cx - 88, cy - 142, 176, 13), 0.13)
  add(rect(cx - 70, cy - 380, 12, 204) + rect(cx + 58, cy - 380, 12, 204), 0.12)
  add(`M${cx - 72} ${cy - 372}Q${cx} ${cy - 396} ${cx + 72} ${cy - 372}V${cy - 318}Q${cx} ${cy - 340} ${cx - 72} ${cy - 318}Z`, across(cx - 72, cx + 72, [0, 0.3], [1, 0.62]))
  add(`M${cx - 62} ${cy - 262}Q${cx} ${cy - 280} ${cx + 62} ${cy - 262}V${cy - 240}Q${cx} ${cy - 258} ${cx - 62} ${cy - 240}Z`, 0.34)
  return S.out
}

function building(seed, opt = {}) {
  const S = sheet(seed)
  const { r, add, between, pick } = S
  const dusk = opt.dusk
  const dim = dusk ? 0.74 : 1
  sky(S, 700, dusk)
  const kind = opt.kind || pick(['hall', 'columns', 'works'])
  const g = 716
  add(ground(ridge(r, 660, 60, 1)), 0.74 * dim)
  for (let i = 0; i < 7; i++) tree(S, between(-20, 330) + (i % 2) * 1290, g - 8, between(60, 110), 0.42 * dim)
  add(rect(-10, g - 14, W + 20, 220), down(g - 14, H, [0, 0.74 * dim], [0.4, 0.5 * dim], [1, 0.2]))
  const wall = (x, y, w, h, t) => add(rect(x, y, w, h), across(x, x + w, [0, t * dim], [1, (t - 0.12) * dim]))
  const panes = (x, y, w, h, cols, rows, pw, ph, tone, arch) => {
    let d = ''
    let sill = ''
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const px = x + ((i + 0.5) / cols) * w - pw / 2
        const py = y + ((j + 0.5) / rows) * h - ph / 2
        d += arch ? `M${n(px)} ${n(py + ph)}v${n(-ph)}q${n(pw / 2)} ${n(-pw * 0.62)} ${n(pw)} 0v${n(ph)}Z` : rect(px, py, pw, ph)
        sill += rect(px - 4, py + ph, pw + 8, 6)
      }
    add(d, tone)
    add(sill, 0.98 * dim, 0.85)
  }
  if (kind === 'columns') {
    wall(400, 330, 860, 386, 0.8)
    panes(410, 380, 250, 300, 4, 2, 32, 82, 0.2)
    panes(1000, 380, 250, 300, 4, 2, 32, 82, 0.2)
    add(rect(386, 312, 888, 24), 0.95 * dim)
    add(rect(386, 336, 888, 10), 0.2, 0.5)
    add(rect(640, 330, 380, 386), 0.16)
    add(poly([[616, 316], [830, 214], [1044, 316]]), 0.93 * dim)
    add(poly([[668, 306], [830, 230], [992, 306]]), 0.56 * dim)
    add(rect(612, 314, 436, 30), 0.98 * dim)
    for (let i = 0; i < 6; i++) {
      const x = 644 + i * 67
      add(rect(x, 344, 34, 344), across(x, x + 34, [0, 0.72], [0.35, 1], [1, 0.36]))
      add(rect(x - 6, 344, 46, 12) + rect(x - 6, 678, 46, 12), 0.95 * dim)
    }
    for (let i = 0; i < 5; i++) add(rect(612 - i * 16, 688 + i * 10, 436 + i * 32, 10), i % 2 ? 0.66 * dim : 0.96 * dim)
  } else if (kind === 'works') {
    // a long shed with a saw-tooth roof and one chimney
    wall(420, 470, 900, 246, 0.6)
    let teeth = ''
    let glass = ''
    for (let i = 0; i < 6; i++) {
      const x = 420 + i * 150
      teeth += poly([[x, 470], [x + 22, 372], [x + 150, 470]])
      glass += poly([[x + 6, 462], [x + 25, 384], [x + 34, 391], [x + 34, 462]])
    }
    add(teeth, 0.3 * dim)
    add(glass, 0.98)
    panes(430, 508, 600, 150, 9, 1, 44, 106, 0.17, true)
    add(rect(1080, 540, 150, 176), 0.1)
    add(poly([[1080, 540], [1230, 540], [1262, 578], [1048, 578]]), 0.88 * dim)
    add(poly([[1330, 716], [1346, 196], [1384, 196], [1400, 716]]), across(1330, 1400, [0, 0.66 * dim], [0.3, 0.8 * dim], [1, 0.22]))
    add(rect(1338, 186, 54, 18) + rect(1343, 250, 44, 8), 0.16)
    let smoke = ''
    for (let i = 0; i < 20; i++) smoke += oval(1370 + i * 13 + between(-10, 10), 172 - i * 7 + between(-12, 12), 16 + i * 2.6, 12 + i * 1.7)
    add(smoke, 0.93, 0.32)
    let crates = ''
    for (let i = 0; i < 5; i++) crates += rect(960 + (i % 3) * 38 + Math.floor(i / 3) * 18, 684 - Math.floor(i / 3) * 34, 34, 32)
    add(crates, 0.26)
  } else {
    // a brick hall with a gable and a bell turret
    wall(400, 400, 860, 316, 0.62)
    add(poly([[376, 404], [430, 292], [1230, 292], [1284, 404]]), down(292, 404, [0, 0.36 * dim], [1, 0.2 * dim]))
    let tiles = ''
    for (let i = 1; i < 6; i++) tiles += `M${n(376 + (54 * (6 - i)) / 6)} ${n(292 + i * 18.6)}H${n(1284 - (54 * (6 - i)) / 6)}`
    add(tiles, 0.56, 0.4, 2)
    panes(414, 430, 260, 250, 4, 2, 34, 74, 0.15, true)
    panes(986, 430, 260, 250, 4, 2, 34, 74, 0.15, true)
    wall(690, 372, 280, 344, 0.78)
    add(poly([[672, 380], [830, 236], [988, 380]]), 0.84 * dim)
    add(`M672 380L830 236L988 380`, 0.18, 1, 14)
    add(oval(830, 334, 34), 0.98)
    add(`M830 334v-22M830 334l15 9`, 0.12, 1, 5)
    add(oval(830, 334, 34), 0.16, 1, 6)
    add(rect(800, 150, 60, 92), across(800, 860, [0, 0.9 * dim], [1, 0.5 * dim]))
    add(rect(814, 168, 32, 50), 0.12)
    add(poly([[788, 152], [830, 78], [872, 152]]), 0.2)
    panes(704, 412, 252, 130, 3, 1, 40, 84, 0.15, true)
    add(`M784 716V610q46 -52 92 0V716Z`, 0.09)
    add(rect(764, 706, 132, 12), 0.96 * dim)
  }
  // the path up to the door
  add(poly([[790, 726], [870, 726], [1120, H + 5], [420, H + 5]]), down(720, H, [0, 1], [1, 0.62 * dim]), 0.8)
  add(rect(400, 716, 900, 16), 0.1, 0.35)
  const side = r() < 0.5 ? 0 : 1
  bareTree(S, side ? 1450 : 210, 830, 330, 0.08)
  let shade = ''
  for (let i = 0; i < 12; i++) shade += oval(between(-60, 480) + side * 1130, between(824, 892), between(60, 160), between(4, 13))
  add(shade, 0.05, 0.32)
  return S.out
}

const OBJECTS = ['folder', 'roll', 'notebook', 'prints', 'box', 'model']

function boards(S, dark) {
  const { r, add, between } = S
  add(FULL, dark ? 0.24 : 0.36)
  for (let i = 0; i < 6; i++) {
    const y = i * 152 - 6
    add(rect(-10, y, W + 20, 150), (dark ? 0.2 : 0.33) + between(0, 0.09))
    let grain = ''
    for (let j = 0; j < 11; j++) {
      const gy = y + between(6, 144)
      const bend = between(-12, 12)
      const x = between(-200, 700)
      grain += `M${n(x)} ${n(gy)}C${n(x + 300)} ${n(gy + bend)} ${n(x + 500)} ${n(gy - bend)} ${n(x + between(600, 1300))} ${n(gy + bend / 2)}`
    }
    add(grain, r() < 0.5 ? 0.1 : 0.56, 0.3, 2.5)
    add(rect(-10, y + 148, W + 20, 5), 0.06, 0.8)
  }
}
// something flat lying on the table: its shadow, then itself
function flat(S, at, w, h, tone, lift = 14) {
  const q = (dx, dy, k = 0) => poly([at(-w / 2 - k, -h / 2 - k), at(w / 2 + k, -h / 2 - k), at(w / 2 + k, h / 2 + k), at(-w / 2 - k, h / 2 + k)].map(([x, y]) => [x + dx, y + dy]))
  S.add(q(-lift * 1.7, lift * 1.5, 7), 0.03, 0.26)
  S.add(q(-lift, lift * 0.9, 1), 0.03, 0.5)
  S.add(q(0, 0), tone)
}
// a small abstract plan, drawn from the seed
function plan(S, at, w, h, ink = 0.26) {
  const { between, add, r } = S
  let d = ''
  for (let i = 0; i < 3; i++) {
    const y = between(-h * 0.4, h * 0.4)
    d += `M${pt(at(-w / 2, y))}C${pt(at(-w * 0.2, y + between(-h, h) * 0.4))} ${pt(at(w * 0.2, y + between(-h, h) * 0.4))} ${pt(at(w / 2, y + between(-h, h) * 0.2))}`
  }
  add(d, ink, 0.9, 3.5)
  let blocks = ''
  for (let i = 0; i < 7; i++) {
    const x = between(-w * 0.44, w * 0.3)
    const y = between(-h * 0.42, h * 0.26)
    const a = between(w * 0.05, w * 0.14)
    const b = between(h * 0.08, h * 0.18)
    blocks += poly([at(x, y), at(x + a, y), at(x + a, y + b), at(x, y + b)])
  }
  add(blocks, ink, 0.5)
  add(blocks, ink, 1, 2.5)
  let dots = ''
  for (let i = 0; i < 12; i++) {
    const c = at(between(-w * 0.46, w * 0.46), between(-h * 0.44, h * 0.44))
    dots += oval(c[0], c[1], 5 + r() * 9)
  }
  add(dots, ink, 0.9, 2.5)
}

function object(seed, opt = {}) {
  const S = sheet(seed)
  const { r, add, between } = S
  boards(S, true)
  add(FULL, glow(1080, 360, 760, [0, 1, 0.66], [0.45, 1, 0.26], [1, 1, 0]))
  const turn = between(-13, 9)
  const at = turned(1075, 430, turn)
  const kind = OBJECTS.includes(opt.kind) ? opt.kind : 'folder'
  if (kind === 'folder') {
    flat(S, turned(1100, 420, turn + 5), 560, 400, 0.94, 8)
    flat(S, at, 590, 430, 0.62, 16)
    add(poly([at(-295, -215), at(-120, -215), at(-96, -246), at(80, -246), at(104, -215), at(295, -215), at(295, -190), at(-295, -190)]), 0.7)
    const slip = turned(...at(20, -60), turn)
    add(poly([slip(-130, -44), slip(130, -44), slip(130, 44), slip(-130, 44)]), 0.98)
    add(`M${pt(slip(-100, -12))}L${pt(slip(60, -12))}M${pt(slip(-100, 14))}L${pt(slip(100, 14))}`, 0.3, 0.8, 5)
    add(`M${pt(at(-295, 90))}L${pt(at(295, 90))}M${pt(at(150, -215))}L${pt(at(150, 215))}`, 0.1, 1, 7)
    const k = at(150, 90)
    add(oval(k[0] - 24, k[1] - 14, 24, 13) + oval(k[0] + 24, k[1] - 14, 24, 13) + `M${pt(k)}l-26 54M${pt(k)}l30 48`, 0.1, 1, 7)
  } else if (kind === 'roll') {
    flat(S, at, 640, 420, 0.95, 10)
    plan(S, at, 540, 330)
    for (const side of [-1, 1]) {
      const e = (x, y) => at(side * 320 + x, y)
      const [x1] = e(-34, 0)
      const [x2] = e(34, 0)
      add(poly([e(-52, -206), e(30, -206), e(30, 226), e(-52, 226)]), 0.03, 0.36)
      add(poly([e(-34, -222), e(34, -222), e(34, 222), e(-34, 222)]), across(x1, x2, [0, 0.62], [0.35, 1], [1, 0.42]))
    }
    const w = at(-150, 150)
    add(oval(w[0] - 12, w[1] + 12, 46), 0.03, 0.42)
    add(oval(w[0], w[1], 44), glow(w[0] + 14, w[1] - 16, 60, [0, 0.7, 1], [1, 0.12, 1]))
  } else if (kind === 'notebook') {
    flat(S, turned(1090, 436, turn + 3), 390, 510, 0.92, 18)
    flat(S, at, 390, 510, 0.22, 12)
    add(poly([at(-195, -255), at(-150, -255), at(-150, 255), at(-195, 255)]), 0.13)
    add(poly([at(138, -255), at(152, -255), at(152, 255), at(138, 255)]), 0.08)
    add(poly([at(-90, -160), at(90, -160), at(90, -70), at(-90, -70)]), 0.94)
    add(`M${pt(at(-64, -128))}L${pt(at(50, -128))}M${pt(at(-64, -100))}L${pt(at(20, -100))}`, 0.24, 0.9, 5)
    const p = turned(1376, 452, turn + 24)
    add(poly([p(-20, -200), p(-2, -200), p(-2, 220), p(-20, 220)]), 0.03, 0.4)
    add(poly([p(-9, -200), p(9, -200), p(9, 170), p(0, 214), p(-9, 170)]), 0.72)
    add(poly([p(-9, -200), p(9, -200), p(9, -172), p(-9, -172)]), 0.3)
    add(poly([p(-4, 194), p(4, 194), p(0, 214)]), 0.08)
  } else if (kind === 'prints') {
    for (let i = 0; i < 4; i++) {
      const q = turned(1010 + i * 42 + between(-20, 20), 360 + (i % 2) * 120 + between(-16, 16), between(-22, 20))
      flat(S, q, 370, 280, 0.98, 8)
      add(poly([q(-163, -118), q(163, -118), q(163, 118), q(-163, 118)]), 0.52)
      const a = between(-30, 30)
      add(poly([q(-163, a), q(-60, a - 50), q(30, a + 6), q(110, a - 34), q(163, a), q(163, 118), q(-163, 118)]), 0.22)
      const c = q(between(-100, 100), -66)
      add(oval(c[0], c[1], 22), 0.98)
    }
  } else if (kind === 'box') {
    // a shallow tin with its lid set beside it
    const lid = turned(1330, 590, turn - 14)
    flat(S, lid, 420, 280, 0.46, 18)
    add(poly([lid(-190, -120), lid(190, -120), lid(190, 120), lid(-190, 120)]), 0.6, 1, 5)
    flat(S, at, 460, 320, 0.52, 26)
    add(poly([at(-212, -142), at(212, -142), at(212, 142), at(-212, 142)]), 0.1)
    const cards = turned(...at(-60, 0), turn)
    for (let i = 0; i < 9; i++) add(poly([cards(-120 + i * 22, -120), cards(-104 + i * 22, -120), cards(-104 + i * 22, 122), cards(-120 + i * 22, 122)]), i % 3 ? 0.9 : 0.66)
    const coin = at(152, 60)
    add(oval(coin[0], coin[1], 34), glow(coin[0] + 8, coin[1] - 12, 44, [0, 1, 1], [1, 0.42, 1]))
    const coin2 = at(140, -56)
    add(oval(coin2[0], coin2[1], 26), 0.7)
    add(oval(coin2[0], coin2[1], 10), 0.12)
  } else {
    // a card model on a base board
    flat(S, at, 620, 440, 0.86, 14)
    plan(S, at, 560, 380, 0.66)
    const blocks = []
    for (let i = 0; i < 6; i++) {
      const x = -262 + (i % 3) * 184 + between(-12, 16)
      const y = -120 + Math.floor(i / 3) * 184 + between(-12, 12)
      blocks.push([x, y, between(84, 124), between(66, 96), between(18, 46)])
    }
    // every shadow first, so that none falls on a neighbour's roof
    for (const [x, y, w, h, up] of blocks) {
      const q = [at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)]
      const off = ([a, b]) => [a - up * 0.95, b + up * 0.42]
      add(poly([q[0], off(q[0]), off(q[3]), off(q[2]), q[2], q[3]]), 0.05, 0.42)
    }
    for (const [x, y, w, h, up] of blocks) {
      const q = [at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)]
      const top = q.map(([a, b]) => [a + up * 0.22, b - up])
      add(poly([q[0], q[3], top[3], top[0]]), 0.3)
      add(poly([q[3], q[2], top[2], top[3]]), 0.56)
      add(poly(top), 1)
    }
  }
  add(FULL, glow(1080, 400, 1150, [0, 0, 0], [0.5, 0, 0.08], [1, 0, 0.72]))
  return S.out
}

// the long work table the camera moves across in the skills chapter
function table(seed) {
  const S = sheet(seed)
  const { r, add, between } = S
  boards(S, false)
  add(FULL, glow(980, 200, 1100, [0, 1, 0.6], [0.5, 1, 0.2], [1, 1, 0]))
  const big = turned(1010, 470, -5)
  flat(S, big, 720, 500, 0.95, 10)
  plan(S, big, 620, 400)
  flat(S, turned(420, 260, 11), 380, 270, 0.9, 9)
  plan(S, turned(420, 260, 11), 300, 200, 0.4)
  flat(S, turned(200, 640, -14), 300, 380, 0.2, 14)
  const nb = turned(200, 640, -14)
  add(poly([nb(-86, -110), nb(86, -110), nb(86, -40), nb(-86, -40)]), 0.92)
  // a ruler with its marks
  const rule = turned(840, 742, 4)
  flat(S, rule, 760, 58, 0.74, 9)
  let marks = ''
  for (let i = 0; i <= 50; i++) marks += `M${pt(rule(-366 + i * 14.6, -29))}L${pt(rule(-366 + i * 14.6, i % 5 ? -14 : -2))}`
  add(marks, 0.12, 0.9, 3)
  // pencils
  for (let i = 0; i < 4; i++) {
    const p = turned(560 + i * 54, 560 + (i % 2) * 26, 22 + between(-16, 16))
    const l = between(120, 180)
    add(poly([p(-18, -l), p(-2, -l), p(-2, l), p(-18, l)]), 0.03, 0.38)
    add(poly([p(-8, -l), p(8, -l), p(8, l - 30), p(0, l), p(-8, l - 30)]), [0.8, 0.3, 0.62, 0.16][i])
    add(poly([p(-3, l - 14), p(3, l - 14), p(0, l)]), 0.06)
  }
  // a cup seen from above
  add(oval(1448 - 26, 254 + 28, 112), 0.03, 0.42)
  add(poly([[1540, 236], [1590, 232], [1590, 268], [1540, 272]]), 0.86)
  add(oval(1448, 254, 104), glow(1480, 220, 130, [0, 1, 1], [1, 0.6, 1]))
  add(oval(1448, 254, 82), 0.14)
  add(oval(1448 + 16, 254 - 20, 44, 26), 0.42, 0.5)
  // a pair of dividers
  const c = turned(1420, 610, 18)
  add(`M${pt(c(-14, -170))}L${pt(c(-88, 180))}M${pt(c(-14, -170))}L${pt(c(52, 180))}`, 0.03, 0.36, 16)
  add(`M${pt(c(0, -180))}L${pt(c(-72, 170))}M${pt(c(0, -180))}L${pt(c(68, 170))}`, 0.86, 1, 11)
  const hinge = c(0, -186)
  add(oval(hinge[0], hinge[1], 22), 0.92)
  add(oval(hinge[0], hinge[1], 8), 0.14)
  // small things: pins, a rubber, offcuts
  for (let i = 0; i < 16; i++) {
    const x = between(60, 1540)
    const y = between(40, 860)
    if (r() < 0.6) add(oval(x - 5, y + 6, 9) , 0.03, 0.4)
    add(oval(x, y, 8), 0.95)
  }
  flat(S, turned(690, 140, -24), 92, 46, 0.82, 9)
  add(FULL, glow(900, 420, 1200, [0, 0, 0], [0.55, 0, 0.05], [1, 0, 0.62]))
  return S.out
}

// a survey sheet with a route. `stops` is how many places the route joins; `on` leaves it open at the end.
function map(seed, opt = {}) {
  const S = sheet(seed)
  const { r, add, between } = S
  add(FULL, 0.9)
  // the coast: water across the lower right
  const coast = []
  const c1 = r() * 6
  for (let i = 0; i <= 40; i++) {
    const t = i / 40
    coast.push([1000 + t * 660 + Math.sin(t * 9 + c1) * 46 + Math.sin(t * 23 + c1) * 15, 930 - t * 520 + Math.cos(t * 8 + c1) * 42 + Math.sin(t * 31) * 10])
  }
  add(poly([...coast, [1700, 960]]), 0.62)
  for (let k = 1; k < 7; k++) add(poly(coast.map(([x, y]) => [x + k * (12 + k * 2), y + k * (9 + k * 2)]), true), 0.86, 0.9 - k * 0.1, 3)
  add(poly(coast, true), 0.16, 1, 5)
  // hills as contour rings
  const peaks = [[330, 250], [860, 190], [560, 660], [1290, 170]].map(([x, y]) => [x + between(-60, 60), y + between(-40, 40), between(90, 160)])
  for (const [x, y, size] of peaks) {
    const k = [r() * 6, r() * 6, r() * 6]
    for (let ring = 6; ring > 0; ring--) {
      const pts = []
      for (let a = 0; a < 40; a++) {
        const t = (a / 40) * 6.283
        const q = size * (ring / 3.2) * (1 + 0.18 * Math.sin(t * 2 + k[0]) + 0.1 * Math.sin(t * 3 + k[1]) + 0.05 * Math.sin(t * 5 + k[2] + ring * 0.3))
        pts.push([x + Math.cos(t) * q * 1.3, y + Math.sin(t) * q * 0.82])
      }
      if (ring < 4) add(poly(pts), 0.66, 0.14)
      add(poly(pts), 0.46, 0.75, ring % 3 ? 2 : 4)
    }
  }
  // rivers, roads, villages, woods
  add(`M${n(peaks[0][0] + 40)} ${n(peaks[0][1] + 70)}C520 380 600 560 780 560S1000 700 1180 860`, 0.42, 0.9, 7)
  add(oval(peaks[0][0] + 40, peaks[0][1] + 70, 17, 9), 0.42, 0.9)
  add(`M-20 520C200 440 380 520 600 420S980 380 1180 360 1480 300 1640 200M720 -20C700 160 780 300 740 440S700 760 780 920`, 0.3, 1, 11)
  add(`M-20 520C200 440 380 520 600 420S980 380 1180 360 1480 300 1640 200M720 -20C700 160 780 300 740 440S700 760 780 920`, 0.97, 1, 6)
  let blocks = ''
  for (const [x, y] of [[600, 420], [1180, 360], [740, 560], [240, 480]])
    for (let i = 0; i < 16; i++) blocks += rect(x + between(-74, 74), y + between(-52, 52), between(10, 24), between(8, 18))
  add(blocks, 0.2, 0.9)
  let woods = ''
  for (let i = 0; i < 46; i++) {
    const g = i % 3
    woods += `M${n([140, 1000, 400][g] + between(-90, 90))} ${n([720, 560, 90][g] + between(-60, 60))}l8 -20l8 20Z`
  }
  add(woods, 0.42, 0.9)
  let grid = ''
  for (let i = 1; i < 8; i++) grid += `M${i * 200} 0V${H}`
  for (let i = 1; i < 5; i++) grid += `M0 ${i * 190}H${W}`
  add(grid, 0.3, 0.32, 2)
  // where the sheet was folded
  for (let i = 1; i < 5; i++) {
    const x = i * 320 + 6
    add(rect(x - 60, 0, 60, H), across(x - 60, x, [0, 0, 0], [1, 0, 0.22]))
    add(rect(x, 0, 46, H), across(x, x + 46, [0, 1, 0.6], [1, 1, 0]))
  }
  add(rect(0, 452, W, 40), down(452, 492, [0, 1, 0.5], [1, 1, 0]))
  add(rect(0, 404, W, 48), down(404, 452, [0, 0, 0], [1, 0, 0.18]))
  add(FULL, glow(980, 380, 1200, [0, 0, 0], [0.55, 0, 0.05], [1, 0, 0.6]))
  // the route: as many stops as there are places in the résumé, nine at the most
  const stops = Math.max(1, Math.min(9, opt.stops || 1))
  const pts = []
  for (let i = 0; i < stops; i++) {
    const t = stops === 1 ? 0.62 : i / (stops - 1)
    pts.push([640 + t * 620 + (i ? between(-22, 22) : 0), 640 - t * 300 + Math.sin(i * 2.1 + c1) * 74])
  }
  if (opt.on) pts.push([1660, 60])
  let line = `M${pt(pts[0])}`
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]]
    line += `Q${n((a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.22)} ${n((a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.22)} ${pt(b)}`
  }
  const ink = (d, w) => S.out.push({ d, f: 0, o: 1, w, ink: true })
  if (pts.length > 1) {
    add(line, 0.98, 0.9, 20)
    S.out.push({ d: line, f: 0, o: 1, w: 8, ink: true, dash: [22, 14] })
  }
  for (const p of pts.slice(0, stops)) {
    add(oval(p[0], p[1], 21), 0.99)
    ink(oval(p[0], p[1], 15), 0)
  }
  const last = pts[stops - 1]
  ink(oval(last[0], last[1], 31), 6)
  return S.out
}

const SCENES = { landscape, street, room, building, object, table, map }

// { scene, seed, …options } -> shapes
export const drawStill = (spec) => (SCENES[spec.scene] || landscape)(spec.seed, spec)
export const objectFor = (i) => OBJECTS[i % OBJECTS.length]
