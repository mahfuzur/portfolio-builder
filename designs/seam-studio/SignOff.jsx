import { useMemo, useRef, useState } from 'react'
import { prefersReduced, useIsoLayoutEffect, useLoop } from './hooks'
import { stack } from './model'
import { Seam, dragOn, placeSeam, stepped } from './Seam'
import s from './seam.module.css'

// The full-width sign-off: the name is an outline ahead of the seam and solid behind it.
export default function SignOff({ m }) {
  const rtl = m.direction === 'rtl'
  const stage = useRef(null)
  const line = useRef(null)
  const q = useRef({ seam: 0, goal: 0, drag: false, w: 0 })
  const [ready, setReady] = useState(false)
  const name = useMemo(() => stack(m.name, 9), [m.name])

  const paint = () => {
    const c = q.current
    placeSeam(line.current, c.seam, (rtl ? 1 - c.seam : c.seam) * c.w, c.w)
    stage.current.style.setProperty('--cut', `${(c.seam * c.w).toFixed(1)}px`)
  }
  useIsoLayoutEffect(() => {
    const c = q.current
    if (prefersReduced()) c.seam = c.goal = 0.5
    const size = () => {
      c.w = stage.current.clientWidth
      paint()
    }
    // the size worked out from the letters is a safe guess; once the typeface is here, fill the line exactly
    const fit = () => {
      const p = stage.current?.firstElementChild
      if (!p) return
      const wide = Math.max(...[...p.children].map((l) => l.getBoundingClientRect().width)) / parseFloat(getComputedStyle(p).fontSize)
      if (wide > 0) stage.current.parentElement.style.setProperty('--em', (wide * 0.98).toFixed(3))
    }
    size()
    document.fonts?.ready.then(fit)
    setReady(true)
    const ro = new ResizeObserver(size)
    ro.observe(stage.current)
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        if (c.goal === 0) c.goal = m.seam
        io.disconnect()
      },
      { threshold: 0.5 }
    )
    io.observe(stage.current)
    return () => {
      ro.disconnect()
      io.disconnect()
    }
  }, [])
  useLoop(stage, (dt) => {
    const c = q.current
    if (c.seam === c.goal) return
    c.seam += (c.goal - c.seam) * (1 - Math.exp(-dt * (c.drag ? 30 : 4)))
    if (Math.abs(c.goal - c.seam) < 0.0008) c.seam = c.goal
    paint()
  })
  const go = (v) => (q.current.goal = v)
  const drag = dragOn(stage, rtl, go, q)
  const lines = name.lines.map((l, i) => <span key={i}>{l}</span>)

  return (
    <div className={s.sign} style={{ '--em': name.width }}>
      <div ref={stage} className={s.signStage} data-ready={ready || undefined} {...drag}>
        <p className={s.signLine} aria-hidden="true">
          {lines}
        </p>
        <p className={s.signFill} aria-hidden="true">
          {lines}
        </p>
        <Seam line={line} label={m.words.seam} rtl={rtl} onDrag={drag} onStep={(by) => go(stepped(q.current.goal, by))} />
      </div>
    </div>
  )
}
