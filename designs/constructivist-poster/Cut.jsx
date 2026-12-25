import { useId } from 'react'
import { print } from './halftone'
import s from './poster.module.css'

// One cut-out: grey print, ink and paper dots, and the pale edge the scissors left.
export default function Cut({ name, className = '' }) {
  const id = useId()
  const { box, parts, lines, thick } = print(name)
  return (
    <svg className={`${s.cut} ${className}`} viewBox={`-16 -16 ${box[0] + 32} ${box[1] + 32}`} preserveAspectRatio={name === 'pole' ? 'xMinYMid slice' : undefined} aria-hidden="true" focusable="false">
      <defs>
        {parts.map((p, i) => (
          <clipPath key={i} id={`${id}${i}`}>
            <path d={p.d} />
          </clipPath>
        ))}
      </defs>
      {['cutEdge', 'cutPaper'].map((c) => (
        <g key={c} className={s[c]}>
          {parts.map((p, i) => (
            <path key={i} d={p.d} />
          ))}
        </g>
      ))}
      {parts.map((p, i) => (
        <g key={i}>
          <path className={s.cutGrey} d={p.d} />
          <g clipPath={`url(#${id}${i})`} className={s.cutDots}>
            {p.ink.map((g) => (
              <path key={g.w} className={s.cutInk} d={g.d} strokeWidth={g.w} />
            ))}
            {p.paper.map((g) => (
              <path key={g.w} className={s.cutLight} d={g.d} strokeWidth={g.w} />
            ))}
          </g>
          <path className={s.cutLine} d={p.d} />
        </g>
      ))}
      {lines && <path className={s.cutLine} d={lines} />}
      {thick && <path className={s.cutThick} d={thick} />}
    </svg>
  )
}
