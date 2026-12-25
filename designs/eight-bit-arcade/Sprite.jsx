import { useEffect, useRef } from 'react'
import { draw } from './art'

// One sprite in the page, at a number of game pixels wide.
export default function Sprite({ rows, palette, scale = 1, className }) {
  const ref = useRef(null)
  const w = rows[0].length
  const h = rows.length
  useEffect(() => {
    const ctx = ref.current.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, w, h)
    draw(ctx, rows, 0, 0, palette)
  }, [rows, palette, w, h])
  return <canvas ref={ref} width={w} height={h} className={className} aria-hidden="true" style={{ width: `calc(var(--px) * ${w * scale})`, height: `calc(var(--px) * ${h * scale})`, imageRendering: 'pixelated', flex: 'none' }} />
}
