import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Arrow, Point, Ring } from './Doodles'
import { fontVars } from './fonts'
import { KeepSheet, Kept, PrintSheet } from './Keep'
import { arrange, modeOf, shuffle, SIZE, sizeOf } from './layout'
import { buildModel } from './model'
import { Sheets, Txt } from './Note'
import { clamp, drop, fly, intro, reduced } from './motion'
import s from './sticky.module.css'

const HEX = /^#[0-9a-f]{3,8}$/i
const PAPERS = ['wall', 'cream', 'yellow', 'pink', 'blue', 'green', 'tape', 'ink']
const SORT_NAMES = { time: 'by time', kind: 'by kind', skill: 'by skill' }
const HEADINGS = { work: 'Experience', projects: 'Projects', skills: 'Skills', education: 'Education', contact: 'Contact' }
const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const at = (p, r = p.r) => `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${r.toFixed(2)}deg)`

export default function StickyWall({ resume, settings }) {
  const model = useMemo(() => buildModel(resume, settings), [resume, settings])
  const { notes, byId } = model
  const first = model.sorts.includes(settings?.sort) ? settings.sort : 'kind'

  const [size, setSize] = useState(null) // nothing until the browser has measured: the page is then a plain set of lists
  const [sort, setSort] = useState(first)
  const [padOpen, setPadOpen] = useState(false)
  const [moved, setMoved] = useState({})
  const [stack, setStack] = useState({}) // which notes were put down last
  const [keep, setKeep] = useState([])
  const [carry, setCarry] = useState(null) // { id, from, index }
  const [open, setOpen] = useState(null) // { id, page }
  const [sheet, setSheet] = useState(false)
  const [said, setSaid] = useState('')
  const [fresh, setFresh] = useState(true)

  const root = useRef(null)
  const plane = useRef(null)
  const dock = useRef(null)
  const carried = useRef(null)
  const els = useRef(new Map())
  const flags = useRef(new Map())
  const cam = useRef({ x: 0, y: 0 })
  const glide = useRef(0)
  const why = useRef('start') // what caused the last change of places
  const from = useRef(null) // where the carried note was let go, on screen
  const before = useRef(null)
  const press = useRef(null)
  const hand = useRef(null) // the carried note on screen: { x, y, w, h, dx, dy }
  const quiet = useRef(false) // swallow the click that ends a drag
  const top = useRef(1)
  const focusNext = useRef(null)

  const mode = size?.mode || 'desktop'
  const z = SIZE[mode]
  const live = Boolean(size)
  const arr = useMemo(() => (size ? arrange(model, sort, size.mode, { padOpen, width: size.w, height: size.h }) : null), [model, sort, size, padOpen])
  const places = useMemo(() => {
    if (!arr) return null
    const out = {}
    for (const id in arr.pos) out[id] = moved[id] ? { ...arr.pos[id], ...moved[id] } : arr.pos[id]
    return out
  }, [arr, moved])
  // the parts of the wall that have a name: for the pointers at the edge of the screen and for what is read aloud
  const parts = useMemo(() => {
    if (!arr) return []
    return arr.tapes
      .filter((t) => t.flag && t.group)
      .map((t) => {
        const all = [t, ...t.group.map((id) => arr.pos[id]).filter(Boolean)]
        const x = Math.min(...all.map((o) => o.x))
        const y = Math.min(...all.map((o) => o.y))
        return { key: t.key, text: t.label || t.text, x, y, w: Math.max(...all.map((o) => o.x + o.w)) - x, h: Math.max(...all.map((o) => o.y + o.h)) - y }
      })
      .concat(
        notes.filter((n) => n.group === 'contact' && !n.front.more).map((n) => ({ key: n.id, text: 'Contact', ...arr.pos[n.id] }))
      )
  }, [arr, notes])

  // ---- the camera

  const look = useCallback(() => {
    const c = cam.current
    if (plane.current) plane.current.style.transform = `translate3d(${-c.x}px, ${-c.y}px, 0)`
    if (!arr || arr.mode === 'phone') return
    const vw = root.current.clientWidth
    const vh = root.current.clientHeight
    const put = []
    for (const p of parts) {
      const el = flags.current.get(p.key)
      if (!el) continue
      const x = p.x - c.x
      const y = p.y - c.y
      const inView = Math.min(x + p.w, vw) - Math.max(x, 0) > Math.min(64, p.w * 0.5) && Math.min(y + p.h, vh - 48) - Math.max(y, 66) > 34
      el.dataset.away = !inView
      if (inView) continue
      const w = el.offsetWidth
      const cx = x + p.w / 2
      const cy = y + p.h / 2
      const spot = { x: clamp(cx - w / 2, 14, vw - w - 14), y: clamp(cy - 22, 84, vh - 176), w }
      const side = spot.x <= 14 || spot.x >= vw - w - 14
      for (let n = 0; n < 12; n++) {
        const hit = put.find((o) => Math.abs(o.y - spot.y) < 48 && spot.x < o.x + o.w + 8 && o.x < spot.x + w + 8)
        if (!hit) break
        if (side) spot.y = spot.y > vh / 2 ? hit.y - 50 : hit.y + 50
        else spot.x = hit.x + hit.w + 12
      }
      put.push(spot)
      el.style.transform = `translate(${spot.x}px, ${spot.y}px)`
      el.style.setProperty('--turn', `${Math.atan2(cy - spot.y - 22, cx - spot.x - w / 2)}rad`)
    }
  }, [arr, parts])

  const limit = useCallback(
    (x, y) => {
      const w = root.current?.clientWidth || 0
      const h = root.current?.clientHeight || 0
      return arr ? { x: clamp(x, 0, Math.max(0, arr.w - w)), y: clamp(y, 0, Math.max(0, arr.h - h)) } : { x: 0, y: 0 }
    },
    [arr]
  )
  const moveCam = useCallback(
    (x, y, soft) => {
      const c = limit(x, y)
      // past the edge the wall gives a little, then comes back
      cam.current = soft ? { x: c.x + (x - c.x) * 0.25, y: c.y + (y - c.y) * 0.25 } : c
      look()
    },
    [limit, look]
  )
  const glideTo = useCallback(
    (x, y, ms = 620) => {
      cancelAnimationFrame(glide.current)
      const to = limit(x, y)
      const a = { ...cam.current }
      if (reduced() || Math.hypot(to.x - a.x, to.y - a.y) < 2) return moveCam(to.x, to.y)
      const t0 = performance.now()
      const tick = (t) => {
        const k = Math.min(1, (t - t0) / ms)
        const e = 1 - (1 - k) ** 3
        cam.current = { x: a.x + (to.x - a.x) * e, y: a.y + (to.y - a.y) * e }
        look()
        if (k < 1) glide.current = requestAnimationFrame(tick)
      }
      glide.current = requestAnimationFrame(tick)
    },
    [limit, look, moveCam]
  )
  const goHome = useCallback(
    (now, sorted) => {
      const w = root.current.clientWidth
      const h = root.current.clientHeight
      const x = arr.home.x - w / 2
      // on a phone a new sort starts below the first notes, so go to where the change is
      const y = arr.mode === 'phone' ? (sorted ? arr.below : 0) : arr.home.y - (h - 40) / 2
      if (now) moveCam(x, y)
      else glideTo(x, y)
    },
    [arr, glideTo, moveCam]
  )
  const showRect = useCallback(
    (r) => {
      const w = root.current.clientWidth
      const h = root.current.clientHeight
      const c = cam.current
      const lo = arr?.mode === 'phone' ? 150 : 150
      const x = r.x - 30 < c.x ? r.x - 30 : r.x + r.w + 30 > c.x + w ? r.x + r.w + 30 - w : c.x
      const y = r.y - 80 < c.y ? r.y - 80 : r.y + r.h + lo > c.y + h ? r.y + r.h + lo - h : c.y
      if (x !== c.x || y !== c.y) glideTo(x, y, 380)
    },
    [arr, glideTo]
  )

  // ---- measuring, and what was kept last time

  useBrowserLayout(() => {
    const el = root.current
    const measure = () => {
      const w = el.clientWidth
      const h = window.innerHeight
      setSize((o) => {
        if (o && o.w === w) return o
        if (o) why.current = 'size'
        return { w, h, mode: modeOf(w), touch: window.matchMedia('(pointer: coarse)').matches }
      })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  const store = `sticky-wall:${model.slug}`
  useBrowserLayout(() => {
    try {
      const ids = JSON.parse(window.localStorage.getItem(store))
      if (Array.isArray(ids)) setKeep([...new Set(ids)].filter((id) => byId[id]))
    } catch {}
  }, [store, byId])
  const saved = useRef(false)
  useEffect(() => {
    // the first run still holds the empty row from before the stored one was read
    if (!saved.current) {
      saved.current = true
      return
    }
    try {
      window.localStorage.setItem(store, JSON.stringify(keep))
    } catch {}
  }, [keep, store])

  const wallColor = settings?.colors?.wall
  useEffect(() => {
    const old = document.body.style.background
    const paint = () => (document.body.style.background = HEX.test(wallColor || '') ? wallColor : '#eef0ec')
    const bare = () => (document.body.style.background = '#fff')
    paint()
    window.addEventListener('beforeprint', bare)
    window.addEventListener('afterprint', paint)
    return () => {
      window.removeEventListener('beforeprint', bare)
      window.removeEventListener('afterprint', paint)
      document.body.style.background = old
    }
  }, [wallColor])

  // ---- notes travel from where they were to where they are

  useBrowserLayout(() => {
    if (!places) return
    const cause = why.current
    why.current = ''
    const old = before.current
    before.current = places
    if (cause === 'start' || cause === 'size') {
      setMoved((m) => (Object.keys(m).length ? {} : m))
      goHome(true)
      if (cause === 'start') return intro(els.current, places, arr.cream, plane.current)
      return
    }
    look()
    if (cause === 'sort') goHome(false, true)
    if (!old || reduced()) return
    const c = cam.current
    const w = root.current.clientWidth
    const changed = Object.keys(places)
      .filter((id) => old[id] && (old[id].x !== places[id].x || old[id].y !== places[id].y))
      .sort((a, b) => old[a].x + old[a].y * 0.4 - (old[b].x + old[b].y * 0.4))
    changed.forEach((id, i) => {
      const el = els.current.get(id)
      if (!el || (cause === 'drop' && id === from.current?.id)) return
      const wave = cause === 'sort' || cause === 'pad'
      fly(el, old[id], places[id], at, wave ? { delay: Math.min(640, (i * 900) / Math.max(24, changed.length)), ms: 620 } : { delay: Math.min(120, Math.abs(old[id].x - c.x - w / 2) * 0.05), ms: 300 })
    })
  }, [places, arr, goHome, look])

  // the note just let go lands: on the wall, or on the Keep strip
  useBrowserLayout(() => {
    const f = from.current
    if (f && !carry) {
      from.current = null
      const kept = keep.includes(f.id)
      const el = kept ? dock.current?.querySelector(`[data-kept="${CSS.escape(f.id)}"]`) : els.current.get(f.id)
      if (el && !reduced()) drop(el, f, kept ? null : places?.[f.id], cam.current, at)
    }
    if (focusNext.current && !carry) {
      const { id, where } = focusNext.current
      focusNext.current = null
      const el = where === 'keep' ? dock.current?.querySelector(`[data-kept="${CSS.escape(id)}"] button`) : els.current.get(id)?.querySelector('button')
      el?.focus({ preventScroll: true })
    }
  }, [carry, keep, places])

  useEffect(() => () => cancelAnimationFrame(glide.current), [])

  // ---- picking up and putting down

  const raise = (id) => setStack((o) => ({ ...o, [id]: ++top.current }))
  const spot = useCallback(
    (x, y) => {
      const r = dock.current?.getBoundingClientRect()
      // with the keyboard the whole bottom edge counts as the strip: there is nowhere further down to go
      if (!r || y < r.top - 14 || (!hand.current?.keyboard && (x < r.left - 40 || x > r.right + 40))) return -1
      const items = [...dock.current.querySelectorAll('[data-kept]:not([data-out])')].map((e) => e.getBoundingClientRect())
      return items.filter((q) => (model.rtl ? q.left + q.width / 2 > x : q.left + q.width / 2 < x)).length
    },
    [model.rtl]
  )

  const lift = useCallback(
    (id, source, x, y, keyboard) => {
      const [w, h] = sizeOf(byId[id], z)
      const p = places[id]
      const c = cam.current
      let nx = p.x - c.x
      let ny = p.y - c.y
      if (source === 'keep') {
        const r = dock.current.querySelector(`[data-kept="${CSS.escape(id)}"]`).getBoundingClientRect()
        nx = keyboard ? r.left + r.width / 2 - w / 2 : x - w / 2
        ny = keyboard ? r.top + r.height / 2 - h / 2 : y - h * 0.3
      }
      if (x === undefined) {
        x = nx + w / 2
        y = ny + h / 2
      }
      hand.current = { id, x: nx, y: ny, w, h, dx: x - nx, dy: y - ny, keyboard }
      cancelAnimationFrame(glide.current)
      setOpen(null)
      setFresh(false)
      setCarry({ id, from: source, index: source === 'keep' ? keep.indexOf(id) : -1, keyboard })
      setSaid(keyboard ? `Picked up ${byId[id].label}. Arrow keys move it, K puts it on the Keep strip, Space puts it down, Escape puts it back.` : `Picked up ${byId[id].label}`)
    },
    [byId, keep, places, z]
  )

  const nameOf = (x, y) => {
    const hit = parts.find((p) => x > p.x - 40 && x < p.x + p.w + 40 && y > p.y - 20 && y < p.y + p.h + 40)
    return hit ? hit.text : ''
  }

  const putInKeep = useCallback(
    (id, index) => {
      const rest = keep.filter((k) => k !== id)
      const i = index < 0 ? rest.length : Math.min(index, rest.length)
      rest.splice(i, 0, id)
      setKeep(rest)
      setSaid(`${byId[id].label}: moved to Keep, position ${i + 1}`)
    },
    [byId, keep]
  )
  const putBack = (id) => {
    setKeep((k) => k.filter((o) => o !== id))
    raise(id)
    setSaid(`${byId[id].label}: back on the wall`)
  }

  const letGo = (toKeep) => {
    const h = hand.current
    if (!h || !carry) return
    const { id } = h
    from.current = { id, x: h.x, y: h.y, w: h.w, h: h.h }
    const c = cam.current
    const cx = h.x + h.dx
    const cy = h.y + h.dy
    const index = toKeep ? 99 : spot(cx, cy)
    if (index >= 0) {
      putInKeep(id, index)
      if (h.keyboard) focusNext.current = { id, where: 'keep' }
    } else {
      const p = { ...places[id], x: clamp(h.x + c.x, 4, arr.w - h.w - 4), y: clamp(h.y + c.y, 4, arr.h - h.h - 4) }
      const kept = new Set(keep)
      const away = shuffle({ ...places, [id]: p }, id, (k) => kept.has(k) || arr.closed.includes(k) || byId[k].size === 'cream' || byId[k].size === 'tabs')
      why.current = 'drop'
      setMoved((m) => {
        const out = { ...m, [id]: { x: p.x, y: p.y } }
        for (const k in away) out[k] = { x: clamp(away[k].x, 4, arr.w - away[k].w - 4), y: away[k].y }
        return out
      })
      raise(id)
      if (carry.from === 'keep') setKeep((k) => k.filter((o) => o !== id))
      if (h.keyboard) focusNext.current = { id, where: 'wall' }
      const near = nameOf(p.x + p.w / 2, p.y + p.h / 2)
      setSaid(`${byId[id].label}: ${near ? `moved to ${near}` : 'put down on the wall'}`)
    }
    hand.current = null
    setCarry(null)
  }
  const cancel = () => {
    const h = hand.current
    if (!h) return
    if (h.keyboard) focusNext.current = { id: h.id, where: carry?.from === 'keep' ? 'keep' : 'wall' }
    hand.current = null
    setCarry(null)
    setSaid(`${byId[h.id].label}: put back where it was`)
  }

  // carries the paper to where the hand is, and looks further along the wall when the hand is at its edge
  const follow = useCallback(() => {
    const h = hand.current
    if (h && carried.current) carried.current.style.transform = `translate(${h.x}px, ${h.y}px)`
  }, [])
  const feel = useCallback(() => {
    const h = hand.current
    if (!h) return
    const index = spot(h.x + h.dx, h.y + h.dy)
    setCarry((c) => (c && c.index !== index ? { ...c, index } : c))
  }, [spot])
  useBrowserLayout(follow, [carry, follow])

  const carrying = carry?.id
  useEffect(() => {
    if (!carrying || hand.current?.keyboard) return
    let raf
    const tick = () => {
      const h = hand.current
      if (h) {
        const vw = root.current.clientWidth
        const vh = root.current.clientHeight
        const x = h.x + h.dx
        const y = h.y + h.dy
        const pull = (v, max, a, b) => (v < a ? (v - a) / a : v > max - b ? (v - max + b) / b : 0)
        const low = vh - (dock.current?.getBoundingClientRect().top ?? vh)
        const overDock = spot(x, y) >= 0
        const ax = overDock || vw < 600 ? 0 : pull(x, vw, 70, 70)
        const ay = overDock ? 0 : pull(y, vh - low + 40, 90, 70)
        if (ax || ay) moveCam(cam.current.x + clamp(ax, -1, 1) * 13, cam.current.y + clamp(ay, -1, 1) * 13)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [carrying, moveCam, spot])

  // ---- pointer

  const onDown = (e) => {
    if (!live || e.button > 0 || sheet || press.current) return
    quiet.current = false
    const kept = e.target.closest('[data-kept]')
    const note = e.target.closest('[data-note]')
    if (!kept && e.target.closest('[data-ui]')) return
    cancelAnimationFrame(glide.current)
    const touch = e.pointerType !== 'mouse'
    const g = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, cam: { ...cam.current }, touch, kind: note || kept ? 'press' : 'pan', note: note?.dataset.note || kept?.dataset.kept, source: kept ? 'keep' : 'wall', trail: [] }
    press.current = g
    if (g.note && touch)
      g.timer = setTimeout(() => {
        if (press.current !== g || g.kind !== 'press') return
        g.kind = 'carry'
        root.current.setPointerCapture?.(g.id)
        navigator.vibrate?.(12)
        lift(g.note, g.source, g.x, g.y)
      }, 360)
    if (!note && !kept && e.target.closest('a, button') === null) setOpen(null)
  }
  const onMove = (e) => {
    const g = press.current
    if (!g || g.id !== e.pointerId) return
    g.x = e.clientX
    g.y = e.clientY
    const far = Math.hypot(g.x - g.x0, g.y - g.y0)
    if (g.kind === 'press' && far > (g.touch ? 9 : 5)) {
      if (g.touch) {
        clearTimeout(g.timer)
        g.kind = 'pan'
      } else {
        g.kind = 'carry'
        root.current.setPointerCapture?.(g.id)
        lift(g.note, g.source, g.x0, g.y0)
      }
    }
    if (g.kind === 'pan' && far > 3) {
      if (!g.panning) {
        g.panning = true
        root.current.dataset.panning = ''
        root.current.setPointerCapture?.(g.id)
        setFresh(false)
      }
      const now = performance.now()
      g.trail = [...g.trail.filter((p) => now - p.t < 90), { x: g.x, y: g.y, t: now }]
      const sideways = mode === 'phone' ? 0.3 : 1
      moveCam(g.cam.x - (g.x - g.x0) * sideways, g.cam.y - (g.y - g.y0), true)
    }
    if (g.kind === 'carry' && hand.current) {
      hand.current.x = g.x - hand.current.dx
      hand.current.y = g.y - hand.current.dy
      follow()
      feel()
    }
  }
  const onUp = (e) => {
    const g = press.current
    if (!g || g.id !== e.pointerId) return
    press.current = null
    clearTimeout(g.timer)
    delete root.current.dataset.panning
    if (g.kind === 'carry') {
      quiet.current = true
      if (e.type === 'pointercancel') cancel()
      else letGo()
    } else if (g.panning) {
      quiet.current = true
      // let go while moving: the wall runs on and slows down
      const a = g.trail[0]
      const b = g.trail[g.trail.length - 1]
      const dt = a && b && performance.now() - b.t < 60 ? Math.max(16, b.t - a.t) : 0
      const vx = dt ? ((b.x - a.x) / dt) * (mode === 'phone' ? 0 : 1) : 0
      const vy = dt ? (b.y - a.y) / dt : 0
      glideTo(cam.current.x - vx * 260, cam.current.y - vy * 260, 700)
    }
    if (quiet.current) setTimeout(() => (quiet.current = false), 60)
  }

  useEffect(() => {
    const el = root.current
    const wheel = (e) => {
      if (!arr || e.ctrlKey || e.target.closest?.('dialog')) return
      e.preventDefault()
      cancelAnimationFrame(glide.current)
      const k = e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? 400 : 1
      const side = e.shiftKey && !e.deltaX
      moveCam(cam.current.x + (side ? e.deltaY : e.deltaX) * k, cam.current.y + (side ? 0 : e.deltaY) * k)
      setFresh(false)
    }
    // a held note must not start the browser's own scrolling or its menu
    const menu = (e) => press.current?.touch && e.preventDefault()
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('contextmenu', menu)
    return () => {
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('contextmenu', menu)
    }
  }, [arr, moveCam])

  // ---- keys

  const onKey = (e) => {
    if (!live || sheet) return
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    const h = hand.current
    if (h?.keyboard) {
      if (e.key === ' ' || e.key === 'Enter') letGo()
      else if (e.key === 'Escape' || e.key === 'Tab') cancel()
      else if (e.key.toLowerCase() === 'k') letGo(true)
      else if (step) {
        const n = e.shiftKey ? 120 : 32
        const vw = root.current.clientWidth
        const vh = root.current.clientHeight
        const was = { ...cam.current }
        const x = h.x + step[0] * n
        const y = h.y + step[1] * n
        const past = (step[0] < 0 && x < 30) || (step[0] > 0 && x + h.w > vw - 30) || (step[1] < 0 && y < 70) || (step[1] > 0 && y + h.h > vh - 150)
        if (past) moveCam(was.x + step[0] * n, was.y + step[1] * n)
        // the wall moves under the note until it ends; after that the note itself goes on, down to the Keep strip
        if (!past || (cam.current.x === was.x && cam.current.y === was.y)) {
          h.x = clamp(x, 4 - h.w / 2, vw - h.w / 2)
          h.y = clamp(y, 10, vh - h.h / 2)
        }
        follow()
        feel()
      } else return
      e.preventDefault()
      e.stopPropagation()
      return
    }
    const note = e.target.closest?.('[data-note], [data-kept]')
    if (e.key === 'Escape' && open) return setOpen(null)
    if (e.key === ' ' && note && e.target.tagName === 'BUTTON' && !e.target.closest('[data-ui]:not([data-kept-list])')) {
      e.preventDefault()
      if (!e.repeat) lift(note.dataset.note || note.dataset.kept, note.dataset.kept ? 'keep' : 'wall', undefined, undefined, true)
    } else if (step && !e.altKey && !e.metaKey && !e.ctrlKey) {
      e.preventDefault()
      const n = e.shiftKey ? 400 : 140
      glideTo(cam.current.x + step[0] * n, cam.current.y + step[1] * n, 260)
    }
  }
  const onKeyUp = (e) => {
    if (e.key === ' ' && e.target.closest?.('[data-note], [data-kept]') && !e.target.closest('[data-tool]')) e.preventDefault()
  }
  const onFocus = (e) => {
    const id = e.target.closest?.('[data-note]')?.dataset.note
    if (id && places && !carry && e.target.matches(':focus-visible')) showRect(places[id])
  }

  // ---- a tap: open the pad, bring the next sheet forward, or put the note back

  const grown = (id) => (byId[id].size === 'm' ? 264 / z.S : byId[id].size === 's' ? 1.42 : byId[id].size === 'cream' && mode !== 'phone' ? 1.04 : 1)
  const tap = (id) => {
    if (quiet.current) return
    if (arr.closed.includes(id)) {
      why.current = 'pad'
      setPadOpen(true)
      setSaid(`Earlier jobs fanned out`)
      return
    }
    const n = byId[id].backs.length
    if (open?.id === id) {
      if (open.page < n) return setOpen({ id, page: open.page + 1 })
      return setOpen(null)
    }
    setFresh(false)
    setOpen({ id, page: n ? 1 : 0 })
    raise(id)
    const p = places[id]
    const k = grown(id)
    showRect({ x: p.x - (p.w * (k - 1)) / 2, y: p.y - (p.h * (k - 1)) / 2, w: p.w * k, h: p.h * k })
  }
  const sortBy = (k) => {
    if (k === sort && !Object.keys(moved).length) return goHome(false, true)
    why.current = 'sort'
    setMoved({})
    setOpen(null)
    setSort(k)
    setSaid(`Wall sorted ${SORT_NAMES[k]}`)
  }
  const closePad = () => {
    why.current = 'pad'
    setPadOpen(!padOpen)
  }

  // ---- paper

  const style = {}
  for (const k of PAPERS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]

  const drawNote = (n, first) => {
    const [w, h] = sizeOf(n, z)
    const p = places?.[n.id]
    const isOpen = open?.id === n.id
    const k = isOpen ? grown(n.id) : 1
    const side = mode === 'phone' && p && isOpen ? clamp(p.x + w / 2, (w * k) / 2 + 10, size.w - (w * k) / 2 - 10) - p.x - w / 2 : 0
    const inPad = arr?.closed.includes(n.id)
    return (
      <li
        key={n.id}
        ref={(el) => (el ? els.current.set(n.id, el) : els.current.delete(n.id))}
        className={s.note}
        data-note={n.id}
        data-size={n.size}
        data-open={isOpen || undefined}
        data-carried={carry?.id === n.id || undefined}
        hidden={live && keep.includes(n.id) ? true : undefined}
        style={{
          '--s': `${n.size === 's' ? z.K : z.S}px`,
          '--w': `${w}px`,
          '--h': `${h}px`,
          '--grow': k,
          '--side': `${side}px`,
          ...(p && { transform: isOpen ? at(p, 0) : at(p), zIndex: isOpen ? 9999 : inPad ? 200 - arr.closed.indexOf(n.id) : (stack[n.id] || 0) + (n.size === 's' || n.size === 'cream' ? 2 : 1) }),
        }}
      >
        <div className={s.body}>
          <Sheets note={n} page={isOpen ? open.page : 0} open={isOpen} />
          {live && (
            <button
              type="button"
              className={s.handle}
              onClick={() => tap(n.id)}
              aria-label={inPad && first !== n.id ? `${n.label}, in the pad of earlier jobs` : n.label}
              aria-expanded={n.backs.length ? isOpen : undefined}
              aria-describedby="sw-help"
            />
          )}
        </div>
        {isOpen && (
          <div className={s.tools} data-ui data-tool>
            <button
              type="button"
              className={s.pill}
              onClick={() => {
                const r = els.current.get(n.id).getBoundingClientRect()
                from.current = { id: n.id, x: r.left, y: r.top, w, h }
                focusNext.current = { id: n.id, where: 'keep' }
                setOpen(null)
                putInKeep(n.id, -1)
              }}
            >
              Keep this
            </button>
          </div>
        )}
      </li>
    )
  }

  const list = (group, more) => notes.filter((n) => n.group === group && (!more || more(n)))
  const kept = keep.map((id) => byId[id])
  const over = carry && carry.index >= 0

  return (
    <div
      ref={root}
      className={`${s.root} ${fontVars}`}
      style={style}
      dir={model.rtl ? 'rtl' : undefined}
      data-live={live || undefined}
      data-mode={mode}
      data-sorts={model.sorts.length > 1 ? '' : undefined}
      data-carrying={carry ? '' : undefined}
      data-reading={open ? '' : undefined}
      data-row={kept.length ? '' : undefined}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onClickCapture={(e) => {
        if (!quiet.current) return
        e.preventDefault()
        e.stopPropagation()
      }}
      onDragStart={(e) => e.preventDefault()}
      onKeyDown={onKey}
      onKeyUp={onKeyUp}
      onFocus={onFocus}
    >
      {live && model.sorts.length > 1 && (
        <nav className={s.sorts} data-ui aria-label="Sort the wall">
          {model.sorts.map((k) => (
            <button key={k} type="button" aria-pressed={sort === k} onClick={() => sortBy(k)}>
              {SORT_NAMES[k]}
              {sort === k && <Ring className={s.ring} />}
            </button>
          ))}
        </nav>
      )}
      {live && mode !== 'phone' && (
        <p className={s.hint} data-gone={!fresh || undefined}>
          {arr.w > size.w + 40 ? 'Drag the wall to look around. ' : ''}{size.touch ? 'Hold any note to pick it up, and stick it where you like.' : 'Pick up any note and stick it where you like.'}
        </p>
      )}

      <main ref={plane} className={s.plane} dir="ltr" style={arr ? { width: arr.w, height: arr.h } : undefined}>
        {live && (
          <div className={s.paint} aria-hidden="true">
            <i className={s.sun} style={{ left: arr.home.x, top: arr.pos[arr.cream].y }} />
            {mode !== 'phone' && <i className={s.switch} />}
            <i className={s.skirting} />
          </div>
        )}
        <section>
          <ul>{list('about').map((n) => drawNote(n))}</ul>
        </section>
        {['work', 'projects', 'skills', 'education', 'contact'].map((g) => {
          const group = list(g)
          if (!group.length) return null
          return (
            <section key={g}>
              <h2 className={s.heading}>{HEADINGS[g]}</h2>
              {g !== 'skills' ? (
                <ul>{group.map((n) => drawNote(n, arr?.closed[0]))}</ul>
              ) : (
                model.kinds.map((k, i) => (
                  <div key={i}>
                    {!k.plain && (
                      <h3 className={`${s.heading} ${s.lesser}`}>
                        <Txt>{k.name}</Txt>
                      </h3>
                    )}
                    <ul>{k.ids.map((id) => drawNote(byId[id]))}</ul>
                  </div>
                ))
              )}
            </section>
          )
        })}
        {live && (
          <div key={`${sort}-${mode}`} className={s.strips}>
            {arr.tapes.map((t, i) => {
              const look = { left: t.x, top: t.y, width: t.w, height: t.h, transform: `rotate(${t.r}deg)`, '--i': i }
              return t.pad ? (
                <button key={t.key} type="button" data-ui className={`${s.tape} ${s.smallTape} ${s.padTape}`} style={look} onClick={closePad} aria-expanded={padOpen}>
                  earlier
                </button>
              ) : (
                <div key={t.key} className={`${s.tape} ${t.small ? s.smallTape : ''} ${t.long ? s.longTape : ''}`} style={look} aria-hidden="true">
                  <Txt>{t.text}</Txt>
                </div>
              )
            })}
            {arr.marks.filter((m) => !m.ids?.some((id) => moved[id] || keep.includes(id) || carry?.id === id)).map((m) =>
              m.kind === 'year' ? (
                <b key={m.key} className={s.year} style={{ left: m.x, top: m.y, width: m.w, height: m.h }} aria-hidden="true">
                  {m.text}
                </b>
              ) : (
                <Arrow key={m.key} className={s.mark} style={{ left: m.x, top: m.y, width: m.w, height: m.h }} flip={model.rtl} />
              )
            )}
          </div>
        )}
      </main>

      {live && mode !== 'phone' && (
        <nav className={s.flags} aria-label="Further along the wall">
          {parts.map((p) => (
            <button
              key={p.key}
              ref={(el) => (el ? flags.current.set(p.key, el) : flags.current.delete(p.key))}
              type="button"
              data-ui
              data-away="false"
              className={s.flag}
              onClick={() => {
                const w = root.current.clientWidth
                const h = root.current.clientHeight
                setFresh(false)
                glideTo(p.x + p.w / 2 - w / 2, p.y + p.h / 2 - (h - 60) / 2)
              }}
            >
              <Txt>{p.text}</Txt>
              <Point className={s.point} />
            </button>
          ))}
        </nav>
      )}

      {live && (
        <section ref={dock} className={s.dock} data-ui data-kept-list data-over={over || undefined} data-wanted={carry ? '' : undefined} aria-labelledby="sw-keep">
          <div className={s.keepTape} aria-hidden="true" />
          <h2 id="sw-keep" className={s.keepName}>
            Keep
          </h2>
          {!kept.length && !over && (
            <p className={s.keepHint}>{mode === 'phone' ? 'Hold a note, then drop it here' : 'Drop notes here to make your own short row'}</p>
          )}
          {(kept.length > 0 || over) && (
            <Kept
              kept={kept}
              z={z}
              carry={carry}
              tall={mode === 'phone' ? 52 : 96}
              room={mode === 'phone' ? size.w - 176 : Math.min(size.w * 0.7, 900) - 230}
              onOpen={() => !quiet.current && setSheet(true)}
            />
          )}
          {kept.length > 0 && (
            <button type="button" className={s.pill} onClick={() => setSheet(true)}>
              {mode === 'phone' ? 'Open' : 'Open the row'}
            </button>
          )}
        </section>
      )}

      {carry && (
        <div className={s.carry} ref={carried} aria-hidden="true">
          <div
            className={s.body}
            data-size={byId[carry.id].size}
            data-over={over || undefined}
            style={{ '--s': `${byId[carry.id].size === 's' ? z.K : z.S}px`, '--w': `${sizeOf(byId[carry.id], z)[0]}px`, '--h': `${sizeOf(byId[carry.id], z)[1]}px` }}
          >
            <Sheets note={byId[carry.id]} still />
          </div>
        </div>
      )}

      {sheet && (
        <KeepSheet
          model={model}
          kept={kept}
          mode={mode}
          onMove={(id, by) => {
            const i = keep.indexOf(id)
            const next = keep.filter((k) => k !== id)
            next.splice(clamp(i + by, 0, next.length), 0, id)
            setKeep(next)
            setSaid(`${byId[id].label}: moved to Keep, position ${next.indexOf(id) + 1}`)
          }}
          onBack={putBack}
          onClear={() => {
            setKeep([])
            setSheet(false)
            setSaid('All notes are back on the wall')
          }}
          onClose={() => setSheet(false)}
        />
      )}
      {live && kept.length > 0 && <PrintSheet model={model} kept={kept} />}

      {live && (
        <>
          <p id="sw-help" className={s.sr}>
            Press Enter to bring the next sheet forward. Press Space to pick the note up.
          </p>
          <p className={s.sr} role="status">
            {said}
          </p>
        </>
      )}
    </div>
  )
}
