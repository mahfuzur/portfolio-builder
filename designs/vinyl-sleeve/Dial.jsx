import { useEffect, useRef, useState } from 'react'
import s from './deck.module.css'

const TICKS = Array.from({ length: 48 }, (_, i) => i * 7.5)

// The selector: one click stop for "arm up" and one for each track, turned by dragging round it, by the
// wheel, by the arrow keys, or a stop at a time by pressing it.
export default function Dial({ names, value, onTurn, side }) {
  const n = names.length
  const step = Math.min(270 / n, 40)
  const at = (i) => -(step * n) / 2 + i * step
  const el = useRef(null)
  const drag = useRef(null)
  const [give, setGive] = useState(0) // how far the knob leans towards the next stop while it is held
  const live = useRef()
  useEffect(() => {
    live.current = { value, onTurn, n }
  })

  const turn = (to) => {
    const next = Math.max(0, Math.min(n, to))
    if (next !== live.current.value) live.current.onTurn(next)
  }

  useEffect(() => {
    let sum = 0
    let last = 0
    const wheel = (e) => {
      e.preventDefault()
      if (e.timeStamp - last > 260) sum = 0
      last = e.timeStamp
      sum += e.deltaMode ? e.deltaY * 30 : e.deltaY
      if (Math.abs(sum) < 45) return
      turn(live.current.value + Math.sign(sum))
      sum = 0
    }
    const knob = el.current
    knob.addEventListener('wheel', wheel, { passive: false })
    return () => knob.removeEventListener('wheel', wheel)
  }, [])

  const angle = (e) => {
    const b = el.current.getBoundingClientRect()
    return (Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180) / Math.PI
  }
  const down = (e) => {
    if (e.button) return
    el.current.setPointerCapture(e.pointerId)
    drag.current = { last: angle(e), pos: value, x: e.clientX, y: e.clientY, moved: false }
  }
  const move = (e) => {
    const d = drag.current
    if (!d) return
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return
    d.moved = true
    const a = angle(e)
    const by = ((a - d.last + 540) % 360) - 180
    d.last = a
    d.pos = Math.max(-0.4, Math.min(n + 0.4, d.pos + by / step))
    turn(Math.round(d.pos))
    setGive((d.pos - Math.round(d.pos)) * step * 0.45)
  }
  const up = () => {
    const d = drag.current
    drag.current = null
    setGive(0)
    if (d && !d.moved) turn(value === n ? 0 : value + 1)
  }
  const key = (e) => {
    const to = { ArrowRight: value + 1, ArrowUp: value + 1, ArrowLeft: value - 1, ArrowDown: value - 1, Home: 0, End: n }[e.key]
    if (to === undefined) return
    e.preventDefault()
    e.stopPropagation()
    turn(to)
  }

  return (
    <div className={s.dial}>
      <div className={s.scale} aria-hidden="true">
        {['Lift', ...names].map((_, i) => (
          <span key={i} style={{ '--a': `${at(i)}deg` }} data-on={i === value || undefined} onClick={() => turn(i)}>
            <b>{i || 'Lift'}</b>
          </span>
        ))}
      </div>
      <div
        ref={el}
        className={s.knob}
        role="slider"
        tabIndex={0}
        aria-label={`Track selector, side ${side}`}
        aria-valuemin={0}
        aria-valuemax={n}
        aria-valuenow={value}
        aria-valuetext={value ? `Track ${value}, ${names[value - 1]}` : 'Arm up'}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => {
          drag.current = null
          setGive(0)
        }}
        onKeyDown={key}
      >
        <svg viewBox="-50 -50 100 100" style={{ transform: `rotate(${at(value) + give}deg)` }} aria-hidden="true">
          <circle r="49" className={s.skirt} />
          {TICKS.map((a) => (
            <path key={a} d="M0 -48.6V-43" transform={`rotate(${a})`} className={s.knurl} />
          ))}
          <circle r="41" className={s.cap} />
          <path d="M0 -40V-30" className={s.pointer} />
        </svg>
        <span className={s.stop} aria-hidden="true">{value || 'Lift'}</span>
      </div>
    </div>
  )
}
