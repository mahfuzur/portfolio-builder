// The drawings as elements. Every one is decoration: screen readers never hear of it.
import { useId } from 'react'
import { SHEET, TOOLS } from './tools'
import { PIECES } from './pieces'
import s from './board.module.css'

const VIEW = `0 0 ${SHEET.w} ${SHEET.h}`
const parts = (list) => list.map(([tone, d], i) => <path key={i} className={s[tone]} fillRule="evenodd" d={d} />)

export function Tool({ name }) {
  const t = TOOLS[name]
  return (
    <svg viewBox={VIEW} aria-hidden="true">
      {parts(t.parts)}
      <path className={s.shine} d={t.shine} />
    </svg>
  )
}

export const Shadow = ({ name }) => (
  <svg viewBox={VIEW} className={s.shadow} data-shadow="" aria-hidden="true">
    <path d={TOOLS[name].outline} />
  </svg>
)

// the ring of white paint: a wide stroke round the silhouette with a slightly narrower one cut out of it
export function Outline({ name }) {
  const id = `tp${useId().replace(/[^a-z0-9]/gi, '')}`
  const d = TOOLS[name].outline
  const area = { x: -20, y: -20, width: SHEET.w + 40, height: SHEET.h + 40 }
  return (
    <svg viewBox={VIEW} className={s.outline} aria-hidden="true">
      <mask id={id} maskUnits="userSpaceOnUse" {...area}>
        <path d={d} fill="#fff" stroke="#fff" strokeWidth="15" strokeLinejoin="round" />
        <path d={d} fill="#000" stroke="#000" strokeWidth="8.6" strokeLinejoin="round" />
      </mask>
      <rect {...area} mask={`url(#${id})`} />
    </svg>
  )
}

export const Piece = ({ name }) => (
  <svg viewBox="0 0 120 120" aria-hidden="true">
    {parts(PIECES[name])}
  </svg>
)
