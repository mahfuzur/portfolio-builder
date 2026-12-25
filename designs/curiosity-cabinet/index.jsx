import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Cabinet } from './Cabinet'
import { Rig, frame, limits, shelf, whole } from './camera'
import { fonts } from './fonts'
import { arrange } from './layout'
import { collection } from './model'
import { Defs } from './pen'
import s from './cabinet.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLOURS = ['room', 'oak', 'beam', 'paper', 'brass', 'ink']
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect
const WHOLE = { level: 0, id: null }

// Runs while the page is still being read. It marks the page as one that scripts will run; if they
// have not taken over after eight seconds the mark goes, and the collection is printed as a list.
const MARK = `(function(r){r.setAttribute('data-live','');setTimeout(function(){if(!r.hasAttribute('data-ready'))r.removeAttribute('data-live')},8000)})(document.currentScript.parentElement)`

const shelves = (w) => (w >= 1000 ? 6 : w >= 600 ? 4 : 2)
const scrolls = (el) => el && el.scrollHeight > el.clientHeight + 1

export default function CuriosityCabinet({ resume, settings }) {
  const m = useMemo(() => collection(resume, settings), [resume, settings])
  const [vp, setVp] = useState({ w: 1280, h: 800 })
  const [ready, setReady] = useState(false)
  const [still, setStill] = useState(false)
  const [fine, setFine] = useState(false)
  const [view, setView] = useState(WHOLE)
  const [reached, setReached] = useState(0) // how far in the visitor has been
  const most = shelves(vp.w)
  const a = useMemo(() => arrange(m, most), [m, most])
  const beam = settings?.beam !== false
  const room = HEX.test(settings?.colors?.room || '') ? settings.colors.room : '#15110e'
  const lens = settings?.magnifier !== false && fine && most === 6 && ready && view.level < 2

  const root = useRef(null)
  const page = useRef(null)
  const world = useRef(null)
  const glass = useRef(null) // the magnifier
  const under = useRef(null) // the cabinet seen through it
  const dark = useRef(null)
  const light = useRef(null)
  const shine = useRef(null)
  const refs = useMemo(() => ({ dark, light, shine }), [])
  const rig = useRef(null)
  const now = useRef({ view: WHOLE, back: 0, pushed: false, swung: false, by: 'keys' })

  // every object in shelf order
  const items = useMemo(() => {
    const list = m.sections.flatMap((sec) => [...sec.items, ...(sec.rest.length ? [{ id: `drawer-${sec.id}`, kind: 'drawer', note: true }] : [])])
    return m.contact ? [...list, { ...m.contact, note: true }] : list
  }, [m])

  const base = useMemo(() => whole(a, vp), [a, vp])
  const frameOf = useCallback(
    (id) => {
      const item = items.find((x) => x.id === id)
      return item && frame(item.kind, a.spots[id], Boolean(item.note), vp, base.s)
    },
    [items, a, vp, base],
  )
  const opened = useMemo(() => ({ at: view.id, open: view.level === 2 ? view.id : null, frame: view.level === 2 ? frameOf(view.id) : null }), [view, frameOf])

  /* ---------- where the camera goes ---------- */

  // The page scrolls only while the whole cabinet is in view. Nearer than that the stage is
  // pinned to the window, and the scroll position is kept for the way back.
  const go = useCallback(
    (next, { cut = false, silent = false } = {}) => {
      const n = now.current
      const was = n.view
      const r = rig.current
      if (!r || (next.level === was.level && next.id === was.id && !cut)) return
      const spot = next.id ? a.spots[next.id] : null
      if (was.level === 0 && next.level > 0) {
        n.back = window.scrollY
        page.current.setAttribute('data-pinned', '')
        r.cam = { ...r.cam, y: r.cam.y - n.back }
        if (!silent && window.self === window.top) {
          window.history.pushState({ cabinet: true }, '')
          n.pushed = true
        }
      }
      if (next.level === 0) {
        const from = a.spots[was.id] || a.spots.card
        const most = base.page - vp.h
        n.back = Math.min(Math.max(0, base.y + (from.y - 120) * base.s - vp.h / 2), Math.max(0, most))
        r.landed = () => {
          r.landed = null
          if (n.view.level) return
          page.current.removeAttribute('data-pinned')
          r.cam = { s: base.s, x: base.x, y: base.y }
          r.paint()
          window.scrollTo(0, n.back)
        }
        r.go({ s: base.s, x: base.x, y: base.y - n.back }, null, { cut, focus: from })
        if (cut || r.still) r.landed()
      } else {
        const f = frameOf(next.id)
        const cam = next.level === 2 ? { s: f.s, x: f.x, y: f.y } : shelf(a, spot, vp, base.s, f.s)
        r.landed = null
        r.go(cam, spot, { cut, first: !n.swung && !cut })
        n.swung = true
      }
      n.view = next
      setView(next)
      setReached((x) => Math.max(x, next.level))
      if (window.self === window.top && !silent && next.level) {
        window.history.replaceState(window.history.state, '', next.level === 2 ? `#${next.id}` : window.location.pathname + window.location.search)
      }
    },
    [a, vp, base, frameOf],
  )
  const goto = useRef(go)
  goto.current = go

  // one step out; the first step in is taken back through the browser's own history
  const out = useCallback(() => {
    const n = now.current
    const { level, id } = n.view
    if (level === 2) goto.current({ level: 1, id })
    else if (level === 1) {
      if (n.pushed) window.history.back()
      else goto.current(WHOLE)
    }
  }, [])
  const into = useCallback((id) => {
    const { level, id: at } = now.current.view
    if (level === 0) goto.current({ level: 1, id })
    else if (level === 1) goto.current({ level: 2, id })
    else if (id !== at) goto.current({ level: 2, id })
  }, [])
  const step = useCallback(
    (by) => {
      const { level, id } = now.current.view
      const i = items.findIndex((x) => x.id === id)
      const next = items[(i + by + items.length) % items.length]
      goto.current({ level, id: next.id })
      document.getElementById(`see-${next.id}`)?.focus({ preventScroll: true })
    },
    [items],
  )
  const act = useMemo(
    () => ({
      // moving through the objects with Tab takes the view along
      focus: (id) => {
        const n = now.current
        if (n.by === 'keys' && n.view.level && n.view.id !== id) goto.current({ level: n.view.level, id })
      },
    }),
    [],
  )

  /* ---------- setting up ---------- */

  useBeforePaint(() => {
    const size = () =>
      setVp((v) => {
        const next = { w: document.documentElement.clientWidth, h: window.innerHeight }
        // a phone's address bar comes and goes; that is not a new screen
        const same = v.w === next.w && next.w < 600 && Math.abs(v.h - next.h) < 130 && root.current?.hasAttribute('data-ready')
        return same || (v.w === next.w && v.h === next.h) ? v : next
      })
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const mouse = window.matchMedia('(hover: hover) and (pointer: fine)')
    const ask = () => {
      setStill(calm.matches)
      setFine(mouse.matches)
    }
    size()
    ask()
    setReady(true)
    window.addEventListener('resize', size)
    calm.addEventListener('change', ask)
    mouse.addEventListener('change', ask)
    const before = document.body.style.background
    document.body.style.background = room
    return () => {
      window.removeEventListener('resize', size)
      calm.removeEventListener('change', ask)
      mouse.removeEventListener('change', ask)
      document.body.style.background = before
    }
  }, [room])

  useBeforePaint(() => {
    if (!ready) return
    const on = { get world() { return world.current }, get dark() { return dark.current }, get light() { return light.current }, get shine() { return shine.current } }
    const r = new Rig(on)
    rig.current = r
    const seen = new IntersectionObserver(([e]) => r.sleep(!e.isIntersecting || document.hidden))
    seen.observe(root.current)
    const hide = () => r.sleep(document.hidden)
    document.addEventListener('visibilitychange', hide)
    return () => {
      r.stop()
      seen.disconnect()
      document.removeEventListener('visibilitychange', hide)
      rig.current = null
    }
  }, [ready])

  // a new size, or the light switched off: stand where we stood
  const started = useRef(false)
  useBeforePaint(() => {
    const r = rig.current
    if (!r) return
    r.set({ a, still, beam })
    const v = now.current.view
    if (v.level) go({ ...v }, { cut: true, silent: true })
    else {
      r.cam = { s: base.s, x: base.x, y: base.y }
      r.run = null
      r.paint()
    }
    if (!started.current) {
      started.current = true
      root.current.setAttribute('data-ready', '')
      const id = decodeURIComponent(window.location.hash.slice(1))
      if (items.some((x) => x.id === id)) go({ level: 2, id }, { cut: true, silent: true })
    }
  }, [ready, a, base, still, beam]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const pop = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      now.current.pushed = Boolean(window.history.state?.cabinet)
      goto.current(items.some((x) => x.id === id) ? { level: 2, id } : WHOLE, { silent: true })
    }
    window.addEventListener('popstate', pop)
    return () => window.removeEventListener('popstate', pop)
  }, [items])

  /* ---------- wheel, pinch, drag, keys ---------- */

  useEffect(() => {
    const el = page.current
    const n = now.current
    let quiet = 0
    let busy = 0
    let sum = 0
    let spent = false
    let size = 0
    let inward = 0 // the way this visitor turns the wheel to come nearer: whichever way they turn it first
    // the object nearest to a point on the screen
    const nearest = (x, y) => {
      let best = null
      let least = Infinity
      for (const b of el.querySelectorAll('[data-thing]')) {
        const q = b.getBoundingClientRect()
        const d = Math.hypot(Math.max(q.left - x, 0, x - q.right), Math.max(q.top - y, 0, y - q.bottom))
        if (d < least) {
          least = d
          best = b.dataset.thing
        }
      }
      return best
    }
    const pan = (dx, dy) => {
      const r = rig.current
      if (!r || r.run) return
      const l = limits(a, vp, r.cam.s)
      r.cam = { ...r.cam, x: Math.min(Math.max(r.cam.x + dx, l.x[0]), l.x[1]), y: Math.min(Math.max(r.cam.y + dy, l.y[0]), l.y[1]) }
      r.paint()
    }

    const wheel = (e) => {
      const { level, id } = n.view
      const sheet = e.target.closest?.('[data-sheet]')
      if (scrolls(sheet) && !e.ctrlKey) return
      // a cabinet taller than the window is scrolled first
      if (!level && !e.ctrlKey && base.page > vp.h + 1) return
      // there is nothing further out than the whole cabinet
      if (!level && !e.ctrlKey && inward && Math.sign(e.deltaY) !== inward) return
      e.preventDefault()
      const t = performance.now()
      const d = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 30 : 1)
      if (level === 1 && !e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) return pan(-e.deltaX, 0)
      // one turn of the hand is one step, however long the wheel runs on
      const going = rig.current?.run || t - busy < 700
      const fresh = !going && (t - quiet > 160 || d > size * 1.7 + 8)
      quiet = t
      size = d
      if (fresh) {
        sum = 0
        spent = false
      }
      if (spent || going) return
      sum += Math.sign(e.deltaY) * (e.ctrlKey ? d * 6 : d)
      if (Math.abs(sum) < 36) return
      const way = Math.sign(sum)
      spent = true
      busy = t
      // a pinch on a trackpad arrives as a wheel with Control held, and always means the same
      if (!e.ctrlKey && !inward) inward = level < 2 ? way : -way
      if (way === (e.ctrlKey ? -1 : inward)) {
        if (level < 2) into(nearest(e.clientX, e.clientY) || id)
      } else out()
    }

    const fingers = new Map()
    let gap = 0
    let start = null
    let moved = false
    const spread = () => {
      const [p, q] = [...fingers.values()]
      return { d: Math.hypot(p.x - q.x, p.y - q.y), x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }
    }
    const down = (e) => {
      n.by = 'pointer'
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      moved = false
      // on a note a finger scrolls and a mouse selects; only two fingers mean the view
      start = e.target.closest?.('[data-sheet]') ? null : { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY }
      if (fingers.size === 2) gap = spread().d
    }
    const move = (e) => {
      if (!fingers.has(e.pointerId)) return
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (fingers.size === 2) {
        const p = spread()
        moved = true
        if (p.d > gap * 1.28 && n.view.level < 2) {
          gap = p.d
          into(nearest(p.x, p.y))
        } else if (p.d < gap / 1.28) {
          gap = p.d
          out()
        }
        return
      }
      if (!start || !n.view.level) return
      const dx = e.clientX - start.lx
      const dy = e.clientY - start.ly
      if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 9) return
      moved = true
      start.lx = e.clientX
      start.ly = e.clientY
      if (n.view.level === 1) pan(dx, dy)
    }
    const up = (e) => {
      const had = fingers.delete(e.pointerId)
      if (had && start && moved && !fingers.size && n.view.level === 2 && e.type === 'pointerup') {
        const dx = e.clientX - start.x
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.clientY - start.y) * 1.6) step(dx < 0 !== m.rtl ? 1 : -1)
      }
      if (!fingers.size) start = null
    }
    const click = (e) => {
      if (moved && e.detail) {
        moved = false
        return
      }
      if (e.target.closest('[data-sheet], [data-bar]')) return
      const thing = e.target.closest('[data-thing]')
      if (thing) into(thing.dataset.thing)
      else if (n.view.level) out()
    }

    const keys = (e) => {
      n.by = 'keys'
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'Escape' && n.view.level) {
        e.preventDefault()
        const id = n.view.id
        out()
        document.getElementById(`see-${id}`)?.focus({ preventScroll: true })
        return
      }
      const here = document.activeElement?.dataset?.thing
      if (!here) return
      const i = items.findIndex((x) => x.id === here)
      const flat = { ArrowRight: m.rtl ? -1 : 1, ArrowLeft: m.rtl ? 1 : -1 }[e.key]
      let next = null
      if (flat) next = items[i + flat]
      else if (e.key === 'Home') next = items[0]
      else if (e.key === 'End') next = items[items.length - 1]
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const by = e.key === 'ArrowDown' ? 1 : -1
        const me = a.spots[here]
        const near = items.filter((x) => a.spots[x.id].row === me.row + by && x.id !== here)
        next = near.sort((p, q) => Math.abs(a.spots[p.id].x - me.x) - Math.abs(a.spots[q.id].x - me.x))[0]
      } else return
      e.preventDefault()
      if (next) document.getElementById(`see-${next.id}`)?.focus({ preventScroll: Boolean(n.view.level) })
    }

    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    el.addEventListener('click', click)
    window.addEventListener('keydown', keys)
    return () => {
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      el.removeEventListener('click', click)
      window.removeEventListener('keydown', keys)
    }
  }, [a, vp, base, items, m.rtl, into, out, step])

  /* ---------- the magnifier ---------- */

  useEffect(() => {
    const r = rig.current
    if (!lens || !r) return
    const el = page.current
    const g = glass.current
    const w = under.current
    let at = null
    let turned = null
    const place = () => {
      if (!at || !g.isConnected) return
      const R = g.clientWidth / 2
      const { s: k, x, y } = r.cam
      const top = now.current.view.level || page.current.hasAttribute('data-pinned') ? 0 : window.scrollY
      const wx = (at.x - x) / k
      const wy = (at.y + top - y) / k
      g.style.transform = `translate3d(${at.x - R}px, ${at.y - R}px, 0)`
      w.style.transform = `translate(${R - wx * k * 1.5}px, ${R - wy * k * 1.5}px) scale(${k * 1.5})`
      // whatever is under the glass turns a little
      let best = null
      let least = 380
      for (const [id, p] of Object.entries(a.spots)) {
        const d = Math.hypot(p.x - wx, p.y - 200 - wy)
        if (d < least) {
          least = d
          best = id
        }
      }
      if (best !== turned) {
        w.querySelector('[data-turn]')?.removeAttribute('data-turn')
        if (best) w.querySelector(`[data-id="${best}"]`)?.setAttribute('data-turn', '')
        turned = best
      }
    }
    const move = (e) => {
      if (e.pointerType !== 'mouse') return
      at = { x: e.clientX, y: e.clientY }
      g.toggleAttribute('data-on', !e.target.closest?.('[data-bar]'))
      place()
    }
    const leave = () => g.removeAttribute('data-on')
    r.moved = () => {
      // out of the way while the view travels; the next move of the hand brings it back
      if (r.run) g.removeAttribute('data-on')
      place()
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    window.addEventListener('scroll', place, { passive: true })
    return () => {
      r.moved = null
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      window.removeEventListener('scroll', place)
    }
  }, [lens, a, base, still, beam])

  const style = { '--page': `${base.page}px`, '--W': `${a.W}px`, '--H': `${a.H}px` }
  for (const k of COLOURS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]

  return (
    <div ref={root} className={`${s.root} ${fonts}`} style={style} data-level={view.level} data-cols={most} data-lens={lens || undefined} data-lit={!beam || still || undefined} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: MARK }} />
      <Defs />
      <main ref={page} className={s.page}>
        <div ref={world} className={s.world}>
          <Cabinet m={m} a={a} view={opened} act={act} refs={refs} beam={beam && !still} />
        </div>
        <div className={s.bar} data-bar="" hidden={!view.level}>
          <button type="button" className={s.out} onClick={out}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5l-7 7l7 7M7 12h13" /></svg>
            Step back
          </button>
          <span className={s.turns}>
            <button type="button" aria-label={m.rtl ? 'The next object' : 'The object before'} onClick={() => step(m.rtl ? 1 : -1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7l7 7" /></svg>
            </button>
            <button type="button" aria-label={m.rtl ? 'The object before' : 'The next object'} onClick={() => step(m.rtl ? -1 : 1)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7l-7 7" /></svg>
            </button>
          </span>
        </div>
        {ready && (
          <p className={s.hint} data-gone={reached > view.level || reached === 2 || undefined}>
            {reached ? 'Choose it again to go nearer' : 'Choose an object to lean closer'}
          </p>
        )}
        {lens && (
          <div ref={glass} className={s.lens} aria-hidden="true" inert>
            <span className={s.handle} />
            <div className={s.eye}>
              <div ref={under} className={s.world} data-copy="">
                <Cabinet m={m} a={a} copy beam={beam && !still} />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
