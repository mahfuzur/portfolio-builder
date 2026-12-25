// Feathers, one for every skill. A family shares its shape and colours; the word itself sets the banding.
import { blade, bow, chance, cut, hash, mix, on, oval, polar, range } from './pen'

const PATTERNS = ['bars', 'spots', 'tip', 'edge', 'eye', 'chevrons', 'half']

export function feather(s, part, word, family, seed = '', tilt = 0) {
  const f = chance(hash(`${seed}family ${family}`))
  const r = chance(hash(`${seed}feather ${word}`))
  // the family
  const narrow = f.between(25, 32)
  const broad = f.between(34, 45)
  const flip = f.side()
  const blunt = f.between(0.3, 0.62)
  // the word
  const pattern = r.pick(PATTERNS)
  const long = f.between(0.9, 1.08)
  const line = bow(polar([0, 0], tilt + Math.PI, 122 * long), polar([0, 0], tilt + r.between(-0.08, 0.08), 128 * long), r.between(0.04, 0.13) * flip, 40)
  const start = 0.24
  const profile = (w) => (t) => {
    const u = (t - start) / (1 - start)
    if (u <= 0) return 0
    return w * Math.pow(Math.min(1, u * 4.2), 0.55) * Math.pow(Math.max(0, 1 - Math.pow(u, mix(4.5, 2.6, blunt))), 0.6)
  }
  const sides = [
    { side: -1, w: flip < 0 ? broad : narrow },
    { side: 1, w: flip < 0 ? narrow : broad },
  ].map((o) => {
    const splits = range(r.whole(0, 2)).map(() => r.between(0.4, 0.85))
    const base = profile(o.w)
    // a split is a narrow bite out of the edge
    const half = (t) => {
      let k = 1
      for (const x of splits) {
        const d = t - x
        if (d > -0.012 && d < 0.05) k = Math.min(k, d < 0 ? 0.45 : 0.45 + d * 11)
      }
      return base(t) * k
    }
    return { ...o, half, base }
  })
  const slant = 0.105
  const edgeAt = (o, t, k = 1) => blade(line, (u) => o.half(u) * k, { side: o.side, from: Math.min(0.999, t), to: 1, n: 2 })[0]
  const barb = (o, t, k = 1) => bow(on(line, t).p, edgeAt(o, t + slant * (1 - t) * 1.35, k), -0.08 * o.side, 5)
  for (const o of sides) {
    const rim = blade(line, o.half, { side: o.side, from: start, to: 1, n: 90 })
    const shape = [...cut(line, start, 1, 16), ...[...rim].reverse()]
    s.solid(part, shape, 0)
    s.wash(part, shape, 'a', o.side === flip ? 0.6 : 0.42)
    s.ink(part, rim, o.side > 0 ? 1.35 : 1)
    s.ink(part, range(30).map((i) => barb(o, mix(start + 0.005, 0.975, i / 29), 0.97)), 0.42, { stage: 2, faint: true })
    // the pattern
    const strip = (t0, t1, k0 = 0, k1 = 1) => {
      const a = barb(o, t0, k1)
      const b = barb(o, t1, k1)
      const c0 = Math.round(k0 * 5)
      return [...a.slice(c0), ...b.slice(c0).reverse()]
    }
    if (pattern === 'bars') for (let i = 0, n = 5 + Math.floor(narrow) % 3; i < n; i++) s.wash(part, strip(mix(0.32, 0.92, i / n), mix(0.32, 0.92, i / n) + 0.045), 'b', 0.85)
    if (pattern === 'chevrons') for (let i = 0; i < 4; i++) s.wash(part, strip(mix(0.38, 0.88, i / 4), mix(0.38, 0.88, i / 4) + 0.07, 0.4), i % 2 ? 'c' : 'b', 0.8)
    if (pattern === 'tip') {
      s.wash(part, [...strip(0.72, 0.999)], 'b', 0.9)
      s.wash(part, strip(0.64, 0.68), 'shade', 0.6)
    }
    if (pattern === 'edge') s.wash(part, [...blade(line, (t) => o.base(t) * 0.55, { side: o.side, from: 0.3, to: 0.97, n: 20 }), ...blade(line, (t) => o.half(t) * 0.98, { side: o.side, from: 0.3, to: 0.97, n: 40 }).reverse()], 'b', 0.8)
    if (pattern === 'half' && o.side === flip) s.wash(part, strip(0.3, 0.98), 'b', 0.8)
    if (pattern === 'half' && o.side !== flip) s.wash(part, strip(0.8, 0.98), 'c', 0.75)
    if (pattern === 'spots')
      for (let i = 0; i < 6; i++) {
        const { p, a } = on(line, mix(0.4, 0.9, i / 6))
        s.wash(part, oval(polar(p, a + (o.side * Math.PI) / 2, o.base(mix(0.4, 0.9, i / 6)) * 0.52), 4.6, 6, a), i % 2 ? 'c' : 'b', 0.9)
      }
  }
  if (pattern === 'eye') {
    const { p, a } = on(line, 0.74)
    const c = polar(p, a + (flip * Math.PI) / 2, 5)
    for (const [k, tone, op] of [[20, 'c', 0.7], [14, 'b', 0.9], [7, 'shade', 0.85]]) {
      const o = oval(c, k * 0.82, k, a)
      s.wash(part, o, tone, op)
      s.ink(part, o, 0.7, { stage: 3 })
    }
    s.wash(part, [...cut(line, 0.3, 0.55, 8), ...blade(line, (t) => sides[0].half(t), { side: -1, from: 0.3, to: 0.55, n: 8 }).reverse()], 'b', 0.3)
  }
  // down at the foot of the vane, and the quill
  s.ink(part, range(12).map((i) => {
    const t = mix(0.17, 0.27, i / 12)
    const side = i % 2 ? 1 : -1
    const { p, a } = on(line, t)
    return bow(p, polar(p, a + side * r.between(0.9, 1.7), r.between(12, 23)), -0.3 * side, 6)
  }), 0.55, { stage: 2 })
  s.ink(part, cut(line, 0, 1, 30), 1.7, { stage: 0 })
  s.ink(part, cut(line, 0, 0.6, 20).map((p) => polar(p, tilt + Math.PI / 2, 2)), 0.8, { stage: 0 })
  s.wash(part, oval(on(line, 0.22).p, 15, 13), 'c', 0.32)
  return { name: `feather with ${{ bars: 'dark bars', spots: 'spots', tip: 'a dipped tip', edge: 'a dark edge', eye: 'an eye', chevrons: 'broken bars', half: 'one dark side' }[pattern]}` }
}
