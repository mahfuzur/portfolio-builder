// The slow lens. Everything on the page is placed from one number, how far it has been scrolled,
// so when the hand stops, everything stops.
//
//   lens   wide and tall enough: scenes are pinned one over another, two screens of scroll from one to the next
//   flow   a phone: scenes keep their natural height and swell as they pass; only the last one is pinned
//   still  reduced motion: nothing scales, scenes simply follow one another
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

const HALF = 1.5 // screens a scene stays pinned on either side of its midpoint
const ENDING = { lens: 2.1, flow: 1.3 } // screens of push into the last plate (the CSS holds the same numbers)

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (t) => t * t * (3 - 2 * t)
const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

// x is how many screens a scene is before (-) or past (+) its midpoint
const textScale = (x) => 1 + x * (x < 0 ? 0.12 : 0.1) * (1 / HALF)
const plateScale = (x) => 1 + x * (x < 0 ? 0.3 : 0.36) * (1 / HALF)
// Scenes cross over in the middle third of a handover. The plates melt through each other;
// the words change places, so that two headlines are never read at once.
const third = (x) => clamp((Math.abs(x) - 5 / 6) * 3)
const plateSeen = (x) => 1 - smooth(third(x))
const textSeen = (x) => 1 - smooth(clamp(third(x) * 1.9))

export function useLens(root, content) {
  const [mode, setMode] = useState(null)
  const [current, setCurrent] = useState(0)
  const [ground, setGround] = useState(false)
  const api = useRef({})

  useLayoutEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const room = window.matchMedia('(min-width: 700px) and (min-height: 560px)')
    const pick = () => setMode(calm.matches ? 'still' : room.matches ? 'lens' : 'flow')
    pick()
    calm.addEventListener('change', pick)
    room.addEventListener('change', pick)
    return () => {
      calm.removeEventListener('change', pick)
      room.removeEventListener('change', pick)
    }
  }, [])

  useLayoutEffect(() => {
    if (!mode) return
    const el = root.current
    const scenes = [...el.querySelectorAll('[data-scene]')].map((node) => ({
      node,
      stage: node.querySelector('[data-stage]'),
      text: node.querySelector('[data-text]'),
      inner: node.querySelector('[data-inner]'),
      head: node.querySelector('[data-head]'),
      plate: node.querySelector('[data-layer]'),
      end: node.dataset.scene === 'contact',
    }))
    const probe = el.querySelector('[data-probe]')
    const line = el.querySelector('[data-line]')
    const me = api.current
    let raf = 0
    let trip = 0
    let timer = 0
    let vh = 1
    let wide = false
    let where = { i: 0, x: 0 }
    let drawn = null

    const pinned = (s) => mode === 'lens' || (mode === 'flow' && s.end)

    const measure = () => {
      vh = probe.offsetHeight || window.innerHeight
      wide = window.innerWidth >= 1024
      for (const s of scenes) {
        s.over = pinned(s) ? Math.max(0, s.inner.offsetHeight - vh) : 0
        s.node.style.setProperty('--over', `${s.over}px`)
        s.node.toggleAttribute('data-long', s.over > 0)
      }
      const y = window.scrollY
      const max = document.documentElement.scrollHeight - vh
      for (const s of scenes) {
        const box = s.node.getBoundingClientRect()
        s.top = box.top + y
        s.height = box.height
        if (!pinned(s)) {
          s.stops = [Math.min(max, s.top)]
          for (let k = s.top + 0.8 * vh; k < s.top + s.height - vh * 0.98; k += 0.8 * vh) s.stops.push(k)
        } else {
          s.mid = s === scenes[0] && !s.end ? s.top : s.top + (s.end ? ENDING[mode] : HALF) * vh
          s.stops = [s.mid]
          for (let k = 0.7 * vh; k < s.over + 0.7 * vh; k += 0.7 * vh) if (s.over) s.stops.push(s.mid + Math.min(k, s.over))
        }
        if (s.end) {
          // how large the disc must be before its edge has passed every corner
          const w = window.innerWidth
          const layer = s.plate.offsetWidth
          const cx = s.plate.offsetLeft + layer / 2
          const cy = s.plate.offsetTop + s.plate.offsetHeight / 2
          s.full = (Math.hypot(Math.max(cx, w - cx), Math.max(cy, vh - cy)) / (layer * 0.42)) * 1.06
        }
      }
      drawn = null
    }

    const dress = (s, x, pan) => {
      const near = Math.abs(x) < 1.25
      if (s.near !== near) {
        s.near = near
        s.node.dataset.near = near
      }
      if (!near) {
        s.text.style.opacity = 0
        s.stage.style.pointerEvents = 'none'
        return
      }
      const seen = textSeen(x)
      s.text.style.opacity = seen.toFixed(3)
      if (s.plate) s.plate.style.opacity = plateSeen(x).toFixed(3)
      s.stage.style.pointerEvents = seen > 0.5 ? '' : 'none'
      move(s, x, pan)
    }
    const move = (s, x, pan) => {
      s.text.style.transformOrigin = `50% ${(vh * 0.46 + pan).toFixed(1)}px`
      s.text.style.transform = `translate3d(0, ${(-pan).toFixed(1)}px, 0) scale(${textScale(x).toFixed(4)})`
      // beside a text longer than the screen the headline stays where it is
      if (s.head) s.head.style.transform = wide && s.over && s.node.dataset.scene !== 'contact' ? `translateY(${(pan - s.over).toFixed(1)}px)` : ''
      if (s.plate) s.plate.style.transform = `scale(${plateScale(x).toFixed(4)})`
    }

    // the ending: the push goes on into the last plate until its tone is the ground
    const close = (s, y) => {
      const from = mode === 'lens' ? -2.1 : -1.25
      const d = (y - s.mid) / vh
      const u = clamp((d - from) / (-0.5 - from))
      const start = 0.78
      s.plate.style.transform = `scale(${(start * (s.full / start) ** (u ** 1.25)).toFixed(4)})`
      s.plate.style.opacity = mode === 'lens' ? smooth(clamp((d + 11 / 6 + 0.06) * 3)).toFixed(3) : 1
      if (s.shade) s.shade.style.opacity = (1 - smooth(clamp((u - 0.35) / 0.55))).toFixed(3)
      const full = u > 0.995
      s.stage.dataset.full = full
      s.node.dataset.near = true
      const said = smooth(clamp((d + 0.5) / 0.38))
      const pan = clamp(y - s.mid, 0, s.over)
      s.text.style.opacity = said.toFixed(3)
      s.text.style.pointerEvents = said > 0.5 ? '' : 'none'
      s.stage.style.pointerEvents = said > 0.5 ? '' : 'none'
      s.text.style.transformOrigin = `50% ${(vh * 0.46 + pan).toFixed(1)}px`
      s.text.style.transform = `translate3d(0, ${(-pan).toFixed(1)}px, 0) scale(${(1 + clamp(d, -1, 0) * 0.16).toFixed(4)})`
      setGround(u > 0.9)
    }

    const draw = () => {
      raf = 0
      const y = window.scrollY
      if (y === drawn) return
      drawn = y
      let now = 0
      scenes.forEach((s, i) => {
        if (mode === 'still') {
          if (y >= s.top - vh * 0.5) now = i
          if (s.end) setGround(y >= s.top - vh * 0.1)
          return
        }
        if (s.end) {
          if (y >= s.mid - vh * 0.7) now = i
          return close(s, y)
        }
        if (mode === 'lens') {
          const pan = clamp(y - s.mid, 0, s.over)
          const x = (y - s.mid - pan) / vh
          if (i === 0 || x >= -1) {
            now = i
            where = { i, x, pan }
          }
          return dress(s, x, pan)
        }
        // flow: a scene swells as it comes up the screen and again as it leaves by the top
        const top = s.top - y
        const bottom = top + s.height
        const near = top < vh * 1.2 && bottom > -vh * 0.2
        if (s.near !== near) {
          s.near = near
          s.node.dataset.near = near
        }
        if (top <= vh * 0.5) now = i
        if (!near) return
        const come = i ? clamp(top / vh) : 0
        const gone = clamp((vh - bottom) / vh)
        const x = (gone - come) * 1.15
        s.stage.style.opacity = Math.min(1 - 0.75 * smooth(clamp((come - 0.6) / 0.4)), 1 - smooth(clamp((gone - 0.45) / 0.5))).toFixed(3)
        s.text.style.transform = `scale(${(1 + x * 0.075).toFixed(4)})`
        if (s.plate) s.plate.style.transform = `scale(${plateScale(x).toFixed(4)})`
      })
      if (!scenes.some((s) => s.end)) setGround(false)
      setCurrent(now)
      const max = document.documentElement.scrollHeight - vh
      line.style.transform = `scaleX(${max > 0 ? clamp(y / max).toFixed(4) : 0})`
    }
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(draw)
    }

    const halt = () => {
      cancelAnimationFrame(trip)
      clearTimeout(timer)
      trip = 0
      me.target = null
      delete el.dataset.away
    }
    const glide = (to, time) => {
      const from = window.scrollY
      const t0 = performance.now()
      const tick = (t) => {
        const k = clamp((t - t0) / time)
        window.scrollTo({ top: from + (to - from) * inOut(k), behavior: 'instant' })
        if (k < 1) trip = requestAnimationFrame(tick)
        else halt()
      }
      trip = requestAnimationFrame(tick)
    }
    // a neighbour is reached by one push; for a far scene the page thins out and the push starts close to it
    me.go = (to, instant) => {
      halt()
      const y = window.scrollY
      const gap = Math.abs(to - y) / vh
      if (gap < 0.01) return
      if (instant || mode === 'still') return window.scrollTo({ top: to, behavior: 'instant' })
      me.target = to
      if (gap < 3.2) return glide(to, 700 + gap * 420)
      el.dataset.away = true
      timer = setTimeout(() => {
        window.scrollTo({ top: to - Math.sign(to - y) * vh * 0.75, behavior: 'instant' })
        delete el.dataset.away
        glide(to, 1300)
      }, 380)
    }
    me.scene = (i, instant) => scenes[i] && me.go(scenes[i].stops[0], instant)
    me.step = (way) => {
      const y = me.target ?? window.scrollY
      const stops = scenes.flatMap((s) => s.stops)
      const to = way > 0 ? stops.find((k) => k > y + 4) : stops.findLast((k) => k < y - 4)
      if (to !== undefined) me.go(to)
      return to !== undefined
    }
    me.edge = (end) => me.go(end ? scenes.at(-1).stops.at(-1) : 0)

    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      const t = e.target
      if (t.closest?.('input, textarea, select, [contenteditable]') || (e.key === ' ' && t.closest?.('button'))) return
      const way = { ' ': e.shiftKey ? -1 : 1, PageDown: 1, ArrowDown: 1, PageUp: -1, ArrowUp: -1 }[e.key]
      if (way) {
        e.preventDefault()
        me.step(way)
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault()
        me.edge(e.key === 'End')
      }
    }
    // tabbing to a word in a scene that is not on screen brings that scene
    const onFocus = (e) => {
      const node = e.target.closest?.('[data-scene]')
      const i = scenes.findIndex((s) => s.node === node)
      if (i < 0 || !pinned(scenes[i]) || me.target != null) return
      const s = scenes[i]
      const y = window.scrollY
      if (Math.abs(y - s.mid) > vh * 0.7 + s.over || (s.end && y < s.mid - vh * 0.1)) me.go(s.mid, true)
    }
    const resize = () => {
      const was = where
      const held = mode === 'lens' && vh !== probe.offsetHeight && window.scrollY > 0 ? scenes[was.i] : null
      measure()
      if (held) window.scrollTo({ top: held.mid + was.x * vh, behavior: 'instant' })
      draw()
    }

    for (const s of scenes) if (s.end) s.shade = s.node.querySelector('[data-shade]')
    measure()
    draw()
    const hash = decodeURIComponent(window.location.hash.slice(1))
    const asked = hash ? scenes.findIndex((s) => s.node.id === hash) : -1
    if (asked > 0) me.scene(asked, true)

    const watch = new ResizeObserver(resize)
    watch.observe(probe)
    for (const s of scenes) watch.observe(s.inner)
    window.addEventListener('scroll', ask, { passive: true })
    window.addEventListener('wheel', halt, { passive: true })
    window.addEventListener('touchstart', halt, { passive: true })
    window.addEventListener('keydown', onKey)
    el.addEventListener('focusin', onFocus)
    return () => {
      halt()
      cancelAnimationFrame(raf)
      watch.disconnect()
      window.removeEventListener('scroll', ask)
      window.removeEventListener('wheel', halt)
      window.removeEventListener('touchstart', halt)
      window.removeEventListener('keydown', onKey)
      el.removeEventListener('focusin', onFocus)
      for (const s of scenes) {
        for (const n of [s.stage, s.text, s.head, s.plate, s.shade]) n?.removeAttribute('style')
        s.node.style.removeProperty('--over')
        s.node.removeAttribute('data-long')
        delete s.stage.dataset.full
        s.near = undefined
      }
    }
  }, [mode, root, content])

  const go = useCallback((i) => api.current.scene?.(i), [])
  return { mode, current, ground, go }
}

// the page behind the design takes its colour, for when it is pulled past its end
export function useBackdrop(color) {
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = color
    return () => {
      document.body.style.background = before
    }
  }, [color])
}
