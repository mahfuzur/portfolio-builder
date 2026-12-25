// The hand on the table: dealing, dragging, flicking, stacking, turning over, and tidying up.
// Prints are moved by writing transforms straight to their elements; React hears only about what changes the page.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { hang, onTable, LIMIT, scatter } from './scatter'
import { overlaps, step, STEP } from './physics'
import { random } from './scenes'

const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const glide = (k) => 1 - (1 - k) ** 3
const ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2)
const TAPS = 360 // ms between the two taps that turn a print
const FLICK = 160 // px/s: slower than this and a print is put down, not thrown
const NUDGE = 26

// A story a little too long for its back is written smaller; one that still does not fit scrolls.
function fitBack(el) {
  const story = el.querySelector('[data-story]')
  for (const k of [1, 0.93, 0.86, 0.8, 0.75]) {
    story.style.setProperty('--fit', k)
    if (story.scrollHeight <= story.clientHeight + 1) break
  }
}

export function useTable({ prints, seed, start, deal }) {
  const table = useRef(null)
  const shelf = useRef(null)
  const envelope = useRef(null)
  const hint = useRef(null)
  const controls = useRef(null)
  const count = useRef(null)
  const els = useRef(new Map())
  const clips = useRef(new Map())
  const world = useRef(null) // { bodies, byId, W, H, mode, over, top }
  const loop = useRef(0)
  const hand = useRef(null)
  const lastTap = useRef({ id: '', t: 0 })
  const plan = useRef(null) // what the next layout of the table should do: deal, place, or throw from given places
  const tidyFrom = useRef(null)
  const now = useRef({ mode: 'still', open: null })
  const [mode, setModeState] = useState('still') // still until scripts run, then table or tidy
  const [open, setOpen] = useState(null)
  const [picked, setPicked] = useState(null)
  const [pack, setPack] = useState(0)
  const [said, setSaid] = useState('')

  const setMode = (m) => {
    now.current.mode = m
    setModeState(m)
  }

  /* ---- drawing ---- */

  const draw = (b) => {
    if (b.on) {
      const p = b.on.to
      const c = Math.cos(p.a)
      const s = Math.sin(p.a)
      b.x = p.x + b.on.x * c - b.on.y * s
      b.y = p.y + b.on.x * s + b.on.y * c
      b.a = p.a + b.on.a
      b.lift = p.lift
      b.bump = p.bump
      b.shown = p.shown
    }
    const el = b.el
    const k = b.s * (1 + 0.07 * b.lift + b.bump)
    el.style.transform = `translate(${(b.x - b.dw / 2).toFixed(2)}px,${(b.y - b.dh / 2).toFixed(2)}px) rotate(${b.a.toFixed(4)}rad) scale(${k.toFixed(4)})`
    if (b.lift !== b.drawnLift) el.style.setProperty('--lift', b.lift.toFixed(3))
    b.drawnLift = b.lift
    if (b.turn !== b.drawnTurn) el.style.setProperty('--turn', `${(b.turn * 180).toFixed(2)}deg`)
    b.drawnTurn = b.turn
    if (b.shown !== b.drawnShown) el.style.opacity = b.shown ? '' : '0'
    b.drawnShown = b.shown
  }
  const drawClips = () => {
    const w = world.current
    for (const b of w.bodies) {
      const c = b.clipAt
      if (!c) continue
      const p = c.on
      const cos = Math.cos(p.a)
      const sin = Math.sin(p.a)
      const x = p.x + c.x * cos - c.y * sin
      const y = p.y + c.x * sin + c.y * cos
      c.el.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${(p.a + c.a).toFixed(4)}rad) scale(${((p.s / p.s0) * w.clip * (1 + 0.07 * p.lift + p.bump)).toFixed(4)})`
      c.el.style.opacity = p.shown && !p.turn ? '' : '0'
    }
  }
  const stackUp = () => {
    const w = world.current
    for (const b of w.bodies) {
      const p = b.on?.to || b.was?.to
      b.el.style.zIndex = b.id === now.current.open || b.turn > 0 ? 100000 : p ? p.z * 4 + (b.front ? 1 : -1) : b.z * 4
      if (b.clipAt) b.clipAt.el.style.zIndex = b.clipAt.on.z * 4 + 2
    }
  }
  const raise = (b) => {
    const w = world.current
    const p = b.on?.to || b.was?.to
    if (p) for (const o of w.bodies) if (o.on?.to === p) o.front = o === b
    if (!p) for (const o of w.bodies) if (o.on?.to === b) o.front = false
    ;(p || b).z = ++w.top
    stackUp()
  }

  /* ---- time ---- */

  const wake = () => {
    if (!loop.current && world.current) {
      world.current.t = 0
      loop.current = requestAnimationFrame(frame)
    }
  }
  const frame = (t) => {
    loop.current = 0
    const w = world.current
    if (!w || now.current.mode !== 'table') return
    const dt = w.t ? Math.min(0.05, (t - w.t) / 1000) : 1 / 60
    w.t = t
    let busy = false
    for (const b of w.bodies) {
      const m = b.move
      if (m) {
        if (m.t0 === undefined) m.t0 = t
        const k = clamp((t - m.t0 - (m.wait || 0)) / m.T, 0, 1)
        if (t - m.t0 >= (m.wait || 0)) {
          b.shown = true
          const e = (m.ease || glide)(k)
          for (const v of ['x', 'y', 'a', 's', 'turn']) if (m.to[v] !== undefined) b[v] = m.from[v] + (m.to[v] - m.from[v]) * e
          if (m.lift) b.lift = m.lift(k)
        }
        if (k >= 1) {
          b.move = null
          if (m.bounce) b.landed = t
          m.end?.()
        }
        busy = true
      } else if (b.lift !== b.aim) {
        b.lift += (b.aim - b.lift) * Math.min(1, dt * 16)
        if (Math.abs(b.lift - b.aim) < 0.006) {
          b.lift = b.aim
          if (b.drop) b.landed = t
          b.drop = false
        }
        busy = true
      }
      if (b.landed) {
        const k = (t - b.landed) / 240
        b.bump = k >= 1 ? 0 : Math.sin(k * Math.PI * 2) * 0.016 * (1 - k)
        if (k >= 1) b.landed = 0
        else busy = true
      }
    }
    if (w.sliding) {
      w.left = Math.min(0.05, w.left + dt)
      const free = w.bodies.filter((b) => !b.on && !b.move && !b.held && !b.turn && b.shown)
      let go = true
      while (w.left >= STEP) {
        w.left -= STEP
        go = step(free, w.over, w.W, w.H) && go
        go = free.some((b) => b.vx || b.vy || b.va)
      }
      w.sliding = go
      busy ||= go
    }
    // parents first, so that what is clipped to them follows in the same frame
    for (const b of w.bodies) if (!b.on) draw(b)
    for (const b of w.bodies) if (b.on) draw(b)
    drawClips()
    if (hand.current?.drag) busy = true
    if (busy) loop.current = requestAnimationFrame(frame)
  }
  const settle = () => {
    const w = world.current
    for (const b of w.bodies) if (!b.on) draw(b)
    for (const b of w.bodies) if (b.on) draw(b)
    drawClips()
    stackUp()
  }

  /* ---- laying the table ---- */

  const lay = (how) => {
    const t = table.current
    if (!t) return
    cancelAnimationFrame(loop.current)
    loop.current = 0
    t.style.height = ''
    const W = t.clientWidth
    const vw = window.innerWidth
    const kind = vw < 600 ? 'phone' : vw < 1024 ? 'tablet' : 'desktop'
    const shelfH = shelf.current?.offsetHeight || 0
    const env = envelope.current
    const envH = env?.offsetHeight || 0
    const envW = env?.offsetWidth || 0
    let H = t.clientHeight

    const shown = onTable(prints, LIMIT[kind])
    const laid = shown.size
    const few = clamp(Math.sqrt(12.5 / laid), 1, 1.4) // a nearly empty table is laid with larger prints
    const base = (kind === 'phone' ? Math.min(150, W * 0.4) : clamp(Math.sqrt(W * H) * (kind === 'tablet' ? 0.184 : 0.192) * (prints.length > laid ? 0.92 : 1), 140, 290)) * few
    const size = { job: base, school: base * 0.97, moment: base * 0.92, project: base * 0.8, name: kind === 'phone' ? Math.min(W * 0.68, 262) : base * (laid < 4 ? 1.62 : few > 1.2 ? 1.4 : 1.58) }

    const bodies = prints.map((p, i) => {
      const el = els.current.get(p.id)
      const dw = el.offsetWidth
      const dh = el.offsetHeight
      const s = size[p.kind] / dw
      return { id: p.id, i, kind: p.kind, clip: p.clip, near: p.near, el, dw, dh, s, s0: s, w: dw * s, h: dh * s, x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, z: 0, lift: 0, aim: 0, bump: 0, turn: 0, shown: true, on: null }
    })
    const byId = new Map(bodies.map((b) => [b.id, b]))
    const me = byId.get('me')
    // the table grows when there is more on it than two screens (or one) can hold
    if (kind === 'phone') {
      const rows = Math.ceil((laid - 1) / 2)
      if (laid < 5) H = window.innerHeight - 30 // nothing to look for on a second screen
      H = Math.max(H, 70 + me.h + rows * base * 1.2 + shelfH + envH + (prints.length > laid ? base * 1.35 : 0) + 90)
    } else H = Math.max(H, 600 + shelfH, envH + shelfH + 420)
    t.style.height = `${H}px`

    const vh = window.innerHeight
    const holds = []
    if (shelfH) {
      const top = kind === 'phone' ? H - envH - shelfH - (envH ? 34 : 16) : 0
      shelf.current.style.top = `${top}px`
      holds.push([0, top, W, top + shelfH])
    }
    if (env) {
      const ex = kind === 'phone' ? W - envW / 2 - Math.max(12, (W - envW) / 2) : W - envW / 2 - 26
      const ey = H - envH / 2 - (kind === 'phone' ? 22 : 22)
      env.style.transform = `translate(${ex - envW / 2}px,${ey - envH / 2}px) rotate(${kind === 'phone' ? -1.2 : 2.4}deg)`
      holds.push([ex - envW / 2 - 8, ey - envH / 2 - 10, W, H])
    }
    const top = kind === 'phone' ? 0 : shelfH
    const waiting = prints.length > laid
    const big = Math.max(base * 1.25, ...bodies.map((b) => (b.kind === 'name' ? 0 : b.h)))
    const corner = kind === 'phone' ? { x: base * 0.72, y: H - envH - shelfH - base * 0.86 - 60, a: -0.05 } : { x: base * 0.62 + 6, y: H - big * 0.5 - 24, a: 0.045 }
    if (waiting) holds.push(kind === 'phone' ? [0, corner.y - base * 0.68 - 36, base * 1.36, corner.y + base * 0.8] : [0, corner.y - big * 0.5 - 44, corner.x + base * 0.62, H])
    const note = hint.current
    if (note) {
      const x = kind === 'phone' ? 14 : waiting ? corner.x + base * 0.62 + 18 : 24
      // on a tablet the note may reach under the button, and then stands above it
      const under = kind !== 'phone' && controls.current && x + note.offsetWidth > (W - controls.current.offsetWidth) / 2 - 8
      const y = kind === 'phone' ? 12 : H - note.offsetHeight - (under ? 66 : 24)
      note.style.transform = `translate(${x}px,${y}px)`
      if (kind !== 'phone') holds.push([x - 6, y - 8, x + note.offsetWidth, H])
    }
    if (kind !== 'phone' && controls.current) {
      const c = controls.current.getBoundingClientRect()
      const at = t.getBoundingClientRect()
      holds.push([c.left - at.left - 8, H - 74, c.right - at.left + 8, H])
    }
    const centre = kind === 'phone' ? { x: W * 0.5, y: 74 + me.h / 2 } : { x: W * (laid === 2 ? 0.42 : 0.5), y: top + (H - top) * (kind === 'tablet' ? 0.43 : 0.47) }
    const { at, pack: waitingCount } = scatter({ W, H, mode: kind, bodies, holds, centre, corner, seed })
    setPack(waitingCount)
    if (count.current) count.current.style.transform = kind === 'phone' ? `translate(${corner.x - base * 0.46}px,${corner.y - base * 0.63 - 36}px) rotate(-3deg)` : `translate(${corner.x - base * 0.42}px,${corner.y - big * 0.5 - 38}px) rotate(-2deg)`

    for (const b of bodies) {
      const p = at.get(b.id)
      b.packed = p.pack !== undefined
      // in the pack only the lowest print throws a full shadow
      if (p.pack) b.el.dataset.deep = ''
      else delete b.el.dataset.deep
      if (p.on) {
        const to = byId.get(p.on)
        const h = hang(to, b, b.clip.side)
        b.on = { to, x: h.x, y: h.y, a: h.a }
        b.clipAt = { on: to, ...h.clip, el: clips.current.get(b.id) }
        b.front = false
      } else Object.assign(b, { x: p.x, y: p.y, a: p.a })
      b.z = p.z
    }
    for (const p of prints) if (p.clip && !byId.get(p.id).clipAt) clips.current.get(p.id).style.opacity = '0'
    world.current = { bodies, byId, W, H, kind, over: new Set(), top: bodies.length + 2, t: 0, left: 0, sliding: false, vh, holds, clip: clamp(base / 190, 0.8, 1.5) }

    const quick = still() || how.kind === 'place'
    if (!quick) {
      const r = random(seed + 9)
      // dealt from the near edge, the lowest first; the pack goes down as one, the name comes last
      const order = bodies.filter((b) => !b.on).sort((a, b) => a.z - b.z)
      let n = 0
      for (const b of order) {
        const rest = { x: b.x, y: b.y, a: b.a, s: b.s }
        const from = how.from?.get(b.id)
        if (from) Object.assign(b, { x: from.x, y: from.y, a: 0, s: from.w / b.dw })
        else {
          b.x = clamp(b.x + (r() - 0.5) * W * 0.5, W * 0.2, W * 0.8)
          b.y = (how.scrolled || 0) + vh + b.h * 0.8
          b.a = b.a + (r() > 0.5 ? 1 : -1) * (0.9 + r() * 1.5)
          b.shown = false
        }
        const gap = Math.min(85, 1100 / order.length)
        const wait = (b.packed ? 0 : n++ * gap) + (b.id === 'me' ? 240 : 0)
        b.move = { from: { x: b.x, y: b.y, a: b.a, s: b.s, turn: 0 }, to: { ...rest, turn: 0 }, wait, T: b.id === 'me' ? 720 : 640, lift: (k) => (1 - k) ** 1.4 * 1.6, bounce: true }
        b.lift = 1.6
      }
    }
    settle()
    if (!quick) wake()
  }

  // the first look: the scripts take the tidy page apart, once the pens have arrived
  useBrowserLayout(() => {
    if (start === 'tidy') return setMode('tidy')
    let on = true
    plan.current = { kind: deal ? 'deal' : 'place' }
    const go = () => {
      if (!on) return
      on = false
      setMode('table')
    }
    document.fonts?.ready.then(go)
    const t = setTimeout(go, 1200)
    return () => {
      on = false
      clearTimeout(t)
    }
  }, [])

  useBrowserLayout(() => {
    if (mode === 'table') {
      lay(plan.current || { kind: 'place' })
      plan.current = null
      return
    }
    // back to the flow of the page: what the table wrote to the elements goes
    cancelAnimationFrame(loop.current)
    loop.current = 0
    world.current = null
    if (table.current) table.current.style.height = ''
    for (const el of [...els.current.values(), shelf.current, envelope.current, hint.current]) if (el) el.removeAttribute('style')
    for (const el of els.current.values()) el.querySelector('[data-story]')?.removeAttribute('style')
    const from = tidyFrom.current
    tidyFrom.current = null
    if (!from) return
    window.scrollTo(0, 0)
    if (still()) return
    let n = 0
    for (const p of prints) {
      const el = els.current.get(p.id)
      const front = el.querySelector('[data-front]')
      const story = el.querySelector('[data-back]')
      const was = from.get(p.id)
      const r = front.getBoundingClientRect()
      const wait = Math.min(n++, 16) * 18
      front.animate(
        [{ transform: `translate(${was.x - r.left - r.width / 2}px,${was.y - r.top - r.height / 2}px) rotate(${was.a}rad) scale(${was.w / r.width})` }, { transform: 'none' }],
        { duration: 560, delay: wait, easing: 'cubic-bezier(.25,.8,.3,1)', fill: 'backwards' }
      )
      story?.animate([{ opacity: 0, transform: 'translateX(-26%)' }, { opacity: 0, transform: 'translateX(-26%)', offset: 0.35 }, { opacity: 1, transform: 'none' }], { duration: 760, delay: wait, easing: 'cubic-bezier(.25,.8,.3,1)', fill: 'backwards' })
    }
  }, [mode])

  useEffect(() => {
    let w = window.innerWidth
    let h = window.innerHeight
    let t
    const read = () => {
      clearTimeout(t)
      t = setTimeout(() => {
        // on a phone the height changes whenever the address bar comes and goes
        if (window.innerWidth === w && (window.innerWidth < 600 || Math.abs(window.innerHeight - h) < 80)) return
        w = window.innerWidth
        h = window.innerHeight
        if (now.current.mode !== 'table') return
        now.current.open = null
        setOpen(null)
        lay({ kind: 'place' })
      }, 160)
    }
    const print = () => now.current.mode === 'table' && flushSync(() => setMode('tidy'))
    window.addEventListener('resize', read)
    window.addEventListener('beforeprint', print)
    return () => {
      clearTimeout(t)
      cancelAnimationFrame(loop.current)
      window.removeEventListener('resize', read)
      window.removeEventListener('beforeprint', print)
    }
  }, [])

  /* ---- turning over ---- */

  const putBack = useCallback(() => {
    const id = now.current.open
    const w = world.current
    if (!id || !w) return
    now.current.open = null
    setOpen(null)
    const b = w.byId.get(id)
    const rest = b.rest
    const home = () => {
      if (b.was) b.on = b.was
      b.was = null
      delete b.el.dataset.turning
      stackUp()
    }
    if (still()) {
      Object.assign(b, rest, { turn: 0, lift: 0, aim: 0, move: null })
      home()
      settle()
      return
    }
    b.aim = 0
    const high = b.lift
    b.move = { from: { x: b.x, y: b.y, a: b.a, s: b.s, turn: b.turn }, to: { ...rest, turn: 0 }, T: 420, ease, lift: (k) => high * (1 - k), bounce: true, end: home }
    wake()
  }, [])

  const turnOver = useCallback((id, say) => {
    const w = world.current
    if (!w) return
    if (now.current.open === id) return putBack()
    putBack()
    const b = w.byId.get(id)
    if (!b.turn) b.rest = { x: b.x, y: b.y, a: b.a, ...(b.move ? b.move.to : null), s: b.s0 } // still on its way: it goes back to where it was going
    b.vx = b.vy = b.va = 0
    raise(b)
    if (b.on) {
      b.was = b.on
      b.on = null
    }
    const side = b.move && b.turn ? Math.sign(b.turn) : 1
    const box = table.current.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    fitBack(b.el)
    const s = Math.min(b.dw < 400 ? 1.32 : 1.12, (vw - 22) / b.dw, (vh - 96) / b.dh) / 1.07
    const to = { x: vw / 2 - box.left, y: (vh - 40) / 2 - box.top, a: 0, s, turn: side }
    now.current.open = id
    setOpen(id)
    setPicked(id)
    if (say) setSaid(say)
    b.el.dataset.turning = ''
    stackUp()
    if (still()) {
      Object.assign(b, to, { lift: 1, aim: 1, move: null })
      settle()
      return
    }
    b.aim = 1
    b.move = { from: { x: b.x, y: b.y, a: b.a, s: b.s, turn: b.turn }, to, T: 520, ease, lift: (k) => k }
    wake()
  }, [])

  const unpack = (b) => {
    if (!b.packed) return
    b.packed = false
    delete b.el.dataset.deep
    setPack(world.current.bodies.filter((o) => o.packed).length)
  }
  // a print from the pack is tossed to a bare place on the table
  const takeFromPack = (b) => {
    const w = world.current
    unpack(b)
    const r = random(seed + b.i * 31)
    let best
    for (let i = 0; i < 40; i++) {
      const p = { x: w.W * (0.14 + r() * 0.72), y: w.kind === 'phone' ? clamp(b.y + (r() - 0.6) * w.vh * 0.7, b.h * 0.6, w.H - b.h * 0.6) : w.H * (0.2 + r() * 0.62), a: (r() - 0.5) * 0.3 }
      const hits = w.bodies.reduce((n, o) => n + (o !== b && !o.packed ? Math.max(0, 1 - Math.hypot(o.x - p.x, o.y - p.y) / (b.w * 1.15)) * (o.id === 'me' ? 3 : 1) : 0), 0) + w.holds.reduce((n, q) => n + (p.x > q[0] - b.w / 2 && p.x < q[2] + b.w / 2 && p.y > q[1] - b.h / 2 && p.y < q[3] + b.h / 2 ? 1.5 : 0), 0)
      if (!best || hits < best.hits) best = { ...p, hits }
    }
    const { hits, ...to } = best
    if (still()) {
      Object.assign(b, to)
      settle()
      return
    }
    b.move = { from: { x: b.x, y: b.y, a: b.a }, to, T: 560, lift: (k) => Math.sin(Math.min(1, k * 1.1) * Math.PI) * 1.2 * (1 - k * 0.4), bounce: true }
    wake()
  }

  /* ---- the hand ---- */

  const pointer = {
    onPointerDown: (e) => {
      if (now.current.mode !== 'table' || hand.current || (e.pointerType === 'mouse' && e.button)) return
      const w = world.current
      const el = e.target.closest('[data-body]')
      const b = el && w.byId.get(el.dataset.body)
      if (now.current.open) {
        if (b?.id === now.current.open) {
          // a second tap on the back puts it down; anything else is reading
          if (e.target.closest('a,[data-keep]')) return
          hand.current = { id: e.pointerId, b, x: e.clientX, y: e.clientY, reading: true }
          return
        }
        if (e.target.closest('[data-envelope],[data-controls]')) return
        putBack()
        if (!b) return
      }
      if (!b) {
        if (e.pointerType === 'mouse' && !e.target.closest('a,button') && document.documentElement.scrollHeight > window.innerHeight + 4) hand.current = { id: e.pointerId, pan: true, y: e.clientY }
        return
      }
      const box = table.current.getBoundingClientRect()
      hand.current = { id: e.pointerId, b, x: e.clientX, y: e.clientY, px: e.clientX - box.left, py: e.clientY - box.top, trail: [], corner: Boolean(e.target.closest('[data-corner]')) }
    },
    onPointerMove: (e) => {
      const h = hand.current
      if (!h || h.id !== e.pointerId) return
      if (h.pan) {
        window.scrollBy(0, h.y - e.clientY)
        h.y = e.clientY
        return
      }
      if (h.reading) return
      const { b } = h
      const w = world.current
      const box = table.current.getBoundingClientRect()
      const x = e.clientX - box.left
      const y = e.clientY - box.top
      if (!h.drag) {
        if (Math.hypot(e.clientX - h.x, e.clientY - h.y) < 5) return
        h.drag = true
        try {
          table.current.setPointerCapture(e.pointerId)
        } catch {}
        table.current.dataset.dragging = ''
        // pulled out of its clip
        if (b.on) b.on = null
        unpack(b)
        b.front = false
        b.move = null
        b.s = b.s0
        b.turn = 0
        delete b.el.dataset.turning
        b.held = true
        b.vx = b.vy = b.va = 0
        b.aim = 1
        raise(b)
        setPicked(b.id)
        h.gx = h.px - b.x
        h.gy = h.py - b.y
        h.ga = b.a
        wake()
      }
      // the print trails behind the finger that holds it, so a corner drags it round
      const rx = b.x - x
      const ry = b.y - y
      const len = Math.hypot(rx, ry)
      const c = Math.cos(b.a - h.ga)
      const s = Math.sin(b.a - h.ga)
      const hx = -(h.gx * c - h.gy * s)
      const hy = -(h.gx * s + h.gy * c)
      const far = Math.hypot(hx, hy)
      const last = b.a
      if (!still() && far > b.w * 0.14 && len > 1) {
        let d = Math.atan2(ry, rx) - Math.atan2(hy, hx)
        d = Math.atan2(Math.sin(d), Math.cos(d))
        b.a += d * Math.min(0.75, (far / b.w) * 1.1)
      }
      const c2 = Math.cos(b.a - h.ga)
      const s2 = Math.sin(b.a - h.ga)
      b.x = clamp(x - (h.gx * c2 - h.gy * s2), b.w / 6, w.W - b.w / 6)
      b.y = clamp(y - (h.gx * s2 + h.gy * c2), b.h / 6, w.H - b.h / 6)
      h.trail.push({ t: e.timeStamp, x, y, a: b.a, da: b.a - last })
      while (h.trail.length > 2 && e.timeStamp - h.trail[0].t > 90) h.trail.shift()
      // carried to the edge of a phone's screen, the table moves along
      if (document.documentElement.scrollHeight > window.innerHeight + 4) {
        if (e.clientY > window.innerHeight - 54) window.scrollBy(0, 9)
        else if (e.clientY < 54) window.scrollBy(0, -9)
      }
      wake()
    },
    onPointerUp: (e) => release(e, false),
    onPointerCancel: (e) => release(e, true),
  }

  const release = (e, lost) => {
    const h = hand.current
    if (!h || h.id !== e.pointerId) return
    hand.current = null
    if (h.pan || !h.b) return
    const { b } = h
    const w = world.current
    if (!w) return
    delete table.current?.dataset.dragging
    if (!h.drag) {
      if (lost || Math.hypot(e.clientX - h.x, e.clientY - h.y) > 9) return
      const t = e.timeStamp
      const twice = lastTap.current.id === b.id && t - lastTap.current.t < TAPS
      lastTap.current = { id: twice ? '' : b.id, t }
      if (h.reading) return twice && putBack()
      if ((twice || (h.corner && picked === b.id)) && b.el.dataset.turns !== undefined) return turnOver(b.id)
      const fromPack = b.packed
      raise(b)
      setPicked(b.id)
      if (fromPack) takeFromPack(b)
      return
    }
    b.held = false
    b.aim = 0
    b.drop = true
    const a = h.trail[0]
    const z = h.trail[h.trail.length - 1]
    const dt = a && z ? (z.t - a.t) / 1000 : 0
    const idle = !z || e.timeStamp - z.t > 70
    const vx = dt > 0.004 && !idle ? (z.x - a.x) / dt : 0
    const vy = dt > 0.004 && !idle ? (z.y - a.y) / dt : 0
    if (!lost && !still() && Math.hypot(vx, vy) > FLICK) {
      const k = Math.min(1, 2600 / Math.hypot(vx, vy)) * 0.86
      b.vx = vx * k
      b.vy = vy * k
      b.va = clamp((z.a - a.a) / dt, -11, 11) * 0.9 + clamp((h.gx * vy - h.gy * vx) * 0.00002, -3, 3)
      b.drop = false
    } else b.va = 0.0001
    // whatever it lies over now, it slides over; whatever it meets, it pushes
    const free = w.bodies.filter((o) => !o.on && !o.turn)
    w.over = overlaps(free)
    w.sliding = true
    w.left = 0
    wake()
  }

  /* ---- keys, and the button ---- */

  const nudge = (id, dx, dy) => {
    const w = world.current
    const b = w?.byId.get(id)
    if (!b || b.turn) return
    if (b.on) b.on = null
    unpack(b)
    raise(b)
    const goal = b.move?.nudge ? b.move.to : b
    const to = { x: clamp(goal.x + dx * NUDGE, b.w / 6, w.W - b.w / 6), y: clamp(goal.y + dy * NUDGE, b.h / 6, w.H - b.h / 6) }
    if (still()) {
      Object.assign(b, to)
      settle()
    } else {
      b.move = { from: { x: b.x, y: b.y }, to, T: 150, nudge: true }
      wake()
    }
  }

  const toggle = useCallback((words) => {
    if (now.current.mode === 'table') {
      const w = world.current
      const box = table.current.getBoundingClientRect()
      // the page is about to go back to its top, so places are kept as they are seen
      tidyFrom.current = new Map(w.bodies.map((b) => [b.id, { x: b.x + box.left, y: b.y + box.top, a: b.a, w: b.dw * b.s }]))
      now.current.open = null
      setOpen(null)
      setSaid(words.tidy)
      setMode('tidy')
      return
    }
    const from = new Map()
    const box = table.current.getBoundingClientRect()
    for (const p of prints) {
      const r = els.current.get(p.id).querySelector('[data-front]').getBoundingClientRect()
      from.set(p.id, { x: r.left - box.left + r.width / 2, y: clamp(r.top + r.height / 2, -200, window.innerHeight + 200), w: r.width })
    }
    plan.current = { kind: 'throw', from }
    setSaid(words.scatter)
    window.scrollTo(0, 0)
    setMode('table')
  }, [prints])

  const keepEl = (map, id) => (el) => (el ? map.current.set(id, el) : map.current.delete(id))
  return {
    refs: { table, shelf, envelope, hint, controls, count },
    keep: (id) => keepEl(els, id),
    keepClip: (id) => keepEl(clips, id),
    mode,
    open,
    picked,
    pack,
    said,
    pointer,
    turnOver,
    putBack,
    toggle,
    nudge,
    raise: (id) => {
      const b = world.current?.byId.get(id)
      if (!b) return
      if (now.current.open && now.current.open !== id) putBack()
      raise(b)
      setPicked(id)
    },
  }
}
