import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fontVars } from './fonts'
import { clamp, mix, thin, toCurve, toPath } from './geom'
import { areas, contours, makeLand } from './land'
import { SIZES, setLetters } from './lettering'
import { shaderRelief, stillRelief } from './relief'
import { isRtl, makeStory } from './story'
import { Body, Contact, Sign } from './Note'
import s from './map.module.css'

const COLORS = { paper: '#f4efe1', contour: '#a9713d', index: '#6b4423', water: '#6fa3bf', wood: '#cfdcb8', ink: '#26231f' }
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const glide = (t) => t * t * t * (t * (t * 6 - 15) + 10)
const FOLLOWS = { tarn: 'Next tarn', common: 'Next, the skills', hut: 'Next hut', summit: 'Next summit', pass: 'Next pass', view: 'Next, the view' }
const shape = (w) => (w < 640 ? 'phone' : w < 1000 ? 'tablet' : 'desk')
const way = (text) => (isRtl(text) ? 'rtl' : undefined)

/* ---------- the sheet as a plain drawing: what the server sends ---------- */

const STILL = { w: 1500, h: 1040 }
function drawStill(land, story) {
  const from = land.ridge[0]
  const x = clamp((story.rtl ? from[0] - STILL.w : from[0]) + (story.rtl ? 420 : -420), 0, Math.max(0, land.W - STILL.w))
  const y = clamp(from[1] - 640, 0, Math.max(0, land.H - STILL.h))
  const box = [x, y, x + STILL.w, y + STILL.h]
  const inside = (line) => line.some((p) => p[0] > box[0] - 60 && p[0] < box[2] + 60 && p[1] > box[1] - 60 && p[1] < box[3] + 60)
  const path = (lines, by = 0.8) => lines.filter(inside).map((l) => toPath(thin(l, by), x, y)).join('')
  const all = contours(land, box)
  const p = (cls, d) => (d ? `<path class="${cls}" d="${d}"/>` : '')
  const marks = story.stops.map((q, i) => [q.kind, land.spots[i].at[0] - x, land.spots[i].at[1] - y]).filter((m) => m[1] > 0 && m[1] < STILL.w && m[2] > 0 && m[2] < STILL.h)
  return (
    p(s.wood, path(areas(land, land.wood), 3)) +
    p(s.fine, path(all.filter((c) => c[0] % 5).map((c) => c[1]))) +
    p(s.dark, path(all.filter((c) => c[0] % 5 === 0).map((c) => c[1]))) +
    p(s.wet, path(areas(land, land.water))) +
    p(s.stream, path(land.streams, 2)) +
    p(s.ridge, path([land.ridge])) +
    p(s.top, marks.filter((m) => m[0] === 'summit').map((m) => `M${Math.round(m[1])} ${Math.round(m[2] - 9)}l9 15h-18z`).join('')) +
    p(s.top, marks.filter((m) => m[0] === 'hut').map((m) => `M${Math.round(m[1] - 6)} ${Math.round(m[2] - 6)}h12v12h-12z`).join(''))
  )
}

export default function ContourMap({ resume, settings }) {
  const story = useMemo(() => makeStory(resume, settings), [resume, settings])
  const land = useMemo(() => makeLand(story), [story])
  // a page that already holds the drawing keeps it, so it is not worked out a second time
  const still = useMemo(() => (typeof document !== 'undefined' && document.getElementsByClassName(s.still).length ? '' : drawStill(land, story)), [land, story])
  const colors = useMemo(() => Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v])), [settings])
  const drifts = settings?.drift !== false
  const { stops, contact } = story

  const [live, setLive] = useState(false) // false: the plain page
  const [flat, setFlat] = useState(false) // true: no shader, so the lines are drawn once
  const [size, setSize] = useState(null)
  const [letters, setSheetLetters] = useState(null)
  const [at, setAt] = useState(-1) // the stop last gone to
  const [open, setOpen] = useState(-1)
  const [seen, setSeen] = useState(() => new Set())
  const [held, setHeld] = useState(!drifts)
  const [about, setAbout] = useState(false) // the title block, unfolded on a phone
  const uid = useId().replace(/[^\w-]/g, '')

  const root = useRef(null)
  const map = useRef(null)
  const canvas = useRef(null)
  const moved = useRef(null)
  const noteEl = useRef(null)
  const head = useRef(null)
  const frame = useRef(null)
  const spotEls = useRef([])
  const relief = useRef(null)
  const cam = useRef({ x: 0, y: 0, vx: 0, vy: 0, room: 0, set: false })
  const trip = useRef(null)
  const ring = useRef({ x: 0, y: 0, t: -1 })
  const lit = useRef({ x: 0, y: 0, a: 0, to: 0 })
  const now = useRef({})
  const loop = useRef({ raf: 0, timer: 0, last: 0, time: 0, slow: 0 })
  const wantFocus = useRef(false)
  const quiet = useRef(false) // a click has just moved the map, so the focus it brings must not
  now.current = { ...now.current, size, open, at, held, land }

  /* ---------- drawing ---------- */

  const paint = useCallback(() => {
    const { size: v, land: l } = now.current
    const c = cam.current
    if (!v || !relief.current) return
    // while a note covers the foot of the window, the foot of the sheet may be drawn up from under it
    c.x = clamp(c.x, 0, l.W * v.k - v.w)
    c.y = clamp(c.y, 0, l.H * v.k - v.h + c.room)
    // whole device pixels keep the lettering sharp
    const x = Math.round(c.x * v.dpr) / v.dpr
    const y = Math.round(c.y * v.dpr) / v.dpr
    const r = ring.current
    const a = r.t < 0 ? 0 : (1 - r.t) ** 2.4
    relief.current.draw({ x, y, k: v.k, dpr: v.dpr, time: loop.current.time, sway: now.current.held ? 0 : 1, pull: [clamp(-c.vx * 7, -7, 7), clamp(-c.vy * 7, -7, 7)], ring: [r.x, r.y, a, r.t * 9], lit: [lit.current.x, lit.current.y, lit.current.a] })
    moved.current.style.transform = `translate3d(${-x}px, ${-y}px, 0)`
    map.current.style.setProperty('--bx', `${-x}px`)
    map.current.style.setProperty('--by', `${-y}px`)
    const f = frame.current
    if (f) {
      f.setAttribute('x', (x / v.k).toFixed(0))
      f.setAttribute('y', (y / v.k).toFixed(0))
      f.setAttribute('width', (v.w / v.k).toFixed(0))
      f.setAttribute('height', (v.h / v.k).toFixed(0))
    }
  }, [])

  // where on the screen the visitor looks: the middle of what no panel covers
  const middle = useCallback((noted) => {
    const v = now.current.size
    if (v.shape === 'phone') return [v.w / 2, noted ? 56 + (v.h * 0.44 - 56) / 2 : v.h * 0.47]
    if (v.shape === 'tablet') return [v.w / 2, noted ? v.h * 0.31 : v.h * 0.48]
    const mid = noted ? (360 + v.w - 420) / 2 : v.w * 0.54
    return [story.rtl ? v.w - mid : mid, v.h * 0.54]
  }, [story])

  const ripple = useCallback((i) => {
    if (isCalm() || !relief.current?.moves) return
    const [x, y] = now.current.land.spots[i].at
    ring.current = { x, y, t: 0 }
  }, [])

  const step = useCallback(
    (t) => {
      const l = loop.current
      l.raf = 0
      const dt = Math.min(64, t - (l.last || t))
      l.last = t
      const c = cam.current
      const { size: v, land: g, held: stillness } = now.current
      if (!v) return
      let busy = false
      const f = trip.current
      if (f) {
        busy = true
        f.start ??= t
        const p = clamp((t - f.start) / f.ms)
        const e = glide(p)
        // the way runs along the ridge; what lies off it is added on
        const [rx, ry] = g.along(mix(f.u0, f.u1, e))
        const nx = (rx + mix(f.off0[0], f.off1[0], e)) * v.k - mix(f.eye0[0], f.eye1[0], e)
        const ny = (ry + mix(f.off0[1], f.off1[1], e)) * v.k - mix(f.eye0[1], f.eye1[1], e)
        if (dt > 0) {
          c.vx = mix(c.vx, (nx - c.x) / dt, 0.3)
          c.vy = mix(c.vy, (ny - c.y) / dt, 0.3)
        }
        c.x = nx
        c.y = ny
        if (p > 0.72 && !f.rung) {
          f.rung = true
          f.near?.()
        }
        if (p >= 1) {
          trip.current = null
          c.vx = c.vy = 0
        }
      } else if (c.held) {
        busy = true
        c.vx *= Math.exp(-dt / 60)
        c.vy *= Math.exp(-dt / 60)
      } else if (Math.abs(c.vx) + Math.abs(c.vy) > 0.008) {
        busy = true
        c.x += c.vx * dt
        c.y += c.vy * dt
        const drag = Math.exp(-dt / 330)
        c.vx *= drag
        c.vy *= drag
        // a summit that comes to rest in the middle settles its rings too
        if (Math.abs(c.vx) + Math.abs(c.vy) < 0.06 && !c.rested) {
          c.rested = true
          const [ex, ey] = middle(now.current.open >= 0)
          const near = stops.findIndex((q, i) => q.kind === 'summit' && Math.hypot(g.spots[i].at[0] * v.k - c.x - ex, g.spots[i].at[1] * v.k - c.y - ey) < 70)
          if (near >= 0) ripple(near)
        }
      } else c.vx = c.vy = 0
      if (ring.current.t >= 0) {
        busy = true
        ring.current.t += dt / 1900
        if (ring.current.t >= 1) ring.current.t = -1
      }
      const cover = now.current.open < 0 ? 0 : now.current.cover
      if (c.room !== cover) {
        busy = true
        c.room = cover > c.room || isCalm() || c.room < 1 ? cover : c.room * Math.exp(-dt / 140)
      }
      const li = lit.current
      if (Math.abs(li.a - li.to) > 0.01) {
        busy = true
        li.a = isCalm() ? li.to : mix(li.a, li.to, 1 - Math.exp(-dt / 260))
      }
      const sways = !stillness && relief.current?.moves
      if (sways) l.time += dt / 1000
      // a computer that cannot keep up gets still lines rather than a stuttering page
      if (busy && dt > 0) l.slow = mix(l.slow, dt, 0.06)
      paint()
      if (busy) l.raf = requestAnimationFrame(step)
      else if (sways && !document.hidden && l.seen !== false && l.slow < 55) l.timer = setTimeout(() => (l.raf ||= requestAnimationFrame(step)), 34)
      else l.last = 0
    },
    [middle, paint, ripple, stops]
  )
  const wake = useCallback(() => {
    const l = loop.current
    clearTimeout(l.timer)
    if (!l.raf) l.raf = requestAnimationFrame(step)
  }, [step])

  /* ---------- going somewhere ---------- */

  const travel = useCallback(
    (i, noted) => {
      const { size: v, land: g } = now.current
      if (!v) return
      const c = cam.current
      const eye1 = middle(noted)
      const eye0 = trip.current ? trip.current.eye1 : middle(now.current.open >= 0)
      const spot = g.spots[i]
      const here = [(c.x + eye0[0]) / v.k, (c.y + eye0[1]) / v.k]
      const u0 = g.nearest(...here)
      const [ax, ay] = g.along(u0)
      const [bx, by] = g.along(spot.u)
      const far = Math.max(Math.abs(spot.u - u0), Math.hypot(here[0] - spot.at[0], here[1] - spot.at[1])) * v.k
      const summit = stops[i].kind === 'summit'
      lit.current.to = 0
      const near = () => {
        lit.current = { x: spot.at[0], y: spot.at[1], a: 0, to: summit ? 1 : 0 }
        if (summit) ripple(i)
      }
      c.rested = true
      if (isCalm()) {
        trip.current = null
        c.x = spot.at[0] * v.k - eye1[0]
        c.y = spot.at[1] * v.k - eye1[1]
        c.vx = c.vy = 0
        if (noted) c.room = v.h
        near()
      } else trip.current = { u0, u1: spot.u, off0: [here[0] - ax, here[1] - ay], off1: [spot.at[0] - bx, spot.at[1] - by], eye0, eye1, ms: clamp(620 + far * 1.15, 700, 2800), near }
      wake()
    },
    [middle, ripple, stops, wake]
  )

  const visit = useCallback(
    (i, byHand) => {
      if (!stops[i]) return
      travel(i, true)
      setAt(i)
      setOpen(i)
      setAbout(false)
      setSeen((x) => (x.has(i) ? x : new Set(x).add(i)))
      wantFocus.current = Boolean(byHand)
    },
    [stops, travel]
  )
  const shut = useCallback(() => {
    const i = now.current.open
    setOpen(-1)
    quiet.current = true
    if (noteEl.current?.contains(document.activeElement)) spotEls.current[i]?.focus({ preventScroll: true })
    quiet.current = false
  }, [])

  const next = at + 1 < stops.length ? at + 1 : 0
  const go = useCallback((by) => {
    const n = stops.length
    if (!n) return
    const from = now.current.at
    visit(from < 0 ? (by > 0 ? 0 : n - 1) : (from + by + n) % n)
  }, [stops, visit])

  /* ---------- coming to life ---------- */

  useBrowserLayoutEffect(() => {
    setLive(true)
    if (isCalm()) setHeld(true)
  }, [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.paper
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  // the map window and how large the land is drawn in it
  useBrowserLayoutEffect(() => {
    if (!live) return
    const el = map.current
    const measure = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (!w || !h) return
      const kind = shape(w)
      const k = Math.max(kind === 'phone' ? 0.68 : kind === 'tablet' ? 0.88 : w > 1800 ? 1.2 : 1, w / land.W, h / land.H)
      setSize((o) => (o && o.w === w && o.h === h ? o : { w, h, k: Math.round(k * 1000) / 1000 + (k > 1 ? 0.001 : 0), shape: kind, dpr: Math.min(window.devicePixelRatio || 1, w * h > 2.2e6 ? 1.5 : 2) }))
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [live, land])

  // the ground
  useBrowserLayoutEffect(() => {
    if (!live) return
    const c = canvas.current
    let r = null
    if (!flat) {
      try {
        r = shaderRelief(c, land, colors)
      } catch {
        r = null
      }
      if (!r) {
        setFlat(true)
        return
      }
    } else r = stillRelief(c, land, colors)
    relief.current = r
    const lost = (e) => {
      e.preventDefault()
      setFlat(true)
    }
    c.addEventListener('webglcontextlost', lost)
    return () => {
      c.removeEventListener('webglcontextlost', lost)
      relief.current = null
      r?.free()
    }
  }, [live, flat, land, colors])

  const place = useRef(null) // the point of the land that stays put when the window changes
  useBrowserLayoutEffect(() => {
    if (!size) return
    const c = canvas.current
    c.width = Math.round(size.w * size.dpr)
    c.height = Math.round(size.h * size.dpr)
    const me = cam.current
    const { spots, ridge, peaks } = land
    if (!me.set) {
      // first sight: the start of the path, the first mountain and the way on from it
      const first = peaks[0]?.[0] || ridge[ridge.length - 1]
      const start = ridge[0]
      const [ex, ey] = middle(false)
      if (size.shape === 'desk') {
        // beside the title block, with the water below it
        me.x = start[0] * size.k - size.w * (story.rtl ? 0.63 : 0.37)
        me.y = start[1] * size.k - size.h * 0.66
      } else {
        me.x = mix(start[0], first[0], size.shape === 'phone' ? 0.92 : 0.72) * size.k - ex
        me.y = mix(start[1], first[1], 0.62) * size.k - ey
      }
      me.set = true
    } else if (now.current.open >= 0) {
      const [ex, ey] = middle(true)
      const p = spots[now.current.open].at
      trip.current = null
      me.x = p[0] * size.k - ex
      me.y = p[1] * size.k - ey
    } else if (place.current) {
      me.x = place.current[0] * size.k - size.w / 2
      me.y = place.current[1] * size.k - size.h / 2
    }
    paint()
    wake()
    return () => {
      place.current = [(me.x + size.w / 2) / size.k, (me.y + size.h / 2) / size.k]
    }
  }, [size, land, story, flat, middle, paint, wake])

  // the lettering, once the typefaces are here
  useEffect(() => {
    if (!size) return
    let off = false
    const css = getComputedStyle(root.current)
    const [goudy, cabin] = [css.getPropertyValue('--names'), css.getPropertyValue('--facts')]
    const fonts = { mountain: `italic 400 ${SIZES.mountain}px ${goudy}`, slope: `italic 400 ${SIZES.slope}px ${goudy}`, water: `italic 400 ${SIZES.water}px ${goudy}`, year: `500 ${SIZES.year}px ${cabin}`, note: `500 ${SIZES.note}px ${cabin}` }
    const words = JSON.stringify([story.name, stops.map((q) => [q.name, q.label])])
    const wait = Promise.race([Promise.all(Object.values(fonts).map((f) => document.fonts.load(f, words))), new Promise((r) => setTimeout(r, 2500))]).catch(() => {})
    wait.then(() => {
      if (off) return
      const ctx = document.createElement('canvas').getContext('2d')
      const known = new Map()
      const width = (kind, text) => {
        const key = kind + text
        if (!known.has(key)) {
          ctx.font = fonts[kind]
          known.set(key, ctx.measureText(text).width)
        }
        return known.get(key)
      }
      const set = setLetters(land, story, size.k, width, size.shape === 'phone')
      relief.current?.soften(set.soften, size.k)
      setSheetLetters({ ...set, k: size.k })
      wake()
    })
    return () => {
      off = true
    }
  }, [size?.k, size?.shape, land, story, stops, flat, wake]) // eslint-disable-line react-hooks/exhaustive-deps

  // nothing is drawn while nobody can see it
  useEffect(() => {
    if (!live) return
    const l = loop.current
    const watch = new IntersectionObserver(([e]) => {
      l.seen = e.isIntersecting
      if (l.seen) wake()
    })
    watch.observe(map.current)
    const back = () => !document.hidden && wake()
    document.addEventListener('visibilitychange', back)
    return () => {
      watch.disconnect()
      document.removeEventListener('visibilitychange', back)
      cancelAnimationFrame(l.raf)
      clearTimeout(l.timer)
      l.raf = 0
    }
  }, [live, wake])
  useBrowserLayoutEffect(() => {
    // how much of the window's foot the note hides
    now.current.cover = size && size.shape !== 'desk' && open >= 0 ? noteEl.current.offsetHeight : 0
    wake()
  }, [held, open, size, wake])

  /* ---------- hands ---------- */

  useEffect(() => {
    if (!live) return
    const el = map.current.querySelector('[data-hold]')
    const c = cam.current
    let hand = null
    const down = (e) => {
      if (e.button) return
      hand = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, sx: e.clientX, sy: e.clientY, far: false }
      if (!trip.current) c.vx = c.vy = 0
    }
    const move = (e) => {
      if (!hand || e.pointerId !== hand.id) return
      if (!hand.far) {
        if (Math.hypot(e.clientX - hand.sx, e.clientY - hand.sy) < 7) return
        hand.far = true
        trip.current = null
        c.held = true
        c.rested = false
        el.setPointerCapture(e.pointerId)
        el.setAttribute('data-held', '')
      }
      const dt = Math.max(1, e.timeStamp - hand.t)
      const [dx, dy] = [hand.x - e.clientX, hand.y - e.clientY]
      c.x += dx
      c.y += dy
      c.vx = mix(c.vx, dx / dt, 0.4)
      c.vy = mix(c.vy, dy / dt, 0.4)
      Object.assign(hand, { x: e.clientX, y: e.clientY, t: e.timeStamp })
      wake()
    }
    const up = (e) => {
      if (!hand || e.pointerId !== hand.id) return
      if (hand.far) {
        c.held = false
        if (isCalm() || e.timeStamp - hand.t > 90) c.vx = c.vy = 0
        el.removeAttribute('data-held')
        el.dataset.dragged = '1'
        setTimeout(() => delete el.dataset.dragged, 60)
        wake()
      }
      hand = null
    }
    const click = (e) => {
      if (!el.dataset.dragged) return
      e.preventDefault()
      e.stopPropagation()
    }
    const wheel = (e) => {
      if (e.ctrlKey) return
      e.preventDefault()
      trip.current = null
      c.vx = c.vy = 0
      const f = e.deltaMode === 1 ? 18 : 1
      c.x += (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * f
      c.y += (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * f
      wake()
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
  }, [live, wake])

  useEffect(() => {
    if (!live) return
    const key = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return
      if (e.key === 'Escape') {
        setAbout(false)
        if (now.current.open >= 0) shut()
        return
      }
      const upright = e.key === 'ArrowDown' || e.key === 'ArrowUp'
      if (upright && noteEl.current?.contains(document.activeElement)) return // there they scroll the note
      const ahead = story.rtl ? 'ArrowLeft' : 'ArrowRight'
      const behind = story.rtl ? 'ArrowRight' : 'ArrowLeft'
      const by = e.key === ahead || e.key === 'ArrowDown' ? 1 : e.key === behind || e.key === 'ArrowUp' ? -1 : 0
      if (!by) return
      e.preventDefault()
      go(by)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [live, go, shut, story])

  useEffect(() => {
    if (open < 0) return
    noteEl.current?.querySelector('[data-scroll]')?.scrollTo(0, 0)
    if (wantFocus.current) head.current?.focus({ preventScroll: true })
    wantFocus.current = false
  }, [open])

  // press or drag on the small sheet to move the large one
  const small = useMemo(() => {
    const p = (list, by) => list.map((l) => toPath(thin(l, by))).join('')
    const all = live ? contours(land, null, 10).map((c) => c[1]).filter((l) => l.length > 14) : []
    return { lines: p(all, 9), water: live ? p(areas(land, land.water), 5) : '', path: live ? toPath(thin(land.ridge, 3)) : '' }
  }, [land, live])
  const jump = (e) => {
    if (e.type === 'pointermove' && !(e.buttons & 1)) return
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    const b = e.currentTarget.getBoundingClientRect()
    trip.current = null
    cam.current.vx = cam.current.vy = 0
    cam.current.x = ((e.clientX - b.left) / b.width) * land.W * size.k - size.w / 2
    cam.current.y = ((e.clientY - b.top) / b.height) * land.H * size.k - size.h / 2
    wake()
  }

  /* ---------- what is on the page ---------- */

  const vars = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]))
  const k = size?.k || 1
  const stop = stops[open]
  const scale = story.mountains.length > 0 && (
    <div className={s.scale} data-dated={land.every > 0 || undefined}>
      {land.every > 0 && <svg viewBox="0 0 132 26" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} d={`M${2 + i * 25.6} ${i % 5 ? 9 : 3}v${i % 5 ? 14 : 20}`} className={i % 5 ? s.fine : s.dark} />
        ))}
        <path d="M2 23h128" className={s.dark} />
      </svg>}
      <p>{land.every ? `The height of a summit is a date, nothing more. One dark line to the next is ${land.every === 1 ? 'a year' : `${land.every} years`}.` : story.mountains.length > 1 ? 'No dates are given, so the ground simply rises from one job to the next.' : 'No dates are given, so this height means nothing.'}</p>
    </div>
  )
  const hold = live && drifts && !flat && (
    <button type="button" className={s.hold} aria-pressed={held} onClick={() => setHeld((h) => !h)}>
      {held ? 'Let the lines move' : 'Hold the lines still'}
    </button>
  )

  return (
    <div ref={root} className={`${s.root} ${fontVars}`} style={vars} data-live={live || undefined} data-rtl={story.rtl || undefined} data-flat={flat || undefined} data-noted={open >= 0 || undefined}>
      <main className={s.sheet} ref={map}>
        {!live && <svg className={s.still} viewBox={`0 0 ${STILL.w} ${STILL.h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: still }} />}

        <header className={s.title} data-open={about || undefined}>
          <div className={s.nameplate}>
            <h1 dir={way(story.name)}>{story.name}</h1>
            {live && (
              <button type="button" className={s.unfold} aria-expanded={about} aria-controls={`${uid}about`} onClick={() => setAbout((x) => !x)}>
                <span className={s.sr}>About this sheet</span>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M4 7l6 6 6-6" />
                </svg>
              </button>
            )}
          </div>
          <div className={s.under2} id={`${uid}about`}>
            {(story.label || story.where) && (
              <p className={s.label} dir={way(story.label || story.where)}>
                {[story.label, story.where].filter(Boolean).join(', ')}
              </p>
            )}
            {story.line && (
              <p className={s.line} dir={way(story.line)}>
                {story.line}
              </p>
            )}
            {live && stops.length > 0 && (stops.length > 1 || stops[0].kind === 'summit') && <p className={s.hint}>{stops.length > 1 ? 'Drag the sheet, or follow the dashed path.' : 'Drag the sheet, or choose the summit.'}</p>}
            <div className={s.folded}>
              {scale}
              {hold}
              <Contact list={contact} />
            </div>
          </div>
        </header>

        {live && (
          <>
            <div className={s.hold2} data-hold="">
              <canvas key={flat ? 'flat' : 'shader'} ref={canvas} className={s.canvas} aria-hidden="true" />
              <div className={s.land} ref={moved} style={{ width: land.W * k, height: land.H * k }}>
                <svg className={s.over} width={land.W * k} height={land.H * k} aria-hidden="true">
                  <g transform={`scale(${k})`}>
                    {land.streams.map((l, i) => (
                      <path key={i} d={toCurve(l.filter((_, n) => n % 3 === 0 || n === l.length - 1))} className={s.stream} vectorEffect="non-scaling-stroke" />
                    ))}
                    {land.spots.map((p, i) => p.track && <path key={i} d={`M${p.track[0]} ${p.track[1]}L${p.at[0]} ${p.at[1]}`} className={s.track} vectorEffect="non-scaling-stroke" />)}
                    <path d={toCurve(land.ridge.filter((_, n) => n % 3 === 0 || n === land.ridge.length - 1))} className={s.ridge} vectorEffect="non-scaling-stroke" />
                  </g>
                  {letters?.k === k &&
                    letters.curves.map((c, i) =>
                      c.straight ? (
                        <text key={i} className={s[c.kind]} fontSize={c.size} textAnchor="middle" dy=".32em" transform={`translate(${c.mid[0].toFixed(1)} ${c.mid[1].toFixed(1)}) rotate(${((c.angle * 180) / Math.PI).toFixed(1)})`}>
                          {c.text}
                        </text>
                      ) : (
                        <g key={i}>
                          <path id={`${uid}c${i}`} d={toCurve(c.pts.filter((_, n) => n % 3 === 0 || n === c.pts.length - 1))} fill="none" />
                          <text className={s[c.kind]} fontSize={c.size} textAnchor="middle" dy=".32em">
                            <textPath href={`#${uid}c${i}`} startOffset="50%">
                              {c.text}
                            </textPath>
                          </text>
                        </g>
                      )
                    )}
                </svg>
                {letters?.k === k &&
                  letters.names.map((n) => (
                    <p key={n.key} className={`${s.name} ${s[n.kind]}`} data-hold-side={n.hold} aria-hidden="true" style={{ left: n.x, top: n.y, width: n.w + 2, fontSize: n.size, lineHeight: `${n.lead}px` }}>
                      {n.words.map((w, i) => (
                        <span key={i} dir="auto" className={n.tail && i === n.words.length - 1 ? s.years : undefined}>
                          {w}
                        </span>
                      ))}
                    </p>
                  ))}
                <ol className={s.stops} aria-label="The path, in order">
                  {stops.map((q, i) => {
                    const p = land.spots[i]
                    const l = letters?.k === k ? letters.labels[i] : null
                    const [x, y] = [p.at[0] * k, p.at[1] * k]
                    return (
                      <li key={i} style={{ left: x, top: y }}>
                        <button
                          type="button"
                          ref={(el) => {
                            spotEls.current[i] = el
                          }}
                          className={s.spot}
                          data-kind={q.kind}
                          aria-current={open === i || undefined}
                          aria-label={[`${q.say}: ${q.name}`, q.lead].filter(Boolean).join('. ')}
                          onPointerDown={() => (quiet.current = true)}
                          onFocus={() => {
                            // the keyboard walks the path: the sheet comes along
                            if (!quiet.current && open !== i) travel(i, open >= 0)
                            quiet.current = false
                          }}
                          onClick={() => {
                            quiet.current = false
                            visit(i, true)
                          }}
                        >
                          <Sign kind={q.kind} turn={p.a} seen={seen.has(i)} />
                          {l ? (
                            <span className={s.words} data-hold-side={l.hold} style={{ left: l.x - x, top: l.y - y, width: l.w + 2 }}>
                              {l.words.map((w, n) => (
                                <span key={n} dir="auto">
                                  {w}
                                </span>
                              ))}
                            </span>
                          ) : (
                            q.kind !== 'tarn' && q.kind !== 'common' && letters && <span className={s.flag}>{q.label || q.name}</span>
                          )}
                        </button>
                      </li>
                    )
                  })}
                </ol>
              </div>
            </div>
            <div className={s.border} aria-hidden="true" />
            {size && (
              <div className={s.locator} aria-hidden="true">
                <svg viewBox={`0 0 ${land.W} ${land.H}`} onPointerDown={jump} onPointerMove={jump}>
                  <path d={small.lines} className={s.fine} vectorEffect="non-scaling-stroke" />
                  <path d={small.water} className={s.wet} vectorEffect="non-scaling-stroke" />
                  <path d={small.path} className={s.route} vectorEffect="non-scaling-stroke" />
                  {stops.map((q, i) => q.kind === 'summit' && <circle key={i} cx={land.spots[i].at[0]} cy={land.spots[i].at[1]} r={land.W / 105} className={seen.has(i) ? s.solid : s.hollow} vectorEffect="non-scaling-stroke" />)}
                  <rect ref={frame} className={s.window} vectorEffect="non-scaling-stroke" />
                </svg>
              </div>
            )}
            <aside className={s.note} ref={noteEl} hidden={!stop} aria-label={stop ? `${stop.say}: ${stop.name}` : undefined}>
              {stop && (
                <>
                  <div className={s.noteTop}>
                    <Sign kind={stop.kind} />
                    <span>{[stop.say, stop.height].filter(Boolean).join(', ')}</span>
                    {stop.count > 1 && <span className={s.of}>{`${stop.j + 1} of ${stop.count} here`}</span>}
                    <button type="button" className={s.close} onClick={shut}>
                      <span className={s.sr}>Close this note</span>
                      <svg viewBox="0 0 20 20" aria-hidden="true">
                        <path d="M4 4l12 12M16 4L4 16" />
                      </svg>
                    </button>
                  </div>
                  <div className={s.scroll} data-scroll="" key={open}>
                    <h2 ref={head} tabIndex={-1} dir={way(stop.title)}>
                      {stop.title}
                    </h2>
                    <Body stop={stop} contact={stop.kind === 'view' ? contact : null} />
                  </div>
                </>
              )}
            </aside>
            <p className={s.sr} role="status">
              {stop && !wantFocus.current ? `${stop.say}: ${stop.name}. ${open + 1} of ${stops.length}.` : ''}
            </p>
          </>
        )}
      </main>

      <footer className={s.margin}>
        <div className={s.scaleBox}>
          {scale}
          {hold}
        </div>
        <Contact list={contact} />
        {live && stops.length > 1 && (
          <div className={s.steps}>
            <button type="button" className={s.back} onClick={() => go(-1)}>
              <span className={s.sr}>Back along the path</span>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M12.5 4l-6 6 6 6" />
              </svg>
            </button>
            <button type="button" className={s.next} onClick={() => go(1)}>
              <Sign kind={stops[next].kind} turn={0} />
              <span>
                <b>{at < 0 ? 'Start the path' : next === 0 ? 'Back to the start' : FOLLOWS[stops[next].kind]}</b>
                <i dir="auto">{stops[next].name}</i>
              </span>
            </button>
          </div>
        )}
      </footer>

      {!live && stops.length > 0 && (
        <ol className={s.route2} aria-label="The path, in order">
          {stops.map((q, i) => (
            <li key={i}>
              <div className={s.noteTop}>
                <Sign kind={q.kind} />
                <span>{[q.say, q.height].filter(Boolean).join(', ')}</span>
              </div>
              <h2 dir={way(q.title)}>{q.title}</h2>
              <Body stop={q} plain />
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
