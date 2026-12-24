import { useEffect, useLayoutEffect, useRef } from 'react'

export const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
export const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n))

// Runs draw(seconds since the last frame) while the element is near the screen.
// Browsers already stop animation frames in hidden tabs.
export function useLoop(ref, draw) {
  const fn = useRef(draw)
  useIsoLayoutEffect(() => {
    fn.current = draw
  })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let raf = 0
    let last = 0
    const tick = (now) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016)
      last = now
      fn.current(dt)
      raf = requestAnimationFrame(tick)
    }
    const io = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(raf)
        last = 0
        if (e.isIntersecting) raf = requestAnimationFrame(tick)
      },
      { rootMargin: '120px' }
    )
    io.observe(el)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
    }
  }, [ref])
}
