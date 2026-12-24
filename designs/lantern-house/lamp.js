import { createContext, useContext, useEffect, useRef } from 'react'

// One loop drives the whole page. It owns the light's position, reads every
// visible element's box once per frame, then lets subscribers write.

export const LampContext = createContext({ lamp: null, lit: true, touch: false, still: true })
export const useLamp = () => useContext(LampContext)

const FAR = 520 // px beyond which an element no longer cares about the light
const ALONE = 14 // seconds a held light waits before it wanders off by itself
const STAY = 8 // seconds it then waits beside each thing

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

export function createLamp(root, { touch, still, sweep, rtl }) {
  const s = {
    x: rtl ? window.innerWidth + 200 : -200,
    y: window.innerHeight * 0.5,
    w: window.innerWidth,
    h: window.innerHeight,
    scroll: window.scrollY,
    t: 0,
    dt: 0.016,
    lit: 0,
    glow: 1,
    fog: 1,
    dawn: 0,
    hush: 0, // 1 while the light is held over something to read
    hold: 0, // grows to 1 as the light is held still
    idle: 0, // seconds since the light last moved
    frame: 0,
  }
  const subs = new Set()
  const byEl = new Map()
  let litTarget = 0
  let sections = []
  let here = null
  let target = null // where the visitor put the light, in viewport px
  let moved = 0 // when they last did
  let focused = null
  let raf = 0
  let last = 0
  let touchUntil = 0
  let stopped = false
  let reading = false
  let swept = still

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) byEl.get(e.target)?.forEach((sub) => (sub.visible = e.isIntersecting))
      wake()
    },
    { rootMargin: '80px' }
  )

  const measure = () => {
    s.w = window.innerWidth
    s.h = window.innerHeight
    sections = [...root.querySelectorAll('[data-glow]')].map((el) => {
      const r = el.getBoundingClientRect()
      return {
        el,
        top: r.top + window.scrollY,
        glow: Number(el.dataset.glow),
        fog: Number(el.dataset.fog || 1),
        dawn: Number(el.dataset.dawn || 0),
      }
    })
    here = null
    wake()
  }

  const name = root.querySelector('h1')
  // The name's reveal is a CSS animation that starts before any script does.
  // Join it wherever it has got to, so the light and the letters move together.
  const reveal = name?.getAnimations?.()[0]
  const stops = [...root.querySelectorAll('[data-stop]')]

  // where the light goes when nobody is holding it
  const resting = (now) => {
    if (s.scroll < s.h * 0.45 && name) {
      const time = (reveal?.currentTime ?? s.t * 1000) / 1000 - 0.35
      const p = still ? 1 : clamp(time / sweep)
      swept = p >= 1
      // it crosses the name first, and stays by it a moment
      if (time < sweep + 3.5 || still) {
        const r = name.getBoundingClientRect()
        const e = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2
        const from = rtl ? r.right + 120 : r.left - 120
        const to = rtl ? r.left + r.width * 0.28 : r.left + r.width * 0.72
        return [from + (to - from) * e, r.top + r.height * (0.62 - 0.14 * e)]
      }
    }
    swept = true
    const seen = []
    for (const el of stops) {
      const r = el.getBoundingClientRect()
      if (r.top < s.h * 0.08 || r.bottom > s.h * 0.94 || !el.getClientRects().length) continue
      seen.push([r.left + r.width / 2, r.top + r.height / 2, el.dataset.stop])
    }
    if (touch) {
      // on a phone it rides at the reading line as the page scrolls
      const line = s.h * 0.42
      const by = seen.sort((a, b) => Math.abs(a[1] - line) - Math.abs(b[1] - line))[0]
      // except in the tower, where it climbs from room to room
      const lodged = seen.find((p) => p[2] === 'room')
      if (lodged) return lodged
      return [by ? clamp(by[0], 30, s.w - 30) : s.w * 0.7, line]
    }
    if (!seen.length) return [s.w * 0.6, s.h * 0.45]
    seen.sort((a, b) => a[1] - b[1])
    return seen[Math.floor(now / 1000 / STAY) % seen.length]
  }

  const tick = (now) => {
    raf = 0
    if (stopped) return
    s.dt = still ? 0.016 : Math.min(0.05, (now - last) / 1000 || 0.016)
    last = now
    if (!still) s.t += s.dt
    s.frame++
    if (Math.abs(window.scrollY - s.scroll) > 1) moved = now
    s.scroll = window.scrollY

    // read
    let goal
    const held = target && (touch ? now < touchUntil : still || now - moved < ALONE * 1000)
    if (focused?.isConnected) {
      const r = focused.getBoundingClientRect()
      goal = [r.left + Math.min(r.width / 2, 160), r.top + r.height / 2]
    } else if (held) goal = target
    else goal = resting(now)

    const live = []
    for (const sub of subs) if (sub.visible) live.push([sub, sub.el.getBoundingClientRect()])

    const pace = held && !focused ? 8 : swept ? 1.9 : 3.2
    const k = still ? 1 : 1 - Math.exp(-s.dt * pace)
    const px = s.x
    const py = s.y
    s.x += (goal[0] + (still ? 0 : Math.sin(s.t * 0.7) * 9) - s.x) * k
    s.y += (goal[1] + (still ? 0 : Math.cos(s.t * 0.9) * 7) - s.y) * k
    s.idle = Math.hypot(s.x - px, s.y - py) > 0.9 ? 0 : s.idle + s.dt
    s.hold += ((s.idle > 0.7 && swept ? 1 : 0) - s.hold) * (still ? 1 : 1 - Math.exp(-s.dt * 2.2))

    const mid = s.scroll + s.h * 0.6
    let at = sections[0]
    for (const sec of sections) if (sec.top <= mid) at = sec
    if (at !== here) {
      here = at
      let state = 'past'
      for (const sec of sections) {
        if (sec === at) state = 'ahead'
        sec.el.dataset.here = sec === at ? 'now' : state
      }
      root.dataset.room = at?.el.id || ''
    }
    if (at) {
      const q = still ? 1 : 1 - Math.exp(-s.dt * 1.8)
      s.glow += (at.glow - s.glow) * q
      s.fog += (at.fog - s.fog) * q
      s.dawn += (at.dawn - s.dawn) * q
    }
    s.lit += (litTarget - s.lit) * (still ? 1 : 1 - Math.exp(-s.dt * 3))

    // write
    reading = false
    for (const [sub, rect] of live) sub.fn(s, rect)
    s.hush += ((reading ? 1 : 0) - s.hush) * (still ? 1 : 1 - Math.exp(-s.dt * 5))

    if (!still) wake()
  }

  const wake = () => {
    if (!raf && !stopped && !document.hidden) raf = requestAnimationFrame(tick)
  }

  const take = (x, y) => {
    target = [x, y]
    moved = performance.now()
    wake()
  }
  const onMove = (e) => {
    if (e.pointerType === 'touch') return
    focused = null
    take(e.clientX, e.clientY)
  }
  // touch events keep coming while the page scrolls under the finger; pointer events do not
  const onTouch = (e) => {
    const f = e.touches[0]
    if (!f) return
    focused = null
    touchUntil = Infinity
    take(f.clientX, f.clientY)
  }
  const onLift = () => {
    touchUntil = performance.now() + 900
  }
  const onLeave = () => {
    if (!still) target = null
  }
  const onFocus = (e) => {
    focused = e.target.matches(':focus-visible') ? e.target : null
    wake()
  }
  const onBlur = () => {
    focused = null
  }
  const onVisible = () => {
    if (document.hidden) {
      cancelAnimationFrame(raf)
      raf = 0
    } else {
      last = performance.now()
      wake()
    }
  }

  const page = document.documentElement
  const quiet = { passive: true }
  window.addEventListener('pointermove', onMove, quiet)
  window.addEventListener('pointerdown', onMove, quiet)
  window.addEventListener('touchstart', onTouch, quiet)
  window.addEventListener('touchmove', onTouch, quiet)
  window.addEventListener('touchend', onLift, quiet)
  window.addEventListener('touchcancel', onLift, quiet)
  window.addEventListener('scroll', wake, quiet)
  window.addEventListener('resize', measure)
  page.addEventListener('pointerleave', onLeave)
  root.addEventListener('focusin', onFocus)
  root.addEventListener('focusout', onBlur)
  document.addEventListener('visibilitychange', onVisible)
  const ro = new ResizeObserver(measure)
  ro.observe(root)
  measure()
  last = performance.now()

  const api = {
    state: s,
    still,
    // `always` is for things that travel with the light and so are never out of view
    on(el, fn, always) {
      const sub = { el, fn, visible: !!always }
      subs.add(sub)
      if (always) return () => subs.delete(sub)
      if (!byEl.has(el)) byEl.set(el, new Set())
      byEl.get(el).add(sub)
      // re-observing makes the observer report the current state again
      io.unobserve(el)
      io.observe(el)
      return () => {
        subs.delete(sub)
        const set = byEl.get(el)
        set?.delete(sub)
        if (set && !set.size) {
          byEl.delete(el)
          io.unobserve(el)
        }
      }
    },
    setLit(v) {
      litTarget = v ? 1 : 0
      wake()
    },
    wake,
    destroy() {
      stopped = true
      offs.forEach((off) => off())
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onMove)
      window.removeEventListener('touchstart', onTouch)
      window.removeEventListener('touchmove', onTouch)
      window.removeEventListener('touchend', onLift)
      window.removeEventListener('touchcancel', onLift)
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', measure)
      page.removeEventListener('pointerleave', onLeave)
      root.removeEventListener('focusin', onFocus)
      root.removeEventListener('focusout', onBlur)
      document.removeEventListener('visibilitychange', onVisible)
      subs.clear()
    },
  }

  // Everything marked data-lamp gets the light's position in its own box.
  const offs = [...root.querySelectorAll('[data-lamp]')].map((el) => {
    let far = false
    return api.on(el, (st, r) => {
      const dx = Math.max(r.left - st.x, 0, st.x - r.right)
      const dy = Math.max(r.top - st.y, 0, st.y - r.bottom)
      const away = Math.hypot(dx, dy) > FAR
      if (away && far) return
      far = away
      el.style.setProperty('--lx', `${(st.x - r.left).toFixed(1)}px`)
      el.style.setProperty('--ly', `${(st.y - r.top).toFixed(1)}px`)
    })
  })
  // Running text brightens as the light comes close, and more when it is held
  // there. The light itself drops, so the words stay readable with the flame
  // right behind them.
  root.querySelectorAll('main p:not([aria-hidden]), main [data-read]').forEach((el) => {
    let was = 0
    offs.push(
      api.on(el, (st, r) => {
        const dx = Math.max(r.left - st.x, 0, st.x - r.right)
        const dy = Math.max(r.top - st.y, 0, st.y - r.bottom)
        const by = clamp(1.35 - Math.hypot(dx, dy) / 130)
        if (by > 0.85) reading = true
        const near = Math.round(by * (0.6 + 0.4 * st.hold) * 20) / 20
        if (near === was) return
        was = near
        el.style.setProperty('--near', near)
      })
    )
  })
  // Things that open as the flame comes near.
  root.querySelectorAll('[data-opens]').forEach((el) => {
    offs.push(
      api.on(el, (st, r) => {
        const near = st.x > r.left - 50 && st.x < r.right + 50 && st.y > r.top - 40 && st.y < r.bottom + 40
        if (String(near) !== el.dataset.near) el.dataset.near = near
      })
    )
  })
  return api
}

// Run fn(state, rect) each frame while the element is near the viewport.
export function useLampFrame(ref, fn, always = false) {
  const { lamp } = useLamp()
  const latest = useRef(fn)
  useEffect(() => {
    latest.current = fn
  })
  useEffect(() => {
    if (!lamp || !ref.current) return
    return lamp.on(ref.current, (s, r) => latest.current(s, r), always)
  }, [lamp, ref, always])
}

// Size a 2D canvas to its box, device pixel ratio capped at 2.
export function fitCanvas(canvas, w, h) {
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const W = Math.round(w * dpr)
  const H = Math.round(h * dpr)
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W
    canvas.height = H
  }
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return ctx
}

export { clamp }
