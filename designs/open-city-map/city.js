// Lays out a whole invented city from a name and a list of districts. Nothing is drawn here: the result is
// plain numbers, the same on the server and in the browser.
import { area, box, carve, clamp, cut, inset, inside, middle, mix, randomFrom, reach, wind } from './geom'

const RIVER = 92 // width of the water
const QUAY = 15

// How each kind of district is built up. `block` cuts the land into blocks, `lot` cuts a block into plots.
const KINDS = {
  home: { room: 250000, per: 30000, block: { size: 11500, aspect: 1.7, gap: 6, main: 8, wobble: 0.1, sway: 0.08 }, lot: { size: 1250, gap: 0, wobble: 0.08 } },
  old: { room: 175000, per: 34000, block: { size: 4600, aspect: 1.2, gap: 4, main: 6, wobble: 0.2, sway: 0.24 }, lot: { size: 560, gap: 0.5, wobble: 0.14, sway: 0.06 } },
  business: { room: 170000, per: 38000, block: { size: 9800, aspect: 1.1, gap: 7.5, main: 10, wobble: 0.03 }, lot: { size: 2100, gap: 2, wobble: 0.14 } },
  yards: { room: 180000, per: 38000, block: { size: 15500, aspect: 2.1, gap: 7, main: 9, wobble: 0.08, sway: 0.03 }, lot: { size: 3300, aspect: 3.4, gap: 3.5, wobble: 0.05 } },
  market: { room: 160000, per: 24000, block: { size: 6400, aspect: 1.4, gap: 5.5, main: 8, wobble: 0.12, sway: 0.1 }, lot: { size: 1000, gap: 0.6, wobble: 0.12 } },
  station: { room: 230000, per: 10000, block: { size: 9000, aspect: 1.5, gap: 6.5, main: 9, wobble: 0.1, sway: 0.05 }, lot: { size: 1700, gap: 1.4, wobble: 0.12 } },
}

// `wanted` is a list of { id, pins }, in the order the story is told. With nothing to tell there is still a village.
export function makeCity(seed, wanted) {
  const rnd = randomFrom(`${seed}/city`)
  const between = (a, b) => mix(a, b, rnd())
  const list = wanted.length ? wanted.map((d) => ({ ...d })) : [{ id: 'home', pins: 0, quiet: true }]
  for (const d of list) d.room = KINDS[d.id].room + KINDS[d.id].per * d.pins

  // the river runs from left to right and bends twice
  const bend = { a: between(70, 105) * (rnd() < 0.5 ? -1 : 1), p: between(-0.6, 0.6), b: between(14, 30), q: between(0, 6) }
  const riverY = (x) => bend.a * Math.sin(x / 260 + bend.p) + bend.b * Math.sin(x / 118 + bend.q)
  const slope = (x) => (riverY(x + 1) - riverY(x - 1)) / 2
  // distance from the water's edge, across the flow
  const shore = ([x, y]) => Math.abs(y - riverY(x)) / Math.hypot(1, slope(x)) - RIVER / 2

  // share the districts between the two banks so that they weigh about the same
  let best = null
  for (let bits = 0; bits < 1 << list.length; bits++) {
    const banks = [[], []]
    list.forEach((d, i) => banks[(bits >> i) & 1].push(d))
    const [a, b] = banks.map((k) => k.reduce((s, d) => s + d.room, 0))
    const score = Math.abs(a - b) / (a + b) + rnd() * 0.16
    if (!best || score < best.score) best = { score, banks }
  }
  const total = list.reduce((s, d) => s + d.room, 0)
  const lone = best.banks.some((b) => !b.length)
  const length = Math.sqrt(total * (lone ? 1.7 : 2.3))

  const wave = [rnd() * 6, rnd() * 6]
  const banks = best.banks.map((mine, i) => {
    const side = i ? 1 : -1
    const room = mine.reduce((s, d) => s + d.room, 0)
    const long = Math.min(length, room / 270)
    // a random order, with the station pushed to an end: the railway has to get out
    const order = mine.map((d) => [d.id === 'station' ? (rnd() < 0.5 ? -1 : 2) : rnd(), d]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
    return { side, room, long, deep: room ? (room / long) * 1.12 : 0, order }
  })
  // where the built-up land ends
  const edge = (bank, x) => {
    const t = Math.abs(x) / (bank.long / 2 + 30)
    if (t >= 1) return 0
    const ragged = 0.95 + 0.07 * Math.sin(x / 83 + wave[0]) + 0.05 * Math.sin(x / 37 + wave[1])
    return bank.deep * Math.pow(1 - Math.pow(t, 3.4), 0.42) * ragged
  }

  // borders between neighbours on a bank, as slanted lines: { x where it meets y = 0, lean }
  for (const bank of banks) {
    let x = -bank.long / 2
    bank.borders = []
    bank.order.forEach((d, i) => {
      d.x0 = x
      x += (bank.long * d.room) / bank.room
      d.x1 = x
      if (i < bank.order.length - 1) bank.borders.push({ x, lean: between(-0.16, 0.16) })
    })
  }
  // two bridges. Each carries on from a border when one is near, so that a main road leads over the water.
  const spots = [between(-0.27, -0.17) * length, between(0.17, 0.27) * length]
  const bridges = spots.map((x) => {
    const near = banks.flatMap((b) => b.borders).filter((b) => Math.abs(b.x - x) < length * 0.16).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]
    return near || { x, lean: between(-0.12, 0.12) }
  })
  if (bridges[0] === bridges[1]) bridges[1] = { x: spots[1] + (spots[1] - bridges[0].x < 160 ? 160 : 0), lean: between(-0.12, 0.12) }
  // the side of a slanted line that lies to its right (hand 1) or left (hand -1), leaving room for the road
  const beside = (poly, line, hand, gap) => {
    const c = Math.cos(line.lean)
    const s = Math.sin(line.lean)
    return cut(poly, hand * c, -hand * s, hand * line.x * c + gap)
  }

  // follow the river bank: cut off whatever hangs over the water
  const trim = (poly, side) => {
    let p = poly
    for (let n = 0; n < 7 && p.length; n++) {
      let worst = QUAY - 0.5
      let at = null
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length]
        for (let k = 0; k < 4; k++) {
          const q = [mix(a[0], b[0], k / 4), mix(a[1], b[1], k / 4)]
          const off = (side * (q[1] - riverY(q[0]))) / Math.hypot(1, slope(q[0])) - RIVER / 2
          if (off < worst) {
            worst = off
            at = q[0]
          }
        }
      })
      if (at === null) break
      const m = slope(at)
      const l = Math.hypot(1, m)
      const nx = (-side * m) / l
      const ny = side / l
      p = cut(p, nx, ny, nx * at + ny * riverY(at) + RIVER / 2 + QUAY)
    }
    return p
  }

  const blocks = []
  const buildings = []
  const trees = []
  const streets = []
  const parks = []
  const plazas = []
  const rails = []
  const districts = []

  const tree = (x, y, r) => trees.push([x, y, r])
  const plant = (poly, count, big = 7, avoid = () => false) => {
    const [x0, x1] = reach(poly, 1, 0)
    const [y0, y1] = reach(poly, 0, 1)
    for (let n = 0, tries = 0; n < count && tries < count * 7; tries++) {
      const p = [between(x0, x1), between(y0, y1)]
      if (!inside(poly, p, 6) || avoid(p)) continue
      tree(p[0], p[1], big * between(0.6, 1.1))
      n++
    }
  }
  const raise = (d, shape, kind, h, extra) => {
    const p = wind(shape)
    if (p.length < 3 || area(p) < 40) return null
    const b = { d: d.id, shape: p, kind, h, at: middle(p), tone: Math.floor(rnd() * 3), ...extra }
    buildings.push(b)
    return b
  }
  // the long axis of a block, for ridges, sheds and houses
  const axis = (poly) => {
    let best = [0, 0]
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (l > best[0]) best = [l, Math.atan2(b[1] - a[1], b[0] - a[0])]
    })
    return best[1]
  }

  const green = (d, poly, grand) => {
    const p = wind(poly)
    const c = middle(p)
    const park = { d: d.id, shape: p, grand, at: c }
    parks.push(park)
    if (!grand) return plant(p, Math.round(area(p) / 420), 7, (q) => Math.hypot(q[0] - c[0], q[1] - c[1]) < 13)
    const w = Math.sqrt(area(p))
    const a = rnd() * 6
    park.pond = Array.from({ length: 22 }, (_, i) => {
      const t = (i / 22) * Math.PI * 2
      const r = w * (0.15 + 0.03 * Math.sin(2 * t + a) + 0.02 * Math.sin(3 * t + a * 2))
      return [c[0] + Math.cos(t) * r * 1.35, c[1] + Math.sin(t) * r * 0.85]
    })
    park.ring = [w * 0.29, w * 0.215]
    const wet = (q) => {
      const e = Math.hypot((q[0] - c[0]) / park.ring[0], (q[1] - c[1]) / park.ring[1])
      return e < 1.14 || (Math.abs(q[0] - c[0]) < 7 || Math.abs(q[1] - c[1]) < 7)
    }
    plant(p, Math.round(area(p) / 330), 8, wet)
  }

  // what stands on one block
  const fill = (d, poly, spec, angle) => {
    const block = { d: d.id, shape: wind(poly), at: middle(poly), size: Math.abs(area(poly)), first: buildings.length }
    blocks.push(block)
    const turn = axis(block.shape)
    const lots = carve(inset(block.shape, d.id === 'home' ? 3 : 2.5), { ...spec.lot, angle: turn }, rnd)
    for (const lot of lots) {
      const size = Math.abs(area(lot))
      if (d.id === 'home') {
        const [x, y] = middle(lot)
        if (size > 480 && rnd() < 0.9) raise(d, box(x + between(-3, 3), y + between(-3, 3), between(17, 23), between(12, 15), turn + (rnd() < 0.25 ? Math.PI / 2 : 0)), 'house', between(7, 10))
        if (rnd() < 0.75) tree(x + between(-14, 14), y + between(9, 14) * (rnd() < 0.5 ? -1 : 1), between(3.5, 6))
      } else if (d.id === 'business') {
        if (rnd() < 0.05) plant(lot, 5, 5.5)
        else {
          const h = between(24, 72)
          raise(d, inset(lot, between(2, 5.5)), 'tower', h)
        }
      } else if (d.id === 'yards') raise(d, inset(lot, 2), 'shed', between(9, 14), { turn: axis(lot) })
      else if (d.id === 'old') {
        // rows of houses around a court
        if (rnd() < 0.08) {
          const [x, y] = middle(lot)
          tree(x, y, between(4, 7))
        } else raise(d, lot, 'row', between(10, 17), { turn: axis(lot) })
      } else if (rnd() > 0.07) raise(d, inset(lot, 0.8), d.id === 'market' ? 'shop' : 'plain', between(11, 20), { turn: axis(lot) })
    }
    block.last = buildings.length
    return block
  }

  // a street line, kept only where it runs between two built blocks
  const lanes = (d, lines, side) => {
    for (const l of lines) {
      const steps = 24
      let from = null
      let run = null
      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const p = [mix(l.a[0], l.b[0], t), mix(l.a[1], l.b[1], t)]
        const ok = side * (p[1] - riverY(p[0])) > 0 && shore(p) > QUAY + 12 && shore(p) < edge(banks[side > 0 ? 1 : 0], p[0]) - 34 && Math.abs(p[0]) < banks[side > 0 ? 1 : 0].long / 2
        if (ok) from = from ?? t
        if ((!ok || i === steps) && from !== null) {
          const to = ok ? t : t - 1 / steps
          if (!run || to - from > run[1] - run[0]) run = [from, to]
          from = null
        }
      }
      if (!run) continue
      const a = [mix(l.a[0], l.b[0], run[0]), mix(l.a[1], l.b[1], run[0])]
      const b = [mix(l.a[0], l.b[0], run[1]), mix(l.a[1], l.b[1], run[1])]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (long > 90) streets.push({ d: d.id, a, b, long, wide: l.wide })
    }
  }

  // spread `count` pins over a list of places, as far from each other as they will go, then put them in walking order
  const spread = (places, count, heart) => {
    if (!places.length || !count) return []
    const far = (p, q) => Math.hypot(p.at[0] - q[0], p.at[1] - q[1])
    const picked = [places.reduce((a, b) => (far(b, heart) < far(a, heart) ? b : a))]
    if (count > 2) picked[0] = places.reduce((a, b) => (far(b, heart) > far(a, heart) ? b : a))
    while (picked.length < Math.min(count, places.length)) {
      let top = null
      for (const p of places) {
        if (picked.includes(p)) continue
        const gap = Math.min(...picked.map((q) => far(p, q.at)))
        if (!top || gap > top.gap) top = { gap, p }
      }
      picked.push(top.p)
    }
    const path = [picked.reduce((a, b) => (b.at[0] < a.at[0] ? b : a))]
    const rest = picked.filter((p) => p !== path[0])
    while (rest.length) {
      const last = path[path.length - 1].at
      rest.sort((a, b) => far(a, last) - far(b, last))
      path.push(rest.shift())
    }
    return path
  }

  for (const bank of banks) {
    bank.order.forEach((d, i) => {
      const { side } = bank
      const spec = KINDS[d.id]
      const reachY = bank.deep * 1.35 + 160
      const x0 = -bank.long / 2 - 40
      const x1 = bank.long / 2 + 40
      let land = side > 0 ? [[x0, -170], [x1, -170], [x1, reachY], [x0, reachY]] : [[x0, -reachY], [x1, -reachY], [x1, 170], [x0, 170]]
      if (i > 0) land = beside(land, bank.borders[i - 1], 1, 12)
      if (i < bank.borders.length) land = beside(land, bank.borders[i], -1, 12)
      let parts = [land]
      for (const b of bridges) {
        if (bank.borders.includes(b)) continue
        parts = parts.flatMap((p) => {
          const [l, r] = [beside(p, b, -1, 11), beside(p, b, 1, 11)]
          return [l, r].filter((q) => q.length && Math.abs(area(q)) > 2500)
        })
      }
      const mid = (Math.max(d.x0, -bank.long / 2) + Math.min(d.x1, bank.long / 2)) / 2
      const deepHere = edge(bank, mid)
      const heart = [mid, riverY(mid) + side * (RIVER / 2 + deepHere * 0.5)]
      const angle = d.id === 'old' ? between(-0.4, 0.4) : d.id === 'yards' ? Math.atan(slope(mid)) * 0.8 : d.id === 'station' ? 0 : between(-0.13, 0.13)
      const lines = []
      const stalls = []
      let hall = null

      // the park takes the river side of the home district, towards the middle of the city
      if (d.id === 'home') {
        const dir = mid > 0 ? 1 : -1
        const deep = riverY(mid) + side * (RIVER / 2 + deepHere * 0.56)
        const wide = (d.x1 - d.x0) * 0.56
        const inner = dir > 0 ? d.x0 : d.x1
        parts = parts.flatMap((p) => {
          const near = cut(p, 0, -side, -side * deep + 6)
          const farther = cut(p, 0, side, side * deep + 6)
          const parkland = cut(near, -dir, 0, -dir * (inner + dir * wide) + 6)
          const rest = cut(near, dir, 0, dir * (inner + dir * wide) + 6)
          const shape = trim(parkland, side)
          if (shape.length && Math.abs(area(shape)) > 5000) green(d, shape, Math.abs(area(shape)) > 22000 && !parks.some((q) => q.grand))
          else if (parkland.length) return [near, farther]
          return [farther, rest]
        }).filter((p) => p.length)
      }
      // the market square, with blocks all round it
      if (d.id === 'market') {
        const w = clamp(78 * Math.sqrt(d.pins) + 40, 130, 330)
        const h = w * 0.78
        const plaza = box(heart[0], heart[1], w, h, angle)
        const c = Math.cos(angle)
        const s = Math.sin(angle)
        const u = heart[0] * c + heart[1] * s
        const v = -heart[0] * s + heart[1] * c
        parts = parts.flatMap((p) => {
          const beam = cut(cut(p, c, s, u - w / 2), -c, -s, -u - w / 2)
          return [cut(p, -c, -s, -u + w / 2 + 9), cut(p, c, s, u + w / 2 + 9), cut(beam, s, -c, -v + h / 2 + 9), cut(beam, -s, c, v + h / 2 + 9)]
        }).filter((p) => p.length)
        plazas.push({ d: d.id, shape: wind(plaza), at: heart })
        const nx = Math.max(3, Math.round(w / 40))
        const ny = Math.max(2, Math.round(h / 40))
        for (let a = 0; a < nx; a++)
          for (let b = 0; b < ny; b++) {
            const px = (a - (nx - 1) / 2) * (w / nx)
            const py = (b - (ny - 1) / 2) * (h / ny)
            stalls.push({ at: [heart[0] + px * c - py * s, heart[1] + px * s + py * c], angle })
          }
      }
      // the station hall, its platforms, and the line out of town
      if (d.id === 'station') {
        const out = mid >= 0 ? 1 : -1
        const y = heart[1] + side * deepHere * 0.04
        const x = heart[0] - out * (d.x1 - d.x0) * 0.08
        const half = 50
        parts = parts.flatMap((p) => {
          const beam = cut(cut(p, 0, 1, y - half), 0, -1, -y - half)
          return [cut(p, 0, -1, -y + half + 8), cut(p, 0, 1, y + half + 8), cut(beam, -out, 0, -out * x + 44)]
        }).filter((p) => p.length)
        const end = (out * bank.long) / 2
        plazas.push({ d: d.id, shape: wind([[x - out * 34, y - half], [x + out * 30, y - half], [x + out * 30, y + half], [x - out * 34, y + half]]), at: [x, y], bare: true })
        hall = raise(d, box(x, y, 34, 92), 'hall', 20, { mark: true })
        const away = side * 0.34
        for (let k = 0; k < 4; k++) {
          const yk = y + (k - 1.5) * 25
          const meet = y + (k < 2 ? -5 : 5)
          rails.push([[x + out * 18, yk], [x + out * 205, yk], [x + out * 290, meet], [Math.max(Math.abs(end), Math.abs(x) + 300) * out, meet], [Math.max(Math.abs(end), Math.abs(x) + 300) * out + out * 5000, meet + 5000 * away]])
          if (k < 3) raise(d, box(x + out * 110, yk + 12.5, 160, 8), 'platform', 8)
        }
        d.yard = { x, y, out, half, to: x + out * 290 }
      }

      const mine = []
      for (const part of parts) {
        for (const raw of carve(part, { ...spec.block, angle }, rnd, [], lines)) {
          const c = middle(raw)
          if (side * (c[1] - riverY(c[0])) < 0 && shore(c) > -RIVER / 2) continue
          const p = trim(raw, side)
          if (p.length < 3 || Math.abs(area(p)) < spec.block.size * 0.22) continue
          const at = middle(p)
          if (shore(at) > edge(bank, at[0])) continue
          if (d.yard && Math.abs(at[1] - d.yard.y) < d.yard.half && d.yard.out * (at[0] - d.yard.x) > 0) continue
          const lonely = shore(at) > edge(bank, at[0]) - 40
          if (rnd() < (d.id === 'yards' ? 0.03 : 0.06) || (lonely && rnd() < 0.12)) green(d, p, false)
          else mine.push(fill(d, p, spec, angle))
        }
      }
      lanes(d, lines, side)

      // where the pins stand
      let sites = []
      if (d.id === 'market') sites = spread(stalls, d.pins, heart)
      else if (hall) sites = [hall]
      else if (d.id === 'home') {
        const park = parks.filter((p) => p.d === 'home').sort((a, b) => Math.abs(area(b.shape)) - Math.abs(area(a.shape)))[0]
        const to = park ? park.at : heart
        const near = [...mine].sort((a, b) => Math.hypot(a.at[0] - to[0], a.at[1] - to[1]) - Math.hypot(b.at[0] - to[0], b.at[1] - to[1]))
        sites = near.slice(0, d.pins)
      } else {
        // well inside the district if there is room, so that every landing has a city round it
        const roomy = [80, 50, 20].map((by) => mine.filter((b) => b.size > spec.block.size * 0.55 && shore(b.at) < edge(bank, b.at[0]) - by && Math.abs(b.at[0]) < bank.long / 2 - by * 1.6)).find((m) => m.length >= d.pins * 1.6)
        sites = spread(roomy || mine, d.pins, heart)
      }
      // a pin's block is cleared for one larger building
      for (const site of sites) {
        if (site === hall || d.id === 'market') continue
        for (let n = site.first; n < site.last; n++) buildings[n].gone = true
        const turn = axis(site.shape)
        const [w, h] = { home: [40, 25], business: [62, 54], yards: [104, 46], old: [58, 42] }[d.id]
        // the building fits the block: take a rectangle and cut it back to the kerb
        let shape = inset(site.shape, 8)
        const [c, s] = [Math.cos(turn), Math.sin(turn)]
        const [u, v] = [site.at[0] * c + site.at[1] * s, -site.at[0] * s + site.at[1] * c]
        for (const [nx, ny, at] of [[c, s, u - w / 2], [-c, -s, -u - w / 2], [-s, c, v - h / 2], [s, -c, -v - h / 2]]) shape = cut(shape, nx, ny, at)
        if (shape.length < 3 || Math.abs(area(shape)) < 300) shape = inset(site.shape, 4)
        site.mark = true
        for (const q of trees) if (inside(wind(shape), q, -q[2] - 3)) q[2] = 0
        raise(d, shape, d.id === 'home' ? 'house' : d.id === 'business' ? 'tower' : d.id === 'yards' ? 'shed' : 'court', { home: 12, business: 64, yards: 17, old: 20 }[d.id], { mark: true, turn })
        plant(inset(site.shape, 1), Math.min(16, Math.round(site.size / 620)), 5.5, (q) => inside(wind(shape), q, -9))
      }
      for (const stall of stalls) {
        const on = sites.includes(stall)
        if (on || rnd() < 0.8) raise(d, box(stall.at[0], stall.at[1], on ? 24 : 19, on ? 17 : 13, stall.angle), 'stall', 6, { mark: on, turn: stall.angle })
      }
      const at = sites.map((p) => p.at)
      while (at.length < d.pins) at.push([heart[0] + (at.length % 4) * 60 - 90, heart[1] + Math.floor(at.length / 4) * 60 - 60])
      districts.push({ id: d.id, quiet: Boolean(d.quiet), side, heart, pins: at, rise: { home: 12, old: 20, business: 64, yards: 17, market: 6, station: 20 }[d.id], span: [Math.max(d.x0, -bank.long / 2 + 20), Math.min(d.x1, bank.long / 2 - 20)] })
    })
  }

  // main roads: over each bridge and out into the country, and one along each border
  const roads = []
  const ray = (line, y) => [line.x + Math.tan(line.lean) * y, y]
  for (const b of bridges) {
    const far = (bank) => (bank.deep ? edge(bank, b.x) + RIVER : 60)
    const up = ray(b, riverY(b.x) - far(banks[0]))
    const down = ray(b, riverY(b.x) + far(banks[1]))
    const veer = between(-0.5, 0.5)
    const veer2 = between(-0.5, 0.5)
    roads.push({ wide: 20, path: [[up[0] + veer * 1400 - 0, up[1] - 5000], [up[0] + veer * 200, up[1] - 420], up, down, [down[0] + veer2 * 200, down[1] + 420], [down[0] + veer2 * 1400, down[1] + 5000]] })
  }
  for (const bank of banks)
    for (const b of bank.borders) {
      if (bridges.includes(b)) continue
      const y = riverY(b.x) + bank.side * (RIVER / 2 + 6)
      roads.push({ wide: 18, path: [ray(b, y), ray(b, y + bank.side * (edge(bank, b.x) - 10))] })
    }
  const spans = bridges.map((b) => {
    // where the road meets the water, found by walking along it
    let x = b.x
    for (let n = 0; n < 6; n++) x = b.x + Math.tan(b.lean) * riverY(x)
    const l = (RIVER / 2 + 13) * Math.hypot(1, slope(x))
    return [ray(b, riverY(x) - l), ray(b, riverY(x) + l)]
  })

  const water = []
  for (let x = -5200; x <= 5200; x += 26) water.push([x, riverY(x)])

  // fields and woods beyond the last houses
  const wide = length + 1500
  const fields = carve(box(0, 0, wide * 1.5, wide * 1.5, between(-0.3, 0.3)), { size: 52000, aspect: 1.4, gap: 0, angle: between(-0.5, 0.5), wobble: 0.16, sway: 0.09 }, rnd)
    .map((shape) => ({ shape: wind(inset(shape, 3)), kind: rnd() < 0.34 ? 'crop' : rnd() < 0.3 ? 'meadow' : rnd() < 0.16 ? 'wood' : '', turn: axis(shape) }))
    .filter((f) => f.kind && f.shape.length)
  const crowded = (p) => {
    const bank = banks[p[1] > riverY(p[0]) ? 1 : 0]
    return shore(p) < 26 || (bank.deep && shore(p) < edge(bank, p[0]) + 46) || rails.some((r) => Math.abs(p[1] - r[3][1]) < 70 && Math.sign(p[0]) === Math.sign(r[3][0])) || bridges.some((b) => Math.abs(p[0] - ray(b, p[1])[0]) < 60)
  }
  for (const f of fields)
    if (f.kind === 'wood') {
      if (crowded(middle(f.shape))) f.kind = 'meadow'
      else plant(inset(f.shape, 18), 60, 12, crowded)
    }

  // a district's name is written just outside its last houses: these are the places it can take, best first
  for (const d of districts) {
    const [x0, x1] = d.span
    d.outs = [0.5, 0.36, 0.64, 0.22, 0.78, 0.08, 0.92].map((t) => {
      const mx = mix(x0, x1, t)
      let last = 0
      for (const b of [...blocks, ...parks])
        if (b.d === d.id && Math.abs(b.at[0] - mx) < 150) for (const p of b.shape) last = Math.max(last, d.side * p[1])
      return [mx, d.side * ((last || d.side * d.heart[1] + 60) + 26)]
    })
  }

  const bounds = [Infinity, Infinity, -Infinity, -Infinity]
  for (const b of [...blocks, ...parks])
    for (const [x, y] of b.shape) {
      bounds[0] = Math.min(bounds[0], x)
      bounds[1] = Math.min(bounds[1], y)
      bounds[2] = Math.max(bounds[2], x)
      bounds[3] = Math.max(bounds[3], y)
    }

  return {
    river: RIVER,
    riverY,
    water,
    spans,
    roads,
    rails,
    fields,
    blocks,
    parks,
    plazas,
    buildings: buildings.filter((b) => !b.gone),
    trees: trees.filter((q) => q[2]),
    streets: streets.sort((a, b) => b.long - a.long),
    districts,
    bounds,
    // the city lies a little askew on the sheet; north turns with it
    tilt: between(0.05, 0.2) * (rnd() < 0.5 ? -1 : 1),
    north: between(-0.5, 0.5),
  }
}
