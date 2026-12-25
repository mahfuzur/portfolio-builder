// The wall: which sheet is up, how far its bar has slid, which of its lines is being proved, and the wedge that
// wipes from one sheet to the next. All of it follows from one number, how far the page is scrolled, so the wheel,
// a finger, the keys, the squares and the lines on a sheet can never disagree.
import { useCallback, useEffect, useRef, useState } from 'react'

// lengths along the page, in screens
const ALONE = 0.12 // the slogan by itself
const SLIDE = 0.55 // the bar slides
const HOLD = 0.8 // the box can be read
const LINE = 0.45 // each further line on the sheet
const WIPE = 500

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const pin = (n) => `${Math.round(n * 10) / 10}px`
const polygon = (pts) => `polygon(${pts.map(([x, y]) => `${pin(x)} ${pin(y)}`).join(',')})`

export function useWall(sheets, rtl) {
  const root = useRef(null)
  const stage = useRef(null)
  const track = useRef(null)
  const wedge = useRef(null)
  const probe = useRef(null)
  const els = useRef([])
  const plan = useRef({ starts: [], total: 0, vh: 1 })
  const now = useRef({ at: 0, line: 0, r: 0 })
  const shown = useRef(null)
  const anims = useRef([])
  const glide = useRef(0)
  const later = useRef(0)
  const [live, setLive] = useState(false)
  const [still, setStill] = useState(false)
  const [at, setAt] = useState(0)
  const [line, setLine] = useState(0)

  // Posters are only pinned where there is height for one; otherwise the page stays one long wall.
  useEffect(() => {
    const tall = window.matchMedia('(min-height: 560px)')
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const read = () => {
      setLive(tall.matches)
      setStill(calm.matches)
    }
    read()
    tall.addEventListener('change', read)
    calm.addEventListener('change', read)
    return () => {
      tall.removeEventListener('change', read)
      calm.removeEventListener('change', read)
    }
  }, [])

  const lines = (i) => sheets[i].items.length
  const stop = useCallback((i, k = 0) => {
    const { starts, vh } = plan.current
    if (!sheets[i].items.length) return starts[i] + 0.2 * vh
    return starts[i] + (ALONE + SLIDE + (k ? 0.18 + LINE * (k - 0.5) : 0.05)) * vh
  }, [sheets])

  const cancel = useCallback(() => {
    cancelAnimationFrame(glide.current)
    clearTimeout(later.current)
  }, [])
  const slideTo = useCallback((y, ms) => {
    cancelAnimationFrame(glide.current)
    const from = window.scrollY
    if (still || Math.abs(y - from) < 2) return window.scrollTo(0, y)
    let t0 = 0
    const step = (t) => {
      t0 = t0 || t
      const k = clamp((t - t0) / ms, 0, 1)
      window.scrollTo(0, from + (y - from) * (k * k * (3 - 2 * k)))
      if (k < 1) glide.current = requestAnimationFrame(step)
    }
    glide.current = requestAnimationFrame(step)
  }, [still])

  // Go to a sheet and uncover its box. However far away it is, that is one wipe.
  const go = useCallback((i, k = 0) => {
    if (!live) return els.current[i]?.scrollIntoView({ block: 'start' })
    cancel()
    const top = track.current.getBoundingClientRect().top + window.scrollY
    if (i === now.current.at) return slideTo(top + stop(i, k), now.current.r < 1 ? 700 : 250)
    if (still) return window.scrollTo(0, top + stop(i, k))
    window.scrollTo(0, top + plan.current.starts[i] + 2)
    later.current = setTimeout(() => slideTo(top + stop(i, k), 700), WIPE + 60)
  }, [live, still, stop, slideTo, cancel])

  // scroll -> sheet, bar and line
  useEffect(() => {
    if (!live) {
      els.current.forEach((el) => el?.style.removeProperty('--r'))
      return
    }
    const measure = () => {
      const vh = probe.current.offsetHeight || window.innerHeight
      let y = 0
      const starts = sheets.map((_, i) => {
        const start = y
        const n = lines(i)
        const last = i === sheets.length - 1
        y += (n ? ALONE + SLIDE + (n - 1) * LINE + (last ? 0.25 : HOLD) : last ? 0.05 : 0.9) * vh
        return start
      })
      plan.current = { starts, total: y, vh }
      track.current.style.height = `${Math.round(y + stage.current.offsetHeight)}px`
    }
    const read = () => {
      const { starts, vh } = plan.current
      const pos = Math.max(0, -track.current.getBoundingClientRect().top)
      let i = starts.length - 1
      while (i > 0 && pos < starts[i]) i--
      const p = (pos - starts[i]) / vh
      const n = lines(i)
      const r = still || !n ? 1 : clamp((p - ALONE) / SLIDE, 0, 1)
      const k = clamp(Math.floor((p - ALONE - SLIDE - 0.18) / LINE) + 1, 0, Math.max(0, n - 1))
      els.current.forEach((el, j) => el?.style.setProperty('--r', j === i ? r.toFixed(4) : j < i ? '1' : still ? '1' : '0'))
      now.current = { at: i, line: k, r }
      setAt(i)
      setLine(k)
    }
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(read)
    }
    let width = window.innerWidth
    const onResize = () => {
      // turning a tablet or dragging the window keeps the same sheet up
      const { at: i, line: k, r } = now.current
      measure()
      if (window.innerWidth !== width) {
        width = window.innerWidth
        const top = track.current.getBoundingClientRect().top + window.scrollY
        window.scrollTo(0, top + (r === 1 && (i || window.scrollY) ? stop(i, k) : plan.current.starts[i] + (ALONE + SLIDE * r) * plan.current.vh * (i || r ? 1 : 0)))
      }
      read()
    }
    measure()
    read()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    window.addEventListener('wheel', cancel, { passive: true })
    window.addEventListener('touchstart', cancel, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      cancel()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('wheel', cancel)
      window.removeEventListener('touchstart', cancel)
    }
  }, [live, still, sheets, stop, cancel])

  // the wipe
  useEffect(() => {
    if (!live) {
      shown.current = null
      els.current.forEach((el) => el?.removeAttribute('data-state'))
      return
    }
    const from = shown.current
    shown.current = at
    for (const a of anims.current) {
      // cancelling reports back late, when the next wedge is already on its way
      a.onfinish = null
      a.cancel()
    }
    wedge.current.style.display = 'none'
    anims.current = []
    const settle = () => {
      els.current.forEach((el, i) => {
        if (i === shown.current) el?.setAttribute('data-state', 'up')
        else el?.removeAttribute('data-state')
      })
    }
    settle()
    if (from === null || from === at || still) return
    const under = els.current[from]
    const over = els.current[at]
    if (!under || !over?.animate) return
    under.setAttribute('data-state', 'under')

    const { offsetWidth: w, offsetHeight: h } = stage.current
    const tilt = parseFloat(getComputedStyle(root.current).getPropertyValue('--a')) * (Math.PI / 180)
    // the way up the slope, turned round when the visitor goes back
    const way = at > from ? 1 : -1
    const e = [Math.cos(tilt) * (rtl ? -1 : 1) * way, -Math.sin(tilt) * way]
    const n = [-e[1], e[0]]
    const along = [[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => x * e[0] + y * e[1])
    const across = [[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => x * n[0] + y * n[1])
    const [min, max] = [Math.min(...along), Math.max(...along)]
    const mid = (Math.min(...across) + Math.max(...across)) / 2
    const half = (Math.max(...across) - Math.min(...across)) / 2 + 4
    const nose = (max - min) * 0.5
    const body = (max - min) * 0.14
    const spot = (u, v) => [u * e[0] + (mid + v) * n[0], u * e[1] + (mid + v) * n[1]]
    const shape = (tip) => polygon([spot(tip, 0), spot(tip - nose, half), spot(tip - nose - body, half), spot(tip - nose - body, -half), spot(tip - nose, -half)])
    const behind = (tip) => {
      const c = tip - nose - body * 0.6
      return polygon([spot(c, half * 2), spot(c, -half * 2), spot(c - max + min - nose * 4, -half * 2), spot(c - max + min - nose * 4, half * 2)])
    }
    const run = [min, max + nose + body]
    const timing = { duration: WIPE, easing: 'linear' }
    wedge.current.style.display = 'block'
    anims.current = [
      wedge.current.animate({ clipPath: run.map(shape) }, timing),
      over.animate({ clipPath: run.map(behind) }, timing),
    ]
    const end = () => {
      wedge.current && (wedge.current.style.display = 'none')
      settle()
    }
    anims.current[0].onfinish = end
  }, [at, live, still, rtl])

  // keys move sheet by sheet; the first press on a covered sheet uncovers it
  useEffect(() => {
    if (!live) return
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      const t = e.target
      if (t.closest?.('input, textarea, select, [contenteditable="true"]')) return
      if (e.key === ' ' && t.closest?.('a, button')) return
      const pane = t.closest?.('[data-pane]')
      if (pane && pane.scrollHeight > pane.clientHeight + 2) return
      const { at: i, r } = now.current
      const ahead = rtl ? 'ArrowLeft' : 'ArrowRight'
      const back = rtl ? 'ArrowRight' : 'ArrowLeft'
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ahead || (e.key === ' ' && !e.shiftKey)) {
        if (r < 1) go(i)
        else if (i < sheets.length - 1) go(i + 1)
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === back || (e.key === ' ' && e.shiftKey)) {
        if (i > 0) go(i - 1)
        else {
          cancel()
          slideTo(0, 500)
        }
      } else if (e.key === 'Home') go(0)
      else if (e.key === 'End') go(sheets.length - 1)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [live, rtl, sheets, go, slideTo, cancel])

  return { root, stage, track, wedge, probe, els, live, still, at, line, go, now }
}
