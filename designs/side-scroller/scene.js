// Draws the band: five layers of cut paper, each sliding at its own speed.
// Scenery is painted once into strips and then only moved; the things that change are drawn over them.
import * as art from './art'
import { Pen, between, blob, box, clamp, curve, dark, disc, light, lines, mix, pick, poly, press, seeded, smooth } from './paper'

export const SPEED = { hills: 0.1, town: 0.5, ground: 1, grass: 1.5 }
const STRIP = 512 // units per strip
const MOST = 34 // strips kept in memory

// The day passes along the walk: sky, hills and the mat around the band
const DAY = [
  [0, '#bfe3f2', '#8fb7c9', '#f1f6f4'],
  [0.3, '#c9ead6', '#86b3a2', '#f2f7ec'],
  [0.55, '#f8e8b6', '#cdb277', '#fbf6e5'],
  [0.8, '#f9cda9', '#cd917d', '#fcf1e8'],
  [1, '#d0bada', '#8480ab', '#f4eff6'],
]
export function hour(t, colors) {
  const first = [0, colors.sky, colors.hills, colors.sky.toLowerCase() === DAY[0][1] ? DAY[0][3] : light(colors.sky, 0.82)]
  const day = [first, ...DAY.slice(1)]
  const i = Math.max(1, day.findIndex(([at]) => at >= t))
  const k = clamp((t - day[i - 1][0]) / (day[i][0] - day[i - 1][0]), 0, 1)
  return { sky: mix(day[i - 1][1], day[i][1], k), hills: mix(day[i - 1][2], day[i][2], k), mat: mix(day[i - 1][3], day[i][3], k) }
}

export function makeScene({ walk, colors, face, reduced }) {
  let W, H, S, deep, world
  let strips = new Map()
  let sprites = new Map()
  let sheets = new Map()
  let things
  const rtl = walk.dir === 'rtl'
  const k = reduced ? { hills: 1, town: 1, ground: 1, grass: 1 } : SPEED
  const lit = (t) => clamp((t - 0.55) * 2, 0, 0.85)

  // where something beside the walker at x belongs on a layer that moves at speed v
  const onto = (v, x) => v * (x - W * 0.4) + W * 0.4

  function resize({ width, height, scale, depth, layout }) {
    W = width
    H = height
    S = scale
    deep = depth
    world = layout
    strips = new Map()
    sprites = new Map()
    sheets = new Map()
    things = { town: town(), ground: beside(), grass: near() }
  }

  // ---- what stands on each layer: [from, to, draw]

  function town() {
    const out = []
    const put = (x, w, draw) => out.push([x - w / 2 - 30, x + w / 2 + 30, draw])
    const n = world.stages.length
    world.stages.forEach((s, i) => {
      const st = walk.stages[i]
      const r = seeded(st.title + i)
      const haze = colors.hills
      const glow = lit(st.t)
      const green = () => mix(pick(r, ['#6f9a5c', '#86aa62', '#5f8d63', '#94a85c']), haze, 0.28)
      let a = i ? onto(k.town, s.x0) : -80
      const b = i < n - 1 ? onto(k.town, s.x1) : onto(k.town, s.x1) + W * 0.7
      const tree = (x, h) => {
        const [tall, c, seed] = [r() < 0.35, green(), r()]
        put(x, h, (P) => (tall ? art.poplar(P, x, 0, h * 1.15, c) : art.roundTree(P, x, 0, h, c, seeded(seed))))
      }
      if (st.kind === 'street') {
        a += 14
        while (a < b - 60) {
          if (r() < 0.16) {
            tree(a + 26, between(r, 90, 130))
            a += 54
            continue
          }
          const w = Math.min(b - a, between(r, 84, 136))
          const [h, seed, x] = [between(r, 84, 168), r(), a + w / 2]
          put(x, w, (P) => art.house(P, x, 0, w - 3, h, seeded(seed), haze, glow))
          a += w
        }
        return
      }
      if (st.kind === 'yard') {
        let turn = 0
        while (a < b - 110) {
          const what = turn++ % 3
          const seed = r()
          if (what === 0) {
            const w = Math.min(330, b - a - 16)
            const x = a + w / 2 + 8
            put(x, w, (P) => art.workshops(P, x, 0, w, seeded(seed), haze, glow))
            a += w + 26
          } else if (what === 1) {
            const x = a + 84
            put(x, 170, (P) => art.crane(P, x, 0, 158, haze))
            a += 176
          } else {
            tree(a + 34, between(r, 86, 120))
            tree(a + 84, between(r, 70, 100))
            a += 128
          }
        }
        return
      }
      // open country: trees in small groups, a cottage here and there, a mill on the early roads
      if (st.kind === 'lane') {
        const x = (a + b) / 2
        put(x, 210, (P) => art.windmill(P, x, 0, 178, haze))
      }
      let since = 0
      for (a += 20; a < b; a += between(r, 34, 86)) {
        if (st.kind === 'lane' && Math.abs(a - onto(k.town, (s.x0 + s.x1) / 2)) < 90) continue
        if (++since > 4 && r() < 0.6) {
          since = 0
          const [x, w, seed] = [a + 50, between(r, 88, 116), r()]
          put(x, w * 1.2, (P) => art.cottage(P, x, 0, w, seeded(seed), haze, glow))
          a += 110
        } else tree(a, between(r, 58, 128))
      }
    })
    return out
  }

  function beside() {
    const out = []
    const put = (x, w, draw) => out.push([x - w / 2 - 30, x + w / 2 + 30, draw])
    const taken = world.stopX.map((x, i) => [x, walk.stops[i].kind === 'crate' ? 84 : walk.stops[i].kind === 'start' ? 0 : 40])
    world.parcelX.forEach((x) => taken.push([x, 14]))
    world.stages.forEach((s, i) => {
      const st = walk.stages[i]
      const r = seeded('beside' + st.title + i)
      const y = (x) => -world.rise(x) - 2
      if (st.kind === 'school') {
        const x = s.x1 - 392
        taken.push([x, 170])
        put(x, 330, (P) => art.school(P, x, y(x), lit(st.t), colors.coat))
      }
      if (st.kind === 'home') taken.push([world.arch, world.half + 40])
      if (st.kind === 'post') taken.push([world.stopX[s.first], 50])
      const kinds = {
        home: ['bush', 'flowers', 'tree', 'flowers', 'fence'],
        school: ['tree', 'flowers', 'bench', 'bush'],
        street: ['lamp', 'planter', 'lamp', 'bench', 'lamp', 'tree'],
        lane: ['milestone', 'bush', 'flowers', 'fence', 'tree'],
        yard: ['timber', 'trestle', 'bush'],
        post: ['flowers', 'lamp', 'bush', 'bench'],
      }[st.kind]
      const wide = { bush: 40, flowers: 24, tree: 58, fence: 62, bench: 38, lamp: 16, planter: 30, milestone: 20, timber: 38, trestle: 46 }
      let n = Math.floor(r() * kinds.length)
      for (let x = s.x0 + 46; x < Math.min(s.x1, world.end - 170) - 30; x += 22) {
        const what = kinds[n % kinds.length]
        const w = wide[what]
        if (taken.some(([t, d]) => Math.abs(t - x) < d + w)) continue
        const seed = r()
        const g = y(x)
        const color = pick(r, ['#5f8d52', '#6f9a5c', '#4f7d49'])
        put(x, w * 2 + 20, (P) => {
          const q = seeded(seed)
          if (what === 'bush') art.bush(P, x, g + 3, 74, color, q)
          if (what === 'flowers') for (const d of [-16, -5, 7, 17]) art.flower(P, x + d, g + 2, between(q, 14, 28), pick(q, ['#fbf3e2', '#f2c14e', '#dda9b8', '#fbf3e2']), q)
          if (what === 'tree') art.roundTree(P, x, g + 2, between(q, 104, 132), color, q)
          if (what === 'fence') art.fence(P, x, g + 1, 118)
          if (what === 'bench') art.bench(P, x, g + 1)
          if (what === 'lamp') art.lamp(P, x, g + 1, st.t > 0.55)
          if (what === 'planter') art.planter(P, x, g + 1, q)
          if (what === 'milestone') art.milestone(P, x, g)
          if (what === 'timber') art.timber(P, x, g + 1, q)
          if (what === 'trestle') art.trestle(P, x, g + 1)
        })
        taken.push([x, w])
        n++
        x += what === 'lamp' ? 60 : 36
      }
    })
    if (walk.stages[walk.stages.length - 1].kind !== 'post') {
      const x = world.end - 96
      put(x + 40, 300, (P) => art.gate(P, x, -world.rise(x), seeded('gate')))
    }
    return out
  }

  function near() {
    const out = []
    const r = seeded('near')
    const to = k.grass * (world.end - W) + W + 60
    for (let x = -20; x < to; x += between(r, 90, 250)) {
      const [h, c, seed, bloom] = [between(r, 0.5, 1) * deep * 0.98, pick(r, ['#33593c', '#3d6844', '#2e5140']), r(), r() < 0.25]
      const at = x
      out.push([at - h, at + h, (P) => {
        const q = seeded(seed)
        if (bloom) for (const d of [-14, 12]) art.flower(P, at + d, deep + 4, h * between(q, 0.9, 1.15), '#e9dfc4', q)
        art.tuft(P, at, deep + 6, h, c, q, 1.2)
      }])
    }
    return out
  }

  // ---- strips

  const canvas = (w, h) => {
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.ceil(w))
    c.height = Math.max(1, Math.ceil(h))
    return c
  }

  function strip(layer, i, paint) {
    const key = layer + i
    let c = strips.get(key)
    if (c) {
      strips.delete(key)
      strips.set(key, c)
      return c
    }
    const px = Math.round(STRIP * S)
    c = canvas(px, H * S)
    const g = c.getContext('2d')
    const a = (i * px) / S
    g.setTransform(S, 0, 0, S, -i * px, (H - deep) * S)
    paint(new Pen(g, S), a, a + px / S)
    press(g)
    strips.set(key, c)
    if (strips.size > MOST) strips.delete(strips.keys().next().value)
    return c
  }

  function lay(g, layer, offset, paint) {
    const px = Math.round(STRIP * S)
    const off = Math.round(offset * S)
    for (let i = Math.floor(off / px); i * px - off < W * S; i++) g.drawImage(strip(layer, i, paint), i * px - off, 0)
  }

  const all = (list) => (P, a, b) => list.forEach(([x0, x1, draw]) => x1 > a && x0 < b && draw(P))

  const ridge = (x, seed, base, tall) => -(base + tall * (0.5 + 0.28 * Math.sin(x / 171 + seed) + 0.22 * Math.sin(x / 67 + seed * 2.3)))
  function hills(color, sky) {
    return (P, a, b) => {
      const sheet = (at, step, cut) => {
        const pts = [[a - 200, 200]]
        for (let x = Math.floor((a - 160) / step) * step; x <= b + 160; x += step) pts.push([x, at(x)])
        pts.push([b + 200, 200])
        return cut ? poly(pts) : curve(pts)
      }
      P.cut(sheet((x) => ridge(x, 1.2, 104, 92), 64, true), mix(color, sky, 0.55), 1.4)
      const mid = (x) => ridge(x, 4.1, 66, 80)
      P.cut(sheet(mid, 26), mix(color, sky, 0.12), 1.8)
      // a row of far trees along the nearer ridge
      for (let i = Math.floor((a - 40) / 23); i * 23 < b + 40; i++) {
        const r = seeded('far' + i)
        if (r() < 0.45) continue
        const x = i * 23 + r() * 14
        const h = between(r, 11, 24)
        const y = mid(x) + 7
        P.cut(poly([[x - h * 0.32, y], [x, y - h], [x + h * 0.32, y]]), dark(color, 0.13), 0.4, 0.2)
      }
      P.cut(sheet((x) => ridge(x, 7.7, 26, 50), 30), mix(color, colors.grass, 0.3), 1.5)
    }
  }

  function street(P, a, b) {
    all(things.town)(P, a, b)
    // the hedge they stand behind
    const pts = [[a - 90, 60]]
    const [from, to] = [Math.floor((a - 60) / 22), Math.ceil((b + 60) / 22)]
    for (let i = from; i <= to; i++) pts.push([i * 22, -13 - seeded('hedge' + i)() * 11])
    pts.push([b + 90, 60])
    P.cut(curve(pts), mix(colors.grass, colors.hills, 0.42), 1.1)
  }

  const PAVING = { street: '#d9d5c6', yard: '#e0c193', school: '#ecd9ae', home: '#ecd3a2', lane: '#e6cb98', post: '#ecd3a2' }
  function ground(P, a, b) {
    const { rise } = world
    const step = 16
    const from = Math.floor((a - 48) / step) * step
    const edge = (top, wob = 0, seed = '') => {
      const pts = []
      for (let x = from; x <= b + 48; x += step) pts.push([x, top - rise(x) + (wob ? (seeded(seed + x)() - 0.5) * wob : 0)])
      return pts
    }
    const sheet = (pts, low = deep + 40) => poly([...pts, [b + 48, low], [from, low]])
    const under = deep - 4
    P.cut(sheet(edge(-9, 5, 'bank')), light(colors.grass, 0.16), 1.6)
    for (let i = Math.floor((a - 30) / 34); i * 34 < b + 30; i++) {
      const r = seeded('bank' + i)
      if (r() < 0.6) art.tuft(P, i * 34 + r() * 20, -rise(i * 34) - 4, between(r, 9, 18), pick(r, [colors.grass, light(colors.grass, 0.1)]), r, 0.3)
    }
    all(things.ground)(P, a, b)
    // the path: one sheet per stage, laid end to end
    world.stages.forEach((s, i) => {
      if (s.x1 < a - 20 || s.x0 > b + 20) return
      const kind = walk.stages[i].kind
      const [x0, x1] = [Math.max(s.x0 - 3, from), Math.min(s.x1 + 3, b + 48)]
      const top = []
      for (let x = x0; x < x1; x += step) top.push([x, -3 - rise(x)])
      top.push([x1, -3 - rise(x1)])
      const path = poly([...top, [x1, 30 - rise(x1)], ...top.map(([x]) => [x, 30 - rise(x)]).reverse()])
      P.cut(path, PAVING[kind], 0.8, 0.7)
      const gap = kind === 'street' ? 38 : kind === 'yard' ? 74 : 0
      if (gap) {
        for (let x = Math.ceil((x0 + 4) / gap) * gap; x < x1 - 4; x += gap) P.line([[x + 2, -1], [x - 5, 16]], 'rgba(70,60,44,.28)', 1.4)
        if (kind === 'street') P.line([[x0 + 3, 5.5], [x1 - 3, 5.5]], 'rgba(70,60,44,.18)', 1.1)
      } else
        for (let x = Math.ceil(x0 / 31) * 31; x < x1; x += 31) {
          const r = seeded('grit' + x)
          P.c.fillStyle = 'rgba(120,84,44,.26)'
          P.c.fill(disc(x + r() * 20, 1 + r() * 11 - rise(x), 1.2 + r() * 1.6, 1 + r()))
        }
    })
    // the near verge hangs over the earth in a cut fringe
    const lip = edge(14, 2, 'lip')
    const fringe = []
    for (let x = b + 48; x >= from; x -= 8) fringe.push([x, (Math.round(x / 8) % 2 ? 29 : 39 + seeded('f' + Math.round(x / 8))() * 6) - rise(x)])
    P.cut(sheet(edge(24)), colors.earth, 0)
    // layers of soil, with stones
    P.cut(sheet(edge(Math.min(56, under * 0.62), 9, 'soil')), dark(colors.earth, 0.16), 1)
    if (deep > 80) P.cut(sheet(edge(82, 8, 'deep').map(([x, y]) => [x, y + rise(x) * 0.6])), dark(colors.earth, 0.32), 1)
    for (let i = Math.floor((a - 20) / 47); i * 47 < b + 20; i++) {
      const r = seeded('stone' + i)
      if (r() < 0.35) continue
      const x = i * 47 + r() * 30
      P.cut(blob(r, x, between(r, 46, deep - 6) - rise(x), between(r, 3, 8), between(r, 2.5, 5), 7), pick(r, [light(colors.earth, 0.35), light(colors.earth, 0.5), '#b9ab92']), 0.4)
    }
    P.cut(poly([...lip, ...fringe]), colors.grass, 1.3, 0.3)
  }

  // ---- the sky: one sheet per stage, with the stage's name cut into it

  function skySheet(i) {
    if (sheets.has(i)) return sheets.get(i)
    const st = walk.stages[i]
    const c = canvas(W * S, H * S)
    const g = c.getContext('2d')
    g.setTransform(S, 0, 0, S, 0, 0)
    const P = new Pen(g, S)
    const { sky, hills: c0 } = hour(st.t, colors)
    const r = seeded('sky' + i)
    const across = W < 760 ? 0.7 : 1
    P.cut(box(-20, -20, W + 40, H + 40), sky, 0, 0)
    // the sun and its rings go down as the day goes on
    const [sx, sy] = [W * (0.87 - st.t * 0.12), 74 + st.t * 92]
    const sun = mix('#fff3c4', '#ffb07c', st.t)
    for (const [d, m] of [[150, 0.16], [104, 0.3], [64, 0.5]]) P.cut(disc(sx, sy, d * across), mix(sky, sun, m), 0.7, 0.2)
    P.cut(disc(sx, sy, 32 * across), light(sun, 0.25), 1)
    const cloud = (x, y, w) => {
      // a flat base and four snips of the scissors
      const p = new Path2D()
      let at = [x - w / 2, y]
      p.moveTo(...at)
      for (const [dx, dy, big] of [[-0.3, -0.13, 0.13], [0.02, -0.23, 0.2], [0.3, -0.12, 0.15], [0.5, 0, 0.12]]) {
        const to = [x + dx * w, y + dy * w]
        p.bezierCurveTo(at[0] - w * 0.02, at[1] - w * big, to[0] - w * 0.02, to[1] - w * big, ...to)
        at = to
      }
      p.closePath()
      P.cut(p, mix(sky, '#ffffff', 0.72), 1.3, 0.6)
    }
    const n = Math.max(2, Math.round(W / 330))
    for (let j = 0; j < n; j++) cloud((W * (j + 0.25 + r() * 0.5)) / n, i ? between(r, 134, 178) : between(r, 74, 150), between(r, 74, 148) * across)
    if (i) {
      const width = W * (world.narrow ? 0.9 : 0.72)
      const most = world.narrow ? 46 : 62
      const words = st.title
      g.font = `800 ${most}px ${face}`
      const size = clamp((most * width) / g.measureText(words).width, 26, most)
      g.font = `800 ${size}px ${face}`
      g.textAlign = 'center'
      g.textBaseline = 'alphabetic'
      g.direction = walk.dir
      const y = (world.narrow ? 42 : 66) + size * 0.2
      g.shadowColor = 'rgba(24,34,44,.24)'
      g.shadowBlur = 2.5 * S
      g.shadowOffsetY = 1.6 * S
      g.shadowOffsetX = S
      g.fillStyle = dark(c0, 0.5)
      g.save()
      // on a mirrored walk the sheet is mirrored too, so its words are turned back
      if (rtl) {
        g.translate(W, 0)
        g.scale(-1, 1)
      }
      const [row] = lines(g, words, width + 2, 1)
      g.fillText(row, W / 2, y)
      if (st.sub) {
        g.font = `700 ${world.narrow ? 24 : 25}px ${face}`
        g.shadowColor = 'transparent'
        g.fillText(st.sub, W / 2, y + (world.narrow ? 27 : 31))
      }
      g.restore()
    }
    press(g)
    sheets.set(i, c)
    if (sheets.size > 3) sheets.delete(sheets.keys().next().value)
    return c
  }

  // ---- small things drawn from kept pictures

  function sprite(g, key, x, y, w, up, down, draw, { flip = false, turn = 0, size = 1, alpha = 1 } = {}) {
    let c = sprites.get(key)
    if (!c) {
      c = canvas(w * S, (up + down) * S)
      const q = c.getContext('2d')
      q.setTransform(S, 0, 0, S, (w / 2) * S, up * S)
      draw(new Pen(q, S))
      press(q)
      sprites.set(key, c)
      if (sprites.size > 160) sprites.delete(sprites.keys().next().value)
    }
    g.save()
    g.globalAlpha = alpha
    g.translate(x * S, y * S)
    if (turn) g.rotate(turn)
    g.scale(flip ? -size : size, size)
    g.drawImage(c, (-w / 2) * S, -up * S)
    g.restore()
  }

  // ---- one frame

  function draw(g, now) {
    const { cam, x, jump, pose, frame, facing, time, wipe, stage, read, opened, found, flights } = now
    const base = H - deep
    const { rise, narrow } = world
    g.setTransform(1, 0, 0, 1, 0, 0)
    if (rtl) g.setTransform(-1, 0, 0, 1, Math.round(W * S), 0)

    const far = (i) => {
      const { sky, hills: c } = hour(walk.stages[i].t, colors)
      g.drawImage(skySheet(i), 0, 0)
      lay(g, `hills${walk.stages[i].t}:`, cam * k.hills, hills(c, sky))
    }
    if (wipe && wipe.t < 1) {
      // a new sheet of sky slides across; the ground takes no notice
      far(wipe.from)
      const e = wipe.t < 0.5 ? 4 * wipe.t ** 3 : 1 - (-2 * wipe.t + 2) ** 3 / 2
      const slant = 46
      const at = wipe.way > 0 ? W + slant - e * (W + slant * 2) : -slant + e * (W + slant * 2)
      const p = new Path2D()
      const [top, low] = [(at + slant * 0.6) * S, (at - slant * 0.6) * S]
      const side = wipe.way > 0 ? (W + 99) * S : -99 * S
      p.moveTo(top, -9)
      p.lineTo(side, -9)
      p.lineTo(side, H * S + 9)
      p.lineTo(low, H * S + 9)
      p.closePath()
      g.save()
      g.shadowColor = 'rgba(24,34,44,.5)'
      g.shadowBlur = 16 * S
      g.fillStyle = '#fffaf0'
      g.fill(p)
      g.restore()
      g.save()
      g.clip(p)
      g.translate((wipe.way > 0 ? 1 : -1) * 2.5 * S, 0)
      far(stage)
      g.restore()
    } else far(stage)

    lay(g, 'town', cam * k.town, street)
    lay(g, 'ground', cam, ground)

    const T = (wx) => wx - cam
    const seen = (wx, w) => T(wx) > -w && T(wx) < W + w
    walk.stops.forEach((s, i) => {
      const wx = world.stopX[i]
      if (s.kind === 'start' || !seen(wx, 160)) return
      const y = base - rise(wx) - 1
      const label = { narrow, face, rtl, coat: colors.coat, seed: s.plank + i }
      if (s.kind === 'sign') sprite(g, `sign${i}${read.has(i)}`, T(wx), y, 260, 190, 16, (P) => art.sign(P, s.plank, { ...label, read: read.has(i) }), { flip: rtl })
      if (s.kind === 'crate') {
        const up = read.has(i) ? clamp((time - (read.get(i) ?? 0)) / 420, 0, 1) : 0
        const spring = up && up < 1 ? 1 - Math.cos(up * 4.6) * (1 - up) : up
        const step = Math.round(clamp(spring, 0, 1.1) * 8) / 8
        sprite(g, `crate${i}:${step}`, T(wx), y, 260, 210, 16, (P) => art.crate(P, s.plank, { ...label, up: step }), { flip: rtl })
      }
      if (s.kind === 'post') sprite(g, `post${read.has(i)}`, T(wx), y, 160, 160, 14, (P) => art.postBox(P, 0, read.has(i), colors.coat, narrow))
    })

    // parcels hang from kites, out of the way of the path
    const big = narrow ? 1.25 : 1
    walk.parcels.forEach((p, i) => {
      const wx = world.parcelX[i]
      if (!seen(wx, 120)) return
      const gone = opened.has(p.id) ? (time - (opened.get(p.id) ?? 0)) / 1500 : 0
      if (gone >= 1) return
      const sway = reduced ? 0 : Math.sin(time / 1100 + i * 2) * 5
      const y = base - rise(wx)
      const [kx, ky] = [T(wx) + 24 + sway * 1.6 + gone * 190, Math.max(y - 212, narrow ? 92 : 124) - gone * 230]
      const [px, py] = [T(wx) + sway * 0.5, y - 124 + Math.abs(sway) * 0.3]
      g.save()
      g.scale(S, S)
      g.strokeStyle = 'rgba(50,44,38,.65)'
      g.lineWidth = 1.2
      g.beginPath()
      g.moveTo(kx, ky + 28)
      g.quadraticCurveTo(kx - 16, (ky + py) / 2 + 8, gone ? kx - 26 : px, gone ? ky + 96 : py - 14 * big)
      g.stroke()
      // the tail
      g.strokeStyle = '#fbe9bd'
      g.lineWidth = 2.4
      g.beginPath()
      g.moveTo(kx, ky + 30)
      g.bezierCurveTo(kx + 22 + sway, ky + 40, kx + 4, ky + 56 + sway, kx + 30, ky + 66)
      g.stroke()
      g.restore()
      sprite(g, `kite${i % 3}`, kx, ky, 80, 60, 60, (P) => art.kite(P, 1.05, ['#f2c14e', '#fffaf0', '#7fb0a0'][i % 3]), { turn: 0.24 + sway * 0.012 })
      if (!gone) sprite(g, 'parcel', px, py, 80, 40, 40, (P) => art.parcel(P, big), { turn: sway * 0.012 })
    })

    walk.badges.forEach((b, i) => {
      if (found.has(b.id)) return
      const wx = world.badgeX[i]
      if (seen(wx, 40)) sprite(g, `patch${i}`, T(wx), base - rise(wx) - 5 * big, 48, 24, 24, (P) => art.patch(P, b, 12.5 * big, face), { flip: rtl, turn: ((i % 5) - 2) * 0.1 })
    })

    const wy = base - rise(x) + 6 - jump
    // the walker's shadow stays on the path
    g.save()
    g.fillStyle = `rgba(24,34,44,${0.26 - jump * 0.0016})`
    g.fill(disc(T(x) * S, (base - rise(x) + 8) * S, (15 - jump * 0.05) * S, 2.8 * S))
    g.restore()
    sprite(g, pose + frame, T(x), wy, 90, 84, 14, (P) => art.walker(P, pose, frame, colors.coat), { flip: facing < 0 })

    // badges on their way into the satchel
    flights.forEach((f) => {
      const e = clamp((time - f.at) / 460, 0, 1)
      const i = f.index
      const y0 = base - rise(world.badgeX[i]) - 5
      const lift = Math.sin(e * Math.PI) * 74
      sprite(g, `patch${i}`, T(world.badgeX[i] + (x - 9 * facing - world.badgeX[i]) * e), y0 + (wy - 24 - y0) * e - lift, 48, 24, 24, (P) => art.patch(P, walk.badges[i], 12.5 * big, face), { flip: rtl, size: 1 + 0.35 * Math.sin(e * 3.14) - 0.5 * e, turn: e * 3 })
    })

    if (seen(world.arch, world.half + 90)) {
      const m = archAt()
      sprite(g, 'arch', T(world.arch), base, world.half * 2 + 160, H, 20, (P) => art.arch(P, world.half, 0, m.top, m.board, m.banner))
    }

    lay(g, 'grass', cam * k.grass, all(things.grass))
  }

  // the arch's board and banner, measured up from the ground, so the page can letter them
  const archAt = () => (world.narrow ? { top: -262, board: 84, banner: walk.banner ? 72 : 0 } : { top: -304, board: 104, banner: walk.banner ? 56 : 0 })

  return { resize, draw, archAt, drop: () => (strips = sprites = sheets = new Map()) }
}
