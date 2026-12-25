import { useEffect, useRef } from 'react'
import { Brush, seedOf } from './brush'

// Pictures are painted one at a time while the page has nothing better to do, the nearest act first.
const jobs = new Map()
let busy = 0
const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 120 }) : setTimeout(fn, 12))

function work() {
  busy = 0
  let best
  for (const job of jobs) if (!best || job[1].rank < best[1].rank) best = job
  if (!best) return
  jobs.delete(best[0])
  best[1].paint()
  if (jobs.size) busy = idle(work)
}

export default function Painting({ w, h, draw, seed, rank = 0, scale: most = 2, unit, ...rest }) {
  const ref = useRef(null)
  const latest = useRef(null)
  latest.current = draw
  useEffect(() => {
    const canvas = ref.current
    const paint = () => {
      const scale = Math.min(window.devicePixelRatio || 1, most, Math.sqrt(3.2e6 / (w * h)))
      canvas.width = Math.round(w * scale)
      canvas.height = Math.round(h * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      // `unit` pictures are drawn 100 wide, whatever their size
      const k = unit ? scale * (w / 100) : scale
      ctx.scale(k, k)
      latest.current(new Brush(ctx, seedOf(seed), k), unit ? 100 : w, unit ? (h / w) * 100 : h)
    }
    jobs.set(canvas, { rank, paint })
    if (!busy) busy = idle(work)
    return () => jobs.delete(canvas)
    // the picture depends on its size and its seed; the rank only decides when it is painted
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h, seed, most, unit])
  return <canvas ref={ref} aria-hidden="true" {...rest} style={{ width: w, height: h, ...rest.style }} />
}
