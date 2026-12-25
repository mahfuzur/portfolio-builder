import { useEffect, useRef, useState } from 'react'
import { brush } from './brush'
import s from './mid.module.css'

// Twelve directions with fixed decimals, so the server and the browser draw the same rays.
const DIRS = [[0, -1], [0.5, -0.866], [0.866, -0.5], [1, 0], [0.866, 0.5], [0.5, 0.866], [0, 1], [-0.5, 0.866], [-0.866, 0.5], [-1, 0], [-0.866, -0.5], [-0.5, -0.866]]
const HALF = [[0.259, -0.966], [0.707, -0.707], [0.966, -0.259], [0.966, 0.259], [0.707, 0.707], [0.259, 0.966], [-0.259, 0.966], [-0.707, 0.707], [-0.966, 0.259], [-0.966, -0.259], [-0.707, -0.707], [-0.259, -0.966]]
const on = ([x, y], along, side = 0) => `${(x * along - y * side).toFixed(1)} ${(y * along + x * side).toFixed(1)}`
const disc = (cx, cy, r) => {
  const c = r * 0.552
  return `M${cx - r} ${cy}C${cx - r} ${cy - c} ${cx - c} ${cy - r} ${cx} ${cy - r}C${cx + c} ${cy - r} ${cx + r} ${cy - c} ${cx + r} ${cy}C${cx + r} ${cy + c} ${cx + c} ${cy + r} ${cx} ${cy + r}C${cx - c} ${cy + r} ${cx - r} ${cy + c} ${cx - r} ${cy}Z`
}
const colour = []
let ink = ''
let seed = 40
const both = (c, d, w) => {
  colour.push([c, d])
  ink += brush(d, w, seed++)
}
HALF.forEach((d, i) => {
  ink += brush(`M${on(d, 98)}L${on(d, 168)}`, 3.6, seed++)
  both(['tomato', 'cream', 'mustard'][i % 3], disc(+(d[0] * 177).toFixed(1), +(d[1] * 177).toFixed(1), 9), 2.6)
})
DIRS.forEach((d, i) => {
  const far = i % 3 ? 206 : 232
  both(i % 3 ? 'walnut' : 'tomato', `M${on(d, 92, 5)}L${on(d, 150, 13)}L${on(d, far)}L${on(d, 150, -13)}L${on(d, 92, -5)}Z`, 3)
})
both('walnut', disc(0, 0, 100), 4)
both('cream', disc(0, 0, 80), 3)
DIRS.forEach((d, i) => (ink += brush(`M${on(d, i % 3 ? 67 : 60)}L${on(d, 74)}`, i % 3 ? 3 : 5, seed++)))

const HOUR = brush('M0 12L0 -40', 9, 7)
const MINUTE = brush('M0 14L0 -62', 6, 9)

export default function Clock() {
  const box = useRef(null)
  const [time, setTime] = useState('')

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const midnight = new Date()
    midnight.setHours(0, 0, 0, 0)
    const seconds = () => Math.floor((Date.now() - midnight) / 1000)
    const start = seconds()
    let timer
    // The first turn is less than one round. From there the angles only grow, so no hand ever swings back past twelve.
    const set = () => {
      const now = seconds()
      const turn = (name, round) => box.current?.style.setProperty(name, `${((now / round - Math.floor(start / round)) * 360).toFixed(2)}deg`)
      turn('--h', 43200)
      turn('--m', 3600)
      if (!still.matches) turn('--s', 60)
      setTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
      timer = setTimeout(set, still.matches || document.hidden || box.current?.closest('[data-away]') ? 5000 : 1000 - (Date.now() % 1000))
    }
    // one frame with the hands at twelve, then they set themselves
    const first = setTimeout(set, 350)
    const settled = setTimeout(() => box.current && (box.current.dataset.going = ''), 3200)
    return () => {
      clearTimeout(first)
      clearTimeout(settled)
      clearTimeout(timer)
    }
  }, [])

  return (
    <div className={s.clock} ref={box}>
      <span className={s.plates} aria-hidden="true">
        <svg className={s.colour} viewBox="-240 -240 480 480" focusable="false">
          {colour.map(([c, d], i) => (
            <path key={i} fill={`var(--${c})`} d={d} />
          ))}
        </svg>
        <svg className={s.line} viewBox="-240 -240 480 480" focusable="false">
          <path d={ink} />
          <g className={s.hands}>
            <path className={s.hour} d={HOUR} />
            <path className={s.minute} d={MINUTE} />
            <path className={s.second} d="M-1.3 20L-0.8 -68L0.8 -68L1.3 20Z" />
            <circle r="6.5" className={s.pin} />
          </g>
        </svg>
      </span>
      <p className={s.clockNote}>{time && <>It is {time} where you are</>}</p>
    </div>
  )
}
