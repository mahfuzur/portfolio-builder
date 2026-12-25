// Drawings that need no canvas: the six-fold pattern at the head of the plain page, the loose letters, and the small
// star that says how many mirrors a section has.
import { SHAPES, arrange, css, cut, tint, views } from './glass.js'

const SIZE = 400
const deg = (a) => ((a * 180) / Math.PI).toFixed(2)
const n = (v) => Number(v.toFixed(2))

// the opening pattern, drawn once at build: one wedge, used twelve times
export function Pattern({ glass, id, className }) {
  const { half, ground, list } = arrange(glass, glass.dial.stops[0].turn)
  const count = Math.round(Math.PI / half)
  const edge = `${n(SIZE * Math.cos(half + 0.004))} ${n(SIZE * Math.sin(half + 0.004))}`
  return (
    <svg viewBox="-400 -400 800 800" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-g`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={SIZE}>
          <stop offset=".42" stopColor={css(ground[0])} />
          <stop offset="1" stopColor={css(ground[1])} />
        </radialGradient>
        <clipPath id={`${id}-c`}>
          <path d={`M0 0L${SIZE} -1.6A${SIZE} ${SIZE} 0 0 1 ${edge}Z`} />
        </clipPath>
        <g id={`${id}-w`} clipPath={`url(#${id}-c)`}>
          <circle r={SIZE} fill={`url(#${id}-g)`} />
          {list.flatMap((item, i) =>
            views(item, half).map((v, k) => (
              <path
                key={`${i}-${k}`}
                d={SHAPES[item.shape].d}
                transform={`rotate(${deg(v.by)}) scale(1 ${v.flip}) rotate(${deg(v.base)}) translate(${n(item.r * SIZE)}) rotate(${deg(item.turn)}) scale(${n(item.size * SIZE)})`}
                fill={css(item.colour)}
                fillOpacity={n(item.alpha * 0.8)}
                stroke={css(tint(item.colour, 0, 0.24, 0.8))}
                strokeOpacity=".5"
                strokeWidth={(1.1 / (item.size * SIZE)).toFixed(4)}
              />
            )),
          )}
        </g>
      </defs>
      {Array.from({ length: count }, (_, i) => (
        <g key={i} transform={`rotate(${n(i * (360 / count) - 90)})`}>
          <use href={`#${id}-w`} />
          <use href={`#${id}-w`} transform="scale(1 -1)" />
        </g>
      ))}
    </svg>
  )
}

// one letter's piece, lying loose
export function Loose({ code, palette, className }) {
  const c = cut(code)
  const colour = tint(palette.cast[c.colour], c.hue, 0.03)
  const k = 0.52 + c.size * 2.9
  return (
    <svg viewBox="-1.45 -1.15 2.9 2.3" className={className} aria-hidden="true">
      <path d={SHAPES[c.shape].d} transform={`rotate(${(code * 47) % 90 - 45}) scale(${n(k)})`} fill={css(colour)} />
    </svg>
  )
}

export function Star({ mirrors, className }) {
  const d = Array.from({ length: mirrors }, (_, i) => {
    const a = (i / mirrors) * Math.PI * 2 - Math.PI / 2
    return `M${n(2.4 * Math.cos(a))} ${n(2.4 * Math.sin(a))}L${n(9 * Math.cos(a))} ${n(9 * Math.sin(a))}`
  }).join('')
  return (
    <svg viewBox="-10 -10 20 20" className={className} aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}
