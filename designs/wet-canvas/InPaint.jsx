import { useCallback, useEffect, useRef, useState } from 'react'
import Painting from './Painting'
import s from './wet.module.css'

// Words left bare inside a brush stroke: one stroke for each line the text wraps to.
export default function InPaint({ children, c, seed = 1 }) {
  const text = useRef(null)
  const [wet, setWet] = useState(false)
  useEffect(() => setWet(true), [])

  const strokes = useCallback(
    ({ w, h, host }) => {
      const box = host.getBoundingClientRect()
      const lines = []
      for (const r of text.current.getClientRects()) {
        const last = lines[lines.length - 1]
        if (last && Math.abs(last.top - r.top) < r.height / 2) last.right = Math.max(last.right, r.right)
        else lines.push({ top: r.top, left: r.left, right: r.right, height: r.height })
      }
      const size = parseFloat(getComputedStyle(text.current).fontSize)
      return lines.map((l, i) => {
        const y = (l.top - box.top + l.height / 2 + size * 0.03) / h
        const x0 = (l.left - box.left - size * 0.42) / w
        const x1 = (l.right - box.left + size * 0.6) / w
        const r = (size * 0.68) / h
        const tilt = ((i + seed) % 2 ? 1 : -1) * r * 0.08
        return { p: [[x0, y + tilt], [(x0 + x1) / 2, y - tilt], [x1, y + tilt * 0.5]], r, c, at: i * 0.45, d: 0.8, dry: 0.36, seed: seed * 2.3 + i }
      })
    },
    [c, seed]
  )

  return (
    <span className={s.inpaint} data-wet={wet || undefined}>
      <Painting strokes={strokes} clear className={s.inpaintLayer} />
      <span ref={text} className={s.inpaintText}>
        {children}
      </span>
    </span>
  )
}
