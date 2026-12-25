// The slide as a plain drawing, shown until the lens is lit and whenever it cannot be.
import { PAPER, SLIDE } from './place'
import s from './microscope.module.css'

function blob(k) {
  const pts = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2
    const w = Math.sin(i * 2.4 + k.seed * 40) * 0.09 + Math.sin(i * 5.1 + k.seed * 90) * 0.05
    const r = k.wr * (0.86 + w) * 100
    return [k.x * 100 + Math.cos(a) * r, k.y * 100 + Math.sin(a) * r]
  })
  const mid = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`
  return `M${mid(pts[13], pts[0])}` + pts.map((q, i) => `Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${mid(q, pts[(i + 1) % 14])}`).join('')
}

export default function Still({ root }) {
  const { w, h } = SLIDE
  return (
    <svg className={s.still} viewBox="-100 -100 200 200" aria-hidden="true">
      <rect x={-w * 100} y={-h * 100} width={w * 200} height={h * 200} rx="2" className={s.glass} />
      {root.kids
        .filter((k) => !k.paper)
        .map((k) => (
          <path key={k.key} d={blob(k)} className={k.i % 2 ? s.blotA : s.blotB} />
        ))}
      {[-1, 1].map((d) => (
        <rect key={d} x={(d * PAPER.x - PAPER.w) * 100} y={-PAPER.h * 100} width={PAPER.w * 200} height={PAPER.h * 200} className={s.gum} />
      ))}
    </svg>
  )
}
