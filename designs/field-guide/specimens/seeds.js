// Seeds and seedlings: one for every qualification. Something larger started here.
import { bow, cut, lerp, mix, on, oval, polar, range } from './pen'
import { leaf, say } from './leaves'

function winged(s, r) {
  const two = r() < 0.6
  const L = r.between(200, 240)
  const wide = r.between(50, 66)
  const sides = two ? [-1, 1] : [r.side()]
  for (const side of sides) {
    const name = side < 0 ? 'left' : 'right'
    const from = [side * 20, 0]
    const line = bow(from, [side * L * 0.9, -L * 0.58], -side * 0.16, 30)
    const half = (t) => wide * Math.pow(Math.sin(Math.PI * Math.pow(mix(0.03, 0.985, t), 1.9)), 0.62)
    const top = range(41).map((i) => { const q = on(line, i / 40); return polar(q.p, q.a - (side * Math.PI) / 2, half(i / 40) * 0.42 + 3) })
    const low = range(41).map((i) => { const q = on(line, i / 40); return polar(q.p, q.a + (side * Math.PI) / 2, half(i / 40)) })
    const shape = [...top, ...[...low].reverse()]
    s.solid(`${name}wing`, shape, 0)
    s.wash(`${name}wing`, shape, side < 0 ? 'a' : 'b', 0.55)
    s.ink(`${name}edge`, top, 2.2)
    s.ink(`${name}wing`, low, 1.2)
    const veins = range(17).map((i) => {
      const t = mix(0.06, 0.8, i / 16)
      const a = on(top, t).p
      const b = on(low, Math.min(0.985, t + 0.17)).p
      return bow(a, lerp(a, b, 0.96), side * 0.13, 8)
    })
    s.ink(`${name}wing`, veins, 0.7, { stage: 2 })
    s.ink(`${name}wing`, veins.map((v, i) => { const u = veins[Math.min(16, i + 1)]; return [on(v, 0.55).p, on(u, 0.62 + (i % 3) * 0.08).p] }), 0.5, { stage: 3, faint: true })
    s.spot(`${name}wing`, on(low, 0.72).p)
    s.spot(`${name}edge`, on(top, 0.5).p)
    const c = [side * 26, 6]
    const body = oval(c, 34, 24, side * -0.5)
    s.solid(`${name}seed`, body, 0)
    s.ink(`${name}seed`, body, 1.7)
    s.wash(`${name}seed`, body, 'c', 0.75)
    s.ink(`${name}seed`, range(6).map((i) => oval([c[0], c[1] + i * 2], 28 - i * 3, 18 - i * 2.4, side * -0.5, 0.4, 2.4, 10)), 0.55, { stage: 3, faint: true })
    s.spot(`${name}seed`, [c[0] + side * 8, c[1] + 6])
  }
  const st = bow([r.between(-20, 20), 122], [0, 12], 0.12, 16)
  s.ink('stalk', st, 2.8, { stage: 0 })
  s.ink('stalk', st.map(([x, y]) => [x + 3, y]), 0.9, { stage: 0 })
  s.spot('stalk', on(st, 0.35).p)
  const one = sides[0] < 0 ? 'left' : 'right'
  const other = two ? 'right' : one
  return { name: two ? 'pair of winged seeds' : 'winged seed', order: [...new Set([`${one}wing`, 'stalk', `${other}seed`, `${other}edge`, `${other}wing`, `${one}seed`, `${one}edge`])] }
}

function seedling(s, r) {
  const lean = r.side()
  const st = bow([0, 0], [lean * 24, -190], lean * -0.12, 30)
  // the ground
  const ground = range(41).map((i) => [mix(-150, 150, i / 40), Math.sin(i * 0.9) * 2.5 + 2])
  s.ink('ground', ground, 1.5, { stage: 0 })
  s.wash('ground', [...ground, [128, 34], [40, 46], [-60, 42], [-126, 30]], 'b', 0.42)
  s.ink('ground', range(52).map((i) => { const x = mix(-136, 136, r()); const y = r.between(7, 32); return [[x, y], [x + r.between(4, 11), y + r.between(-1, 1)]] }), 0.7, { stage: 3, faint: true })
  s.spot('ground', [lean * -104, 12])
  // roots
  const root = bow([0, 4], [lean * -16, 178], lean * 0.1, 30)
  s.ink('root', root, 2.4, { stage: 0 })
  s.ink('root', cut(root, 0, 0.7).map(([x, y]) => [x + 2.6, y]), 0.8, { stage: 0 })
  const hairs = range(r.whole(9, 14)).map((i, _, all) => {
    const side = i % 2 ? 1 : -1
    const { p } = on(root, mix(0.1, 0.92, i / all.length))
    const len = r.between(34, 82) * (1 - (i / all.length) * 0.5)
    return bow(p, [p[0] + side * len, p[1] + len * r.between(0.35, 0.8)], side * 0.16, 10)
  })
  s.ink('root', hairs, 1)
  s.ink('root', hairs.flatMap((h) => [0.4, 0.65, 0.85].map((t, i) => { const q = on(h, t).p; return [q, [q[0] + (i % 2 ? 7 : -6), q[1] + 9]] })), 0.55, { stage: 2 })
  s.spot('root', on(root, 0.62).p)
  s.wash('root', [...cut(root, 0, 1), ...cut(root, 0, 1).map(([x, y]) => [x + 5, y]).reverse()], 'c', 0.6)
  // the shoot
  s.ink('shoot', st, 3, { stage: 0 })
  s.ink('shoot', st.map(([x, y]) => [x + 3.4, y]), 1, { stage: 0 })
  s.wash('shoot', [...st, ...st.map(([x, y]) => [x + 5, y]).reverse()], 'a', 0.7)
  s.spot('shoot', on(st, 0.3).p)
  const { p, a } = on(st, 0.99)
  for (const side of [-1, 1]) {
    const l = bow(p, polar(p, a + side * r.between(1.05, 1.3), r.between(92, 116)), side * -0.2, 20)
    leaf(s, side < 0 ? 'leftseedleaf' : 'rightseedleaf', l, r.between(27, 35), r, { veins: 4, tone: 'a', wide: 0.56, q: 0.7 })
    s.spot(side < 0 ? 'leftseedleaf' : 'rightseedleaf', on(l, 0.74).p)
  }
  const pair = r.between(70, 96)
  const bud = polar(p, a, 26)
  s.ink('firstleaf', bow(p, bud, 0.05, 6), 2, { stage: 0 })
  for (const side of [-1, 1]) leaf(s, 'firstleaf', bow(bud, polar(bud, a + side * 0.42, pair), side * -0.12, 16), pair * 0.19, r, { veins: 5, tone: 'b', teeth: 0.1 })
  s.spot('firstleaf', polar(bud, a + 0.42, pair * 0.7))
  // the empty coat, still holding on
  const coat = polar(p, a + lean * 2.2, 42)
  const shell = oval(coat, 21, 13, 0.7 * lean, 0.5, 5.9)
  s.solid('coat', shell, 1.6)
  s.wash('coat', shell, 'c', 0.75)
  s.ink('coat', range(4).map((i) => oval(coat, 17 - i * 3, 10 - i * 2, 0.7 * lean, 0.8, 2.6, 8)), 0.55, { stage: 3, faint: true })
  s.spot('coat', coat)
  return { name: 'seedling with its first leaves', order: ['firstleaf', 'root', 'leftseedleaf', 'coat', 'ground', 'rightseedleaf', 'shoot'] }
}

function nut(s, r) {
  const wide = r.between(66, 82)
  const tall = r.between(104, 136)
  const rows = r.whole(4, 6)
  const half = (t) => wide * Math.pow(Math.max(0, 1 - Math.pow(t, 3.1)), 0.62)
  const side = (k) => range(29).map((i) => [half(i / 28) * k, mix(0, tall, i / 28)])
  const st = bow([r.between(-60, 60), -210], [0, -52], 0.12, 20)
  s.ink('twig', st, 4.6, { stage: 0 })
  s.ink('twig', st.map(([x, y]) => [x + 5, y]), 1.1, { stage: 0 })
  s.wash('twig', [...st, ...st.map(([x, y]) => [x + 6, y]).reverse()], 'b', 0.6)
  s.spot('twig', on(st, 0.3).p)
  const lean = st[0][0] > 0 ? -1 : 1
  const { p } = on(st, 0.34)
  const l = bow(p, [p[0] + lean * 172, p[1] - 22], lean * 0.16, 24)
  leaf(s, 'leaf', l, r.between(33, 43), r, { veins: 7, teeth: r() < 0.6 ? 0.18 : 0, tone: 'a' })
  s.spot('leaf', on(l, 0.72).p)
  const whole = [...side(-1), ...side(1).reverse()]
  s.solid('nut', whole, 0)
  s.wash('nut', whole, 'c', 0.7)
  s.wash('nut', [...side(0.3), ...side(1).reverse()], 'shade', 0.22)
  s.ink('nut', side(-1), 1.5)
  s.ink('nut', side(1), 2.1)
  s.ink('stripes', [-0.74, -0.42, -0.08, 0.28, 0.62, 0.85].map((k) => side(k).slice(2, 25)), 0.75, { stage: 2 })
  s.wash('stripes', [...side(-0.6).slice(0, 26), ...side(-0.3).slice(0, 26).reverse()], 'b', 0.5)
  s.wash('stripes', [...side(0.1).slice(0, 26), ...side(0.4).slice(0, 26).reverse()], 'b', 0.4)
  s.spot('stripes', [-wide * 0.42, tall * 0.42])
  s.spot('nut', [wide * 0.82, tall * 0.5])
  s.ink('point', [[-7, tall - 1], [0, tall + 17], [7, tall - 1]], 1.6)
  s.wash('point', [[-7, tall - 1], [0, tall + 17], [7, tall - 1]], 'shade', 0.6)
  s.spot('point', [0, tall + 9])
  const cup = [...range(25).map((i) => { const a = mix(Math.PI, Math.PI * 2, i / 24); return [Math.cos(a) * (wide + 15), 16 + Math.sin(a) * 78] }), ...range(13).map((i) => { const a = mix(0, Math.PI, i / 12); return [Math.cos(a) * (wide + 15), 16 + Math.sin(a) * 17] })]
  s.solid('cup', cup, 1.7)
  s.wash('cup', cup, 'b', 0.62)
  const scales = []
  for (let j = 0; j < rows; j++) {
    const y = mix(-44, 18, j / (rows - 1))
    const w = Math.sqrt(Math.max(0, 1 - Math.pow((y - 16) / 78, 2))) * (wide + 15)
    const n = 7 + j
    for (let i = 0; i < n; i++) {
      const x0 = w * Math.sin(mix(-1.45, 1.45, (i + (j % 2) * 0.3) / n))
      const x1 = w * Math.sin(mix(-1.45, 1.45, Math.min(n, i + 1 + (j % 2) * 0.3) / n))
      const sag = 13 * (1 - Math.pow((x0 + x1) / 2 / (wide + 16), 2))
      scales.push([[x0, y + sag - 7], [(x0 + x1) / 2, y + sag + 5], [x1, y + sag - 7]])
    }
  }
  s.ink('cup', scales, 0.95, { stage: 2 })
  s.wash('cup', [[20, -58], [wide * 0.8, -36], [wide + 15, 14], [wide * 0.6, 30], [30, 26]], 'shade', 0.22)
  s.spot('cup', [-(wide + 5), 4])
  return { name: `nut in a cup of ${say(rows)} rows`, order: ['leaf', 'point', 'cup', 'nut', 'twig', 'stripes'] }
}

export const SEEDS = [winged, seedling, nut]
