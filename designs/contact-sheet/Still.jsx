// A scene written as SVG: what the first paint shows until the grain is in, and all there is without scripts.
import { camera, draw, H, W } from './scenes'

export default function Still({ scene, id }) {
  const cam = camera(scene)
  const steps = draw(scene)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        {steps.map((o, i) => {
          if (!o.f || typeof o.f === 'string') return null
          const stops = o.f.s.map(([at, c], j) => <stop key={j} offset={at} stopColor={c} />)
          const units = { id: `${id}-${i}`, gradientUnits: 'userSpaceOnUse', key: i }
          const { key, ...rest } = units
          return o.f.l ? (
            <linearGradient key={key} {...rest} x1={o.f.l[0]} y1={o.f.l[1]} x2={o.f.l[2]} y2={o.f.l[3]}>
              {stops}
            </linearGradient>
          ) : (
            <radialGradient key={key} {...rest} cx={o.f.r[0]} cy={o.f.r[1]} r={o.f.r[2]}>
              {stops}
            </radialGradient>
          )
        })}
      </defs>
      <g strokeLinecap="round" transform={`translate(${(W / 2 + cam.x).toFixed(1)} ${(H / 2 + cam.y).toFixed(1)}) rotate(${cam.a.toFixed(2)}) scale(${cam.z.toFixed(3)}) translate(${-W / 2} ${-H / 2})`}>
        {steps.map((o, i) => (
          <path key={i} d={o.d} fill={!o.f ? 'none' : typeof o.f === 'string' ? o.f : `url(#${id}-${i})`} stroke={o.k} strokeWidth={o.w} opacity={o.a} />
        ))}
      </g>
    </svg>
  )
}
