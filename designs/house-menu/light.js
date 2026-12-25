// One light over the card. It trails the pointer, goes to whatever has the keyboard's focus, and
// on a touch screen rests on the dish being read. Everything it touches is moved here, outside
// React; React only hears which dish is lit.
import { useEffect, useRef } from 'react'

const TRAIL = 120 // ms behind the pointer
const REACH = 210 // px at which gold, or a pressed line, starts to answer
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export function useLight(rootRef, { ready, touch, still, onLit, onRead }) {
  const api = useRef({})
  const calls = useRef({})
  useEffect(() => {
    calls.current = { onLit, onRead }
  })

  useEffect(() => {
    const root = rootRef.current
    if (!root || !ready) return
    const card = root.querySelector('[data-card]')
    const band = root.querySelector('[data-band]')
    const all = (q) => [...root.querySelectorAll(q)]
    const dishes = () => all('[data-dish]')

    const pos = { x: 0, y: 0 }
    const goal = { x: 0, y: 0, el: null } // a point on the card, or an element to stay on
    let pointer = null // last place of the pointer, in the window
    let lit = null
    let frame = 0
    let last = 0
    let awake = 0 // keep running until then, while the card is still moving under the light
    let sweep = null
    let seen = true

    const middle = (el) => {
      const c = card.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      return { x: r.left - c.left + r.width / 2, y: r.top - c.top + Math.min(r.height / 2, 46) }
    }

    const shine = (now) => {
      const c = card.getBoundingClientRect()
      const lights = all('[data-gold], [data-pressed]').map((el) => ({ el, r: el.getBoundingClientRect() }))
      const X = c.left + pos.x
      const Y = c.top + pos.y
      let bandY = null
      if (sweep) {
        const t = clamp((now - sweep.from) / sweep.time, 0, 1)
        bandY = c.top - 160 + (sweep.to + 320) * (t * t * (3 - 2 * t))
        band.style.transform = `translate3d(0, ${(bandY - c.top).toFixed(1)}px, 0)`
        band.style.opacity = Math.min(1, t * 8, (1 - t) * 5).toFixed(3)
        if (t === 1) {
          sweep = null
          root.dataset.lit = ''
          awake = now + 900
        }
      }
      root.style.setProperty('--lx', `${pos.x.toFixed(1)}px`)
      root.style.setProperty('--ly', `${pos.y.toFixed(1)}px`)
      for (const { el, r } of lights) {
        let x = X
        let y = Y
        if (bandY !== null) {
          // the sweep crosses everything: the bright band runs along each rule as it passes
          x = r.left + r.width * (0.5 + (bandY - r.top - r.height / 2) / 190)
          y = r.height > 80 ? bandY : r.top + r.height / 2
          if (el.dataset.pressed !== undefined) y = bandY
        }
        const dx = Math.max(r.left - x, 0, x - r.right)
        const dy = Math.max(r.top - y, 0, y - r.bottom)
        const near = clamp(1 - Math.hypot(dx, dy) / REACH, 0, 1)
        if (near === 0 && el.dataset.near === '0') continue
        el.dataset.near = near === 0 ? '0' : '1'
        const st = el.style
        st.setProperty('--x', `${(x - r.left).toFixed(1)}px`)
        st.setProperty('--y', `${(y - r.top).toFixed(1)}px`)
        st.setProperty('--near', near.toFixed(3))
        if (el.dataset.pressed !== undefined) {
          const vx = r.left + r.width / 2 - x
          const vy = r.top + r.height / 2 - y
          const d = Math.hypot(vx, vy) || 1
          st.setProperty('--sx', (vx / Math.max(d, 60)).toFixed(3))
          st.setProperty('--sy', (vy / Math.max(d, 60)).toFixed(3))
        }
      }
    }

    const tick = (now) => {
      frame = 0
      const dt = Math.min(64, now - last || 16)
      last = now
      if (goal.el) {
        if (goal.el.isConnected) Object.assign(goal, middle(goal.el))
        else goal.el = null
      } else if (pointer) {
        const c = card.getBoundingClientRect()
        goal.x = pointer.x - c.left
        goal.y = pointer.y - c.top
      }
      const k = still ? 1 : 1 - Math.exp(-dt / TRAIL)
      pos.x += (goal.x - pos.x) * k
      pos.y += (goal.y - pos.y) * k
      const settled = Math.hypot(goal.x - pos.x, goal.y - pos.y) < 0.3
      shine(now)
      if (seen && (!settled || sweep || now < awake)) frame = requestAnimationFrame(tick)
    }
    const wake = (ms = 0) => {
      awake = Math.max(awake, performance.now() + ms)
      if (!frame && seen) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }

    const light = (el) => {
      const id = el?.dataset.dish ?? null
      if (id === null || id === lit) return
      lit = id
      calls.current.onLit(id)
      wake(700)
    }

    // ---- pointer. A dish is lit only when the pointer itself moves or the page is scrolled,
    // never because the list slid underneath it.
    const move = (e) => {
      if (e.pointerType === 'touch') return
      if (pointer && pointer.x === e.clientX && pointer.y === e.clientY) return
      pointer = { x: e.clientX, y: e.clientY }
      goal.el = null
      delete root.dataset.keys
      light(e.target.closest?.('[data-dish]'))
      wake()
    }

    // ---- keyboard
    const focus = (e) => {
      if (!e.target.matches(':focus-visible')) return
      root.dataset.keys = ''
      pointer = null
      const dish = e.target.closest('[data-dish]')
      goal.el = dish || e.target
      light(dish)
      wake(700)
    }

    // ---- touch: a line near the middle of the screen reads the card as it is scrolled. Near the
    // top and the foot of the page it drifts towards them, so the first and last dishes are reached.
    const read = () => {
      const list = dishes()
      if (!list.length) return
      const vh = window.innerHeight
      const rects = list.map((el) => el.getBoundingClientRect())
      const y = window.scrollY
      const end = Math.max(0, document.documentElement.scrollHeight - vh - y)
      const top = Math.min(...rects.map((r) => r.top)) + y
      const foot = Math.max(...rects.map((r) => r.bottom)) - end
      let line = Math.min(vh * 0.5, top + 24 + y)
      line = Math.max(line, foot - 24 - end)
      const reached = []
      let best = -1
      rects.forEach((r, i) => {
        if (r.top > line || r.bottom < 0) return
        reached.push(list[i].dataset.dish)
        if (best < 0 || r.top >= rects[best].top) best = i
      })
      if (reached.length) calls.current.onRead(reached)
      if (best >= 0) {
        goal.el = list[best]
        light(list[best])
      }
    }
    let reading = 0
    const scroll = () => {
      if (touch) {
        if (!reading)
          reading = requestAnimationFrame(() => {
            reading = 0
            read()
            wake(120)
          })
        return
      }
      if (pointer) light(document.elementFromPoint(pointer.x, pointer.y)?.closest('[data-dish]'))
      wake()
    }

    api.current.goTo = (el) => {
      goal.el = el
      lit = el.dataset.dish ?? lit
      wake(700)
    }
    api.current.forget = () => {
      lit = null
      wake(700)
    }

    // ---- where the light rests before anyone has moved it: the first main
    const first = root.querySelector('[data-dish^="mains"]') || root.querySelector('[data-dish]')
    if (first) {
      goal.el = first
      Object.assign(pos, middle(first))
      light(first)
    } else {
      Object.assign(pos, { x: card.offsetWidth / 2, y: 90 })
      Object.assign(goal, pos)
    }
    if (touch) read()
    if (still || root.dataset.lit !== undefined) root.dataset.lit = ''
    else {
      const c = card.getBoundingClientRect()
      // from the head to the foot, or to just past the bottom of the window on a long card
      const to = Math.min(c.height, Math.max(window.innerHeight - c.top, 300) + 200)
      sweep = { from: performance.now() + 700, time: 1700, to }
    }
    wake(1200)

    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('scroll', scroll, { passive: true })
    root.addEventListener('focusin', focus)
    const size = new ResizeObserver(() => wake(300))
    size.observe(card)
    const view = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      root.dataset.away = seen ? '' : 'yes'
      if (seen) wake(200)
    })
    view.observe(card)
    return () => {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(reading)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('scroll', scroll)
      root.removeEventListener('focusin', focus)
      size.disconnect()
      view.disconnect()
    }
  }, [rootRef, ready, touch, still])

  return api
}
