// The desk itself: where each sheet is, how it slides, and what a hand can do to it.
// Sheets are moved by writing transforms straight to their elements; React only hears about
// what changes the page (which sheets are dealt, which one is squared up).
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { chance, clamp, plan, restingPlace, rows } from './layout'

const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const SLIDE = 620 // ms a sheet takes to stop on the blotter
const TURN = 12 // the furthest a sheet turns, in degrees
const START = { dealt: [], held: null, spread: false, said: '' }

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function useDesk({ count, rtl, say }) {
  const stage = useRef(null)
  const els = useRef([])
  const bodies = useRef([])
  const loop = useRef(0)
  const timers = useRef(new Set())
  const drag = useRef(null)
  const skipClick = useRef(false)
  const opened = useRef(false)
  const geo = useRef(null)
  const now = useRef(START)
  const [g, setG] = useState(null)
  const [view, setView] = useState(START)

  const change = useCallback((patch) => {
    now.current = { ...now.current, ...patch }
    setView(now.current)
  }, [])
  const later = useCallback((fn, ms) => {
    const id = setTimeout(() => {
      timers.current.delete(id)
      fn()
    }, ms)
    timers.current.add(id)
  }, [])

  // ---- drawing -----------------------------------------------------------------------------
  const draw = (i) => {
    const b = bodies.current[i]
    const el = els.current[i]
    if (el && b) el.style.transform = `translate(${(b.x - b.w / 2).toFixed(2)}px, ${(b.y - b.h / 2).toFixed(2)}px) rotate(${b.a.toFixed(3)}deg) scale(${b.s.toFixed(4)})`
  }
  const land = (i) => {
    const el = els.current[i]
    if (!el) return
    delete el.dataset.moving
    if (now.current.dealt.includes(i)) el.dataset.landed = ''
  }

  // A moving sheet touches the ones it passes over and takes them along a few pixels.
  const nudge = (i, m, vx, vy) => {
    const b = bodies.current[i]
    const speed = Math.hypot(vx, vy)
    if (speed < 0.15) return
    for (const j of now.current.dealt) {
      const o = bodies.current[j]
      if (j === i || !o || o.move || m.touched.has(j) || j === now.current.held || j === drag.current?.i) continue
      const reachX = ((b.w * b.s + o.w * o.s) / 2) * 0.8
      const reachY = ((b.h * b.s + o.h * o.s) / 2) * 0.8
      if (Math.abs(b.x - o.x) > reachX || Math.abs(b.y - o.y) > reachY) continue
      m.touched.add(j)
      const d = clamp(speed * 3.2, 2, 7)
      const side = Math.sign(vx * (o.y - b.y) - vy * (o.x - b.x)) || 1
      send(j, { x: o.x + (vx / speed) * d, y: o.y + (vy / speed) * d, a: clamp(o.a - side * 0.9, -TURN, TURN), s: o.s }, { T: 280, quiet: true })
      o.rest = { ...o.move.to }
    }
  }

  const frame = (t) => {
    loop.current = 0
    let busy = false
    bodies.current.forEach((b, i) => {
      const m = b.move
      if (!m) return
      if (m.t0 === null) m.t0 = t
      const k = clamp((t - m.t0 - m.wait) / m.T, 0, 1)
      if (t - m.t0 < m.wait) {
        busy = true
        return
      }
      // friction takes speed off evenly, which is a square curve; a hand placing a sheet is softer
      const e = m.hand ? 1 - (1 - k) ** 3 : 1 - (1 - k) ** 2
      const px = b.x
      const py = b.y
      b.x = m.from.x + (m.to.x - m.from.x) * e
      b.y = m.from.y + (m.to.y - m.from.y) * e
      b.a = m.from.a + (m.to.a - m.from.a) * e + (m.rock ? Math.sin(k * Math.PI * 5) * m.rock * (1 - k) ** 1.6 * Math.min(1, k * 3) : 0)
      b.s = m.from.s + (m.to.s - m.from.s) * (1 - (1 - k) ** 3)
      if (m.pushes && k > 0) nudge(i, m, (b.x - px) / 16, (b.y - py) / 16)
      if (k >= 1) {
        b.move = null
        land(i)
        m.end?.()
      } else busy = true
      draw(i)
    })
    if ((busy || bodies.current.some((b) => b.move)) && !loop.current) loop.current = requestAnimationFrame(frame)
  }

  function send(i, to, { T = SLIDE, wait = 0, hand = false, rock = 0, pushes = false, quiet = false, end } = {}) {
    const b = bodies.current[i]
    if (!b) return
    if (still() || document.hidden) {
      Object.assign(b, to, { move: null })
      draw(i)
      land(i)
      end?.()
      return
    }
    b.move = { from: { x: b.x, y: b.y, a: b.a, s: b.s }, to, T, wait, hand, rock, pushes, end, t0: null, touched: new Set() }
    if (!quiet && els.current[i]) els.current[i].dataset.moving = ''
    if (!loop.current) loop.current = requestAnimationFrame(frame)
  }

  // ---- places ------------------------------------------------------------------------------
  const inPile = (i) => {
    const p = geo.current.pile
    const step = Math.min(1.5, 20 / count)
    // the pile shows its thickness where the edge can be seen: on the near side, or above when it hangs off the desk
    const over = geo.current.mode === 'desktop' ? 1 : -1
    // squared up along the top edge, whatever the length of the sheet
    const up = ((bodies.current[i].h - geo.current.sheet.h) / 2) * geo.current.desk
    return { x: p.x + i * step * (geo.current.mode === 'phone' ? 0 : 0.6) * (rtl ? -1 : 1), y: p.y + up + i * step * over, a: i ? (chance(i, 9) - 0.5) * 0.9 : 0, s: geo.current.desk }
  }
  const inTray = (i) => {
    const t = geo.current.tray
    return { x: t.x + (chance(i, 4) - 0.5) * 14, y: t.y - (bodies.current[i].h * t.s) / 2 + chance(i, 8) * 8, a: (chance(i, 3) - 0.5) * 9, s: t.s }
  }
  const reading = (i) => ({ ...geo.current.middle, a: (chance(i, 3) - 0.5) * 1.6, s: 1 })
  // the rows of "Deal all", with shorter sheets level along the top
  const inRows = () =>
    rows(count, geo.current, rtl).map((to, i) => ({ ...to, y: to.y + ((bodies.current[i].h - geo.current.sheet.h) / 2) * to.s }))
  // squared up where it lies, moved only as far as it must to be seen whole
  const squared = (i) => {
    const { W, H, read, mode, middle } = geo.current
    const b = bodies.current[i]
    if (mode === 'phone') return { ...middle, a: 0, s: 1 }
    const from = b.rest || b
    const hw = (b.w * read) / 2 + 14
    const hh = (b.h * read) / 2 + 14
    return { x: hw * 2 > W ? W / 2 : clamp(from.x, hw, W - hw), y: hh * 2 > H ? H / 2 : clamp(from.y, hh, H - hh), a: 0, s: read }
  }
  const onDesk = (i, to) => {
    const { W, H } = geo.current
    const b = bodies.current[i]
    return { ...to, x: clamp(to.x, b.w * to.s * 0.42, W - b.w * to.s * 0.42), y: clamp(to.y, b.h * to.s * 0.46, H - b.h * to.s * 0.34), a: clamp(to.a, -TURN, TURN) }
  }
  const paged = () => geo.current?.mode === 'phone' && !now.current.spread

  const restack = () => {
    const { dealt, held } = now.current
    els.current.forEach((el, i) => {
      if (!el) return
      const z = dealt.indexOf(i)
      el.style.zIndex = i === drag.current?.i ? 900 : i === held ? 800 : z >= 0 ? 200 + z : 150 - i
    })
  }

  // ---- what a visitor can do ---------------------------------------------------------------
  const putDown = () => {
    const { held } = now.current
    if (held === null) return
    const b = bodies.current[held]
    if (b?.rest) send(held, b.rest, { T: 300, hand: true })
    now.current = { ...now.current, held: null }
  }

  const deal = (throwTo) => {
    const i = now.current.dealt.length
    if (i >= count || !geo.current) return
    const { W, H } = geo.current
    const before = i - 1
    const onPhone = paged()
    putDown()
    change({ dealt: [...now.current.dealt, i], held: null, said: say(i) })
    const b = bodies.current[i]
    if (onPhone) {
      if (before >= 0) send(before, inTray(before), { T: 420, hand: true })
      send(i, { ...reading(i), a: clamp(throwTo?.a ?? reading(i).a, -1.4, 1.4) }, { T: 520, rock: 1.2 })
      return
    }
    const to = onDesk(i, throwTo || { ...restingPlace(i, geo.current, W, H, rtl), s: geo.current.desk })
    b.rest = to
    send(i, to, { T: throwTo?.T || SLIDE, pushes: true, rock: throwTo ? 0 : 1 })
  }

  // phone only: the last sheet in the out-tray comes back, and the one being read returns to the pile
  const takeBack = () => {
    const i = now.current.dealt.length - 1
    if (i < 1 || !paged()) return
    delete els.current[i]?.dataset.landed
    send(i, inPile(i), { T: 420, hand: true })
    send(i - 1, reading(i - 1), { T: 460, hand: true })
    change({ dealt: now.current.dealt.slice(0, -1), said: say(i - 1) })
  }

  const hold = (i) => {
    if (now.current.held === i) return
    putDown()
    change({ dealt: [...now.current.dealt.filter((j) => j !== i), i], held: i, said: say(i) })
    send(i, squared(i), { T: 260, hand: true })
  }
  const letGo = () => {
    if (now.current.held === null) return
    putDown()
    change({ held: null })
  }

  const dealAll = () => {
    const had = new Set(now.current.dealt)
    const poses = inRows()
    change({ dealt: poses.map((_, i) => i), held: null, spread: true, said: `All ${count} memos are on the desk.` })
    poses.forEach((to, i) => {
      bodies.current[i].rest = to
      send(i, to, { T: 560, wait: had.has(i) ? 0 : 60 + i * Math.min(45, 700 / count), hand: had.has(i) })
    })
  }

  const gather = () => {
    const all = now.current.dealt
    all.forEach((i) => {
      delete els.current[i]?.dataset.landed
      bodies.current[i].rest = null
      send(i, inPile(i), { T: 480, wait: (count - 1 - i) * Math.min(28, 420 / count), hand: true })
    })
    change({ dealt: [], held: null, spread: false, said: `The memos are back in the pile, in order.` })
  }

  // ---- size --------------------------------------------------------------------------------
  // Measures the sheets and puts everything where it belongs for this size, without movement.
  const arrange = (old) => {
    const G = geo.current
    const { dealt, held, spread } = now.current
    els.current.length = count
    els.current.forEach((el, i) => {
      const b = (bodies.current[i] = bodies.current[i] || { x: 0, y: 0, a: 0, s: 1, rest: null, move: null })
      b.w = el.offsetWidth
      b.h = el.offsetHeight
    })
    const poses = spread ? inRows() : null
    for (let i = 0; i < count; i++) {
      const el = els.current[i]
      const b = bodies.current[i]
      const was = b.move
      b.move = null
      delete el.dataset.moving
      let to
      if (!dealt.includes(i)) to = inPile(i)
      else if (poses) b.rest = to = poses[i]
      else if (G.mode === 'phone') to = i === dealt.length - 1 ? reading(i) : inTray(i)
      else {
        const at = b.rest || { ...restingPlace(i, G, G.W, G.H, rtl), s: G.desk }
        const same = old && old.mode === G.mode
        b.rest = to = onDesk(i, same && b.rest ? { ...at, x: (at.x * G.W) / old.W, y: (at.y * G.H) / old.H, s: G.desk } : { ...restingPlace(i, G, G.W, G.H, rtl), s: G.desk })
      }
      if (i === held) to = G.mode === 'phone' && !spread ? reading(i) : i === 0 && !spread && dealt.length === 1 ? { ...G.middle, a: -1.3, s: G.read } : squared(i)
      Object.assign(b, { x: to.x, y: to.y, a: to.a, s: to.s })
      draw(i)
      if (dealt.includes(i) || was) land(i)
    }
    restack()
  }

  useBrowserLayout(() => {
    const el = stage.current
    const measure = () => {
      const W = el.clientWidth
      const H = el.clientHeight
      if (!W || !H || (geo.current && geo.current.W === W && geo.current.H === H)) return
      setG({ ...plan(W, H, rtl), W, H })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [rtl])

  useBrowserLayout(() => {
    if (!g) return
    const old = geo.current
    geo.current = g
    arrange(old)
  }, [g, count])

  // a sheet that changed its length keeps its top edge where it was
  const remeasure = useCallback(() => {
    if (!geo.current) return
    const busy = bodies.current.some((b) => b.move) || drag.current
    if (!busy && els.current.some((el, i) => el && bodies.current[i] && el.offsetHeight !== bodies.current[i].h)) arrange(geo.current)
  }, [])

  useBrowserLayout(restack, [view])

  // The authored moment: the introduction slides out of the pile and rocks to a stop.
  useEffect(() => {
    if (!g || opened.current) return
    opened.current = true
    const open = () => {
      if (now.current.dealt.length) return
      const G = geo.current
      if (G.mode === 'phone') return deal()
      bodies.current[0].rest = { x: G.middle.x + (rtl ? -14 : 14), y: Math.min(G.middle.y, G.H - 60), a: -3.2, s: G.desk }
      change({ dealt: [0], held: 0, said: '' })
      send(0, { ...G.middle, a: -1.3, s: G.read }, { T: 1050, rock: 3.4 })
    }
    if (still()) open()
    else later(open, 420)
  }, [g])

  useEffect(() => {
    const waiting = timers.current
    return () => {
      cancelAnimationFrame(loop.current)
      loop.current = 0
      waiting.forEach(clearTimeout)
      waiting.clear()
      opened.current = false
    }
  }, [])

  // ---- hands -------------------------------------------------------------------------------
  const onPointerDown = (e) => {
    if (e.button || !geo.current || drag.current) return
    const pile = e.target.closest('[data-pile]')
    const sheet = e.target.closest('[data-sheet]')
    const control = e.target.closest('a, button')
    if (control && !pile) return
    if (!pile && !sheet) return letGo()
    const i = pile ? now.current.dealt.length : Number(sheet.dataset.sheet)
    if (i >= count) return
    const held = now.current.held === i
    // text on a squared-up sheet can be selected with a mouse; a sheet with more text than room scrolls
    if (held && e.pointerType === 'mouse' && e.target.closest('p, dd, li, h1, h2')) return
    if (!pile && paged() && els.current[i].dataset.long !== undefined) return
    const b = bodies.current[i]
    b.move = null
    const d = (drag.current = {
      i, pile: Boolean(pile), held, id: e.pointerId, x0: e.clientX, y0: e.clientY, bx: b.x, by: b.y, a0: b.a, far: 0, trail: [[e.timeStamp, e.clientX, e.clientY]],
    })
    const move = (ev) => {
      if (ev.pointerId !== d.id) return
      const dx = ev.clientX - d.x0
      const dy = ev.clientY - d.y0
      const was = d.far
      d.far = Math.max(d.far, Math.hypot(dx, dy))
      if (d.far < 7) return
      if (was < 7) {
        els.current[i].dataset.moving = ''
        els.current[i].dataset.lifted = ''
        restack()
      }
      d.trail.push([ev.timeStamp, ev.clientX, ev.clientY])
      while (d.trail.length > 2 && ev.timeStamp - d.trail[0][0] > 90) d.trail.shift()
      const phone = paged()
      b.x = d.bx + dx * (phone ? 0.35 : 1)
      b.y = d.by + dy
      const [t1, x1] = d.trail[0]
      const lean = clamp(((ev.clientX - x1) / Math.max(16, ev.timeStamp - t1)) * 3, -5, 5)
      b.a += (clamp(d.a0 + lean, -TURN, TURN) - b.a) * 0.25
      draw(i)
    }
    const stop = (ev) => {
      if (ev.pointerId !== d.id) return
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
      drag.current = null
      delete els.current[i]?.dataset.lifted
      if (d.far < 7) {
        // a click: the pile's own button answers for the pile, so a keyboard can do the same
        if (!d.pile && ev.type === 'pointerup' && !paged()) {
          if (d.held) letGo()
          else hold(i)
        } else land(i)
        return restack()
      }
      skipClick.current = true
      setTimeout(() => (skipClick.current = false), 0)
      const [t1, x1, y1] = d.trail[0]
      const span = Math.max(16, ev.timeStamp - t1)
      const idle = ev.timeStamp - d.trail[d.trail.length - 1][0] > 90
      const vx = idle ? 0 : clamp((ev.clientX - x1) / span, -4, 4)
      const vy = idle ? 0 : clamp((ev.clientY - y1) / span, -4, 4)
      release(d, vx, vy, ev.clientX - d.x0, ev.clientY - d.y0, ev.type === 'pointercancel')
      restack()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
  }

  const release = (d, vx, vy, dx, dy, dropped) => {
    const { i } = d
    const b = bodies.current[i]
    if (paged()) {
      const up = !dropped && (dy < -70 || (vy < -0.35 && dy < -12))
      const down = !dropped && (dy > 90 || (vy > 0.45 && dy > 12))
      if (d.pile) return up ? deal({ a: b.a }) : send(i, inPile(i), { T: 260, hand: true })
      if (up && now.current.dealt.length < count) return deal()
      if (down && now.current.dealt.length > 1) return takeBack()
      return send(i, reading(i), { T: 300, hand: true })
    }
    const speed = Math.hypot(vx, vy)
    if (d.pile && (dropped || (Math.hypot(dx, dy) < 70 && speed < 0.3))) return send(i, inPile(i), { T: 260, hand: true })
    // where a sheet let go at this speed runs out of it, and how far the off-centre grip turns it
    const s = b.rest?.s || geo.current.desk
    const grip = { x: d.x0 - stage.current.getBoundingClientRect().left - d.bx, y: d.y0 - stage.current.getBoundingClientRect().top - d.by }
    const spin = clamp((grip.x * vy - grip.y * vx) / 42, -9, 9)
    const free = { x: b.x + (vx * SLIDE) / 2, y: b.y + (vy * SLIDE) / 2, a: b.a + spin + (chance(i, 11) - 0.5) * 2, s }
    const to = onDesk(i, free)
    const run = Math.hypot(to.x - b.x, to.y - b.y)
    const T = speed > 0.12 ? clamp((2 * run) / speed, 260, SLIDE) : 180
    if (d.pile) return deal({ ...to, T })
    b.rest = to
    change({ dealt: [...now.current.dealt.filter((j) => j !== i), i], held: d.held ? null : now.current.held })
    send(i, to, { T, pushes: true })
  }

  const onPile = () => {
    if (skipClick.current) return
    if (now.current.dealt.length >= count) gather()
    else deal()
  }

  // ---- keys --------------------------------------------------------------------------------
  const act = useRef({})
  act.current = { deal, gather, hold, letGo, takeBack, paged }
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || !geo.current) return
      const a = act.current
      const control = e.target.closest?.('a, button, input, textarea, select')
      const { dealt, held } = now.current
      const sheet = e.target.closest?.('[data-sheet]')
      if (e.key === ' ' && !control) {
        e.preventDefault()
        a.deal()
      } else if (e.key === 'g' || e.key === 'G') a.gather()
      else if (e.key === 'Escape') a.letGo()
      else if (e.key === 'Enter' && sheet && e.target === sheet && !a.paged()) {
        const i = Number(sheet.dataset.sheet)
        if (held === i) a.letGo()
        else a.hold(i)
      } else if (e.key.startsWith('Arrow') && dealt.length) {
        e.preventDefault()
        const on = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1
        if (a.paged()) {
          if (on > 0) a.deal()
          else a.takeBack()
          return
        }
        const order = [...dealt].sort((x, y) => x - y)
        const at = sheet ? order.indexOf(Number(sheet.dataset.sheet)) : held !== null ? order.indexOf(held) : on > 0 ? -1 : 0
        const i = order[(at + on + order.length) % order.length]
        if (held !== null) a.hold(i)
        else change({ dealt: [...dealt.filter((j) => j !== i), i] })
        els.current[i]?.focus({ preventScroll: true })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [change])

  return { stage, els, g, view, paged: g?.mode === 'phone' && !view.spread, onPointerDown, onPile, dealAll, gather, takeBack, remeasure }
}
