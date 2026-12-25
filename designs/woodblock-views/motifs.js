// The things that stand in more than one view: the bridge first of all, then the people, trees, boats and stalls
// around it. Each one is cut and inked into the four blocks it is handed.
import { along, arc, box, curve, disc, hash, move, place } from './carve'

const { PI, cos, sqrt, round: near, max, min, abs, sin } = Math

// ---- the bridge

// the line of the deck: level road, a rise over the arch, level road again
export const deckOf = ({ cx, half, crown, foot }) => (x) => {
  const d = abs(x - cx)
  return d >= half ? foot : foot - (foot - crown) * 0.5 * (1 + cos((PI * d) / half))
}

export function bridge(b, spec) {
  const { cx, half, water, rx, ry = rx, ring = 26, rail = 44, gap = 62, course = 27, dark = 0, k = 1 } = spec
  const deck = deckOf(spec)
  const L = spec.left ?? cx - half
  const R = spec.right ?? cx + half
  const top = along(deck, L, R, 34)
  const arch = arc(cx, water, rx, ry, 0, -180, 18)
  const body = [...top, [R, water], [cx + rx, water], ...arch.slice(1, -1), [cx - rx, water], [L, water]]
  b.cut(body)
  if (dark) b.ink('blue', body, { tint: dark, grain: true })

  // the stones of the arch, every second one tinted
  const stones = max(11, near((PI * rx) / (30 * k)) | 1)
  for (let i = 0; i < stones; i++) {
    const a = -180 + (180 * i) / stones
    const z = -180 + (180 * (i + 1)) / stones
    const s = [...arc(cx, water, rx, ry, a, z, 2), ...arc(cx, water, rx + ring, ry + ring, z, a, 2)]
    if (i % 2 === 0) b.ink('blue', s, { tint: dark ? 0.55 : 0.3 })
    b.line([s[2], s[3]], 2.2 * k, { taper: 0 })
  }
  b.line(arc(cx, water, rx + ring, ry + ring, -180, 0, 30), 2.4 * k, { taper: 0.6 })

  // courses of stone, broken here and there as if the knife had been lifted
  const inside = (x, y) => y > deck(x) + 17 * k && ((x - cx) / (rx + ring + 3)) ** 2 + ((y - water) / (ry + ring + 3)) ** 2 > 1
  let row = 0
  for (let y = water - course; y > deck(cx); y -= course, row++) {
    let from = null
    for (let x = L; x <= R + 12; x += 12) {
      const ok = x <= R && inside(x, y) && hash(near(x / 96) + row * 31) > 0.17
      if (ok && from === null) from = x
      if (!ok && from !== null) {
        if (x - from > 30) b.line(along((v) => y + 1.2 * sin(v / 40), from, x - 12, 40), 1.9 * k)
        from = null
      }
    }
    for (let x = L + (row % 2 ? 30 : 74); x < R; x += 88 * k) {
      const u = x + 26 * (hash(x + row) - 0.5)
      if (inside(u, y) && inside(u, y + course) && y + course <= water + 1 && hash(u) > 0.3) b.line([[u, y + 2], [u + 1, y + course - 2]], 1.8 * k)
      if (inside(u, y) && inside(u + 60, y + course) && y + course <= water && hash(u * 3.3) > 0.8) b.ink('blue', box(u, y + 1, 58, course - 2), { tint: 0.16 })
    }
  }
  b.line(arch, 4.4 * k, { taper: 0.4 })
  b.line(along((x) => deck(x) + 13 * k, L, R, 40), 2.2 * k)
  b.line(top, 4.2 * k, { taper: 0.5 })
  b.line([[L, water], [cx - rx, water]], 3)
  b.line([[cx + rx, water], [R, water]], 3)
  if (rail) railing(b, { deck, L, R, rail, gap, k, cx })
}

// posts with round caps, a hand rail and a thin rail under it, printed in the warm ink
export function railing(b, { deck, L, R, rail, gap, k = 1, cx = (L + R) / 2 }) {
  const bar = (up, th) => [...along((x) => deck(x) - up, L, R, 34), ...along((x) => deck(x) - up + th, R, L, 34)]
  b.shape(bar(rail * 0.52, 5 * k), { ink: 'warm', w: 1.7 * k })
  b.shape(bar(rail, 8 * k), { ink: 'warm', grain: true, w: 2.2 * k })
  const n = near((R - L) / 2 / gap) + 6
  for (let i = -n; i <= n; i++) {
    const x = cx + i * gap
    if (x < L - 1 || x > R + 1) continue
    const tall = i % 3 === 0
    const w = (tall ? 11 : 7) * k
    const h = rail + (tall ? 15 : 3) * k
    b.shape(box(x - w / 2, deck(x) - h, w, h + 3), { ink: 'warm', w: 1.9 * k })
    if (tall) b.solid(disc(x, deck(x) - h - 4 * k, 7.4 * k, 6.6 * k, 8), { soft: true })
  }
}

// a long thin mark, pointed at both ends: light on water, or a cut in it
export const lens = (x, y, w, h) => [[x - w / 2, y], [x - w * 0.2, y - h / 2], [x + w * 0.22, y - h * 0.42], [x + w / 2, y + h * 0.1], [x + w * 0.16, y + h / 2], [x - w * 0.24, y + h * 0.44]]

// the bridge upside down in the river, broken by the current
export function mirrored(b, spec, { depth = 0.62, tint = 0.34, cuts = 15 } = {}) {
  const { cx, half, water, rx, ry = rx, rail = 44 } = spec
  const deck = deckOf(spec)
  const L = spec.left ?? cx - half
  const R = spec.right ?? cx + half
  // it thins out to nothing under the banks
  const flip = ([x, y]) => [x + 3 * sin(y / 13), water + (water - y) * depth * min(1, max(0, (min(x - L, R - x) - 40) / 160))]
  const top = along((x) => deck(x) - rail * 0.7, L, R, 34)
  b.ink('blue', [...top, [R, water], [cx + rx, water], ...arc(cx, water, rx, ry, 0, -180, 18).slice(1, -1), [cx - rx, water], [L, water]].map(flip), { tint })
  const low = (water - deck(cx) + rail) * depth
  for (let i = 0; i < cuts; i++) {
    const t = (i + 0.6) / cuts
    b.cut(lens(cx + (hash(i + cx) - 0.5) * (R - L) * 0.86 * (1 - t * 0.35), water + low * t + 5, 130 + 210 * hash(i * 5.1), 4 + 7 * t), { from: ['blue'], soft: true })
  }
}

// ripples in the key block
export function ripples(b, { x0, x1, y0, y1, n = 26, seed = 1 }) {
  for (let i = 0; i < n; i++) {
    const t = i / n
    const y = y0 + (y1 - y0) * t ** 1.2
    const w = 60 + 150 * hash(i * 2.3 + seed) + t * 60
    const x = x0 + (x1 - x0 - w) * hash(i * 7.7 + seed)
    b.line(curve([[x, y], [x + w * 0.25, y - 3], [x + w * 0.5, y + 1], [x + w * 0.78, y - 3], [x + w, y]], 2), 2.1)
  }
}

// ---- land and sky

// a hill from its skyline; it goes down to `base`
export const hill = (line, base) => {
  const top = curve(line, 4)
  return [...top, [top[top.length - 1][0], base], [top[0][0], base]]
}

// a bank of mist: flat bars with round ends, cut out of every block
export function mist(b, bars) {
  for (const [x, y, w, h] of bars) {
    const r = h / 2
    b.cut([...arc(x + w - r, y + r, r, r, -90, 90, 6), ...arc(x + r, y + r, r, r, 90, 270, 6)])
  }
}

export function cloud(b, x, y, k = 1, { flip = false, line = 2 } = {}) {
  const lobes = [[-150, 0, 34], [-96, -26, 44], [-20, -48, 58], [66, -30, 46], [130, -6, 36]]
  const top = lobes.flatMap(([cx, cy, r], i) => arc(cx, cy, r, r * 0.86, i ? -150 : -200, i === 4 ? 20 : -30, 5))
  b.cut(place([...top, [168, 14], [60, 20], [-60, 15], [-186, 15]], x, y, k, flip))
  b.line(place(top, x, y, k, flip), line)
}

// ---- trees

// one flat cushion of needles: scalloped above, nearly level below
const pad = (x, y, rx, ry, seed) => {
  const n = max(4, near(rx / 17))
  const top = Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n
    const u = x - rx + 2 * rx * t
    const lift = ry * sqrt(max(0.05, 1 - (2 * t - 1) ** 2))
    return arc(u, y - lift * 0.7, (rx / n) * 1.12, ry * (0.36 + 0.1 * hash(seed + i)), -165, -15, 4)
  }).flat()
  return [...top, [x + rx, y + 3], [x + rx * 0.5, y + ry * 0.26], [x - rx * 0.1, y + 4], [x - rx * 0.55, y + ry * 0.24], [x - rx, y + 2]]
}

// a branch: thick at the first point, thin at the last
const limb = (pts, w0, w1, n = 4) => {
  const mid = n > 1 ? curve(pts, n) : pts
  const side = (s) =>
    mid.map(([x, y], i) => {
      const a = mid[max(0, i - 1)]
      const c = mid[min(mid.length - 1, i + 1)]
      const m = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1
      const h = ((w0 + ((w1 - w0) * i) / mid.length) / 2) * (1 + 0.16 * sin(i * 1.9))
      return [x - (s * (c[1] - a[1]) * h) / m, y + (s * (c[0] - a[0]) * h) / m]
    })
  return [...side(1), ...side(-1).reverse()]
}

// the pine at the end of the bridge
export function pine(b, x, y, k = 1, { flip = false, snow = false } = {}) {
  const at = (pts) => place(pts, x, y, k, flip)
  const wood = (pts, a, z) => {
    const p = at(limb(pts, a, z))
    b.shape(p, { ink: 'warm', tint: 0.5, w: 2.3 })
    b.ink('blue', p, { tint: 0.42 })
  }
  wood([[0, 6], [-8, -60], [-34, -120], [-40, -180], [-14, -240], [-8, -290]], 32, 8)
  wood([[-34, -128], [-84, -152], [-134, -150]], 12, 4)
  wood([[-38, -176], [16, -204], [62, -206]], 11, 4)
  for (const [px, py, rx, ry] of [[-10, -286, 58, 44], [58, -212, 66, 36], [-66, -232, 60, 36], [-136, -156, 68, 36], [22, -146, 44, 24]]) {
    b.shape(at(pad(px, py, rx, ry, px)), { ink: 'green', grain: true, w: 2.4 })
    b.ink('blue', at([[px - rx * 0.92, py + 1], [px - rx * 0.3, py - ry * 0.28], [px + rx * 0.4, py - ry * 0.22], [px + rx * 0.95, py + 1], [px + rx * 0.5, py + ry * 0.24], [px - rx * 0.1, py + 3], [px - rx * 0.55, py + ry * 0.22]]), { tint: 0.5 })
    if (snow) b.shape(at(pad(px, py - ry * 0.34, rx * 0.93, ry * 0.86, px)), { w: 2 })
    else
      for (let i = 0; i < 6; i++) {
        const u = px - rx * 0.72 + (rx * 1.44 * i) / 5
        const v = py - ry * (0.4 + 0.3 * hash(i + px))
        b.line(at([[u - 6, v + 7], [u, v - 3], [u + 7, v + 6]]), 1.8)
      }
  }
}

// a bare tree, each fork from the last, snow along the upper side of the thick boughs
export function bare(b, x, y, k = 1, { flip = false, seed = 3, depth = 5 } = {}) {
  const grow = (px, py, a, len, w, d, n) => {
    const qx = px + cos(a) * len
    const qy = py + sin(a) * len
    b.solid(place(limb([[px, py], [(px + qx) / 2 + 5 * (hash(n) - 0.5), (py + qy) / 2], [qx, qy]], w, w * 0.66, 1), x, y, k, flip))
    if (w > 3.4 && w < 16) b.cut(place(limb([[px, py - w * 0.42], [qx, qy - w * 0.4]], w * 0.42, w * 0.34, 1), x, y, k, flip), { from: ['key'] })
    if (d) for (const s of [-1, 1]) if (hash(n + s * 3.1) > 0.08) grow(qx, qy, a + s * (0.3 + 0.36 * hash(n * 1.7 + s)), len * (0.66 + 0.18 * hash(n + s)), w * 0.62, d - 1, n * 2.1 + s)
  }
  grow(0, 0, -PI / 2 + 0.08, 86, 20, depth, seed)
}

export function reeds(b, x, y, n, h, { seed = 0, lean = 0.3 } = {}) {
  for (let i = 0; i < n; i++) {
    const u = x + i * 11 + 9 * hash(i + seed)
    const t = h * (0.5 + 0.5 * hash(i * 3 + seed))
    const s = lean * t * (0.5 + hash(i * 5 + seed))
    b.ink('green', [[u - 3.4, y], [u + s * 0.3 - 3, y - t * 0.55], [u + s, y - t], [u + s * 0.3 + 3, y - t * 0.5], [u + 3.4, y]])
    b.line([[u + 3, y], [u + s * 0.3 + 3, y - t * 0.5], [u + s, y - t]], 1.9)
  }
}

// a cottage under a deep roof
export function cottage(b, x, y, k = 1, { flip = false, snow = false, roof = 'warm', tint = 0.62, lamp = false } = {}) {
  const at = (pts) => place(pts, x, y, k, flip)
  b.shape(at(box(-58, -46, 116, 48)), { ink: 'blue', tint: 0.14, w: 2.2 })
  b.shape(at(box(-14, -36, 26, 38)), lamp ? { ink: 'warm', tint: 0.9, w: 2 } : { ink: 'blue', tint: 0.8, w: 2 })
  for (const u of [-42, 26]) b.shape(at(box(u, -34, 18, 15)), lamp ? { ink: 'warm', tint: 0.75, w: 1.8 } : { ink: 'blue', tint: 0.55, w: 1.8 })
  b.shape(at([[-82, -42], [-44, -104], [44, -104], [82, -42], [40, -46], [-40, -46]]), snow ? { w: 2.8 } : { ink: roof, tint, grain: true, w: 2.8 })
  if (snow) b.ink('blue', at([[-82, -42], [-70, -60], [0, -56], [70, -60], [82, -42], [40, -46], [-40, -46]]), { tint: 0.24 })
  else for (let i = -5; i <= 5; i++) b.line(at([[i * 8.4, -98], [i * 14, -50]]), 1.5)
  b.line(at([[-48, -105], [48, -105]]), 5)
}

// ---- people. A person is 100 high, stands on 0,0 and walks to the right

export function person(b, x, y, k = 1, { flip = false, coat = 'warm', tint = 1, legs = 0.25, hat, pack, staff, brolly, skirt = false } = {}) {
  const at = (pts) => place(pts, x, y, k, flip)
  const w = max(1.5, 2.3 * min(1, k))
  if (staff) b.line(at([[25, -88], [27, -40], [25, 1]]), 3.2)
  if (!skirt) {
    b.shape(at([[-9, -36], [2, -36], [-5, -4], [-14, -5]]), { ink: 'blue', tint: legs, w })
    b.shape(at([[-1, -36], [10, -36], [15, -2], [6, -2]]), { ink: 'blue', tint: legs, w })
    b.solid(at([[-16, -5], [-5, -4], [-6, 0], [-15, 0]]))
    b.solid(at([[6, -3], [15, -3], [20, 1], [6, 1]]))
  }
  if (pack) b.shape(at(disc(-17, -64, 11, 17, 8)), { ink: pack, soft: true, w })
  const hem = skirt ? -3 : -29
  b.shape(at([[-8, -80], [8, -80], [13, -60], [skirt ? 15 : 17, hem], [skirt ? -14 : -16, hem - 1], [-13, -58]]), { ink: coat, tint, w })
  b.line(at([[3, -78], [-2, -60], [2, hem]]), w * 0.8)
  b.line(at([[-13, -53], [14, -52]]), w * 1.5, { taper: 0.3 })
  b.shape(at([[2, -76], [9, -72], [19, -58], [27, -60], [28, -54], [17, -50], [4, -62]]), { ink: coat, tint, w })
  b.shape(at(disc(3, -88, 7, 8, 8)), { soft: true, w })
  if (hat) b.shape(at([[-18, -92], [-5, -95], [-4, -103], [3, -106], [10, -104], [12, -96], [25, -92], [12, -89], [-6, -89]]), { ink: hat, tint: 0.7, w })
  else b.solid(at([[-6, -86], [-6, -95], [2, -99], [10, -95], [10, -91], [2, -92], [-1, -84]]))
  if (brolly) umbrella(b, at, brolly, w)
}

function umbrella(b, at, ink, w) {
  b.line(at([[24, -52], [18, -132]]), 2.8, { taper: 0 })
  const rim = [[-38, -100], [-20, -106], [-2, -103], [18, -108], [38, -103], [56, -106], [74, -100]]
  b.shape(at([...arc(18, -100, 56, 36, -180, 0, 10), ...rim.slice(1, -1).reverse()]), { ink, w })
  for (const [u, v] of rim.slice(1, -1)) b.line(at([[18, -136], [(u + 18) / 2 + (u - 18) * 0.16, -124], [u, v]]), w * 0.7)
  b.line(at([[18, -134], [18, -143]]), 3.4, { taper: 0 })
}

// a loaded handcart
export function cart(b, x, y, k = 1, { flip = false, load = 'green' } = {}) {
  const at = (pts) => place(pts, x, y, k, flip)
  for (const [u, v, r] of [[-26, -52, 17], [6, -54, 19], [-10, -70, 17]]) b.shape(at(disc(u, v, r, r * 0.86, 9)), { ink: load, tint: u === 6 ? 0.55 : 1, soft: true, w: 2 })
  b.shape(at([[-54, -46], [34, -46], [30, -30], [-50, -30]]), { ink: 'warm', tint: 0.55, w: 2.2 })
  b.line(at([[34, -42], [74, -54]]), 4, { taper: 0.4 })
  b.shape(at(disc(-10, -20, 20, 20, 14)), { soft: true, w: 3.4 })
  for (let i = 0; i < 4; i++) b.line(at([[-10 + 19 * cos(i * 0.785), -20 + 19 * sin(i * 0.785)], [-10 - 19 * cos(i * 0.785), -20 - 19 * sin(i * 0.785)]]), 1.7, { taper: 0 })
}

// a low boat, with a mat roof or a lantern
export function boat(b, x, y, k = 1, { flip = false, roof = true, lamp = false, rower = true, tint = 0.55 } = {}) {
  const at = (pts) => place(pts, x, y, k, flip)
  if (rower) {
    b.line(at([[-30, -62], [-70, -20], [-118, 20]]), 3.6)
    person(b, x + (flip ? 1 : -1) * 54 * k, y - 10 * k, k * 0.78, { flip, coat: 'blue', tint: 0.8, hat: 'warm', skirt: true })
  }
  if (roof) {
    b.shape(at(arc(14, -14, 44, 36, -180, 0, 9)), { ink: 'green', tint: 0.75, grain: true, w: 2.4 })
    for (const u of [-8, 14, 36]) b.line(at(arc(u, -14, 14, 34, -110, -70, 3)), 1.6)
  }
  if (lamp) {
    b.line(at([[84, -16], [84, -66], [72, -70]]), 3)
    b.shape(at(disc(70, -52, 10, 14, 8)), { ink: 'warm', soft: true, w: 2 })
  }
  b.shape(at([[-104, -24], [-86, -12], [60, -12], [112, -34], [92, 2], [70, 9], [-78, 9]]), { ink: 'warm', tint, grain: true, w: 2.8 })
  b.line(at([[-90, -3], [94, -6]]), 1.8)
}

// ---- the market. What lies on the counters is only shapes and colours: jars, fruit, bolts of cloth, bowls

const GOODS = [
  (b, at, s) => [-0.3, 0, 0.3].forEach((u, i) => b.shape(at([[u * s - 13, 0], [u * s - 16, -16], [u * s - 7, -27], [u * s + 7, -27], [u * s + 16, -16], [u * s + 13, 0]]), { ink: ['blue', 'warm', 'blue'][i], tint: 0.7, w: 2 })),
  (b, at, s) => [-0.3, -0.1, 0.1, 0.3, -0.2, 0, 0.2].forEach((u, i) => b.shape(at(disc(u * s, i > 3 ? -24 : -9, 11, 10, 8)), { ink: 'warm', tint: i % 2 ? 0.7 : 1, soft: true, w: 1.8 })),
  (b, at, s) => [-0.32, -0.16, 0, 0.16, 0.32].forEach((u, i) => b.shape(at(box(u * s - 9, -30 - 6 * (i % 2), 18, 30 + 6 * (i % 2))), { ink: ['blue', 'green', 'warm'][i % 3], tint: 0.75, w: 1.9 })),
  (b, at, s) => [-0.26, 0.04, 0.3].forEach((u, i) => b.shape(at([[u * s - 17, -14], [u * s + 17, -14], [u * s + 12, 0], [u * s - 12, 0]]), { ink: 'green', tint: [1, 0.6, 0.85][i], w: 2 })),
]

export function stall(b, { x, y, w, h, n }) {
  const ink = ['blue', 'green', 'warm'][n % 3]
  const at = (pts) => move(pts, x, y)
  const l = -w / 2
  // the back cloth, the keeper behind the counter, then the counter and what is on it
  b.shape(at(box(l + 10, -h + 18, w - 20, h - 20)), { ink: 'blue', tint: 0.2, w: 2 })
  person(b, x + (n % 2 ? 14 : -10), y - h * 0.13, h / 190, { coat: ['green', 'warm', 'blue'][n % 3], tint: 0.8, flip: n % 2 === 1, hat: n % 3 === 1 ? 'warm' : undefined, skirt: true })
  for (const u of [l + 7, -l - 13]) b.shape(at(box(u, -h + 10, 7, h - 10)), { ink: 'warm', tint: 0.55, w: 1.9 })
  b.shape(at(box(l + 2, -h * 0.36, w - 4, h * 0.36)), { ink: 'warm', tint: 0.42, grain: true, w: 2.6 })
  b.line(at([[l + 6, -h * 0.2], [-l - 6, -h * 0.2]]), 1.8)
  GOODS[n % GOODS.length](b, (pts) => at(place(pts, 0, -h * 0.36, w > 150 ? 1 : 0.8)), w)
  // the awning, striped, with a scalloped edge
  const strips = max(5, near(w / 30) | 1)
  const top = (t) => l + 16 + (w - 32) * t
  const low = (t) => l - 12 + (w + 24) * t
  for (let i = 0; i < strips; i++) {
    const [p, q] = [i / strips, (i + 1) / strips]
    const [u, v] = [low(p), low(q)]
    b.shape(at([[top(p), -h - 6], [top(q), -h - 6], [v, -h + 44], ...arc((u + v) / 2, -h + 44, (v - u) / 2, 12, 0, 180, 4).slice(1)]), { ink: i % 2 ? undefined : ink, w: 2.1 })
  }
  b.line(at([[l + 10, -h - 7], [-l - 10, -h - 7]]), 4.6, { taper: 0.4 })
}
