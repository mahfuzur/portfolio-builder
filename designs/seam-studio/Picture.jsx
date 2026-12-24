import { useId } from 'react'
import s from './seam.module.css'

// One drawing, stacked in its two states. The number --cut on any parent says
// how far the seam has come: left of it the built copy shows, right of it the
// draft. Just ahead of the seam the draft is laid over itself twice more with a
// heavier pen, so a line swells before it becomes a fill.
// Without scripts --cut is never set and the built copy shows whole.

const set = ([x, y]) => `translate(${Math.round(x)} ${Math.round(y)}) scale(1.2)`

const Built = ({ parts }) =>
  parts.map((p, i) => {
    if (p.move) return <g key={i} transform={set(p.move)}><Built parts={p.parts} /></g>
    if (p.shadow) return <path key={i} d={p.shadow} className={s.shadow} />
    if (p.floor) return <path key={i} d={p.floor} className={s.floor} />
    if (p.dim) return null
    return (
      <g key={i} data-t={p.tone}>
        {p.side && <path d={p.side} className={s.side} />}
        <path d={p.body || p.front} />
      </g>
    )
  })

const Draft = ({ parts }) =>
  parts.map((p, i) => {
    if (p.move) return <g key={i} transform={set(p.move)}><Draft parts={p.parts} /></g>
    if (p.shadow) return null
    if (p.floor) return <path key={i} d={p.floor} className={s.dim} />
    if (p.dim) return <path key={i} d={p.dim} className={p.dash ? s.axis : s.dim} />
    return (
      <g key={i}>
        {p.side && <path d={p.side} className={s.paper} />}
        {p.lines && <path d={p.lines} className={s.line} />}
        <path d={p.front + p.marks} className={s.face} />
      </g>
    )
  })

export default function Picture({ parts, view, swell = false, fit }) {
  const id = useId()
  const box = { viewBox: view, preserveAspectRatio: fit }
  return (
    <>
      <svg {...box} className={s.draft} aria-hidden="true">
        <g id={swell ? id : undefined}>
          <Draft parts={parts} />
        </g>
      </svg>
      {swell && (
        <>
          <svg {...box} className={s.swell1} aria-hidden="true">
            <use href={`#${id}`} />
          </svg>
          <svg {...box} className={s.swell2} aria-hidden="true">
            <use href={`#${id}`} />
          </svg>
        </>
      )}
      <svg {...box} className={s.built} aria-hidden="true">
        <Built parts={parts} />
      </svg>
    </>
  )
}
