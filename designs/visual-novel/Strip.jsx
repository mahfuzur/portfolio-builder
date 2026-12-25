// The painted slab behind the box, the name tag, the questions and the buttons: one swipe of a flat brush.
import { useMemo } from 'react'
import { strip } from './gouache'
import s from './novel.module.css'

export default function Strip({ w = 460, h = 50, seed = 1, ...edge }) {
  const { rag, wave, hair } = edge
  const d = useMemo(() => strip(w, h, seed, { rag, wave, hair }), [w, h, seed, rag, wave, hair])
  return (
    <svg className={s.strip} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  )
}
