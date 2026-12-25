// The year range in the filter bar: two handles over a small count of entries per year.
import { useRef } from 'react'
import { fraction, useBrush } from './brush'
import { Roll } from './parts'
import s from './panel.module.css'

export default function Range({ axis, range, onRange, perYear, rtl }) {
  const [lo, hi] = range || [axis.a, axis.b]
  const track = useRef(null)
  const held = useRef(null)
  const brush = useBrush({ axis, rtl, range, onRange })
  const most = Math.max(1, ...perYear.map((y) => y.of))

  const move = (end, year) => {
    if (end === 'lo') onRange([Math.min(hi, Math.max(axis.a, year)), hi])
    else onRange([lo, Math.max(lo, Math.min(axis.b, year))])
  }
  const onKey = (end) => (e) => {
    const at = end === 'lo' ? lo : hi
    const later = rtl ? 'ArrowLeft' : 'ArrowRight'
    const earlier = rtl ? 'ArrowRight' : 'ArrowLeft'
    const to = { [later]: at + 1, ArrowUp: at + 1, [earlier]: at - 1, ArrowDown: at - 1, PageUp: at + 5, PageDown: at - 5, Home: axis.a, End: axis.b }[e.key]
    if (to === undefined) return
    e.preventDefault()
    move(end, to)
  }
  const handle = (end) => ({
    onPointerDown(e) {
      if (e.button) return
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
      held.current = end
    },
    onPointerMove(e) {
      if (held.current !== end) return
      const edge = axis.a + Math.round(fraction(e, track.current, rtl) * axis.n)
      move(end, end === 'lo' ? edge : edge - 1)
    },
    onPointerUp: () => (held.current = null),
    onPointerCancel: () => (held.current = null),
    onKeyDown: onKey(end),
  })

  return (
    <div className={s.range} role="group" aria-label="Years">
      <p className={s.rangeYears}>
        <Roll value={lo} places={4} />
        <span className={s.dash}>{lo === hi ? '' : '–'}</span>
        <span className={lo === hi ? s.same : ''} aria-hidden={lo === hi || undefined}>
          <Roll value={hi} places={4} />
        </span>
      </p>
      <div className={s.track} ref={track} {...brush}>
        <svg className={s.spark} width="100%" height="100%" aria-hidden="true">
          {perYear.map(({ year, n, of }) => {
            // a scale of two or three years keeps its columns narrow
            const w = Math.min(100 / axis.n * 0.76, 8)
            const x = axis.at(year + 0.5) - w / 2
            const tall = (k) => (k / most) * 100
            return (
              <g key={year} className={year >= lo && year <= hi ? s.inside : ''}>
                <rect className={s.ghost} x={`${x}%`} width={`${w}%`} y={`${100 - tall(of)}%`} height={`${tall(of)}%`} />
                <rect className={s.level} x={`${x}%`} width={`${w}%`} y={`${100 - tall(n)}%`} height={`${tall(n)}%`} />
              </g>
            )
          })}
        </svg>
        <span className={s.rail} aria-hidden="true">
          <span style={{ insetInlineStart: `${axis.at(lo)}%`, insetInlineEnd: `${100 - axis.at(hi + 1)}%` }} />
        </span>
        <button
          type="button"
          role="slider"
          className={`${s.handle} ${s.lo}`}
          style={{ insetInlineStart: `${axis.at(lo)}%` }}
          aria-label="First year"
          aria-valuemin={axis.a}
          aria-valuemax={hi}
          aria-valuenow={lo}
          {...handle('lo')}
        />
        <button
          type="button"
          role="slider"
          className={`${s.handle} ${s.hi}`}
          style={{ insetInlineStart: `${axis.at(hi + 1)}%` }}
          aria-label="Last year"
          aria-valuemin={lo}
          aria-valuemax={axis.b}
          aria-valuenow={hi}
          {...handle('hi')}
        />
      </div>
    </div>
  )
}
