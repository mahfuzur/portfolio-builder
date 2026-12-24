// Prints a Pen's work: flat colours, screens of dots, black line.
import s from './comic.module.css'

const FILL = {
  ink: 'var(--ink)', eye: 'var(--ink)', paper: 'var(--paper)', white: 'var(--white)', red: 'var(--red)', blue: 'var(--blue)', yellow: 'var(--yellow)', own: 'var(--own)',
  dInk: 'url(#cs-dInk)', dBlue: 'url(#cs-dBlue)', dBlueS: 'url(#cs-dBlueS)', dRed: 'url(#cs-dRed)', dRedS: 'url(#cs-dRedS)', dYellow: 'url(#cs-dYellow)', dYellowS: 'url(#cs-dYellowS)',
}

export const Ink = ({ ops }) => ops.map(([f, d], i) => <path key={i} style={{ fill: FILL[f] }} className={f === 'eye' ? s.eye : undefined} d={d} />)

const SCREENS = { dInk: ['--ink', 1.5], dBlue: ['--blue', 2.4], dBlueS: ['--blue', 1.6], dRed: ['--red', 2.4], dRedS: ['--red', 1.6], dYellow: ['--yellow', 3], dYellowS: ['--yellow', 2.3] }

// The dot screens, once for the whole page. Not display: none, or the browser would not print them.
export const Screens = () => (
  <svg className={s.screens} width="0" height="0" aria-hidden="true">
    <defs>
      {Object.entries(SCREENS).map(([id, [color, r]]) => (
        <pattern key={id} id={`cs-${id}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="3.5" cy="3.5" r={r} style={{ fill: `var(${color})` }} />
        </pattern>
      ))}
    </defs>
  </svg>
)
