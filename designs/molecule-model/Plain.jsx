// The page without the bench: what the server sends, and what stays without scripts or WebGL.
import { Outline } from './Text'
import s from './molecule.module.css'

const K = 54 // pixels to a ball unit

function Flat({ data, m }) {
  const at = m.spots.map(([x, y, z], i) => ({ x: x * K, y: -y * K, z, r: m.balls[i].r * K, b: m.balls[i] }))
  const wide = 62 // room for a name at either side
  const [l, r] = [Math.min(...at.map((p) => p.x - Math.max(p.r, wide))), Math.max(...at.map((p) => p.x + Math.max(p.r, wide)))]
  const [t, b] = [Math.min(...at.map((p) => p.y - p.r)) - 4, Math.max(...at.map((p) => p.y + p.r)) + 24]
  const box = [l, t, r - l, b - t].map((x) => Math.round(x))
  const name = `Drawing of the model: ${m.balls.map((x) => x.name).join(', ')}`
  return (
    <svg className={s.flat} viewBox={box.join(' ')} style={{ maxWidth: box[2] }} role="img" aria-label={name}>
      {m.sticks.map((k) => {
        const [p, q] = [at[k.a], at[k.b]]
        const n = Math.min(3, Math.max(1, k.projects.length))
        const len = Math.sqrt((q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y)) || 1
        return Array.from({ length: n }, (_, i) => {
          const o = (i - (n - 1) / 2) * 11
          const [ox, oy] = [(-(q.y - p.y) / len) * o, ((q.x - p.x) / len) * o]
          return <line key={k.id + i} x1={(p.x + ox).toFixed(1)} y1={(p.y + oy).toFixed(1)} x2={(q.x + ox).toFixed(1)} y2={(q.y + oy).toFixed(1)} stroke={data.colors.stick} strokeWidth="7" />
        })
      })}
      {[...at].sort((p, q) => p.z - q.z).map((p) => (
        <circle key={p.b.id} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r={p.r.toFixed(1)} fill={data.colors[p.b.tint]} />
      ))}
      {at.map((p) => (
        <text key={p.b.id} x={p.x.toFixed(1)} y={(p.y + p.r + 16).toFixed(1)} textAnchor="middle" stroke={data.colors.bench} strokeWidth="5" paintOrder="stroke" fill={data.colors.ink}>
          {p.b.label}
        </text>
      ))}
    </svg>
  )
}

export default function Plain({ data }) {
  const meta = [data.label, data.where].filter(Boolean).join(' · ')
  return (
    <main className={s.plain}>
      <header className={s.sheet}>
        <h1>{data.name}</h1>
        {meta && <p>{meta}</p>}
      </header>
      <Outline data={data} picture={(m) => <Flat data={data} m={m} />} />
    </main>
  )
}
