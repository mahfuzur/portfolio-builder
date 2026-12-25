// The tools and strings that lie on the square: all drawn here, none of them holding text.
import { useEffect, useRef } from 'react'
import { drawFind, rgb } from './drawings'
import s from './dig.module.css'

// The brush. Its bristles meet the sand at 0,0 and the handle runs away from there.
export function Brush() {
  return (
    <svg className={s.brushArt} viewBox="-26 -8 180 52" aria-hidden="true">
      <g transform="rotate(8)">
        <path className={s.bristle} d="M-20 -3 Q-24 8 -19 20 Q0 26 24 21 L24 -4 Q0 -9 -20 -3Z" />
        <path className={s.hair} d="M-19 1 24 1M-21 5 24 6M-21 10 24 11M-20 15 24 16M-14 -4 18 -3M-10 20 20 19" />
        <path className={s.ferrule} d="M22 -6 44 -4 Q47 8 44 21 L22 23 Q19 8 22 -6Z" />
        <path className={s.rivet} d="M27 -5 27 22M39 -4 39 21" />
        <path className={s.handle} d="M43 -3 Q60 -3 72 3 Q100 1 138 2 Q149 3 149 9 Q149 15 138 16 Q100 17 72 14 Q60 21 43 20 Q46 8 43 -3Z" />
        <path className={s.shine} d="M50 2 Q66 5 78 6 Q104 5 136 6" />
      </g>
    </svg>
  )
}

// Red and white string from nail to nail, and wooden pegs at the corners.
export function Strings({ plan, w, h }) {
  const { box, cols, rows, cw, ch } = plan
  const out = 9
  const lines = [
    ...Array.from({ length: cols + 1 }, (_, i) => [box.x + i * cw, box.y - out, box.x + i * cw, box.y + box.h + out]),
    ...Array.from({ length: rows + 1 }, (_, i) => [box.x - out, box.y + i * ch, box.x + box.w + out, box.y + i * ch]),
  ]
  const nails = lines.flatMap(([a, b, c, e]) => [[a, b], [c, e]])
  const pegs = [[box.x, box.y], [box.x + box.w, box.y], [box.x, box.y + box.h], [box.x + box.w, box.y + box.h]]
  return (
    <svg className={s.strings} width={w} height={h} aria-hidden="true">
      <defs>
        {/* two strands twisted together: slanted turns of red and white */}
        <pattern id="fd-twist" width="11" height="4" patternUnits="userSpaceOnUse">
          <rect className={s.white} width="11" height="4" />
          <path className={s.red} d="M0 4 3.4 0H9L5.6 4Z" />
        </pattern>
        <pattern id="fd-twist-down" width="4" height="11" patternUnits="userSpaceOnUse">
          <rect className={s.white} width="4" height="11" />
          <path className={s.red} d="M0 3.4 4 0V5.6L0 9Z" />
        </pattern>
      </defs>
      <g className={s.stringShade}>
        {lines.map(([a, b, c, e], i) => (
          <rect key={i} x={a} y={b} width={Math.max(3, c - a)} height={Math.max(3, e - b)} />
        ))}
      </g>
      {lines.map(([a, b, c, e], i) => {
        const down = a === c
        return (
          <g key={i} transform={`translate(${a - (down ? 2 : 0)} ${b - (down ? 0 : 2)})`}>
            <rect width={down ? 4 : c - a} height={down ? e - b : 4} fill={`url(#fd-twist${down ? '-down' : ''})`} />
            <rect className={s.under} x={down ? 3 : 0} y={down ? 0 : 3} width={down ? 1 : c - a} height={down ? e - b : 1} />
          </g>
        )
      })}
      {nails.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle className={s.nailShade} cx="1.6" cy="2.2" r="3.4" />
          <circle className={s.nail} r="3.1" />
          <circle className={s.nailLight} cx="-0.9" cy="-0.9" r="1" />
        </g>
      ))}
      {pegs.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${[8, -12, -6, 14][i]})`}>
          <rect className={s.nailShade} x="-5" y="-4" width="14" height="14" rx="3" />
          <rect className={s.peg} x="-7" y="-7" width="14" height="14" rx="2.5" />
          <path className={s.pegGrain} d="M-4 -5Q-2 0-4 5M0 -5Q2 0 0 5M4 -5Q3 0 4 5" />
        </g>
      ))}
    </svg>
  )
}

// One find on its own, cleaned: for the register, the tray and the shell that lies on the surface.
export function Picture({ find, colors, w, h, angle, className }) {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    const ctx = c?.getContext('2d')
    if (!ctx) return
    const k = Math.min(3, window.devicePixelRatio || 1)
    c.width = w * k
    c.height = h * k
    ctx.scale(k, k)
    const long = find.kind === 'longbone'
    const bone = find.kind === 'vertebra'
    const size = Math.min(w * 0.82, h * 0.82)
    const p = long
      ? { a: angle ?? -0.35, w: w * 0.92, h: w * 0.24 }
      : bone
        ? { a: angle ?? Math.PI / 2, w: size * 0.66, h: size * (find.ribs ? 0.9 : 1.06) }
        : { a: angle ?? (find.kind === 'footprint' ? 0.12 : -0.42), w: size, h: size }
    drawFind(ctx, find, { ...p, x: w / 2, y: h / 2 }, Object.fromEntries(Object.entries(colors).map(([a, v]) => [a, rgb(v)])))
  }, [find, colors, w, h, angle])
  return <canvas ref={ref} className={className} style={{ width: w, height: h }} aria-hidden="true" />
}
