// The picture on the poster: one tall pot plant, cut into separations.
// It grows from the pot at the foot, up between the columns, to a flower behind the name, so a longer résumé only makes a taller plant.
// Shapes are coarse dot screens of one even strength, or solid ink. Every plate leaves clear paper where words will be printed.

const TAU = Math.PI * 2

// the same name always gives the same grain
function random(seed) {
  let s = seed
  return () => {
    s = (s * 48271) % 2147483647
    return s / 2147483647
  }
}
const seedOf = (text) => [...text].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 2147483000, 11) + 1

const at = (x, y, turn, dx, dy) => [x + dx * Math.cos(turn) - dy * Math.sin(turn), y + dx * Math.sin(turn) + dy * Math.cos(turn)]

// A leaf from its stalk outward. Returns its two halves, its outline and the lines drawn on it.
function leaf(x, y, turn, length, width, bend = 0.12) {
  const p = (u, v) => at(x, y, turn, u * length, v * width + Math.sin(u * Math.PI) * bend * length)
  const tip = p(1, 0)
  const rib = [p(0.33, 0), p(0.7, 0)]
  const half = (side) => {
    const path = new Path2D()
    path.moveTo(x, y)
    path.bezierCurveTo(...p(0.1, side * 0.62), ...p(0.62, side * 0.72), ...tip)
    path.bezierCurveTo(...rib[1], ...rib[0], x, y)
    path.closePath()
    return path
  }
  const lines = new Path2D()
  lines.moveTo(x, y)
  lines.bezierCurveTo(...rib[0], ...rib[1], ...p(0.93, 0))
  for (const u of [0.2, 0.34, 0.48, 0.62, 0.76]) {
    const reach = Math.sin(Math.min(1, u * 1.15 + 0.1) * Math.PI) * 0.36 + 0.04
    for (const side of [-1, 1]) {
      lines.moveTo(...p(u, 0))
      lines.quadraticCurveTo(...p(u + 0.06, side * reach * 0.5), ...p(u + 0.17, side * reach))
    }
  }
  return { up: half(-1), down: half(1), lines }
}

const disc = (x, y, r) => {
  const p = new Path2D()
  p.arc(x, y, r, 0, TAU)
  return p
}

// petals round a centre, as one shape
function petals(x, y, r, n, from) {
  const p = new Path2D()
  for (let i = 0; i < n; i++) {
    const t = from + (i / n) * TAU
    const [cx, cy] = at(x, y, t, r * 0.63, 0)
    p.moveTo(...at(cx, cy, t, r * 0.37, 0))
    p.ellipse(cx, cy, r * 0.37, r * 0.205, t, 0, TAU)
  }
  p.moveTo(x + r * 0.42, y)
  p.arc(x, y, r * 0.42, 0, TAU)
  return p
}

// one plate: its dot screens, then its solids and the holes cut in them, then the words' places cleared
function plate(ctx, g, ink, seed) {
  const clear = g.voids
  const avoid = (withName) => (withName ? [...clear, ...g.name] : clear)
  const solids = []
  const screens = []
  const near = (v, x, y, r) => {
    const dx = Math.max(v.x - x, 0, x - v.x - v.w)
    const dy = Math.max(v.y - y, 0, y - v.y - v.h)
    return dx * dx + dy * dy < r * r
  }
  // rows of dots turned to this ink's own angle; a dot that would touch a word is left out whole, and so is a handful of dots cut off from the rest
  const lay = (x, y, r, cover, inside, over) => {
    const { pitch } = g
    const turn = { blue: 0.79, red: 1.31, green: 0.26 }[ink]
    const size = pitch * Math.sqrt(cover / Math.PI)
    const hush = avoid(!over).filter((v) => near(v, x, y, r + pitch))
    const n = Math.ceil(r / pitch) + 1
    // the rows are counted from the sheet's corner, so two shapes in one ink share one screen
    const [ox, oy] = at(0, 0, -turn, x, y)
    const cx = Math.round(ox / pitch)
    const cy = Math.round(oy / pitch)
    const kept = new Map()
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const [px, py] = at(0, 0, turn, (cx + i) * pitch, (cy + j) * pitch)
        if (px < -g.bleed - size || py < -g.bleed - size || px > g.W + g.bleed + size || py > g.H + g.bleed + size) continue
        if (!ctx.isPointInPath(inside, px, py) && !ctx.isPointInStroke(inside, px, py)) continue
        if (hush.some((v) => near(v, px, py, size + 1))) continue
        kept.set(i * 4096 + j, [px, py])
      }
    const least = Math.min(26, kept.size * 0.2)
    const left = new Set(kept.keys())
    for (const start of kept.keys()) {
      if (!left.delete(start)) continue
      const patch = [start]
      for (let k = 0; k < patch.length; k++)
        for (const d of [1, -1, 4096, -4096]) if (left.delete(patch[k] + d)) patch.push(patch[k] + d)
      if (patch.length < least) patch.forEach((k) => kept.delete(k))
    }
    // dots with a neighbour on every side: where there is enough of the shape left to draw lines on
    const heart = [...kept.keys()].filter((k) => [1, -1, 4096, -4096].every((d) => kept.has(k + d))).map((k) => kept.get(k))
    return { list: [...kept.values()], heart, size }
  }
  const dots = ({ path, list, size }) => {
    ctx.save()
    ctx.clip(path)
    ctx.beginPath()
    for (const [x, y] of list) {
      ctx.moveTo(x + size, y)
      ctx.arc(x, y, size, 0, TAU)
    }
    ctx.fill()
    ctx.restore()
  }

  return {
    solid: (path) => solids.push({ path }),
    // "where" keeps a line to the places that were printed with dots
    line: (path, width, where) => solids.push({ path, width, where }),
    hole: (path) => solids.push({ path, hole: true }),
    // x, y and r are a circle round the shape: where to look for dots
    screen: (path, x, y, r, cover) => {
      // measured in the sheet's own pixels, whatever the canvas is scaled to
      ctx.save()
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.lineWidth = g.pitch * 0.8
      const { list, heart, size } = lay(x, y, r, cover, path, ink !== g.nameInk)
      ctx.restore()
      screens.push({ path, list, size })
      return heart
    },
    print() {
      ctx.save()
      ctx.beginPath()
      ctx.rect(-g.bleed, -g.bleed, g.W + g.bleed * 2, g.H + g.bleed * 2)
      ctx.clip()
      screens.forEach(dots)
      for (const o of solids) {
        ctx.globalCompositeOperation = o.hole ? 'destination-out' : 'source-over'
        ctx.save()
        if (o.where) ctx.clip(o.where)
        ctx.lineWidth = o.width || 1
        if (o.width) ctx.stroke(o.path)
        else ctx.fill(o.path)
        ctx.restore()
      }
      ctx.globalCompositeOperation = 'source-over'
      for (const v of avoid(ink === g.nameInk)) ctx.clearRect(v.x, v.y, v.w, v.h)
      ctx.restore()

      // the colour bar and the registration crosses are on every plate, in the same place: they show how far off it is
      if (g.bar) {
        const all = [['blue'], ['blue', 'red'], ['red'], ['red', 'green'], ['green'], ['green', 'blue'], g.inks]
        const mixes = all.filter((m, i) => m.every((k) => g.inks.includes(k)) && all.findIndex((o) => [...o].sort().join() === [...m].sort().join()) === i)
        const step = g.bar.w / (mixes.length + 1)
        const box = (i) => ctx.fillRect(g.bar.x + i * step, g.bar.y, step, g.bar.h)
        mixes.forEach((m, i) => m.includes(ink) && box(i))
        const size = Math.min(step, 32) / 6
        g.inks.forEach((k, row) => {
          if (k !== ink) return
          ctx.beginPath()
          for (let a = 0; a < 3; a++)
            for (let b = 0; b < Math.max(1, Math.floor(g.bar.h / size / 2 / g.inks.length)); b++)
              ctx.rect(g.bar.x + mixes.length * step + size * (a * 2 + 0.5), g.bar.y + (g.bar.h / g.inks.length) * row + size * (b * 2 + 0.5), size, size)
          ctx.fill()
        })
      }
      ctx.lineWidth = 1.25
      const c = g.cross
      for (const [x, y] of g.crosses) {
        ctx.beginPath()
        ctx.moveTo(x - c, y)
        ctx.lineTo(x + c, y)
        ctx.moveTo(x, y - c)
        ctx.lineTo(x, y + c)
        ctx.moveTo(x + c * 0.55, y)
        ctx.arc(x, y, c * 0.55, 0, TAU)
        ctx.stroke()
      }

      // uncoated paper does not take a solid evenly
      const speck = random(seed)
      const tile = document.createElement('canvas')
      const T = 256
      tile.width = tile.height = T
      const tc = tile.getContext('2d')
      for (let i = 0; i < 620; i++) {
        const q = speck()
        tc.globalAlpha = q < 0.6 ? 0.55 : 0.95
        tc.beginPath()
        tc.arc(speck() * T, speck() * T, q < 0.75 ? 0.6 : q < 0.96 ? 0.95 : 1.6, 0, TAU)
        tc.fill()
      }
      ctx.save()
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = ctx.createPattern(tile, 'repeat')
      ctx.fillRect(-g.m, -g.m, g.W + g.m * 2, g.H + g.m * 2)
      ctx.restore()
    },
  }
}

export function drawPlates(contexts, geometry, colors, name) {
  const g = { ...geometry, bleed: Math.min(12, geometry.m * 0.4), nameInk: 'blue' }
  // the picture is composed left to right; for right-to-left scripts the whole sheet is turned over
  if (g.rtl) {
    const flip = (r) => ({ ...r, x: g.W - r.x - r.w })
    g.voids = g.voids.map(flip)
    g.name = g.name.map(flip)
    if (g.band) g.band = flip(g.band)
    if (g.bar) g.bar = flip(g.bar)
  }
  const pad = (n) => (r) => ({ x: r.x - n, y: r.y - n, w: r.w + n * 2, h: r.h + n * 2 })
  // a long name is set too small to be read over dots: then its place is kept clear like any other word's
  if (g.nameSize < 64) {
    g.voids = [...g.voids, ...g.name]
    g.name = []
  }
  g.voids = g.voids.map(pad(g.wide ? 8 : 6))
  g.name = g.name.map(pad(g.wide ? 8 : 5))

  const P = {}
  for (const ink of g.inks) {
    const ctx = contexts[ink]
    if (!ctx) continue
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    ctx.setTransform(g.rtl ? -g.scale : g.scale, 0, 0, g.scale, (g.rtl ? g.W + g.m : g.m) * g.scale, g.m * g.scale)
    ctx.fillStyle = ctx.strokeStyle = colors[ink]
    ctx.lineCap = ctx.lineJoin = 'round'
    P[ink] = plate(ctx, g, ink, seedOf(name + ink))
  }
  // with a plate missing its shapes go on to another one, so a two-colour print still has the whole plant
  const pick = (...order) => P[order.find((k) => P[k])]
  const flower = pick('red', 'green', 'blue')
  const green = pick('green', 'blue')
  const key = pick('blue')
  const fruit = pick('red', 'blue')
  const shader = fruit === key ? P.green : key // what the shaded side of a fruit is printed in
  const alike = flower === green
  const veins = P.green ? key : pick('red', 'blue')

  const near = (v, x, y) => x > v.x && x < v.x + v.w && y > v.y && y < v.y + v.h
  const { W, H, y1 } = g
  const u = g.wide ? W : W * 1.75 // the size things are drawn to

  // the flower, behind the name
  let fx = W * (g.wide ? 0.79 : 0.81)
  let fy = g.wide ? Math.min(y1 * 0.33, W * 0.24) : g.headless ? W * 0.02 : W * 0.215
  const fr = u * 0.27
  const eye = fr * 0.25
  // its eye is on the name's own plate, so it looks for the nearest place where no letter cuts into it
  const words = [...g.name, ...g.voids]
  const clash = (x, y) => words.some((v) => Math.hypot(Math.max(v.x - x, 0, x - v.x - v.w), Math.max(v.y - y, 0, y - v.y - v.h)) < eye * 1.12)
  if (clash(fx, fy)) {
    const places = []
    for (let x = W * 0.62; x <= W - eye * 1.1; x += W * 0.02) for (let y = eye * 0.7; y <= Math.max(fy * 1.25, y1 * 0.62); y += W * 0.015) if (!clash(x, y)) places.push([x, y])
    const far = ([x, y]) => Math.hypot(x - fx, y - fy)
    if (places.length) [fx, fy] = places.reduce((a, b) => (far(b) < far(a) ? b : a))
  }
  const bloom = petals(fx, fy, fr, 11, 0.2)
  flower.screen(bloom, fx, fy, fr, 0.5)
  if (!clash(fx, fy)) {
    flower.hole(disc(fx, fy, eye * 1.12))
    key.solid(disc(fx, fy, eye * 1.12))
    key.hole(disc(fx, fy, eye * 0.62))
    flower.solid(disc(fx, fy, eye * 0.62))
  }
  if (flower !== key) {
    const rays = new Path2D()
    for (let i = 0; i < 11; i++) {
      const t = 0.2 + (i / 11) * TAU
      if ([0.36, 0.48, 0.6, 0.72].some((k) => words.some((v) => near(v, ...at(fx, fy, t, fr * k, 0))))) continue
      rays.moveTo(...at(fx, fy, t, fr * 0.36, 0))
      rays.lineTo(...at(fx, fy, t, fr * 0.72, 0))
    }
    key.line(rays, u * 0.0035)
  }

  // the stem: from under the flower to the space between the columns (the edge of the sheet on a phone), then down to the pot
  const sx = g.stem
  const sway = g.wide ? 7 : 4
  const stemAt = (y) => sx + Math.sin(y / 130) * sway
  const potTop = g.band ? g.band.y + g.band.h * 0.38 : H - 40
  const potX = g.band ? (g.wide ? sx : W - u * 0.115) : sx
  const stem = new Path2D()
  const join = g.wide ? y1 + 26 : Math.min(y1, fy + fr * 1.35)
  if (g.headless) stem.moveTo(stemAt(join), -40)
  else stem.moveTo(fx, fy + fr * 0.4)
  if (g.headless) stem.lineTo(stemAt(join), join)
  else if (g.wide) stem.bezierCurveTo(W * 0.835, y1 * 0.8, sx + 4, y1 * 0.8, stemAt(join), join)
  else stem.bezierCurveTo(fx + 4, fy + fr * 0.8, stemAt(join), fy + fr * 0.7, stemAt(join), join)
  let low = join
  for (; low < potTop - 120; low += 20) stem.lineTo(stemAt(low), low)
  stem.bezierCurveTo(stemAt(low), low + 60, potX, potTop - 70, potX, potTop + 8)
  green.line(stem, Math.max(7, u * 0.011))

  const drawLeaf = (x, y, turn, length, width, strong = 0.56, weak = 0.3) => {
    const l = leaf(x, y, turn, length, width, Math.cos(turn) > 0 ? 0.1 : -0.1)
    const [mx, my] = at(x, y, turn, length / 2, 0)
    const top = Math.cos(turn) > 0 ? [strong, weak] : [weak, strong]
    const reach = length * 0.56 + width * 0.3
    const where = new Path2D()
    const c = g.pitch * 2.6
    for (const [px, py] of [...green.screen(l.up, mx, my, reach, top[0]), ...green.screen(l.down, mx, my, reach, top[1])]) where.rect(px - c / 2, py - c / 2, c, c)
    veins.line(l.lines, Math.max(1.6, u * 0.0026), where)
  }
  const drawFruit = (x, y, r, fromX, fromY) => {
    // the stalk runs to the stem only where no words cut it
    const curve = (t) => [(1 - t) ** 2 * fromX + 2 * t * (1 - t) * ((fromX + x) / 2) + t * t * x, (1 - t) ** 2 * fromY + 2 * t * (1 - t) * (fromY - r * 0.6) + t * t * (y - r * 0.9)]
    const whole = g.wide && Array.from({ length: 24 }, (_, i) => curve(i / 23)).every(([px, py]) => !g.voids.some((v) => near(v, px, py)))
    let stalkless = false
    const stalk = new Path2D()
    if (whole) {
      stalk.moveTo(fromX, fromY)
      stalk.quadraticCurveTo((fromX + x) / 2, fromY - r * 0.6, x, y - r * 0.9)
    } else {
      const end = x + (fromX < x ? -r : r) * 0.24
      stalkless = g.voids.some((v) => v.x < Math.max(x, end) + 5 && v.x + v.w > Math.min(x, end) - 5 && v.y < y - r * 0.8 && v.y + v.h > y - r * 1.24 - 5)
      stalk.moveTo(x, y - r * 0.86)
      stalk.quadraticCurveTo(x, y - r * 1.12, x + (fromX < x ? -r : r) * 0.24, y - r * 1.24)
    }
    if (!stalkless) green.line(stalk, Math.max(3, u * 0.005))
    fruit.screen(disc(x, y, r), x, y, r, 0.58)
    // its shaded side is on another plate
    if (shader) {
      const shade = new Path2D()
      shade.arc(x, y, r, -0.5, Math.PI * 0.86)
      shade.quadraticCurveTo(x + r * 0.42, y + r * 0.42, x + r * Math.cos(-0.5), y + r * Math.sin(-0.5))
      shader.screen(shade, x, y, r, 0.34)
    }
  }

  // how much of a shape would be left once the words are cleared, from 0 to 1
  const open = (points) => {
    const free = points.filter(([x, y]) => x > -g.bleed && x < W + g.bleed && !g.voids.some((v) => near(v, x, y)))
    return free.length / points.length
  }
  const spotsOnLeaf = (x, y, turn, length, width) =>
    [0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.88].flatMap((k) => [-0.3, 0, 0.3].map((v) => at(x, y, turn, length * k, width * v * Math.sin(k * Math.PI) * 1.2)))
  const spotsOnDisc = (x, y, r) => [[x, y], ...[0.5, 0.9].flatMap((k) => Array.from({ length: 8 }, (_, i) => at(x, y, (i / 8) * TAU, r * k, 0)))]

  if (g.wide) {
    // two leaves in the head of the sheet, one of them passing behind the name
    if (!alike && green !== key) drawLeaf(W * 0.795, y1 * 0.64, -2.72, W * 0.5, W * 0.19, 0.5, 0.28)
    if (!alike) drawLeaf(W * 0.785, y1 * 0.74, 0.12, W * 0.33, W * 0.17)
    // then one storey after another down the columns, each thing where the words leave it the most room
    const top = y1 + 70
    const floor = potTop - 50
    const n = Math.max(1, Math.round((floor - top) / (W * 0.62)))
    const step = (floor - top) / n
    const angle = (side, t) => (side > 0 ? -t : Math.PI + t)
    const SIZES = [
      [0.56, 0.21, 0.42],
      [0.44, 0.18, 0.36],
      [0.32, 0.14, 0.26],
    ]
    const taken = alike ? [] : [{ side: 1, y: y1 * 0.74 + W * 0.12 }] // the leaf at the head of the sheet
    const fruits = []
    const bestLeaf = (from, to, side) => {
      let best = null
      SIZES.forEach(([l, w, t], size) => {
        for (let y = from; y <= to; y += 18) {
          if (taken.some((o) => o.side === side && Math.abs(o.y - y) < W * 0.3)) continue
          const free = open(spotsOnLeaf(stemAt(y), y, angle(side, t), l * W, w * W))
          const score = free - size * 0.1
          if (!best || score > best.score) best = { y, side, free, score, l: l * W, w: w * W, t: angle(side, t) }
        }
      })
      return best
    }
    let before = 1
    for (let i = 0; i < n; i++) {
      const from = top + step * i + 60
      const to = top + step * (i + 1) - 10
      const pair = [bestLeaf(from, to, -before), bestLeaf(from, to, before)].filter(Boolean)
      if (pair[1] && pair[0].score + 0.12 < pair[1].score) pair.reverse()
      pair.forEach((b, k) => {
        if (b.free < (k ? 0.72 : 0.5)) return
        if (!k) before = b.side
        taken.push(b)
        drawLeaf(stemAt(b.y), b.y, b.t, b.l, b.w, k ? 0.44 : 0.56, k ? 0.26 : 0.3)
      })
      // and a fruit on either side, if there is a place for it
      for (const side of [-1, 1]) {
        let best = null
        for (const r of [0.105, 0.075])
          for (let y = from; y <= to; y += 18)
            for (const x of [0.2, 0.27, 0.34, 0.4]) {
              if (fruits.some((f) => Math.hypot(f.y - y, f.x - W / 2 - side * x * W) < W * 0.36)) continue
              const free = open(spotsOnDisc(W / 2 + side * x * W, y, r * W)) - (0.105 - r) * 4 - Math.abs(x - 0.3) * 0.4
              if (!best || free > best.free) best = { free, x: W / 2 + side * x * W, y, r: r * W }
            }
        if (!best || best.free < 0.8) continue
        fruits.push(best)
        drawFruit(best.x, best.y, best.r, stemAt(best.y - best.r * 1.3), best.y - best.r * 1.3)
      }
    }
  } else {
    // on one column the plant shows itself in the gaps between the parts
    g.gaps
      .filter((y) => !g.band || y < g.band.y - 20)
      .forEach((gap, i) => {
        let best = null
        const l = W * (i % 2 ? 0.62 : 0.78)
        const w = W * (i % 2 ? 0.27 : 0.24)
        for (let y = gap - 30; y <= gap + 70; y += 6)
          for (const t of [0.06, 0.16, 0.26]) {
            const free = open(spotsOnLeaf(stemAt(y), y, Math.PI + t, l, w))
            if (!best || free > best.free) best = { y, t, free }
          }
        if (best.free > 0.5) drawLeaf(stemAt(best.y), best.y, Math.PI + best.t, l, w)
        let spot = null
        for (const r of [0.12, 0.085])
          for (let y = gap - 40; y <= gap + 50; y += 6)
            for (const x of [0.16, 0.25, 0.36, 0.62, 0.72]) {
              const free = open(spotsOnDisc(x * W, y, r * W)) - (0.12 - r) * 2.4 - Math.abs(x - (i % 2 ? 0.62 : 0.2)) * 0.3
              if (!spot || free > spot.free) spot = { x: x * W, y, r: r * W, free }
            }
        if (spot.free > 0.84) drawFruit(spot.x, spot.y, spot.r, spot.x + spot.r * 0.5, 0)
      })
  }

  // the pot, with a stripe left open on its own plate and filled by the next
  if (g.band) {
    const w = u * 0.105
    const base = g.band.y + g.band.h - (g.wide ? 16 : 10)
    const h = base - potTop
    const body = (from, to) => {
      const p = new Path2D()
      const side = (t) => w * (0.92 - 0.27 * t)
      p.moveTo(potX - side(from), potTop + h * from)
      p.lineTo(potX + side(from), potTop + h * from)
      p.lineTo(potX + side(to), potTop + h * to)
      p.lineTo(potX - side(to), potTop + h * to)
      p.closePath()
      return p
    }
    const rim = new Path2D()
    rim.rect(potX - w * 1.06, potTop, w * 2.12, h * 0.2)
    const shadow = new Path2D()
    shadow.ellipse(potX + (g.wide ? w * 1.2 : -w * 0.9), base, w * 2.6, h * 0.12, 0, 0, TAU)
    key.screen(shadow, potX, base, w * 4.4, 0.4)
    key.solid(body(0.24, 1))
    key.solid(rim)
    if (flower !== key) {
      key.hole(body(0.5, 0.74))
      flower.solid(body(0.5, 0.74))
    }
    // two fruits that have dropped, and a leaf
    const r = u * 0.045
    const rest = g.wide ? [potX - W * 0.27, potX - W * 0.36, potX + W * 0.3] : [W * 0.16, W * 0.36]
    rest.forEach((x, i) => {
      const y = base - r * (i === 1 ? 0.86 : 1)
      const k = r * (i === 1 ? 0.86 : 1)
      fruit.screen(disc(x, y, k), x, y, k, 0.62)
      if (!shader) return
      const shade = new Path2D()
      shade.arc(x, y, k, -0.4, Math.PI * 0.9)
      shade.quadraticCurveTo(x + k * 0.4, y + k * 0.4, x + k * Math.cos(-0.4), y + k * Math.sin(-0.4))
      shader.screen(shade, x, y, k, 0.4)
    })
    if (g.wide) drawLeaf(potX + W * 0.2, base - 4, -0.08, W * 0.24, W * 0.09)
  }

  for (const ink of g.inks) P[ink]?.print()
}
