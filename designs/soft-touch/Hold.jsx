// The one mechanism behind every control here: hold it for half a second and it clicks.
// How deep it stands and how far the ring is filled are CSS, driven by data-down and data-on.
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import s from './soft.module.css'

const HOLD = 450 // the CSS sinks a control and fills its ring over the same time

// { tap, sound, missed() }: whether a tap is enough, whether it clicks aloud, and what to do when somebody lets go early
export const Hardware = createContext({ tap: false, sound: false, missed: () => {} })

let audio
function click() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)()
    const t = audio.currentTime
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(1900, t)
    osc.frequency.exponentialRampToValueAtTime(240, t + 0.018)
    gain.gain.setValueAtTime(0.09, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045)
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t + 0.05)
  } catch {
    // no sound on this device: the lamp and the word say it as well
  }
}

export function Ring() {
  return (
    <svg className={s.ring} aria-hidden="true" focusable="false">
      <rect pathLength="100" />
    </svg>
  )
}

// `stays`: a latched control cannot be pressed again (the presets of a radio). Without it, holding again lets go (a switch).
export default function Hold({ on = false, stays = false, onLatch, className = '', children, ...rest }) {
  const { tap, sound, missed } = useContext(Hardware)
  const [down, setDown] = useState(false)
  const el = useRef(null)
  const timer = useRef(0)
  const was = useRef(on)

  const latch = () => {
    if (rest.disabled || (on && stays)) return
    navigator.vibrate?.(12)
    if (sound) click()
    onLatch()
  }
  const last = useRef(latch)
  useEffect(() => {
    last.current = latch
  })

  // a control that is freed bounces twice on its way up
  useEffect(() => {
    if (was.current && !on) {
      el.current.dataset.freed = ''
      const t = setTimeout(() => el.current && delete el.current.dataset.freed, 1000)
      was.current = on
      return () => {
        clearTimeout(t)
        if (el.current) delete el.current.dataset.freed
      }
    }
    was.current = on
  }, [on])

  useEffect(() => () => clearTimeout(timer.current), [])

  const release = (early) => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = 0
      if (early) missed()
    }
    setDown(false)
  }

  return (
    <button
      type="button"
      {...rest}
      ref={el}
      className={`${s.hold} ${className}`}
      data-on={on ? '' : undefined}
      data-down={down ? '' : undefined}
      onPointerDown={(e) => {
        if (e.button !== 0 || rest.disabled || (on && stays)) return
        setDown(true)
        if (tap) return
        clearTimeout(timer.current)
        timer.current = setTimeout(() => {
          timer.current = 0
          setDown(false)
          last.current()
        }, HOLD)
      }}
      onPointerUp={() => release(true)}
      onPointerLeave={() => release(false)}
      onPointerCancel={() => release(false)}
      onContextMenu={(e) => e.preventDefault()}
      // detail is 0 for Enter, Space and screen readers: those never have to hold
      onClick={(e) => (tap || e.detail === 0) && latch()}
    >
      {children}
    </button>
  )
}
