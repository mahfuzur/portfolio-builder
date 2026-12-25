// A five-leaf shutter. Each leaf is a wedge from the middle outwards; sliding every leaf along
// to a corner of a pentagon opens a five-sided hole of exactly the right shape between them.
import s from './shutter.module.css'

const at = (deg, r) => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r].map((v) => Math.round(v * 100) / 100)
const LEAVES = [0, 1, 2, 3, 4].map((i) => {
  const corner = at(i * 72 - 90, 1)
  const a = i * 72 - 90 + 126 - 72 // the way the pentagon's side runs into this corner, carried on past it
  const wedge = [at(a, 900), at(a + 36, 900), at(a + 72, 900)]
  return { corner, d: `M0 0L${wedge.map((p) => p.join(' ')).join('L')}z`, edge: `M0 0L${wedge[0].join(' ')}`, a }
})

// move: "open" or "close"; `page` is the slow first one
export default function Shutter({ move, page }) {
  return (
    <svg key={move} className={page ? `${s.shutter} ${s.page}` : s.shutter} data-move={move} viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g className={s.turn}>
        {LEAVES.map((l, i) => (
          <g key={i} className={s.leaf} style={{ '--x': l.corner[0], '--y': l.corner[1] }}>
            <path d={l.d} className={s.blade} data-leaf={i} />
            <path d={l.edge} className={s.edge} />
          </g>
        ))}
      </g>
    </svg>
  )
}
