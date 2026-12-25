// Puts ornament from ornament.js on the page. Every piece carries the moment it starts to grow (--d) and, for a
// stem, how long it takes (--l); the stylesheet does the growing.
import { memo } from 'react'
import s from './ornament.module.css'

const Engraving = memo(function Engraving({ parts }) {
  const stems = parts.filter((p) => p.k === 'stem')
  return (
    <>
      {parts.map((p, i) =>
        p.k === 'pair' ? (
          <g key={`p${i}`}>
            <Engraving parts={p.parts} />
            {/* the same flourish, laid over the diagonal */}
            <g transform="matrix(0 1 1 0 0 0)">
              <Engraving parts={p.parts} />
            </g>
          </g>
        ) : null
      )}
      {parts.map((p, i) => (p.k === 'hair' ? <path key={`h${i}`} className={s.hair} d={p.d} pathLength="1" style={{ '--d': p.t, '--l': p.l }} /> : null))}
      {stems.map((p, i) => (
        <path key={`s${i}`} className={s.stem} d={p.d} pathLength="1" strokeWidth={p.w} style={{ '--d': p.t, '--l': p.l }} />
      ))}
      {/* the light down the middle goes on after all the ink, so stems join where they meet */}
      {stems.map((p, i) => (
        <path key={`c${i}`} className={s.core} d={p.d} pathLength="1" strokeWidth={Math.max(0.8, p.w - 2.1)} style={{ '--d': p.t, '--l': p.l }} />
      ))}
      {parts.map((p, i) =>
        p.k === 'leaf' || p.k === 'bloom' || p.k === 'boss' ? (
          <g key={`l${i}`} transform={`translate(${p.x} ${p.y}) rotate(${p.a})`}>
            <path className={s[p.k]} d={p.d} style={{ '--d': p.t }} />
          </g>
        ) : null
      )}
    </>
  )
})

export default Engraving

// A drawing and its mirror image.
export function Mirrored({ parts }) {
  return (
    <>
      <Engraving parts={parts} />
      <g transform="scale(-1 1)">
        <Engraving parts={parts} />
      </g>
    </>
  )
}
