// The view of the panel: where it is and how large. Dragging, the wheel and two fingers move it; so do the legend and the arrow keys.
const DRAG = 6 // pixels a press may wander and still be a click
export const MIN = 0.2

export class Camera {
  constructor(stage, onChange) {
    this.stage = stage
    this.onChange = onChange
    this.x = this.y = 0
    this.k = 1
    this.limits = null // (k) => [minX, maxX, minY, maxY]
    this.frame = 0
    this.touches = new Map()
    this.dragged = false
    this.still = () => false
    const on = (type, fn, opt) => {
      stage.addEventListener(type, fn, opt)
      return () => stage.removeEventListener(type, fn, opt)
    }
    this.off = [
      on('pointerdown', (e) => this.down(e)),
      on('pointermove', (e) => this.move(e)),
      on('pointerup', (e) => this.up(e)),
      on('pointercancel', (e) => this.up(e)),
      on('wheel', (e) => this.wheel(e), { passive: false }),
      // a press that turned into a drag is not a click on whatever is under it
      on('click', (e) => this.dragged && (e.stopPropagation(), e.preventDefault(), (this.dragged = false)), true),
      on('dragstart', (e) => e.preventDefault()),
    ]
  }
  destroy() {
    cancelAnimationFrame(this.frame)
    this.off.forEach((f) => f())
  }
  hold({ x, y, k }, loose) {
    if (this.limits && !loose) {
      const [a, b, c, d] = this.limits(k)
      x = Math.min(b, Math.max(a, x))
      y = Math.min(d, Math.max(c, y))
    }
    return { x, y, k }
  }
  set(to, loose) {
    cancelAnimationFrame(this.frame)
    this.apply(this.hold(to, loose))
  }
  apply({ x, y, k }) {
    this.x = x
    this.y = y
    this.k = k
    this.onChange(this)
  }
  // goes there in a little under half a second, or at once when motion is not wanted
  go(to, loose) {
    const end = this.hold(to, loose)
    cancelAnimationFrame(this.frame)
    if (this.still()) return this.apply(end)
    const start = { x: this.x, y: this.y, k: this.k }
    const t0 = performance.now()
    const step = (now) => {
      const p = Math.min(1, Math.max(0, (now - t0) / 460))
      const e = 1 - (1 - p) ** 3
      this.apply({ x: start.x + (end.x - start.x) * e, y: start.y + (end.y - start.y) * e, k: start.k + (end.k - start.k) * e })
      if (p < 1) this.frame = requestAnimationFrame(step)
    }
    this.frame = requestAnimationFrame(step)
  }
  zoom(k, cx, cy) {
    const to = Math.min(1.6, Math.max(MIN, k))
    const f = to / this.k
    this.set({ k: to, x: cx - (cx - this.x) * f, y: cy - (cy - this.y) * f })
  }
  local(e) {
    const r = this.stage.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  down(e) {
    this.dragged = false
    if (e.button || e.target.closest('[data-still]')) return
    this.touches.set(e.pointerId, this.local(e))
    this.from = { x: this.x, y: this.y, p: this.local(e) }
    this.moving = false
  }
  move(e) {
    if (!this.touches.has(e.pointerId)) return
    const p = this.local(e)
    if (this.touches.size === 2) {
      const [a, b] = [...this.touches.values()]
      const before = Math.hypot(a[0] - b[0], a[1] - b[1])
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      this.touches.set(e.pointerId, p)
      const [c, d] = [...this.touches.values()]
      const now = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2]
      this.apply(this.hold({ k: this.k, x: this.x + now[0] - mid[0], y: this.y + now[1] - mid[1] }))
      this.zoom((this.k * Math.hypot(c[0] - d[0], c[1] - d[1])) / Math.max(1, before), ...now)
      this.dragged = true
      return
    }
    this.touches.set(e.pointerId, p)
    if (this.touches.size > 2) return
    const [dx, dy] = [p[0] - this.from.p[0], p[1] - this.from.p[1]]
    if (!this.moving) {
      if (Math.hypot(dx, dy) < DRAG) return
      this.moving = this.dragged = true
      this.stage.dataset.dragging = ''
      try {
        this.stage.setPointerCapture(e.pointerId)
      } catch {}
    }
    this.set({ k: this.k, x: this.from.x + dx, y: this.from.y + dy })
  }
  up(e) {
    if (!this.touches.delete(e.pointerId)) return
    delete this.stage.dataset.dragging
    const [left] = this.touches.values()
    if (left) {
      this.from = { x: this.x, y: this.y, p: left }
      this.moving = true
    }
    // the click, if there is one, comes straight after
    setTimeout(() => (this.dragged = false), 0)
  }
  wheel(e) {
    if (e.target.closest('[data-still]')) return
    e.preventDefault()
    const f = e.deltaMode === 1 ? 18 : 1
    if (e.ctrlKey || e.metaKey) this.zoom(this.k * Math.exp(-e.deltaY * f * 0.01), ...this.local(e))
    else this.set({ k: this.k, x: this.x - (e.shiftKey ? e.deltaY : e.deltaX) * f, y: this.y - (e.shiftKey ? 0 : e.deltaY) * f })
  }
}
