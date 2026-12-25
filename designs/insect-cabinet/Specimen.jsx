import { memo } from 'react'
import { grain } from './specimens'
import s from './cabinet.module.css'

const BOX = { beetle: '-74 -92 148 184', moth: '-104 -86 208 176', dragonfly: '-104 -66 208 156', mite: '-60 -72 120 134' }

const Mark = ({ k }) =>
  k.r !== undefined ? (
    <circle cx={k.x} cy={k.y} r={k.r} fill={`var(--${k.f})`} />
  ) : (
    <path d={k.d} fill={k.f ? `var(--${k.f})` : 'none'} stroke={k.s && `var(--${k.s})`} strokeWidth={k.w} opacity={k.o} strokeLinejoin="round" strokeLinecap="round" />
  )

// Every drawing is written into the page once, as its right half. The specimens refer to it.
export const Drawings = memo(function Drawings({ list }) {
  return (
    <svg className={s.store} width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        {list.map((x) => (
          <g key={x.id} id={x.id}>
            {x.half.map((k, i) => (
              <Mark key={i} k={k} />
            ))}
          </g>
        ))}
      </defs>
    </svg>
  )
})

export function Specimen({ drawing, pinned = true, className = '' }) {
  const { id, kind, pin } = drawing
  const [x, y] = pin
  const r = kind === 'mite' ? 4 : 3.6
  return (
    <svg className={`${s.specimen} ${className}`} viewBox={BOX[kind]} data-kind={kind} aria-hidden="true" focusable="false">
      <g className={s.body}>
        <use href={`#${id}`} />
        <use href={`#${id}`} transform="scale(-1 1)" />
      </g>
      {pinned && (
        <>
          <path d={`M${x} ${y}l13 9`} stroke="var(--shadow)" strokeWidth="2.2" strokeLinecap="round" opacity=".5" />
          <circle cx={x} cy={y} r={r} fill="var(--brass-l)" stroke="var(--ink)" strokeWidth="1.3" />
        </>
      )}
    </svg>
  )
}

// The place kept for the next one: an outline only.
export function Ghost({ edge, className = '' }) {
  return (
    <svg className={`${s.specimen} ${s.ghost} ${className}`} viewBox={BOX.moth} aria-hidden="true" focusable="false">
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          {edge.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      ))}
    </svg>
  )
}

export const Grain = memo(function Grain({ seed, lines }) {
  const g = grain(seed, lines)
  return (
    <svg className={s.grain} viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {g.lines.map((l, i) => (
        <path key={i} d={l.d} strokeWidth={l.w} />
      ))}
      <ellipse cx={g.knot[0]} cy={g.knot[1]} rx={g.knot[2]} ry={g.knot[3]} />
    </svg>
  )
})

export const Knob = ({ className = '' }) => (
  <svg className={`${s.knob} ${className}`} viewBox="-30 -30 60 60" aria-hidden="true" focusable="false">
    <circle cx="4" cy="6" r="22" fill="var(--shadow)" opacity=".55" />
    <circle r="22" fill="var(--brass-d)" stroke="var(--shadow)" strokeWidth="1.5" />
    <circle r="17.5" fill="var(--brass)" stroke="var(--shadow)" strokeWidth="1" />
    <path d="M-12 -4A13 13 0 0 1 4 -12.4" fill="none" stroke="var(--brass-l)" strokeWidth="4" strokeLinecap="round" />
    <circle r="5" fill="var(--brass-d)" stroke="var(--shadow)" strokeWidth="1" />
  </svg>
)

export const Wallpaper = memo(function Wallpaper({ edges }) {
  const [moth, beetle] = edges
  const both = (list, at) =>
    [1, -1].map((side) => (
      <g key={side} transform={`${at} scale(${side} 1)`}>
        {list.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    ))
  return (
    <svg className={s.wallpaper} width="100%" height="100%" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="ic-paper" width="176" height="152" patternUnits="userSpaceOnUse">
          {both(moth, 'translate(44 38) scale(.4)')}
          {both(beetle, 'translate(132 38) scale(.3)')}
          {both(beetle, 'translate(44 114) scale(.3)')}
          {both(moth, 'translate(132 114) scale(.4)')}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#ic-paper)" />
    </svg>
  )
})
