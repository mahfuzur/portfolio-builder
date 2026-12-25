// Number drums. Each place of a figure is one wheel: a window of dots with the numerals painted round a drum behind it.
// A wheel counts in whole steps and shows the last digit of its count, so the units wheel of 2013 going to 2021
// passes 4, 5, 6, 7, 8, 9 and 0 on its way. Where the wheels stand is kept in `memory`, shared by every tab,
// so a figure always rolls on from the one before it.
import { useEffect, useLayoutEffect, useRef } from 'react'
import s from './scoreboard.module.css'

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const face = (x) => (typeof x === 'number' ? String(x % 10) : x)

// what each wheel should show, left to right: counts for a figure, letters for "now", blanks in front
function wheels(value, places) {
  if (value === 'now') return [...'NOW'.padStart(places)].map((c) => c.trim())
  return Array.from({ length: places }, (_, i) => {
    const count = Math.floor(value / 10 ** (places - 1 - i))
    return count || i === places - 1 ? count : ''
  })
}
// every face passed on the way from one count to another; a blank or a letter turns to 0 first, then counts up
function route(a, b) {
  if (a === b) return [a]
  if (typeof b !== 'number') return [a, b]
  const out = [a]
  let at = a
  if (typeof a !== 'number') out.push((at = b - (b % 10)))
  while (at !== b) out.push((at += b > at ? 1 : -1))
  return out
}
// a turn that runs a little past its mark and settles back; `s` sets how far past
const settle = (t, s) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2

export default function Drums({ kind, value, places = 4, live, memory }) {
  const root = useRef(null)
  const goal = wheels(value, places)
  const key = goal.join()

  useLayout(() => {
    if (!live) return
    const windows = [...root.current.children]
    const show = (w, a, b, off) => {
      const [p, q] = w.children
      p.textContent = face(a)
      q.textContent = face(b)
      p.style.transform = `translateY(${off * -100}%)`
      q.style.transform = `translateY(${(off < 0 ? -1 - off : 1 - off) * 100}%)`
    }
    const now = memory.current
    const old = now[kind]
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (still) {
      goal.forEach((g, i) => show(windows[i], g, '', 0))
      now[kind] = goal
      return
    }
    // right-aligned, so units meet units when the figure before had fewer places
    const at = goal.map((_, i) => old?.[old.length - places + i] ?? '')
    const first = !now.started
    const turns = goal.map((g, i) => {
      const reel = route(at[i], g)
      const n = reel.length - 1
      const back = n && typeof reel[n - 1] === 'number' && typeof g === 'number' && reel[n - 1] > g
      return { reel, n, back, wait: (first ? 900 : 0) + (places - 1 - i) * 90, long: Math.min(1700, 420 + n * 105), s: n > 6 ? 0.55 : n > 2 ? 0.9 : 1.5 }
    })
    now[kind] = [...at]
    turns.forEach((t, i) => show(windows[i], at[i], '', 0))
    let raf
    let t0
    const step = (time) => {
      t0 ??= time
      let busy = false
      turns.forEach((t, i) => {
        if (!t.n) return
        const p = Math.min(1, Math.max(0, (time - t0 - t.wait) / t.long))
        if (p < 1) busy = true
        const x = settle(p, t.s) * t.n
        const k = Math.min(t.n, Math.max(0, Math.floor(x)))
        const f = x - k
        const next = k < t.n ? t.reel[k + 1] : typeof t.reel[k] === 'number' ? t.reel[k] + (t.back ? 9 : 1) : ''
        // counting up the drum turns one way, counting down the other
        show(windows[i], t.reel[k], next, t.back ? -f : f)
        now[kind][i] = t.reel[Math.min(t.n, Math.round(x))]
      })
      now.started = true
      if (busy) raf = requestAnimationFrame(step)
      else now[kind] = goal
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [live, key, kind])

  return (
    <span className={s.drums} ref={root} aria-hidden="true" dir="ltr">
      {goal.map((g, i) => (
        <span key={i} className={s.window}>
          <i className={s.face}>{face(g)}</i>
          <i className={s.face} style={{ transform: 'translateY(100%)' }} />
        </span>
      ))}
    </span>
  )
}
