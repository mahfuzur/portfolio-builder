import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { boxPath, dice, pad, ringPath, stray, through } from './pen'
import s from './notebook.module.css'

export const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const cut = (n) => String(Math.round(n * 1000) / 1000)

// A drawing on the squares. With `draws` its strokes follow one another, in the time the stylesheet sets;
// without, they are simply there.
export function Drawing({ strokes, wide, high, draws, className = '' }) {
  const inked = strokes.filter((x) => x.kind !== 'pencil')
  const total = inked.reduce((n, x) => n + x.len, 0) || 1
  let at = 0
  return (
    <svg
      className={`${s.drawing} ${draws ? s.draws : ''} ${className}`}
      viewBox={`0 0 ${wide} ${high}`}
      style={{ '--wide': wide, '--high': high }}
      aria-hidden="true"
      focusable="false"
    >
      {strokes.map((x, i) => {
        if (x.kind === 'pencil') return <path key={i} d={x.d} className={s.pencil} />
        const style = { '--at': cut(at / total), '--for': cut(x.len / total) }
        at += x.len
        return (
          <g key={i} style={style} className={x.kind === 'fine' ? s.fine : s.ink}>
            <path d={x.d} pathLength="1" />
            {x.dot && <circle cx={x.dot[0]} cy={x.dot[1]} r="0.085" />}
          </g>
        )
      })}
    </svg>
  )
}

export function Underline({ wide = 11, seed = 1, draws, tail = false }) {
  const strokes = useMemo(() => {
    const p = pad(seed)
    const r = dice(seed)
    const line = stray(0.15, 0.55, wide - 0.4, 0.38, r, 0.07, 3)
    // under the name the pen turns back on itself once before it is lifted
    p.curve(tail ? [...line, [wide - 0.15, 0.5], [wide - 0.9, 0.74], [wide * 0.55, 0.86], [wide * 0.34, 1]] : line)
    return p.strokes
  }, [wide, seed, tail])
  return <Drawing strokes={strokes} wide={wide} high={1.2} draws={draws} className={s.underline} />
}

// A line ruled by hand along one side of whatever holds it
export function Ruled({ seed, upright = false }) {
  const d = useMemo(() => {
    const pts = stray(0, 2, 100, 2, dice(seed * 7919 + 3), 0.55, 24)
    return through(upright ? pts.map(([x, y]) => [y, x]) : pts).d
  }, [seed, upright])
  return (
    <svg className={upright ? s.ruledUp : s.ruled} viewBox={upright ? '0 0 4 100' : '0 0 100 4'} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={d} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

// One pen line right round its parent: a box or a ring. It is measured, because a stretched one would
// lose its corners. Before it is measured, and without scripts, a stretched one stands in.
export function Loop({ kind, seed, state = 'still' }) {
  const ref = useRef(null)
  const [size, setSize] = useState(null)
  useBrowserLayoutEffect(() => {
    const el = ref.current
    const read = () => {
      const w = Math.round(el.clientWidth)
      const h = Math.round(el.clientHeight)
      if (w && h) setSize((z) => (z && z[0] === w && z[1] === h ? z : [w, h]))
    }
    read()
    const watch = new ResizeObserver(read)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  const [w, h] = size || [600, 90]
  return (
    <svg
      ref={ref}
      className={`${s.loop} ${kind === 'box' ? s.redBox : s.ring}`}
      data-state={state}
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d={kind === 'box' ? boxPath(w, h, seed) : ringPath(w, h, seed)} pathLength={size ? 1 : undefined} />
    </svg>
  )
}

// Marks counted off in fives
export function Tally({ n, seed }) {
  const strokes = useMemo(() => {
    const p = pad(seed)
    for (let i = 0; i < n; i++) {
      const group = Math.floor(i / 5) * 3
      if (i % 5 === 4) p.line(group - 0.15, 1.35, group + 2.1, 0.35, { rest: false })
      else p.line(group + 0.35 + (i % 5) * 0.45, 0.2, group + 0.28 + (i % 5) * 0.45, 1.5, { rest: false })
    }
    return p.strokes
  }, [n, seed])
  if (!n) return null
  return <Drawing strokes={strokes} wide={Math.ceil(n / 5) * 3} high={1.7} className={s.tally} />
}

// The red pen. The box closes the first time the conclusion is properly in view, and then stays.
export function Conclusion({ live, seed, children }) {
  const ref = useRef(null)
  const [state, setState] = useState('still')
  useBrowserLayoutEffect(() => {
    if (!live || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setState('wait')
    const eye = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        setState('go')
        eye.disconnect()
      },
      { threshold: 0.6, rootMargin: '0px 0px -8% 0px' }
    )
    eye.observe(ref.current)
    return () => eye.disconnect()
  }, [live])
  return (
    <div ref={ref} className={s.conclusion}>
      {children}
      <Loop kind="box" seed={seed} state={state} />
    </div>
  )
}
