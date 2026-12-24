import { clamp } from './hooks'
import s from './seam.module.css'

// The seam: a hairline over a picture, with a round handle that is a slider.
// The picture that owns it moves it, by calling placeSeam as its own value changes.
export function Seam({ line, label, onDrag, onStep, rtl }) {
  const step = (e) => {
    const right = rtl ? -0.05 : 0.05
    const by = { ArrowRight: right, ArrowLeft: -right, ArrowUp: 0.05, ArrowDown: -0.05, PageUp: 0.2, PageDown: -0.2, Home: -1, End: 1 }[e.key]
    if (!by) return
    e.preventDefault()
    onStep(by)
  }
  return (
    <div ref={line} className={s.seam}>
      <button
        type="button"
        role="slider"
        className={s.handle}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={100}
        onKeyDown={step}
        {...onDrag}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" />
        </svg>
      </button>
    </div>
  )
}

// px is where the line stands on a picture `wide` pixels across. At either end the
// handle stays inside the picture, so it can always be taken hold of again.
export function placeSeam(line, value, px, wide) {
  line.style.transform = `translate3d(${px}px, 0, 0)`
  const now = Math.round(value * 100)
  const knob = line.firstElementChild
  knob.style.left = `${clamp(px, 28, wide - 28) - px - 23}px`
  if (knob.getAttribute('aria-valuenow') !== String(now)) {
    knob.setAttribute('aria-valuenow', now)
    knob.setAttribute('aria-valuetext', `${now}%`)
  }
}

// Pointer handlers for dragging across `stage`. set(value 0..1) is called while dragging.
export function dragOn(stage, rtl, set, state) {
  const at = (e) => {
    const r = stage.current.getBoundingClientRect()
    return clamp((rtl ? r.right - e.clientX : e.clientX - r.left) / r.width)
  }
  return {
    onPointerDown(e) {
      if (e.button) return
      e.stopPropagation()
      e.currentTarget.setPointerCapture(e.pointerId)
      state.current.drag = true
      // Taking the handle does not make the seam jump; pressing the picture brings the seam there.
      // A finger on the picture may only be scrolling the page, so it has to move sideways first.
      const picture = e.currentTarget === stage.current
      state.current.wait = picture && e.pointerType !== 'mouse' ? e.clientX : null
      if (picture && e.pointerType === 'mouse') set(at(e))
    },
    onPointerMove(e) {
      const c = state.current
      if (!c.drag) return
      if (c.wait !== null && Math.abs(e.clientX - c.wait) < 8) return
      c.wait = null
      set(at(e))
    },
    onPointerUp() {
      state.current.drag = false
    },
    onPointerCancel() {
      state.current.drag = false
    },
  }
}

// seam steps land on whole fives, as the slider promises
export const stepped = (value, by) => clamp(Math.round((value + by) * 20) / 20)
