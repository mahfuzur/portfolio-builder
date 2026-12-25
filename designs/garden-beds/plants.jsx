// Every plant, drawn in code and seen from straight above. A crop is a few shared drawings
// (leaves, flowers, fruit); a plant on the page is a handful of <use> elements that point at them,
// and one number, --p, says how far it has come up (see "How a plant grows" in the stylesheet).
import { memo } from 'react'
import { f, random } from './pencil'

const TAU = Math.PI * 2
const at = (r, a) => [r * Math.cos(a), r * Math.sin(a)]
const p2 = ([x, y]) => `${f(x)} ${f(y)}`

// A leaf that starts at `from` on the line at angle `a` and runs to `to`, `w` wide at its widest.
// `edge` cuts that many scallops into it, `deep` of its width deep. Returns its outline and its veins.
function leaf(rand, { a, from = 1, to, w, peak = 0.5, edge = 0, deep = 0.18, veins = 3, x = 0, y = 0, blunt = 0 }) {
  const len = to - from
  const steps = Math.max(5, edge * 2)
  const c = Math.cos(a)
  const s = Math.sin(a)
  const put = (u, v) => [x + (from + u) * c - v * s, y + (from + u) * s + v * c]
  const wide = (t) => {
    const k = t < peak ? t / peak : 1 - (t - peak) / (1 - peak)
    return w * Math.pow(Math.sin((Math.min(1, Math.max(0, k)) * Math.PI) / 2), blunt && t > peak ? 0.45 : 0.85)
  }
  const side = (dir) => {
    const out = []
    for (let i = 1; i < steps; i++) {
      const t = i / steps
      const cut = edge ? (i % 2 ? 1 + deep : 1 - deep) : 1
      out.push(put(t * len, dir * wide(t) * cut * (0.94 + rand() * 0.12)))
    }
    return out
  }
  const ring = [put(0, 0), ...side(-1), put(len, 0), ...side(1).reverse()]
  const mid = (i) => {
    const m = ring[i % ring.length]
    const n = ring[(i + 1) % ring.length]
    return [(m[0] + n[0]) / 2, (m[1] + n[1]) / 2]
  }
  let d = `M${p2(mid(0))}`
  for (let i = 1; i <= ring.length; i++) d += `Q${p2(ring[i % ring.length])} ${p2(mid(i))}`
  let v = `M${p2(put(len * 0.04, 0))}L${p2(put(len * 0.88, 0))}`
  for (let i = 1; i <= veins; i++) {
    const t = i / (veins + 1)
    const h = wide(t) * 0.66
    v += `M${p2(put(t * len, 0))}L${p2(put(t * len + len * 0.13, h))}M${p2(put(t * len, 0))}L${p2(put(t * len + len * 0.13, -h))}`
  }
  return { d: d + 'Z', v }
}

// Leaves drawn one by one, so that each covers the one under it, each with its veins.
const Leaf = ({ l, c = 'g1', vein = 'vein' }) => (
  <>
    <path d={l.d} fill={`var(--${c})`} stroke="var(--ink)" />
    <path d={l.v} fill="none" stroke={`var(--${vein})`} strokeWidth=".7" />
  </>
)

const circle = (x, y, r) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`

// a berry with a pencil shine and, if wanted, its little star
const Berry = ({ x, y, r, star = false, turn = 0 }) => (
  <>
    <path d={circle(x, y, r)} fill="var(--fruit)" stroke="var(--rim)" strokeWidth=".9" />
    <path d={`M${f(x - r * 0.55)} ${f(y - r * 0.1)}q${f(r * 0.1)} ${f(-r * 0.5)} ${f(r * 0.6)} ${f(-r * 0.5)}`} fill="none" stroke="var(--shine)" strokeWidth="1.1" />
    {star && <path d={[0, 1, 2, 3, 4].map((i) => `M${f(x)} ${f(y)}L${p2([x + at(r * 0.72, turn + (i * TAU) / 5)[0], y + at(r * 0.72, turn + (i * TAU) / 5)[1]])}`).join('')} stroke="var(--g2)" strokeWidth="1.5" fill="none" />}
  </>
)

// a flower of round petals
function Bloom({ x, y, r, petals = 5, c = 'mar', eye = 'eye', turn = 0 }) {
  const k = []
  for (let i = 0; i < petals; i++) {
    const [px, py] = at(r * 0.62, turn + (i * TAU) / petals)
    k.push(circle(x + px, y + py, r * (petals > 6 ? 0.36 : 0.46)))
  }
  return (
    <>
      <path d={k.join('')} fill={`var(--${c})`} stroke="var(--rim)" strokeWidth=".7" />
      <path d={circle(x, y, r * 0.32)} fill={`var(--${eye})`} />
    </>
  )
}

const ring = (n, turn, fn) => Array.from({ length: n }, (_, i) => fn(turn + (i * TAU) / n, i))

// ---------------------------------------------------------------- the crops
// Vegetables, herbs and seedlings are drawn in a box 60 across, bushes in one 100 across.

function tomato(rand) {
  const parts = ring(6, 0.3, (a, i) => {
    const to = i % 2 ? 23 : 28
    const [bx, by] = at(1, a)
    const out = [0.42, 0.7].flatMap((t) =>
      [-1, 1].map((side) => {
        const [x, y] = at(to * t, a)
        return leaf(rand, { a: a + side * 1.05, from: 0, to: 9.5 - t * 3, w: 2.9, x, y, veins: 0, edge: 3 })
      })
    )
    out.push(leaf(rand, { a, from: to * 0.66, to, w: 4.2, veins: 1, edge: 4 }))
    return { stem: `M${p2([bx, by])}L${p2(at(to * 0.8, a))}`, out, c: i % 2 ? 'g3' : 'g1' }
  })
  return {
    leaves: parts.map((q, i) => (
      <g key={i}>
        <path d={q.stem} stroke="var(--stalk)" strokeWidth="1.5" fill="none" />
        {q.out.map((l, k) => (
          <Leaf key={k} l={l} c={q.c} />
        ))}
      </g>
    )),
    flowers: [0.9, 2.6, 4.4].map((a, i) => <Bloom key={i} x={f(at(12, a)[0])} y={f(at(12, a)[1])} r={4} c="mar" />),
    fruit: [[9, 0.9, 5.6], [10.5, 2.35, 5], [9, 3.8, 5.9], [11, 5.3, 5.2], [0.5, 0, 5]].map(([r, a, s], i) => {
      const [x, y] = at(r, a)
      return <Berry key={i} x={x} y={y} r={s} star turn={a} />
    }),
  }
}

function cabbage(rand) {
  const row = (n, turn, to, w, c) => ring(n, turn, (a) => ({ l: leaf(rand, { a, from: 0, to, w, peak: 0.66, edge: 6, deep: 0.09, veins: 3, blunt: 1 }), c }))
  const heart = `${circle(0, 0, 8.4)}M-6 -3q5 -6 11 0M-7 2q6 -6 12 1M-4 6q4 -5 9 -2`
  return {
    leaves: [...row(6, 0.2, 27, 12, 'g4'), ...row(5, 0.7, 20, 9.5, 'g1'), ...row(5, 0.1, 14, 7.5, 'g3')].map(({ l, c }, i) => <Leaf key={i} l={l} c={c} vein="rib" />),
    flowers: null,
    fruit: (
      <>
        <path d={heart} fill="var(--fruit)" stroke="var(--rim)" />
        <path d="M-5 -1q4 -4 8 -1" fill="none" stroke="var(--shine)" />
      </>
    ),
  }
}

function carrot(rand) {
  const frond = (a, to) => {
    let d = `M0 0L${p2(at(to, a))}`
    for (let t = 0.32; t < 1; t += 0.115) {
      const [x, y] = at(to * t, a)
      const h = (1.12 - t) * 8.5
      for (const side of [-1, 1]) {
        const b = a + side * (0.75 + rand() * 0.2)
        d += `M${p2([x, y])}l${p2(at(h, b))}`
      }
    }
    return d
  }
  return {
    leaves: (
      <>
        <path d={ring(7, 0.2, (a) => frond(a, 27)).join('')} fill="none" stroke="var(--g2)" strokeWidth="2.6" />
        <path d={ring(7, 0.2, (a) => frond(a, 26)).join('')} fill="none" stroke="var(--g3)" strokeWidth="1.2" />
        <path d={ring(6, 0.65, (a) => frond(a, 17)).join('')} fill="none" stroke="var(--g1)" strokeWidth="1.6" />
      </>
    ),
    flowers: null,
    fruit: (
      <>
        <path d={circle(0, 0, 7.4)} fill="var(--fruit)" stroke="var(--rim)" />
        <path d="M-4.6 -2.6a5.4 5.4 0 0 1 5 -2.8M5 1.6a5.4 5.4 0 0 1 -3.6 3.6" fill="none" stroke="var(--shine)" />
        <path d={ring(5, 0.4, (a) => `M0 0L${p2(at(3.4, a))}`).join('')} stroke="var(--g2)" strokeWidth="1.6" fill="none" />
      </>
    ),
  }
}

function beans(rand) {
  const spots = [[17, 0.8], [17, 2.4], [18, 3.9], [17, 5.4], [6, 1.6], [6, 4.7]]
  return {
    // the canes stand in the bed before anything grows
    base: (
      <>
        <path d="M-25 -24L25 23M24 -25L-24 24" stroke="var(--cane-dark)" strokeWidth="4.2" />
        <path d="M-25 -24L25 23M24 -25L-24 24" stroke="var(--cane)" strokeWidth="2.4" />
        <path d="M-4 -1.5q4 4 8 0M-4 1.5q4 -4 8 0" stroke="var(--cane-dark)" strokeWidth="1.2" fill="none" />
      </>
    ),
    leaves: spots.map(([r, t], i) => {
      const [x, y] = at(r, t)
      return [-1.9, 1.9, 0].map((d, k) => <Leaf key={`${i}${k}`} l={leaf(rand, { a: t + d, from: 0, to: 12.5, w: 5.6, x, y, peak: 0.4, veins: 2 })} c={i > 3 ? 'g3' : 'g1'} />)
    }),
    flowers: [[14, 0.1], [13, 1.7], [15, 3.1], [13, 4.7]].map(([r, a], i) => <Bloom key={i} x={f(at(r, a)[0])} y={f(at(r, a)[1])} r={3.8} petals={3} c="red" />),
    fruit: [[10, 0.2, 0.9], [13, 1.6, 2.2], [12, 3.2, 0.3], [13, 4.7, 5.4], [4, 2.2, 3.4]].map(([r, a, b], i) => {
      const [x, y] = at(r, a)
      const [ex, ey] = at(15, b)
      const [cx, cy] = at(9, b + 0.5)
      const pod = `M${p2([x, y])}q${p2([cx, cy])} ${p2([ex, ey])}`
      return (
        <g key={i}>
          <path d={pod} stroke="var(--rim)" strokeWidth="5.4" fill="none" />
          <path d={pod} stroke="var(--fruit)" strokeWidth="3.8" fill="none" />
          <path d={pod} stroke="var(--shine)" strokeWidth=".9" strokeDasharray="1.5 2.6" fill="none" />
        </g>
      )
    }),
  }
}

function squash(rand) {
  return {
    leaves: ring(6, 0.5, (a, i) => {
      const r = i % 2 ? 9 : 13
      const [x, y] = at(r, a)
      return (
        <g key={i}>
          <path d={`M0 0L${p2([x, y])}`} stroke="var(--stalk)" strokeWidth="2.2" />
          <Leaf l={leaf(rand, { a, from: -3, to: 16, w: 10.5, x, y, peak: 0.42, edge: 5, deep: 0.2, veins: 3 })} c={i % 2 ? 'g3' : 'g1'} vein="rib" />
        </g>
      )
    }),
    flowers: [0.2, 2.3, 4.2].map((a, i) => <Bloom key={i} x={f(at(13, a)[0])} y={f(at(13, a)[1])} r={6} c="mar" />),
    fruit: [[10, 0.1, 8.2], [11, 2.5, 7], [11, 4.4, 7.4]].map(([r, a, s], i) => {
      const [x, y] = at(r, a)
      return (
        <g key={i}>
          <path d={circle(x, y, s)} fill="var(--fruit)" stroke="var(--rim)" />
          <path d={ring(7, a, (b) => `M${p2([x, y])}L${p2([x + at(s * 0.86, b)[0], y + at(s * 0.86, b)[1]])}`).join('')} stroke="var(--shine)" strokeWidth=".9" fill="none" />
          <path d={circle(x, y, 1.7)} fill="var(--g2)" />
        </g>
      )
    }),
  }
}

function strawberry(rand) {
  return {
    leaves: ring(5, 0.35, (a, i) => {
      const [x, y] = at(13, a)
      return (
        <g key={i}>
          <path d={`M0 0L${p2([x, y])}`} stroke="var(--stalk)" strokeWidth="1.5" />
          {[-1.35, 1.35, 0].map((d, k) => (
            <Leaf key={k} l={leaf(rand, { a: a + d, from: 0, to: 13, w: 5.6, x, y, peak: 0.6, edge: 5, deep: 0.13, veins: 2 })} c={i % 2 ? 'g1' : 'g3'} />
          ))}
        </g>
      )
    }),
    flowers: [1, 2.9, 5].map((a, i) => <Bloom key={i} x={f(at(12, a)[0])} y={f(at(12, a)[1])} r={4.6} c="petal" eye="mar" />),
    fruit: [[9, 1, 0.9], [10, 2.7, 2.6], [9.5, 4, 4.1], [10, 5.6, 5.5]].map(([r, a, b], i) => {
      const [x, y] = at(r, a)
      const l = leaf(rand, { a: b, from: -3, to: 9.5, w: 5.4, x, y, peak: 0.32, veins: 0 })
      const pip = [[1, -1.6], [2.2, 1.8], [4.6, -0.6], [6, 1]].map(([u, v]) => `M${p2([x + u * Math.cos(b) - v * Math.sin(b), y + u * Math.sin(b) + v * Math.cos(b)])}l.1 .1`)
      return (
        <g key={i}>
          <path d={l.d} fill="var(--fruit)" stroke="var(--rim)" />
          <path d={pip.join('')} stroke="var(--shine)" strokeWidth="1.5" />
          <path d={[-0.9, 0, 0.9].map((d) => `M${p2([x + at(-3, b)[0], y + at(-3, b)[1]])}l${p2(at(4.2, b + d))}`).join('')} stroke="var(--g2)" strokeWidth="1.7" />
        </g>
      )
    }),
  }
}

function beet(rand) {
  return {
    leaves: [...ring(6, 0.1, (a) => [a, 28, 6.4, 'g1']), ...ring(5, 0.6, (a) => [a, 20, 5.2, 'g3'])].map(([a, to, w, c], i) => (
      <Leaf key={i} l={leaf(rand, { a, from: 3, to, w, peak: 0.6, edge: 4, deep: 0.08, veins: 3 })} c={c} vein="redrib" />
    )),
    flowers: null,
    fruit: (
      <>
        <path d={circle(0, 0, 8.6)} fill="var(--fruit)" stroke="var(--rim)" />
        <path d={circle(0, 0, 5)} fill="none" stroke="var(--shine)" strokeWidth=".9" />
        <path d={ring(5, 0.2, (a) => `M0 0L${p2(at(5.4, a))}`).join('')} stroke="var(--g2)" strokeWidth="1.8" fill="none" />
      </>
    ),
  }
}

function lettuce(rand) {
  const row = (n, turn, to, w, c) => ring(n, turn, (a) => ({ l: leaf(rand, { a, from: 0, to, w, peak: 0.72, edge: 8, deep: 0.17, veins: 2, blunt: 1 }), c }))
  const frill = (n, turn, r, w) =>
    ring(n, turn, (a) => {
      let d = ''
      for (let i = 0; i <= 8; i++) {
        const [x, y] = at(r + (i % 2 ? 2 : -0.4), a + (i / 8 - 0.5) * w)
        d += `${i ? 'L' : 'M'}${f(x)} ${f(y)}`
      }
      return d
    }).join('')
  return {
    leaves: [...row(6, 0.3, 26, 11, 'g1'), ...row(6, 0.8, 19, 9, 'g3'), ...row(4, 0.2, 12, 6.5, 'g5')].map(({ l, c }, i) => <Leaf key={i} l={l} c={c} vein="rib" />),
    flowers: null,
    fruit: <path d={frill(6, 0.3, 23.5, 0.8) + frill(6, 0.8, 16.8, 0.8) + frill(4, 0.2, 10, 1.1)} fill="none" stroke="var(--fruit)" strokeWidth="2.6" />,
  }
}

// a loose drill of salad leaves, sown where the résumé does not say how many years
function salad(rand) {
  return {
    leaves: [...ring(5, 0.2, (a) => [a, 24, 7.5, 'g1']), ...ring(5, 0.8, (a) => [a, 17, 6.5, 'g3']), ...ring(3, 0.4, (a) => [a, 10, 5, 'g5'])].map(([a, to, w, c], i) => (
      <Leaf key={i} l={leaf(rand, { a: a + rand() * 0.3, from: 0, to: to + rand() * 5, w, peak: 0.7, edge: 5, deep: 0.16, veins: 2, blunt: 1 })} c={c} vein="rib" />
    )),
    flowers: null,
    fruit: ring(6, 0.5, (a, i) => {
      const [x, y] = at(i % 2 ? 9 : 17, a)
      return <Bloom key={i} x={f(x)} y={f(y)} r={3.6} c="fruit" eye="eye" />
    }),
  }
}

function plug(rand) {
  return {
    leaves: [...ring(4, 0.4, (a) => [a, 26, 7.5, 'g1']), ...ring(4, 1.2, (a) => [a, 17, 6, 'g3'])].map(([a, to, w, c], i) => <Leaf key={i} l={leaf(rand, { a, from: 0, to, w, veins: 2 })} c={c} vein="rib" />),
    flowers: null,
    fruit: <Bloom x={0} y={0} r={10} petals={8} c="fruit" eye="eye" />,
  }
}

function marigold(rand) {
  const head = (x, y, r, k) => (
    <g key={k}>
      <path d={ring(11, k, (a) => circle(x + at(r * 0.74, a)[0], y + at(r * 0.74, a)[1], r * 0.29)).join('')} fill="var(--fruit)" stroke="var(--rim)" strokeWidth=".8" />
      <path d={ring(7, k + 0.3, (a) => circle(x + at(r * 0.42, a)[0], y + at(r * 0.42, a)[1], r * 0.26)).join('')} fill="var(--fruit)" stroke="var(--rim)" strokeWidth=".7" />
      <path d={circle(x, y, r * 0.22)} fill="var(--eye)" />
    </g>
  )
  return {
    leaves: [...ring(9, 0.2, (a) => [a, 28, 4.4, 'g1']), ...ring(8, 0.5, (a) => [a, 21, 4, 'g3'])].map(([a, to, w, c], i) => <Leaf key={i} l={leaf(rand, { a, from: 2, to, w, edge: 5, deep: 0.28, veins: 0 })} c={c} />),
    flowers: null,
    fruit: [head(-10, -7, 10, 1), head(10, -9, 9, 2), head(1, 11, 11, 3)],
  }
}

function thyme(rand) {
  const dots = Array.from({ length: 46 }, (_, i) => {
    const r = 3.55 * Math.sqrt(i + 0.6)
    const [x, y] = at(r, i * 2.4)
    return [x, y, 2.5 + rand() * 0.9, i]
  }).reverse()
  const of = (k) => dots.filter((d) => d[3] % 3 === k).map(([x, y, r]) => circle(x, y, r)).join('')
  return {
    leaves: ['g4', 'g1', 'g3'].map((c, k) => <path key={c} d={of(k)} fill={`var(--${c})`} stroke="var(--ink)" strokeWidth=".8" />),
    flowers: null,
    fruit: <path d={dots.filter((d) => d[3] % 4 === 1).map(([x, y]) => circle(x, y, 1.9)).join('')} fill="var(--fruit)" stroke="var(--rim)" strokeWidth=".5" />,
  }
}

function chives(rand) {
  const blade = () => ring(26, 0.1, (a, i) => `M${p2(at(2, a))}Q${p2(at(14, a + 0.12))} ${p2(at((i % 3 ? 22 : 27) + rand() * 3, a + (rand() - 0.5) * 0.4))}`).join('')
  const d = blade()
  return {
    leaves: (
      <>
        <path d={d} fill="none" stroke="var(--g2)" strokeWidth="3" />
        <path d={d} fill="none" stroke="var(--g3)" strokeWidth="1.5" />
      </>
    ),
    flowers: null,
    fruit: [[14, 0.4], [16, 1.9], [13, 3.2], [17, 4.5], [4, 5.2]].map(([r, a], i) => {
      const [x, y] = at(r, a)
      return (
        <g key={i}>
          <path d={circle(x, y, 5)} fill="var(--fruit)" stroke="var(--rim)" strokeWidth=".8" />
          <path d={ring(8, a, (b) => `M${p2([x + at(2, b)[0], y + at(2, b)[1]])}l${p2(at(2.6, b))}`).join('')} stroke="var(--shine)" strokeWidth=".8" />
        </g>
      )
    }),
  }
}

function sage(rand) {
  return {
    leaves: [...ring(7, 0.1, (a) => [a, 27, 5.4, 'g4']), ...ring(6, 0.5, (a) => [a, 19, 4.8, 'g3']), ...ring(4, 0.2, (a) => [a, 11, 3.6, 'g5'])].map(([a, to, w, c], i) => (
      <Leaf key={i} l={leaf(rand, { a, from: 3, to, w, blunt: 1, veins: 2 })} c={c} vein="rib" />
    )),
    flowers: null,
    fruit: ring(6, 0.35, (a, i) => <Bloom key={i} x={f(at(12, a)[0])} y={f(at(12, a)[1])} r={3.4} petals={4} c="fruit" eye="eye" />),
  }
}

function lavender(rand) {
  const spikes = ring(15, 0.1, (a, i) => [a + (rand() - 0.5) * 0.2, i % 2 ? 26 : 20])
  return {
    leaves: (
      <>
        <path d={ring(18, 0, (a) => `M0 0L${p2(at(13 + rand() * 4, a))}`).join('')} stroke="var(--g4)" strokeWidth="3.4" fill="none" />
        <path d={spikes.map(([a, r]) => `M0 0L${p2(at(r, a))}`).join('')} stroke="var(--g3)" strokeWidth="1.4" fill="none" />
      </>
    ),
    flowers: null,
    fruit: <path d={spikes.map(([a, r]) => [0.62, 0.78, 0.94].map((t) => circle(at(r * t, a)[0], at(r * t, a)[1], 2.3 - t * 0.7)).join('')).join('')} fill="var(--fruit)" stroke="var(--rim)" strokeWidth=".6" />,
  }
}

function parsley(rand) {
  const curl = (x, y, r) => ring(7, rand() * 3, (a) => circle(x + at(r * 0.62, a)[0], y + at(r * 0.62, a)[1], r * 0.4)).join('')
  const heads = [...ring(6, 0.2, (a) => [...at(17, a), 9, 'g1']), ...ring(4, 0.6, (a) => [...at(8, a), 8.5, 'g3']), [0, 0, 6.5, 'g5']]
  return {
    leaves: heads.map(([x, y, r, c], i) => <path key={i} d={curl(x, y, r)} fill={`var(--${c})`} stroke="var(--ink)" strokeWidth=".8" />),
    flowers: null,
    fruit: heads.slice(1, 9).map(([x, y], i) => <path key={i} d={ring(5, i, (a) => circle(x + at(3, a)[0], y + at(3, a)[1], 1.2)).join('')} fill="var(--fruit)" stroke="var(--rim)" strokeWidth=".4" />),
  }
}

// ---------------------------------------------------------------- bushes, in a box 100 across

const twigs = (rand) =>
  ring(9, 0.2, (a) => {
    const [x, y] = at(30 + rand() * 12, a)
    const [mx, my] = at(18, a + 0.12)
    let d = `M0 0Q${p2([mx, my])} ${p2([x, y])}`
    for (const side of [-1, 1]) d += `M${p2(at(19 + side * 3, a + 0.07))}l${p2(at(13, a + side * 0.6))}`
    return d
  }).join('')

const bushLeaves = (rand, n, size, edge) =>
  Array.from({ length: n }, (_, i) => {
    const k = n - i
    const r = 6.1 * Math.sqrt(k)
    const a = k * 2.39996
    const [x, y] = at(r * 0.78, a)
    return { l: leaf(rand, { a: a + (rand() - 0.5) * 0.7, from: -3, to: size + rand() * 3, w: size * 0.46, x, y, edge, deep: 0.13, veins: 1, peak: 0.45 }), c: ['g1', 'g3', 'g4', 'g1', 'g5'][k % 5] }
  }).map(({ l, c }, i) => <Leaf key={i} l={l} c={c} />)

const redcurrant = (rand) => ({
  base: <path d={twigs(rand)} stroke="var(--twig)" strokeWidth="2.6" fill="none" />,
  leaves: bushLeaves(rand, 36, 15, 4),
  flowers: ring(9, 0.4, (a, i) => <Bloom key={i} x={f(at(i % 2 ? 15 : 30, a)[0])} y={f(at(i % 2 ? 15 : 30, a)[1])} r={3.6} c="petal" eye="mar" />),
  fruit: [[0, -5], [4.6, 0], [-4, 1.6], [0.6, 5.6]].map(([x, y], i) => <Berry key={i} x={x} y={y} r={3.5} />),
})
const goldberry = (rand) => ({
  base: <path d={twigs(rand)} stroke="var(--twig)" strokeWidth="2.6" fill="none" />,
  leaves: bushLeaves(rand, 32, 17, 6),
  flowers: ring(8, 0.1, (a, i) => <Bloom key={i} x={f(at(i % 2 ? 14 : 29, a)[0])} y={f(at(i % 2 ? 14 : 29, a)[1])} r={4} c="petal" eye="g3" />),
  fruit: (
    <>
      <path d={circle(0, 0, 6.6)} fill="var(--fruit)" stroke="var(--rim)" strokeWidth=".9" />
      <path d={[[-3, -3], [1, -4], [4, -1], [-4, 1], [0, 0], [3, 3], [-1, 4]].map(([x, y]) => circle(x, y, 1.9)).join('')} fill="none" stroke="var(--rim)" strokeWidth=".6" />
      <path d="M-3.6 -3.4q1 -1.6 2.8 -1.8" stroke="var(--shine)" strokeWidth="1.2" fill="none" />
    </>
  ),
})
const cherry = (rand) => ({
  base: <path d={twigs(rand)} stroke="var(--twig)" strokeWidth="2.6" fill="none" />,
  leaves: bushLeaves(rand, 40, 14, 0),
  flowers: ring(10, 0.2, (a, i) => <Bloom key={i} x={f(at(i % 2 ? 13 : 30, a)[0])} y={f(at(i % 2 ? 13 : 30, a)[1])} r={4.2} c="petal" eye="red" />),
  fruit: (
    <>
      <path d="M0 -9L-4.4 0M0 -9L4.6 1.4" stroke="var(--g2)" strokeWidth="1.3" fill="none" />
      <Berry x={-4.4} y={1} r={5} />
      <Berry x={4.8} y={2.6} r={4.7} />
    </>
  ),
})

const CROPS = { tomato, cabbage, beans, squash, carrot, strawberry, beet, lettuce, salad, plug, marigold, thyme, chives, sage, lavender, parsley, redcurrant, goldberry, cherry }
const BUSHES = new Set(['redcurrant', 'goldberry', 'cherry'])

let sheet = null // drawn once, shared by every plant
function draw() {
  if (sheet) return sheet
  sheet = Object.entries(CROPS).map(([name, make], i) => ({ name, bush: BUSHES.has(name), ...make(random(140 + i * 17)) }))
  return sheet
}

// The drawings, put in the page once. Only the crops that are planted are sent.
export const Seeds = memo(function Seeds({ crops }) {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
      <defs>
        <g id="gb-seed" strokeLinecap="round">
          <path d="M0 0C-3 -6 -11 -8 -13 -3S-4 3 0 0Z" fill="var(--g3)" stroke="var(--ink)" />
          <path d="M0 0C3 -6 11 -8 13 -3S4 3 0 0Z" fill="var(--g3)" stroke="var(--ink)" transform="rotate(8)" />
        </g>
        {draw()
          .filter((c) => crops.includes(c.name))
          .flatMap((c) =>
            ['base', 'leaves', 'flowers', 'fruit']
              .filter((k) => c[k])
              .map((k) => (
                <g key={c.name + k} id={`gb-${c.name}-${k}`} strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                  {c[k]}
                </g>
              ))
          )}
      </defs>
    </svg>
  )
})

const has = (crop, part) => Boolean(draw().find((c) => c.name === crop)?.[part])

// One plant. `n` only turns it, so that neighbours do not look alike.
export const Plant = memo(function Plant({ crop, n = 0, fruit = 0, s }) {
  const bush = BUSHES.has(crop)
  const rand = random(n * 131 + crop.length * 7)
  const turn = f(rand() * 360)
  const box = bush ? '-50 -50 100 100' : '-30 -30 60 60'
  // fruit hangs in clusters of three
  const spots = Array.from({ length: fruit }, (_, i) => {
    const cluster = Math.floor(i / 3)
    const a = cluster * 2.4 + n
    const [cx, cy] = at(fruit > 3 ? 12 + ((cluster * 11) % 17) : 9, a)
    const [x, y] = at(8.6, a + ((i % 3) * TAU) / 3)
    return `translate(${f(cx + x)} ${f(cy + y)})`
  })
  const layer = (part, cls) => (part === 'fruit' && bush ? spots.map((t, i) => <g key={cls + i} transform={t}><use href={`#gb-${crop}-fruit`} className={cls} /></g>) : <use href={`#gb-${crop}-${part}`} className={cls} />)
  return (
    <svg className={`${s.plant} ${bush ? s.bush : ''}`} data-plant="" data-crop={crop} viewBox={box} aria-hidden="true" focusable="false">
      {/* fruit on a bush keeps upright; everything else is turned */}
      <g transform={`rotate(${turn})`}>
        {/* the hole it was sown in */}
        {!bush && crop !== 'salad' && <path d="M-5 1a5 4.6 0 1 0 10 0a5 4.6 0 1 0 -10 0M-6.5 3.5a7 6.5 0 0 0 13 0" fill="#1f130b" stroke="#a48a6c" strokeWidth="1.1" />}
        {has(crop, 'base') && <use href={`#gb-${crop}-base`} />}
        <use href="#gb-seed" className={s.seed} />
        {layer('leaves', s.sketch)}
        {layer('leaves', s.leaves)}
        {has(crop, 'flowers') && layer('flowers', s.flowers)}
      </g>
      <g transform={bush ? undefined : `rotate(${turn})`}>
        {layer('fruit', s.fruit)}
        {layer('fruit', s.ripe)}
      </g>
    </svg>
  )
})
