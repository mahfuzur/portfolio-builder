// A seal: a stone cut by hand, so its edge is never straight, pressed in vermilion paste.
import { drift, random } from './ink'
import s from './seal.module.css'

function edge(seed) {
  const r = random(seed)
  const k = r.in(0, 90)
  const n = 11
  const pts = []
  const add = (x, y, i) => pts.push(`${(x + 1.7 * drift(i * 0.9 + k) + (x < 50 ? 2 : -2)).toFixed(1)}% ${(y + 1.7 * drift(i * 0.9 + k + 40) + (y < 50 ? 2 : -2)).toFixed(1)}%`)
  for (let i = 0; i < n; i++) add(4 + (92 * i) / n, i ? 0 : 3, i)
  for (let i = 0; i < n; i++) add(100, 3 + (94 * i) / n, i + 20)
  for (let i = 0; i < n; i++) add(97 - (94 * i) / n, 100, i + 40)
  for (let i = 0; i < n; i++) add(0, 97 - (94 * i) / n, i + 60)
  return `polygon(${pts.join(',')})`
}

export default function Seal({ seed, children, className = '', turn = 0 }) {
  return (
    <span className={`${s.seal} ${className}`} style={{ clipPath: edge(seed), rotate: `${turn}deg` }}>
      {children}
    </span>
  )
}

export function NameSeal({ letters, seed, className }) {
  return (
    <Seal seed={seed} className={`${s.name} ${className || ''}`} turn={-1.5}>
      <span aria-hidden="true" data-n={letters.length}>
        {letters.map((c, i) => (
          <i key={i}>{c}</i>
        ))}
      </span>
    </Seal>
  )
}

// The small marks under the scroll, one for each passage: what is painted there, in three or four cuts.
const CUTS = {
  about: 'M5 17c2-7 4-9 6-9s3 3 4 9M15 17c1-3 2-4 3-4s2 1 2 4M3 20h6M12 20h9',
  experience: 'M3 11l3-4h12l3 4zM6 11v7M18 11v7M12 11v7M4 18h16M7 21h10',
  projects: 'M3 14c4 4 14 4 18 0M12 14V4M12 5c4 2 5 5 5 7M4 20c3-1 5 1 8 0s5 1 8 0',
  skills: 'M9 21V4M8 9h2M8 15h2M10 8c3-1 5 0 7 3M10 13c3-1 5 0 8 3M8 7C6 7 5 9 4 11',
  education: 'M4 10l4-5h8l4 5zM7 10v8M17 10v8M3 18h18M10 14h4M10 14v2M14 14v2',
  contact: 'M4 5h16v14H4zM4 6l8 7 8-7',
}
export const Cut = ({ kind }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d={CUTS[kind]} />
  </svg>
)
