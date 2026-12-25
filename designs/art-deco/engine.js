// The stage machinery. One number, the scroll position, drives everything: which scene is
// on, how far its text has risen, how far the fan is spread and where the needle points.
//
// Down the page, every scene has a stretch where it stands still (longer if its text is
// taller than its frame: the text then rises inside it) and between two scenes there is a
// stretch that opens and closes the fan. The scenes change places when it is fully open.
import { createFan } from './fan'

const REST = 0.3 // of the window's height, before and after the text rises
const FAN = 0.72 // of the window's height, to work the fan once
const CUT = 0.3 // the same stretch with reduced motion, where scenes simply change

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)

export function createStage({ root, canvas, needle, scenes, colors, reduced, onScene }) {
  const fan = reduced || scenes.length < 2 ? null : createFan(canvas, colors)
  let V = 0 // the steady window height, without the bar a phone browser hides
  let L = null
  let parts = [] // { start, over, ramp } for each scene
  let total = 0
  let shown = -1 // the scroll position being shown, which follows the real one closely
  let active = -1
  let frame = 0
  let last = 0
  let jump = null
  let queued = null
  let touch = false
  let dead = false

  const top = () => root.getBoundingClientRect().top + window.scrollY
  const scrolled = () => clamp(window.scrollY - top(), 0, total)

  function locate(y) {
    let i = 0
    while (i < parts.length - 1 && y >= parts[i + 1].start) i++
    const { start, over, rest, ramp, lead } = parts[i]
    const d = y - start
    const still = lead + over + rest
    if (d <= still || !ramp) return { i, p: 0, rise: clamp(d - lead, 0, over) }
    return { i, p: clamp((d - still) / ramp, 0, 1), rise: over }
  }
  const positionOf = (i, rise = 0) => parts[i].start + (rise > 0 ? parts[i].lead + Math.min(rise, parts[i].over) : 1)

  function measure() {
    let at = 0
    parts = scenes.map((el, i) => {
      const box = el.querySelector('[data-window]')
      const roll = el.querySelector('[data-roll]')
      const over = Math.max(0, roll.scrollHeight - box.clientHeight)
      const end = i === scenes.length - 1
      const lead = i === 0 ? (over ? 0 : V * REST * 0.6) : V * REST
      const rest = V * (end ? 0.12 : REST)
      const ramp = end ? 0 : V * (reduced ? CUT : FAN)
      const part = { start: at, over: over > 2 ? over + 12 : 0, lead, rest, ramp }
      at += lead + part.over + rest + ramp
      return part
    })
    total = Math.round(scenes.length > 1 || parts[0].over ? at : 0)
    root.style.setProperty('--track', `${total}px`)
  }

  function setScene(i) {
    if (i === active) return
    active = i
    onScene(i)
  }
  function lift(i, rise) {
    const { over } = parts[i]
    const st = scenes[i].style
    // the title card fills its frame exactly, so nothing is faded until it moves
    st.setProperty('--rise', `${-rise.toFixed(1)}px`)
    st.setProperty('--fade-top', `${Math.min(34, rise).toFixed(0)}px`)
    st.setProperty('--fade-bottom', `${Math.min(44, over - rise, i ? 44 : rise).toFixed(0)}px`)
    st.setProperty('--more', over - rise > 6 ? 1 : 0)
  }
  function point(pos) {
    const n = scenes.length
    if (!needle) return // a single scene has no indicator
    if (reduced) pos = Math.round(pos)
    needle.style.setProperty('--turn', `${((pos - (n - 1) / 2) * L.step).toFixed(2)}deg`)
    root.style.setProperty('--at', (pos / Math.max(1, n - 1)).toFixed(4))
  }

  function show(y) {
    const { i, p, rise } = locate(y)
    const on = p < 0.5 ? i : i + 1
    lift(i, rise)
    if (parts[i + 1]) lift(i + 1, 0)
    setScene(on)
    point(i + p)
    if (fan) fan.draw(p ? 1 - Math.abs(2 * p - 1) : 0)
  }

  function tick(now) {
    frame = 0
    if (dead || !parts.length) return
    const dt = Math.min(50, now - last || 16)
    last = now
    if (jump) {
      jump.t += dt / jump.time
      const t = Math.min(1, jump.t)
      const p = ease(t)
      if (p >= 0.5 && !jump.moved) {
        jump.moved = true
        window.scrollTo(0, top() + positionOf(jump.to, jump.rise))
        shown = scrolled()
        const w = locate(shown)
        lift(w.i, w.rise)
        setScene(jump.to)
      }
      point(jump.from + (jump.to - jump.from) * p)
      if (fan) fan.draw(1 - Math.abs(2 * p - 1))
      if (t >= 1) {
        const { focus, to } = jump
        jump = null
        shown = scrolled()
        if (focus) heading(to)
        if (queued) {
          const q = queued
          queued = null
          go(q.to, q)
        }
      }
      wake()
      return
    }
    const real = scrolled()
    if (shown < 0 || reduced || touch || Math.abs(real - shown) < 0.4) shown = real
    else shown += (real - shown) * (1 - Math.exp(-dt / 55))
    show(shown)
    if (shown !== real) wake()
  }
  const wake = () => {
    if (!frame) {
      frame = requestAnimationFrame(tick)
    }
  }

  function heading(i) {
    scenes[i].querySelector('[data-title]')?.focus({ preventScroll: true })
  }

  // Go to a scene. The fan opens over this one and closes on that one, however far it is.
  function go(to, { focus = true, rise = 0, cut = false } = {}) {
    if (!parts[to]) return
    if (jump) {
      queued = { to, focus, rise }
      return
    }
    if (cut || !fan || to === active) {
      window.scrollTo(0, top() + positionOf(to, rise))
      shown = -1
      show(scrolled())
      if (focus) heading(to)
      wake()
      return
    }
    last = performance.now()
    jump = { from: active, to, rise, focus, t: 0, time: 1050 + Math.min(4, Math.abs(to - active)) * 90, moved: false }
    wake()
  }

  // One step for the keyboard: through the rest of a tall scene first, then to the next.
  function step(dir) {
    if (jump) {
      const to = clamp((queued ? queued.to : jump.to) + dir, 0, scenes.length - 1)
      if (to !== jump.to) queued = { to, focus: true, rise: 0 }
      return
    }
    const { i, p, rise } = locate(scrolled())
    const box = scenes[i].querySelector('[data-window]')
    const page = box.clientHeight * 0.8
    const rest = dir > 0 ? parts[i].over - rise : rise
    if (!p && rest > 6) {
      const by = rest < page * 1.35 ? rest : page // no tiny last step
      const to = rise + dir * by
      window.scrollTo({ top: top() + (to ? positionOf(i, to) : positionOf(i)), behavior: reduced ? 'auto' : 'smooth' })
      return
    }
    const to = clamp((p > 0 && dir < 0 ? i + 1 : i) + dir, 0, scenes.length - 1)
    if (to !== i || p) go(to)
  }

  // Tabbing to a link in a scene that is off, or to text below the frame, brings it on.
  function onFocus(e) {
    if (jump) return
    const i = scenes.findIndex((el) => el.contains(e.target))
    if (i < 0 || e.target.hasAttribute('data-title')) return
    const box = scenes[i].querySelector('[data-window]').getBoundingClientRect()
    const roll = scenes[i].querySelector('[data-roll]').getBoundingClientRect()
    const at = e.target.getBoundingClientRect()
    const hidden = at.top < box.top + 20 || at.bottom > box.bottom - 30
    if (i === active && !hidden) return
    go(i, { cut: true, focus: false, rise: Math.max(0, at.bottom - roll.top - box.height * 0.6) })
  }

  function onKey(e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.target.closest?.('input, textarea, select, [contenteditable]')) return
    const back = e.shiftKey
    if (back && e.key !== ' ') return
    let act = null
    if (e.key === ' ' || e.key === 'PageDown' || e.key === 'ArrowDown' || e.key === 'ArrowRight') act = () => step(back ? -1 : 1)
    if (e.key === 'PageUp' || e.key === 'ArrowUp' || e.key === 'ArrowLeft') act = () => step(-1)
    if (e.key === 'Home') act = () => go(0)
    if (e.key === 'End') act = () => go(scenes.length - 1)
    if (!act || scenes.length < 2 && !parts[0]?.over) return
    e.preventDefault()
    act()
  }
  const onTouch = () => (touch = true)
  const onWheel = () => (touch = false)

  window.addEventListener('scroll', wake, { passive: true })
  window.addEventListener('touchstart', onTouch, { passive: true })
  window.addEventListener('wheel', onWheel, { passive: true })
  window.addEventListener('keydown', onKey)
  root.addEventListener('focusin', onFocus)

  return {
    go,
    // new sizes: keep the visitor in the scene and at the line they were at
    size(layout, steady) {
      const before = parts.length ? { ...locate(scrolled()), at: scrolled() } : null
      const old = parts
      L = layout
      V = steady
      if (fan) fan.size(layout.W, layout.H)
      measure()
      if (before && before.at > 0) {
        const { i, p } = before
        const was = old[i]
        const now = parts[i]
        const d = before.at - was.start
        const still = now.lead + now.over + now.rest
        let y = now.start
        if (p) y += still + p * now.ramp
        else if (d <= was.lead) y += Math.min(d, now.lead)
        else if (d <= was.lead + was.over) y += now.lead + ((d - was.lead) / was.over) * now.over
        else y += now.lead + now.over + Math.min(d - was.lead - was.over, now.rest)
        if (Math.abs(y - before.at) > 1) window.scrollTo(0, top() + y)
      }
      shown = -1
      show(scrolled())
      wake()
    },
    destroy() {
      dead = true
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', wake)
      window.removeEventListener('touchstart', onTouch)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
      root.removeEventListener('focusin', onFocus)
    },
  }
}
