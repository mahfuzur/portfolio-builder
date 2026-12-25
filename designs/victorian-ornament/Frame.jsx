// The border of an open plate. It is drawn for the size the plate will have, in an upper and a lower half that hang
// from the top and the bottom edge. While the plate lengthens, both halves stay with their own corners.
import { memo, useId, useMemo } from 'react'
import Engraving from './Engraving'
import { arm, boss, corner, hand } from './ornament'
import s from './ornament.module.css'

export const WIDE = 60 // width of the border with a vine
export const SLIM = 24 // and of the single rule with four corner pieces
export const DROP = { wide: 14, slim: 34 } // how far below the border the title sits, clear of the corner flourishes
export const isSlim = (w) => w < 560
export const band = (w) => (isSlim(w) ? SLIM : WIDE)
export const headroom = (w) => band(w) + (isSlim(w) ? DROP.slim : DROP.wide)

const GROUND = { level: 'M0 1H8', upright: 'M1 0V8', slant: 'M-1 4L4 -1M-1 8L8 -1M3 8L8 3', back: 'M-1 4L4 9M0 0L8 8M4 -1L9 4' }

function Half({ w, h, foot, grown, seed }) {
  const id = useId().replace(/[^\w-]/g, '')
  const slim = isSlim(w)
  const T = band(w)
  const half = h / 2
  const end = half + 1 // the halves overlap a little, or a thin gap could show between them
  const art = useMemo(() => {
    const H = hand(seed)
    return {
      H,
      corner: corner(slim ? 28 : T, H, slim ? 0.55 : 1),
      across: slim ? null : arm(T, w / 2, T, H),
      down: slim ? null : arm(T, half, T, H),
      boss: boss(T, H),
    }
  }, [seed, slim, T, w, half])

  // everything below is the left corner of the half; it is mirrored for the right one
  const rules = slim
    ? [`M${w / 2} 5.5H5.5V${end}`]
    : [`M${w / 2} 1.5H1.5V${end}`, `M${w / 2} 5.5H5.5V${end}`, `M${w / 2} ${T - 2}H${T - 2}V${end}`, `M${w / 2} ${T + 1.6}H${T + 1.6}V${end}`]
  const weights = slim ? [2.2] : [3, 1, 1, 2]
  const side = (
    <>
      {!slim && <path className={s.ground} d={`M${w / 2} 6H6V${end}H${T - 2}V${T - 2}H${w / 2}Z`} fill={`url(#${id})`} />}
      {rules.map((d, i) => (
        <path key={i} className={s.rule} d={d} strokeWidth={weights[i]} pathLength="1" />
      ))}
      {!slim && <Engraving parts={art.across} />}
      {!slim && (
        <g transform="matrix(0 1 1 0 0 0)">
          <Engraving parts={art.down} />
        </g>
      )}
      <Engraving parts={art.corner} />
    </>
  )
  return (
    <div className={`${s.half} ${foot ? s.foot : ''}`} data-grown={grown ? '' : undefined}>
      <svg width={w} height={half} viewBox={`0 0 ${w} ${half}`} style={foot ? { transform: 'scaleY(-1)' } : undefined}>
        <defs>
          <pattern id={id} width="8" height={art.H.ground === 'level' ? 3 : 8} patternUnits="userSpaceOnUse">
            <path className={s.hatch} d={art.H.ground === 'upright' ? 'M1 0V8M4 0V8M7 0V8' : GROUND[art.H.ground]} />
          </pattern>
        </defs>
        {side}
        <g transform={`translate(${w} 0) scale(-1 1)`}>{side}</g>
        {!slim && (
          <>
            <g transform={`translate(${w / 2} ${T / 2})`}>
              <Engraving parts={art.boss} />
            </g>
            <g transform={`translate(${T / 2} ${half}) rotate(90)`}>
              <Engraving parts={art.boss} />
            </g>
            <g transform={`translate(${w - T / 2} ${half}) rotate(90)`}>
              <Engraving parts={art.boss} />
            </g>
          </>
        )}
      </svg>
    </div>
  )
}

export default memo(function Frame({ w, h, seed, grown }) {
  return (
    <div className={s.frame} aria-hidden="true">
      <Half w={w} h={h} seed={seed} grown={grown} />
      <Half w={w} h={h} seed={seed} grown={grown} foot />
    </div>
  )
})
