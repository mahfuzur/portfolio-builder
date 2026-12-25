// Marks made on the print by hand: rings round events and arrows from their cards.
import { dice } from './model'
import s from './particle-tracks.module.css'

export function Ring({ id, size = 24 }) {
  const rand = dice(`ring${id}`)
  const tilt = rand() * 6
  const wide = 1.08 + rand() * 0.14
  let d = ''
  for (let k = 0; k <= 46; k++) {
    const a = tilt + (k / 40) * Math.PI * 2
    const r = size * (0.96 + k * 0.0032 + Math.sin(a * 2 + tilt) * 0.03 + (rand() - 0.5) * 0.02)
    d += `${k ? 'L' : 'M'}${(Math.cos(a) * r * wide).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`
  }
  return <path className={s.pencil} d={d} pathLength="1" />
}

// from one point to another, a little bowed, with an open head
export function Arrow({ x0, y0, x1, y1, bow = 0.18, className = s.pencil }) {
  const dx = x1 - x0
  const dy = y1 - y0
  const cx = (x0 + x1) / 2 - dy * bow
  const cy = (y0 + y1) / 2 + dx * bow
  const a = Math.atan2(y1 - cy, x1 - cx)
  const head = (t) => `${(x1 - Math.cos(a + t) * 9).toFixed(1)} ${(y1 - Math.sin(a + t) * 9).toFixed(1)}`
  return <path className={className} d={`M${x0} ${y0}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x1} ${y1}M${head(0.5)}L${x1} ${y1}L${head(-0.45)}`} pathLength="1" />
}
