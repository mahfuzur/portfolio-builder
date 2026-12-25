import s from './chart.module.css'

const r1 = (v) => Math.round(v * 10) / 10

// A spoke per skill group. It starts as a line, then a hollow bar, then a solid one, as wind roses are drawn.
export default function Rose({ rose, t, rtl }) {
  const n = rose.length
  const R = 46
  let thin = ''
  let hollow = ''
  let solid = ''
  const numbers = rose.map((g, i) => {
    const a = ((i + (n < 3 ? 0.5 : 0)) / n) * Math.PI * 2 * (rtl ? -1 : 1) - Math.PI / 2
    const x = Math.cos(a)
    const y = Math.sin(a)
    const len = 7 + (R - 7) * Math.min(1, g.length(t)) ** 0.7
    const bar = (from, to, w) => {
      const p = (r, k) => `${r1(x * r - y * w * k)} ${r1(y * r + x * w * k)}`
      return `M${p(from, 1)}L${p(to, 1)}L${p(to, -1)}L${p(from, -1)}Z`
    }
    thin += `M${r1(x * 5)} ${r1(y * 5)}L${r1(x * Math.min(len, 20))} ${r1(y * Math.min(len, 20))}`
    if (len > 20) hollow += bar(20, Math.min(len, 33), 2.2)
    if (len > 33) solid += bar(33, len, 4)
    return { x: r1(x * (R + 8.5)), y: r1(y * (R + 8.5)) }
  })
  return (
    <svg className={s.rose} viewBox="-61 -61 122 122" aria-hidden="true" focusable="false">
      <circle r={R} className={s.dial} />
      <circle r="5" className={s.hub} />
      <path d={thin} className={s.hub} />
      <path d={hollow} className={s.hollow} />
      <path d={solid} className={s.solid} />
      {numbers.map((p, i) => (
        <text key={i} x={p.x} y={p.y} dy=".35em">
          {i + 1}
        </text>
      ))}
    </svg>
  )
}
