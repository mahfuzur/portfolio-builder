import css from '../dream.module.css'
import own from './things.module.css'
import { cloudSrc } from '../parts'
import { Bird } from './Bird'
import { Fish } from './Fish'
import { KIT } from './kit'

// wall, wall in shade, floor, floor in shade
const TONES = [
  ['#86bcb8', '#5f9f9e', '#e3ae78', '#bd8157'],
  ['#efb08d', '#d88d72', '#7d5170', '#5c3558'],
  ['#6f558c', '#53407a', '#d98d76', '#a95f5f'],
  ['#2f7f87', '#1b5c69', '#d9a878', '#a8744f'],
  ['#dba561', '#bd8347', '#4d3d70', '#35285a'],
  ['#4a5590', '#333c74', '#a5708a', '#7a4f74'],
]

const Lines = ({ o, ink = '#2a1c40' }) => (
  <>
    {o.ink && <path d={o.ink} fill="none" stroke={ink} strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" opacity="0.75" />}
    {o.hi && <path d={o.hi} fill="none" stroke="#fffdf6" strokeWidth="2.200" strokeLinecap="round" />}
  </>
)
const Solid = ({ o }) => (
  <>
    {o.parts.map(([d, fill], i) => (
      <path key={i} d={d} fill={fill} />
    ))}
    <Lines o={o} />
  </>
)

// the storm stays inside the thing
const Weather = ({ o, id }) => (
  <>
    <clipPath id={id}>
      <path d={o.s} />
    </clipPath>
    <g clipPath={`url(#${id})`}>
      <rect x="-60" y="-60" width="120" height="120" fill="url(#dd-storm)" />
      <g className={own.rain} stroke="#dff1ee" strokeWidth="1.500" strokeLinecap="round" opacity="0.85">
        {Array.from({ length: 40 }, (_, i) => {
          const x = -54 + (i % 8) * 15 + (Math.floor(i / 8) % 2) * 7
          const y = -64 + Math.floor(i / 8) * 24 + ((i * 7) % 11)
          return <path key={i} d={`M${x} ${y}l-3 9`} />
        })}
      </g>
      <g className={own.squall}>
        <path d="M-70 -28C-64 -44 -48 -44 -42 -36C-36 -50 -14 -50 -10 -36C-2 -46 18 -46 22 -34C32 -44 52 -40 54 -26C66 -28 72 -18 66 -12C40 -8 -40 -8 -66 -14C-76 -18 -76 -26 -70 -28Z" fill="#8d93b4" />
        <path d="M-60 -18C-52 -30 -36 -28 -32 -22C-24 -32 -6 -30 -2 -22C8 -30 26 -28 30 -20C40 -26 54 -22 56 -14C30 -6 -36 -6 -60 -18Z" fill="#5d6490" />
      </g>
    </g>
    <path d={o.s} fill="none" stroke="#fff3df" strokeWidth="2.200" strokeLinejoin="round" />
  </>
)

// cut out of the room, with the noon sky behind it
const Heaven = ({ o, id }) => (
  <>
    <clipPath id={id}>
      <path d={o.s} />
    </clipPath>
    <g clipPath={`url(#${id})`}>
      <rect x="-60" y="-60" width="120" height="120" fill="url(#dd-noon)" />
      <g className={own.squall}>
        <image href={cloudSrc('puff-day')} x="-58" y="-42" width="62" height="37" />
        <image href={cloudSrc('puff-day')} x="-6" y="-14" width="70" height="42" />
        <image href={cloudSrc('puff-day')} x="-62" y="16" width="66" height="40" />
      </g>
    </g>
    <path d={o.s} transform="translate(1.200 1)" fill="none" stroke="#2a1c40" strokeWidth="1.400" strokeLinejoin="round" opacity="0.5" />
    <path d={o.s} fill="none" stroke="#fffdf6" strokeWidth="1.300" strokeLinejoin="round" />
  </>
)

// A room with one ordinary thing in it, and the one rule that thing breaks.
export function Room({ id, room, wide }) {
  const { object, rule, other, tone } = room
  const o = KIT[object]
  const [wall, dim, floor, deep] = TONES[tone]
  const [W, H, F, cx, k] = wide ? [170, 126, 96, 85, 0.8] : [100, 188, 146, 50, 0.86]
  const stand = F + (wide ? 12 : 14) - 46 * k
  const clip = `dd-c-${id}`
  const base = F + (wide ? 12 : 14)
  let thing
  if (o.alive) {
    thing = (
      <>
        <ellipse cx={cx} cy={base} rx={wide ? 34 : 26} ry="4" fill={deep} opacity="0.75" />
        <g transform={object === 'bird' ? `translate(${cx} ${wide ? 62 : 96}) scale(${wide ? 0.4 : 0.3})` : `translate(${cx} ${wide ? 50 : 96}) scale(${wide ? 0.32 : 0.25})`}>
          <g data-alive={object}>{object === 'bird' ? <Bird /> : <Fish />}</g>
        </g>
      </>
    )
  } else if (rule === 'huge') {
    const big = wide ? 1.9 : 1.75
    thing = (
      <>
        {/* the way in, for size */}
        <path d={wide ? 'M14 96V77A6 6 0 0 1 26 77V96Z' : 'M9 146V121A7 7 0 0 1 23 121V146Z'} fill={deep} />
        <path d={wide ? 'M16 96V77.500A4 4 0 0 1 24 77.500V96Z' : 'M11.500 146V121.500A4.500 4.500 0 0 1 20.500 121.500V146Z'} fill="#ffe2ae" />
        <ellipse cx={cx + 14} cy={base + 8} rx={46 * big * 0.8} ry="7" fill={deep} opacity="0.7" />
        <g transform={`translate(${cx + (wide ? 14 : 12)} ${base + 8 - 46 * big}) scale(${big})`}>
          <Solid o={o} />
        </g>
      </>
    )
  } else {
    const x = rule === 'shadow' ? cx - (wide ? 26 : 14) : cx
    const size = rule === 'shadow' && !wide ? 0.68 : k
    const y = base - 46 * size
    const at = `translate(${x} ${y}) scale(${size})`
    thing = (
      <>
        {rule === 'shadow' && (
          <g transform={`translate(${cx + (wide ? 38 : 20)} ${F - 46 * size * 1.16}) scale(${size * 1.16})`} opacity="0.62">
            <path d={KIT[other].s} fill={deep} />
          </g>
        )}
        {rule === 'floats' ? (
          <>
            <ellipse className={own.under} cx={cx} cy={base} rx="26" ry="4" fill={deep} opacity="0.8" />
            <g className={own.bob} style={{ animationDelay: `${-(tone * 1.3 + 0.4)}s` }}>
              <g transform={`translate(${cx} ${stand - (wide ? 15 : 34)}) scale(${wide ? 0.72 : k})`}>
                <Solid o={o} />
              </g>
            </g>
          </>
        ) : (
          <>
            <ellipse cx={x + 6} cy={base} rx={40 * size} ry="4" fill={deep} opacity="0.7" />
            <g transform={at}>{rule === 'weather' ? <Weather o={o} id={clip} /> : rule === 'sky' ? <Heaven o={o} id={clip} /> : <Solid o={o} />}</g>
          </>
        )}
      </>
    )
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className={css.fill}>
      <rect width={W} height={H} fill={wall} />
      {/* light from the upper left */}
      <path d={wide ? 'M104 0H170V96H62Z' : 'M64 0H100V146H34Z'} fill={dim} opacity="0.55" />
      <rect y={F} width={W} height={H - F} fill={floor} />
      <path d={`M0 ${H}V${H - 7}L${W} ${F}V${H}Z`} fill={deep} opacity="0.28" />
      <rect y={F - 3} width={W} height="3" fill={dim} />
      {thing}
    </svg>
  )
}
