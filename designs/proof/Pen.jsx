// The checker's blue pen: squares, ticks and the filling-in of the last square.
// Each mark is worked out from a seed, so no two are alike and every build draws the same ones.
import { useEffect, useRef, useState } from 'react'
import s from './proof.module.css'

function hand(seed) {
  let h = 2166136261
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  // a number between -size and size
  return (size) => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9
    return (((h >>> 0) / 4294967295) * 2 - 1) * size
  }
}
const p = (n) => Math.round(n * 100) / 100

// Four sides, each its own stroke, a little off true at the corners.
function sides(seed) {
  const r = hand(seed)
  const line = (x1, y1, x2, y2) => {
    const along = x1 === x2 ? [r(0.9), 0] : [0, r(0.9)]
    return `M${p(x1 + r(0.8))} ${p(y1 + r(0.8))}Q${p((x1 + x2) / 2 + along[0])} ${p((y1 + y2) / 2 + along[1])} ${p(x2 + r(0.8))} ${p(y2 + r(0.8))}`
  }
  return [line(3, 3, 17, 3), line(17, 3, 17, 17), line(17, 17, 3, 17), line(3, 17, 3, 3)]
}
function tick(seed) {
  const r = hand(seed)
  return `M${p(3 + r(0.8))} ${p(11 + r(1))}Q${p(5.6 + r(0.4))} ${p(13 + r(0.6))} ${p(7.4 + r(0.5))} ${p(16.6 + r(0.6))}Q${p(10.6 + r(0.7))} ${p(8.6 + r(0.8))} ${p(18 + r(0.9))} ${p(2.6 + r(0.9))}`
}
// One long to-and-fro, close enough to leave the square solid.
function scribble(seed) {
  const r = hand(seed)
  let d = ''
  for (let i = 0; i <= 13; i++) {
    const t = 4 + i * 2.05
    const a = [Math.max(3.8, t - 12.4), Math.min(16.2, t)]
    const [x, y] = i % 2 ? [a[1], a[0]] : a
    d += `${i ? 'L' : 'M'}${p(x + r(0.45))} ${p(y + r(0.45))}`
  }
  return d
}

// A mark is drawn when it comes into view, so that none is missed.
// Without scripts it is drawn as soon as its proof is opened.
function useSeen(key) {
  const ref = useRef(null)
  const [state, setState] = useState(undefined)
  useEffect(() => {
    setState('wait')
    const io = new IntersectionObserver(
      (list) => {
        if (list.some((e) => e.isIntersecting)) {
          setState('go')
          io.disconnect()
        }
      },
      { threshold: 0.9 }
    )
    io.observe(ref.current)
    return () => io.disconnect()
  }, [key])
  return [ref, state]
}

export function Square({ seed, label = 'End of proof' }) {
  const [ref, state] = useSeen(seed)
  return (
    <svg ref={ref} className={s.square} data-state={state} viewBox="0 0 20 20" role="img" aria-label={label}>
      {sides(seed).map((d, i) => (
        <path key={i} d={d} pathLength="1" className={s.stroke} style={{ '--at': `${i * 100}ms`, '--for': '100ms' }} />
      ))}
    </svg>
  )
}

// The square of the main theorem: dotted until every cited lemma has been opened.
export function LastSquare({ seed, done, label }) {
  const [ref, state] = useSeen(done)
  return (
    <svg ref={ref} className={`${s.square} ${s.last}`} data-state={state} viewBox="0 0 20 20" role="img" aria-label={label}>
      {done ? (
        <g key="done">
          {sides(seed).map((d, i) => (
            <path key={i} d={d} pathLength="1" className={s.stroke} style={{ '--at': `${i * 100}ms`, '--for': '100ms' }} />
          ))}
          <path d={scribble(seed)} pathLength="1" className={`${s.stroke} ${s.fill}`} style={{ '--at': '450ms', '--for': '900ms' }} />
        </g>
      ) : (
        <path key="open" d="M3 3H17V17H3Z" className={s.dotted} />
      )}
    </svg>
  )
}

export function Tick({ seed, label }) {
  const [ref, state] = useSeen(seed)
  return (
    <svg ref={ref} className={s.tick} data-state={state} viewBox="0 0 20 20" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path d={tick(seed)} pathLength="1" className={s.stroke} style={{ '--at': '0ms', '--for': '200ms' }} />
    </svg>
  )
}

// The line drawn under the claim in the abstract, as an image so that it follows each line of text.
export const underline = (color) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 8' preserveAspectRatio='none'><path d='M.4 4.6C14 3 26 5.6 41 4.4S70 3 82 4.6S95 4.2 99.6 3.4' fill='none' stroke='${color}' stroke-width='1.5' stroke-linecap='round' vector-effect='non-scaling-stroke'/></svg>`
  )}")`
