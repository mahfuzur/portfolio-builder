import { useId } from 'react'
import { TABLES, spot } from './spread'
import s from './card-spread.module.css'

const at = (r, deg) => {
  const a = (deg * Math.PI) / 180
  return [r * Math.sin(a), -r * Math.cos(a)]
}
const arc = (r, from, to) => {
  const [a, b] = at(r, from)
  const [x, y] = at(r, to)
  return `M${a.toFixed(1)} ${b.toFixed(1)}A${r} ${r} 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`
}

// What is printed on the cloth in gold: a place for every card, the lines under them, and
// what the person does and where. Threads are the exception: they run between the cards that
// hold the same jobs, for as long as one of those cards is pointed at.
export function Felt({ mode, places, rtl, text, threads }) {
  const id = useId()
  const { w, h, r, arc: span } = TABLES[mode]
  const n = places.length
  const spots = places.map((k, i) => spot(mode, i, n, rtl))
  const reach = Math.max(28, n > 1 ? Math.abs(spots[0].deg) + (w / 2 / r) * 57.3 : 28)
  const inner = r - h / 2 - 13
  const line = inner - (mode === 'tall' ? 20 : 27)
  // Capitals this wide, spaced this far apart, take about one size of type each
  const room = (line * Math.min(136, span) * Math.PI) / 180
  const size = Math.min(mode === 'tall' ? 15 : 17, room / Math.max(1, [...text].length * 0.92))

  return (
    <svg className={s.felt} viewBox="-600 -600 1200 1200" aria-hidden="true">
      <g fill="none" stroke="var(--gold)">
        <path d={arc(inner, -reach, reach)} strokeWidth="1.6" opacity=".7" />
        <path d={arc(inner - 6, -reach, reach)} strokeWidth=".7" opacity=".7" />
        {spots.map((p, i) => (
          <g key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.deg.toFixed(2)})`} opacity={places[i] ? 0.16 : 0.62}>
            <rect x={-w / 2 + 3} y={-h / 2 + 3} width={w - 6} height={h - 6} rx="8" strokeWidth="1.4" />
            <rect x={-w / 2 + 9} y={-h / 2 + 9} width={w - 18} height={h - 18} rx="4" strokeWidth=".6" />
            <path d="M0 -15L13 8H-13ZM-20 14H20M-12 19H12" strokeWidth="1.1" />
          </g>
        ))}
      </g>
      {size > 9 && (
        <>
          <path id={id} d={arc(line, -80, 80)} fill="none" />
          <text className={s.lettering} fontSize={size.toFixed(1)}>
            <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
              {text}
            </textPath>
          </text>
        </>
      )}
      {threads.map(([from, to], i) => {
        const [a, b] = at(inner + 6, spots[from].deg)
        const [x, y] = at(inner + 6, spots[to].deg)
        return (
          <g key={`${from}-${to}`} className={s.thread}>
            <path d={`M${a.toFixed(1)} ${b.toFixed(1)}Q${((a + x) * 0.32).toFixed(1)} ${((b + y) * 0.32).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`} pathLength="1" style={{ '--i': i }} />
            <circle cx={a} cy={b} r="4" />
            <circle cx={x} cy={y} r="4" />
          </g>
        )
      })}
    </svg>
  )
}
