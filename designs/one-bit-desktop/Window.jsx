// One window: striped title bar, close box, a well that scrolls a line at a time, a size box.
import { useCallback, useEffect, useRef } from 'react'
import { useBefore } from './art'
import s from './window.module.css'

export const LINE = 28

// Moves a scroller by whole lines and keeps it on them.
function byLines(el, lines) {
  const most = el.scrollHeight - el.clientHeight
  const to = Math.round(el.scrollTop / LINE + lines) * LINE
  // the last step may be a short one, so that the end is always reached
  el.scrollTop = lines > 0 && to + LINE > most && el.scrollTop + LINE >= most ? most : Math.max(0, Math.min(most, to))
}
const pageOf = (el) => Math.max(1, Math.floor(el.clientHeight / LINE) - 1)

function ScrollBar({ of }) {
  const track = useRef(null)
  const thumb = useRef(null)
  const repeat = useRef(0)

  const draw = useCallback(() => {
    const el = of.current
    const t = track.current
    if (!el || !t) return
    const over = el.scrollHeight - el.clientHeight
    const can = over > 2
    t.parentElement.dataset.still = can ? 'no' : 'yes'
    if (!can) return
    const size = Math.max(24, Math.floor((t.clientHeight * el.clientHeight) / el.scrollHeight / 4) * 4)
    thumb.current.style.height = `${size}px`
    thumb.current.style.top = `${Math.round(((t.clientHeight - size) * el.scrollTop) / over / 2) * 2}px`
  }, [of])

  useEffect(() => {
    const el = of.current
    draw()
    el.addEventListener('scroll', draw, { passive: true })
    const ro = new ResizeObserver(draw)
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    return () => {
      el.removeEventListener('scroll', draw)
      ro.disconnect()
      clearInterval(repeat.current)
    }
  }, [of, draw])

  const hold = (step) => (e) => {
    e.preventDefault()
    byLines(of.current, step)
    clearInterval(repeat.current)
    repeat.current = setInterval(() => byLines(of.current, step), 110)
    const end = () => {
      clearInterval(repeat.current)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
    }
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }
  const onTrack = (e) => {
    e.preventDefault()
    const el = of.current
    const box = thumb.current.getBoundingClientRect()
    if (e.target !== thumb.current) return byLines(el, e.clientY < box.top ? -pageOf(el) : pageOf(el))
    const from = e.clientY
    const start = el.scrollTop
    const room = track.current.clientHeight - box.height
    const move = (ev) => {
      el.scrollTop = Math.round((start + ((ev.clientY - from) / room) * (el.scrollHeight - el.clientHeight)) / LINE) * LINE
    }
    const end = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }
  return (
    <div className={s.scroll} aria-hidden="true">
      <i className={s.up} onPointerDown={hold(-1)} />
      <div ref={track} className={s.track} onPointerDown={onTrack}>
        <i ref={thumb} className={s.thumb} />
      </div>
      <i className={s.down} onPointerDown={hold(1)} />
    </div>
  )
}

export default function Window({ win, title, strip, active, compact, inline, plain, foot, rtl, onFront, onClose, onGrab, onSize, onMeasured, children }) {
  const box = useRef(null)
  const well = useRef(null)

  // a new window is laid out unseen first, so that the outlines know what frame to grow to
  useBefore(() => {
    if (win.phase === 'measure') onMeasured(win.id, box.current)
  }, [win.phase, win.id])

  useEffect(() => {
    if (win.phase === 'open' && win.focus) well.current?.focus({ preventScroll: true })
  }, [win.phase, win.focus])

  useEffect(() => {
    const el = well.current
    let sum = 0
    const wheel = (e) => {
      if (e.ctrlKey || el.scrollHeight <= el.clientHeight + 1) return
      e.preventDefault()
      sum += e.deltaMode === 1 ? e.deltaY * LINE : e.deltaY
      const lines = Math.trunc(sum / LINE)
      if (!lines) return
      sum -= lines * LINE
      byLines(el, lines)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])

  const onKey = (e) => {
    if (e.target !== e.currentTarget || e.metaKey || e.ctrlKey || e.altKey) return
    const el = e.currentTarget
    const step = { ArrowDown: 1, ArrowUp: -1, PageDown: pageOf(el), PageUp: -pageOf(el), ' ': e.shiftKey ? -pageOf(el) : pageOf(el), Home: -1e5, End: 1e5 }[e.key]
    if (!step) return
    e.preventDefault()
    byLines(el, step)
  }

  const style = inline ? {} : compact ? { zIndex: win.z } : { left: win.x, top: win.y, width: win.w, height: win.phase === 'measure' ? 'auto' : win.h, zIndex: win.z }
  return (
    <section
      ref={box}
      className={s.window}
      style={style}
      aria-label={title}
      data-win={win.id}
      data-drop={`win:${win.id}`}
      data-active={active ? '' : undefined}
      data-inline={inline ? '' : undefined}
      data-compact={compact && !inline ? '' : undefined}
      data-phase={win.phase}
      inert={compact && !inline && !active}
      onPointerDownCapture={() => onFront(win.id)}
      onFocusCapture={() => onFront(win.id)}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !e.defaultPrevented) {
          e.stopPropagation()
          onClose(win.id)
        }
      }}
    >
      <div className={s.bar} onPointerDown={(e) => !compact && !e.target.closest('button') && onGrab(e, win.id)}>
        <button type="button" className={s.close} onClick={() => onClose(win.id)} aria-label={`Close ${title}`}>
          <i />
        </button>
        <span className={s.title}>
          <b dir="auto">{title}</b>
        </span>
      </div>
      {strip && (
        <div className={s.strip}>
          <span>{strip[0]}</span>
          <span>{strip[1]}</span>
        </div>
      )}
      <div className={s.body}>
        <div ref={well} className={s.well} tabIndex={0} role="group" aria-label={title} onKeyDown={onKey} dir={rtl ? 'rtl' : undefined}>
          <div className={s.inner}>{children}</div>
        </div>
        {!plain && <ScrollBar of={well} />}
      </div>
      {!compact && <i className={s.size} data-plain={plain ? '' : undefined} aria-hidden="true" onPointerDown={(e) => onSize(e, win.id)} />}
      {foot}
    </section>
  )
}
