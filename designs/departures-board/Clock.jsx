// A plain station dial with the visitor's own time on it. No hands are drawn until that time is known.
import { useEffect, useState } from 'react'
import s from './departures-board.module.css'

const MARKS = Array.from({ length: 60 }, (_, i) => i)
const two = (n) => String(n).padStart(2, '0')

export default function Clock() {
  const [now, setNow] = useState(null)

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let timer
    const tick = () => {
      clearTimeout(timer)
      if (document.hidden) return
      const d = new Date()
      setNow({ h: d.getHours(), m: d.getMinutes(), s: still.matches ? null : d.getSeconds() })
      timer = setTimeout(tick, still.matches ? 60010 - d.getSeconds() * 1000 : 1005 - d.getMilliseconds())
    }
    tick()
    document.addEventListener('visibilitychange', tick)
    still.addEventListener('change', tick)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', tick)
      still.removeEventListener('change', tick)
    }
  }, [])

  return (
    <svg className={s.clock} viewBox="-60 -60 120 120" role="img" aria-label={now ? `Clock: ${two(now.h)}:${two(now.m)}` : 'Clock'}>
      <circle r="59" className={s.clockCase} />
      <circle r="58" className={s.clockEdge} />
      <circle r="52" className={s.clockFace} />
      {MARKS.map((i) => (
        <rect key={i} x={i % 5 ? -0.6 : -1.7} y="-49" width={i % 5 ? 1.2 : 3.4} height={i % 5 ? 4 : 11} className={s.clockInk} transform={`rotate(${i * 6})`} />
      ))}
      {now && (
        <>
          <path d="M-2.6 9 L-2 -29 L2 -29 L2.6 9Z" className={s.clockInk} transform={`rotate(${(now.h % 12) * 30 + now.m / 2})`} />
          <path d="M-2 10 L-1.4 -44 L1.4 -44 L2 10Z" className={s.clockInk} transform={`rotate(${now.m * 6})`} />
          {now.s !== null && (
            <g className={s.clockSecond} transform={`rotate(${now.s * 6})`}>
              <rect x="-0.7" y="-34" width="1.4" height="46" />
              <circle cy="-34" r="4" />
            </g>
          )}
        </>
      )}
      <circle r="3.4" className={s.clockInk} />
    </svg>
  )
}
