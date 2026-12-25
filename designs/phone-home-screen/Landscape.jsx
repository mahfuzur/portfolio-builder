import { memo, useMemo } from 'react'
import { landscape, SCHEMES, wallpaper } from './hills'
import { mix } from './model'
import s from './phone.module.css'

export const Wallpaper = memo(function Wallpaper({ initials, color, text }) {
  const { moon, layers } = useMemo(() => wallpaper(initials), [initials])
  const tone = [mix(color, '#8fa6e0', 0.3), mix(color, '#7f97d6', 0.13), mix(color, '#0b0f1d', 0.42)]
  return (
    <svg className={s.wallpaper} viewBox="0 0 400 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <circle cx={moon.x} cy={moon.y} r={moon.r * 1.9} fill={mix(color, text, 0.05)} />
      <circle cx={moon.x} cy={moon.y} r={moon.r * 1.4} fill={mix(color, text, 0.11)} />
      <circle cx={moon.x} cy={moon.y} r={moon.r} fill={mix(color, text, 0.2)} />
      {layers.map((d, i) => (
        <path key={i} d={d} fill={tone[i]} />
      ))}
    </svg>
  )
})

const Tree = ({ x, s: k, pointed, fill }) => (
  <g transform={`translate(${x} 352) scale(${k})`} fill={fill}>
    <rect x="-2" y="-30" width="4" height="46" />
    {pointed ? <path d="M0-74L15-20H-15Z" /> : <ellipse cy="-42" rx="14" ry="21" />}
  </g>
)

// the colour the picture ends in at its lower edge
export const ground = (n) => SCHEMES[n % SCHEMES.length].near

export const Landscape = memo(function Landscape({ text, n, className }) {
  const a = useMemo(() => landscape(text, n), [text, n])
  const c = a.colors
  return (
    <svg className={className} viewBox="0 0 400 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="400" height="400" fill={c.sky} />
      <circle cx={a.sun.x} cy={a.sun.y} r={a.sun.r} fill={c.sun} />
      <path d={a.far} fill={c.far} />
      {a.water ? (
        <>
          <path d={a.own} fill={c.mid} />
          <rect y="244" width="400" height="156" fill={mix(c.sky, c.far, 0.55)} />
          {a.glints.map((g, i) => (
            <rect key={i} x={g.x - g.half} y={g.y} width={g.half * 2} height="7" rx="3.5" fill={c.sun} />
          ))}
        </>
      ) : (
        <path d={a.own} fill={c.mid} />
      )}
      {a.trees.map((t, i) => (
        <Tree key={i} {...t} pointed={a.pointed} fill={c.near} />
      ))}
      <path d={a.near} fill={c.near} />
    </svg>
  )
})
