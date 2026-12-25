// The tank itself: who swims, where to, who comes when the glass is held, and who waits behind the rocks.
// index.jsx tells it what the visitor does and hears back when a creature has arrived.
import { crab, fish, plant, ray, starfish } from './paint'
import { blend, css, layout, paintBack, paintFront, rgb } from './scene'
import { clamp, dice, FISH, LEAVES, MARKINGS, mix, RAY_MARKS, RAYS } from './shapes'

const RING = 34
const SHORE = 16 // the water line, this far under the top of the glass

// picks a number from the word's own number, stepping past the ones already taken so that neighbours differ
function picker(size) {
  let used = new Set()
  return (seed) => {
    if (used.size >= size) used = new Set()
    let i = seed % size
    while (used.has(i)) i = (i + 1) % size
    used.add(i)
    return i
  }
}

export function createTank(canvas, m, { onOpen, onLost, onHover, onReady }) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const C = Object.fromEntries(Object.entries(m.colors).map(([k, v]) => [k, rgb(v)]))
  C.deepest = blend(C.deep, [0, 0, 0], 0.35)
  C.haze = blend(C.surface, C.deep, 0.62)
  const FISH_PAIRS = [
    [C.coral, C.placard], [rgb('#f6c65b'), C.ink], [C.placard, C.coral], [C.ink, rgb('#f6c65b')], [rgb('#f7b29b'), rgb('#8e2f3f')],
    [rgb('#ffdc8f'), rgb('#cf4f36')], [rgb('#d6eee0'), rgb('#1b5263')], [rgb('#d9482f'), rgb('#ffdc8f')], [rgb('#f6cdbf'), C.ink], [rgb('#8e2f3f'), rgb('#f7b29b')],
  ]
  const RAY_PAIRS = [[rgb('#173f4c'), rgb('#8fc6bd')], [rgb('#6b5746'), C.sand], [rgb('#36506e'), rgb('#cfe3ea')], [rgb('#4a3d59'), rgb('#dfbcc6')], [rgb('#27594b'), rgb('#cfe0a8')]]
  const PLANT_PAIRS = [[rgb('#1f7a5c'), rgb('#7cc08f')], [rgb('#9c4257'), rgb('#eb9a93')], [rgb('#4d8a3c'), rgb('#b9cf6a')], [rgb('#14606a'), rgb('#6cc0b0')], [rgb('#b8653a'), rgb('#f3bd7c')], [rgb('#2f6f49'), rgb('#a5c86a')]]
  const STAR_PAIRS = [[C.coral, C.placard], [rgb('#f6c65b'), rgb('#b8562f')], [rgb('#e79a8a'), rgb('#8e2f3f')], [rgb('#d9b7c6'), rgb('#7a3b5c')]]

  const of = (k) => m.kinds.find((x) => x.id === k)?.items || []
  const jobs = of('work'), things = of('projects'), skills = of('skills'), schools = of('education'), post = of('contact')
  const pick = { fish: picker(FISH.length), fishPair: picker(FISH_PAIRS.length), ray: picker(RAYS.length), rayPair: picker(RAY_PAIRS.length), leaf: picker(LEAVES.length), leafPair: picker(PLANT_PAIRS.length), star: picker(STAR_PAIRS.length) }
  const swimmer = (item, isRay) => {
    const roll = dice(item.seed)
    return {
      item, isRay, x: 0, y: 0, vx: 0, vy: 0, face: 1, pitch: 0, phase: roll() * 6, z: 0.5, home: isRay ? 0.42 : 0.62 + roll() * 0.2,
      pace: 0.88 + roll() * 0.24, wob: [roll() * 6, roll() * 6, 0.5 + roll() * 0.4], state: 'wait', alpha: 1, small: 1, behind: false,
      look: isRay
        ? { shape: pick.ray(item.seed), pair: RAY_PAIRS[pick.rayPair(item.seed >>> 7)], mark: (item.seed >>> 11) % RAY_MARKS.length, seed: item.seed }
        : { shape: pick.fish(item.seed), pair: FISH_PAIRS[pick.fishPair(item.seed >>> 7)], mark: (item.seed >>> 11) % MARKINGS.length, seed: item.seed, finMain: false },
    }
  }
  const rays = jobs.map((x) => swimmer(x, true))
  const shoal = things.map((x) => swimmer(x, false))
  const swimmers = [...rays, ...shoal]
  const plants = skills.map((item) => ({ item, look: { shape: pick.leaf(item.seed), pair: PLANT_PAIRS[pick.leafPair(item.seed >>> 7)], seed: item.seed, phase: (item.seed % 60) / 10, fronds: clamp(item.fronds.length, 1, 9) }, wake: 0 }))
  const stars = schools.map((item) => ({ item, look: { pair: STAR_PAIRS[pick.star(item.seed)] }, turn: (item.seed % 100) / 80, wake: 0, spot: -1 }))
  const hermit = post.length ? { item: post[0], wake: 0, step: 0, x: 0, dir: 1 } : null
  const fixed = [...plants, ...stars, ...(hermit ? [hermit] : [])]
  const everyone = [...swimmers, ...fixed]
  const queue = { work: [], projects: [] } // who waits behind the rocks, next one first

  let L = null, w = 0, h = 0, dpr = 1
  let back, front
  let time = 0, glow = 1, entered = false
  let still = false, seen = true, awake = true, raf = 0, last = 0
  let cur = null // { s, held, arrived, x, y, dir, since }
  let ring = null // { x, y, r, max, alpha, going }
  let lit = -1, dim = 0 // the others fade back a little while one is being read
  let mouse = null, under = null
  const bubbles = []
  let nextString = 1.5, string = null

  // ------------------------------------------------------------ who swims
  const slots = () => {
    const wide = w >= 1000 ? m.swimmers.wide : w >= 620 ? Math.round((m.swimmers.wide + m.swimmers.phone) / 2) : m.swimmers.phone
    const most = w >= 1000 ? 5 : w >= 620 ? 4 : 2
    const r = things.length ? Math.min(jobs.length, most, Math.max(1, wide - 1)) : Math.min(jobs.length, Math.round(most * 1.6), wide)
    return { work: r, projects: Math.min(things.length, Math.max(1, wide - r)) }
  }
  const kin = (s) => (s.isRay ? rays : shoal)
  const inWater = (list) => list.filter((s) => s.state !== 'wait' && s.state !== 'leave')

  const den = () => ({ x: L.rocks[0].x, y: L.rocks[0].y - L.rocks[0].h * 0.42 })
  const emerge = (s) => {
    const d = den()
    Object.assign(s, { x: d.x, y: d.y, vx: 0, vy: -20, z: 0, small: 0.42, alpha: 0, behind: true, state: 'swim' })
    const q = queue[s.item.kind]
    if (q.includes(s)) q.splice(q.indexOf(s), 1)
  }
  // keeps the number in the water right: someone goes behind the rocks, the next one comes out
  const balance = (list, leaver) => {
    if (!list.length) return
    const kind = list[0].item.kind
    const max = slots()[kind]
    const calledHere = cur && list.includes(cur.s) ? 1 : 0
    let there = inWater(list)
    if (leaver && queue[kind].length && !still) {
      leaver.state = 'leave'
      there = inWater(list)
    }
    while (there.length > max + calledHere) {
      const s = there.filter((x) => x !== cur?.s).pop()
      if (!s) break
      if (still || !entered) {
        s.state = 'wait'
        queue[kind].push(s)
      } else s.state = 'leave'
      there = inWater(list)
    }
    while (there.length < Math.min(max, list.length) && queue[kind].length) {
      emerge(queue[kind][0])
      there = inWater(list)
    }
  }

  // ------------------------------------------------------------ the paths
  const row = () => {
    const n = Math.max(1, inWater(shoal).length)
    const rows = n < 4 ? Math.min(n, 2) : n < 9 ? 3 - (n < 6 ? 1 : 0) : 4
    return { n, rows, cols: Math.ceil(n / rows) }
  }
  const bodyOf = (s) => (s.isRay ? L.ray : L.fish * FISH[s.look.shape].size)
  function goal(s, t) {
    const top = SHORE + 26
    const mid = L.sign ? 0.56 : 0.5
    const cx = L.X(w * mid)
    const side = L.flip ? -1 : 1
    if (!s.isRay) {
      const { rows, cols } = row()
      const i = s.lane
      const r = i % rows, c = Math.floor(i / rows)
      const speed = clamp(w * 0.042, 22, 64)
      const gapX = L.fish * 1.9, gapY = Math.min(L.fish * 1.3, (h * 0.5) / rows)
      const rx = Math.max(w * 0.16, w * 0.4 - (cols * gapX) / 3)
      const a = ((t - (c + (r % 2) * 0.5) * (gapX / speed)) * speed) / rx
      const x = cx - side * rx * Math.cos(a)
      const y = h * 0.35 + h * 0.12 * Math.sin(a * 2 + 0.4) + (r - (rows - 1) / 2) * gapY
      const wob = L.fish * 0.24
      return [x + Math.sin(t * 0.31 * s.wob[2] + s.wob[0]) * wob, clamp(y + Math.sin(t * 0.43 * s.wob[2] + s.wob[1]) * wob, top + L.fish * 0.45, L.floor - L.fish * 0.4)]
    }
    const n = Math.max(1, inWater(rays).length)
    const i = s.lane
    const rx = w * (w < 620 ? 0.27 : 0.33)
    const a = ((t * clamp(w * 0.024, 11, 34)) / rx) * s.pace * (i % 2 ? -1 : 1) + 0.9 + i * 2.35
    const level = n === 1 ? 0.42 : [0.24, 0.63, 0.44, 0.76, 0.12, 0.54, 0.33, 0.7][i % 8]
    const lo = top + L.ray * 0.5, hi = L.floor - L.ray * 0.62
    return [cx - side * rx * Math.cos(a), clamp(mix(lo, hi, level) + (n === 1 ? 0.16 : 0.07) * h * Math.sin(a * 2 + i), lo, hi)]
  }
  const pathTime = () => time + (m.opening ? 0 : 9)
  // puts everyone on their path at once: the arrangement seen with reduced motion
  function settle() {
    const t = Math.max(pathTime(), 11)
    time = Math.max(time, 11)
    entered = true
    glow = 1
    for (const s of swimmers) {
      if (s.state === 'leave') {
        s.state = 'wait'
        queue[s.item.kind].push(s)
      }
      if (s.state === 'wait') continue
      const [x, y] = goal(s, t), [x2] = goal(s, t + 0.2)
      Object.assign(s, { x, y, vx: 0, vy: 0, pitch: 0, face: x2 < x ? -1 : 1, alpha: 1, small: 1, behind: false, z: s.home, state: 'swim' })
    }
  }
  const lanes = () => {
    for (const list of [rays, shoal]) {
      const taken = new Set(inWater(list).map((s) => s.lane))
      for (const s of inWater(list)) {
        const twin = inWater(list).find((o) => o !== s && o.lane === s.lane)
        if (s.lane === undefined || (twin && twin !== cur?.s && list.indexOf(twin) < list.indexOf(s))) {
          let i = 0
          while (taken.has(i)) i++
          s.lane = i
          taken.add(i)
        }
      }
    }
  }

  // ------------------------------------------------------------ size
  function resize(nw, nh, sign) {
    if (!nw || !nh) return
    const ow = w, oh = h
    w = nw
    h = nh
    dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    const n = slots()
    L = layout({ w, h, sign, flip: m.rtl, counts: { skills: plants.length, swim: n.work + n.projects } })
    const sheet = (paint, opaque) => {
      const c = document.createElement('canvas')
      c.width = canvas.width
      c.height = canvas.height
      const x = c.getContext('2d', { alpha: !opaque })
      x.scale(dpr, dpr)
      paint(x, L, C)
      return c
    }
    back = sheet(paintBack, true)
    front = sheet(paintFront)
    stars.forEach((s, i) => (s.spot = i < L.starSpots.length ? i : -1))
    if (hermit) hermit.x = L.crab.x
    if (!ow) {
      swimmers.forEach((s) => queue[s.item.kind].push(s))
      for (const [kind, list] of [['work', rays], ['projects', shoal]]) {
        list.slice(0, n[kind]).forEach((s, i) => {
          queue[kind].shift()
          s.state = 'swim'
          s.lane = i
        })
      }
      if (still || !m.opening) settle()
      else enter()
      onReady?.()
    } else {
      for (const s of swimmers) {
        s.x *= w / ow
        s.y *= h / oh
      }
      if (cur) drop()
      balance(rays)
      balance(shoal)
      lanes()
      if (still) settle()
    }
    bubbles.length = 0
    draw()
    run()
  }
  // the opening: an empty tank, then one shoal from the left, behind the placard
  function enter() {
    glow = 0
    const first = shoal.length ? shoal : rays
    const { rows } = row()
    const from = L.sign ? L.sign.y + L.sign.h * 0.36 : h * 0.5
    for (const s of swimmers) {
      if (s.state === 'wait') continue
      if (first.includes(s)) {
        const c = first === shoal ? Math.floor(s.lane / rows) : s.lane, r = first === shoal ? s.lane % rows : 0
        const gap = first === shoal ? L.fish * 1.7 : L.ray * 1.7
        s.x = L.X(-gap * (0.9 + c + (r % 2) * 0.5))
        s.y = from + (r - (rows - 1) / 2) * L.fish * 0.9
        s.face = m.rtl ? -1 : 1
        s.z = s.home
        s.late = 0.9
      } else {
        // the rest come forward out of the deep water
        const [x, y] = goal(s, 3.4 + s.lane * 0.5), [x2] = goal(s, 3.6 + s.lane * 0.5)
        Object.assign(s, { x, y, face: x2 < x ? -1 : 1, alpha: 0, z: 0, late: 2.4 + s.lane * 0.5 })
      }
    }
  }

  // ------------------------------------------------------------ calling
  const boxOf = (s) => {
    if (swimmers.includes(s)) {
      const b = bodyOf(s) * grow(s)
      const r = s.isRay ? [b * 0.95, b * 0.55] : [b * 0.68, b * 0.42]
      return { x: s.x - r[0], y: s.y - r[1], w: r[0] * 2, h: r[1] * 2 }
    }
    if (plants.includes(s)) {
      const p = L.plants[plants.indexOf(s)]
      return { x: p.x - p.tall * 0.3, y: p.y - p.tall, w: p.tall * 0.6, h: p.tall }
    }
    if (stars.includes(s)) {
      const p = L.starSpots[Math.max(0, s.spot)]
      const r = L.starR * 1.25
      return { x: p.x - r, y: p.y - r, w: r * 2, h: r * 2 }
    }
    const k = L.crab.k
    return { x: L.X(hermit.x) - 74 * k, y: L.crab.y - 84 * k, w: 150 * k, h: 90 * k }
  }
  const grow = (s) => (0.8 + 0.28 * s.z) * s.small
  const hits = (x, y) => {
    const inside = (b, pad = 0) => x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad
    const near = inWater(swimmers).filter((s) => s.alpha > 0.5 && inside(boxOf(s))).sort((a, b) => b.z - a.z)
    if (near.length) return near[0]
    const star = stars.find((s) => s.spot >= 0 && inside(boxOf(s), 6))
    if (star) return star
    if (hermit && inside(boxOf(hermit))) return hermit
    return plants.find((s) => {
      const b = boxOf(s)
      const up = clamp((b.y + b.h - y) / b.h, 0, 1.2)
      return up < 1.02 && y < b.y + b.h + 16 && Math.abs(x - (b.x + b.w / 2)) < b.w * (0.16 + 0.4 * up)
    })
  }
  const nearest = (x, y) => {
    const hit = hits(x, y)
    if (hit) return hit
    const by = (list, at) => list.filter((s) => s !== cur?.s).map((s) => [at(s), s]).sort((a, b) => a[0] - b[0])[0]?.[1]
    const mid = (s) => {
      const b = boxOf(s)
      return Math.hypot(b.x + b.w / 2 - x, b.y + b.h / 2 - y)
    }
    return by(inWater(swimmers), mid) || (cur && swimmers.includes(cur.s) ? cur.s : null) || by(fixed.filter((s) => s.spot !== -1), mid) || cur?.s || null
  }

  function aim(s, x, y) {
    const b = bodyOf(s) * 1.08
    const reach = s.isRay ? 0.62 : 0.46
    const len = s.isRay ? b * 1.5 : b * 0.95
    const fits = (d) => {
      const bx = d > 0 ? x - RING - len : x + RING
      const wet = bx > -b * 0.2 && bx + len < w + b * 0.2
      const free = !L.sign || y < L.sign.y - b * 0.3 || (L.flip ? bx + len < L.sign.x : bx > L.sign.x + L.sign.w)
      return (wet ? 0 : 2) + (free ? 0 : 3)
    }
    let d
    if (w < 620) d = x > w / 2 ? 1 : -1
    else {
      const lead = L.flip ? -1 : 1
      const room = (k) => (k > 0 ? w - x : x) > 420
      const cost = (k) => fits(k) * 2 + (room(k) ? 0 : 3) + (k === lead ? 0 : 0.5)
      d = cost(1) <= cost(-1) ? 1 : -1
    }
    const half = s.isRay ? 0.5 : 0.36
    return { dir: d, tx: clamp(x - d * (RING * 0.8 + b * reach), b * 0.62, w - b * 0.62), ty: clamp(y, SHORE + b * half, h - b * half * 0.8) }
  }

  // where a creature called from the key comes to
  const front1 = () => {
    if (w < 620) return { x: L.X(w * 0.66), y: clamp(h * 0.2, 60, 120) }
    if (!L.sign) return { x: L.X(w * 0.47), y: h * 0.36 }
    return { x: L.X(clamp(w * 0.5, 360, w - 420)), y: Math.min(h * 0.36, L.sign.y + L.sign.h * 0.4) }
  }

  function drop(lost) {
    if (!cur) return
    const { s, x, y } = cur
    cur = null
    lit = -1
    if (ring) ring.going = true
    if (swimmers.includes(s)) {
      if (s.state === 'call') s.state = 'swim'
      if (lost) {
        // it loses interest: a flick of the tail and away
        const a = Math.atan2(s.y - y, s.x - x)
        s.vx += Math.cos(a) * 150
        s.vy += Math.sin(a) * 90
      }
      balance(kin(s), lost ? null : s)
      lanes()
    }
  }

  function call(id, { x, y, held } = {}) {
    const s = typeof id === 'string' ? everyone.find((e) => e.item.id === id) : id
    if (!s || !L) return null
    const again = cur?.s === s
    if (!again) drop()
    const p = x === undefined ? front1() : { x, y }
    if (swimmers.includes(s)) {
      if (s.state === 'wait' || s.state === 'leave') {
        if (still) {
          // nobody moves: it is simply there in the place of another of its kind
          const o = inWater(kin(s)).pop()
          if (o) {
            Object.assign(s, { x: o.x, y: o.y, face: o.face, lane: o.lane, z: s.home, alpha: 1, small: 1, behind: false })
            o.state = 'wait'
            queue[s.item.kind].push(o)
          }
          const q = queue[s.item.kind]
          if (q.includes(s)) q.splice(q.indexOf(s), 1)
        } else if (s.state === 'wait') emerge(s)
      }
      s.late = 0
      s.state = 'call'
      const a = aim(s, p.x, p.y)
      const far = Math.hypot(a.tx - s.x, a.ty - s.y)
      cur = { s, held, arrived: false, x: p.x, y: p.y, ...a, far, since: time, fast: Math.max(230, far / 0.95) }
      if (!still) {
        if (!ring || ring.going) ring = { x: p.x, y: p.y, r: 8, max: RING, alpha: 1 }
        Object.assign(ring, { x: p.x, y: p.y, going: false, alpha: 1, max: RING, flat: 1 })
      }
      lanes()
    } else {
      if (stars.includes(s) && s.spot < 0) {
        const o = stars.find((k) => k.spot >= 0)
        s.spot = o.spot
        o.spot = -1
      }
      cur = { s, held, arrived: false, since: time }
    }
    if (cur && (still || !swimmers.includes(s))) {
      const b = boxOf(s)
      const small = stars.includes(s) || swimmers.includes(s) || s === hermit
      ring = small ? { x: b.x + b.w / 2, y: b.y + b.h / 2, r: still ? b.w * 0.6 : 8, max: b.w * 0.6, alpha: 1, flat: swimmers.includes(s) ? Math.min(1, (b.h * 1.4) / b.w) : 1 } : null
      if (still) {
        cur.arrived = true
        for (const o of fixed) o.wake = o === s ? 1 : 0
        draw()
        open()
      }
    }
    run()
    return s.item
  }
  function open() {
    const { s, dir } = cur
    const b = boxOf(s)
    if (!still && swimmers.includes(s)) {
      const x0 = Math.min(b.x, cur.x - RING), x1 = Math.max(b.x + b.w, cur.x + RING)
      const y0 = Math.min(b.y, cur.y - RING), y1 = Math.max(b.y + b.h, cur.y + RING)
      onOpen(s.item, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, dir)
    } else onOpen(s.item, b, dir || (L.flip ? -1 : 1))
  }

  // ------------------------------------------------------------ one step in time
  function step(dt) {
    time += dt
    glow = entered && !m.opening ? 1 : clamp((time - 1) / 3.2)
    if (!entered && time > 6) entered = true
    const t = pathTime()
    for (const s of swimmers) {
      if (s.state === 'wait') continue
      if (s.late > 0) {
        s.late -= dt
        continue
      }
      const L0 = bodyOf(s)
      let ax, ay, rate = 1.9, zTo = s.home, smallTo = 1
      if (s.state === 'call') {
        const dx = cur.tx - s.x + (cur.arrived ? Math.sin(time * 1.3) * 2 : 0), dy = cur.ty - s.y + (cur.arrived ? Math.sin(time * 1.7) * 4 : 0)
        const d = Math.hypot(dx, dy) || 1
        const v = Math.min(cur.fast, d * 3)
        // over in a curve, not in a straight line
        const curl = clamp((d - 60) / Math.max(200, cur.far)) * 0.75 * (dy > 0 ? 1 : -1) * Math.sign(dx || 1)
        ax = ((dx - dy * curl) / d) * v
        ay = ((dy + dx * curl) / d) * v
        rate = 4.6
        zTo = 1
        if (!cur.arrived && ((d < 26 && Math.abs(s.face - cur.dir) < 0.5) || time - cur.since > 3)) {
          cur.arrived = true
          for (let i = 0; i < 3; i++) bubbles.push({ x: s.x + cur.dir * L0 * 0.5, y: s.y - 4, r: 2 + i * 1.3, p: i * 2, wait: i * 0.16 })
          open()
        }
      } else if (s.state === 'leave') {
        const d0 = den()
        const dx = d0.x - s.x, dy = d0.y - s.y
        const d = Math.hypot(dx, dy) || 1
        const v = Math.min(210, d * 1.6 + 30)
        ax = (dx / d) * v
        ay = (dy / d) * v
        zTo = 0
        rate = 2.6
        smallTo = d < 320 ? 0.42 : 0.9
        if (d < L.rocks[0].w * 0.8 && dy > -L.rocks[0].h * 0.6) s.behind = true
        s.alpha = s.behind ? clamp(d / (L.rocks[0].w * 0.45)) : 1
        if (d < 16) {
          s.state = 'wait'
          s.behind = false
          queue[s.item.kind].push(s)
          continue
        }
      } else {
        const [gx, gy] = goal(s, t), [hx, hy] = goal(s, t + 0.25)
        const top = s.isRay ? 120 : time < 7 && m.opening ? 330 : 150
        ax = (hx - gx) * 4 + clamp((gx - s.x) * 0.55, -top, top)
        ay = (hy - gy) * 4 + clamp((gy - s.y) * 0.55, -top * 0.6, top * 0.6)
        // they keep out of each other's way, and well clear of the one that was called
        for (const o of swimmers) {
          if (o === s || o.state === 'wait' || o.behind || o.late > 0) continue
          const reach = (L0 + bodyOf(o)) * (o.state === 'call' ? 0.85 : 0.55)
          const dx = s.x - o.x, dy = (s.y - o.y) * 1.5
          const d = Math.hypot(dx, dy) || 1
          if (d < reach) {
            const push = (1 - d / reach) * (o.state === 'call' ? 150 : 60) * (s.isRay && !o.isRay ? 0.3 : 1)
            ax += (dx / d) * push * 0.6
            ay += (dy / d) * push
          }
        }
      }
      if (s.state !== 'leave') {
        s.alpha = Math.min(1, s.alpha + dt * (s.behind ? 2.4 : 0.9))
        if (s.behind && Math.hypot(s.x - den().x, s.y - den().y) > L.rocks[0].w * 0.75) s.behind = false
        if (s.state === 'call' && time - cur.since > 0.7) s.behind = false
      }
      const k = 1 - Math.exp(-dt * rate)
      s.vx += (ax - s.vx) * k
      s.vy += (ay - s.vy) * k
      s.x += s.vx * dt
      s.y += s.vy * dt
      const speed = Math.hypot(s.vx, s.vy)
      let to = Math.abs(s.vx) > 7 ? Math.sign(s.vx) : Math.sign(s.face) || 1
      if (s.state === 'call' && Math.hypot(cur.tx - s.x, cur.ty - s.y) < L0 * 0.8 + 20) to = cur.dir
      s.face += clamp(to - s.face, -dt * (s.isRay ? 2.6 : 4.4), dt * (s.isRay ? 2.6 : 4.4))
      if (Math.abs(s.face) < 0.02) s.face = 0.02 * to
      const most = s.state === 'swim' ? 0.4 : 0.6
      const lean = clamp(Math.atan2(s.vy, Math.abs(s.vx) + 26), -most, most)
      s.pitch += (lean - s.pitch) * (1 - Math.exp(-dt * 5))
      s.z += (zTo - s.z) * (1 - Math.exp(-dt * 1.8))
      s.small += (smallTo - s.small) * (1 - Math.exp(-dt * 1.9))
      s.speed = speed / L0
      s.phase += dt * (s.isRay ? 1.35 + s.speed * 1.5 : 3.6 + Math.min(20, s.speed * 6.5))
    }
    for (const s of fixed) {
      const on = cur?.s === s ? 1 : 0
      s.wake += (on - s.wake) * (1 - Math.exp(-dt * 5))
    }
    if (hermit) {
      const beat = Math.sin(time * 0.21) + 0.4 * Math.sin(time * 0.53)
      const to = L.crab.x + (beat * 0.5 + 0.5) * L.ow * 0.05
      const d = cur?.s === hermit ? 0 : clamp(to - hermit.x, -9 * dt, 9 * dt)
      hermit.moving = Math.abs(d) > dt * 2 ? 1 : 0
      hermit.x += d
      hermit.step += Math.abs(d) * 0.55
    }
    if (cur && !cur.arrived && !swimmers.includes(cur.s) && time - cur.since > 0.42) {
      cur.arrived = true
      open()
    }
    dim += ((cur?.arrived ? 1 : 0) - dim) * (1 - Math.exp(-dt * 3))
    if (ring) {
      ring.r += (ring.max - ring.r) * (1 - Math.exp(-dt * 1.7))
      if (ring.going) ring.alpha -= dt * 2.6
      if (ring.alpha <= 0) ring = null
    }
    // bubbles, in loose strings
    nextString -= dt
    if (nextString < 0 && time > 2) {
      const r = L.rocks[Math.random() < 0.6 ? 1 : 2]
      string = { x: r.x + (Math.random() - 0.5) * r.w * 0.4, y: r.y - r.h * 0.9, left: 4 + Math.floor(Math.random() * 5), next: 0 }
      nextString = 3.4 + Math.random() * 3.4
    }
    if (string && (string.next -= dt) < 0) {
      bubbles.push({ x: string.x, y: string.y, r: 2.2 + Math.random() * 4.6, p: Math.random() * 6, wait: 0 })
      string.next = 0.22 + Math.random() * 0.5
      if (!--string.left) string = null
    }
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i]
      if ((b.wait -= dt) > 0) continue
      b.y -= dt * (34 + b.r * 7)
      b.x += Math.sin(time * 2.6 + b.p) * dt * 9
      if (b.y < SHORE + b.r) bubbles.splice(i, 1)
    }
    if (mouse) point()
  }
  function point() {
    const s = mouse && !cur ? hits(mouse.x, mouse.y) : null
    if (s !== under) {
      under = s
      onHover?.(s ? s.item : null)
    }
  }

  // ------------------------------------------------------------ one picture
  function beams(a) {
    const bands = [[0.1, 0.13], [0.34, 0.09], [0.56, 0.16], [0.82, 0.1]]
    bands.forEach(([x, ww], i) => {
      const g = ctx.createLinearGradient(0, 0, 0, h * 0.92)
      const s = a * (0.75 + 0.25 * Math.sin(time * 0.35 + i * 1.8))
      g.addColorStop(0, `rgba(236,255,244,${0.34 * s})`)
      g.addColorStop(0.55, `rgba(214,246,232,${0.13 * s})`)
      g.addColorStop(1, 'rgba(214,246,232,0)')
      ctx.fillStyle = g
      const drift = Math.sin(time * 0.12 + i * 2) * w * 0.012
      const x0 = L.X(x * w + drift), d = L.flip ? -1 : 1, k = h * 0.36
      ctx.beginPath()
      ctx.moveTo(x0, 0)
      ctx.lineTo(x0 + d * ww * w, 0)
      ctx.lineTo(x0 + d * (ww * w * 1.7 - k), h)
      ctx.lineTo(x0 - d * (ww * w * 0.2 + k), h)
      ctx.fill()
    })
  }
  function show(s) {
    const a = {
      x: s.x, y: s.y + (still || s.state !== 'swim' ? 0 : Math.sin(time * 0.9 + s.wob[0]) * 3), size: bodyOf(s) * grow(s), face: s.face, pitch: s.pitch, phase: s.phase,
      bend: s.isRay ? 0.26 + Math.min(0.1, (s.speed || 0) * 0.05) : 0.05 + Math.min(0.07, (s.speed || 0) * 0.02), haze: (1 - s.z) * 0.42 + (cur?.s === s ? 0 : dim * 0.3), alpha: s.alpha,
    }
    ;(s.isRay ? ray : fish)(ctx, a, s.look, C)
  }
  function green(p, i) {
    const spot = L.plants[i]
    plant(ctx, { ...spot, t: time, wake: p.wake, haze: spot.front ? 0 : 0.16, lit: cur?.s === p ? lit : -1 }, p.look, C)
  }
  function draw() {
    if (!L) return
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(back, 0, 0)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    beams(0.25 + 0.75 * glow)
    const wet = swimmers.filter((s) => s.state !== 'wait' && s.alpha > 0.01)
    plants.forEach((p, i) => !L.plants[i].front && green(p, i))
    wet.filter((s) => s.behind).forEach(show)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.drawImage(front, 0, 0)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    for (const s of stars) {
      if (s.spot < 0) continue
      const p = L.starSpots[s.spot]
      starfish(ctx, { x: p.x, y: p.y, size: L.starR * (1 + s.wake * 0.18), turn: s.turn + s.wake * 0.5, wiggle: still ? 0.12 : 0.12 + s.wake * 0.3, phase: time * (0.5 + s.wake * 2) }, s.look, C)
    }
    if (hermit) crab(ctx, { x: L.X(hermit.x), y: L.crab.y, k: L.crab.k, face: L.flip ? -1 : 1, step: hermit.step, moving: hermit.moving || 0, up: hermit.wake, phase: time }, C)
    wet.filter((s) => !s.behind && s !== cur?.s).sort((a, b) => a.z - b.z).forEach(show)
    plants.forEach((p, i) => L.plants[i].front && green(p, i))
    if (glow < 1) {
      ctx.fillStyle = css(C.deepest, 0.42 * (1 - glow))
      ctx.fillRect(0, 0, w, h)
    }
    if (ring) {
      ctx.globalAlpha = Math.max(0, ring.alpha)
      ctx.lineWidth = 3
      ctx.strokeStyle = css(C.coral)
      ctx.beginPath()
      ctx.ellipse(ring.x, ring.y, ring.r, ring.r * (ring.flat || 1), 0, 0, 7)
      ctx.stroke()
      ctx.lineWidth = 1.5
      for (const k of [0, 1]) {
        const u = still ? 0.35 + k * 0.4 : (time * 0.45 + k * 0.5) % 1
        ctx.strokeStyle = css(C.placard, 0.65 * (1 - u))
        ctx.beginPath()
        ctx.ellipse(ring.x, ring.y, ring.r * (1 + u * (still ? 0.3 : 0.7)), ring.r * (ring.flat || 1) * (1 + u * (still ? 0.3 : 0.7)), 0, 0, 7)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
    }
    if (cur && swimmers.includes(cur.s) && !cur.s.behind) show(cur.s)
    ctx.lineWidth = 1.4
    for (const b of bubbles) {
      if (b.wait > 0) continue
      ctx.strokeStyle = css(C.placard, 0.72)
      ctx.beginPath()
      ctx.arc(b.x, b.y, b.r, 0, 7)
      ctx.stroke()
    }
    // the surface, seen from just below it
    ctx.fillStyle = css(blend(C.surface, C.placard, 0.62))
    ctx.beginPath()
    ctx.moveTo(0, 0)
    for (let x = 0; x <= w + 16; x += 16) ctx.lineTo(x, SHORE + Math.sin(x * 0.012 + time * 0.8) * 2.4 + Math.sin(x * 0.031 - time * 0.6) * 1.4)
    ctx.lineTo(w, 0)
    ctx.fill()
    ctx.fillStyle = css(blend(C.deep, C.wood, 0.4), 0.5)
    ctx.fillRect(0, 0, w, 6)
  }

  // ------------------------------------------------------------ the clock
  function tick(now) {
    raf = 0
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
    last = now
    step(dt)
    draw()
    run()
  }
  function run() {
    if (raf || !L) return
    if (still || !seen || !awake) return
    raf = requestAnimationFrame(tick)
  }
  const halt = () => {
    cancelAnimationFrame(raf)
    raf = 0
  }
  const onHide = () => {
    awake = !document.hidden
    last = performance.now()
    if (awake) run()
    else halt()
  }
  document.addEventListener('visibilitychange', onHide)
  const watch = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting
    last = performance.now()
    if (seen) run()
    else halt()
  })
  watch.observe(canvas)

  return {
    resize,
    call,
    // a press on the glass itself: the nearest one comes
    press: (x, y, held) => call(nearest(x, y), { x, y, held }),
    ring: (x, y) => {
      if (still) return
      ring = { x, y, r: 6, max: RING, alpha: 1 }
    },
    unring: () => {
      if (ring) ring.going = true
    },
    // the finger moves while it is down: the fish follows it
    follow: (x, y) => {
      if (!cur || cur.arrived || still || !swimmers.includes(cur.s)) return
      Object.assign(cur, { x, y, ...aim(cur.s, x, y) })
      if (ring) Object.assign(ring, { x, y })
    },
    // the finger lifts. True when it was too soon and the fish has lost interest
    lift: () => {
      if (!cur || cur.arrived || !cur.held || still || !swimmers.includes(cur.s)) return false
      drop(true)
      onLost?.()
      return true
    },
    letGo: () => {
      drop()
      if (still) {
        ring = null
        for (const o of fixed) o.wake = 0
        draw()
      }
    },
    light: (i) => {
      lit = i
      if (still) draw()
    },
    hover: (x, y) => {
      mouse = x === undefined ? null : { x, y }
      if (still || !mouse) point()
    },
    still: (on) => {
      if (still === on) return
      still = on
      if (on) {
        halt()
        if (L) {
          if (cur) {
            const c = cur.s
            const was = cur.arrived
            for (const s of swimmers) if (s.state === 'leave') (s.state = 'wait'), queue[s.item.kind].push(s)
            if (!entered) settle()
            if (!was) call(c)
          } else if (!entered) settle()
          else for (const s of swimmers) if (s.state === 'leave') (s.state = 'wait'), (s.behind = false), queue[s.item.kind].push(s)
          bubbles.length = 0
          draw()
        }
      } else {
        last = performance.now()
        run()
      }
    },
    destroy: () => {
      halt()
      watch.disconnect()
      document.removeEventListener('visibilitychange', onHide)
    },
  }
}
