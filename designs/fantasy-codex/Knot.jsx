// Interlaced gold knots. A knot is one closed curve; where it crosses itself the strand goes over and under by turns.

const r1 = (n) => Math.round(n * 10) / 10
const d = (pts) => 'M' + pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')

function weave(at, steps, reach) {
  const pts = Array.from({ length: steps }, (_, i) => at((i / steps) * Math.PI * 2))
  const get = (i) => pts[((i % steps) + steps) % steps]
  const hits = []
  for (let i = 0; i < steps; i++)
    for (let j = i + 2; j < steps; j++) {
      if (i === 0 && j === steps - 1) continue
      const [ax, ay] = get(i)
      const [bx, by] = get(i + 1)
      const [cx, cy] = get(j)
      const [ex, ey] = get(j + 1)
      const den = (bx - ax) * (ey - cy) - (by - ay) * (ex - cx)
      if (!den) continue
      const t = ((cx - ax) * (ey - cy) - (cy - ay) * (ex - cx)) / den
      const u = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / den
      if (t >= 0 && t < 1 && u >= 0 && u < 1) hits.push(i, j)
    }
  hits.sort((a, b) => a - b)
  const over = hits.filter((_, i) => i % 2 === 0).map((i) => d(Array.from({ length: reach * 2 + 2 }, (_, k) => get(i - reach + k))))
  return { all: d(pts) + 'Z', over: over.join('') }
}

const CORNER = weave((t) => {
  const a = t * 3
  const r = 30 + 14.5 * Math.cos(4 * t)
  return [50 + r * Math.cos(a + Math.PI / 4), 50 + r * Math.sin(a + Math.PI / 4)]
}, 300, 5)

const PLAIT = weave((t) => [100 + 46 * Math.cos(t), 20 + 11 * Math.sin(5 * t)], 260, 3)

const Strands = ({ k, w }) => (
  <>
    <path d={k.all} stroke="var(--ink)" strokeWidth={w + 3.4} />
    <path d={k.all} stroke="var(--gold)" strokeWidth={w} />
    <path d={k.all} stroke="var(--pale)" strokeWidth={w * 0.28} />
    <path d={k.over} stroke="var(--ink)" strokeWidth={w + 3.4} />
    <path d={k.over} stroke="var(--gold)" strokeWidth={w + 0.2} strokeLinecap="square" />
    <path d={k.over} stroke="var(--pale)" strokeWidth={w * 0.28} strokeLinecap="square" />
  </>
)

export function Corner({ className }) {
  return (
    <svg className={className} viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <path d="M50 4L96 50L50 96L4 50Z" fill="var(--lapis)" stroke="var(--ink)" strokeWidth="5" strokeLinejoin="round" />
      <path d="M50 4L96 50L50 96L4 50Z" stroke="var(--gold)" strokeWidth="2.6" strokeLinejoin="round" />
      <Strands k={CORNER} w={5.4} />
      <circle cx="50" cy="50" r="6.5" fill="var(--vermilion)" stroke="var(--gold)" strokeWidth="2.4" />
    </svg>
  )
}

// a short plait between two rules, to part one thing from the next
export function Plait({ className }) {
  return (
    <svg className={className} viewBox="0 0 200 40" fill="none" aria-hidden="true">
      <path d="M2 20H46M154 20H198" stroke="var(--gold)" strokeWidth="2.2" />
      <path d="M2 20l6-4l6 4l-6 4zM198 20l-6-4l-6 4l6 4z" fill="var(--gold)" />
      <Strands k={PLAIT} w={3.6} />
    </svg>
  )
}
