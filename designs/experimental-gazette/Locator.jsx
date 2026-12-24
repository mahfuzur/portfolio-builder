// The whole sheet at a glance: a small one in the corner, and a large one with a list of
// everything on it. Pressing or dragging on either travels there.
import { useRef } from 'react'
import s from './gazette.module.css'

export function Chart({ plan, order, onAim, className, wide }) {
  const box = useRef(null)
  const aim = (e, jump) => {
    const r = box.current.getBoundingClientRect()
    onAim((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, jump)
  }
  const pct = (v, all) => `${(v / all) * 100}%`
  return (
    <div
      ref={box}
      className={`${s.chart} ${className || ''}`}
      style={wide ? { aspectRatio: `${plan.W} / ${plan.H}` } : { aspectRatio: `${plan.W} / ${plan.H}`, width: `min(var(--chart), ${(plan.W / plan.H).toFixed(3)} * var(--chart-tall))` }}
      aria-hidden="true"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        aim(e)
      }}
      onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && aim(e, true)}
    >
      {order.map((p) => {
        const r = plan.place[p.id]
        return r && <i key={p.id} data-chart={p.id} data-slab={p.slab} style={{ left: pct(r.x, plan.W), top: pct(r.y, plan.H), width: pct(r.w, plan.W), height: pct(r.h, plan.H) }} />
      })}
      <b data-frame="1" />
    </div>
  )
}
