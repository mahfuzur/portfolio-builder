// Plans the stems of one panel: rooted at the foot, climbing the sides, ending under the arch. A tall side is climbed
// by several shoots, one above another. Each springs from the edge of the panel, runs up the side, and where the next
// one begins it swings out and curls. So a tall border can grow wherever the visitor is, and nothing hangs in the air.
import { along, bezier, stem, whip } from './draw'

const TURN = Math.PI * 2

// a climbing side: from (x, bottom) to (x, top), swinging `swing` units inward and back, `unit` units to a swing
function climb(x, swing, bottom, top, unit) {
  const h = bottom - top
  if (h <= 4) return []
  const n = Math.max(1, Math.round(h / unit))
  const steps = Math.max(12, Math.round(h / 7))
  return Array.from({ length: steps }, (_, i) => {
    const t = (i + 1) / steps
    const a = TURN * n * t
    // the skew makes the stem hurry through one bend and linger in the next
    return [x + (swing * (1 - Math.cos(a - 0.42 * Math.sin(a)))) / 2, bottom - h * t]
  })
}

const mirror = (W, pts) => pts.map(([x, y]) => [W - x, y])

function centreline(mode, z, H, about, trailing) {
  const f = H - z.foot
  const top = z.head
  if (mode === 'phone') {
    const root = bezier([192, f + 98], [120, f + 142], [13, f + 84], [13, f])
    const side = climb(13, 17, f, about ? top + 8 : top, 170)
    const crown = about ? bezier([13, top + 8], [13, top - 12], [18, top - 22], [25, top - 34], 8) : bezier([13, top], [13, 122], [92, 32], [186, 34])
    return [...root, ...side, ...crown.slice(1)]
  }
  const root = trailing ? mirror(z.W, bezier([306, f + 138], [200, f + 206], [30, f + 126], [30, f])) : bezier([306, f + 132], [180, f + 204], [26, f + 130], [26, f])
  const end = about ? top + (trailing ? 96 : 14) : top
  const side = trailing ? mirror(z.W, climb(30, 24, f, end, 300)) : climb(26, 38, f, end, 236)
  let crown
  if (about) crown = trailing ? mirror(z.W, bezier([30, end], [30, end - 24], [36, end - 44], [48, end - 60], 10)) : bezier([26, end], [26, end - 26], [34, end - 46], [48, end - 62], 10)
  else if (trailing) crown = [...mirror(z.W, bezier([30, top], [30, 262], [60, 180], [112, 118])), ...whip(506, 116, -2.5, 118, -0.004, -0.16, 3).slice(1)]
  else crown = bezier([26, top], [26, 182], [138, 46], [300, 46])
  return [...root, ...side, ...crown.slice(1)]
}

export function planVine({ mode, z, H, kind, plant, items = [] }) {
  const phone = mode === 'phone'
  const about = kind === 'about'
  const size = phone ? 0.62 : 1
  const chunks = []
  const shoots = []
  const top = z.head
  const bottom = H - z.foot

  const grow = (trailing) => {
    const thick = (trailing ? 3 : 4.6) * (phone ? 0.7 : 1)
    const st = stem(centreline(mode, z, H, about, trailing), () => thick)
    const dir = trailing ? -1 : 1
    const edge = trailing ? z.W - z.out - 3 : z.out + 3
    // the bends nearest the edge, where one shoot can hand over to the next
    const cuts = [0]
    const reachUp = phone ? 330 : 400
    for (let i = 4; i < st.p.length - 4; i++) {
      const [x, y] = st.p[i]
      const bend = (st.p[i - 1][0] - x) * dir > 0 !== (x - st.p[i + 1][0]) * dir > 0 && (st.p[i + 1][0] - x) * dir >= 0
      if (bend && y < bottom - 60 && y > top + 60 && st.s[i] - st.s[cuts[cuts.length - 1]] > reachUp && st.total - st.s[i] > 200) cuts.push(i)
    }
    const first = chunks.length
    cuts.forEach((from, i) => {
      const to = cuts[i + 1]
      const [x, y] = st.p[from]
      const k = phone ? 0.5 : 1
      const root = i ? bezier([edge, y + 128 * k], [edge - dir * 3, y + 70 * k], [x - dir * 2, y + 46 * k], [x, y], 14) : []
      const run = st.p.slice(from, (to ?? st.p.length - 1) + 1)
      const end = st.p[to]
      const curl = to ? whip(end[0], end[1], st.h[to] - dir * 0.1, phone ? 58 : 150, -dir * (phone ? 0.006 : 0.003), -dir * (phone ? 0.17 : 0.1), 2.6) : []
      const line = stem([...root, ...run.slice(i ? 1 : 0), ...curl.slice(1)], (u, v) => {
        const swell = 1 + 0.3 * Math.sin(v / 41 + i * 2 + (trailing ? 2 : 0))
        const start = i ? Math.min(1, 0.1 + v / (90 * k)) : 1 + Math.max(0, 1 - v / 60)
        return thick * (1.15 - 0.5 * u) * swell * start
      })
      const lead = i ? st.s[from] - (line.total - (st.s[to ?? st.p.length - 1] - st.s[from]) - (to ? (phone ? 58 : 150) : 0)) : 0
      chunks.push({ ...line, lead })
    })
    const where = (i) => {
      let c = 0
      while (c < cuts.length - 1 && i > cuts[c + 1]) c++
      return { chunk: first + c, at: st.s[i] - chunks[first + c].lead }
    }

    // a leaf stalk or a tendril leaves the stem at length s, on one side of it
    const shoot = (s, { side, length, k0 = 0.002, k1 = 0.02, power = 2, open = 0.5, leaf, item, half = 1.9, pts }) => {
      const a = along(st, s)
      const line = pts ? pts(a) : whip(a.x, a.y, a.h + side * open, length, side * k0, side * k1, power)
      const twig = stem(line, (u) => half * size * (1.25 - 0.85 * u), 5.5)
      const e = along(twig, twig.total)
      shoots.push({ ...where(a.i), ...twig, item, leaf: leaf && { ...leaf, x: e.x, y: e.y, turn: ((e.h + (leaf.tilt || 0)) * 180) / Math.PI, scale: (leaf.scale || 1) * size, flip: leaf.flip } })
    }

    // where a job or project hangs, a leaf of its own; ornament keeps away from it
    const kept = []
    items.forEach((it, n) => {
      if (Boolean(it.far) !== trailing) return
      let i = 0
      while (i < st.p.length - 1 && st.p[i][1] > it.y + (phone ? 26 : 46)) i++
      kept.push(it.y)
      shoot(st.s[i], {
        item: n,
        half: 2.3,
        pts: (a) => bezier([a.x, a.y], [a.x + dir * (phone ? 1 : 6), a.y - (phone ? 18 : 40)], [it.x - dir * (phone ? 14 : 34), it.y - (phone ? 6 : 14)], [it.x, it.y], 14),
        leaf: { plant, scale: phone ? 0.74 : 0.96, tilt: (phone ? -1.1 : -0.75) * dir, flip: trailing },
      })
    })

    // ornament at every bend: a tendril curling outward at one, a leaf at the next
    let bends = 0
    let before = -1e9
    for (let i = 3; i < st.p.length - 3; i++) {
      const y = st.p[i][1]
      if (y > bottom + 10 || y < top + (about ? 40 : -10)) continue
      const x0 = st.p[i][0] - st.p[i - 1][0]
      const x1 = st.p[i + 1][0] - st.p[i][0]
      if (Math.sign(x0) === Math.sign(x1) || Math.abs(before - y) < 50) continue
      before = y
      bends++
      const outer = (x1 > 0) !== trailing // at the outer edge of the border, about to swing inward
      const way = (outer ? -1 : 1) * (trailing ? -1 : 1)
      const near = kept.some((k) => Math.abs(k - y) < 74)
      const tight = kind === 'projects' && !phone
      const joint = cuts.some((c) => c && Math.abs(c - i) < 4)
      if (outer) {
        if (!joint) shoot(Math.max(0, st.s[i] - 14), { side: way, length: phone ? 34 : 104, k0: phone ? 0.004 : 0.002, k1: phone ? 0.2 : 0.11, power: 2.4, open: 0.16, half: 1.7 })
        shoot(st.s[i] + 16, { side: -way, length: phone ? 9 : 22, k1: 0.03, open: 0.5, leaf: { plant, scale: trailing ? 0.62 : 0.78, tilt: -way * 0.2, flip: way > 0 } })
      } else if (!near) {
        shoot(st.s[i] + 4, { side: way, length: phone || tight ? 8 : 26, k1: 0.02, open: 0.34, leaf: { plant, scale: tight ? 0.46 : (trailing ? 0.6 : 0.72) * (plant === 'iris' ? 0.84 : 1), tilt: way * 0.1, flip: way < 0 } })
        if (!phone) shoot(st.s[i] + 58, { side: -way, length: 26, k1: 0.02, open: 0.3, leaf: { plant, scale: 0.6, tilt: -way * 0.12, flip: way > 0 } })
      }
    }
    // the foot, and the way over the arch
    const foot = along(st, 70)
    shoot(foot.s, { side: trailing ? -1 : 1, length: phone ? 16 : 34, k1: 0.03, open: 0.5, leaf: { plant, scale: 0.72, flip: trailing } })
    // on a phone, where one stem does for two, a side shoot fills the other half of the foot
    if (phone) shoot(0, { half: 3.4, pts: () => bezier([192, bottom + 98], [236, bottom + 128], [288, bottom + 116], [306, bottom + 78], 16), leaf: { plant, scale: 0.8, tilt: 0.3 } })
    if (!about && !trailing) {
      const over = st.total
      const list = phone ? [150, 84] : [330, 214, 104]
      list.forEach((back, n) => shoot(over - back, { side: n % 2 ? 1 : -1, length: phone ? 10 : 20, k1: 0.03, open: 0.55, leaf: { plant, scale: 0.62, flip: n % 2 === 0 } }))
    }
    if (!about && !trailing && plant === 'wisteria') {
      shoot(st.total - 6, { side: -1, length: phone ? 10 : 20, k1: 0.03, open: 0, leaf: { plant, scale: 0.84, tilt: -0.24 } })
      shoot(st.total - 26, { side: -1, length: phone ? 10 : 20, k1: 0.03, open: 0.7, leaf: { plant, scale: 0.8, flip: true } })
    }
    if (!about && trailing) shoot(st.total - 214, { side: 1, length: 20, k1: 0.03, open: 0.5, leaf: { plant, scale: 0.62 } })
    return st
  }

  const blooms = []
  const lead = grow(false)
  const crown = chunks.length - 1 // a flower waits for the stem that carries it
  const tip = lead.p[lead.p.length - 1]
  if (about) blooms.push({ x: tip[0], y: tip[1], turn: 12, scale: phone ? 0.52 : 0.92, after: crown })
  if (!phone) {
    const other = grow(true)
    const e = other.p[other.p.length - 1]
    if (about) blooms.push({ x: e[0], y: e[1], turn: -14, scale: 0.72, after: chunks.length - 1 })
  }
  if (!about) {
    if (plant === 'wisteria') {
      const hang = phone ? [[44, 128, 0.66], [347, 122, 0.6]] : [[66, 196, 1], [548, 178, 0.86]]
      hang.forEach(([x, y, scale]) => blooms.push({ x, y, turn: 0, scale, after: crown }))
    } else blooms.push({ x: z.cx, y: tip[1] - (plant === 'ginkgo' ? 8 : -2), turn: 0, scale: (phone ? 0.62 : 1) * (plant === 'ginkgo' ? 0.86 : 1), after: crown })
  }
  return { W: z.W, H, chunks, shoots, blooms, foot: { x: z.cx, y: bottom + (phone ? 92 : 132) - (plant === 'wisteria' ? (phone ? 34 : 56) : 0), scale: phone ? 0.56 : 0.8 } }
}

// Leaves and rings round an oval: two stems from the bottom that meet at the top.
export function planRing({ a, b, leaves, plant, half = 3.4, out = 1, gap = 0.05 }) {
  return [-1, 1].map((side) => {
    const n = 60
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      const t = Math.PI / 2 + side * (gap + (Math.PI - gap * 1.6) * (i / n))
      return [Math.cos(t) * a, Math.sin(t) * b]
    })
    const st = stem(pts, (u) => half * (1.2 - 0.6 * u), 8)
    const nodes = Array.from({ length: leaves }, (_, i) => {
      const at = along(st, st.total * ((i + 0.55) / leaves))
      const outward = i % 2 === 0
      const turn = at.h + (outward ? -side : side) * -0.62 * out
      return { at: at.s, plant, x: at.x, y: at.y, turn: (turn * 180) / Math.PI, outward, i, flip: (side > 0) === outward }
    })
    return { ...st, nodes }
  })
}
