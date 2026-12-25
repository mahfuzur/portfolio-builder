// The night behind the page: one 64px tile repeated, and a few stars on it that change brightness now and then.
import { useEffect, useRef } from 'react'
import s from './nineties.module.css'

const TILE = 64
// left, top, size, strength. A size of 5 is a small cross.
const STARS = [
  [7, 11, 2, 0.9],
  [27, 4, 1, 0.6],
  [46, 17, 1, 0.9],
  [58, 34, 2, 0.55],
  [19, 38, 1, 0.8],
  [35, 45, 5, 1],
  [4, 56, 1, 0.5],
  [52, 58, 1, 0.8],
]
const dot = ([x, y, n, a]) =>
  n === 5
    ? `<path d='M${x + 2} ${y}h1v5h-1zM${x} ${y + 2}h5v1h-5z' fill='white' fill-opacity='.75'/><path d='M${x + 1} ${y + 1}h3v3h-3z' fill='white'/>`
    : `<path d='M${x} ${y}h${n}v${n}h-${n}z' fill='white' fill-opacity='${a}'/>`
const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${TILE}' height='${TILE}' shape-rendering='crispEdges'>${STARS.map(dot).join('')}</svg>`
export const tile = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`

const COUNT = 16

export default function Stars({ still }) {
  const sky = useRef(null)
  useEffect(() => {
    const el = sky.current
    if (still || !el) return
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
    const lit = [...el.children]
    const timer = setInterval(() => {
      if (document.hidden) return
      const one = lit[Math.floor(Math.random() * lit.length)]
      if (quiet.matches || one.dataset.light) return delete one.dataset.light
      // the next star is one that is on the screen now
      const top = Math.max(0, -el.getBoundingClientRect().top)
      const [x, y, n] = STARS[Math.floor(Math.random() * STARS.length)]
      const col = Math.floor((Math.random() * el.clientWidth) / TILE)
      const row = Math.floor((top + Math.random() * Math.min(window.innerHeight, el.clientHeight)) / TILE)
      const mid = n / 2
      one.style.left = `${col * TILE + x + mid}px`
      one.style.top = `${row * TILE + y + mid}px`
      one.dataset.light = Math.random() < 0.6 ? 'bright' : 'dim'
    }, 180)
    return () => {
      clearInterval(timer)
      lit.forEach((one) => delete one.dataset.light)
    }
  }, [still])
  return (
    <div ref={sky} className={s.sky} aria-hidden="true">
      {Array.from({ length: COUNT }, (_, i) => (
        <i key={i} />
      ))}
    </div>
  )
}
