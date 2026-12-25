// Leaves and sprays: one for every job. No leaf here belongs to a real plant.
import { blade, bow, cut, leafShape, mix, on, oval, polar, rad, range } from './pen'

// one whole leaf along a line: outline, midrib, side veins, shade and colour
export function leaf(s, part, line, width, r, { veins = 7, teeth = 0, tone = 'a', a = 0.62, wide = 0.42, q = 0.9, w = 1.15, detail = true, veinPart = part } = {}) {
  const shape = leafShape(width, wide, q)
  const count = Math.max(8, veins * 2 + 3)
  const cutIn = teeth ? (t) => shape(t) * (1 - teeth * (1 - ((t * count) % 1))) : shape
  const n = teeth ? count * 6 : 30
  const left = blade(line, cutIn, { side: -1, n })
  const right = blade(line, cutIn, { side: 1, n })
  const all = [...left, ...[...right].reverse()]
  s.solid(part, all, 0)
  s.ink(part, left, w)
  s.ink(part, right, w)
  s.wash(part, all, tone, a)
  if (!detail) {
    s.ink(part, cut(line, 0, 0.94), w * 0.7, { stage: 2 })
    return { left, right }
  }
  // the lower side sits in shade
  s.ink(part, blade(line, (t) => cutIn(t) - 0.6, { side: 1, from: 0.18, to: 0.8 }), w * 1.5, { stage: 2 })
  s.wash(part, [...cut(line, 0.04, 0.96, 20), ...blade(line, (t) => shape(t) * 0.92, { side: 1, from: 0.04, to: 0.96, n: 20 }).reverse()], 'shade', 0.16)
  s.ink(part, cut(line, 0, 0.97, 20), w * 1.05, { stage: 2 })
  const ribs = []
  const hatch = []
  for (let i = 1; i <= veins; i++) {
    const t = mix(0.08, 0.86, i / (veins + 0.6))
    for (const side of [-1, 1]) {
      const from = on(line, t).p
      const end = blade(line, (u) => shape(u) * 0.88, { side, from: Math.min(0.97, t + 0.11), to: 1, n: 2 })[0]
      ribs.push(bow(from, end, 0.09 * side, 6))
      if (side === 1 && width > 16)
        for (const k of [0.3, 0.55]) {
          const f = on(line, t + k * 0.06).p
          const e = blade(line, (u) => shape(u) * (0.5 + r() * 0.22), { side, from: Math.min(0.96, t + 0.05 + k * 0.08), to: 1, n: 2 })[0]
          hatch.push(bow(lerpish(f, e, 0.25), e, 0.09, 4))
        }
    }
  }
  s.ink(veinPart, ribs, w * 0.62, { stage: 2 })
  if (hatch.length) s.ink(part, hatch, 0.45, { stage: 3, faint: true })
  return { left, right }
}
const lerpish = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)]

function stalk(s, part, line, w0, w1, tone = 'c') {
  const half = (t) => mix(w0, w1, t)
  const l = blade(line, half, { side: -1, n: 16 })
  const r = blade(line, half, { side: 1, n: 16 })
  s.solid(part, [...l, ...[...r].reverse()], 0, { stage: 0 })
  s.ink(part, l, 1, { stage: 0 })
  s.ink(part, r, 1.35, { stage: 0 })
  s.wash(part, [...l, ...[...r].reverse()], tone, 0.6)
}

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen']
export const say = (n) => WORDS[n] || String(n)

function lobed(s, r) {
  const n = r.pick([3, 5, 5, 7, 7, 9])
  const half = (n - 1) / 2
  const gap = rad(n === 3 ? r.between(56, 66) : n === 5 ? r.between(44, 52) : n === 7 ? r.between(34, 39) : 29)
  const L = 250
  const sharp = r.between(0.85, 1.9)
  const deep = r.between(0.72, 1.12) * (n === 3 ? 0.85 : 1)
  const lean = r.between(-0.12, 0.12)
  const teeth = r() < 0.6 ? r.between(0.05, 0.1) : 0
  const lobes = range(n).map((i) => {
    const k = i - half
    return { a: k * gap + lean, len: L * (1 - 0.42 * Math.pow(Math.abs(k) / (half || 1), 1.35)) * r.between(0.95, 1.05), k }
  })
  const reach = (a) => {
    let best = 0
    for (const l of lobes) {
      const x = Math.abs(a - l.a) / gap
      if (x < 1) best = Math.max(best, l.len * (1 - deep * Math.pow(x, sharp)))
    }
    if (teeth) best *= 1 - teeth * ((Math.abs(a - lean) * (17 + n)) % 1)
    return best
  }
  const end = half * gap + gap * 0.86
  const o = [0, 0]
  const rim = (from, to, steps) => range(steps + 1).map((i) => polar(o, mix(from, to, i / steps), reach(mix(from, to, i / steps))))
  const whole = [o, ...rim(lean - end, lean + end, n * 72)]
  s.solid('veins', whole, 0)
  s.wash('veins', whole, 'a', 0.58)
  stalk(s, 'stalk', bow([lean * 60 + r.between(-34, 34), 178], [0, 4], r.between(-0.12, 0.12)), 4.6, 2.6)
  const side = []
  const hatch = []
  lobes.forEach((l, i) => {
    const name = `lobe${i}`
    const from = i === 0 ? lean - end : l.a - gap / 2
    const to = i === n - 1 ? lean + end : l.a + gap / 2
    const edge = rim(from, to, 72)
    s.ink(name, i === 0 ? [o, ...edge] : i === n - 1 ? [...edge, o] : edge, 1.25)
    s.ink(name, rim(l.a + 0.03, Math.min(to, l.a + gap * 0.42), 34).map(([x, y]) => [x * 0.992, y * 0.992]), 1.9, { stage: 2 })
    const tip = polar(o, l.a, l.len * 0.955)
    const rib = bow(o, tip, 0.045 * Math.sign(l.k || lean), 20)
    s.ink(name, rib, 1.25, { stage: 2 })
    // half of each lobe takes a second wash
    s.wash(name, [...rib, ...rim(l.a, l.a + gap * 0.46, 14), o], i % 2 ? 'b' : 'shade', i % 2 ? 0.3 : 0.17)
    s.spot(name, polar(o, l.a, l.len * 0.8))
    for (let j = 0; j < 6; j++) {
      const t = 0.3 + j * 0.115
      const p = on(rib, t).p
      for (const d of [-1, 1]) {
        const a = l.a + d * 0.62
        let len = 0
        while (len < 90) {
          const q = polar(p, a, len + 4)
          if (Math.hypot(q[0], q[1]) > reach(Math.atan2(q[0], -q[1])) * 0.93) break
          len += 4
        }
        if (len > 10) side.push(bow(p, polar(p, a, len), d * -0.1, 6))
        if (d === 1 && len > 22) for (const k of [0.028, 0.06]) hatch.push(bow(polar(on(rib, t + k).p, a, len * 0.3), polar(on(rib, t + k).p, a, len * 0.72), -0.08, 4))
      }
    }
  })
  s.ink('veins', side, 0.66, { stage: 2 })
  s.ink('veins', hatch, 0.42, { stage: 3, faint: true })
  s.spot('veins', polar(o, lobes[0].a * 0.5 + 0.18, 74))
  s.spot('stalk', [lean * 40, 118])
  const order = [`lobe${half}`, 'stalk', 'lobe0', `lobe${n - 1}`, 'veins', ...lobes.map((_, i) => `lobe${i}`)]
  return { name: `${say(n)}-lobed leaf`, order }
}

function broad(s, r) {
  const line = bow([0, 0], [r.between(-60, 60), -390], r.between(-0.2, 0.2), 40)
  const width = r.between(84, 124)
  const teeth = r() < 0.65 ? r.between(0.06, 0.13) : 0
  const veins = r.whole(8, 12)
  const wide = r.between(0.32, 0.54)
  const shape = leafShape(width, wide, 0.92)
  const count = veins * 2 + 4
  const edge = (t) => shape(t) * (teeth ? 1 - teeth * (1 - ((t * count) % 1)) : 1)
  const N = count * 6
  const whole = [...blade(line, edge, { side: -1, n: N }), ...blade(line, edge, { side: 1, n: N }).reverse()]
  s.solid('blade', whole, 0)
  s.wash('blade', whole, 'a', 0.6)
  stalk(s, 'stalk', bow([-line[40][0] * 0.4, 104], [0, 2], -0.1), 4.4, 2.6)
  s.ink('left', blade(line, edge, { side: -1, from: 0, to: 0.72, n: Math.round(N * 0.72) }), 1.25)
  s.ink('right', blade(line, edge, { side: 1, from: 0, to: 0.72, n: Math.round(N * 0.72) }), 1.7)
  s.ink('tip', [...blade(line, edge, { side: -1, from: 0.72, to: 1, n: 60 }), ...blade(line, edge, { side: 1, from: 0.72, to: 1, n: 60 }).reverse()], 1.35)
  s.ink('blade', cut(line, 0, 0.98, 30), 1.5, { stage: 2 })
  s.ink('blade', cut(line, 0, 0.6, 20).map(([x, y]) => [x + 3.2, y]), 0.8, { stage: 2 })
  // pale blotches or bands between the veins, on some leaves
  const banded = r() < 0.5
  const veinsOf = { left: [], right: [], tip: [] }
  const hatch = []
  for (let i = 1; i <= veins; i++) {
    const t = mix(0.03, 0.88, i / (veins + 0.5))
    for (const side of [-1, 1]) {
      const name = t > 0.68 ? 'tip' : side < 0 ? 'left' : 'right'
      const f = on(line, t).p
      const e = blade(line, (u) => shape(u) * 0.9, { side, from: Math.min(0.975, t + 0.1), to: 1, n: 2 })[0]
      veinsOf[name].push(bow(f, e, 0.1 * side, 8))
      const next = Math.min(0.97, t + 0.055)
      const f2 = on(line, next).p
      const e2 = blade(line, (u) => shape(u) * 0.86, { side, from: Math.min(0.985, next + 0.1), to: 1, n: 2 })[0]
      if (banded && i % 2) s.wash(name, [...bow(f, e, 0.1 * side, 6), ...bow(e2, f2, -0.1 * side, 6)], 'b', 0.42)
      for (const k of [0.25, 0.5, 0.75]) {
        const a = [mix(f[0], f2[0], k), mix(f[1], f2[1], k)]
        const b = [mix(e[0], e2[0], k), mix(e[1], e2[1], k)]
        const [k0, k1] = side > 0 ? [0.3, r.between(0.62, 0.9)] : [r.between(0.62, 0.75), 0.93]
        hatch.push([lerpish(a, b, k0), lerpish(a, b, k1)])
      }
    }
  }
  for (const [k, v] of Object.entries(veinsOf)) if (v.length) s.ink(k, v, 0.75, { stage: 2 })
  s.ink('blade', hatch, 0.42, { stage: 3, faint: true })
  s.wash('right', [...cut(line, 0.03, 0.97, 20), ...blade(line, (t) => shape(t) * 0.95, { side: 1, from: 0.03, to: 0.97, n: 20 }).reverse()], 'shade', 0.17)
  s.spot('tip', on(line, 0.93).p)
  s.spot('left', blade(line, (t) => edge(t) * 0.94, { side: -1, from: 0.46, to: 1, n: 2 })[0])
  s.spot('right', blade(line, (t) => edge(t) * 0.94, { side: 1, from: 0.32, to: 1, n: 2 })[0])
  s.spot('blade', on(line, 0.2).p)
  s.spot('stalk', on(bow([-line[40][0] * 0.4, 104], [0, 2], -0.1), 0.3).p)
  return { name: teeth ? 'toothed leaf' : 'smooth-edged leaf', order: ['tip', 'stalk', 'left', 'right', 'blade'] }
}

function pinnate(s, r) {
  const pairs = r.whole(4, 7)
  const line = bow([0, 0], [r.between(-70, 70), -330], r.between(-0.16, 0.16), 40)
  const step = r() < 0.5 ? 0.055 : 0
  const len = r.between(104, 132) * (pairs > 5 ? 0.92 : 1)
  const wid = len * r.between(0.17, 0.25)
  const out = r.between(0.85, 1.12)
  const teeth = r() < 0.4 ? 0.12 : 0
  stalk(s, 'stem', [...bow([-line[40][0] * 0.35, 92], [0, 0], -0.06, 12), ...line.slice(1)], 3.8, 1.3)
  s.spot('stem', on(bow([-line[40][0] * 0.35, 92], [0, 0], -0.06, 12), 0.35).p)
  const names = {}
  for (let i = 0; i < pairs; i++) {
    for (const side of [-1, 1]) {
      const t = mix(0.1, 0.9, i / pairs) + (side > 0 ? step : 0)
      const { p, a } = on(line, t)
      const size = len * (1 - 0.5 * Math.pow(Math.abs(t - 0.38) / 0.62, 1.6)) * r.between(0.94, 1.05)
      const dir = a + side * (out - t * 0.25)
      const base = polar(p, dir, 7)
      const l = bow(base, polar(base, dir - side * 0.12, size), -0.13 * side, 20)
      const upper = i >= pairs / 2
      const name = `${upper ? 'upper' : 'lower'}${side < 0 ? 'left' : 'right'}`
      s.ink(name, [p, base], 1.5, { stage: 0 })
      leaf(s, name, l, wid * (size / len), r, { veins: 5, teeth, tone: (i + (side > 0 ? 1 : 0)) % 3 === 2 ? 'b' : 'a' })
      if (!names[name] || upper === false) names[name] = on(l, 0.72).p
    }
  }
  const top = on(line, 1)
  leaf(s, 'top', bow(top.p, polar(top.p, top.a, len * 0.95), 0.05, 20), wid * 1.1, r, { veins: 5, teeth, tone: 'b' })
  s.spot('top', polar(top.p, top.a, len * 0.72))
  for (const [k, p] of Object.entries(names)) s.spot(k, p)
  return { name: `spray of ${say(pairs * 2 + 1)} leaflets`, order: ['top', 'lowerleft', 'upperright', 'stem', 'upperleft', 'lowerright'] }
}

export function berry(s, part, c, size, r, tone) {
  const ring = oval(c, size, size * 0.97, 0, -1, 5.4)
  s.solid(part, ring, 0)
  s.ink(part, ring, 1.15)
  s.wash(part, oval(c, size, size), tone, 0.72)
  s.wash(part, [...oval(c, size * 0.95, size * 0.95, 0, 0.1, 2.6, 10), ...oval([c[0] - size * 0.25, c[1] - size * 0.25], size * 0.9, size * 0.9, 0, 2.2, 0.4, 8)], 'shade', 0.3)
  s.ink(part, [oval(c, size * 0.72, size * 0.72, 0, 0.3, 1.5, 6), oval(c, size * 0.5, size * 0.5, 0, 0.45, 1.3, 5)], 0.5, { stage: 3, faint: true })
  s.ink(part, [[[c[0] - 1.8, c[1] + size * 0.35], [c[0] + 1.6, c[1] + size * 0.6]], [[c[0] + 1.6, c[1] + size * 0.32], [c[0] - 1.5, c[1] + size * 0.62]]], 0.9, { stage: 3 })
}

function berries(s, r) {
  const line = bow([0, 60], [r.between(30, 90) * r.side(), -330], r.between(-0.22, 0.22), 40)
  const leaves = r.whole(4, 6)
  const first = r.side()
  const size = r.between(124, 150)
  const wid = size * r.between(0.24, 0.34)
  const round = r.between(8.5, 12.5)
  const teeth = r() < 0.5 ? 0.1 : 0
  stalk(s, 'stem', line, 4, 1.2)
  s.spot('stem', on(line, 0.06).p)
  for (let i = 0; i < leaves; i++) {
    const t = mix(0.2, 0.92, i / leaves)
    const side = i % 2 ? -first : first
    const { p, a } = on(line, t)
    const dir = a + side * r.between(0.8, 1.05)
    const long = size * mix(1, 0.68, t)
    const base = polar(p, dir, 12)
    s.ink(`leaf${i}`, bow(p, base, 0.1 * side, 4), 1.6, { stage: 0 })
    const l = bow(base, polar(base, dir + side * 0.1, long), -0.16 * side, 20)
    leaf(s, `leaf${i}`, l, wid * mix(1, 0.75, t), r, { veins: 6, teeth, tone: i % 3 === 1 ? 'c' : 'a' })
    s.spot(`leaf${i}`, on(l, 0.7).p)
  }
  // a bunch on the other side of the stem from each lower leaf
  let bunches = 0
  for (let i = 0; i < leaves - 1 && bunches < 3; i++) {
    const t = mix(0.2, 0.92, (i + 0.35) / leaves)
    const side = i % 2 ? first : -first
    const { p, a } = on(line, t)
    const name = `berries${bunches++}`
    const many = r.whole(3, 5)
    const hub = polar(p, a + side * 1.0, 34)
    s.ink(name, bow(p, hub, -0.15 * side, 6), 1.3, { stage: 0 })
    let last
    for (let j = 0; j < many; j++) {
      const c = polar(hub, a + side * mix(0.35, 2.5, many > 1 ? j / (many - 1) : 0.5), round * r.between(2.1, 2.7))
      s.ink(name, bow(hub, c, 0.1, 4), 0.95, { stage: 0 })
      berry(s, name, c, round * r.between(0.9, 1.08), r, 'b')
      last = j === Math.floor(many / 2) ? c : last
    }
    s.spot(name, last)
  }
  const top = on(line, 1)
  leaf(s, 'top', bow(top.p, polar(top.p, top.a, size * 0.62), 0.08 * first, 16), wid * 0.62, r, { veins: 5, teeth, tone: 'c' })
  s.spot('top', polar(top.p, top.a, size * 0.42))
  return { name: 'spray with berries', order: ['berries0', 'top', 'leaf0', 'berries1', 'stem', 'leaf1', 'leaf2'] }
}

function frond(s, r) {
  const lean = r.side()
  const line = bow([0, 96], [lean * r.between(50, 100), -330], lean * r.between(0.06, 0.16), 60)
  const pairs = r.whole(11, 15)
  const long = r.between(108, 134)
  const wid = r.between(9, 12)
  const curl = r.between(1.4, 1.9)
  const tip = on(line, 1)
  const turns = range(40).map((i) => {
    const t = i / 39
    const c = polar(tip.p, tip.a + (lean * Math.PI) / 2, 24 - t * 2)
    return polar(c, tip.a - (lean * Math.PI) / 2 + lean * t * curl * Math.PI * 2, 24 * (1 - t * 0.86))
  })
  stalk(s, 'stalk', cut(line, 0, 0.24), 4.2, 3)
  stalk(s, 'spine', cut(line, 0.23, 1, 30), 3, 1.4)
  s.ink('curl', turns, 2.6)
  s.ink('curl', turns.map(([x, y]) => [x + 2.2, y + 2.2]), 0.8, { stage: 2 })
  s.wash('curl', oval(polar(tip.p, tip.a + (lean * Math.PI) / 2, 23), 25, 25), 'b', 0.5)
  s.spot('curl', turns[13])
  s.spot('stalk', on(line, 0.08).p)
  const at = {}
  for (let i = 0; i < pairs; i++) {
    const t = mix(0.22, 0.965, i / (pairs - 1))
    const size = long * Math.pow(Math.sin(Math.PI * Math.pow(mix(0.2, 0.965, i / (pairs - 1)), 0.75)), 0.8) * r.between(0.95, 1.04)
    for (const side of [-1, 1]) {
      const { p, a } = on(line, t)
      const dir = a + side * mix(1.35, 0.8, t)
      const l = bow(p, polar(p, dir, Math.max(12, size)), -0.13 * side, 16)
      const name = `${t > 0.58 ? 'upper' : 'lower'}${side < 0 ? 'left' : 'right'}`
      const w = wid * mix(1, 0.62, t)
      // small round lobes along each finger
      const lobesN = Math.max(4, Math.round(size / 13))
      const half = (u) => w * Math.pow(1 - u, 0.55) * (0.62 + 0.38 * Math.abs(Math.sin(u * lobesN * Math.PI))) + 0.4
      const up = blade(l, half, { side: -1, n: lobesN * 5 })
      const down = blade(l, half, { side: 1, n: lobesN * 5 })
      s.solid(name, [...up, ...[...down].reverse()], 0)
      s.ink(name, up, 1)
      s.ink(name, down, 1.2)
      s.ink(name, cut(l, 0, 0.93, 8), 0.7, { stage: 2 })
      s.wash(name, [...up, ...[...down].reverse()], i % 4 === 3 ? 'c' : 'a', 0.62)
      if (i === (t > 0.58 ? pairs - 4 : 2)) at[name] = on(l, 0.7).p
      else if (!at[name]) at[name] = on(l, 0.7).p
    }
  }
  for (const [k, p] of Object.entries(at)) s.spot(k, p)
  return { name: 'curled frond', order: ['curl', 'lowerleft', 'upperright', 'stalk', 'upperleft', 'lowerright'] }
}

export const LEAVES = [lobed, broad, pinnate, berries, frond]
