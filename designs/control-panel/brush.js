// Dragging across years: the same gesture on the range in the filter bar and on the axis of the timeline.
import { useRef } from 'react'

const SLOP = 5 // a pointer that moves less than this has pressed one year, not swept over several

// Where the pointer is on the scale, as a fraction from the first year to the last
export function fraction(e, box, rtl) {
  const r = box.getBoundingClientRect()
  const f = r.width ? (e.clientX - r.left) / r.width : 0
  return Math.min(1, Math.max(0, rtl ? 1 - f : f))
}

export function useBrush({ axis, rtl, range, onRange }) {
  const drag = useRef(null)
  const yearAt = (e, box) => Math.min(axis.b, axis.a + Math.floor(fraction(e, box, rtl) * axis.n))
  const stop = (e) => {
    const d = drag.current
    drag.current = null
    if (!d || d.id !== e.pointerId) return null
    return d
  }
  return {
    onPointerDown(e) {
      if (e.button || drag.current) return
      e.currentTarget.setPointerCapture(e.pointerId)
      const year = yearAt(e, e.currentTarget)
      // a press inside a chosen stretch picks the stretch up and carries it along
      const carry = range && range[1] > range[0] && year >= range[0] && year <= range[1] ? range : null
      drag.current = { id: e.pointerId, x: e.clientX, year, carry, moved: false }
    },
    onPointerMove(e) {
      const d = drag.current
      if (!d || d.id !== e.pointerId) return
      if (!d.moved && Math.abs(e.clientX - d.x) < SLOP) return
      d.moved = true
      const year = yearAt(e, e.currentTarget)
      if (d.carry) {
        const by = Math.min(axis.b - d.carry[1], Math.max(axis.a - d.carry[0], year - d.year))
        onRange([d.carry[0] + by, d.carry[1] + by])
      } else onRange([Math.min(d.year, year), Math.max(d.year, year)])
    },
    onPointerUp(e) {
      const d = stop(e)
      if (!d || d.moved) return
      const alone = range && range[0] === d.year && range[1] === d.year
      onRange(alone ? null : [d.year, d.year])
    },
    onPointerCancel: stop,
  }
}
