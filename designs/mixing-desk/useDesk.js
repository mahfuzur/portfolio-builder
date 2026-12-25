// The state of the desk, and the one loop that turns the knobs. A knob's place is a CSS variable on its channel
// (--v, 0 to 1); its ring, its meter and the light on the sheet are all drawn from it, so nothing re-renders on the way.
import { useCallback, useEffect, useRef, useState } from 'react'
import { TOP, light, setting } from './model'

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const land = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2 // runs a little past and comes back

export function useDesk(m, sweep) {
  const root = useRef(null)
  const [patch, setPatch] = useState(m.patches[0] || null)
  const [levels, setLevels] = useState(() => setting(m, m.patches[0]))
  const [touched, setTouched] = useState(null) // the channel last turned by hand
  const live = useRef(null)
  if (!live.current) live.current = { pos: levels.map((v) => v / TOP), levels, frame: 0, swept: false, still: false, strips: [], lines: [] }

  const paint = useCallback(() => {
    const L = live.current
    L.strips.forEach((el, i) => el.style.setProperty('--v', L.pos[i].toFixed(3)))
    for (const { el, work } of L.lines) el.style.setProperty('--lit', light(work, L.pos).toFixed(3))
  }, [])

  // moves: for each channel a list of [start, length, from, to, curve] in milliseconds
  const play = useCallback(
    (moves) => {
      const L = live.current
      cancelAnimationFrame(L.frame)
      const end = Math.max(0, ...moves.map((l) => (l.length ? l[l.length - 1][0] + l[l.length - 1][1] : 0)))
      const finish = () => {
        L.frame = 0
        L.pos = L.levels.map((v) => v / TOP)
        paint()
      }
      if (L.still || !end) return finish()
      let from = 0
      const step = (now) => {
        from = from || now
        const t = now - from
        if (t >= end) return finish()
        moves.forEach((l, i) => {
          for (const [a, d, x, y, curve] of l) if (t >= a) L.pos[i] = Math.min(1, Math.max(0, x + (y - x) * curve(Math.min(1, (t - a) / d))))
        })
        paint()
        L.frame = requestAnimationFrame(step)
      }
      L.frame = requestAnimationFrame(step)
    },
    [paint],
  )

  const recall = useCallback(
    (next) => {
      const L = live.current
      const want = setting(m, next)
      L.levels = want
      setPatch(next)
      setLevels(want)
      setTouched(null)
      if (sweep && !L.swept) {
        // the first time, every knob runs down together and then they settle one after another
        const each = Math.min(110, 900 / want.length)
        play(want.map((v, i) => [[0, 420, L.pos[i], 0, ease], [460 + i * each, 460, 0, v / TOP, land]]))
      } else play(want.map((v, i) => [[i * 14, 460, L.pos[i], v / TOP, ease]]))
      L.swept = true
    },
    [m, play, sweep],
  )

  // One knob, by hand. `hold` keeps it exactly under the finger; otherwise it clicks to the nearest lamp.
  const turn = useCallback(
    (i, value, hold) => {
      const L = live.current
      const v = Math.min(TOP, Math.max(0, value))
      const whole = Math.round(v)
      setTouched(i)
      if (whole !== L.levels[i]) {
        L.levels = L.levels.map((x, n) => (n === i ? whole : x))
        setLevels(L.levels)
      }
      if (hold) {
        cancelAnimationFrame(L.frame)
        L.frame = 0
        L.pos = L.levels.map((x, n) => (n === i ? v : x) / TOP)
        paint()
      } else play(L.pos.map((x, n) => [[0, n === i ? 170 : 1, x, L.levels[n] / TOP, ease]]))
    },
    [paint, play],
  )

  useEffect(() => {
    const L = live.current
    L.strips = [...root.current.querySelectorAll('[data-strip]')]
    const by = new Map(m.patches.map((p) => [p.id, p]))
    L.lines = [...root.current.querySelectorAll('[data-line]')].map((el) => ({ el, work: by.get(el.dataset.line) }))
    paint()
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const read = () => (L.still = calm.matches)
    read()
    calm.addEventListener('change', read)
    return () => {
      calm.removeEventListener('change', read)
      cancelAnimationFrame(L.frame)
    }
  }, [m, paint])

  const home = setting(m, patch)
  const moved = levels.filter((v, i) => v !== home[i]).length
  return { root, patch, levels, touched, moved, recall, turn, live }
}
