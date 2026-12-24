// One world as a still picture, with the next one small inside it. This is what the page shows before the zoom
// starts, without scripts, and when less motion is asked for.
import { drawWorld, openingPath, restView } from './scenes'
import { objectShades } from './palette'

const VIEW = restView(1600, 1000)

function Shapes({ list, shades, ink }) {
  return list.map((s, i) => (
    <g key={i}>
      {s.sh && <path d={s.d} fill={ink} opacity=".17" transform={`translate(${s.sh * 0.25} ${s.sh * 0.7})`} />}
      <path d={s.d} fill={s.f ? shades[s.f] || s.f : 'none'} stroke={shades[s.st] || s.st} strokeWidth={s.sw} opacity={s.a} />
    </g>
  ))
}

function World({ P, m, k, depth, id }) {
  const level = m.levels[k % m.levels.length]
  const { under, over, hold } = drawWorld(P, level, m, VIEW)
  const shades = objectShades(P, 0)
  const clip = `${id}-${depth}`
  return (
    <>
      <Shapes list={under} shades={shades} ink={P.ink} />
      {depth > 0 && (
        <>
          <clipPath id={clip}>
            <path d={openingPath(hold)} />
          </clipPath>
          <g clipPath={`url(#${clip})`}>
            <g transform={`translate(${hold.x - 800 * hold.q} ${hold.y - 500 * hold.q}) scale(${hold.q})`}>
              <World P={P} m={m} k={k + 1} depth={depth - 1} id={id} />
            </g>
          </g>
        </>
      )}
      <Shapes list={over} shades={shades} ink={P.ink} />
    </>
  )
}

export default function Still({ P, m, k, className }) {
  return (
    <svg className={className} viewBox="0 0 1600 1000" preserveAspectRatio={m.rtl ? 'xMinYMid slice' : 'xMaxYMid slice'} aria-hidden="true" focusable="false">
      <g transform={m.rtl ? 'translate(1600 0) scale(-1 1)' : undefined}>
        <World P={P} m={m} k={k} depth={1} id={`ww-${k}`} />
      </g>
    </svg>
  )
}
