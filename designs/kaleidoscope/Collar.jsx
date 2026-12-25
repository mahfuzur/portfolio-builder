// The collar: dark metal, milled outside, engraved inside. All of it turns; only the index mark and the light stand still.
import { memo } from 'react'
import s from './collar.module.css'

// one unit is a thousandth of the shorter side of the screen
export const VIEW = 400
const NAME = 417 // where the engraved names stand
const BAND = 453 // where the milling begins
const RIM = 484
const RIDGES = 168

const at = (r, turn) => {
  const a = turn * Math.PI * 2 - Math.PI / 2
  return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`
}
const ridges = (shift) => Array.from({ length: RIDGES }, (_, i) => `M${at(BAND + 4, (i + shift) / RIDGES)}L${at(RIM - 2, (i + shift) / RIDGES)}`).join('')
const DARK = ridges(0)
const PALE = ridges(0.34)

// `dir` is -1 when the sections run the other way round
function Collar({ sections, stops, dir, id }) {
  return (
    <>
      <div className={s.ring} data-ring="">
        <svg viewBox="-500 -500 1000 1000" className={s.svg} aria-hidden="true">
          <defs>
            <radialGradient id={`${id}-metal`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={RIM}>
              <stop offset={VIEW / RIM} stopColor="#0b0a0e" />
              <stop offset={(VIEW + 5) / RIM} stopColor="#4a4553" />
              <stop offset={(VIEW + 9) / RIM} stopColor="#2b2732" />
              <stop offset={(BAND - 4) / RIM} stopColor="#24202a" />
              <stop offset={(BAND - 1) / RIM} stopColor="#0d0c10" />
              <stop offset={(BAND + 3) / RIM} stopColor="#37323f" />
              <stop offset={(RIM - 8) / RIM} stopColor="#2a2630" />
              <stop offset="1" stopColor="#16131a" />
            </radialGradient>
            {sections.map((sec) => {
              // each name has the arc of its own section to stand on
              const [a, b] = [(sec.from + 0.002) * dir, (sec.to - 0.002) * dir].sort((x, y) => x - y)
              const wide = b - a > 0.5 ? 1 : 0
              return <path key={sec.id} id={`${id}-${sec.id}`} d={`M${at(NAME, a)}A${NAME} ${NAME} 0 ${wide} 1 ${at(NAME, b)}`} />
            })}
          </defs>
          <circle r={(VIEW + RIM) / 2} fill="none" stroke={`url(#${id}-metal)`} strokeWidth={RIM - VIEW} />
          <path d={DARK} stroke="#09080b" strokeWidth="7" />
          <path d={PALE} stroke="#6d6678" strokeWidth="1.6" opacity=".7" />
          {sections.length > 1 && sections.map((sec) => <path key={sec.id} d={`M${at(VIEW + 9, sec.from * dir)}L${at(BAND - 4, sec.from * dir)}`} stroke="#0a090c" strokeWidth="2.4" />)}
          {stops.map((st) => (
            <path key={st.id} data-tick={st.id} className={s.tick} d={`M${at(BAND - 8, st.turn * dir)}L${at(BAND - 1, st.turn * dir)}`} />
          ))}
          {sections.map((sec) => (
            <text key={sec.id} data-name={sec.id} className={s.name}>
              <textPath href={`#${id}-${sec.id}`} startOffset="50%" textAnchor="middle">
                {sec.name}
              </textPath>
            </text>
          ))}
        </svg>
      </div>
      <div className={s.light} aria-hidden="true" />
      <svg viewBox="-500 -500 1000 1000" className={s.svg} aria-hidden="true">
        <path d="M-13 -493L13 -493L13 -478L0 -451L-13 -478Z" className={s.index} />
      </svg>
    </>
  )
}

export default memo(Collar)
