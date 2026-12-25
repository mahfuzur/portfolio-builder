// The tree. One trunk and one set of boughs for the whole year: this file works them out once,
// and says where on them a bud, a cluster of leaves, a blossom or a fruit is attached.
// Units are the world's own: the foot of the tree is 0,0 and up is negative.
// Only plain arithmetic and square roots are used, so a server and every browser draw the same tree.

export const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const r1 = (n) => Math.round(n * 10) / 10

// Twelve places in the crown, in the order they fill. Any number of them, taken from the front, looks balanced.
export const SPOTS = [
  [8, -452],
  [-232, -402],
  [196, -462],
  [-206, -300],
  [240, -352],
  [-66, -556],
  [36, -346],
  [-150, -492],
  [126, -384],
  [-104, -396],
  [84, -546],
  [196, -272],
]

// The limbs, set by hand. Each starts at a point of an earlier one.
const LIMBS = [
  [[4, 26], [-2, -20], [-9, -66], [-4, -112], [5, -152], [0, -192]],
  [[4, -140], [-34, -178], [-84, -196], [-142, -202], [-200, -222], [-252, -244], [-300, -240]], // the lowest bough
  [[2, -172], [42, -206], [92, -222], [146, -236], [198, -258]],
  [[0, -192], [-38, -246], [-88, -300], [-134, -346], [-186, -382], [-236, -404]],
  [[0, -192], [8, -252], [2, -316], [-14, -380], [-34, -446], [-58, -516]],
  [[6, -236], [48, -290], [92, -344], [134, -398], [176, -452]],
  [[2, -316], [28, -376], [46, -440], [72, -508]],
  [[70, -318], [128, -334], [186, -342], [238, -352]],
  [[-20, -396], [-62, -432], [-112, -462], [-160, -494]],
  [[-60, -272], [-120, -286], [-176, -296], [-222, -306]],
]

function grow() {
  const rnd = random(1830)
  const nodes = [] // { x, y, up (parent), kids }
  const add = (x, y, up) => {
    const n = { x, y, up, kids: [] }
    n.id = nodes.push(n) - 1
    up?.kids.push(n)
    return n
  }
  const near = (x, y, skip) => {
    let best = null
    let d = Infinity
    for (const n of nodes) {
      if (skip && (n === skip || n === skip.up)) continue
      const e = (n.x - x) * (n.x - x) + (n.y - y) * (n.y - y)
      if (e < d) [best, d] = [n, e]
    }
    return [best, Math.sqrt(d)]
  }

  let bough = null
  LIMBS.forEach((limb, l) => {
    let at = l ? near(...limb[0])[0] : add(...limb[0], null)
    for (let i = 1; i < limb.length; i++) {
      // a smooth curve through the points
      const [p0, p1, p2, p3] = [limb[Math.max(0, i - 2)], limb[i - 1], limb[i], limb[Math.min(limb.length - 1, i + 1)]]
      const dx = p2[0] - p1[0]
      const dy = p2[1] - p1[1]
      const n = Math.max(2, Math.round(Math.sqrt(dx * dx + dy * dy) / 12))
      for (let k = 1; k <= n; k++) {
        const t = k / n
        const f = (a, b, c, d) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
        at = add(f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1]), at)
      }
    }
    if (l === 1) bough = at
  })

  // Side shoots leave a limb by turns to the left and the right, at the angle this kind of tree keeps,
  // bend a little towards the light, and carry shorter shoots of their own.
  const turn = ([x, y], side, open) => {
    const c = Math.sqrt(1 - open * open)
    return [x * c - y * open * side, x * open * side + y * c]
  }
  const heading = (n) => {
    const p = n.up?.up || n.up
    const l = Math.sqrt((n.x - p.x) * (n.x - p.x) + (n.y - p.y) * (n.y - p.y)) || 1
    return [(n.x - p.x) / l, (n.y - p.y) / l]
  }
  const inside = (x, y) => (x * x) / (352 * 352) + ((y + 392) * (y + 392)) / (232 * 232) < 1
  const shoot = (from, way, length, order) => {
    let at = from
    let [vx, vy] = way
    let side = rnd() < 0.5 ? 1 : -1
    const steps = Math.round(length / 9)
    const bend = (rnd() - 0.5) * 0.09
    let since = 0
    let i = 1
    for (; i <= steps; i++) {
      const lift = 0.03
      ;[vx, vy] = [vx - vy * bend + (rnd() - 0.5) * 0.13, vy + vx * bend + (rnd() - 0.5) * 0.13 - lift]
      const l = Math.sqrt(vx * vx + vy * vy) || 1
      vx /= l
      vy /= l
      const x = at.x + vx * 9
      const y = at.y + vy * 9
      if (!inside(x, y)) break
      // stop short of another twig instead of crossing it
      if (i > 2 && near(x, y, at)[1] < 5.5) break
      at = add(x, y, at)
      since++
      if (order < 3 && i < steps && since >= 2 && rnd() < 0.8) {
        since = 0
        side = -side
        shoot(at, turn([vx, vy], side, 0.5 + rnd() * 0.24), Math.max(20, length * (0.36 + 0.34 * (1 - i / steps)) * (0.8 + rnd() * 0.4)), order + 1)
      }
    }
    // stopped almost at once: a stub, not a twig
    if (i <= 3) {
      while (nodes[nodes.length - 1] !== from && at !== from && !at.kids.length && nodes[nodes.length - 1] === at) {
        nodes.pop()
        at.up.kids.pop()
        at = at.up
      }
    }
  }
  const limbs = nodes.slice(1)
  let side = 1
  let since = 0
  for (const n of limbs) {
    const end = !n.kids.length
    if (n.y > -176 || (n.x < 24 && n.x > -24 && n.y > -330)) continue
    if (end) {
      if (n !== bough) for (const k of [1, -1]) shoot(n, turn(heading(n), k, 0.3 + rnd() * 0.16), 88 + rnd() * 30, 1)
      continue
    }
    if (++since < 2 || n.kids.length > 1) continue
    since = rnd() < 0.5 ? 0 : -1
    side = -side
    const low = n.y > -262 // the lowest boughs keep their undersides clear
    if (low && heading(n)[0] * side > 0 && rnd() < 0.7) side = -side
    shoot(n, turn(heading(n), side, 0.58 + rnd() * 0.2), (low ? 58 : 96) + rnd() * 44, low ? 2 : 1)
  }

  // a bough carries as much wood as everything that grows from it
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i]
    n.load = n.kids.reduce((s, k) => s + k.load, 0) || 1
    n.r = 1.3 * Math.sqrt(n.load)
    if (n.y > -80 && n.x < 40 && n.x > -40) n.r *= 1 + 0.55 * ((n.y + 80) / 106) * ((n.y + 80) / 106)
  }

  // chains: from each fork, the thickest way on to its tip
  const chains = []
  const walk = (from, first) => {
    const line = from ? [from, first] : [first]
    let n = first
    while (n.kids.length) {
      const next = n.kids.reduce((a, b) => (b.load > a.load ? b : a))
      n.kids.forEach((k) => k !== next && walk(n, k))
      line.push(next)
      n = next
    }
    chains.push(line)
  }
  walk(null, nodes[0])
  return { nodes, chains, bough }
}

// the two edges of a chain, and which way is out from it
function edges(chain) {
  return chain.map((n, i) => {
    const a = chain[Math.max(0, i - 1)]
    const b = chain[Math.min(chain.length - 1, i + 1)]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const l = Math.sqrt(dx * dx + dy * dy) || 1
    // a side branch starts no thicker than itself, though its first point is on the bough it leaves
    const r = i === 0 && chain.length > 1 && n.up ? Math.min(n.r, chain[1].r * 1.5) : n.r
    return { x: n.x, y: n.y, nx: -dy / l, ny: dx / l, dx: dx / l, dy: dy / l, r }
  })
}

const curve = (pts) => {
  let d = ''
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i]
    if (i === pts.length - 1) d += `L${r1(x)} ${r1(y)}`
    else d += `Q${r1(x)} ${r1(y)} ${r1((x + pts[i + 1][0]) / 2)} ${r1((y + pts[i + 1][1]) / 2)}`
  }
  return d
}

function outline(chains) {
  let d = ''
  for (const c of chains) {
    // twigs are thin enough to be drawn through every second point
    const e = edges(c[1]?.r > 4 ? c : c.filter((n, i) => !(i % 2) || i === c.length - 1))
    const a = e.map((p) => [p.x + p.nx * p.r, p.y + p.ny * p.r])
    const b = e.map((p) => [p.x - p.nx * p.r, p.y - p.ny * p.r]).reverse()
    d += `M${r1(a[0][0])} ${r1(a[0][1])}${curve(a)}L${r1(b[0][0])} ${r1(b[0][1])}${curve(b)}Z`
  }
  return d
}

let made = null

export function treeOf() {
  if (made) return made
  const { nodes, chains, bough } = grow()
  const rnd = random(77)
  const tips = nodes.filter((n) => !n.kids.length)
  const dir = (n) => {
    const p = n.up?.up || n.up || n
    const l = Math.sqrt((n.x - p.x) * (n.x - p.x) + (n.y - p.y) * (n.y - p.y)) || 1
    return [(n.x - p.x) / l, (n.y - p.y) / l]
  }
  // a direction near another one, as a unit vector
  const about = ([x, y], w) => {
    const a = x + (rnd() - 0.5) * w
    const b = y + (rnd() - 0.5) * w
    const l = Math.sqrt(a * a + b * b) || 1
    return [a / l, b / l]
  }
  const spotOf = (x, y) => {
    let best = 0
    let d = Infinity
    SPOTS.forEach(([a, b], i) => {
      const e = (a - x) * (a - x) + (b - y) * (b - y)
      if (e < d) [best, d] = [i, e]
    })
    return best
  }

  // buds: at every tip, and here and there along the twigs
  const buds = []
  for (const n of nodes) {
    if (n === bough || n.y > -196 || n.r > 3.4) continue
    if (n.kids.length && rnd() > 0.24) continue
    buds.push({ x: n.x, y: n.y, v: about(dir(n), n.kids.length ? 1.7 : 0.5), size: 13 + rnd() * 6, tone: Math.floor(rnd() * 3), at: rnd(), back: rnd() < 0.4, fall: rnd(), turn: rnd(), seed: rnd() })
  }
  const first = { x: bough.x, y: bough.y, v: [-0.86, -0.51], size: 26, tone: 1, at: 0, fall: 0.97, turn: 0.4, seed: 0.3 }

  // clusters: a cloud of leaves about each spot, every leaf attached to the nearest twig
  const clusters = SPOTS.map(([cx, cy]) => {
    const reach = nodes.filter((n) => n.r < 3.6 && (n.x - cx) * (n.x - cx) + (n.y - cy) * (n.y - cy) < 104 * 104)
    const leaves = []
    for (let i = 0; i < 118; i++) {
      const n = reach[Math.floor(rnd() * reach.length)]
      if (!n) break
      const ox = (n.x - cx) / 100
      const oy = (n.y - cy) / 100
      const d = dir(n)
      const v = about([d[0] * 0.5 + ox, d[1] * 0.5 + oy + 0.1], 1.7)
      const s = rnd() * 9
      const high = rnd() < 0.5 - oy * 0.5 // more light on top of a cluster than below it
      leaves.push({
        x: n.x + v[0] * s,
        y: n.y + v[1] * s,
        v,
        size: 21 + rnd() * 11,
        tone: high ? (rnd() < 0.55 ? 0 : 1) : rnd() < 0.55 ? 2 : 3,
        at: Math.min(1, Math.sqrt(ox * ox + oy * oy) * 0.7 + rnd() * 0.3),
        back: rnd() < 0.46,
        fall: rnd(),
        turn: rnd(),
        seed: rnd(),
      })
    }
    leaves.sort((a, b) => b.tone - a.tone)
    return leaves
  })

  // blossom: at the tips about each spot
  const blossom = SPOTS.map(() => [])
  for (const n of tips) blossom[spotOf(n.x, n.y)].push({ x: n.x, y: n.y, size: 7.5 + rnd() * 4, at: rnd(), rot: rnd(), pink: rnd() < 0.34 })
  for (const n of nodes) if (n.kids.length && n.r < 2.6 && n.y < -200 && rnd() < 0.34) blossom[spotOf(n.x, n.y)].push({ x: n.x + rnd() * 8 - 4, y: n.y + rnd() * 8 - 4, size: 6.5 + rnd() * 4, at: rnd(), rot: rnd(), pink: rnd() < 0.34 })

  // nine fruit, each hanging from the twig nearest a place chosen for it
  const fruit = [
    [-196, -288],
    [176, -336],
    [-34, -372],
    [-128, -400],
    [92, -430],
    [218, -262],
    [-252, -384],
    [-40, -496],
    [84, -302],
  ].map(([x, y]) => {
    let best = null
    let d = Infinity
    for (const n of nodes) {
      if (n.r > 4) continue
      const e = (n.x - x) * (n.x - x) + (n.y - y) * (n.y - y)
      if (e < d) [best, d] = [n, e]
    }
    return { x: best.x, y: best.y, stem: 15 }
  })

  // Snow lies on whatever faces up: for each chain, its upper edge and how flat it is there.
  const ledges = chains.map((c) =>
    edges(c).map((p, i, all) => {
      const s = p.ny < 0 ? 1 : -1
      const taper = Math.min(1, i / 2, (all.length - 1 - i) / 2)
      const flat = Math.max(0, Math.abs(p.dx) - 0.16)
      return { x: p.x + p.nx * s * p.r, y: p.y + p.ny * s * p.r, h: flat * taper * (1.8 + Math.min(7.5, p.r * 0.85)), r: p.r }
    })
  )

  made = { d: outline(chains), buds, first, clusters, blossom, fruit, ledges }
  return made
}
