// The whole wall as a thin strip: press it, drag along it, or use the arrow keys. On a phone, where the wall runs down,
// the strip shows it lying on its side.
import { forwardRef, useImperativeHandle, useRef } from 'react'
import s from './wall.module.css'

const TONE = { about: 'pink', experience: 'teal', projects: 'pink', skills: 'yellow', education: 'teal', contact: 'yellow' }

export default forwardRef(function Map({ m, plan, view, done, colors, onGo, onPan, at }, ref) {
  const svg = useRef(null)
  const frame = useRef(null)
  const down = plan.mode === 'phone'
  const [W, H] = down ? [plan.h, plan.w] : [plan.w, plan.h]
  const box = (b) => (down ? { x: b.y, y: b.x, width: b.h, height: b.w } : { x: b.x, y: b.y, width: b.w, height: b.h })

  const now = useRef(view)
  now.current = view
  const set = (x, y) => {
    const b = box({ x, y, w: now.current.w, h: now.current.h })
    for (const k in b) frame.current?.setAttribute(k, b[k])
    svg.current?.setAttribute('aria-valuenow', Math.round((100 * b.x) / Math.max(1, W - b.width)))
  }
  useImperativeHandle(ref, () => ({ set }))

  const press = (e) => {
    const start = e.type === 'pointerdown'
    if (start) e.currentTarget.setPointerCapture(e.pointerId)
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const r = svg.current.getBoundingClientRect()
    const u = ((e.clientX - r.left) / r.width) * W
    const v = ((e.clientY - r.top) / r.height) * H
    const [x, y] = down ? [v, u] : [u, v]
    const to = [x - view.w / 2, y - view.h / 2]
    if (start) onGo(...to, 380)
    else onPan(to[0] - at.current.x, to[1] - at.current.y)
  }
  const key = (e) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!by) return
    e.preventDefault()
    e.stopPropagation()
    if (down) onGo(at.current.x, at.current.y + by * view.h * 0.5, 260)
    else onGo(at.current.x + by * view.w * 0.4, at.current.y, 260)
  }

  return (
    <svg ref={svg} className={s.map} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" tabIndex={0} role="slider" aria-label="Map of the wall" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} onPointerDown={press} onPointerMove={press} onKeyDown={key}>
      <rect width={W} height={H} fill={colors.damp} />
      {m.sections.map((x) => (
        <rect key={x.id} {...box(plan.pieces[x.id])} rx={60} fill={colors[TONE[x.id]]} stroke={colors.ink} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      ))}
      {m.items.map((i) => (
        <rect key={i.id} {...box(plan.at[i.id])} fill={i.kind === 'stencil' ? (done.has(i.id) ? colors.ink : '#ecd9a9') : i.kind === 'poster' ? '#fff8e6' : i.kind === 'sticker' ? colors.pink : colors[['pink', 'teal', 'yellow', 'pink'][i.tone]]} />
      ))}
      <rect ref={frame} {...box({ x: at.current.x, y: at.current.y, w: view.w, h: view.h })} fill="#fff" fillOpacity=".28" stroke={colors.ink} strokeWidth="3" vectorEffect="non-scaling-stroke" />
    </svg>
  )
})
