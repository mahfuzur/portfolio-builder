// The shelf. One number, `pos`, says how far along it the eye is, and everything is placed from that.
// Around each box there is a stretch of 2 x lean in which the box turns under the hand, up to fifteen
// degrees; between two such stretches the shelf itself slides along.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

const MOST = (15 * Math.PI) / 180
const useBefore = typeof window === 'undefined' ? useEffect : useLayoutEffect
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export function useShelf(ids, rtl) {
  const root = useRef(null)
  const api = useRef({ go: () => {}, step: () => {} })
  const [live, setLive] = useState(false)
  const [at, setAt] = useState(0)
  const [size, setSize] = useState(null)
  const [moved, setMoved] = useState(false)
  const count = ids.length

  useBefore(() => setLive(true), [])

  useBefore(() => {
    if (!live) return
    const el = root.current
    const stage = el.querySelector('[data-stage]')
    const slots = [...el.querySelectorAll('[data-box]')]
    const cases = slots.map((x) => x.querySelector('[data-case]'))
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const dir = rtl ? -1 : 1
    let lean = 60 // how far the front of a box moves before it is turned all the way
    let slide = 1200 // from one box to the next
    let arm = 230 // from the front of the box to the line it turns about
    let pos = 0
    let aim = 0
    let speed = 0
    let frame = 0
    let last = 0
    let now = 0

    const pitch = () => 2 * lean + slide
    const home = (i) => i * pitch()
    const near = (p) => clamp(Math.round(p / pitch()), 0, count - 1)
    const end = () => home(count - 1)

    const put = () => {
      slots.forEach((slot, i) => {
        const d = pos - home(i)
        const turn = calm.matches ? 0 : clamp(d, -lean, lean)
        const move = calm.matches ? Math.round(d / pitch()) * pitch() : d - turn
        const angle = -Math.asin(clamp(turn / arm, -0.26, 0.26))
        slot.style.transform = `translate3d(${(-dir * move).toFixed(2)}px,0,0)`
        cases[i].style.transform = `translateZ(${-arm}px) rotateY(${(dir * angle).toFixed(5)}rad) translateZ(${arm}px)`
      })
      const n = near(pos)
      if (n !== now) setAt((now = n))
    }

    const measure = () => {
      const r = stage.getBoundingClientRect()
      const scene = cases[0].querySelector('[data-scene]')
      const [w, h] = [scene.offsetWidth, scene.offsetHeight]
      const D = Math.round(Math.min(0.5 * w, 0.72 * h, 460))
      const keep = pos / pitch()
      arm = D * 1.25
      lean = arm * Math.sin(MOST)
      slide = Math.max(cases[0].offsetWidth + 90, r.width * 0.96)
      pos = aim = clamp(keep * pitch(), 0, end())
      if (Math.abs(keep - Math.round(keep)) > lean / pitch()) pos = aim = home(near(pos))
      el.style.setProperty('--D', `${D}px`)
      setSize((old) => (old && old[0] === w && old[1] === h ? old : [w, h]))
      put()
    }

    const run = (t) => {
      const dt = Math.min(0.032, last ? (t - last) / 1000 : 0.016)
      last = t
      // a spring that does not swing past, taken in small steps
      for (let i = 0; i < 4; i++) {
        speed += (-110 * (pos - aim) - 21 * speed) * (dt / 4)
        pos += speed * (dt / 4)
      }
      if (Math.abs(pos - aim) < 0.3 && Math.abs(speed) < 4) {
        pos = aim
        speed = 0
        frame = 0
        last = 0
      } else frame = requestAnimationFrame(run)
      put()
    }
    const settle = (to, v = speed) => {
      aim = clamp(to, -lean, end() + lean)
      speed = v
      if (calm.matches || document.hidden) {
        cancelAnimationFrame(frame)
        frame = 0
        aim = home(near(aim))
        pos = aim
        speed = 0
        return put()
      }
      if (!frame) {
        last = 0
        frame = requestAnimationFrame(run)
      }
    }
    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
      speed = 0
    }

    const go = (i, cut) => {
      const to = home(clamp(i, 0, count - 1))
      if (cut) {
        stop()
        pos = aim = to
        return put()
      }
      settle(to)
    }
    // one press leans to the edge of the box, the next brings its neighbour
    const step = (way) => {
      setMoved(true)
      const i = near(aim)
      if (calm.matches) return go(i + way)
      const d = (aim - home(i)) * way
      if (d < lean * 0.5 && d > -lean * 0.5) settle(home(i) + way * lean)
      else if (d < 0) settle(home(i))
      else if (i + way >= 0 && i + way < count) settle(home(i + way))
    }
    api.current = { go, step }

    // ---- the hand
    let grab = null
    let dragged = false
    const down = (e) => {
      if (e.button || !e.isPrimary) return
      if (e.pointerType === 'mouse' && e.target.closest('[data-story]')) return // text there can be selected
      dragged = false
      grab = { id: e.pointerId, x: e.clientX, y: e.clientY, from: null, trail: [], box: near(pos) }
    }
    const move = (e) => {
      if (!grab || e.pointerId !== grab.id) return
      const dx = e.clientX - grab.x
      if (grab.from === null) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - grab.y)) return
        stop()
        grab.x = e.clientX
        grab.from = pos
        dragged = true
        setMoved(true)
        stage.setPointerCapture?.(grab.id)
        stage.dataset.held = ''
        return
      }
      if (calm.matches) return
      let to = grab.from - dir * dx
      if (to < -lean) to = -lean + (to + lean) * 0.22
      if (to > end() + lean) to = end() + lean + (to - end() - lean) * 0.22
      pos = aim = to
      grab.trail.push([e.timeStamp, to])
      if (grab.trail.length > 6) grab.trail.shift()
      put()
    }
    const up = (e) => {
      if (!grab || e.pointerId !== grab.id) return
      const g = grab
      grab = null
      delete stage.dataset.held
      if (g.from === null) return
      if (calm.matches) {
        const dx = -dir * (e.clientX - g.x)
        if (Math.abs(dx) > 50 && e.type === 'pointerup') go(g.box + Math.sign(dx))
        return
      }
      const first = g.trail.find(([t]) => e.timeStamp - t < 110)
      const v = first && e.timeStamp > first[0] ? (pos - first[1]) / (e.timeStamp - first[0]) : 0
      const far = clamp(pos + clamp(v, -4, 4) * 130, home(g.box) - pitch(), home(g.box) + pitch())
      const i = near(far)
      const d = far - home(i)
      if (Math.abs(d) <= lean) return settle(far, v * 1000)
      // between two boxes: on to the next one, unless it was only just past the edge
      const way = Math.sign(far - home(g.box)) || 1
      const past = Math.abs(far - home(g.box)) - lean
      if (past > slide * 0.1 && g.box + way >= 0 && g.box + way < count) settle(home(g.box + way), v * 1000)
      else settle(home(g.box) + way * lean, v * 1000)
    }
    const click = (e) => {
      if (!dragged) return
      dragged = false
      e.preventDefault()
      e.stopPropagation()
    }
    // a sideways wheel or trackpad pans; a wheel turned up or down is left to the page
    let rest = 0
    const wheel = (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || e.ctrlKey) return
      e.preventDefault()
      setMoved(true)
      if (calm.matches) return
      if (frame) stop()
      const i = near(pos)
      pos = aim = clamp(pos + dir * clamp(e.deltaX, -90, 90), -lean, end() + lean)
      put()
      clearTimeout(rest)
      rest = setTimeout(() => {
        const d = pos - home(near(pos))
        if (Math.abs(d) > lean) settle(Math.abs(d) > lean + slide * 0.12 && near(pos) === i ? home(clamp(i + Math.sign(d), 0, count - 1)) : home(near(pos)) + Math.sign(d) * lean * (near(pos) === i ? 1 : 0))
      }, 140)
    }
    const key = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest?.('input,textarea,select')) return
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        step((e.key === 'ArrowRight' ? 1 : -1) * dir)
      }
    }
    // Tab brings the box that holds the thing it lands on
    const focus = (e) => {
      const i = slots.indexOf(e.target.closest?.('[data-box]'))
      stage.scrollLeft = 0
      if (i >= 0 && i !== near(aim) && !grab) go(i)
    }
    const hash = () => {
      const i = ids.indexOf(window.location.hash.slice(1))
      if (i >= 0) go(i, true)
      stage.scrollLeft = 0
    }
    const calmed = () => {
      stop()
      pos = aim = home(near(pos))
      put()
    }

    measure()
    hash()
    const watch = new ResizeObserver(measure)
    watch.observe(stage)
    const noDrag = (e) => e.preventDefault()
    stage.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    stage.addEventListener('click', click, true)
    stage.addEventListener('dragstart', noDrag)
    stage.addEventListener('wheel', wheel, { passive: false })
    stage.addEventListener('focusin', focus)
    window.addEventListener('keydown', key)
    window.addEventListener('hashchange', hash)
    calm.addEventListener('change', calmed)
    return () => {
      stop()
      clearTimeout(rest)
      watch.disconnect()
      stage.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      stage.removeEventListener('click', click, true)
      stage.removeEventListener('dragstart', noDrag)
      stage.removeEventListener('wheel', wheel)
      stage.removeEventListener('focusin', focus)
      window.removeEventListener('keydown', key)
      window.removeEventListener('hashchange', hash)
      calm.removeEventListener('change', calmed)
    }
  }, [live, count, rtl, ids])

  const go = useCallback((i) => api.current.go(i), [])
  const step = useCallback((way) => api.current.step(way), [])
  return { root, live, at, size, moved, go, step }
}
