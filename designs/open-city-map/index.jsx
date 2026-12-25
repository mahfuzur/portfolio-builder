import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Encode_Sans, Encode_Sans_Condensed, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew } from 'next/font/google'
import Card, { Lines } from './Card'
import Sketch, { extent } from './Sketch'
import { makeCity } from './city'
import { clamp, mix, randomFrom } from './geom'
import { blend, makePainter, slide } from './painter'
import { PARTS, isLatin, makeStory, nameStreets } from './story'
import s from './city.module.css'

const cond = Encode_Sans_Condensed({ subsets: ['latin', 'latin-ext'], weight: ['500', '600', '700'], adjustFontFallback: false, variable: '--ocm-cond' })
const text = Encode_Sans({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--ocm-text' })
// The usual stand-in fonts are left out: they hold Arabic and Greek letters and would be used before the Noto faces below.
// for names and texts in other scripts; a browser fetches these only when it meets such letters
const noto = Noto_Sans({ subsets: ['cyrillic', 'greek', 'devanagari'], preload: false, adjustFontFallback: false, variable: '--ocm-noto' })
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], preload: false, adjustFontFallback: false, variable: '--ocm-arabic' })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], preload: false, adjustFontFallback: false, variable: '--ocm-hebrew' })
const fonts = [cond, text, noto, arabic, hebrew].map((f) => f.variable).join(' ')

const COLORS = { land: '#efe6d2', streets: '#fffaf0', water: '#9cc9d8', park: '#b7d1a3', pin: '#e4572e', ink: '#2b2a33' }
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const TRIP = 1200
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const ease = (x) => x * x * x * (x * (x * 6 - 15) + 10)
const SCALE = [5, 10, 20, 50, 100, 200, 500, 1000]

// the resting turn of the sheet: on an upright screen the city stands on end so that it fills the height
const restAt = (city, w, h) => city.tilt + (w / h < 0.85 ? Math.PI / 2 : 0)

export default function OpenCityMap({ resume, settings }) {
  const story = useMemo(() => makeStory(resume, settings), [resume, settings])
  const seed = (typeof settings?.seed === 'string' && settings.seed.trim()) || story.name
  const city = useMemo(() => makeCity(seed, story.districts.map((d) => ({ id: d.id, pins: d.pins.length }))), [seed, story])
  const colors = useMemo(() => Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v])), [settings])
  // where each pin stands, and how tall the building under it is
  const spots = useMemo(() => {
    const by = Object.fromEntries(city.districts.map((d) => [d.id, d]))
    const rnd = randomFrom(`${seed}/turns`)
    return story.pins.map((p) => ({ at: by[p.district.id].pins[p.order], h: by[p.district.id].rise, turn: mix(0.05, 0.14, rnd()) * (rnd() < 0.5 ? -1 : 1) }))
  }, [city, seed, story])

  // the closest two pins in each district, to know when their numbers no longer fit
  const gaps = useMemo(
    () => Object.fromEntries(city.districts.map((d) => [d.id, Math.min(...d.pins.flatMap((p, i) => d.pins.slice(i + 1).map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))), Infinity)])),
    [city]
  )

  const [live, setLive] = useState(false) // false: the plain page the server sends
  const [size, setSize] = useState(null)
  const [open, setOpen] = useState(null) // { pin, stop }
  const [seen, setSeen] = useState(() => new Set())
  const [drawer, setDrawer] = useState(false)
  const [late, setLate] = useState(false)

  const root = useRef(null)
  const canvas = useRef(null)
  const pinsEl = useRef(null)
  const plate = useRef(null)
  const cardEl = useRef(null)
  const title = useRef(null)
  const drawerEl = useRef(null)
  const indexButton = useRef(null)
  const frame = useRef(null)
  const mini = useRef(null)
  const needle = useRef(null)
  const bar = useRef(null)
  const cam = useRef({ x: 0, y: 0, z: 0.5, r: 0, fx: 0, fy: 0 })
  const flight = useRef(null)
  const raf = useRef(0)
  const paint = useRef(null)
  const said = useRef(null)
  const now = useRef({}) // what the frame loop needs to know of the state above
  const intro = useRef(null)
  const wantFocus = useRef(false)
  const reached = useRef(0)

  // where the story goes on: after the last one read, or at the first one skipped
  const upNext = story.stops.slice(reached.current).find((x) => !seen.has(x.no)) || story.stops.find((x) => !seen.has(x.no)) || story.stops[0]
  now.current = { open, size, spots, upNext, gaps }
  const rest = size ? restAt(city, size.w, size.h) : city.tilt

  /* ---------- drawing ---------- */

  const draw = useCallback(() => {
    const { open: o, size: v, spots: places } = now.current
    const c = canvas.current
    if (!v || !c || !paint.current) return
    const k = cam.current
    const co = Math.cos(k.r) * k.z
    const si = Math.sin(k.r) * k.z
    const ctx = c.getContext('2d')
    // the panels that district names must not run under; only looked up when the names are in sight
    said.current.still = !flight.current
    if (said.current.still && k.z < said.current.far * 1.9) {
      const box = root.current.getBoundingClientRect()
      said.current.panels = [...root.current.querySelectorAll('[data-panel]')].map((el) => {
        const p = el.getBoundingClientRect()
        return [p.left - box.left, p.top - box.top, p.right - box.left, p.bottom - box.top]
      })
    }
    const place = (key) => {
      const { at, h } = places[key]
      const [lx, ly] = slide(k, at[0], at[1], h)
      const x = at[0] + lx - k.x
      const y = at[1] + ly - k.y
      return [k.fx + x * co - y * si, k.fy + x * si + y * co]
    }
    const feet = places.map((_, i) => place(i))
    said.current.heads = feet.map(([x, y]) => [x - 17, y - 42, x + 17, y + 4])
    paint.current(ctx, k, v.w, v.h, v.dpr, said.current, o ? places[o.pin.key].at : null)
    pinsEl.current.querySelectorAll('[data-pin]').forEach((el) => {
      const [x, y] = feet[+el.dataset.pin]
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
    })
    for (const el of pinsEl.current.children) el.toggleAttribute('data-tight', now.current.gaps[el.dataset.district] * k.z < 23)
    const far = said.current?.far || 0.3
    pinsEl.current.style.setProperty('--size', clamp(mix(0.72, 1, (k.z - far) / 0.5), 0.72, 1).toFixed(3))
    // the frame on the minimap: the four corners of the view, on the ground
    frame.current?.setAttribute(
      'points',
      [[0, 0], [v.w, 0], [v.w, v.h], [0, v.h]]
        .map(([sx, sy]) => {
          const dx = (sx - k.fx) / k.z
          const dy = (sy - k.fy) / k.z
          return `${(k.x + dx * Math.cos(k.r) + dy * Math.sin(k.r)).toFixed(0)},${(k.y - dx * Math.sin(k.r) + dy * Math.cos(k.r)).toFixed(0)}`
        })
        .join(' ')
    )
    needle.current?.setAttribute('transform', `rotate(${(((k.r + city.north) * 180) / Math.PI).toFixed(1)} 24 24)`)
    if (bar.current) {
      const step = SCALE.findLast((n) => n * k.z * 2 < 96) || 5
      bar.current.style.width = `${(step * k.z * 2).toFixed(0)}px`
      if (bar.current.dataset.m !== String(step)) {
        bar.current.dataset.m = step
        bar.current.lastChild.textContent = `${step} m`
      }
    }
  }, [city])

  const tick = useCallback(
    (t) => {
      raf.current = 0
      const f = flight.current
      if (f) {
        f.start ??= t
        const p = clamp((t - f.start) / f.ms)
        const e = ease(p)
        const k = cam.current
        for (const a of ['x', 'y', 'r', 'fx', 'fy']) k[a] = mix(f.from[a], f.to[a], e)
        k.z = Math.exp(mix(Math.log(f.from.z), Math.log(f.to.z), e) - f.dip * Math.sin(Math.PI * e))
        if (p >= 1) {
          flight.current = null
          root.current.removeAttribute('data-aloft')
          f.done?.()
        }
      }
      draw()
      if (flight.current && !raf.current) raf.current = requestAnimationFrame(tick)
    },
    [draw]
  )
  const kick = useCallback(() => {
    if (!raf.current) raf.current = requestAnimationFrame(tick)
  }, [tick])

  /* ---------- the camera ---------- */

  // move the view. `lift` makes it rise on the way until several districts are in sight.
  const fly = useCallback(
    (to, { ms = TRIP, lift = false, done } = {}) => {
      const from = { ...cam.current }
      const goal = { ...from, ...to }
      goal.r = from.r + Math.atan2(Math.sin(goal.r - from.r), Math.cos(goal.r - from.r))
      if (isCalm() || ms === 0) {
        cam.current = goal
        flight.current = null
        root.current.removeAttribute('data-aloft')
        kick()
        done?.()
        return
      }
      let dip = 0
      if (lift) {
        const v = now.current.size
        const trip = Math.hypot(goal.x - from.x, goal.y - from.y)
        const top = Math.max((said.current?.far || 0.3) * 1.05, Math.min((Math.min(v.w, v.h) * 0.62) / Math.max(trip, 1), Math.min(from.z, goal.z) * 0.6))
        dip = Math.max(0, (Math.log(from.z) + Math.log(goal.z)) / 2 - Math.log(top))
        root.current.setAttribute('data-aloft', '')
      }
      flight.current = { from, to: goal, ms, dip, done, start: null }
      kick()
    },
    [kick]
  )

  // the part of the screen no panel covers, and its middle
  const clear = useCallback((whole) => {
    const v = now.current.size
    const box = root.current.getBoundingClientRect()
    const side = plate.current.getBoundingClientRect()
    let [l, t, r, b] = [0, 0, v.w, v.h]
    const narrow = v.w < 1000
    if (narrow) t = side.bottom - box.top
    const c = !whole && cardEl.current
    if (c) {
      if (c.offsetWidth > v.w * 0.7) b = v.h - c.offsetHeight - 12
      else if (c.offsetLeft > v.w / 2) r = c.offsetLeft
      else l = c.offsetLeft + c.offsetWidth
    } else if (narrow) b = v.h - 64
    // the whole city lies beside the title plate, not under it
    if (whole && !narrow) {
      if (side.left - box.left < v.w / 2) l = side.right - box.left - 36
      else r = side.left - box.left + 36
      b = v.h - 40
    }
    return { l, t, r, b, narrow }
  }, [])

  const wholeCity = useCallback(() => {
    const v = now.current.size
    const r = restAt(city, v.w, v.h)
    const e = extent(city, r)
    const a = clear(true)
    const pad = a.narrow ? 26 : 44
    const z = Math.min((a.r - a.l - pad * 2) / (e[2] - e[0]), (a.b - a.t - pad * 2) / (e[3] - e[1]), 1.15)
    const [mx, my] = [(e[0] + e[2]) / 2, (e[1] + e[3]) / 2]
    return { x: mx * Math.cos(r) + my * Math.sin(r), y: -mx * Math.sin(r) + my * Math.cos(r), z, r, fx: (a.l + a.r) / 2, fy: (a.t + a.b) / 2 }
  }, [city, clear])

  const above = useCallback(
    (key) => {
      const v = now.current.size
      const spot = now.current.spots[key]
      const a = clear()
      const z = v.w < 600 ? 1 : v.w < 1000 ? 1.25 : 1.35
      // the pin's head stands above its foot, so aim a little under the middle
      return { x: spot.at[0], y: spot.at[1], z, r: restAt(city, v.w, v.h) + spot.turn, fx: (a.l + a.r) / 2, fy: (a.t + a.b) / 2 + 18 }
    },
    [city, clear]
  )

  /* ---------- what a visitor can do ---------- */

  const show = useCallback((pin, stop, focus = true) => {
    intro.current = null
    setLate(false)
    wantFocus.current = focus
    setOpen({ pin, stop })
    if (window.innerWidth < 1000) setDrawer(false)
  }, [])
  const goTo = useCallback((stop) => show(stop.pin, stop), [show])
  const choose = useCallback((pin) => show(pin, pin.many ? null : pin.stops[0]), [show])
  const close = useCallback(() => {
    intro.current = null
    const key = now.current.open?.pin.key
    setOpen(null)
    pinsEl.current?.querySelector(`[data-pin="${key}"]`)?.focus({ preventScroll: true })
  }, [])
  const step = useCallback(
    (by) => {
      const o = now.current.open
      const at = o?.stop ? o.stop.no - 1 : o ? o.pin.stops[0].no - 2 + (by < 0 ? 1 : 0) : 0
      const stop = o ? story.stops[at + by] || (by > 0 ? story.stops[0] : null) : now.current.upNext
      if (stop) goTo(stop)
    },
    [goTo, story]
  )
  const overview = useCallback(() => {
    intro.current = null
    setOpen(null)
    fly(wholeCity(), { ms: TRIP })
  }, [fly, wholeCity])
  const limit = useCallback(
    (k) => {
      const [x0, y0, x1, y1] = city.bounds
      k.x = clamp(k.x, x0 - 60, x1 + 60)
      k.y = clamp(k.y, y0 - 60, y1 + 60)
      return k
    },
    [city]
  )
  const zoom = useCallback(
    (by, px, py, ms = 0) => {
      const k = { ...(flight.current?.to || cam.current) }
      const z = clamp(k.z * by, (said.current?.far || 0.3) * 0.8, 2.6)
      if (px !== undefined) {
        // keep the ground under the pointer where it is
        const dx = (px - k.fx) * (1 / k.z - 1 / z)
        const dy = (py - k.fy) * (1 / k.z - 1 / z)
        k.x += dx * Math.cos(k.r) + dy * Math.sin(k.r)
        k.y += -dx * Math.sin(k.r) + dy * Math.cos(k.r)
      }
      k.z = z
      fly(limit(k), { ms })
    },
    [fly, limit]
  )
  const pan = useCallback(
    (dx, dy, ms = 0) => {
      const k = { ...(flight.current?.to || cam.current) }
      k.x -= (dx * Math.cos(k.r) + dy * Math.sin(k.r)) / k.z
      k.y -= (-dx * Math.sin(k.r) + dy * Math.cos(k.r)) / k.z
      fly(limit(k), { ms })
    },
    [fly, limit]
  )

  /* ---------- setting up ---------- */

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.land
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  // the map takes over from the plain page once it is known that it can be drawn
  useIsoLayoutEffect(() => {
    const c = canvas.current
    if (!c?.getContext?.('2d') || typeof Path2D === 'undefined') return
    const measure = () => {
      const el = root.current.querySelector(`.${s.stage}`)
      const [w, h] = [el.clientWidth, el.clientHeight]
      if (!w || !h) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      setSize((v) => (v && v.w === w && v.h === h && v.dpr === dpr ? v : { w, h, dpr }))
    }
    measure()
    setLive(true)
    const watch = new ResizeObserver(measure)
    watch.observe(root.current.querySelector(`.${s.stage}`))
    return () => {
      watch.disconnect()
      cancelAnimationFrame(raf.current)
      raf.current = 0
      flight.current = null
    }
  }, [])

  // a new city, new colours or a new screen: draw again
  useIsoLayoutEffect(() => {
    if (!live || !size) return
    const c = canvas.current
    c.width = Math.round(size.w * size.dpr)
    c.height = Math.round(size.h * size.dpr)
    paint.current = makePainter(city, colors)
    const css = getComputedStyle(root.current)
    const face = ['--ocm-cond', '--ocm-noto', '--ocm-arabic', '--ocm-hebrew'].map((v) => css.getPropertyValue(v).trim()).filter(Boolean).join(', ')
    const names = Object.fromEntries(story.districts.map((d) => [d.id, d.name]))
    const plain = (t) => ({ text: isLatin(t) ? t.toUpperCase() : t, plain: !isLatin(t) })
    const [b0, b1] = city.spans.map((p) => (p[0][0] + p[1][0]) / 2)
    said.current = {
      face: `${face}, sans-serif`,
      streets: nameStreets(city, story),
      river: story.river.length < 16 ? { text: isLatin(story.river) ? `${story.river} river`.toUpperCase() : story.river, plain: !isLatin(story.river) } : { text: 'RIVER' },
      riverAt: [{ x: (b0 + b1) / 2, room: Math.abs(b1 - b0) - 50 }, { x: Math.min(b0, b1) - 270, room: 440 }, { x: Math.max(b0, b1) + 270, room: 440 }],
      districts: city.districts.filter((d) => names[d.id]).map((d) => ({ ...plain(names[d.id]), at: d.outs, dir: [0, d.side] })),
      far: 0.3,
      panels: [],
      heads: [],
      still: true,
    }
    said.current.far = wholeCity().z
    const o = now.current.open
    if (!flight.current) Object.assign(cam.current, intro.current === null && reached.current ? (o ? above(o.pin.key) : wholeCity()) : wholeCity())
    draw()
    let gone = false
    document.fonts?.load(`700 16px ${css.getPropertyValue('--ocm-cond')}`).then(() => !gone && kick())
    return () => {
      gone = true
    }
  }, [live, size, city, colors, story, draw, kick, wholeCity, above])

  // the opening: rest over the whole city, then come down on the first district
  useEffect(() => {
    if (!live || !size || intro.current !== null || reached.current || !story.pins.length) return
    intro.current = 'waiting'
    const land = () => {
      if (!intro.current) return
      const first = story.pins[0]
      if (window.innerWidth >= 600) {
        // the card is there from the start of the descent but shows itself at the end of it
        setLate(!isCalm())
        intro.current = 'landing'
        setOpen({ pin: first, stop: first.many ? null : first.stops[0] })
      } else {
        intro.current = 'landing'
        fly(above(first.key), { ms: 2400, lift: false, done: () => (intro.current = null) })
      }
    }
    const timer = setTimeout(land, isCalm() ? 0 : 700)
    return () => {
      clearTimeout(timer)
      if (intro.current === 'waiting') intro.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, Boolean(size), story])

  // a pin was chosen: fly there, note it as read, and hand the reader its title
  useIsoLayoutEffect(() => {
    if (!open || !live) return
    const first = intro.current === 'landing'
    if (open.stop) {
      reached.current = open.stop.no
      setSeen((was) => (was.has(open.stop.no) ? was : new Set(was).add(open.stop.no)))
    }
    fly(above(open.pin.key), { ms: first ? 2400 : TRIP, lift: true, done: () => first && (intro.current = null) })
    if (wantFocus.current) title.current?.focus({ preventScroll: true })
    wantFocus.current = false
  }, [open, live])

  // corner tools sit above the sheet when it lies across the bottom
  useIsoLayoutEffect(() => {
    const c = cardEl.current
    const set = () => root.current?.style.setProperty('--sheet', c && size && c.offsetWidth > size.w * 0.7 ? `${c.offsetHeight + 12}px` : '0px')
    set()
    if (!c) return
    const watch = new ResizeObserver(set)
    watch.observe(c)
    return () => watch.disconnect()
  }, [open, size])

  useEffect(() => {
    if (live) kick() // district names step aside for whatever has opened or closed
  }, [live, open, drawer, kick])
  useEffect(() => {
    if (drawer) drawerEl.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [drawer])
  const shut = () => {
    setDrawer(false)
    indexButton.current?.focus({ preventScroll: true })
  }

  useEffect(() => {
    if (!live) return
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return
      const k = e.key.toLowerCase()
      if (k === 'n') step(1)
      else if (k === 'p') step(-1)
      else if (e.key === 'Escape') {
        if (drawerEl.current?.contains(document.activeElement)) shut()
        else if (now.current.open) close()
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [live, step, close])

  // dragging, pinching and the wheel
  useEffect(() => {
    const c = canvas.current
    if (!live || !c) return
    const held = new Map()
    const at = (e) => {
      const b = c.getBoundingClientRect()
      return [e.clientX - b.left, e.clientY - b.top]
    }
    const down = (e) => {
      if (e.pointerType === 'mouse' && e.button) return
      held.set(e.pointerId, at(e))
      c.setPointerCapture(e.pointerId)
      intro.current = null
      c.dataset.held = ''
    }
    const move = (e) => {
      if (!held.has(e.pointerId)) return
      const p = at(e)
      const q = held.get(e.pointerId)
      const other = [...held].find(([id]) => id !== e.pointerId)?.[1]
      if (flight.current) flight.current = null
      root.current.removeAttribute('data-aloft')
      if (other) {
        const wide = Math.hypot(p[0] - other[0], p[1] - other[1])
        const was = Math.hypot(q[0] - other[0], q[1] - other[1])
        zoom(wide / Math.max(was, 1), (p[0] + other[0]) / 2, (p[1] + other[1]) / 2)
        pan((p[0] - q[0]) / 2, (p[1] - q[1]) / 2)
      } else pan(p[0] - q[0], p[1] - q[1])
      held.set(e.pointerId, p)
    }
    const up = (e) => {
      held.delete(e.pointerId)
      if (!held.size) delete c.dataset.held
    }
    const wheel = (e) => {
      e.preventDefault()
      intro.current = null
      if (flight.current) flight.current = null
      root.current.removeAttribute('data-aloft')
      const [x, y] = at(e)
      zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 24 : 1), -240, 240) * (e.ctrlKey ? 0.01 : 0.0018)), x, y)
    }
    c.addEventListener('pointerdown', down)
    c.addEventListener('pointermove', move)
    c.addEventListener('pointerup', up)
    c.addEventListener('pointercancel', up)
    c.addEventListener('wheel', wheel, { passive: false })
    return () => {
      c.removeEventListener('pointerdown', down)
      c.removeEventListener('pointermove', move)
      c.removeEventListener('pointerup', up)
      c.removeEventListener('pointercancel', up)
      c.removeEventListener('wheel', wheel)
    }
  }, [live, pan, zoom])

  // reaching a pin with the Tab key brings it into view
  const peek = (e, key) => {
    if (!e.currentTarget.matches(':focus-visible') || flight.current) return
    const p = e.currentTarget.getBoundingClientRect()
    const b = root.current.getBoundingClientRect()
    const a = clear()
    const [x, y] = [p.left - b.left, p.top - b.top]
    if (x < a.l + 30 || x > a.r - 70 || y < a.t + 20 || y > a.b - 60) fly({ ...above(key), z: cam.current.z, r: cam.current.r }, { ms: 500 })
  }

  // the minimap: press or drag to move the view
  const onMini = (e) => {
    if (e.type === 'pointerdown') {
      e.currentTarget.setPointerCapture(e.pointerId)
      intro.current = null
    } else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const m = mini.current.getScreenCTM()
    if (!m) return
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    const a = clear()
    fly(limit({ ...cam.current, x: p.x, y: p.y, fx: (a.l + a.r) / 2, fy: (a.t + a.b) / 2 }), { ms: e.type === 'pointerdown' ? 260 : 0 })
  }
  const onMiniKey = (e) => {
    const by = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[e.key]
    if (by) pan(by[0], by[1], 180)
    else if (e.key === '+' || e.key === '=') zoom(1.4, undefined, undefined, 220)
    else if (e.key === '-') zoom(1 / 1.4, undefined, undefined, 220)
    else return
    intro.current = null
    e.preventDefault()
  }

  /* ---------- the page ---------- */

  const isRead = (pin) => pin.stops.every((x) => seen.has(x.no))
  const unread = story.districts.filter((d) => !d.pins.every(isRead))
  const view = extent(city, rest).map((v, i) => Math.round(v + (i < 2 ? -50 : 50)))
  const [vw, vh] = [view[2] - view[0], view[3] - view[1]]
  const deg = Math.round((rest * 1800) / Math.PI) / 10
  const reachAll = Math.round(Math.max(city.bounds[2] - city.bounds[0], city.bounds[3] - city.bounds[1]) * 0.6)
  const [cx, cy] = [Math.round((city.bounds[0] + city.bounds[2]) / 2), Math.round((city.bounds[1] + city.bounds[3]) / 2)]
  const style = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]))
  const long = story.name.length > 26 || story.name.split(/[\s-]+/).some((w) => w.length > 13)

  return (
    <main ref={root} className={`${s.root} ${fonts}`} style={style} dir={story.rtl ? 'rtl' : undefined} data-live={live || undefined} data-open={open ? '' : undefined}>
      <div className={s.stage}>
        {!live && (
          <svg className={s.poster} viewBox={`${-reachAll} ${-reachAll} ${reachAll * 2} ${reachAll * 2}`} aria-hidden="true">
            <g className={s.turned}>
              <g transform={`rotate(${Math.round((city.tilt * 1800) / Math.PI) / 10}) translate(${-cx} ${-cy})`} suppressHydrationWarning>
                <Sketch city={city} colors={colors} roofs />
              </g>
            </g>
          </svg>
        )}
        <canvas ref={canvas} className={s.map} aria-hidden="true" />

        {/* the plate comes first for reading; on screen it lies over the map */}
        <div className={s.side} data-drawer={drawer || undefined}>
          <header ref={plate} data-panel className={s.plate}>
            <h1 dir="auto" className={isLatin(story.name) ? s.caps : undefined} data-long={long || undefined}>{story.name}</h1>
            {story.label && <p className={s.label} dir="auto">{story.label}</p>}
            {story.sentence && <p className={s.sentence} dir="auto">{story.sentence}</p>}
            {live && story.stops.length > 0 && (
              <button ref={indexButton} type="button" className={s.index} aria-expanded={drawer} aria-controls="index-of-pins" onClick={() => (drawer ? shut() : setDrawer(true))}>
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d={drawer ? 'M4 4l12 12M16 4L4 16' : 'M7 5h10M7 10h10M7 15h10M3 5h.01M3 10h.01M3 15h.01'} /></svg>
                <span>{drawer ? 'Close index' : 'Index of pins'}</span>
                <small dir="ltr">{seen.size} of {story.stops.length} read</small>
              </button>
            )}
            {story.stops.length > 0 && <noscript><a className={s.below} href="#briefings">Read the briefings below the map</a></noscript>}
          </header>
          {live && drawer && (
            <nav ref={drawerEl} id="index-of-pins" className={s.drawer} aria-label="Index of pins">
              {story.districts.map((d) => (
                <section key={d.id}>
                  <h2 dir="auto" className={isLatin(d.name) ? s.caps : undefined}>{d.name}</h2>
                  <ol className={s.list}>
                    {d.pins.flatMap((p) => p.stops).map((x) => (
                      <li key={x.no}>
                        <button type="button" onClick={() => goTo(x)} data-seen={seen.has(x.no) || undefined} aria-current={open?.stop === x || undefined}>
                          <b>{x.no}</b>
                          <span dir="auto">{x.title}</span>
                          <small dir="ltr">{x.when}</small>
                        </button>
                      </li>
                    ))}
                  </ol>
                </section>
              ))}
            </nav>
          )}
        </div>

        {/* the pins, in story order, grouped by district */}
        <div ref={pinsEl} className={s.pins}>
          {live &&
            story.districts.map((d) => (
              <section key={d.id} data-district={d.id}>
                <h2 className={s.sr}>{d.name}</h2>
                <ol>
                  {d.pins.map((p) => (
                    <li key={p.key}>
                      <button
                        type="button"
                        data-pin={p.key}
                        className={s.pin}
                        data-many={p.many || undefined}
                        data-read={isRead(p) || undefined}
                        data-chosen={open?.pin === p || undefined}
                        aria-label={`Pin ${p.label}: ${p.title}${p.when ? `, ${p.when}` : ''}${isRead(p) ? ', read' : ''}`}
                        aria-current={open?.pin === p || undefined}
                        onClick={() => choose(p)}
                        onFocus={(e) => peek(e, p.key)}
                      >
                        <span className={s.stem} />
                        <span className={s.head}>
                          <span>{p.label}</span>
                        </span>
                        <span className={s.tag} dir="auto">{p.title}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
        </div>

        {live && open && (
          <Card
            ref={cardEl}
            titleRef={title}
            pin={open.pin}
            stop={open.stop}
            story={story}
            seen={seen}
            late={late}
            onGo={goTo}
            onList={() => show(open.pin, null)}
            onStep={step}
            onClose={close}
            onOverview={overview}
          />
        )}

        {live && (
          <>
            <div className={s.legend} data-panel hidden={drawer} aria-hidden="true">
              <svg viewBox="0 0 48 48" className={s.compass}>
                <circle cx="24" cy="24" r="22" />
                <g ref={needle}>
                  <path d="M24 9l5 15h-10z" className={s.north} />
                  <path d="M24 39l5-15h-10z" />
                  <text x="24" y="8.4" textAnchor="middle">N</text>
                </g>
              </svg>
              <div ref={bar} className={s.scale} dir="ltr"><span /></div>
            </div>

            {!open && story.stops.length > 0 && (
              <button type="button" data-panel className={`${s.next} ${s.start}`} onClick={() => step(1)}>
                <span>{!seen.size ? 'Start here' : seen.size < story.stops.length ? 'Next pin' : 'Start again'}</span>
                <b>{upNext.no}</b>
              </button>
            )}

            <div className={s.corner} data-panel>
              <div className={s.tools}>
                <button type="button" onClick={() => zoom(1.4, undefined, undefined, 220)} aria-label="Closer" className={s.zoom}>
                  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" /></svg>
                </button>
                <button type="button" onClick={() => zoom(1 / 1.4, undefined, undefined, 220)} aria-label="Farther" className={s.zoom}>
                  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12" /></svg>
                </button>
                <button type="button" onClick={overview} aria-label="See the whole city">
                  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5" /></svg>
                </button>
              </div>
              <div className={s.mini} style={{ '--w': vw, '--h': vh }}>
                <svg
                  viewBox={`${view[0]} ${view[1]} ${vw} ${vh}`}
                  tabIndex={0}
                  role="application"
                  aria-label="Minimap. Arrow keys move the view, plus and minus change its height."
                  onPointerDown={onMini}
                  onPointerMove={onMini}
                  onKeyDown={onMiniKey}
                >
                  <g ref={mini} transform={`rotate(${deg})`}>
                    <Sketch
                      city={city}
                      colors={colors}
                      fillOf={(id) => {
                        const d = story.districts.find((x) => x.id === id)
                        return !d ? blend(colors.land, colors.ink, 0.12) : unread.includes(d) ? blend(colors.pin, colors.streets, 0.22) : blend(colors.ink, colors.streets, 0.42)
                      }}
                    />
                    <polygon ref={frame} className={s.frame} />
                  </g>
                </svg>
                {story.districts.length > 0 && (
                  <p className={s.left} dir="ltr">{unread.length ? `${unread.length} ${unread.length === 1 ? 'district' : 'districts'} unread` : 'All districts read'}</p>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* The same briefings as a plain page. It is what the server sends, and what stays when scripts are off or the map cannot be drawn. */}
      {!live && story.stops.length > 0 && (
        <div className={s.doc} id="briefings">
          {story.districts.map((d) => (
            <section key={d.id}>
              <h2 dir="auto" className={isLatin(d.name) ? s.caps : undefined}>{d.name}</h2>
              {d.pins.flatMap((p) => p.stops).map((x) => (
                <article key={x.no}>
                  <span className={s.badge}>{x.no}</span>
                  <h3 dir="auto">{x.title}</h3>
                  {PARTS.map((name, i) =>
                    x.parts[i].length ? (
                      <div key={name} className={s.docPart}>
                        <h4>{name}</h4>
                        <div className={s.part}><Lines lines={x.parts[i]} /></div>
                      </div>
                    ) : null
                  )}
                </article>
              ))}
            </section>
          ))}
        </div>
      )}
    </main>
  )
}
