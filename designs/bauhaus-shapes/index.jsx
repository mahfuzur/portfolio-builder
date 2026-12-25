import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { compose } from './compose'
import { dirOf, model } from './content'
import { fontVars } from './fonts'
import { ems, levelAngle, outline, reach, ring } from './geometry'
import Panel from './Panel'
import { placePanel } from './place'
import Shape from './Shape'
import { Body, LOCK, cling, isLevel, notch, onward } from './turn'
import s from './bauhaus.module.css'

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const PHONE = '(max-width: 639px)'
const WIDE = '(min-width: 1024px) and (min-aspect-ratio: 1/1)'
const MASS = { circle: 2.6, poly: 2.3, tri: 1.7, half: 1.4, bar: 0.9, ring: 0.6 }
const EDGE = 0.7 // from here outwards a shape is turned, inside it is moved
const HOLD = 360 // milliseconds of a long press
const STEP = 16 // pixels an arrow key moves a shape
const PANEL = 312 // the width of a panel, as in the stylesheet

// The width of a name on a narrow bar, where a long one is set on two lines.
const LONG = 11
function narrow(name) {
  const words = name.split(/\s+/)
  if (ems(name) < LONG || words.length < 2) return ems(name)
  return Math.min(...words.slice(1).map((_, i) => Math.max(ems(words.slice(0, i + 1).join(' ')), ems(words.slice(i + 1).join(' ')))))
}

export default function BauhausShapes({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const { places, tall, decor } = useMemo(() => compose(m), [m])
  const byId = useMemo(() => Object.fromEntries(m.shapes.map((x) => [x.id, x])), [m])

  const [live, setLive] = useState(false)
  const [open, setOpen] = useState(null) // { id, face }
  const [full, setFull] = useState(false)
  const [carrying, setCarrying] = useState(false)
  const [spot, setSpot] = useState(null) // where the panel is
  const [sized, setSized] = useState(0)

  const root = useRef(null)
  const els = useRef({})
  const bodies = useRef({})
  const panel = useRef(null)
  const openNow = useRef(null)
  const drag = useRef(null)
  const hover = useRef(null)
  const loop = useRef(0)
  const pile = useRef([]) // the shapes that were touched, the last one on top
  const calm = useRef(false) // reduced motion
  const dir = m.rtl ? -1 : 1

  const show = useCallback((next) => {
    const now = openNow.current
    if (now?.id === next?.id && now?.face === next?.face) return
    openNow.current = next
    setOpen(next)
    setFull(false)
  }, [])

  // ---- the frame loop
  const draw = (id) => {
    const el = els.current[id]
    const b = bodies.current[id]
    if (!el || !b) return
    const move = `translate(-50%, -50%) translate(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px)`
    for (const part of el.children) {
      if (part.dataset.carry !== undefined) part.style.transform = move
      else if (part.dataset.inkOf || part.dataset.printOf) part.style.transform = `${move} rotate(${b.a.toFixed(3)}deg)`
    }
  }
  // the panel follows the lettering: it opens when a face comes level and goes when it leaves
  const read = useCallback(
    (id) => {
      const b = bodies.current[id]
      if (!b.touched) return
      const near = b.levels.findIndex((l) => Math.abs((((b.a - l) % 360) + 540) % 360 - 180) < 2.5)
      const arriving = near >= 0 && (b.mode === 'held' || b.mode === 'rest' || (b.mode === 'spring' && isLevel(b.to, b.levels) === near))
      if (arriving) {
        b.last = near
        if (!b.shut) show({ id, face: near })
      } else {
        b.shut = false
        if (openNow.current?.id === id) show(null)
      }
    },
    [show]
  )
  const run = useCallback(() => {
    if (loop.current) return
    let before = performance.now()
    const frame = (now) => {
      const dt = Math.min(0.032, Math.max(0.001, (now - before) / 1000))
      before = now
      let busy = false
      for (const [id, b] of Object.entries(bodies.current)) {
        if (b.mode === 'rest' && !b.stir) continue
        if (calm.current && b.mode !== 'held' && !b.carried) b.settle()
        const more = b.step(dt)
        b.stir = more
        busy = busy || more || b.mode === 'held'
        draw(id)
        read(id)
      }
      loop.current = busy ? requestAnimationFrame(frame) : 0
    }
    loop.current = requestAnimationFrame(frame)
  }, [read])
  const stir = useCallback(
    (b) => {
      b.stir = true
      run()
    },
    [run]
  )

  // ---- sizes, in pixels
  const metrics = useCallback(
    (id) => {
      const el = els.current[id]
      const shape = byId[id]
      const b = bodies.current[id]
      const cx = el.offsetLeft + b.tx
      const cy = el.offsetTop + b.ty
      if (shape.kind === 'ring') return { cx, cy, left: ring.r, top: ring.r, bottom: ring.r, base: 0, size: ring.r * 2, r: ring.r }
      const size = el.offsetWidth
      if (shape.kind === 'bar') {
        const h = el.offsetHeight / 2
        return { cx, cy, left: size / 2, top: h, bottom: h, base: -h, size, r: size / 2, thick: h }
      }
      const o = outline(shape)
      const f = size / 1000
      return { cx, cy, left: o.left * f, top: o.top * f, bottom: o.bottom * f, base: o.base * f, size, r: size / 2 }
    },
    [byId]
  )
  // a shape that is read near the rim of the sheet moves in, so that all of it can be seen
  const comeIn = useCallback(
    (id) => {
      const g = metrics(id)
      const b = bodies.current[id]
      const W = root.current.clientWidth
      const pad = 14
      const tight = g.left * 2 + pad * 2 > W
      let x = tight ? W / 2 : Math.max(pad + g.left, Math.min(W - pad - g.left, g.cx))
      // and, where it can, leaves room for its panel on one side
      const room = PANEL + 46
      if (!window.matchMedia(PHONE).matches && g.left * 2 + room + pad <= W && x - g.left < room && W - x - g.left < room) {
        const [after, before] = [room + g.left, W - room - g.left]
        x = Math.abs(after - x) <= Math.abs(before - x) ? after : before
      }
      b.tx += x - g.cx
      const H = root.current.querySelector('[data-stage]').offsetHeight
      b.ty += Math.max(0, pad - (g.cy - g.top)) - Math.max(0, g.cy + g.bottom + pad - H)
    },
    [metrics]
  )
  // untouched shapes lie in one layer, all inks under all letterings; a touched one lies on top of them, ink and all
  const heap = () => {
    for (const [id, el] of Object.entries(els.current)) {
      const at = pile.current.indexOf(id) + 1
      for (const part of el.children) if (part.dataset.inkOf || part.dataset.printOf) part.style.zIndex = at ? 28 + at * 2 + (part.dataset.inkOf ? 0 : 1) : ''
    }
  }
  const lift = (id) => {
    pile.current = [...pile.current.filter((x) => x !== id), id]
    heap()
  }

  // ---- what can be done to a shape
  const goHome = useCallback(
    (id) => {
      const b = bodies.current[id]
      b.touched = false
      b.shut = false
      b.last = 0
      b.tx = b.ty = 0
      b.turnTo(b.home + Math.round((b.a - b.home) / 360) * 360)
      if (openNow.current?.id === id) show(null)
      stir(b)
    },
    [show, stir]
  )
  const level = useCallback(
    (id, face, way) => {
      const b = bodies.current[id]
      if (!b) return
      const from = b.mode === 'open' ? b.a : b.to
      const l = b.levels[face]
      b.touched = true
      b.shut = false
      b.turnTo(way ? onward(from, l, way) : l + Math.round((b.a - l) / 360) * 360)
      lift(id)
      comeIn(id)
      stir(b)
    },
    [comeIn, stir]
  )
  const step = useCallback(
    (id) => {
      const b = bodies.current[id]
      if (!b) return
      const n = byId[id].faces.length
      const way = byId[id].kind === 'ring' ? -dir : dir
      const now = b.touched && b.mode !== 'coast' ? isLevel(b.to, b.levels) : -1
      if (now < 0) return level(id, b.last || 0, way)
      if (b.shut) {
        b.shut = false
        lift(id)
        return show({ id, face: now })
      }
      if (n === 1) return goHome(id)
      level(id, (now + 1) % n, way)
    },
    [byId, dir, goHome, level, show]
  )
  const nudge = useCallback(
    (id, way) => {
      const b = bodies.current[id]
      let to = notch(b.to + LOCK * way, b.levels)
      if ((to - b.to) * way < 1) to = notch(b.to + LOCK * 1.7 * way, b.levels)
      b.touched = true
      b.turnTo(to)
      lift(id)
      if (isLevel(to, b.levels) >= 0) comeIn(id)
      stir(b)
    },
    [comeIn, stir]
  )
  const composeAll = useCallback(() => {
    pile.current = []
    heap()
    for (const id of Object.keys(bodies.current)) goHome(id)
    show(null)
  }, [goHome, show])

  const on = useMemo(
    () => ({
      mount: (id, el) => {
        if (el) els.current[id] = el
        else delete els.current[id]
      },
      step,
      more: () => setFull((f) => !f),
      point: (id, face) => {
        const b = bodies.current[id]
        if (b && !drag.current && !(openNow.current?.id === id && openNow.current.face === face)) level(id, face)
      },
      key: (e, id) => {
        const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
        if (!by || e.metaKey || e.ctrlKey || e.altKey) return
        e.preventDefault()
        const b = bodies.current[id]
        const g = metrics(id)
        const stage = root.current.querySelector('[data-stage]')
        b.tx += Math.max(-g.cx, Math.min(stage.offsetWidth - g.cx, by[0] * STEP))
        b.ty += Math.max(-g.cy, Math.min(stage.offsetHeight - g.cy, by[1] * STEP))
        lift(id)
        stir(b)
        if (openNow.current?.id === id) setSized((n) => n + 1)
      },
    }),
    [level, metrics, step, stir]
  )

  // ---- set up the bodies, the first turn, and everything the hand does
  useLayout(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const heed = () => (calm.current = motion.matches)
    heed()
    motion.addEventListener('change', heed)
    bodies.current = {}
    for (const shape of m.shapes) {
      const small = shape.kind === 'tri' && shape.id !== 'projects'
      const b = new Body(places[shape.id].a, small ? 1.1 : MASS[shape.kind])
      b.levels = shape.faces.map((_, i) => levelAngle(shape, i) * dir)
      bodies.current[shape.id] = b
      if (!m.still && !motion.matches) b.opening(dir)
    }
    openNow.current = null
    setOpen(null)
    setLive(true)
    run()
    const mine = bodies.current
    return () => {
      motion.removeEventListener('change', heed)
      cancelAnimationFrame(loop.current)
      loop.current = 0
      clearTimeout(drag.current?.timer)
      drag.current = null
      if (bodies.current === mine) bodies.current = {}
    }
  }, [m, places, dir, run])

  useEffect(() => {
    const el = root.current
    const here = (e) => {
      const r = el.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    const fits = () => document.documentElement.scrollHeight <= window.innerHeight + 2
    const heed = () => (el.dataset.fits = fits() ? 'yes' : 'no')
    const idAt = (e) => e.target.closest?.('[data-hit]')?.dataset.hit
    // is the pointer on the rim of the shape, where it is turned, or in its middle?
    const zone = (id, x, y) => {
      const g = metrics(id)
      const b = bodies.current[id]
      const a = (-b.a * Math.PI) / 180
      const [px, py] = [x - el.querySelector('[data-stage]').offsetLeft - g.cx, y - g.cy]
      const lx = px * Math.cos(a) - py * Math.sin(a)
      const ly = px * Math.sin(a) + py * Math.cos(a)
      const shape = byId[id]
      if (shape.kind === 'bar') return Math.abs(lx) / g.left > EDGE ? 'turn' : 'move'
      if (shape.kind === 'ring') return Math.hypot(lx, ly) / g.r > 0.4 ? 'turn' : 'move'
      return reach(shape, outline(shape), (lx * 1000) / g.size, (ly * 1000) / g.size) > EDGE ? 'turn' : 'move'
    }

    const down = (e) => {
      const id = idAt(e)
      if (!id) {
        // a press on the bare sheet puts the panel away and leaves the shapes as they are
        if (openNow.current && !e.target.closest('a, button, section') && e.button === 0) {
          bodies.current[openNow.current.id].shut = true
          show(null)
        }
        return
      }
      if (e.button !== 0 || drag.current) return
      const b = bodies.current[id]
      if (!b) return
      const [x, y] = here(e)
      const d = { id, pointer: e.pointerId, x, y, sx: e.clientX, sy: e.clientY, what: zone(id, x, y), held: e.pointerType !== 'touch' || el.dataset.fits === 'yes', at: performance.now(), v: 0 }
      // touching a shape that is still spinning stops it
      d.caught = b.mode === 'coast'
      if (d.caught) {
        b.v = 0
        b.mode = 'held'
      }
      if (!d.held)
        d.timer = setTimeout(() => {
          d.held = d.long = true
          d.what = 'move'
          begin(d)
          navigator.vibrate?.(12)
        }, HOLD)
      drag.current = d
      e.target.setPointerCapture?.(e.pointerId)
      el.querySelector(`#bh-${CSS.escape(id)}`)?.focus({ preventScroll: true })
    }
    const begin = (d) => {
      const b = bodies.current[d.id]
      d.on = true
      lift(d.id)
      els.current[d.id].dataset.held = d.what
      if (d.what === 'move') {
        d.tx = b.tx
        d.ty = b.ty
        b.carried = true
        setCarrying(true)
      } else {
        if (b.mode === 'open') b.v = 0
        b.mode = 'held'
        b.touched = true
        d.raw = b.a
        const g = metrics(d.id)
        d.c = [g.cx, g.cy]
        d.was = Math.atan2(d.y - g.cy, d.x - g.cx)
      }
    }
    const move = (e) => {
      const d = drag.current
      if (!d) {
        if (e.pointerType === 'touch') return
        const id = idAt(e)
        hover.current = id || null
        if (id) els.current[id].dataset.zone = zone(id, ...here(e))
        return
      }
      if (e.pointerId !== d.pointer) return
      const [x, y] = here(e)
      const far = Math.hypot(e.clientX - d.sx, e.clientY - d.sy)
      if (!d.held) {
        if (far > 9) finish(false) // the page is being scrolled
        return
      }
      if (!d.on) {
        if (far < 5) return
        begin(d)
      }
      const b = bodies.current[d.id]
      if (d.what === 'move') {
        const g = els.current[d.id]
        const stage = el.querySelector('[data-stage]')
        b.tx = b.x = Math.max(-g.offsetLeft, Math.min(stage.offsetWidth - g.offsetLeft, d.tx + x - d.x))
        b.ty = b.y = Math.max(-g.offsetTop, Math.min(stage.offsetHeight - g.offsetTop, d.ty + y - d.y))
      } else {
        const now = Math.atan2(y - d.c[1], x - d.c[0])
        let by = ((now - d.was) * 180) / Math.PI
        if (by > 180) by -= 360
        if (by < -180) by += 360
        d.was = now
        d.raw += by
        const t = performance.now()
        const dt = Math.max(4, t - (d.last || t - 16))
        d.v = d.v * 0.65 + ((by * 1000) / dt) * 0.35
        d.last = t
        b.a = b.to = cling(d.raw, b.levels)
      }
      draw(d.id)
      read(d.id)
    }
    const finish = (tapped) => {
      const d = drag.current
      if (!d) return
      drag.current = null
      clearTimeout(d.timer)
      const b = bodies.current[d.id]
      if (!b) return
      delete els.current[d.id].dataset.held
      if (d.on && d.what === 'move') {
        b.carried = false
        b.vx = b.vy = 0
        setCarrying(false)
        setSized((n) => n + 1)
      } else if (d.on) {
        const idle = performance.now() - (d.last || 0) > 90
        if (!idle && !calm.current && Math.abs(d.v) > 170) b.fling(d.v)
        else b.turnTo(notch(d.raw, b.levels))
        if (b.mode === 'spring' && isLevel(b.to, b.levels) >= 0) comeIn(d.id)
        stir(b)
      } else if (d.caught) {
        b.turnTo(notch(b.a, b.levels))
        stir(b)
      } else if (tapped && !d.long) step(d.id)
    }
    const up = (e) => e.pointerId === drag.current?.pointer && finish(true)
    const cancel = (e) => e.pointerId === drag.current?.pointer && finish(false)
    // once a shape is picked up, the finger moves the shape and not the page
    const touchmove = (e) => drag.current?.held && e.cancelable && e.preventDefault()
    const menu = (e) => drag.current && e.preventDefault()

    let rest = 0
    const wheel = (e) => {
      const id = idAt(e)
      if (!id || el.dataset.fits !== 'yes' || e.ctrlKey || drag.current) return
      e.preventDefault()
      const b = bodies.current[id]
      if (b.wheel === undefined) {
        b.wheel = b.a
        lift(id)
      }
      const by = (e.deltaMode ? e.deltaY * 30 : e.deltaY) * 0.22
      b.wheel += Math.max(-24, Math.min(24, by)) * dir
      b.touched = true
      b.mode = 'held'
      b.a = b.to = cling(b.wheel, b.levels)
      draw(id)
      read(id)
      clearTimeout(rest)
      const done = () => {
        const at = b.wheel
        delete b.wheel
        if (drag.current?.id === id) return
        b.v = 0
        b.turnTo(notch(at, b.levels))
        if (isLevel(b.to, b.levels) >= 0) comeIn(id)
        stir(b)
      }
      rest = setTimeout(done, 150)
    }
    const keys = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'Escape') return composeAll()
      if (e.key.toLowerCase() !== 'r' || e.target.closest?.('input, textarea')) return
      const id = hover.current || document.activeElement?.id?.replace(/^bh-/, '')
      if (bodies.current[id]) nudge(id, e.shiftKey ? -dir : dir)
    }
    let format = ''
    const size = () => {
      heed()
      const now = window.matchMedia(PHONE).matches ? 'phone' : window.matchMedia(WIDE).matches ? 'wide' : 'upright'
      // another format is another composition: shapes that were moved go back to their new places
      if (format && now !== format) composeAll()
      format = now
      setSized((n) => n + 1)
    }
    size()
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', cancel)
    el.addEventListener('touchmove', touchmove, { passive: false })
    el.addEventListener('contextmenu', menu)
    el.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', keys)
    window.addEventListener('resize', size)
    return () => {
      clearTimeout(rest)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', cancel)
      el.removeEventListener('touchmove', touchmove)
      el.removeEventListener('contextmenu', menu)
      el.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', keys)
      window.removeEventListener('resize', size)
    }
  }, [byId, comeIn, composeAll, dir, metrics, nudge, read, show, step, stir, live])

  // the panel finds the emptiest place beside its shape
  useLayout(() => {
    if (!open || !panel.current || !bodies.current[open.id]) return setSpot(null)
    const phone = window.matchMedia(PHONE).matches
    const stage = root.current.querySelector('[data-stage]')
    const box = root.current.getBoundingClientRect()
    const others = m.shapes.filter((x) => x.id !== open.id && els.current[x.id]).map((x) => ({ ...metrics(x.id), dial: x.kind === 'ring', links: x.faces.length }))
    const got = placePanel({
      own: metrics(open.id),
      others,
      w: panel.current.offsetWidth,
      h: panel.current.offsetHeight,
      W: stage.offsetWidth,
      H: stage.offsetHeight,
      phone,
      rtl: m.rtl,
      links: byId[open.id].kind === 'ring' ? byId[open.id].faces.length : 0,
      view: [Math.max(0, -box.top), Math.min(stage.offsetHeight, window.innerHeight - box.top - (phone ? 72 : 0))],
    })
    setSpot(got)
    // on a sheet taller than the screen, bring the panel into view
    const low = got.y + panel.current.offsetHeight + box.top + (phone ? 84 : 12) - window.innerHeight
    const high = got.y + box.top - 12
    const by = low > 0 ? Math.min(low, high) : high < 0 ? high : 0
    if (Math.abs(by) > 2 && root.current.dataset.fits === 'no') window.scrollBy({ top: by, behavior: calm.current ? 'auto' : 'smooth' })
  }, [open, full, sized, m, metrics, byId])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = m.colours.sheet
    return () => {
      document.body.style.background = before
    }
  }, [m])

  const style = {
    ...Object.fromEntries(Object.entries(m.colours).map(([key, v]) => [`--${key}`, v])),
    '--tall': tall.toFixed(3),
    ...decor,
    '--ems': Math.max(4, ems(m.name) * 1.04).toFixed(2),
    '--ems2': Math.max(4, narrow(m.name) * 1.06).toFixed(2),
  }
  const said = open && byId[open.id]?.faces[open.face]

  return (
    <div ref={root} className={`${s.poster} ${fontVars}`} style={style} data-live={live ? '' : undefined} data-rtl={m.rtl ? '' : undefined}>
      <header className={s.name}>
        <h1 dir={dirOf(m.name)} data-long={ems(m.name) >= LONG && /\s/.test(m.name) ? '' : undefined}>
          <span>{m.name}</span>
        </h1>
        {m.line && <p dir={dirOf(m.line)}>{m.line}</p>}
        <button type="button" onClick={composeAll}>
          <svg viewBox="0 0 34 14" aria-hidden="true">
            <rect x="0" y="2" width="10" height="10" />
            <circle cx="17" cy="7" r="5.4" />
            <path d="M29 1.5L34 12H24Z" />
          </svg>
          <span>compose</span>
        </button>
      </header>

      <main>
        <div className={s.stage} data-stage="">
          <i className={s.arc} />
          <i className={s.ruleA} />
          <i className={s.ruleB} />
          <i className={s.ruleC} />
        </div>
        <div className={s.head}>
          {m.caption.length > 0 && (
            <p className={s.caption} data-long={m.caption.join('').length > 46 ? '' : undefined}>
              {m.caption.map((t, i) => (
                <span key={i} dir={dirOf(t)}>
                  {t}
                </span>
              ))}
            </p>
          )}
          {m.line && (
            <p className={s.lineUp} dir={dirOf(m.line)}>
              {m.line}
            </p>
          )}
          <p className={s.hint}>
            <span data-for="mouse">drag a shape by its middle to move it, by its edge to turn it. level it to read it.</span>
            <span data-for="touch">tap a shape to turn it level and read it. hold it to move it.</span>
          </p>
        </div>
        {m.shapes.map((shape) => {
          const face = open?.id === shape.id ? open.face : null
          return (
            <Fragment key={shape.id}>
              <Shape shape={shape} place={places[shape.id]} open={face !== null} level={face} rtl={m.rtl} on={on} />
              <Panel shape={shape} face={face} full={full} spot={face === null || carrying ? null : spot} panelRef={panel} on={on} />
            </Fragment>
          )
        })}
        {open && spot && !carrying && spot.line && <i className={s.lead} style={spot.line} />}
        <p className={s.hidden} aria-live="polite">
          {said ? [said.head, said.sub, said.address].filter(Boolean).join(', ') : ''}
        </p>
      </main>
    </div>
  )
}
