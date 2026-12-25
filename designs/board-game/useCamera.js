// The view over the board: it follows the peg, can be dragged, pinched and wheeled, and eases to where it should be.
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'

const clamp = (v, a, b) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)))

export default function useCamera({ stage, plane, rug, track, free, near, still }) {
  const now = useRef({ track, free, near, still })
  now.current = { track, free, near, still }
  const cam = useRef(null) // { x, y, s }: which point of the board is in the middle of the free part, and how large
  const goal = useRef({ mode: 'whole' })
  const api = useRef(null)

  if (!api.current) {
    let frame = 0
    let last = 0
    let shake = 0
    const fit = () => {
      const { track: t, free: f } = now.current
      const w = f.r - f.l
      const h = f.b - f.t
      const m = w < 600 ? 10 : 26
      return Math.min((w - 2 * m) / t.W, (h - 2 * m) / t.H)
    }
    const aim = () => {
      const { track: t, free: f, near: n } = now.current
      const g = goal.current
      const whole = { x: t.W / 2, y: t.H / 2, s: fit() }
      if (g.mode === 'whole') return whole
      const s = g.s || Math.max(n, whole.s)
      // some rug may show past the edge of the board, but the board always fills most of the view
      const spare = 90 / s
      const [hw, hh] = [(f.r - f.l) / 2 / s, (f.b - f.t) / 2 / s]
      return { s, x: clamp(g.x, hw - spare, t.W - hw + spare), y: clamp(g.y, hh - spare, t.H - hh + spare) }
    }
    const paint = (c) => {
      if (!plane.current) return
      const jx = shake ? Math.sin(performance.now() / 13) * shake : 0
      const jy = shake ? Math.cos(performance.now() / 9) * shake : 0
      const x = c.px - c.x * c.s + jx
      const y = c.py - c.y * c.s + jy
      plane.current.style.transform = `translate(${x}px, ${y}px) scale(${c.s})`
      if (c.s < 0.72) plane.current.dataset.far = ''
      else delete plane.current.dataset.far
      const k = Math.max(0.42, c.s)
      rug.current.style.backgroundPosition = `${x}px ${y}px`
      rug.current.style.backgroundSize = `${240 * k}px ${320 * k}px`
    }
    const target = () => {
      const { free: f } = now.current
      return { ...aim(), px: (f.l + f.r) / 2, py: (f.t + f.b) / 2 }
    }
    const tick = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016)
      last = t
      const g = target()
      const c = cam.current
      const k = 1 - Math.exp(-dt * (goal.current.mode === 'free' ? 22 : 5.2))
      for (const p of ['x', 'y', 'px', 'py']) c[p] += (g[p] - c[p]) * k
      c.s *= (g.s / c.s) ** k
      shake = shake > 0.2 ? shake * Math.exp(-dt * 11) : 0
      const rest = !shake && Math.abs(g.s / c.s - 1) < 0.0008 && Math.hypot(g.x - c.x, g.y - c.y) * c.s < 0.3 && Math.hypot(g.px - c.px, g.py - c.py) < 0.3
      if (rest) Object.assign(c, g)
      paint(c)
      frame = rest ? 0 : requestAnimationFrame(tick)
      if (rest && plane.current) plane.current.style.willChange = ''
    }
    const wake = () => {
      if (now.current.still || !cam.current) {
        cam.current = target()
        paint(cam.current)
        return
      }
      if (frame) return
      last = performance.now()
      if (plane.current) plane.current.style.willChange = 'transform'
      frame = requestAnimationFrame(tick)
    }
    const hold = () => {
      // from here on the visitor steers: start from what is in view
      const c = cam.current
      if (goal.current.mode !== 'free') goal.current = { mode: 'free', x: c.x, y: c.y, s: c.s }
      return goal.current
    }
    api.current = {
      wake,
      stop: () => {
        cancelAnimationFrame(frame)
        frame = 0
      },
      whole: () => {
        goal.current = { mode: 'whole' }
        wake()
      },
      isWhole: () => goal.current.mode === 'whole',
      follow: (x, y) => {
        // a size the visitor chose is kept while the peg is followed
        goal.current = { mode: 'follow', x, y, s: goal.current.chosen, chosen: goal.current.chosen }
        wake()
      },
      jolt: (n) => {
        shake = n
        wake()
      },
      pan: (dx, dy) => {
        const g = hold()
        g.x += dx / g.s
        g.y += dy / g.s
        const a = aim()
        g.x = a.x
        g.y = a.y
        wake()
      },
      // zooms round a point of the window, or round the middle
      zoom: (by, wx, wy) => {
        const g = hold()
        const c = target()
        const s = clamp(g.s * by, Math.min(fit() * 0.9, 1), 2)
        const [ox, oy] = [(wx ?? c.px) - c.px, (wy ?? c.py) - c.py]
        g.x += ox / g.s - ox / s
        g.y += oy / g.s - oy / s
        g.s = g.chosen = s
        wake()
      },
    }
  }

  useLayoutEffect(() => {
    api.current.wake()
  }, [track, free, near])
  useEffect(() => () => api.current.stop(), [])

  useEffect(() => {
    const el = stage.current
    const cam = api.current
    const held = new Map()
    let moved = false
    let gap = 0
    const at = (e) => {
      const r = el.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    const down = (e) => {
      if (e.button) return
      held.set(e.pointerId, at(e))
      if (held.size === 1) moved = false
      gap = 0
    }
    const move = (e) => {
      const was = held.get(e.pointerId)
      if (!was) return
      const p = at(e)
      if (held.size === 1) {
        if (!moved && Math.hypot(p[0] - was[0], p[1] - was[1]) < 7) return
        if (!moved) {
          moved = true
          el.setPointerCapture?.(e.pointerId)
          el.dataset.dragging = ''
        }
        cam.pan(was[0] - p[0], was[1] - p[1])
      }
      held.set(e.pointerId, p)
      if (held.size === 2) {
        moved = true
        const [a, b] = [...held.values()]
        const d = Math.hypot(a[0] - b[0], a[1] - b[1])
        if (gap) cam.zoom(d / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        gap = d
      }
    }
    const up = (e) => {
      held.delete(e.pointerId)
      gap = 0
      if (!held.size) delete el.dataset.dragging
    }
    const click = (e) => {
      // the end of a drag is not a press on a square
      if (moved) {
        e.preventDefault()
        e.stopPropagation()
        moved = false
      }
    }
    const wheel = (e) => {
      e.preventDefault()
      const [x, y] = at(e)
      const unit = e.deltaMode === 1 ? 30 : 1
      if (e.ctrlKey || e.metaKey) cam.zoom(Math.exp(-e.deltaY * unit * 0.008), x, y)
      else cam.pan(e.deltaX * unit, e.deltaY * unit)
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('click', click, true)
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('click', click, true)
      el.removeEventListener('wheel', wheel)
    }
  }, [stage])

  return useMemo(() => api.current, [])
}
