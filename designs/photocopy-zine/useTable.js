// Picking cut-outs up and putting them down. One clock, eight ticks a second, does all the moving:
// a held piece takes up its new place on a tick, and its cut edge is drawn again on every one.
import { useEffect } from 'react'
import { cutLine } from './paper'

const TICK = 125
const PRESS = 240 // how long a finger rests before a piece comes up, so that scrolling still works
const NUDGE = 24
const TIDY_STEPS = 5
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

export function useTable(rootRef, { onMoved, say, tidyRef }) {
  useEffect(() => {
    const root = rootRef.current
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const at = new Map() // piece -> where it has been moved to, from its own place
    const going = [] // pieces on their way back
    let held = null
    let press = null
    let clock = 0
    let frame = 0
    let top = 100
    let dragged = false

    const place = (el, x, y) => {
      at.set(el, [x, y])
      el.style.setProperty('--dx', `${Math.round(x)}px`)
      el.style.setProperty('--dy', `${Math.round(y)}px`)
    }
    const edges = (el, f) => {
      el.querySelectorAll('[data-line]').forEach((p) => {
        p.style.clipPath = cutLine(p.dataset.line, p.dataset.seed, f, +p.dataset.out || 0)
      })
    }
    const count = () => onMoved([...at.values()].filter(([x, y]) => Math.abs(x) + Math.abs(y) > 1).length)

    const tick = () => {
      frame = (frame % 6) + 1
      if (held) {
        if (held.point) follow()
        if (!calm.matches) edges(held.el, frame)
      }
      for (let i = going.length - 1; i >= 0; i--) {
        const g = going[i]
        if (g.wait-- > 0) continue
        g.step++
        const left = 1 - g.step / TIDY_STEPS
        place(g.el, g.x * left, g.y * left)
        if (g.step >= TIDY_STEPS) {
          at.delete(g.el)
          g.el.style.zIndex = ''
          going.splice(i, 1)
        }
      }
      if (!held && !going.length) {
        clearInterval(clock)
        clock = 0
      }
    }
    const run = () => {
      if (!clock) clock = setInterval(tick, TICK)
    }

    const lift = (el, point) => {
      if (held) drop()
      const back = going.findIndex((g) => g.el === el)
      if (back >= 0) going.splice(back, 1)
      const [x, y] = at.get(el) || [0, 0]
      held = { el, x, y, from: [x, y], point }
      const box = el.getBoundingClientRect()
      const page = root.getBoundingClientRect()
      // the middle of a piece may not leave the paper, so nothing can be lost
      const mx = box.left - page.left + box.width / 2 - x
      const my = box.top - page.top + box.height / 2 - y
      held.min = [16 - mx, 16 - my]
      held.max = [page.width - 16 - mx, page.height - 16 - my]
      el.dataset.held = ''
      el.style.zIndex = ++top
      if (!calm.matches) edges(el, (frame % 6) + 1)
      run()
    }
    const clamp = (h, x, y) => [Math.min(h.max[0], Math.max(h.min[0], x)), Math.min(h.max[1], Math.max(h.min[1], y))]
    const follow = () => {
      const { el, x, y, point } = held
      place(el, ...clamp(held, x + point.x - point.x0, y + point.y + window.scrollY - point.y0))
    }
    const drop = () => {
      if (!held) return
      const { el, point } = held
      if (point) follow()
      delete el.dataset.held
      edges(el, 0)
      held = null
      count()
    }

    // ── by mouse, pen or finger ──
    const cancelPress = () => {
      if (press) clearTimeout(press.timer)
      press = null
    }
    const down = (e) => {
      if (held?.point) return // a second finger changes nothing
      dragged = false
      const el = e.target.closest?.('[data-cut]:not([data-keys])')
      if (!el || e.button > 0) return
      const point = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY + window.scrollY }
      const start = () => {
        press = null
        point.x0 = point.x
        lift(el, point)
        try {
          root.setPointerCapture(point.id)
        } catch {} // the pointer may already be gone
      }
      cancelPress()
      press = { point, start, touch: e.pointerType === 'touch', timer: 0 }
      if (press.touch) press.timer = setTimeout(start, PRESS)
      else if (!e.target.closest('a')) start()
    }
    const move = (e) => {
      const p = press?.point || held?.point
      if (!p || p.id !== e.pointerId) return
      p.x = e.clientX
      p.y = e.clientY
      const far = Math.hypot(p.x - p.x0, p.y + window.scrollY - p.y0)
      if (press && far > 8) {
        if (press.touch) cancelPress()
        else press.start()
      }
      if (held?.point && far > 4) dragged = true
    }
    const up = (e) => {
      if (press?.point.id === e.pointerId) cancelPress()
      if (held?.point?.id === e.pointerId) drop()
    }
    const touchmove = (e) => {
      if (held?.point && e.cancelable) e.preventDefault()
    }
    const menu = (e) => {
      if (held?.point || press?.touch) e.preventDefault()
    }
    // a press on a piece should neither select its words nor take the arrow keys away from scrolling
    const mousedown = (e) => {
      if (e.target.closest('[data-cut]') && !e.target.closest('a')) {
        e.preventDefault()
        document.activeElement?.closest?.('[data-cut]')?.blur()
      }
    }
    const click = (e) => {
      if (!dragged) return
      dragged = false
      e.preventDefault()
      e.stopPropagation()
    }
    const noDrag = (e) => e.preventDefault()

    // ── by keyboard ──
    const key = (e) => {
      const el = e.target
      if (!el.hasAttribute?.('data-cut') || e.altKey || e.ctrlKey || e.metaKey) return
      const name = el.getAttribute('aria-label') || 'Cut-out'
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        if (held?.el === el) {
          drop()
          say(`${name} put down.`)
        } else {
          lift(el, null)
          const below = el.dataset.below
          say(`${name} lifted.${below ? ` Underneath: ${below}.` : ''} Arrow keys move it, Enter puts it down, Escape puts it back.`)
        }
      } else if (e.key === 'Escape' && held?.el === el) {
        const [x, y] = held.from
        place(el, x, y)
        drop()
        say(`${name} put back.`)
      } else if (ARROWS[e.key]) {
        e.preventDefault()
        const lifted = held?.el === el
        if (!lifted) lift(el, null)
        const [x, y] = at.get(el) || [0, 0]
        const [h, v] = ARROWS[e.key]
        place(el, ...clamp(held, x + h * NUDGE, y + v * NUDGE))
        if (!lifted) drop()
        el.scrollIntoView({ block: 'nearest' })
      }
    }
    const blur = (e) => {
      if (held && !held.point && held.el === e.target) drop()
    }

    tidyRef.current = () => {
      drop()
      let i = 0
      for (const [el, [x, y]] of at) {
        if (going.some((g) => g.el === el)) continue
        if (calm.matches) {
          place(el, 0, 0)
          at.delete(el)
          el.style.zIndex = ''
        } else going.push({ el, x, y, step: 0, wait: Math.min(i++, 6) })
      }
      run()
      onMoved(0)
    }

    const on = [
      [root, 'pointerdown', down],
      [window, 'pointermove', move],
      [window, 'pointerup', up],
      [window, 'pointercancel', up],
      [root, 'touchmove', touchmove, { passive: false }],
      [root, 'contextmenu', menu],
      [root, 'mousedown', mousedown],
      [root, 'click', click, true],
      [root, 'dragstart', noDrag],
      [root, 'keydown', key],
      [root, 'focusout', blur],
    ]
    on.forEach(([t, k, f, o]) => t.addEventListener(k, f, o))
    root.dataset.ready = ''
    return () => {
      on.forEach(([t, k, f, o]) => t.removeEventListener(k, f, o))
      clearInterval(clock)
      cancelPress()
    }
  }, [rootRef, onMoved, say, tidyRef])
}
