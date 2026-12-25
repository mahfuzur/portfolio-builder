// Paints the year. Given a moment of it (see year.js), draws everything but the tree's own wood:
// one canvas behind the words and the tree, one in front of them.
import { through } from './colour'
import { BLADES, CLOUDS, DRIFTS, FLOWERS, HOUSE, WORLD, cloud, fold, grass, hill, hillY, ridge, woods, woodsSnow } from './land'
import { random, treeOf } from './tree'

export const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
export const smooth = (v) => ((v = clamp(v)), v * v * (3 - 2 * v))

// A dry brush: fine specks, and short level streaks where the paint ran thin.
function drybrush() {
  const size = 384
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const rnd = random(8)
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = rnd() < 0.55 ? `rgba(255,255,255,${0.05 + rnd() * 0.11})` : `rgba(50,36,30,${0.03 + rnd() * 0.06})`
    const w = rnd() < 0.8 ? 1 : 2
    g.fillRect(rnd() * size, rnd() * size, w, w)
  }
  for (let i = 0; i < 260; i++) {
    const y = rnd() * size
    const x = rnd() * size
    const w = 14 + rnd() * 70
    g.fillStyle = rnd() < 0.6 ? `rgba(255,255,255,${0.02 + rnd() * 0.05})` : `rgba(50,36,30,${0.01 + rnd() * 0.022})`
    for (const at of [x, x - size]) g.fillRect(at, y, w, 1 + rnd() * 1.4)
  }
  return c
}

const HEIGHTS = [15, 58, 34, 7] // how tall the grass stands in each season
const FULL = [0.8, 1, 0.92, 0.72] // how full the far woods are
const CLOUD = [0.86, 1.12, 0.94, 1.2]
const between = (four, at) => {
  const i = Math.min(2, Math.floor(at))
  return four[i] + (four[i + 1] - four[i]) * smooth(at - i)
}

export function createPainter({ back, front, colors: c }) {
  const B = back.getContext('2d', { alpha: false })
  const F = front.getContext('2d')
  if (!B || !F) return null
  const tree = treeOf()
  const wood = new Path2D(tree.d)
  const tile = drybrush()
  const brush = new Map([B, F].map((g) => [g, g.createPattern(tile, 'repeat')]))
  let view = null

  // one leaf, from its stem at 0,0 to its tip at 0,-1
  const LEAF = new Path2D('M0 0C.2 -.1 .34 -.34 .27 -.6C.22 -.8 .1 -.92 0 -1C-.1 -.92 -.22 -.8 -.27 -.6C-.34 -.34 -.2 -.1 0 0Z')
  const BLOOM = new Path2D()
  for (const [x, y] of [[0, -0.56], [0.53, -0.17], [0.33, 0.45], [-0.33, 0.45], [-0.53, -0.17]]) {
    BLOOM.moveTo(x + 0.4, y)
    BLOOM.arc(x, y, 0.4, 0, 7)
  }
  const APPLE = new Path2D('M0 -.8C.34 -1.06 1 -.94 1 -.12C1 .56 .55 1 .2 .96C.08 .94 -.08 .94 -.2 .96C-.55 1 -1 .56 -1 -.12C-1 -.94 -.34 -1.06 0 -.8Z')
  const SHINE = new Path2D('M-.62 -.5C-.36 -.78 -.1 -.68 -.12 -.6C-.42 -.5 -.6 -.2 -.62 .16C-.8 -.06 -.8 -.32 -.62 -.5Z')

  const world = (g) => {
    const k = view.k * view.dpr
    g.setTransform(k, 0, 0, k, view.ox * view.dpr, view.oy * view.dpr)
  }
  // a shape along the unit vector v: `long` from stem to tip, `wide` across
  const put = (g, shape, x, y, vx, vy, long, wide) => {
    const k = view.k * view.dpr
    g.setTransform(-vy * wide * k, vx * wide * k, -vx * long * k, -vy * long * k, view.ox * view.dpr + x * k, view.oy * view.dpr + y * k)
    g.fill(shape)
  }
  const fill = (g, colour, trace, ...rest) => {
    g.fillStyle = colour
    g.beginPath()
    trace(g, ...rest)
    g.fill()
  }
  const grain = (g, over) => {
    g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
    g.globalCompositeOperation = over
    g.fillStyle = brush.get(g)
    g.fillRect(0, 0, view.w, view.h)
    g.globalCompositeOperation = 'source-over'
  }

  const toneOf = (l, now) => c.leaves[l.tone][Math.round(c.STEPS * (clamp(now.summer * 1.3 - l.turn * 0.3) + clamp(now.autumn * 1.7 - l.turn * 0.7)))]
  const gone = (l, now) => clamp((now.thin - l.fall * 0.86) / 0.14)

  // every leaf on the tree, or only those behind the boughs, or in front of them
  function foliage(g, now, behind) {
    const one = (l, t) => {
      if (t <= 0.01 || gone(l, now) > 0) return
      g.fillStyle = toneOf(l, now)
      const s = l.size * (0.35 + 0.65 * t)
      put(g, LEAF, l.x, l.y, l.v[0], l.v[1], s, s * t * t)
    }
    for (const l of tree.buds) if (l.back === behind) one(l, smooth(now.leaf * 1.7 - l.at * 0.7) * (0.8 + 0.42 * now.summer))
    now.cluster.forEach((grown, i) => {
      if (grown <= 0) return
      const lift = 1 + 0.13 * now.read[i]
      for (const l of tree.clusters[i]) if (l.back === behind) one(l, smooth(grown * 1.6 - l.at * 0.6) * lift)
    })
  }

  // Leaves let go one by one, turn as they drop, and lie where they land.
  function falling(g, now, landed) {
    const one = (l) => {
      const q = gone(l, now)
      if (q <= 0) return
      const x = l.x + (l.seed - 0.5) * 150 * q + Math.sin(q * 7 + l.turn * 6) * 13 * q * (1 - q) * 3
      const floor = hillY(x) + 6 + l.seed * 84
      if (landed !== q >= 1) return
      const keep = l.seed < 0.42 ? 1 - smooth(now.snow * 1.8 - 0.5) : 1 - smooth((q - 0.72) / 0.28)
      if (keep <= 0.02) return
      const y = l.y + (floor - l.y) * q * q * (3 - 2 * q)
      const a = q * (l.turn - 0.5) * 9
      const [s, co] = [Math.sin(a), Math.cos(a)]
      g.fillStyle = toneOf(l, now)
      put(g, LEAF, x, y, l.v[0] * co - l.v[1] * s, l.v[0] * s + l.v[1] * co, l.size * keep, l.size * keep * (0.45 + 0.55 * Math.abs(Math.cos(q * 6))))
    }
    if (now.thin <= 0) return
    tree.buds.forEach(one)
    now.cluster.forEach((grown, i) => grown > 0.5 && tree.clusters[i].forEach(one))
  }

  function sky(now) {
    const g = B
    g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
    const wash = g.createLinearGradient(0, 0, 0, view.oy)
    wash.addColorStop(0, through(c.high, now.at))
    wash.addColorStop(1, through(c.low, now.at))
    g.fillStyle = wash
    g.fillRect(0, 0, view.w, view.h)
    world(g)
    g.globalAlpha = 0.72
    const s = between(CLOUD, now.at)
    CLOUDS.forEach(([x, y, k], i) => fill(g, through(c.cloud, now.at), cloud, x, y, k * (1 + (s - 1) * (i % 2 ? 1.6 : 0.7))))
    g.globalAlpha = 1
  }

  function far(now) {
    const g = B
    world(g)
    const full = between(FULL, now.at)
    fill(g, through(c.hill, now.at), ridge)
    // the house has always stood there; only its window changes
    const { x, y } = HOUSE
    const wall = through(c.woods, now.at)
    if (now.snow > 0.02) {
      const glow = g.createRadialGradient(x + 5, y - 10, 1, x + 5, y - 10, 64)
      glow.addColorStop(0, c.lamp)
      glow.addColorStop(1, `${c.lamp}00`)
      g.globalAlpha = 0.4 * smooth(now.snow * 1.6 - 0.6)
      g.fillStyle = glow
      g.fillRect(x - 60, y - 76, 130, 130)
      g.globalAlpha = 1
    }
    g.fillStyle = through(c.house, now.at)
    g.fillRect(x - 17, y - 21, 34, 27)
    g.fillRect(x - 13, y - 43, 6, 14)
    g.beginPath()
    g.moveTo(x - 23, y - 19)
    g.lineTo(x - 11, y - 37)
    g.lineTo(x + 11, y - 37)
    g.lineTo(x + 23, y - 19)
    g.fill()
    if (now.snow > 0) {
      const t = smooth(now.snow * 1.3) * 9
      g.fillStyle = c.snowLit
      g.beginPath()
      g.moveTo(x - 24, y - 19)
      g.lineTo(x - 11.5, y - 37 - t * 0.3)
      g.lineTo(x + 11.5, y - 37 - t * 0.3)
      g.lineTo(x + 24, y - 19)
      g.lineTo(x + 21 - t * 0.4, y - 19 - t * 0.2)
      g.lineTo(x + 10 - t * 0.2, y - 37 + t)
      g.lineTo(x - 10 + t * 0.2, y - 37 + t)
      g.lineTo(x - 21 + t * 0.4, y - 19 - t * 0.2)
      g.fill()
    }
    const lit = smooth(now.snow * 1.6 - 0.6)
    g.fillStyle = wall
    g.fillRect(x + 1, y - 15, 9, 10)
    g.globalAlpha = lit
    g.fillStyle = c.lamp
    g.fillRect(x + 1, y - 15, 9, 10)
    g.globalAlpha = 1
    for (const b of [1, 0]) {
      fill(g, through(b ? c.woods2 : c.woods, now.at), woods, b, full)
      if (now.snow > 0) fill(g, c.snowLit, woodsSnow, b, full, smooth(now.snow))
    }
  }

  function blossom(g, now) {
    now.bloom.forEach((open, i) => {
      if (open <= 0) return
      for (const f of tree.blossom[i]) {
        const t = smooth(open * 1.7 - f.at * 0.7) * (1 - smooth(now.summer * 1.9 - f.at * 0.7))
        if (t <= 0.01) continue
        const a = f.rot - 0.5
        const l = Math.sqrt(1 + a * a)
        g.fillStyle = f.pink ? c.petal2 : c.petal
        put(g, BLOOM, f.x, f.y, a / l, -1 / l, f.size * t, f.size * t)
        g.fillStyle = c.heart
        put(g, BLOOM, f.x, f.y, a / l, -1 / l, f.size * t * 0.26, f.size * t * 0.26)
      }
    })
  }

  function apple(g, x, y, size, ripe, lift = 0) {
    g.fillStyle = c.tint(c.unripe, c.fruit, ripe)
    put(g, APPLE, x, y, 0, -1, size, size * 1.04)
    g.fillStyle = c.tint('#eef0b4', c.shine, ripe)
    put(g, SHINE, x, y, 0, -1, size, size)
    if (lift) return
    g.fillStyle = c.bark
    put(g, LEAF, x, y - size * 0.72, 0.24, -0.97, size * 0.62, size * 0.3)
  }

  function fruit(g, now, down) {
    now.fruit.forEach((grown, i) => {
      if (grown <= 0) return
      const f = tree.fruit[i]
      const q = clamp(now.snow * 3.4 - 0.12 * i)
      if (down !== q > 0) return
      const size = 18 * smooth(grown) * (1 + 0.16 * now.pick[i])
      const floor = hillY(f.x) + 22 + (i % 3) * 16
      const y = f.y + f.stem * smooth(grown * 2) + size * 0.7
      if (!down) {
        world(g)
        g.strokeStyle = c.bark
        g.lineWidth = 1.8
        g.beginPath()
        g.moveTo(f.x, f.y)
        g.lineTo(f.x, y - size * 0.6)
        g.stroke()
      }
      apple(g, f.x, y + (floor - y) * q * q, size, smooth(grown * 1.5 - 0.5))
    })
  }

  // the basket at the foot of the tree, for whatever the tree has no room for
  function basket(g, now) {
    const t = smooth(now.basket)
    if (t <= 0) return
    const [x, y] = [104, hillY(104) + 34]
    const at = (a, b) => [x + a * t, y + b * t]
    const heap = [[-22, -47], [0, -50], [22, -47], [-33, -40], [33, -40], [-11, -41], [12, -41]]
    const n = Math.min(heap.length, now.heap)
    for (let i = 0; i < n; i++) apple(g, ...at(...heap[i]), 13.5 * t, 1, 1)
    world(g)
    const tub = (a, b, top, low) => {
      g.moveTo(...at(-a, top))
      g.lineTo(...at(a, top))
      g.quadraticCurveTo(...at(a * 0.94, low * 0.5), ...at(b, low))
      g.lineTo(...at(-b, low))
      g.quadraticCurveTo(...at(-a * 0.94, low * 0.5), ...at(-a, top))
    }
    g.fillStyle = c.wicker
    g.beginPath()
    tub(45, 32, -34, 6)
    g.fill()
    g.fillStyle = c.wickerDark
    for (let r = 0; r < 3; r++)
      for (let i = -3 + (r % 2 ? 0.5 : 0); i <= 3; i++) {
        const w = 40 - r * 3.6
        g.fillRect(...at((i / 3.5) * w - 3.6, -24 + r * 10), 7.4 * t, 5 * t)
      }
    g.fillStyle = c.wicker
    g.beginPath()
    g.moveTo(...at(-48, -38))
    g.lineTo(...at(48, -38))
    g.lineTo(...at(46, -30))
    g.lineTo(...at(-46, -30))
    g.fill()
    if (now.snow > 0) {
      const s = smooth(now.snow * 1.4 - 0.4)
      g.fillStyle = c.snowLit
      g.beginPath()
      g.moveTo(...at(-49, -35))
      g.quadraticCurveTo(...at(-30, -36 - 30 * s), ...at(0, -38 - 27 * s))
      g.quadraticCurveTo(...at(32, -36 - 28 * s), ...at(49, -35))
      g.fill()
    }
  }

  function snowOnBoughs(g, now) {
    const t = now.snow
    if (t <= 0) return
    world(g)
    g.fillStyle = c.snowLit
    g.beginPath()
    for (const line of tree.ledges) {
      if (line.length < 3) continue
      const h = (p) => p.h * (0.16 + 0.84 * smooth(t)) * clamp(t * 12)
      g.moveTo(line[0].x, line[0].y)
      for (let i = 1; i < line.length; i++) {
        const p = line[i]
        const o = line[i - 1]
        g.quadraticCurveTo(o.x, o.y - h(o), (o.x + p.x) / 2, (o.y - h(o) + p.y - h(p)) / 2)
      }
      const end = line[line.length - 1]
      g.lineTo(end.x, end.y)
      for (let i = line.length - 2; i >= 0; i--) {
        const p = line[i]
        g.lineTo(p.x, p.y + Math.min(p.r * 0.5, h(p) * 0.42))
      }
    }
    g.fill()
  }

  function ground(now) {
    const g = F
    const [from, to] = [view.left - 40, view.right + 40]
    const tall = between(HEIGHTS, now.at) + 8 * smooth(now.bloomed) * (1 - now.summer)
    const tones = [through(c.blade, now.at), through(c.blade2, now.at)]
    world(g)
    // the crest first, so that the blades on it stand against the sky
    fill(g, tones[0], grass, 0, tall, from, to, true)
    fill(g, tones[1], grass, 0, tall * 0.86, from, to, false)
    fill(g, through(c.ground, now.at), hill, 0, WORLD.x, WORLD.x + WORLD.w)
    fill(g, through(c.fold, now.at), fold)
    const bloom = (row) => {
      const t0 = now.summer * (1 - smooth(now.autumn * 1.4))
      if (t0 <= 0) return
      for (const f of FLOWERS) {
        if (f.row !== row || f.x < from || f.x > to) continue
        const t = smooth(t0 * 1.8 - f.at * 0.8)
        if (t <= 0.01) continue
        const x = f.x + f.lean * 16 * t
        const y = hillY(f.x) + f.down + 3
        const top = y - tall * f.up * (0.5 + 0.5 * t) * 1.06
        world(g)
        g.strokeStyle = tones[0]
        g.lineWidth = 1.5
        g.beginPath()
        g.moveTo(f.x, y)
        g.quadraticCurveTo(f.x, (y + top) / 2, x, top)
        g.stroke()
        const r = f.size * t * 1.5
        g.fillStyle = [c.petal, c.fruitLit, c.petal2][f.kind]
        put(g, BLOOM, x, top, f.lean, -1, r, r)
        g.fillStyle = f.kind === 1 ? c.bark : c.heart
        put(g, BLOOM, x, top, f.lean, -1, r * 0.32, r * 0.32)
      }
      world(g)
    }
    bloom(0)
    for (let row = 1; row < BLADES.length; row++) {
      if (hillY(0) + BLADES[row][0][1] - tall > view.bottom) break
      fill(g, tones[row % 2], grass, row, tall, from, to, true)
      fill(g, tones[(row + 1) % 2], grass, row, tall * 0.9, from, to, false)
      bloom(row)
    }
    // drifts, and single leaves lying about
    now.drift.forEach((grown, i) => {
      if (grown <= 0) return
      const d = DRIFTS[i]
      const n = Math.min(d.leaves.length, now.driftSize[i])
      for (const l of d.leaves) {
        if (l.at * 96 > n) continue
        const t = smooth(grown * 1.6 - l.up * 0.4 - l.at * 0.2) * (1 - smooth(now.snow * 1.8 - 0.5))
        if (t <= 0.01) continue
        g.fillStyle = c.leaves[l.tone][c.STEPS * 2]
        put(g, LEAF, l.x, l.y, l.v[0], l.v[1], l.size * t, l.size * t)
      }
    })
    falling(g, now, true)
    fruit(g, now, true)
    if (now.snow > 0) snowfield(now, from, to)
    basket(g, now)
  }

  // Snow starts as a thin line along the crest and thickens until it is the hill.
  function snowfield(now, from, to) {
    const g = F
    world(g)
    const t = smooth(now.snow * 1.12)
    const lift = 7 * clamp(now.snow * 5)
    const deep = 3 + 440 * t * t
    const edge = (y) => {
      g.moveTo(from, hillY(from) - lift)
      for (let x = from; x <= to + 30; x += 30) g.lineTo(x, hillY(x) - lift)
      for (let x = to + 30; x >= from; x -= 30) g.lineTo(x, hillY(x) + y + Math.min(y * 0.5, 9) * Math.sin(x * 0.021 + 1))
      g.closePath()
    }
    g.fillStyle = c.snow
    g.beginPath()
    edge(deep)
    g.fill()
    // the fold in the hill shows through it as a shadow
    g.globalAlpha = smooth(now.snow * 2 - 1)
    fill(g, c.snowShade, fold)
    g.globalAlpha = 1
    // a few dry stems still stand
    g.strokeStyle = through(c.blade, 2.3)
    g.lineWidth = 1.6
    g.globalAlpha = smooth(now.snow * 2 - 1)
    g.beginPath()
    for (const f of FLOWERS) {
      if (f.kind || f.x < from || f.x > to) continue
      const y = hillY(f.x) + f.down * 1.3 + 2
      g.moveTo(f.x, y)
      g.quadraticCurveTo(f.x, y - 14 * f.up, f.x + f.lean * 14, y - 25 * f.up)
    }
    g.stroke()
    g.globalAlpha = 1
  }

  return {
    // how the world lies on the screen: k pixels to a unit, and where 0,0 is
    fit(next) {
      view = next
      view.left = -view.ox / view.k
      view.right = (view.w - view.ox) / view.k
      view.bottom = (view.h - view.oy) / view.k
      for (const el of [back, front]) {
        const [w, h] = [Math.round(view.w * view.dpr), Math.round(view.h * view.dpr)]
        if (el.width !== w) el.width = w
        if (el.height !== h) el.height = h
      }
    },
    paint(now) {
      sky(now)
      far(now)
      grain(B, 'source-over')
      foliage(B, now, true)

      F.setTransform(1, 0, 0, 1, 0, 0)
      F.clearRect(0, 0, front.width, front.height)
      snowOnBoughs(F, now)
      // buds, then what they turn into
      F.fillStyle = c.bud
      for (const l of tree.buds) {
        const t = 1 - smooth(now.leaf * 1.7 - l.at * 0.7)
        if (t > 0.02) put(F, LEAF, l.x, l.y, l.v[0], l.v[1], 10 * (0.7 + 0.3 * t), 9 * t)
      }
      const l = tree.first
      if (gone(l, now) <= 0) {
        if (now.first < 1) put(F, LEAF, l.x, l.y, l.v[0], l.v[1], 14, 12 * (1 - now.first))
        const t = smooth(now.first)
        if (t > 0) {
          F.fillStyle = toneOf(l, now)
          put(F, LEAF, l.x, l.y, l.v[0], l.v[1], l.size * (0.4 + 0.6 * t), l.size * t * t)
          put(F, LEAF, l.x, l.y, -0.42, 0.91, l.size * 0.72 * clamp(t * 2 - 1), l.size * 0.72 * clamp(t * 2 - 1))
        }
      }
      foliage(F, now, false)
      blossom(F, now)
      fruit(F, now, false)
      ground(now)
      falling(F, now, false)
      grain(F, 'source-atop')
      // and the same dry brush over the wood itself, which is not on this canvas
      F.globalCompositeOperation = 'destination-over'
      world(F)
      F.save()
      F.clip(wood)
      F.setTransform(view.dpr, 0, 0, view.dpr, 0, 0)
      F.fillStyle = brush.get(F)
      F.fillRect(0, 0, view.w, view.h)
      F.restore()
      F.globalCompositeOperation = 'source-over'
    },
  }
}
