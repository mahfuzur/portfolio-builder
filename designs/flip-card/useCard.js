// Moves the card. It holds the pose the paper is in at this moment, so a new wish can start from half way
// through the last one, and writes it to the panels and the shadow once a frame.
import { useEffect, useMemo, useRef } from 'react'
import { draw, movement, rest, spin, toss } from './fold'

export const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function useCard() {
  const rig = useRef(null)
  const shadow = useRef(null)
  const panels = useRef([])
  const state = useRef({ pose: null, open: 'front', size: null, raf: 0, timer: 0, due: null })

  const card = useMemo(() => {
    const st = state.current
    // At rest nothing is turned any more: the panels are only moved to their places, flat, so that the
    // browser sets the type as sharply as on any page.
    const paint = (flat) => {
      const { pose, size } = st
      const { panels: put, centre, width } = draw(pose, size)
      put.forEach((p, i) => {
        const el = panels.current[i]
        if (!el) return
        el.style.transform = flat ? p.flat : p.transform
        el.style.setProperty('--shade', p.shade)
      })
      const away = pose.away * window.innerHeight
      if (rig.current) rig.current.style.transform = pose.away || pose.tilt ? `translate3d(0px, ${away.toFixed(2)}px, 0px) rotateZ(${pose.tilt.toFixed(5)}rad)` : 'none'
      const el = shadow.current
      if (el) {
        const x = size.axis === 'x'
        const grow = 1 + pose.lift / 1600
        const w = (Math.max(width, 24) / size.long) * grow
        const drop = 11 + pose.lift * 0.16
        el.style.transform = `translate(${x ? centre : 0}px, ${(x ? 0 : centre) + drop + away}px) rotate(${pose.tilt}rad) scale(${x ? `${w}, ${grow}` : `${grow}, ${w}`})`
        el.style.opacity = Math.max(0.35, 1 - pose.lift / 420)
      }
    }
    const root = () => rig.current?.closest('[data-card]')
    // a face that was about to be changed is changed now
    const flush = () => {
      const due = st.due
      st.due = null
      due?.()
    }
    const halt = () => {
      cancelAnimationFrame(st.raf)
      clearTimeout(st.timer)
      root()?.removeAttribute('data-fade')
    }
    const stop = () => {
      halt()
      flush()
    }
    const lie = (open) => {
      st.open = open
      st.pose = rest(st.size.count, open)
      paint(true)
      root()?.removeAttribute('data-moving')
    }
    const play = ({ ms, at, half }, open) => {
      root()?.setAttribute('data-moving', half ? 'spin' : 'fold')
      st.pose = at(0)
      paint()
      let t0 = 0
      const step = (now) => {
        t0 ||= now
        const t = Math.min(1, (now - t0) / ms)
        if (half?.(t)) flush()
        if (t >= 1) return lie(open)
        st.pose = at(t)
        paint()
        st.raf = requestAnimationFrame(step)
      }
      st.raf = requestAnimationFrame(step)
    }
    // without motion: the card fades out, is put the new way, and fades in
    const swap = (open, change) => {
      const el = root()
      el?.setAttribute('data-fade', '')
      st.due = () => {
        change()
        lie(open)
      }
      st.timer = setTimeout(() => {
        flush()
        el?.removeAttribute('data-fade')
      }, 75)
    }
    return {
      // lay the card down in a given size, without any movement
      place(size, open) {
        halt()
        st.due = null
        st.size = size
        lie(open)
      },
      arrive() {
        stop()
        if (still()) return
        play(toss(rest(st.size.count, 'front')), 'front')
      },
      // fold, unfold or turn over. `change` puts the right faces on the sides that come into view
      to(open, change) {
        stop()
        const was = st.open
        if (still()) return swap(open, change)
        change()
        const from = st.pose
        st.open = open
        play(movement(from, rest(st.size.count, open), { was, open }), open)
      },
      // change the face of one panel by turning it about its middle
      turn(panel, change) {
        stop()
        if (still()) return swap(st.open, change)
        st.due = change
        play(spin(rest(st.size.count, st.open), panel), st.open)
      },
      flush,
      halt,
    }
  }, [])

  useEffect(() => card.halt, [card])
  return { card, rig, shadow, panels }
}
