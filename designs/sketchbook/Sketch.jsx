import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { sketch } from './rough'
import s from './sketchbook.module.css'

const r2 = (v) => Math.round(v * 100) / 100

function Frame({ items, k, className }) {
  return (
    <g className={className}>
      {items.map((it, i) => {
        if (it.t === 'mask') return <path key={i} d={it.d} fill={`var(--${it.c})`} />
        const time = { '--at': `${r2(it.at * k)}s`, '--dur': `${r2(it.dur * k)}s` }
        if (it.t === 'text')
          return (
            <text key={i} x={it.x} y={it.y} fontSize={it.size} fill={`var(--${it.c})`} textAnchor={it.anchor} transform={it.rot ? `rotate(${it.rot} ${it.x} ${it.y})` : undefined} className={s.label} style={time}>
              {it.s}
            </text>
          )
        return (
          <path
            key={i}
            d={it.d}
            pathLength={it.t === 'stroke' ? 1 : undefined}
            stroke={`url(#lead-${it.c})`}
            strokeWidth={it.w}
            opacity={it.o === 1 ? undefined : it.o}
            className={it.t === 'stroke' ? s.stroke : s.hatch}
            style={time}
          />
        )
      })}
    </g>
  )
}

// A drawing that draws itself once when its page is showing, in `time` seconds.
// Pointing at it has it drawn again, and no two attempts come out the same.
function Sketch({ draw, w, h, seed = 1, time = 2, label, className = '', still = false, stretch = false }) {
  const ref = useRef(null)
  const [take, setTake] = useState(0)
  const [boil, setBoil] = useState(false)
  const busy = useRef(0)
  // second attempts go faster, so nothing stays blank for long
  const k = take ? Math.min(time, 1.1) : time

  const a = useMemo(() => sketch(seed * 97 + take * 7919, draw), [draw, seed, take])
  const b = useMemo(() => (boil ? sketch(seed * 97 + take * 7919 + 13, draw) : null), [boil, draw, seed, take])

  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        e.target.dataset.on = ''
        busy.current = performance.now() + time * 1000
        io.disconnect()
      },
      { threshold: 0.12 }
    )
    io.observe(ref.current)
    return () => io.disconnect()
  }, [time])

  useEffect(() => {
    if (!take) return
    const t = setTimeout(() => ref.current?.matches(':hover') && setBoil(true), k * 1000 + 80)
    return () => clearTimeout(t)
  }, [take, k])

  const again = (e) => {
    const now = performance.now()
    if (still || e.pointerType === 'touch' || now < busy.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    busy.current = now + Math.min(time, 1.1) * 1000
    setTake((t) => t + 1)
  }

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${w} ${h}`}
      className={`${s.sketch} ${className}`}
      preserveAspectRatio={stretch === true ? 'none' : stretch || undefined}
      onPointerEnter={again}
      onPointerLeave={() => setBoil(false)}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <Frame key={take} items={a} k={k} className={boil ? s.boilA : undefined} />
      {b && <Frame items={b} k={k} className={s.boilB} />}
    </svg>
  )
}

export default memo(Sketch)

// graphite and coloured-pencil "ink": flat colour with paper specks showing through
const LEADS = ['ink', 'soft', 'blue', 'red', 'yellow']
const SPECKS = (() => {
  let a = 7
  const r = () => ((a = (a * 16807) % 2147483647) / 2147483647)
  return Array.from({ length: 62 }, () => [Math.round(r() * 60), Math.round(r() * 60), r() > 0.7 ? 1.3 : 0.8])
})()
export function Leads() {
  return (
    <svg width="0" height="0" className={s.defs} aria-hidden="true" focusable="false">
      <defs>
        {LEADS.map((k) => (
          <pattern key={k} id={`lead-${k}`} width="60" height="60" patternUnits="userSpaceOnUse">
            <rect width="60" height="60" fill={k === 'yellow' ? 'var(--ochre)' : `var(--${k})`} />
            {SPECKS.map(([x, y, w], i) => (
              <rect key={i} x={x} y={y} width={w} height={w} fill="var(--paper)" opacity="0.6" />
            ))}
          </pattern>
        ))}
      </defs>
    </svg>
  )
}
