// The strip of open files. Click or Enter switches, the cross or Delete closes, and a tab can be dragged along the strip
// (on a touch screen after holding it for a moment) or moved with Shift and an arrow key.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import s from './editor.module.css'

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const HOLD = 350

export default function Tabs({ files, tabs, active, open, close, setTabs }) {
  const [focus, setFocus] = useState(null)
  const [held, setHeld] = useState(null) // the tab being dragged
  const strip = useRef(null)
  const drag = useRef(null)
  const lefts = useRef(new Map())
  const refocus = useRef(null)
  const at = tabs.includes(focus) ? focus : active
  const el = (id) => strip.current?.querySelector(`[data-tab="${id}"]`)

  // keep the open tab in sight, moving only the strip
  useEffect(() => {
    const tab = el(active)
    const box = strip.current
    if (!tab || !box) return
    if (tab.offsetLeft < box.scrollLeft) box.scrollLeft = tab.offsetLeft - 24
    else if (tab.offsetLeft + tab.offsetWidth > box.scrollLeft + box.clientWidth) box.scrollLeft = tab.offsetLeft + tab.offsetWidth - box.clientWidth + 24
  }, [active, tabs.length])

  // when the order changes the other tabs slide to their new places, and the held one stays under the pointer
  useLayout(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    for (const id of tabs) {
      const tab = el(id)
      if (!tab) continue
      const old = lefts.current.get(id)
      const now = tab.offsetLeft
      if (id !== held && !still && old !== undefined && old !== now && held) tab.animate([{ transform: `translateX(${old - now}px)` }, { transform: 'none' }], { duration: 140, easing: 'ease-out' })
      lefts.current.set(id, now)
    }
    place()
    if (refocus.current) {
      el(refocus.current)?.querySelector('[role="tab"]').focus()
      refocus.current = null
    }
  })

  const place = () => {
    const d = drag.current
    if (!d?.on) return
    const tab = el(d.id)
    if (!tab) return
    const x = d.x - strip.current.getBoundingClientRect().left + strip.current.scrollLeft - d.grab
    d.dx = x - tab.offsetLeft
    tab.style.transform = `translateX(${d.dx}px)`
  }

  useEffect(() => {
    const box = strip.current
    const start = () => {
      const d = drag.current
      d.on = true
      setHeld(d.id)
    }
    const down = (e) => {
      const tab = e.target.closest('[data-tab]')
      if (!tab || e.button || e.target.closest('[data-close]')) return
      const d = { id: tab.dataset.tab, x: e.clientX, from: e.clientX, grab: e.clientX - tab.getBoundingClientRect().left, on: false, touch: e.pointerType === 'touch' }
      drag.current = d
      if (d.touch) d.timer = setTimeout(start, HOLD)
    }
    const move = (e) => {
      const d = drag.current
      if (!d) return
      d.x = e.clientX
      if (!d.on) {
        if (Math.abs(d.x - d.from) < 6) return
        if (d.touch) return end() // a swipe scrolls the strip
        start()
      }
      place()
      const tab = el(d.id)
      if (!tab) return
      const list = [...box.querySelectorAll('[data-tab]')]
      const i = list.indexOf(tab)
      const next = d.dx > 0 ? list[i + 1] : list[i - 1]
      if (next && Math.abs(d.dx) > next.offsetWidth / 2)
        // at once, so the next movement is measured against the new order
        flushSync(() =>
          setTabs((t) => {
            const rest = t.filter((x) => x !== d.id)
            rest.splice(t.indexOf(next.dataset.tab), 0, d.id)
            return rest
          })
        )
    }
    const end = () => {
      const d = drag.current
      if (!d) return
      clearTimeout(d.timer)
      drag.current = null
      if (!d.on) return
      const tab = el(d.id)
      if (tab) tab.style.transform = ''
      setHeld(null)
      // the click that ends a drag is not a choice
      const eat = (e) => e.stopPropagation()
      box.addEventListener('click', eat, { capture: true, once: true })
      setTimeout(() => box.removeEventListener('click', eat, true), 60)
    }
    // once a tab is held, the finger moves it instead of scrolling the strip
    const touch = (e) => drag.current?.on && e.preventDefault()
    const menu = (e) => drag.current?.touch && e.preventDefault()
    box.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    box.addEventListener('touchmove', touch, { passive: false })
    box.addEventListener('contextmenu', menu)
    return () => {
      end()
      box.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      box.removeEventListener('touchmove', touch)
      box.removeEventListener('contextmenu', menu)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setTabs])

  const onKey = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const i = tabs.indexOf(at)
    const n = tabs.length
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (step && e.shiftKey) {
      e.preventDefault()
      const j = i + step
      if (j < 0 || j >= n) return
      const next = [...tabs]
      ;[next[i], next[j]] = [next[j], next[i]]
      refocus.current = at
      return setTabs(next)
    }
    const to = step ? tabs[(i + step + n) % n] : e.key === 'Home' ? tabs[0] : e.key === 'End' ? tabs[n - 1] : null
    if (to) {
      e.preventDefault()
      setFocus(to)
      el(to).querySelector('[role="tab"]').focus()
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      const next = close(at)
      setFocus(null)
      refocus.current = next
    }
  }

  return (
    <div ref={strip} className={s.tabs} role="tablist" aria-label="Open files" onKeyDown={onKey}>
      {tabs.map((id) => {
        const f = files.find((x) => x.id === id)
        return (
          <div key={id} className={s.tab} role="presentation" data-tab={id} data-file={id} data-on={id === active || undefined} data-held={held === id || undefined}>
            <button
              type="button"
              role="tab"
              id={`tab-${id}`}
              aria-selected={id === active}
              aria-controls={id === active ? 'editor-panel' : undefined}
              aria-keyshortcuts="Delete Shift+ArrowLeft Shift+ArrowRight"
              tabIndex={id === at ? 0 : -1}
              onFocus={() => setFocus(id)}
              onClick={() => open(id)}
            >
              <i aria-hidden="true" />
              {f.name}
            </button>
            {/* for the pointer; the keyboard has Delete */}
            <button type="button" className={s.cross} data-close="" tabIndex={-1} aria-hidden="true" title={`Close ${f.name}`} onClick={() => close(id)}>
              <svg viewBox="0 0 10 10" width="10" height="10">
                <path d="M1.5 1.5l7 7M8.5 1.5l-7 7" />
              </svg>
            </button>
          </div>
        )
      })}
    </div>
  )
}
