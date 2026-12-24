import { useEffect, useRef } from 'react'
import s from './seam.module.css'

const HOT = 'a, button, [role="slider"], [data-hot]'

// The pointer is a marble. It sits exactly where the pointer is, and swells into
// a ring over anything that can be used. Only for a mouse, and not with reduced motion.
export default function Marble({ root }) {
  const el = useRef(null)
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const host = root.current
    const me = el.current
    let x = -99
    let y = -99
    const over = (t) => me.toggleAttribute('data-hot', Boolean(t?.closest?.(HOT)))
    const move = (e) => {
      if (e.pointerType !== 'mouse') return
      x = e.clientX
      y = e.clientY
      host.setAttribute('data-marble', '')
      me.style.transform = `translate3d(${x}px, ${y}px, 0)`
      me.setAttribute('data-on', '')
      over(e.target)
    }
    const scroll = () => me.hasAttribute('data-on') && over(document.elementFromPoint(x, y))
    const out = () => me.removeAttribute('data-on')
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('scroll', scroll, { passive: true })
    document.documentElement.addEventListener('pointerleave', out)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('scroll', scroll)
      document.documentElement.removeEventListener('pointerleave', out)
      host.removeAttribute('data-marble')
    }
  }, [root])
  return (
    <div ref={el} className={s.cursor} aria-hidden="true">
      <i />
    </div>
  )
}
