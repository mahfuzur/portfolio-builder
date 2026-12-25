// Every arrow and pictogram on the sign, drawn from circles and bars on a square of 100.
import { useState } from 'react'
import s from './wayfinding.module.css'

const FIGURE = (
  <>
    <circle cx="42" cy="14" r="12" />
    <rect x="27" y="30" width="30" height="36" rx="6" />
    <rect x="27" y="60" width="13" height="38" />
    <rect x="44" y="60" width="13" height="38" />
    <rect x="13" y="30" width="10" height="34" />
    <rect x="50" y="30" width="46" height="11" />
  </>
)
const DRAWINGS = {
  figure: FIGURE,
  desk: (
    <>
      <circle cx="27" cy="18" r="12" />
      <rect x="15" y="34" width="22" height="38" rx="6" />
      <rect x="28" y="40" width="30" height="10" />
      <rect x="15" y="62" width="40" height="12" />
      <rect x="44" y="62" width="11" height="34" />
      <rect x="18" y="80" width="10" height="16" />
      <rect x="48" y="50" width="50" height="8" />
      <rect x="84" y="50" width="10" height="46" />
      <rect x="76" y="18" width="9" height="28" />
    </>
  ),
  folder: <path fillRule="evenodd" d="M4 18h34l9 11h49v55H4zM12 41v7h76v-7z" />,
  tool: (
    <g transform="rotate(38 50 50)">
      <rect x="20" y="6" width="42" height="24" />
      <path d="M62 6h8l14 24H62z" />
      <rect x="40" y="34" width="16" height="62" />
    </g>
  ),
  book: (
    <>
      <path fillRule="evenodd" d="M4 18l42 9v60L4 78zM12 34v7l26 6v-7zM12 50v7l26 6v-7z" />
      <path fillRule="evenodd" d="M96 18l-42 9v60l42-9zM88 34v7l-26 6v-7zM88 50v7l-26 6v-7z" />
    </>
  ),
  info: <path fillRule="evenodd" d="M50 2a48 48 0 1 0 0 96 48 48 0 0 0 0-96zM50 17a9.500 9.500 0 1 1 0 19 9.500 9.500 0 0 1 0-19zM36 43h22v29h8v10H34V72h8V53h-6z" />,
  envelope: <path d="M4 20h92L50 56zM4 30v52h92V30L50 67z" />,
  globe: (
    <path
      fillRule="evenodd"
      d="M50 4a46 46 0 1 0 0 92 46 46 0 0 0 0-92zM45 16v29H32c1-13 6-24 13-29zM55 16c7 5 12 16 13 29H55zM22 45h-8a37 37 0 0 1 13-24c-3 7-5 15-5 24zM78 45h8a37 37 0 0 0-13-24c3 7 5 15 5 24zM14 55h8c0 9 2 17 5 24a37 37 0 0 1-13-24zM32 55h13v29c-7-5-12-16-13-29zM55 55h13c-1 13-6 24-13 29zM78 55h8a37 37 0 0 1-13 24c3-7 5-15 5-24z"
    />
  ),
  badge: <path fillRule="evenodd" d="M4 16h92v68H4zM32 28a11 11 0 1 0 0 22 11 11 0 0 0 0-22zM14 56v16h36V56zM60 32v8h26v-8zM60 48v8h26v-8zM60 64v8h16v-8z" />,
  // skill groups
  pencil: (
    <g transform="rotate(45 50 50)">
      <rect x="39" y="0" width="22" height="13" />
      <rect x="39" y="18" width="22" height="50" />
      <path d="M39 73h22L50 99z" />
    </g>
  ),
  square: <path fillRule="evenodd" d="M8 6l86 86H8zM26 50v24h24z" />,
  people: (
    <>
      <circle cx="26" cy="18" r="12" />
      <rect x="10" y="34" width="32" height="34" rx="6" />
      <rect x="14" y="60" width="24" height="36" />
      <circle cx="74" cy="18" r="12" />
      <rect x="58" y="34" width="32" height="34" rx="6" />
      <rect x="62" y="60" width="24" height="36" />
      <rect x="38" y="40" width="24" height="10" />
    </>
  ),
  speech: (
    <>
      <path d="M4 8h62v40H34L20 62V48H4z" />
      <path d="M74 30h22v42H82v16L66 72H40V58h34z" />
    </>
  ),
  screen: <path fillRule="evenodd" d="M4 12h92v58H4zM14 22v38h72V22zM40 74h20v8h14v8H26v-8h14zM24 30h30v7H24zM24 45h18v7H24z" />,
  bars: (
    <>
      <rect x="8" y="58" width="18" height="30" />
      <rect x="32" y="40" width="18" height="48" />
      <rect x="56" y="24" width="18" height="64" />
      <rect x="80" y="8" width="14" height="80" />
      <rect x="4" y="92" width="92" height="6" />
    </>
  ),
  lens: (
    <>
      <path fillRule="evenodd" d="M40 4a36 36 0 1 0 0 72 36 36 0 0 0 0-72zM40 17a23 23 0 1 1 0 46 23 23 0 0 1 0-46z" />
      <rect x="62" y="70" width="40" height="15" transform="rotate(45 62 70)" />
    </>
  ),
  gear: (
    <>
      <path fillRule="evenodd" d="M50 16a34 34 0 1 0 0 68 34 34 0 0 0 0-68zM50 36a14 14 0 1 1 0 28 14 14 0 0 1 0-28z" />
      {[0, 45, 90, 135].map((a) => (
        <path key={a} d="M42 3h16v18H42zM42 79h16v18H42z" transform={`rotate(${a} 50 50)`} />
      ))}
    </>
  ),
}

// Which skill groups a pictogram suits by name. The order is also the order they are handed out in.
export const GROUP_PICTOGRAMS = {
  tool: /\b(tools?|repairs?|equipment|machin\w*|craft\w*|hand)\b/i,
  pencil: /\b(draw\w*|sketch\w*|illustrat\w*|writ\w*|edit\w*|paint\w*|content)\b/i,
  square: /\b(design\w*|architect\w*|plan\w*|layout|build\w*|material\w*)\b/i,
  people: /\b(people|teams?|lead\w*|manag\w*|communit\w*|teach\w*|coach\w*|care|clients?|service)\b/i,
  screen: /\b(software|cod(e|ing)|program\w*|develop\w*|comput\w*|web|digital|cloud|front\w*|back\w*|server\w*|framework\w*)\b/i,
  bars: /\b(data\w*|analy\w*|statistic\w*|financ\w*|account\w*|market\w*|sales|business)\b/i,
  lens: /\b(research\w*|test\w*|quality|science|lab\w*|survey\w*|method\w*)\b/i,
  speech: /\b(languages?|speak\w*|communicat\w*|translat\w*)\b/i,
  gear: /\b(process\w*|operat\w*|devops|automat\w*|infrastructure|platforms?|systems?)\b/i,
}

export const Pictogram = ({ name, className = '' }) => (
  <svg viewBox="0 0 100 100" className={`${s.pictogram} ${className}`} fill="currentColor" aria-hidden="true" focusable="false">
    {DRAWINGS[name]}
  </svg>
)

// An arrow turns in clicks of 45 degrees, always the short way round. `here` shows the spot instead.
// `set` is its place in the opening, when every arrow starts straight up.
export function Arrow({ to = 90, here = false, set, className = '' }) {
  const [at, setAt] = useState({ to, angle: to, clicks: 1 })
  if (to !== at.to) {
    const turn = ((((to - at.angle) % 360) + 540) % 360) - 180
    setAt({ to, angle: at.angle + turn, clicks: Math.max(1, Math.abs(turn) / 45) })
  }
  // from straight up to a heading, the short way round
  const first = ((at.angle + 180) % 360 + 360) % 360 - 180
  const style = { '--angle': `${at.angle}deg`, '--clicks': at.clicks }
  if (set !== undefined) Object.assign(style, { '--up': `${at.angle - first}deg`, '--first': Math.max(1, Math.abs(first) / 45), '--set': set })
  return (
    <span className={`${s.arrow} ${className}`} aria-hidden="true">
      <svg viewBox="0 0 100 100" fill="currentColor" focusable="false">
        {here ? (
          <path fillRule="evenodd" d="M50 10a40 40 0 1 0 0 80 40 40 0 0 0 0-80zM50 24a26 26 0 1 1 0 52 26 26 0 0 1 0-52zM50 37a13 13 0 1 0 0 26 13 13 0 0 0 0-26z" />
        ) : (
          <g className={set === undefined ? s.needle : `${s.needle} ${s.opening}`} style={style}>
            <path d="M50 4L93 47 79 61 60 42V96H40V42L21 61 7 47z" />
          </g>
        )}
      </svg>
    </span>
  )
}
