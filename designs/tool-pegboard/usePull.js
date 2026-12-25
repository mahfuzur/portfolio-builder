// Something that is drawn out by hand: the drawer and the tool rolls. Drag the grip down and it follows;
// let go past a third of the way and it opens. A press or Enter does the same.
import { useRef, useState } from 'react'

export function usePull(start = false) {
  const [open, setOpen] = useState(start)
  const [part, setPart] = useState(null) // how far out, 0 to 1, while it is in the hand
  const inner = useRef(null)
  const drag = useRef(null)
  const moved = useRef(false)

  const down = (e) => {
    if (e.button !== 0) return
    drag.current = { y: e.clientY, tall: Math.max(60, inner.current?.scrollHeight || 60), from: open ? 1 : 0, at: open ? 1 : 0, on: false }
    moved.current = false
  }
  const move = (e) => {
    const d = drag.current
    if (!d) return
    const dy = e.clientY - d.y
    if (!d.on && Math.abs(dy) < 5) return
    if (!d.on) {
      d.on = moved.current = true
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    d.at = Math.min(1, Math.max(0, d.from + dy / d.tall))
    setPart(d.at)
  }
  const up = () => {
    const d = drag.current
    drag.current = null
    if (!d?.on) return
    setPart(null)
    setOpen(d.from ? d.at > 0.67 : d.at > 0.33)
  }
  const click = () => {
    if (moved.current) moved.current = false
    else setOpen((o) => !o)
  }
  return {
    open,
    setOpen,
    inner,
    grip: { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onClick: click, 'aria-expanded': open },
    // for the element that holds what is drawn out
    state: { 'data-open': open || part > 0 ? '' : undefined, 'data-pulling': part === null ? undefined : '', style: { gridTemplateRows: `${part ?? (open ? 1 : 0)}fr` } },
  }
}
