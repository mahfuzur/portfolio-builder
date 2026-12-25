// A still, finished stretch of the painting, for the plain document that is there before scripts run, or without them.
import { still } from './ink'
import s from './handscroll.module.css'

const RUN = [[0, 1], [0.3, 0.7], [0.62, 0.26], [0.85, 0.06], [1, 0]]

export const Inks = () => (
  <svg className={s.inks} aria-hidden="true" focusable="false">
    <defs>
      {['ink', 'paper'].map((c) => (
        <linearGradient key={c} id={`hs-${c}`} x1="0" y1="0" x2="0" y2="1">
          {RUN.map(([at, a]) => (
            <stop key={at} offset={at} stopColor={`var(--${c})`} stopOpacity={a} />
          ))}
        </linearGradient>
      ))}
    </defs>
  </svg>
)

export default function Band({ scene }) {
  return (
    <svg className={s.band} viewBox={`0 0 ${scene.w} 100`} aria-hidden="true" focusable="false">
      {still(scene.patches).map((m, i) => (
        <path key={i} d={m.d} fill={m.fade === 'down' ? `url(#hs-${m.colour})` : `var(--${m.colour})`} fillOpacity={m.tone} />
      ))}
    </svg>
  )
}
