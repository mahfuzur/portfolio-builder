// Shells and seed-heads: one for every project. Bands, ribs and coils are counted out by the title.
import { TAU, bow, cut, lerp, mix, on, oval, polar, rad, range } from './pen'
import { leaf, say } from './leaves'

const curve = (a, c, b, n = 14) =>
  range(n + 1).map((i) => {
    const t = i / n
    const u = 1 - t
    return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]
  })

// a tall coiled shell, seen from its mouth
function turret(s, r) {
  const n = r.whole(5, 8)
  const grow = r.between(1.3, 1.52)
  const H = 330
  const W = r.between(88, 118)
  const slope = r.between(0.16, 0.24)
  const bulge = r.between(0.1, 0.24)
  const ribs = r() < 0.55 ? r.whole(7, 11) : 0
  const bands = r.whole(1, 3)
  const tilt = rad(r.between(8, 20)) * r.side()
  const turn = ([x, y]) => [x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt)]
  const T = (pts) => pts.map(turn)
  // heights of the seams, growing downwards
  const steps = range(n).map((i) => Math.pow(grow, i))
  const sum = steps.reduce((a, b) => a + b, 0)
  const ys = [0]
  for (const st of steps) ys.push(ys[ys.length - 1] + (st / sum) * H)
  const half = (y) => W * Math.pow(Math.max(0, y) / H, 0.86) + 2.5
  const seam = (y, k = 1) => {
    const w = half(y)
    const d = w * slope
    return curve([-w * k, y - d], [w * 0.1, y + d * 1.9], [w * k, y + d * 0.75])
  }
  const whorl = (y0, y1) => {
    const a = seam(y0)
    const b = seam(y1)
    const g = (y1 - y0) * bulge * 2
    const l = curve(a[0], [Math.min(a[0][0], b[0][0]) - g, mix(a[0][1], b[0][1], 0.45)], b[0], 8)
    const q = curve(a[14], [Math.max(a[14][0], b[14][0]) + g, mix(a[14][1], b[14][1], 0.5)], b[14], 8)
    return { a, b, l, q }
  }
  // body first, then each coil above it
  const y0 = ys[n]
  const w = half(y0)
  const big = w * 1.24
  const foot = [w * 0.2, y0 + w * 1.9]
  const top = seam(y0 - 2)
  const bodyL = [...curve(top[0], [-big * 1.24, y0 + w * 0.3], [-w * 0.82, y0 + w * 0.92], 12), ...curve([-w * 0.82, y0 + w * 0.92], [-w * 0.42, y0 + w * 1.46], foot, 12).slice(1)]
  const lipTop = top[14]
  const bodyR = curve(lipTop, [big * 1.56, y0 + w * 0.86], [foot[0] + w * 0.04, foot[1] + 1], 22)
  const body = [...top, ...bodyR, ...[...bodyL].reverse()]
  s.solid('body', T(body), 0)
  s.wash('body', T(body), 'a', 0.55)
  s.ink('body', T(bodyL), 1.4)
  s.ink('lip', T(bodyR), 2)
  // growth lines around the body, bending with it
  const grown = []
  for (let i = 1; i < 9; i++) {
    const t = i / 9
    const from = on(top, t * 0.92).p
    const to = on(bodyL, mix(0.45, 1, t)).p
    grown.push(curve(from, [mix(from[0], to[0], 0.4) - w * 0.36 * (1 - t), mix(from[1], to[1], 0.6)], to, 12))
  }
  s.ink('body', T2(grown, turn), ribs ? 0.95 : 0.6, { stage: 2 })
  const band = (u0, u1, tone, a) => {
    const arc = (u) => {
      const p = on(bodyL, u * 0.62).p
      const q = [w * mix(0.62, 0.1, u), y0 + w * mix(0.32, 1.5, u)]
      return curve(p, [mix(p[0], q[0], 0.6), mix(p[1], q[1], 0.5) + w * 0.26], q, 12)
    }
    s.wash('bands', T([...arc(u0), ...arc(u1).reverse()]), tone, a)
    s.ink('bands', [T(arc(u0)), T(arc(u1))], 0.7, { stage: 2 })
    return arc((u0 + u1) / 2)
  }
  let mid
  for (let i = 0; i < bands; i++) {
    const u = mix(0.16, 0.86, bands > 1 ? i / (bands - 1) : 0.4)
    const m = band(u, u + 0.13, i % 2 ? 'c' : 'b', 0.6)
    if (i === 0) mid = m
  }
  s.spot('bands', turn(on(mid, 0.1).p))
  // the mouth
  const c = [w * 0.42, y0 + w * 0.86]
  const mouth = oval(c, w * 0.42, w * 0.82, rad(9), 0, TAU, 32).map(([x, y]) => [x + (y - c[1]) * -0.12, y])
  s.solid('mouth', T(mouth), 0)
  s.wash('mouth', T(mouth), 'shade', 0.62)
  s.wash('mouth', T(oval([c[0] + w * 0.12, c[1] + w * 0.12], w * 0.26, w * 0.6, rad(9))), 'b', 0.55)
  s.ink('mouth', T(mouth), 1.7)
  s.ink('mouth', T(oval([c[0] + 2, c[1]], w * 0.33, w * 0.71, rad(9), 1.9, 4.6)), 0.8, { stage: 2 })
  s.ink('mouth', range(9).map((i) => T([[c[0] - w * 0.33 + i * 3, c[1] - w * (0.34 - i * 0.012)], [c[0] - w * 0.29 + i * 3.4, c[1] + w * (0.5 - i * 0.05)]])), 0.5, { stage: 3, faint: true })
  s.spot('mouth', turn([c[0] + 2, c[1] + w * 0.2]))
  s.spot('lip', turn(on(bodyR, 0.42).p))
  s.spot('body', turn(on(bodyL, 0.3).p))
  for (let i = n - 1; i >= 0; i--) {
    const { a, b, l, q } = whorl(ys[i], ys[i + 1])
    const name = i < Math.ceil(n / 2) - 1 ? 'tip' : 'coils'
    const shape = i ? [...a, ...q.slice(1), ...[...b].reverse().slice(1), ...[...l].reverse().slice(1)] : [[0, -3], ...q.slice(1), ...[...b].reverse().slice(1), ...[...l].reverse().slice(1, -1)]
    s.solid(name, T(shape), 0)
    s.wash(name, T(shape), 'a', 0.55)
    s.ink(name, T(l), 1.25)
    s.ink(name, T(q), 1.8)
    s.ink(name, T(b), 1.25)
    const h = ys[i + 1] - ys[i]
    if (h > 9) {
      const lines = []
      const k = ribs || 6
      for (let j = 1; j < k; j++) {
        const t = j / k
        const f = on(a, t).p
        const e = on(b, t).p
        lines.push(curve(f, [mix(f[0], e[0], 0.5) - (ribs ? 5 : 2), mix(f[1], e[1], 0.5)], e, 5))
      }
      s.ink(name, T2(lines, turn), ribs ? 0.95 : 0.55, { stage: 2 })
      // shade on the right, and the first band carried up the spire
      const dark = []
      for (let j = 0; j < 7; j++) {
        const t = 0.8 + j * 0.026
        dark.push([lerp(on(a, t).p, on(b, t).p, 0.16), lerp(on(a, t).p, on(b, t).p, r.between(0.7, 0.92))])
      }
      s.ink(name, T2(dark, turn), 0.45, { stage: 3, faint: true })
      const lo = range(13).map((j) => lerp(on(a, j / 12).p, on(b, j / 12).p, 0.42))
      const hi = range(13).map((j) => lerp(on(a, j / 12).p, on(b, j / 12).p, 0.74))
      s.wash(name, T([...lo, ...hi.reverse()]), 'b', 0.5)
    }
    s.wash(name, T([...range(7).map((j) => on(a, 0.64 + j * 0.06).p), ...q, ...range(7).map((j) => on(b, 1 - j * 0.06).p)]), 'shade', 0.22)
  }
  s.spot('tip', turn([0, ys[1] * 0.6]))
  s.spot('coils', turn(on(whorl(ys[n - 1], ys[n]).l, 0.5).p))
  return { name: `coiled shell of ${say(n + 1)} turns`, order: ['tip', 'mouth', 'coils', 'bands', 'lip', 'body'] }
}
const T2 = (lines, turn) => lines.map((l) => l.map(turn))

// a fan with ribs running out from its hinge
function fan(s, r) {
  const n = r.whole(9, 15)
  const spread = rad(r.between(68, 80))
  const R = 200
  const tall = r.between(1, 1.16)
  const round = r.between(0.2, 0.32)
  const step = (spread * 2) / n
  const o = [0, 0]
  const reach = (a) => R * (1 - round * Math.pow(Math.abs(a) / spread, 2.4))
  const at = (a, k) => {
    const p = polar(o, a, reach(a) * k)
    return [p[0], p[1] * tall]
  }
  const edge = (from, to, k = 1, puff = 0.045) =>
    range(to - from).flatMap((j) => {
      const a0 = -spread + (from + j) * step
      return range(9).map((i) => at(a0 + (step * i) / 8, k * (1 + puff * Math.sin((Math.PI * i) / 8))))
    })
  const whole = [o, ...edge(0, n), o]
  s.solid('fan', whole, 0)
  s.wash('fan', whole, 'a', 0.5)
  // ears at the hinge
  for (const side of [-1, 1]) {
    const name = side < 0 ? 'leftear' : 'rightear'
    const k = side < 0 ? 1 : r.between(0.72, 1)
    const ear = [[0, 8], [side * 70 * k, 12], [side * 62 * k, -26], ...cut([at(side * spread, 0.32), at(side * spread, 0)], 0, 1, 4)]
    s.solid(name, ear, 0)
    s.ink(name, ear, 1.35)
    s.ink(name, range(5).map((i) => [[side * (14 + i * 11) * k, 9], [side * (24 + i * 9) * k, -17]]), 0.6, { stage: 2 })
    s.wash(name, ear, 'c', 0.6)
    s.spot(name, [side * 52 * k, -2])
  }
  const third = Math.max(2, Math.round(n / 3))
  s.ink('rim', edge(0, n), 1.6)
  s.ink('fan', [at(-spread, 1), o], 1.4)
  s.ink('fan', [at(spread, 1), o], 1.9)
  const ribs = []
  for (let i = 1; i < n; i++) {
    const a = -spread + i * step
    ribs.push([at(a, 0.07), at(a, 0.5), at(a, 0.985)])
  }
  s.ink('ribs', ribs, 1, { stage: 2 })
  // each rib is round: a little shade down one side of it
  const hatch = []
  for (let i = 0; i < n; i++) {
    const a = -spread + (i + 0.72) * step
    s.wash('ribs', [at(a - step * 0.06, 0.12), at(a - step * 0.2, 1), at(a + step * 0.24, 0.99)], 'shade', 0.22)
    for (let j = 0; j < 9; j++) {
      const k = 0.36 + j * 0.068
      hatch.push([at(a - step * r.between(0, 0.22), k), at(a + step * 0.2, k - 0.012)])
    }
  }
  s.ink('fan', hatch, 0.45, { stage: 3, faint: true })
  // rings of growth, and bands of colour between some of them
  const rings = r.whole(3, 5)
  const ks = range(rings).map((i) => mix(0.36, 0.88, i / (rings - 1)))
  ks.forEach((k, i) => {
    s.ink('rings', edge(0, n, k, 0.03), 0.8, { stage: 2 })
    if (i % 2 === 0) s.wash('rings', [...edge(0, n, k, 0.03), ...edge(0, n, k + 0.09, 0.03).reverse()], 'b', 0.6)
  })
  s.spot('rim', at(-spread + step * (n - third + 0.5), 1))
  s.spot('ribs', at(-spread + step * Math.floor(n * 0.56), 0.62))
  s.spot('rings', at(-spread + step * 1.6, ks[rings - 2] + 0.03))
  s.spot('fan', at(-spread * 0.98, 0.42))
  return { name: `fan shell with ${say(n)} ribs`, order: ['rim', 'rings', 'rightear', 'leftear', 'ribs', 'fan'] }
}

// a flat coil cut through, to show its rooms
function chambered(s, r) {
  const turns = r.between(2.3, 2.9)
  const g = r.between(0.165, 0.195)
  const per = r.whole(9, 14)
  const flip = r.side()
  const start = r.between(-0.5, 0.2)
  const A = (t) => start - t * TAU
  const out = (t) => 178 * Math.exp(-g * t * TAU)
  const P = (a, d) => [Math.cos(a) * d * flip, Math.sin(a) * d]
  const line = (f, t0, t1, n) => range(n + 1).map((i) => P(A(mix(t0, t1, i / n)), f(mix(t0, t1, i / n))))
  const inner = (t) => out(t + 1) * 1.0
  const shell = [...line(out, 0, 1, 90), ...line(inner, 0, 0.02, 2).reverse()]
  s.solid('wall', line(out, 0, 1, 90), 0)
  s.wash('wall', line(out, 0, 1, 90), 'a', 0.5)
  const openTo = 0.3
  const rooms = []
  for (let t = openTo; t < turns - 1; t += 1 / per) rooms.push(t)
  const wallAt = (t) => curve(P(A(t), out(t) * 0.97), P(A(t + 0.052), mix(out(t), inner(t), 0.5) * 1.02), P(A(t + 0.012), inner(t)), 8)
  rooms.forEach((t, i) => {
    const name = t < openTo + 0.42 ? 'rooms' : t < openTo + 0.85 ? 'oldrooms' : 'heart'
    s.ink(name, wallAt(t), t < 1 ? 1.35 : 0.85, { stage: 2 })
    if (i < rooms.length - 1) {
      const next = Math.min(rooms[i + 1], turns)
      s.wash(name, [...wallAt(t), ...line(inner, t, next, 3), ...wallAt(next).reverse(), ...line(out, t, next, 5).map(([x, y]) => [x * 0.97, y * 0.97]).reverse()], i % 2 ? 'b' : 'c', i % 2 ? 0.6 : 0.36)
    }
    // the small tube that joins one room to the next
    const m = P(A(t + 0.03), mix(out(t), inner(t), 0.5))
    s.ink('tube', oval(m, 2.6, 2.6, 0, 0, TAU, 8), 0.8, { stage: 3 })
    if (t < 1.1) {
      const lines = range(4).map((j) => {
        const u = t + 0.012 + j * 0.008
        return [P(A(u), mix(out(u), inner(u), 0.12)), P(A(u + 0.012), mix(out(u), inner(u), 0.34))]
      })
      s.ink(name, lines, 0.45, { stage: 3, faint: true })
    }
  })
  // the open mouth
  const mouth = [...line(out, 0, openTo, 30), ...wallAt(openTo).slice(1), ...line(inner, 0, openTo, 24).reverse()]
  s.wash('mouth', mouth, 'shade', 0.24)
  const lip = curve(P(A(0), out(0)), P(A(-0.035), mix(out(0), inner(0), 0.42)), P(A(0), inner(0)), 10)
  s.ink('mouth', lip, 1.7)
  s.ink('mouth', range(7).map((i) => line((t) => mix(out(t), inner(t), 0.12 + i * 0.05), 0.02 + i * 0.012, 0.24 - i * 0.018, 10)), 0.5, { stage: 3, faint: true })
  s.ink('wall', line(out, 0, 1.02, 90), 2)
  s.ink('wall', line((t) => out(t) * 0.97, 0.005, 1, 80), 0.8, { stage: 2 })
  s.ink('heart', line(out, 1, turns, 90), 1.3)
  s.wash('heart', oval([0, 0], out(1.72), out(1.72)), 'b', 0.4)
  // flame marks on the outside edge
  const flames = r.whole(5, 8)
  for (let i = 0; i < flames; i++) {
    const t = 0.36 + (i / flames) * 0.6
    s.wash('wall', [...line(out, t, t + 0.035, 4), P(A(t + 0.05), out(t) * 0.86)], 'b', 0.75)
  }
  void shell
  s.spot('mouth', P(A(0.1), mix(out(0.1), inner(0.1), 0.45)))
  s.spot('rooms', P(A(openTo + 0.2), mix(out(openTo + 0.2), inner(openTo + 0.2), 0.4)))
  s.spot('oldrooms', P(A(openTo + 0.62), mix(out(openTo + 0.62), inner(openTo + 0.62), 0.4)))
  s.spot('heart', P(A(1.9), out(1.9)))
  s.spot('wall', P(A(0.42), out(0.42)))
  s.spot('tube', P(A(rooms[1] + 0.03), mix(out(rooms[1]), inner(rooms[1]), 0.5)))
  return { name: `chambered coil of ${say(rooms.length)} rooms`, order: ['mouth', 'heart', 'rooms', 'wall', 'oldrooms', 'tube'] }
}

function stem(s, part, line, w, hairs, r) {
  const half = () => w
  const l = line.map((_, i) => polar(line[i], on(line, i / (line.length - 1)).a - Math.PI / 2, half()))
  const q = line.map((_, i) => polar(line[i], on(line, i / (line.length - 1)).a + Math.PI / 2, half()))
  s.solid(part, [...l, ...[...q].reverse()], 0, { stage: 0 })
  s.ink(part, l, 1, { stage: 0 })
  s.ink(part, q, 1.45, { stage: 0 })
  s.wash(part, [...l, ...[...q].reverse()], 'c', 0.6)
  if (!hairs) return
  const lines = range(hairs).flatMap((i) =>
    [-1, 1].map((side) => {
      const { p, a } = on(line, mix(0.05, 0.92, (i + r() * 0.7) / hairs))
      const f = polar(p, a + (side * Math.PI) / 2, w)
      return [f, polar(f, a + side * 1.2, r.between(5, 10))]
    })
  )
  s.ink(part, lines, 0.6, { stage: 3 })
}

// a globe of parachutes, a few of them already leaving
function globe(s, r) {
  const n = r.whole(26, 38)
  const R = r.between(118, 136)
  const wind = r.side()
  const st = bow([wind * -26, 270], [0, 18], 0.05 * wind, 24)
  stem(s, 'stem', st, 3.4, 0, r)
  s.spot('stem', on(st, 0.35).p)
  s.wash('globe', oval([0, 0], R * 0.98, R * 0.98), 'c', 0.3)
  s.wash('globe', oval([wind * -14, 12], R * 0.62, R * 0.62), 'a', 0.22)
  const tuft = (part, c, a, size, w) => {
    const k = r.whole(7, 9)
    s.ink(part, range(k).map((i) => bow(c, polar(c, a + mix(-1.25, 1.25, i / (k - 1)), size * r.between(0.85, 1.08)), 0.06, 4)), w, { stage: 2 })
  }
  // back rays first, then the ones that face us
  const gone = Math.round(n * 0.7)
  const rays = range(n).map((i) => ({ a: (i / n) * TAU + r.between(-0.06, 0.06), d: r.between(0.86, 1.02) }))
  const lines = { upper: [], lower: [] }
  rays.forEach(({ a, d }, i) => {
    if (i === gone || i === gone + 1) return
    const up = Math.cos(a) > 0
    const p = polar([0, 0], a, R * d * 0.78)
    lines[up ? 'upper' : 'lower'].push(bow(polar([0, 0], a, 15), p, 0.03, 5))
    tuft(up ? 'upper' : 'lower', p, a, R * 0.23, 0.62)
  })
  range(Math.round(n * 0.55)).forEach((i) => {
    const a = (i / Math.round(n * 0.55)) * TAU + 0.3
    const d = r.between(0.42, 0.62)
    const p = polar([0, 0], a, R * d)
    lines[Math.cos(a) > 0 ? 'upper' : 'lower'].push([polar([0, 0], a, 14), p])
    tuft(Math.cos(a) > 0 ? 'upper' : 'lower', p, a, R * 0.19, 0.5)
  })
  s.ink('upper', lines.upper, 0.75, { stage: 1 })
  s.ink('lower', lines.lower, 0.75, { stage: 1 })
  s.spot('upper', polar([0, 0], wind * -0.6, R * 0.94))
  s.spot('lower', polar([0, 0], wind * -2.1, R * 0.92))
  // the head they grow from, studded with seeds
  const head = oval([0, 2], 17, 16)
  s.solid('head', head, 0)
  s.ink('head', head, 1.4)
  s.wash('head', head, 'b', 0.85)
  s.ink('head', range(26).map((i) => {
    const a = i * 2.4
    const d = 2.7 * Math.sqrt(i)
    const c = [Math.cos(a) * d, 2 + Math.sin(a) * d]
    return [c, [c[0] + 1.4, c[1] + 2.4]]
  }), 1, { stage: 3 })
  s.spot('head', [0, 2])
  const bracts = range(7).map((i) => {
    const a = Math.PI + mix(-1.15, 1.15, i / 6)
    return bow(polar([0, 2], a, 15), polar([0, 6], a, 33), (i - 3) * 0.05, 6)
  })
  s.ink('collar', bracts, 1.5)
  s.wash('collar', [polar([0, 2], Math.PI - 1.1, 14), polar([0, 6], Math.PI - 0.9, 30), [0, 28], polar([0, 6], Math.PI + 0.9, 30), polar([0, 2], Math.PI + 1.1, 14)], 'c', 0.6)
  s.spot('collar', polar([0, 6], Math.PI + wind * 0.7, 30))
  range(r.whole(2, 4)).forEach((i) => {
    const c = [wind * (R + 22 + i * 21), -R * 0.45 - i * 50 + r.between(-14, 14)]
    const a = wind * r.between(0.3, 0.8)
    const seed = polar(c, a + Math.PI, 40)
    s.ink('adrift', bow(seed, c, 0.08, 5), 0.85)
    tuft('adrift', c, a, 27, 0.7)
    const grain = [...bow(seed, polar(seed, a + Math.PI, 13), 0.24, 6), ...bow(polar(seed, a + Math.PI, 13), seed, 0.24, 6)]
    s.solid('adrift', grain, 1.1)
    s.wash('adrift', grain, 'b', 0.8)
    if (i === 0) s.spot('adrift', c)
  })
  return { name: 'globe of drifting seeds', order: ['adrift', 'head', 'lower', 'stem', 'upper', 'collar'] }
}

// a dry pod with a crown on it
function pod(s, r) {
  const wide = r.between(66, 88)
  const tall = r.between(92, 122)
  const ribs = r.whole(5, 8)
  const rays = r.whole(8, 13)
  const st = bow([r.between(-40, 40), 300], [0, tall + 6], r.between(-0.08, 0.08), 24)
  stem(s, 'stem', st, 3.6, r() < 0.6 ? 22 : 0, r)
  s.spot('stem', on(st, 0.4).p)
  const half = (t) => wide * Math.pow(Math.sin(Math.PI * Math.pow(mix(0.14, 0.965, t), 0.86)), 0.62)
  const Y = (t) => mix(-tall, tall, t)
  const side = (k) => range(33).map((i) => [half(i / 32) * k, Y(i / 32)])
  const whole = [...side(-1), ...side(1).reverse()]
  s.solid('pod', whole, 0)
  s.ink('pod', side(-1), 1.4)
  s.ink('pod', side(1), 2)
  s.wash('pod', whole, 'a', 0.62)
  const lines = range(ribs).map((i) => side(Math.sin(mix(-1.2, 1.2, (i + 0.5) / ribs))))
  s.ink('ribs', lines, 0.95, { stage: 2 })
  range(ribs).forEach((i) => {
    if (i % 2) return
    const a = Math.sin(mix(-1.2, 1.2, (i + 0.5) / ribs))
    const b = Math.sin(mix(-1.2, 1.2, (i + 1.1) / ribs))
    s.wash('ribs', [...side(a), ...side(b).reverse()], 'b', 0.5)
  })
  s.wash('pod', [...side(0.45), ...side(1).reverse()], 'shade', 0.24)
  s.ink('pod', range(24).map((i) => {
    const t = mix(0.12, 0.9, i / 23)
    return [[half(t) * r.between(0.6, 0.76), Y(t)], [half(t) * 0.95, Y(t) - 4]]
  }), 0.5, { stage: 3, faint: true })
  s.spot('ribs', [half(0.5) * Math.sin(mix(-1.2, 1.2, 1.5 / ribs)), Y(0.5)])
  s.spot('pod', [half(0.72) * 0.9, Y(0.72)])
  // windows under the crown, where seed falls out
  const holes = range(5).map((i) => mix(-0.72, 0.72, i / 4))
  for (const k of holes) {
    const c = [half(0.12) * k, Y(0.13) + 5 * (1 - k * k)]
    const o = oval(c, 7.5 * (1 - Math.abs(k) * 0.45), 8.5)
    s.solid('windows', o, 1.1)
    s.wash('windows', o, 'shade', 0.85)
  }
  s.spot('windows', [half(0.12) * -0.72, Y(0.13)])
  const lid = wide * 0.98
  const crown = range(rays * 8 + 1).map((i) => {
    const a = (i / (rays * 8)) * TAU
    const k = 1 + 0.13 * Math.cos(a * rays)
    return [Math.cos(a) * lid * k, -tall - 13 + Math.sin(a) * 21 * k]
  })
  s.solid('crown', crown, 0)
  s.ink('crown', crown, 1.6)
  s.wash('crown', crown, 'b', 0.62)
  s.ink('crown', range(rays).map((i) => {
    const a = (i / rays) * TAU
    return [[0, -tall - 15], [Math.cos(a) * lid * 0.98, -tall - 13 + Math.sin(a) * 20.5]]
  }), 1.1, { stage: 2 })
  s.solid('crown', oval([0, -tall - 16], 8, 4), 1)
  s.spot('crown', [lid * 0.86, -tall - 15])
  const ring = oval([0, tall + 3], 15, 6)
  s.solid('ring', ring, 1.4)
  s.wash('ring', ring, 'c', 0.7)
  s.spot('ring', [-13, tall + 4])
  // a few seeds, already out
  const fallen = range(r.whole(4, 7)).map((i) => [wide + 26 + (i % 3) * 13 + r.between(-3, 3), -tall * 0.2 + i * 19])
  for (const c of fallen) {
    const o = oval(c, 4.2, 3, r() * 3)
    s.solid('seeds', o, 0.9)
    s.wash('seeds', o, 'b', 0.8)
  }
  s.spot('seeds', fallen[1])
  return { name: `crowned pod of ${say(rays)} rays`, order: ['crown', 'windows', 'stem', 'ribs', 'seeds', 'pod', 'ring'] }
}

// a scaly head in a ruff of bracts
function cone(s, r) {
  const wide = r.between(66, 82)
  const tall = r.between(118, 142)
  const rows = r.whole(9, 12)
  const across = r.whole(6, 8)
  const st = bow([r.between(-34, 34), 310], [0, tall - 6], r.between(-0.07, 0.07), 24)
  stem(s, 'stem', st, 4, 14, r)
  s.spot('stem', on(st, 0.42).p)
  const long = r.between(118, 165)
  const ruff = r.whole(3, 4)
  for (const side of [-1, 1])
    for (let i = ruff - 1; i >= 0; i--) {
      const base = [side * 10, tall - 4]
      const a = side * mix(0.75, 1.9, i / (ruff - 1))
      const l = bow(base, polar(base, a, long * mix(1, 0.6, i / (ruff - 1))), -side * 0.24, 20)
      leaf(s, side < 0 ? 'leftbract' : 'rightbract', l, 8.5, r, { veins: 3, tone: 'c', wide: 0.3 })
      if (i === 0) s.spot(side < 0 ? 'leftbract' : 'rightbract', on(l, 0.74).p)
    }
  const half = (t) => wide * Math.pow(Math.sin(Math.PI * Math.pow(mix(0.045, 0.93, t), 0.8)), 0.66)
  const Y = (t) => mix(-tall, tall, t)
  const side = (k) => range(33).map((i) => [half(i / 32) * k, Y(i / 32)])
  s.solid('scales', [...side(-1), ...side(1).reverse()], 0)
  s.wash('scales', [...side(-1), ...side(1).reverse()], 'a', 0.6)
  for (let j = 0; j < rows; j++) {
    const t = mix(0.02, 0.93, j / (rows - 1))
    const name = j < 3 ? 'crown' : j > rows - 4 ? 'lowscales' : 'scales'
    const lines = []
    const h = ((tall * 2) / rows) * 1.05
    for (let i = 0; i <= across; i++) {
      const u = (i + (j % 2 ? 0.5 : 0)) / across
      if (u > 1) continue
      const a = mix(-1.35, 1.35, u)
      const w = (half(t) * 1.5) / across
      const c = [half(t) * Math.sin(a), Y(t)]
      const lean = Math.sin(a) * 0.55
      const k = Math.max(0.3, Math.cos(a))
      const l = [c[0] - w * k, c[1] + h * 0.5]
      const q = [c[0] + w * k, c[1] + h * 0.5]
      const tip = [c[0] + lean * h * 0.7, c[1] - h * 0.62]
      const shape = [...curve(l, [l[0] - w * 0.1 + lean * 5, c[1] - h * 0.2], tip, 6), ...curve(tip, [q[0] + w * 0.1 + lean * 5, c[1] - h * 0.2], q, 6)]
      s.solid(name, shape, 0)
      lines.push(shape)
      lines.push([tip, [tip[0] + lean * 11, tip[1] - 9]])
      if ((i + j) % 2) s.wash(name, shape, 'b', 0.55)
    }
    s.ink(name, lines, 1, { stage: j % 2 ? 1 : 2 })
  }
  s.wash('scales', [...side(0.4), ...side(1).reverse()], 'shade', 0.24)
  s.spot('crown', [6, -tall + 4])
  s.spot('scales', [-half(0.45) * 0.82, Y(0.45)])
  s.spot('lowscales', [half(0.8) * 0.8, Y(0.8)])
  return { name: `scaled seed-head in ${say(rows)} rows`, order: ['crown', 'leftbract', 'scales', 'stem', 'rightbract', 'lowscales'] }
}

export const SHELLS = [turret, fan, chambered, globe, pod, cone]
