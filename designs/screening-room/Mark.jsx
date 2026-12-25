// The one large shape on a poster. `turn` is where it stands; every episode of a season moves it on by one,
// so the episodes read as frames of the same picture.
import { PAIRS } from './posters'

const RINGS = [
  [58, 46, 34, 22],
  [82, 74, 46, 28],
  [66, 8, 44, 18],
  [42, 60, 52, 14],
]
const BARS = [
  [58, 24, 30],
  [70, 40, -32],
  [48, 34, 90],
  [62, 52, 0],
]

function shape(kind, n) {
  const t = n % 4
  if (kind === 'ring') {
    const [x, y, r, w] = RINGS[t]
    return <circle cx={x} cy={y} r={r} fill="none" stroke="currentColor" strokeWidth={w} />
  }
  if (kind === 'bar') {
    const [x, w, a] = BARS[t]
    return <rect x={x - w / 2} y="-90" width={w} height="280" fill="currentColor" transform={`rotate(${a} ${x} 50)`} />
  }
  if (kind === 'steps') {
    // three to six steps, climbing one way and then the other
    const c = 3 + t
    const u = 108 / c
    let d = 'M-4 104'
    for (let i = 0; i < c; i++) d += `V${104 - u * (i + 1)}H${-4 + u * (i + 1)}`
    return <path d={`${d}V104Z`} fill="currentColor" transform={t % 2 ? 'matrix(-1 0 0 1 100 0)' : undefined} />
  }
  // arc: a half ring, turned a quarter each time
  return <path d="M-10 104A60 60 0 0 1 110 104H74A24 24 0 0 0 26 104Z" fill="currentColor" transform={`rotate(${t * 90} 50 50)`} />
}

export default function Mark({ look, frame = 0, className }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true" focusable="false" style={{ color: PAIRS[look.color].shape }}>
      {shape(look.shape, look.turn + frame)}
    </svg>
  )
}

export const paint = (look) => ({ background: PAIRS[look.color].ground, color: PAIRS[look.color].ink })
