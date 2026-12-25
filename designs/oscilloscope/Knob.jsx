import { useEffect, useRef } from 'react'
import s from './scope.module.css'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const round = (n) => Math.round(n * 100) / 100

// a circle with a wavy edge: the grip of the knob
const GRIP = (() => {
  const n = 22
  let d = ''
  for (let i = 0; i <= n * 8; i++) {
    const a = (i / (n * 8)) * Math.PI * 2
    const r = 45.2 + 2.6 * Math.cos(a * n) ** 3
    d += `${i ? 'L' : 'M'}${round(r * Math.sin(a))} ${round(-r * Math.cos(a))}`
  }
  return `${d}Z`
})()

// where each position sits on the ring, in degrees from the top
export const turn = (i, n) => (n < 2 ? 0 : -Math.min(135, 27 * (n - 1)) + (i * Math.min(270, 54 * (n - 1))) / (n - 1))

// One knob. It is a slider: arrow keys, Home and End, Page Up and Down. The wheel, a drag round it, a press on it,
// a press on its scale, and the minus and plus buttons do the same thing.
export default function Knob({ id, label, n, value, text, window: shown, legends = [], onSet }) {
  const ref = useRef(null)
  const now = useRef({})
  now.current = { n, value, onSet }
  const go = (to) => {
    const { n, value, onSet } = now.current
    const v = clamp(to, 0, n - 1)
    if (v !== value) onSet(v)
  }

  useEffect(() => {
    const el = ref.current
    let sum = 0
    let drag = null
    const wheel = (e) => {
      if (e.ctrlKey) return
      e.preventDefault()
      sum += e.deltaY || e.deltaX
      if (Math.abs(sum) < 40) return
      go(now.current.value + Math.sign(sum))
      sum = 0
    }
    const angle = (e) => {
      const r = el.getBoundingClientRect()
      return (Math.atan2(e.clientX - r.x - r.width / 2, -(e.clientY - r.y - r.height / 2)) * 180) / Math.PI
    }
    const down = (e) => {
      if (e.button) return
      el.setPointerCapture(e.pointerId)
      drag = { a: angle(e), sum: 0, far: 0, x: e.clientX, y: e.clientY }
    }
    const move = (e) => {
      if (!drag) return
      drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x, e.clientY - drag.y))
      if (drag.far < 5) return
      const a = angle(e)
      drag.sum += ((a - drag.a + 540) % 360) - 180
      drag.a = a
      const { n } = now.current
      const step = clamp(270 / Math.max(1, n - 1), 14, 42)
      while (Math.abs(drag.sum) > step * 0.75) {
        const way = Math.sign(drag.sum)
        drag.sum -= way * step
        go(now.current.value + way)
        now.current.value = clamp(now.current.value + way, 0, n - 1)
      }
    }
    const up = () => {
      // a press without a turn goes one position on, and round to the first again
      if (drag && drag.far < 5 && now.current.n > 1) go((now.current.value + 1) % now.current.n)
      drag = null
    }
    const cancel = () => (drag = null)
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', cancel)
    return () => {
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', cancel)
    }
  }, [])

  const key = (e) => {
    const far = Math.max(1, Math.round(n / 5))
    const to = { ArrowRight: value + 1, ArrowUp: value + 1, ArrowLeft: value - 1, ArrowDown: value - 1, PageUp: value + far, PageDown: value - far, Home: 0, End: n - 1 }[e.key]
    if (to === undefined || e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    e.stopPropagation()
    go(to)
  }

  const ticks = n > 13 ? 11 : n
  return (
    <div className={s.cell} data-knob={id}>
      <span className={s.tab}>{label}</span>
      <div className={s.dial}>
        <svg className={s.ring} viewBox="-80 -80 160 160" aria-hidden="true">
          {Array.from({ length: ticks }, (_, i) => (
            <line key={i} y1="-53" y2="-61" transform={`rotate(${round(turn(i, ticks))})`} />
          ))}
        </svg>
        {legends.map(({ i, t, short, small }) => {
          const a = (turn(i, n) * Math.PI) / 180
          const x = Math.sin(a)
          return (
            <span
              key={i}
              aria-hidden="true"
              className={s.legend}
              data-on={i === value || undefined}
              data-side={Math.abs(x) < 0.2 ? 'mid' : x < 0 ? 'left' : 'right'}
              style={{ '--x': round(x), '--y': round(-Math.cos(a)) }}
              onClick={() => go(i)}
            >
              <b data-small={small}>
                <span>{short ?? t}</span>
              </b>
              {short !== undefined && <i>{t}</i>}
            </span>
          )
        })}
        <div
          ref={ref}
          className={s.knob}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={1}
          aria-valuemax={n}
          aria-valuenow={value + 1}
          aria-valuetext={text}
          onKeyDown={key}
        >
          <svg viewBox="-50 -50 100 100" aria-hidden="true">
            <g style={{ transform: `rotate(${round(turn(value, n))}deg)` }}>
              <path d={GRIP} className={s.grip} />
              <circle r="35" className={s.cap} />
              <rect x="-2.2" y="-45" width="4.4" height="30" rx="1.4" className={s.pointer} />
            </g>
          </svg>
        </div>
      </div>
      <div className={s.step}>
        <button type="button" aria-label={`${label} down`} disabled={value === 0} onClick={() => go(value - 1)}>
          <span aria-hidden="true">−</span>
        </button>
        <span className={s.shown} aria-hidden="true">
          {shown}
        </span>
        <button type="button" aria-label={`${label} up`} disabled={value === n - 1} onClick={() => go(value + 1)}>
          <span aria-hidden="true">+</span>
        </button>
      </div>
    </div>
  )
}
