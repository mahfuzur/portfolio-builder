// One plate: a title band that is a button, and the sheet it opens. Opening it measures the finished plate, draws
// the border for that size, and lets the border grow while the sheet lengthens.
import { memo, useCallback, useEffect, useRef, useState } from 'react'
import Frame, { headroom } from './Frame'
import { Bud, Rule } from './pieces'
import s from './victorian.module.css'

const GROWN = 1700 // when the last rule has been drawn
const GONE = 620 // when a closing plate can drop its border

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default memo(function Plate({ id, name, title, number, seed, open, live, onToggle, children }) {
  const plate = useRef(null)
  const head = useRef(null)
  const inner = useRef(null)
  const button = useRef(null)
  const [box, setBox] = useState(null) // the size the border is drawn for; null when there is none
  const [grown, setGrown] = useState(false)

  const measure = useCallback(() => {
    if (!plate.current) return
    const w = plate.current.clientWidth
    const h = Math.round(headroom(w) + head.current.offsetHeight + inner.current.offsetHeight)
    setBox((b) => (b && b.w === w && b.h === h ? b : { w, h }))
  }, [])

  useEffect(() => {
    if (!live) return
    if (!open) {
      setGrown(false)
      const t = setTimeout(() => setBox(null), calm() ? 0 : GONE)
      return () => clearTimeout(t)
    }
    // the ungrown border has to be on the page for a moment before it can start to grow
    let a = requestAnimationFrame(() => {
      measure()
      a = requestAnimationFrame(() => {
        a = requestAnimationFrame(() => setGrown(true))
      })
    })
    // a new width or a late font changes the size; the border is then redrawn full grown, not grown again
    let seen = false
    const watch = new ResizeObserver(() => {
      if (seen) measure()
      seen = true
    })
    watch.observe(inner.current)
    const t = setTimeout(measure, GROWN)
    return () => {
      cancelAnimationFrame(a)
      clearTimeout(t)
      watch.disconnect()
    }
  }, [open, live, measure])

  // closed from its foot, a long plate would leave the reader far down the page
  const closeFromFoot = () => {
    onToggle(name)
    button.current.focus({ preventScroll: true })
    if (plate.current.getBoundingClientRect().top < 0) plate.current.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' })
  }

  return (
    <section ref={plate} id={id} className={s.plate} data-open={open ? '' : undefined} aria-labelledby={`${id}-title`}>
      <h2 className={s.heading}>
        <button ref={button} type="button" className={s.band} aria-expanded={open} aria-controls={`${id}-sheet`} onClick={() => live && onToggle(name)}>
          <span ref={head} className={s.head}>
            <span className={s.number}>
              Plate <b>{number}</b>
              <span className={s.sr}>. </span>
            </span>
            <span className={s.plateTitle} id={`${id}-title`}>
              {title}
            </span>
            <Bud seed={seed} className={s.bud} />
            <Bud seed={seed} className={`${s.bud} ${s.budEnd}`} />
            <Rule seed={seed} className={s.headRule} />
          </span>
        </button>
      </h2>
      <div className={s.sheet} id={`${id}-sheet`}>
        <div className={s.clip}>
          <div ref={inner} className={s.inner}>
            {children}
            {live && (
              <button type="button" className={s.close} onClick={closeFromFoot}>
                Close this plate
              </button>
            )}
          </div>
        </div>
      </div>
      {live && box && <Frame w={box.w} h={box.h} seed={seed} grown={grown} />}
    </section>
  )
})
