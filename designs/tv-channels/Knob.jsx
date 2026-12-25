// The channel knob: a slider with one click stop for each channel. Drag it round, press a number beside it,
// press the knob itself for the next stop, or use the arrow keys.
import { useEffect, useRef } from 'react'
import s from './tv.module.css'

const r1 = (n) => Math.round(n * 10) / 10
export const angles = (n) => {
  const step = n > 1 ? Math.min(45, 292 / (n - 1)) : 0
  return Array.from({ length: n }, (_, i) => r1((i - (n - 1) / 2) * step))
}
const RIM = Array.from({ length: 30 }, (_, i) => i * 12)

export default function Knob({ channels, at, tune, step }) {
  const ref = useRef(null)
  const cap = useRef(null)
  const drag = useRef(null)
  const stops = angles(channels.length)
  const nearest = (a) => stops.reduce((best, x, i) => (Math.abs(x - a) < Math.abs(stops[best] - a) ? i : best), 0)

  const read = (e) => {
    const b = ref.current.getBoundingClientRect()
    const x = e.clientX - b.left - b.width / 2
    const y = e.clientY - b.top - b.height / 2
    return { a: (Math.atan2(x, -y) * 180) / Math.PI, r: Math.hypot(x, y) / (b.width / 2) }
  }
  const down = (e) => {
    if (e.button) return
    const { a, r } = read(e)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const onRing = r > 0.68
    let from = stops[at]
    if (onRing) {
      const i = nearest(a)
      from = stops[i]
      tune(i)
    }
    drag.current = { last: a, turn: from, moved: onRing, travel: 0, at }
  }
  const move = (e) => {
    const d = drag.current
    if (!d) return
    const { a } = read(e)
    let by = a - d.last
    if (by > 180) by -= 360
    if (by < -180) by += 360
    d.last = a
    d.travel += Math.abs(by)
    if (d.travel > 5) d.moved = true
    d.turn = Math.max(stops[0] - 10, Math.min(stops[stops.length - 1] + 10, d.turn + by))
    // the click stops hold on to the knob: it lags behind the hand, then jumps
    const i = nearest(d.turn)
    const off = d.turn - stops[i]
    cap.current.style.transition = 'none'
    cap.current.style.transform = `rotate(${stops[i] + off * 0.45}deg)`
    tune(i)
  }
  const up = (e) => {
    const d = drag.current
    drag.current = null
    if (!d) return
    cap.current.style.transition = ''
    cap.current.style.transform = `rotate(${stops[nearest(d.turn)]}deg)`
    if (!d.moved && e.type === 'pointerup') step(1)
  }

  // the wheel turns it too, a stop at a time
  const act = useRef(step)
  useEffect(() => {
    act.current = step
  })
  useEffect(() => {
    const el = ref.current
    let last = 0
    const wheel = (e) => {
      e.preventDefault()
      if (Math.abs(e.deltaY) < 4 || e.timeStamp - last < 260) return
      last = e.timeStamp
      act.current(e.deltaY > 0 ? 1 : -1, true)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])

  const c = channels[at]
  return (
    <div
      ref={ref}
      className={s.knob}
      role="slider"
      tabIndex={0}
      aria-label="Channel knob"
      aria-valuemin={1}
      aria-valuemax={channels.length}
      aria-valuenow={at + 1}
      aria-valuetext={`Channel ${at + 1}, ${c.title}${c.part ? `, ${c.part.toLowerCase()}` : ''}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <svg viewBox="0 0 200 200" aria-hidden="true">
        {stops.map((a, i) => {
          const rad = (a * Math.PI) / 180
          return (
            <g key={i} className={i === at ? s.lit : undefined}>
              <path className={s.tick} d="M100 27V34" transform={`rotate(${a} 100 100)`} />
              <text className={s.stop} x={r1(100 + 86 * Math.sin(rad))} y={r1(100 - 86 * Math.cos(rad) + 6)} textAnchor="middle">
                {i + 1}
              </text>
            </g>
          )
        })}
        <ellipse cx="102" cy="107" rx="61" ry="60" className={s.knobShadow} />
        <g ref={cap} className={s.cap} style={{ transform: `rotate(${stops[at]}deg)` }}>
          <circle cx="100" cy="100" r="58" className={s.skirt} />
          {RIM.map((a) => (
            <rect key={a} x="97" y="40" width="6" height="12" rx="2" className={s.flute} transform={`rotate(${a} 100 100)`} />
          ))}
          <circle cx="100" cy="100" r="47" className={s.face} />
          <rect x="89" y="44" width="22" height="112" rx="9" className={s.grip} />
          <rect x="97.500" y="47" width="5" height="34" rx="2.500" className={s.mark} />
        </g>
      </svg>
    </div>
  )
}
