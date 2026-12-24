import { useRef, useState } from 'react'
import { useLamp, useLampFrame } from './lamp'
import css from './lantern.module.css'

// A remark in the margin. It comes up when the light is held still beside it,
// and by the time the light comes back it says something else.
export function Note({ lines, className = '' }) {
  const ref = useRef(null)
  const up = useRef(false)
  const [i, setI] = useState(0)
  const { still } = useLamp()
  useLampFrame(ref, (s, r) => {
    const dx = Math.max(r.left - s.x, 0, s.x - r.right)
    const dy = Math.max(r.top - s.y, 0, s.y - r.bottom)
    const d = Math.hypot(dx, dy)
    const now = up.current ? d < 300 : d < 210 && (still || s.hold > 0.72)
    if (now === up.current) return
    up.current = now
    ref.current.dataset.up = now
    if (!now) setTimeout(() => setI((n) => (n + 1) % lines.length), 900)
  })
  if (!lines.length) return null
  return (
    <p ref={ref} className={`${css.note} ${className}`} aria-hidden="true" dir="ltr">
      {lines[i % lines.length]}
    </p>
  )
}

// The flame itself. It sinks while there are words beside it.
export function Flame() {
  const ref = useRef(null)
  useLampFrame(ref, (s) => {
    const size = (1 - s.hush * 0.38 - s.hold * 0.12) * (1 + Math.sin(s.t * 5.1) * 0.03)
    const lean = Math.sin(s.t * 2.3) * 4
    ref.current.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) rotate(${lean.toFixed(1)}deg) scale(${size.toFixed(3)})`
    ref.current.style.opacity = (0.95 - s.hush * 0.4).toFixed(2)
  }, true)
  return (
    <div ref={ref} className={css.flame} aria-hidden="true">
      <svg viewBox="-10 -26 20 30" width="20" height="30">
        <path d="M0-25C7-14 9-8 7-2 5 4-5 4-7-2-8-8-3-13 0-25Z" fill="var(--ember)" />
        <path d="M0-15C4-8 5-5 3.500-1 2 2.500-2 2.500-3.500-1-4.500-5-1.500-8 0-15Z" fill="var(--lamp)" />
      </svg>
    </div>
  )
}

// One moth. It circles the light, and settles when the light holds still.
export function Moth() {
  const ref = useRef(null)
  const wings = useRef(null)
  const pos = useRef({ x: -80, y: 200, vx: 0, vy: 0, rest: 0 })
  useLampFrame(ref, (s) => {
    if (s.t < 4) return
    const m = pos.current
    const resting = s.idle > 3
    m.rest += ((resting ? 1 : 0) - m.rest) * 0.03
    const a = s.t * 2.1
    const wide = 62 + Math.sin(s.t * 0.83) * 34
    const gx = s.x + (resting ? 46 : Math.cos(a) * wide + Math.sin(a * 2.7) * 18)
    const gy = s.y + (resting ? -34 : Math.sin(a * 1.3) * wide * 0.7 + Math.cos(a * 3.1) * 14)
    m.vx = (m.vx + (gx - m.x) * 0.012) * 0.9
    m.vy = (m.vy + (gy - m.y) * 0.012) * 0.9
    m.x += m.vx
    m.y += m.vy
    const turn = Math.atan2(m.vy, m.vx) * (1 - m.rest)
    ref.current.style.transform = `translate(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px) rotate(${turn.toFixed(2)}rad)`
    const flap = 0.35 + 0.65 * Math.abs(Math.sin(s.t * 17))
    wings.current.style.transform = `scaleY(${(flap * (1 - m.rest) + m.rest * 0.9).toFixed(2)})`
  }, true)
  return (
    <div ref={ref} className={css.moth} aria-hidden="true">
      <svg viewBox="-12 -12 24 24" width="22" height="22">
        <g ref={wings}>
          <path d="M1 0C5-9-3-12-8-9-9-5-5-1 1 0ZM1 0C5 9-3 12-8 9-9 5-5 1 1 0Z" fill="#cbb48f" />
          <path d="M-1-1C1-5-3-8-6-7M-1 1C1 5-3 8-6 7" stroke="#6b5638" strokeWidth=".8" fill="none" />
        </g>
        <path d="M-6 0C-3-1.6 2-1.4 5 0 2 1.4-3 1.6-6 0Z" fill="#8a7350" />
        <path d="M5 0 9-2M5 0 9 2" stroke="#8a7350" strokeWidth=".6" />
      </svg>
    </div>
  )
}

// A room's name, which throws a shadow, and the plain word for what is in it.
export function Title({ room }) {
  const [, name, kind] = room
  return (
    <h2 className={css.title}>
      <span className={css.lamplit} data-cast data-lamp>
        {name}
      </span>{' '}
      <span className={css.kind}>{kind}</span>
    </h2>
  )
}

// A link when there is an address, plain words when there is not.
export const Maybe = ({ url, children }) =>
  url ? (
    <a href={url} className={css.link}>
      {children}
    </a>
  ) : (
    children
  )
