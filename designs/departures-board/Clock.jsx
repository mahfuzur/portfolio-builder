// The hall clock: an eight-sided steel case like the board's own frame, a black face with twelve numerals, and two
// leaf-shaped hands with the visitor's own time. No hands are drawn until that time is known.
import { useEffect, useState } from 'react'
import s from './departures-board.module.css'

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1)
const two = (n) => String(n).padStart(2, '0')
const at = (hour, r) => [Math.sin((hour * Math.PI) / 6) * r, -Math.cos((hour * Math.PI) / 6) * r].map((v) => Number(v.toFixed(2)))
// a regular octagon standing on a flat side
const octagon = (r) =>
  Array.from({ length: 8 }, (_, i) => at(i * 1.5 + 0.75, r / Math.cos(Math.PI / 8)).join(',')).join(' ')

export default function Clock() {
  const [now, setNow] = useState(null)

  // the hands move once a minute
  useEffect(() => {
    let timer
    const tick = () => {
      clearTimeout(timer)
      if (document.hidden) return
      const d = new Date()
      setNow({ h: d.getHours(), m: d.getMinutes() })
      timer = setTimeout(tick, 60010 - d.getSeconds() * 1000 - d.getMilliseconds())
    }
    tick()
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])

  return (
    <svg className={s.clock} viewBox="-60 -60 120 120" role="img" aria-label={now ? `Clock: ${two(now.h)}:${two(now.m)}` : 'Clock'}>
      <polygon points={octagon(59)} className={s.clockCase} />
      <polygon points={octagon(56.5)} className={s.clockEdge} />
      <polygon points={octagon(51)} className={s.clockFace} />
      {HOURS.map((h) => {
        const [x, y] = at(h, 39.5)
        return (
          <text key={h} x={x} y={y} dy="0.36em" className={s.clockNumeral}>
            {h}
          </text>
        )
      })}
      {now && (
        <g className={s.clockHands}>
          <path d="M0 7 C-6.5 -5 -4 -16 0 -25 C4 -16 6.5 -5 0 7Z" transform={`rotate(${(now.h % 12) * 30 + now.m / 2})`} />
          <path d="M0 9 C-4.5 -8 -2.5 -26 0 -41 C2.5 -26 4.5 -8 0 9Z" transform={`rotate(${now.m * 6})`} />
        </g>
      )}
      <circle r="2" className={s.clockEdge} />
    </svg>
  )
}
