import { BACK, plates } from './objects'
import s from './mid.module.css'

// Two plates, printed apart: the flat colour under the ink line.
export function Plates({ name }) {
  const p = plates(name)
  return (
    <span className={s.plates} aria-hidden="true">
      <svg className={s.colour} viewBox="0 0 240 240" focusable="false">
        {p.color.map(([c, d], i) => (
          <path key={i} fill={`var(--${c})`} d={d} />
        ))}
        {p.glowColor.length > 0 && (
          <g className={s.glow}>
            {p.glowColor.map(([c, d], i) => (
              <path key={i} fill={`var(--${c})`} d={d} />
            ))}
          </g>
        )}
      </svg>
      <svg className={s.line} viewBox="0 0 240 240" focusable="false">
        <path d={p.ink} />
        {p.glowInk && <path className={s.glow} d={p.glowInk} />}
      </svg>
    </span>
  )
}

// Every picture drifts on a path and a period of its own, between seven and eleven seconds.
export const drift = (n) => ({ '--period': `${(7 + ((n * 1.37) % 4)).toFixed(2)}s`, '--delay': `${-((n * 2.3) % 7).toFixed(2)}s` })

// `name` is what a keyboard or screen reader hears; without a story there is nothing to press.
export default function Picture({ object, n = 0, name, story, backdrop, className = '' }) {
  return (
    <div className={`${s.pic} ${className}`} data-pic="" style={drift(n)}>
      {backdrop && <Shape form={backdrop} fill={BACK[object]} className={s.back} turn={(n * 67) % 360} />}
      <div className={s.drift}>
        <div className={s.lean}>
          <Plates name={object} />
        </div>
      </div>
      {story && <button type="button" className={s.press} data-press="" aria-label={name} aria-describedby={story} />}
    </div>
  )
}

const FORMS = {
  kidney: 'M96 250C70 130 170 52 290 74C390 92 410 190 372 236C340 276 356 318 400 356C450 402 420 500 320 520C200 544 124 420 96 250Z',
  boomerang: 'M70 150C96 84 172 92 214 170C262 262 330 300 440 270C520 250 566 312 520 366C444 456 270 452 168 360C96 296 48 214 70 150Z',
  pebble: 'M88 286C70 170 176 84 306 96C436 106 540 186 520 300C500 420 392 500 268 486C164 474 102 386 88 286Z',
  palette: 'M80 320C60 200 150 90 300 88C450 86 540 190 520 290C504 366 420 340 372 384C330 426 372 500 290 512C180 526 98 430 80 320Z',
}

// A large flat shape with a dry-brush edge. The edge is a turbulence mask, set up once in <Brushes/>.
export function Shape({ form, fill, className = '', style, turn = 0 }) {
  return (
    <span className={`${s.shape} ${className}`} style={style} aria-hidden="true">
      <svg viewBox="0 0 600 600" focusable="false" style={turn ? { transform: `rotate(${turn}deg)` } : undefined}>
        <path d={FORMS[form]} fill={`var(--${fill})`} filter="url(#mc-dry)" />
      </svg>
    </span>
  )
}

export function Brushes() {
  return (
    <svg className={s.defs} width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <filter id="mc-dry" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
          {/* long streaks, as bristles leave them */}
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.16" numOctaves="3" seed="8" result="streaks" />
          <feColorMatrix in="streaks" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.7 0 0 0 -0.35" result="noise" />
          {/* full in the middle, thinning toward the edge */}
          <feGaussianBlur in="SourceAlpha" stdDeviation="17" result="soft" />
          <feComposite in="soft" in2="noise" operator="arithmetic" k1="0" k2="2.6" k3="1.5" k4="-1.9" result="sum" />
          <feComponentTransfer in="sum" result="mask">
            <feFuncA type="linear" slope="5" intercept="-0.6" />
          </feComponentTransfer>
          <feComposite in="SourceGraphic" in2="mask" operator="in" />
        </filter>
      </defs>
    </svg>
  )
}
