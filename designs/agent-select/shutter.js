// The shutter: horizontal blades that slam shut over the profile, let it change unseen, and open again.
import { useCallback, useEffect, useRef } from 'react'

export const BLADES = 7
// 220 milliseconds from the first blade moving to the last one gone
const CLOSE = 50
const HOLD = 14
const OPEN = 58
const STEP = 8

export const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// `change` runs while every blade is shut. Asking again while they close changes nothing:
// `change` reads the newest choice, so a held arrow key still lands on the right role.
export function useShutter(change) {
  const blades = useRef(null)
  const state = useRef({ closing: false, timer: 0, running: [] })
  const latest = useRef(change)
  useEffect(() => {
    latest.current = change
  })

  const stop = () => {
    state.current.running.forEach((a) => a.cancel())
    state.current.running = []
  }

  useEffect(() => {
    const st = state.current
    return () => {
      clearTimeout(st.timer)
      st.running.forEach((a) => a.cancel())
    }
  }, [])

  const run = useCallback(() => {
    const st = state.current
    const els = blades.current ? [...blades.current.children] : []
    if (still() || !els.length || !els[0].animate) return latest.current()
    if (st.closing) return
    st.closing = true
    stop()
    st.running = els.map((el, i) => {
      el.style.transformOrigin = 'top'
      return el.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: CLOSE, delay: i * STEP, easing: 'cubic-bezier(.5,0,1,.6)', fill: 'both' })
    })
    st.timer = setTimeout(() => {
      latest.current()
      st.closing = false
      stop()
      st.running = els.map((el, i) => {
        el.style.transformOrigin = 'bottom'
        return el.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], { duration: OPEN, delay: i * STEP, easing: 'cubic-bezier(0,.4,.4,1)', fill: 'both' })
      })
    }, CLOSE + STEP * (BLADES - 1) + HOLD)
  }, [])

  return [blades, run]
}
