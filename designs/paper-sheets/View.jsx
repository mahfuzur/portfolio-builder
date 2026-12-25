// An opened sheet: the whole view, grown from a piece of paper and going back to it.
import { useEffect, useId, useLayoutEffect, useRef } from 'react'
import * as morph from './morph'
import s from './paper-sheets.module.css'

const TABBABLE = 'a[href], button:not([disabled]), [tabindex="0"]'
export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function View({ title, tone, band, inner, from, touch, rtl, closing, covered, onBack, onClosed, children }) {
  const lift = useRef(null)
  const paper = useRef(null)
  const print = useRef(null)
  const stop = useRef(null)
  const heading = useId()

  const parts = () => ({
    lift: lift.current,
    paper: paper.current,
    print: print.current,
    rest: (target) => [...paper.current.querySelectorAll('[data-rest]')].filter((el) => el !== target),
  })

  useLayoutEffect(() => {
    const origin = from()
    if (origin) stop.current = morph.open(origin, parts(), { touch, rtl, calm: calm() })
    paper.current.focus({ preventScroll: true })
    return () => stop.current?.()
    // opens once, from where it was touched
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useLayoutEffect(() => {
    if (!closing) return
    const origin = from()
    if (!origin) return onClosed()
    const end = morph.close(origin, { ...parts(), stop: stop.current }, { rtl, calm: calm() }, onClosed)
    return end
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closing])

  // Escape and Tab stay with the sheet on top
  useEffect(() => {
    if (covered || closing) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onBack()
      } else if (e.key === 'Tab') {
        const all = [...paper.current.querySelectorAll(TABBABLE)].filter((el) => el.offsetParent !== null)
        if (!all.length) return
        const at = document.activeElement
        const inside = paper.current.contains(at) && at !== paper.current
        const last = all[all.length - 1]
        if (e.shiftKey ? !inside || at === all[0] : !inside || at === last) {
          e.preventDefault()
          ;(e.shiftKey ? last : all[0]).focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [covered, closing, onBack])

  return (
    <div ref={lift} className={s.lift} style={{ ...tone, ...band }}>
      <div
        ref={paper}
        className={inner ? `${s.view} ${s.inner}` : s.view}
        role="dialog"
        aria-modal="true"
        aria-labelledby={heading}
        tabIndex={-1}
        inert={covered || closing}
      >
        <div ref={print} className={s.print} aria-hidden="true" inert />
        <button type="button" className={s.back} data-rest onClick={onBack} aria-label="Put this sheet back">
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path d="M20 12H5m6.5-7L4.5 12l7 7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className={band ? `${s.bar} ${s.banded}` : s.bar}>
          {band && <div className={s.band} data-band />}
          <h2 id={heading} className={s.title} data-target="title" data-rest dir="auto">
            {title}
          </h2>
        </div>
        {children}
      </div>
    </div>
  )
}
