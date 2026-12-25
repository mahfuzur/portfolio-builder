import { useEffect, useLayoutEffect, useRef } from 'react'

export const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

// how far each depth moves against the pointer, sky first
const SHIFT = [2, 4, 13, 22, 31, 40]

// The painting leans away from the pointer, the near layers most. On a tablet it drifts a little as the page is read,
// and on a phone it stays where it is.
export function useParallax(root, painted) {
  useEffect(() => {
    const el = root.current
    if (!el || still()) return
    const depths = [...el.querySelectorAll('[data-depth]')].map((d) => [d, SHIFT[+d.dataset.depth]])
    const touch = window.matchMedia('(pointer: coarse)').matches
    const small = () => el.clientWidth <= 640
    let frame = 0
    let x = 0
    let y = 0
    let tx = 0
    let ty = 0
    const step = () => {
      x += (tx - x) * 0.09
      y += (ty - y) * 0.09
      const done = Math.abs(tx - x) + Math.abs(ty - y) < 0.002
      if (done) {
        x = tx
        y = ty
      }
      for (const [d, far] of depths) d.style.transform = `translate3d(${(x * far).toFixed(2)}px, ${(y * far * 0.4).toFixed(2)}px, 0)`
      frame = done || document.hidden ? 0 : requestAnimationFrame(step)
    }
    const go = () => {
      if (!frame && !document.hidden) frame = requestAnimationFrame(step)
    }
    const onMove = (e) => {
      if (e.pointerType === 'touch' || small()) return
      const b = el.getBoundingClientRect()
      tx = -(((e.clientX - b.left) / b.width) * 2 - 1)
      ty = -(((e.clientY - b.top) / b.height) * 2 - 1)
      go()
    }
    const onLeave = () => {
      tx = 0
      ty = 0
      go()
    }
    const onScroll = (e) => {
      if (!e.target.dataset?.panel || small()) return
      ty = -Math.min(1, e.target.scrollTop / 900)
      go()
    }
    if (touch) el.addEventListener('scroll', onScroll, { passive: true, capture: true })
    else {
      el.addEventListener('pointermove', onMove, { passive: true })
      el.addEventListener('pointerleave', onLeave)
    }
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      el.removeEventListener('scroll', onScroll, { capture: true })
    }
  }, [root, painted])
}

// Changing page: the old layers leave by one side and the new ones come in by the other, near ones quickest.
const LAST = [1500, 1330, 1170, 1020, 880]

export function useTravel(root, active, order, { rtl, opening }) {
  const from = useRef(active)
  const running = useRef([])
  useBrowserLayoutEffect(() => {
    const old = from.current
    from.current = active
    if (old === active || opening || still()) return
    running.current.forEach((a) => a.cancel())
    running.current = []
    const el = root.current
    const way = (order.indexOf(active) > order.indexOf(old) ? 1 : -1) * (rtl ? -1 : 1)
    const run = (node, frames, options) => running.current.push(node.animate(frames, { fill: 'backwards', ...options }))
    const find = (name) => [...el.querySelectorAll(`[data-scene="${name}"]`)]
    const seen = { visibility: 'visible' }
    for (const node of find(old)) {
      if (node.dataset.layer === undefined) run(node, [{ ...seen, zIndex: 0 }, { ...seen, zIndex: 0 }], { duration: 1000 })
      else run(node, [{ ...seen, transform: 'none' }, { ...seen, transform: `translateX(${-way * 108}%)` }], { duration: LAST[node.dataset.layer], easing: 'cubic-bezier(.62,.02,.25,1)' })
    }
    for (const node of find(active)) {
      if (node.dataset.layer === undefined) run(node, [{ opacity: 0, zIndex: 1 }, { opacity: 1, zIndex: 1 }], { duration: 1000, easing: 'ease-in-out' })
      else run(node, [{ transform: `translateX(${way * 108}%)` }, { transform: 'none' }], { duration: LAST[node.dataset.layer], easing: 'cubic-bezier(.62,.02,.25,1)' })
    }
  }, [active]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => running.current.forEach((a) => a.cancel()), [])
}
