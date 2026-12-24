// A rubber stamp, printed as each memo comes to rest. The filter breaks the ink up.
import { chance } from './layout'
import s from './letterhead.module.css'

export const InkFilter = () => (
  <svg width="0" height="0" className={s.defs} aria-hidden="true" focusable="false">
    <filter id="lo-ink" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="fine" />
      <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="11" result="broad" />
      <feDisplacementMap in="SourceGraphic" in2="fine" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="rough" />
      <feColorMatrix in="fine" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 3.8" result="specks" />
      <feColorMatrix in="broad" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -4 3.3" result="patches" />
      <feComposite in="rough" in2="specks" operator="in" result="speckled" />
      <feComposite in="speckled" in2="patches" operator="in" />
    </filter>
  </svg>
)

const BOX = {
  box: { w: 176, h: 74 },
  oval: { w: 172, h: 86 },
  round: { w: 112, h: 112 },
}

export default function Stamp({ stamp, today, seed }) {
  const { shape, word, since } = stamp
  const under = stamp.today ? today : stamp.year && (since ? `since ${stamp.year}` : stamp.year)
  const long = word.length
  const size = Math.max(17, Math.min(25, 224 / long))
  const { w, h } = shape === 'box' && !under ? { w: Math.max(150, long * (size * 0.66 + 2) + 36), h: 54 } : BOX[shape]
  const c = w / 2
  return (
    <svg
      className={s.stamp}
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
      style={{ '--lean': `${(chance(seed, 21) * 15 - 11).toFixed(1)}deg` }}
      role="img"
      aria-label={`Stamped ${word}${under ? ` ${under}` : ''}`}
    >
      <g filter="url(#lo-ink)" fill="none" stroke="currentColor">
        {shape === 'box' && (
          <>
            <rect x="4" y="4" width={w - 8} height={h - 8} rx="4" strokeWidth="3.4" />
            <rect x="10" y="10" width={w - 20} height={h - 20} rx="1.5" strokeWidth="1.1" />
          </>
        )}
        {shape === 'oval' && (
          <>
            <ellipse cx={c} cy={h / 2} rx={c - 4} ry={h / 2 - 4} strokeWidth="3" />
            <ellipse cx={c} cy={h / 2} rx={c - 10} ry={h / 2 - 10} strokeWidth="1" />
          </>
        )}
        {shape === 'round' && (
          <>
            <circle cx={c} cy={c} r={c - 4} strokeWidth="3" />
            <path d={`M10 44H${w - 10}M10 76H${w - 10}`} strokeWidth="1.6" />
            <path d="M40 24l5 0M53.5 20l5 0M67 24l5 0M40 90l5 0M53.5 94l5 0M67 90l5 0" strokeWidth="3" />
          </>
        )}
        <g fill="currentColor" stroke="none" textAnchor="middle" className={s.stampText}>
          {shape === 'round' ? (
            <>
              <text x={c} y="38" fontSize="11.5" letterSpacing="0.6">
                {word}
              </text>
              <text x={c} y="70" fontSize="28" letterSpacing="1">
                {under}
              </text>
            </>
          ) : (
            <>
              <text x={c} y={under ? h / 2 - (shape === 'oval' ? 1 : 0) : h / 2 + size * 0.36} fontSize={size} letterSpacing="2">
                {word}
              </text>
              {under && (
                <text x={c} y={h / 2 + (shape === 'oval' ? 19 : 21)} fontSize="17" letterSpacing="2.5">
                  {under}
                </text>
              )}
            </>
          )}
        </g>
      </g>
    </svg>
  )
}
