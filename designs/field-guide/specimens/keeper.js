// The two drawings that belong to the book and not to a line of the résumé: the sprig that grows
// around the title label, and the field glasses on the page of sightings.
import { TAU, blade, bow, chance, cut, hash, mix, on, oval, polar, range, sheet } from './pen'
import { berry, leaf } from './leaves'

const GREENS = [
  [['moss', 'ochre'], ['rust', 'ochre'], ['moss', 'sky']],
  [['moss', 'moss'], ['ochre', 'rust'], ['ochre', 'moss']],
  [['moss', 'sky'], ['rust', 'rust'], ['moss', 'ochre']],
]

export function sprig(name, seed = '') {
  const n = hash(`${seed}sprig ${name}`)
  const r = chance(n)
  const s = sheet(n)
  const teeth = r() < 0.4 ? 0.12 : 0
  const width = r.between(0.22, 0.31)
  const wide = r.between(0.38, 0.55)
  const c = [230, 318]
  const arms = [-1, 1].map((side) => {
    const reach = side < 0 ? r.between(2.78, 2.92) : r.between(2.5, 2.72)
    return {
      side,
      line: range(61).map((i) => {
        const a = Math.PI + side * mix(-0.14, reach, i / 60)
        const sway = 1 + 0.012 * Math.sin(i * 0.7 + side)
        return [c[0] + Math.sin(a) * 168 * sway, c[1] - Math.cos(a) * 252 * sway]
      }),
    }
  })
  // stems first, then the leaves in the order they would open
  for (const { line } of arms) {
    s.ink('stem', line, 2.6, { stage: 0 })
    s.ink('stem', line.map(([x, y], i) => [x + 2.6 * (1 - i / 80), y + 0.8]), 0.9, { stage: 0 })
    const thick = (side) => blade(line, (t) => mix(3.2, 1, t), { side, n: 50 })
    s.wash('stem', [...thick(-1), ...thick(1).reverse()], 'c', 0.7)
  }
  const pairs = 14
  for (let i = 0; i < pairs; i++) {
    for (const { side, line } of arms) {
      const t = mix(0.09, 0.955, i / (pairs - 1))
      const { p, a } = on(line, t)
      const out = i % 2 ? 1 : -1
      const long = mix(92, 58, t) * r.between(0.92, 1.08) * (out * side < 0 ? 1 : 0.94)
      const dir = a + out * r.between(0.62, 0.86)
      const base = polar(p, dir, 6)
      if (i % 5 === 2 || (i === 10 && side > 0)) {
        const hub = polar(p, a - out * 0.9, 17)
        s.ink('berries', bow(p, hub, 0.1, 4), 1.1, { stage: 0 })
        for (const k of [-0.75, 0.1, 0.95]) {
          const b = polar(hub, a - out * (0.7 + k), 15)
          s.ink('berries', [hub, b], 0.9, { stage: 0 })
          berry(s, 'berries', b, r.between(6.2, 7.6), r, 'b')
        }
      }
      s.ink('stem', [p, base], 1.4, { stage: 0 })
      leaf(s, 'leaves', bow(base, polar(base, dir, long), out * -0.14, 18), long * width, r, { veins: 5, teeth, wide, tone: i % 4 === 1 ? 'c' : 'a', w: 1.05 })
    }
  }
  for (const { line, side } of arms) {
    const top = on(line, 1)
    leaf(s, 'leaves', bow(top.p, polar(top.p, top.a, 46), side * 0.1, 14), 46 * width, r, { veins: 4, teeth, wide, tone: 'b' })
  }
  return { ...s.finish({}), paints: r.pick(GREENS), seed: n }
}

export function glasses(seed = '') {
  const s = sheet(hash(`${seed}field glasses`))
  const r = chance(7)
  // the strap goes behind
  const strap = oval([4, -44], 121, 196, 0.05, Math.PI * 0.9, Math.PI * 2.1, 60)
  s.ink('strap', strap, 1.3, { stage: 0 })
  s.ink('strap', blade(strap, () => 9, { side: 1, n: 60 }), 1.3, { stage: 0 })
  s.wash('strap', [...cut(strap, 0.27, 0.73, 30), ...blade(strap, () => 9, { side: 1, from: 0.27, to: 0.73, n: 30 }).reverse()], 'b', 0.75)
  s.ink('strap', blade(strap, () => 4.5, { side: 1, n: 60 }).filter((_, i) => i % 2 === 0).map((p, i) => [p, on(strap, Math.min(1, (i * 2 + 1) / 60)).p]).map(([p]) => [p, [p[0] + 3, p[1] - 3]]), 0.6, { stage: 3 })
  s.spot('strap', on(strap, 0.52).p)
  // bridge and wheel between the barrels
  const bridge = [[-34, -46], [34, -46], [38, 42], [-38, 42]]
  s.solid('wheel', bridge, 1.3)
  s.wash('wheel', bridge, 'shade', 0.32)
  const wheel = [...oval([0, -58], 19, 7, 0, Math.PI, TAU, 12), [19, -10], ...oval([0, -10], 19, 7, 0, 0, Math.PI, 12), [-19, -58]]
  s.solid('wheel', wheel, 1.4)
  s.wash('wheel', wheel, 'b', 0.7)
  s.ink('wheel', oval([0, -58], 19, 7, 0, 0, Math.PI, 12), 1)
  s.ink('wheel', range(9).map((i) => { const x = 19 * Math.sin(mix(-1.3, 1.3, i / 8)); const d = 7 * Math.sqrt(1 - (x / 19.5) ** 2); return [[x, -58 + d], [x, -10 + d]] }), 0.9, { stage: 2 })
  s.spot('wheel', [4, -34])
  for (const side of [-1, 1]) {
    const name = side < 0 ? 'left' : 'right'
    const lean = side * 0.07
    const T = (pts) => pts.map(([x, y]) => { const X = x + side * 72; return [X * Math.cos(lean) - y * Math.sin(lean), X * Math.sin(lean) + y * Math.cos(lean)] })
    const tube = [...oval([0, 150], 25, 8, 0, 0, Math.PI, 14), [-25, 112], [-34, 104], [-46, 92], [-50, 0], [-43, -34], [-42, -128], [-49, -136], [-49, -164], ...oval([0, -164], 49, 16, 0, Math.PI, TAU, 24), [49, -136], [42, -128], [43, -34], [50, 0], [46, 92], [34, 104], [25, 112]]
    s.solid(`${name}barrel`, T(tube), 0)
    s.wash(`${name}barrel`, T(tube), 'a', 0.55)
    s.ink(`${name}barrel`, T([...tube, tube[0]]), 1.5)
    s.wash(`${name}barrel`, T([[18, -118], [42, -126], [43, -34], [50, 0], [46, 92], [24, 112], [22, 0]]), 'shade', 0.3)
    const lens = oval([0, -164], 49, 16, 0, 0, TAU, 36)
    s.solid(`${name}lens`, T(lens), 1.7)
    s.solid(`${name}lens`, T(oval([0, -163], 39, 11.5)), 1.1)
    s.wash(`${name}lens`, T(oval([0, -163], 39, 11.5)), 'c', 0.95)
    s.ink(`${name}lens`, [T(oval([-6, -164], 25, 6, 0, 2.6, 4.4, 8)), T(oval([4, -162], 27, 7, 0, 0.2, 1.4, 8))], 0.8, { stage: 2 })
    s.spot(`${name}lens`, T([[side * 20, -164]])[0])
    // rings, leather, eyepiece
    s.ink(`${name}barrel`, [T([[-49, -136], ...oval([0, -136], 49, 14, 0, Math.PI, 0, 14), [49, -136]]), T(oval([0, -128], 42, 12, 0, Math.PI, 0, 14)), T(oval([0, -34], 43, 12, 0, Math.PI, 0, 14)), T(oval([0, 0], 50, 13, 0, Math.PI, 0, 14)), T(oval([0, 88], 46, 12, 0, Math.PI, 0, 14))], 1, { stage: 2 })
    const grain = []
    for (let i = 0; i < 70; i++) {
      const x = mix(-44, 44, r())
      const y = mix(18, 88, r()) + 9 * (1 - (x / 46) ** 2)
      grain.push([[x, y], [x + r.between(2, 5), y + r.between(-3, 3)]])
    }
    s.ink(`${name}barrel`, grain.map(T), 0.65, { stage: 3 })
    s.ink(`${name}barrel`, range(18).map((i) => T([[r.between(18, 28), mix(-112, -30, i / 17)], [40, mix(-114, -32, i / 17)]])), 0.5, { stage: 3, faint: true })
    s.spot(`${name}barrel`, T([[side * 38, 46]])[0])
    const eye = [[-25, 112], [25, 112], [25, 150], ...oval([0, 150], 25, 8, 0, 0, Math.PI, 12), [-25, 150]]
    s.solid(`${name}eye`, T(eye), 1.4)
    s.wash(`${name}eye`, T(eye), 'shade', 0.55)
    s.ink(`${name}eye`, range(8).map((i) => { const x = 25 * Math.sin(mix(-1.2, 1.2, i / 7)); return T([[x, 116], [x, 152]]) }), 0.7, { stage: 2 })
    s.spot(`${name}eye`, T([[side * 10, 142]])[0])
  }
  const out = s.finish({ box: { x: 230, y: 300, w: 330, h: 480 } })
  return { ...out, name: 'pair of field glasses', parts: ['leftlens', 'rightbarrel', 'lefteye', 'wheel', 'strap', 'rightlens', 'leftbarrel', 'righteye'].filter((p) => out.spots[p]), paints: [['moss', 'ochre'], ['rust', 'ochre'], ['sky', 'sky']], seed: 11 }
}
