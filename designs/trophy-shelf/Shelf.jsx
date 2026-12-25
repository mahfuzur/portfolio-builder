import { useEffect, useRef, useState } from 'react'
import Medallion from './Medallion'
import { FULL } from './model'
import s from './trophy.module.css'

// Calls `seen` once the element has stood in view for a moment
export function useSeen(ref, wait, seen, key) {
  const call = useRef(seen)
  useEffect(() => {
    call.current = seen
  })
  useEffect(() => {
    const el = ref.current
    if (!el || !key) return
    let timer
    const eye = new IntersectionObserver(
      ([x]) => {
        clearTimeout(timer)
        if (x.isIntersecting) timer = setTimeout(() => call.current(), wait)
      },
      { threshold: 0, rootMargin: '0px 0px -90px 0px' }
    )
    eye.observe(el)
    return () => {
      clearTimeout(timer)
      eye.disconnect()
    }
  }, [ref, wait, key])
}

// One entry's medallions on their boards, twelve at first. Without scripts they all stand there.
// `state` says how each one stands: lit, dim or dull.
export function Shelf({ medals, state, label, innerRef }) {
  const [all, setAll] = useState(false)
  const more = useRef(null)
  useEffect(() => {
    if (all) more.current?.focus({ preventScroll: true })
  }, [all])
  return (
    <ul role="list" className={s.shelf} data-few={medals.length < 3 || undefined} aria-label={label} ref={innerRef}>
      {medals.map((m, k) => (
        <li key={m.id} data-past={(!all && k >= FULL) || undefined} data-state={state(m)} style={{ '--k': k % FULL }} ref={all && k === FULL ? more : undefined} tabIndex={all && k === FULL ? -1 : undefined}>
          <span className={s.niche} aria-hidden="true">
            <Medallion relief={m.relief} />
          </span>
          <p>{m.text}</p>
        </li>
      ))}
      {!all && medals.length > FULL && (
        <li className={s.last} data-state="dull" style={{ '--k': FULL }}>
          <button type="button" className={s.more} onClick={() => setAll(true)}>
            <span className={s.niche}>
              <span className={s.blank}>and more</span>
            </span>
            <span className={s.moreText}>Show the other {medals.length - FULL}</span>
          </button>
        </li>
      )}
    </ul>
  )
}
