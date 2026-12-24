import { useRef } from 'react'
import Sketch from './Sketch'
import { underline } from './scenes'
import s from './sketchbook.module.css'

export const Out = ({ href, children, ...rest }) => (
  <a href={href} {...(/^mailto:/.test(href) ? {} : { target: '_blank', rel: 'noreferrer' })} {...rest}>
    {children}
  </a>
)

export function Title({ children, seed, ...rest }) {
  return (
    <div className={s.title}>
      <h2 {...rest}>{children}</h2>
      <Sketch draw={underline} w={300} h={18} seed={seed} stretch className={s.underline} time={0.7} />
    </div>
  )
}

export const Tape = ({ className }) => <span className={`${s.tape} ${className}`} aria-hidden="true" />

// A note you can pick up and put somewhere else on the page.
export function Sticky({ children, className = '', tone = 'yellow' }) {
  const ref = useRef(null)
  const g = useRef(null)
  const pos = useRef([0, 0])

  const down = (e) => {
    if (e.button || e.pointerType === 'touch' || e.target.closest('a')) return
    const el = ref.current
    const page = el.closest('[data-page]')
    const a = el.getBoundingClientRect()
    const b = page.getBoundingClientRect()
    const k = b.width / page.offsetWidth
    const [x, y] = pos.current
    g.current = {
      x: e.clientX,
      y: e.clientY,
      k,
      from: [x, y],
      min: [x + (b.left - a.left) / k + 4, y + (b.top - a.top) / k + 4],
      max: [x + (b.right - a.right) / k - 4, y + (b.bottom - a.bottom) / k - 4],
      last: e.clientX,
    }
    el.setPointerCapture(e.pointerId)
    el.dataset.held = ''
  }
  const move = (e) => {
    const d = g.current
    if (!d) return
    const x = Math.min(d.max[0], Math.max(d.min[0], d.from[0] + (e.clientX - d.x) / d.k))
    const y = Math.min(d.max[1], Math.max(d.min[1], d.from[1] + (e.clientY - d.y) / d.k))
    const swing = Math.max(-9, Math.min(9, (e.clientX - d.last) * 0.9))
    d.last = e.clientX
    pos.current = [x, y]
    const st = ref.current.style
    st.setProperty('--x', `${x}px`)
    st.setProperty('--y', `${y}px`)
    st.setProperty('--swing', `${swing}deg`)
  }
  const up = () => {
    if (!g.current) return
    g.current = null
    delete ref.current.dataset.held
    ref.current.style.setProperty('--swing', '0deg')
  }
  return (
    <div ref={ref} className={`${s.sticky} ${className}`} data-tone={tone} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className={s.stickyFace}>{children}</div>
    </div>
  )
}
