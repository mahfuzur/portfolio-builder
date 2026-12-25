// The one instrument on the glass: a small map of the board, a line that says how close the view is, and the way on.
import { forwardRef } from 'react'
import { E } from './plan.js'
import s from './canvas.module.css'

const Dock = forwardRef(function Dock({ plan, view, next, depth, hint, touch, frameRef, markRef, onPage, onTouch }, ref) {
  const b = plan.bounds
  const m = 5 * E
  const words = plan.notes.length ? ['titles', 'cards', 'notes'] : ['titles', 'cards']

  const point = (e) => {
    const svg = e.currentTarget
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    view.current?.centre(p.x, p.y)
  }

  return (
    <div className={s.dock} ref={ref} role="group" aria-label="Moving about the board" onClick={onTouch}>
      {hint && <p className={s.hint}>{touch ? 'Pinch to go closer, drag to move' : 'Scroll to go closer, drag to move'}</p>}
      {/* a shortcut for the pointer; the arrow keys and the buttons do the same */}
      <svg
        className={s.map}
        viewBox={`${b.x - m} ${b.y - m} ${b.w + 2 * m} ${b.h + 2 * m}`}
        aria-hidden="true"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          point(e)
        }}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && point(e)}
      >
        {plan.order.map((id) => {
          const r = plan.zones[id]
          return <rect key={id} x={r.x} y={r.y} width={r.w} height={r.h} rx={2 * E} data-tone={id} className={s.mapZone} />
        })}
        <rect x={plan.zones.me.x} y={plan.zones.me.y + plan.zones.me.h * 0.12} width={plan.zones.me.w * 0.8} height={plan.zones.me.h * 0.5} className={s.mapMe} />
        <rect ref={frameRef} className={s.frame} />
      </svg>
      <div className={s.depth}>
        <button type="button" className={s.step} onClick={() => view.current?.zoom(1 / 1.6)} aria-label="Further away">
          <span aria-hidden="true">−</span>
        </button>
        <div className={s.line} ref={markRef} data-count={words.length}>
          {words.map((w) => (
            <button key={w} type="button" aria-pressed={depth === w} aria-label={`Read the ${w}`} onClick={() => view.current?.toDepth(w)}>
              {w}
            </button>
          ))}
          <i aria-hidden="true" />
        </div>
        <button type="button" className={s.step} onClick={() => view.current?.zoom(1.6)} aria-label="Closer">
          <span aria-hidden="true">+</span>
        </button>
      </div>
      <button type="button" className={s.next} onClick={() => view.current?.next()}>
        {next}
      </button>
      <button type="button" className={s.page} onClick={onPage}>
        As a page
      </button>
    </div>
  )
})

export default Dock
