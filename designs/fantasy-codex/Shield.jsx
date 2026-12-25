import { useEffect, useRef, useState } from 'react'
import Charge from './Charge'
import { isLatin } from './model'
import s from './codex.module.css'

const EDGE = 'M12 16Q82 26 150 10Q218 26 288 16V168C288 262 226 312 150 342C74 312 12 262 12 168Z'
const INNER = 'M24 29Q86 37 150 23Q214 37 276 29V168C276 254 220 299 150 328C80 299 24 254 24 168Z'

// a small diaper of quatrefoils, tone on tone, so that a painted field is never flat
const Diaper = ({ id }) => (
  <pattern id={id} width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <path d="M0 0H26M0 0V26" stroke="var(--pale)" strokeWidth="1" opacity=".22" />
    <path d="M13 7a3 3 0 0 1 3 3a3 3 0 0 1 0 6a3 3 0 0 1-6 0a3 3 0 0 1 0-6a3 3 0 0 1 3-3Z" fill="var(--pale)" opacity=".13" />
  </pattern>
)

function Rim({ id }) {
  return (
    <>
      <path d={EDGE} fill="none" stroke="var(--ink)" strokeWidth="17" strokeLinejoin="round" />
      <path d={EDGE} fill="none" stroke={`url(#${id}g)`} strokeWidth="13" strokeLinejoin="round" />
      <path d={EDGE} fill="none" stroke="var(--pale)" strokeWidth="1.6" strokeLinejoin="round" opacity=".8" />
      <path d={INNER} fill="none" stroke="var(--ink)" strokeWidth="1.8" strokeLinejoin="round" />
    </>
  )
}

const Gilt = ({ id }) => (
  <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stopColor="var(--pale)" />
    <stop offset=".22" stopColor="var(--gold)" />
    <stop offset=".5" stopColor="var(--dim)" />
    <stop offset=".62" stopColor="var(--pale)" />
    <stop offset=".8" stopColor="var(--gold)" />
    <stop offset="1" stopColor="var(--dim)" />
  </linearGradient>
)

export function Face({ halves, initials, id }) {
  const latin = initials.every(isLatin)
  const two = halves.length > 1
  const top = initials.length ? 112 : 24
  return (
    <svg className={s.face} viewBox="0 0 300 352" aria-hidden="true">
      <defs>
        <clipPath id={`${id}c`}>
          <path d={INNER} />
        </clipPath>
        <Gilt id={id} />
        <Diaper id={`${id}d`} />
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".26" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".34" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        {halves.map((h, i) => (
          <rect key={i} x={i ? 150 : 0} y={top} width={two ? 150 : 300} height="260" fill={`var(--${h.field})`} />
        ))}
        <rect x="0" y={top} width="300" height="260" fill={`url(#${id}d)`} />
        {initials.length > 0 && <rect width="300" height={top} fill="var(--vellum)" />}
        {two && <path d={`M150 ${top}V340`} stroke="var(--gold)" strokeWidth="4" />}
        {halves.map((h, i) => (
          <g key={i} style={{ '--cut': `var(--${h.field})` }}>
            {two ? <Charge sign={h.sign} x={i ? 158 : 38} y={136} size={104} /> : <Charge sign={h.sign} x={80} y={initials.length ? 134 : 80} size={140} />}
          </g>
        ))}
        {initials.length > 0 && <path d={`M0 ${top}H300`} stroke="var(--gold)" strokeWidth="6" />}
        {initials.length > 0 && <path d={`M0 ${top - 4}H300M0 ${top + 4}H300`} stroke="var(--ink)" strokeWidth="1.4" />}
        <rect width="300" height="352" fill={`url(#${id}l)`} />
      </g>
      {initials.length > 0 && (
        <text className={s.letters} x="150" y={latin ? 91 : 82} textAnchor="middle" fontSize={!latin ? 52 : initials.length > 2 ? 60 : 68}>
          {initials.join(initials.length > 1 ? '\u2009' : '')}
        </text>
      )}
      <Rim id={id} />
    </svg>
  )
}

const Back = ({ id }) => (
  <svg className={s.face} viewBox="0 0 300 352" aria-hidden="true">
    <defs>
      <Gilt id={id} />
      <radialGradient id={`${id}v`} cx=".5" cy=".4" r=".7">
        <stop offset=".5" stopColor="var(--vellum)" />
        <stop offset="1" stopColor="var(--worn)" />
      </radialGradient>
    </defs>
    <path d={EDGE} fill={`url(#${id}v)`} />
    <path d="M150 34C216 46 240 42 264 40V168C264 246 212 288 150 314C88 288 36 246 36 168V40C60 42 84 46 150 34Z" fill="none" stroke="var(--gold)" strokeWidth="1.6" />
    <Rim id={id} />
  </svg>
)

// The shield on the first page. Turned over, it comes forward and shows its blazon.
export default function Shield({ shield, initials, turned, onTurn, live }) {
  const front = useRef(null)
  const back = useRef(null)
  const [moved, setMoved] = useState(false)

  useEffect(() => {
    if (!moved) return
    ;(turned ? back : front).current?.focus({ preventScroll: true })
  }, [turned, moved])

  const turn = (to) => {
    setMoved(true)
    onTurn(to)
  }

  return (
    <div className={s.stand} data-turned={turned || undefined} onKeyDown={(e) => turned && e.key === 'Escape' && turn(false)}>
      <div className={s.turner}>
        <div className={s.side} inert={turned}>
          <button ref={front} type="button" className={s.shieldButton} aria-label="Turn the shield over and read its blazon" onClick={() => turn(true)} disabled={!live}>
            <Face halves={shield.halves} initials={initials} id="fcf" />
          </button>
        </div>
        <div className={`${s.side} ${s.reverse}`} inert={!turned && live}>
          <Back id="fcb" />
          <div className={s.blazon} dir="ltr">
            <h2>The Blazon</h2>
            <div>
              {shield.blazon.map((b, i) => (
                <p key={i}>
                  {b.why} {b.field}
                </p>
              ))}
              <p>{shield.letters} It is no rank and no score.</p>
            </div>
            <button ref={back} type="button" className={s.textButton} onClick={() => turn(false)}>
              Turn it back
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
