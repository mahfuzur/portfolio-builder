// The scroll is a hand on the light. This turns the scroll position into the state of every scene:
// how far the beam has gone, which card is up, where the camera stands. Values that change with every
// frame go straight onto the elements; React only hears when the scene or the beat changes.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LEAD } from './script'

const clamp = (n) => Math.min(1, Math.max(0, n))
const ease = (n) => {
  const x = clamp(n)
  return x * x * (3 - 2 * x)
}
const mix = (a, b, t) => a + (b - a) * t
const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

// The beam comes in from one side, dwells in the middle, and leaves by the other.
function sweep(p, last) {
  if (p < 0.24) return mix(-1.05, -0.14, 1 - (1 - p / 0.24) ** 2)
  if (p < 0.8 || last) return mix(-0.14, last ? 0 : 0.14, ease((p - 0.24) / 0.56))
  return mix(0.14, 1.05, ((p - 0.8) / 0.2) ** 2)
}

function reading(scene, y, last) {
  const local = y - scene.start
  const p = clamp(local / scene.len)
  const k = Math.min(scene.beats - 1, Math.max(0, Math.floor((local - LEAD) / scene.step)))
  const f = clamp((local - LEAD - k * scene.step) / scene.step)
  const cam = k + (k < scene.beats - 1 ? ease((f - 0.82) / 0.18) : 0)
  const end = k === scene.beats - 1
  const rise = ease((f - 0.3) / 0.16)
  return {
    p,
    cam,
    beat: Math.round(cam),
    // the corridor already has a little of it on one wall before anybody moves
    beam: scene.kind === 'door' ? Math.max(sweep(p, last), -0.56) : scene.items ? mix(-1.05, 0, ease(p / 0.08)) + (f - 0.5) * 0.2 : sweep(p, last),
    lit: scene.items ? 1 : ease((p - 0.14) / (scene.kind === 'case' ? 0.46 : 0.3)),
    // on a phone the typed card is laid over the title card once the narrator has finished
    up: scene.items ? Math.min(rise, end ? 1 : 1 - ease((f - 0.9) / 0.1)) : end ? rise : 0,
    zoom: scene.kind === 'door' ? 1 + 0.2 * p + 1.9 * clamp((p - 0.74) / 0.26) ** 2 : 1 + 0.05 * p,
  }
}

export function useReel(scenes) {
  const root = useRef(null)
  const track = useRef(null)
  const parts = useRef([])
  const [live, setLive] = useState(false)
  const [now, setNow] = useState({ scene: 0, beats: {} })
  const api = useRef({ go() {} })

  useLayout(() => setLive(true), [])

  useLayout(() => {
    if (!live) return
    const el = track.current
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const narrow = window.matchMedia('(max-width: 599px)')
    let frame = 0
    let tween = 0
    let y = null
    let key = ''
    let screen = 1
    let top = 0

    const measure = () => {
      screen = el.firstElementChild.clientHeight || window.innerHeight
      top = el.getBoundingClientRect().top + window.scrollY
    }
    const target = () => Math.max(0, (window.scrollY - top) / screen)

    // on a phone: does this typed card, once up, lie over what the narrator is saying?
    const crowd = (i, n) => {
      const node = parts.current[i]
      const card = node?.querySelectorAll('[data-typed]')[n]
      const words = node?.querySelector('[data-words]')
      if (card && words) node.toggleAttribute('data-over', narrow.matches && card.offsetHeight + 24 > screen - words.offsetTop - words.offsetHeight)
    }

    const paint = () => {
      const cut = still.matches
      const states = scenes.map((x, i) => (i === 0 ? 1 : cut ? (y >= x.start - 0.001 ? 1 : 0) : ease((y - x.start + 0.11) / 0.22)))
      let active = 0
      states.forEach((o, i) => o >= 0.5 && (active = i))
      const beats = {}
      scenes.forEach((x, i) => {
        const node = parts.current[i]
        if (!node) return
        const seen = states[i] > 0 && !(states[i + 1] >= 1)
        // a scene is drawn while it can be seen, and a moment before
        node.toggleAttribute('data-near', seen || (y < x.start && y > x.start - 0.4))
        node.toggleAttribute('data-on', i === active)
        node.style.opacity = seen ? states[i] : 0
        if (!seen) return
        const r = reading(x, y, i === scenes.length - 1)
        beats[i] = r.beat
        const v = node.style
        v.setProperty('--beam', cut ? 0 : r.beam.toFixed(4))
        v.setProperty('--lit', cut ? 1 : r.lit.toFixed(3))
        v.setProperty('--up', cut ? (r.up > 0.5 ? 1 : 0) : r.up.toFixed(3))
        v.setProperty('--cam', cut ? r.beat : r.cam.toFixed(4))
        v.setProperty('--zoom', cut ? 1 : r.zoom.toFixed(4))
      })
      const next = `${active}/${JSON.stringify(beats)}`
      if (next !== key) {
        key = next
        for (const i of Object.keys(beats)) crowd(i, scenes[i].items ? beats[i] : 0)
        setNow((old) => ({ scene: active, beats: { ...old.beats, ...beats } }))
      }
    }

    const step = () => {
      const goal = target()
      // a lamp has weight: it follows the hand and settles
      y = y === null || still.matches || Math.abs(goal - y) < 0.0006 || Math.abs(goal - y) > 6 ? goal : y + (goal - y) * 0.16
      paint()
      frame = y === goal ? 0 : requestAnimationFrame(step)
    }
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step)
    }

    const stopTween = () => {
      cancelAnimationFrame(tween)
      tween = 0
    }
    const scrollTo = (screens) => {
      stopTween()
      const to = Math.round(top + screens * screen)
      const from = window.scrollY
      if (still.matches) return window.scrollTo(0, to)
      const far = Math.abs(to - from) / screen
      const time = Math.min(1700, 600 + far * 420)
      const began = performance.now()
      const run = (t) => {
        const q = ease((t - began) / time)
        window.scrollTo(0, from + (to - from) * q)
        tween = q < 1 ? requestAnimationFrame(run) : 0
      }
      tween = requestAnimationFrame(run)
    }
    // where a beat is best seen; a phone shows the title card first, so a jump lands before the typed card rises
    const stop = (i, beat = 0, open) => {
      const x = scenes[i]
      if (i === 0 && beat === 0) return 0
      const f = narrow.matches && !open ? 0.2 : 0.62
      return x.start + LEAD + (Math.min(beat, x.beats - 1) + f) * x.step
    }
    const stops = scenes.flatMap((x, i) => Array.from({ length: x.beats }, (_, b) => [i, b]))

    api.current = {
      go: (i, beat = 0, open = false) => scrollTo(stop(i, beat, open)),
      by: (dir) => {
        const here = tween ? null : target()
        const list = stops.map(([i, b]) => stop(i, b))
        if (here === null) return
        const to = dir > 0 ? list.find((n) => n > here + 0.04) : list.filter((n) => n < here - 0.04).pop()
        if (to !== undefined) scrollTo(to)
      },
      edge: (end) => scrollTo(end ? stop(scenes.length - 1, scenes.at(-1).beats - 1, true) : 0),
    }

    const onResize = () => {
      measure()
      key = ''
      wake()
    }
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      const t = e.target
      if (t.closest?.('input, textarea, select, dialog, [contenteditable]')) return
      if (e.key === ' ' && t.closest?.('a, button')) return
      const rtl = root.current?.dir === 'rtl'
      const on = ['ArrowDown', 'PageDown', rtl ? 'ArrowLeft' : 'ArrowRight']
      const back = ['ArrowUp', 'PageUp', rtl ? 'ArrowRight' : 'ArrowLeft']
      const dir = on.includes(e.key) || (e.key === ' ' && !e.shiftKey) ? 1 : back.includes(e.key) || e.key === ' ' ? -1 : 0
      if (!dir && e.key !== 'Home' && e.key !== 'End') return
      // a long typed card scrolls by itself until it runs out
      const page = t.closest?.('[data-scrolls]')
      if (page && dir && (dir > 0 ? page.scrollTop + page.clientHeight < page.scrollHeight - 2 : page.scrollTop > 2)) return
      e.preventDefault()
      if (dir) api.current.by(dir)
      else api.current.edge(e.key === 'End')
    }

    const named = () => scenes.findIndex((x) => `#${x.id}` === window.location.hash)
    const onHash = () => named() >= 0 && api.current.go(named())

    measure()
    const wanted = named()
    if (wanted > 0) window.scrollTo(0, top + stop(wanted) * screen)
    y = target()
    paint()

    const watch = new ResizeObserver(onResize)
    watch.observe(el)
    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('resize', onResize)
    window.addEventListener('wheel', stopTween, { passive: true })
    window.addEventListener('touchstart', stopTween, { passive: true })
    window.addEventListener('keydown', onKey)
    window.addEventListener('hashchange', onHash)
    still.addEventListener('change', onResize)
    return () => {
      cancelAnimationFrame(frame)
      stopTween()
      watch.disconnect()
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('wheel', stopTween)
      window.removeEventListener('touchstart', stopTween)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('hashchange', onHash)
      still.removeEventListener('change', onResize)
    }
  }, [live, scenes])

  const go = useCallback((...where) => api.current.go(...where), [])
  return { root, track, parts, live, now, go }
}
