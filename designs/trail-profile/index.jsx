import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fontVars } from './fonts'
import { Arrow, Pin } from './Icons'
import List from './List'
import { buildModel, say } from './model'
import Note, { Eyebrow, Pack } from './Note'
import Scene from './Scene'
import { BUILT, buildView, clamp, smooth } from './view'
import s from './trail-profile.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { paper: '--paper', ridge: '--ridge', slope: '--slope', water: '--water', marker: '--marker', text: '--text' }
const HOLD = 800 // the opening: a moment at the signpost, then the pull back
const PULL = 2000
const EASE = 135 // the camera gets most of the way in about 400ms

const useClient = typeof window === 'undefined' ? useEffect : useLayoutEffect
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function TrailProfile({ resume, settings }) {
  // the visitor's own date, known only in the browser: a job without an end goes on until today
  const [clock, setClock] = useState(null)
  const [size, setSize] = useState(null)
  const m = useMemo(() => buildModel(resume, settings, clock), [resume, settings, clock])
  const v = useMemo(() => buildView(m, size || BUILT), [m, size])
  const ready = Boolean(clock && size)

  const [cur, setCur] = useState(0)
  const [fast, setFast] = useState(false) // names only, while the marker is dragged quickly
  const [whole, setWhole] = useState(true) // the visitor sees the whole route
  const [nameplate, setNameplate] = useState(false)
  const [asList, setAsList] = useState(false)
  const [touched, setTouched] = useState(false)

  const root = useRef(null)
  const scene = useRef(null)
  const sign = useRef(null)
  const drawing = useRef(null)
  const card = useRef(null)
  const walker = useRef(null)
  const body = useRef(null)
  // everything that changes from frame to frame
  const e = useRef({ pos: null, z: 0, reveal: 1, open: -1, fly: null, drag: null, wheel: 0, speed: 0, moved: 0, way: 0, hold: true, raf: 0, last: 0, cur: 0 })
  const now = useRef({ m, v })
  now.current = { m, v }

  const paint = useCallback(() => {
    const k = e.current
    const { v } = now.current
    const at = drawing.current?.paint(k.pos, k.z, k.reveal)
    if (!at) return
    setNameplate(v.phone ? k.cur !== 0 : !at.signSeen)
    // on a wide screen the card walks along under the marker
    const c = card.current
    if (c && !v.phone && !v.tablet) {
      const w = c.offsetWidth
      const x = clamp(at.x - w / 2, 28, v.W - w - 28)
      c.style.transform = `translateX(${x.toFixed(1)}px)`
      c.style.setProperty('--tip', `${clamp(at.x - x, 18, w - 18).toFixed(1)}px`)
    } else if (c) {
      c.style.transform = ''
      c.style.setProperty('--tip', `${clamp(at.x - c.offsetLeft, 18, v.W - 18).toFixed(1)}px`)
    }
  }, [])

  const nearest = (u) => {
    const { v } = now.current
    let best = 0
    v.wayU.forEach((x, i) => Math.abs(x - u) < Math.abs(v.wayU[best] - u) && (best = i))
    return best
  }
  const arrive = (i) => {
    if (e.current.cur === i) return
    e.current.cur = i
    setCur(i)
  }

  const tick = useCallback((t) => {
    const k = e.current
    const { v } = now.current
    const dt = Math.min(48, t - (k.last || t - 16))
    k.last = t
    let busy = false

    if (k.open >= 0) {
      k.open += dt
      const q = clamp((k.open - HOLD) / PULL, 0, 1)
      k.z = 1 - smooth(q)
      k.reveal = q
      busy = q < 1
      if (!busy) k.open = -1
    } else {
      k.reveal = Math.min(1, k.reveal + dt / 300)
      let goal = k.hold ? 0 : 1
      if (k.fly) {
        const f = k.fly
        f.t += dt
        const q = clamp(f.t / f.ms, 0, 1)
        k.pos = f.from + (f.to - f.from) * (q < 0.5 ? 2 * q * q : 1 - 2 * (1 - q) ** 2)
        // a long way is walked in the wide view
        goal = f.far && q < 0.55 ? 0 : 1
        busy = true
        if (q === 1) k.fly = null
      } else if (k.drag || k.wheel) {
        // how fast the marker has been going, in pixels of the whole route a second
        k.speed += ((k.moved * 1000) / Math.max(dt, 8) - k.speed) * (1 - Math.exp(-dt / 90))
        k.moved = 0
        const pace = k.speed / v.W
        const i = nearest(k.pos)
        const near = Math.abs(v.wayU[i] - k.pos) * v.wide < Math.max(26, v.W * 0.05)
        if (pace > 0.34) k.quick = true
        else if (pace < 0.13 && near) k.quick = false
        goal = k.quick ? 0 : 1
        setFast(Boolean(k.quick))
        arrive(i)
        busy = true
        if (k.wheel && t > k.wheel) {
          k.wheel = 0
          release()
        }
      }
      if (still()) k.z = 0
      else {
        k.z += (goal - k.z) * (1 - Math.exp(-dt / EASE))
        if (Math.abs(goal - k.z) < 0.002) k.z = goal
        else busy = true
      }
      if (k.reveal < 1) busy = true
      setWhole(k.z < 0.3 && goal === 0 && !k.drag)
    }
    paint()
    k.raf = busy ? requestAnimationFrame(tick) : 0
    if (!busy) k.last = 0
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const wake = () => {
    const k = e.current
    if (!k.raf) {
      k.last = 0
      k.raf = requestAnimationFrame(tick)
    }
  }

  const go = (i) => {
    const k = e.current
    const { m, v } = now.current
    const to = clamp(i, 0, m.ways.length - 1)
    setTouched(true)
    setFast(false)
    arrive(to)
    Object.assign(k, { open: -1, drag: null, wheel: 0, quick: false, hold: false })
    const target = v.wayU[to]
    if (still()) {
      Object.assign(k, { pos: target, fly: null, z: 0, reveal: 1, hold: true })
      return paint()
    }
    const px = Math.abs(target - k.pos) * v.wide
    if (px > 0.5) k.fly = { from: k.pos, to: target, t: 0, ms: clamp(380 + px * 1.5, 420, 1500), far: px > v.W * 0.3 }
    wake()
  }

  // let go between waypoints and the walker goes on to the next one, the way it was going
  const release = () => {
    const k = e.current
    const { v, m } = now.current
    const n = nearest(k.pos)
    let to = n
    if (Math.abs(v.wayU[n] - k.pos) * v.wide > 7 && k.way) {
      to = k.way > 0 ? v.wayU.findIndex((u) => u > k.pos) : v.wayU.findLastIndex((u) => u < k.pos)
      if (to < 0) to = k.way > 0 ? m.ways.length - 1 : 0
    }
    k.speed = 0
    go(to)
  }

  const move = (dx) => {
    const k = e.current
    const { m, v } = now.current
    const forward = m.rtl ? -dx : dx
    const scale = v.wide * Math.pow(v.close / v.wide, k.z)
    const pos = clamp(k.pos + (forward / scale) * (1 + k.z * 0.6), v.wayU[0], v.wayU[m.ways.length - 1])
    k.moved += Math.abs(dx)
    if (forward) k.way = Math.sign(forward)
    const changed = pos !== k.pos
    k.pos = pos
    k.fly = null
    k.open = -1
    k.hold = false
    if (still()) {
      arrive(nearest(pos))
      paint()
      if (k.wheel) wake()
    } else wake()
    return changed
  }

  // ---- mouse and touch: anywhere on the drawing ----
  const onDown = (ev) => {
    if (ev.button || m.ways.length < 2) return
    ev.currentTarget.setPointerCapture?.(ev.pointerId)
    // so that the arrow keys go on from here
    walker.current?.focus({ preventScroll: true })
    ev.preventDefault()
    const k = e.current
    k.press = { x: ev.clientX, y: ev.clientY, last: ev.clientX }
  }
  const onMove = (ev) => {
    const k = e.current
    if (!k.press) return
    if (!k.drag) {
      if (Math.abs(ev.clientX - k.press.x) < 5) return
      k.drag = true
      // it starts in the view it is in, until its pace is known
      k.quick = k.z < 0.5
      k.speed = k.quick ? now.current.v.W * 0.3 : 0
      setTouched(true)
      k.press.last = ev.clientX
      return
    }
    move(ev.clientX - k.press.last)
    k.press.last = ev.clientX
  }
  const onUp = (ev) => {
    const k = e.current
    if (!k.press) return
    const { x, y } = k.press
    k.press = null
    if (k.drag) {
      k.drag = null
      return release()
    }
    if (ev.type === 'pointercancel') return
    // a press without a drag goes to the waypoint nearest to it
    const box = scene.current.getBoundingClientRect()
    const px = x - box.left
    const py = y - box.top
    const spots = drawing.current.spots(k.pos, k.z)
    const hit = spots.map((q) => ({ i: q.i, far: Math.hypot(q.x - px, q.y - 12 - py) })).sort((a, b) => a.far - b.far)[0]
    if (hit.far < 34) return go(hit.i)
    go(spots.map((q) => ({ i: q.i, far: Math.abs(q.tick - px) })).sort((a, b) => a.far - b.far)[0].i)
  }

  // the wheel and two fingers walk too, except over a note long enough to scroll
  useEffect(() => {
    if (!ready || asList || m.ways.length < 2) return
    const el = root.current
    const onWheel = (ev) => {
      if (ev.ctrlKey) return
      const text = ev.target.closest?.('[data-scrolls]')
      if (text && text.scrollHeight > text.clientHeight + 1 && Math.abs(ev.deltaY) >= Math.abs(ev.deltaX)) return
      const unit = ev.deltaMode === 1 ? 30 : 1
      const across = Math.abs(ev.deltaX) > Math.abs(ev.deltaY)
      const d = (across ? ev.deltaX : ev.deltaY * (now.current.m.rtl ? -1 : 1)) * unit * 0.6
      e.current.wheel = performance.now() + 170
      if (move(clamp(d, -90, 90))) {
        ev.preventDefault()
        setTouched(true)
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, asList, m])

  // ---- keyboard ----
  const onKey = (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return
    const last = m.ways.length - 1
    const at = e.current.cur
    const [next, prev] = m.rtl ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft']
    const to = { [next]: at + 1, ArrowUp: at + 1, [prev]: at - 1, ArrowDown: at - 1, PageUp: at + 3, PageDown: at - 3, Home: 0, End: last }[ev.key]
    if (!live || !many || ev.defaultPrevented) return
    if (ev.key === 'Escape') return showWhole()
    // from a button or a link only left and right walk; the other keys keep their own meaning there
    if (ev.target !== walker.current && ev.key !== next && ev.key !== prev) return
    if (to === undefined) return
    ev.preventDefault()
    go(to)
  }

  const showWhole = () => {
    const k = e.current
    Object.assign(k, { hold: true, open: -1 })
    if (k.fly) {
      k.pos = k.fly.to
      k.fly = null
    }
    wake()
  }

  useClient(() => {
    const d = new Date()
    setClock(d.getFullYear() + (d.getMonth() + d.getDate() / 32) / 12)
  }, [])

  // how much room the drawing has, and how high the signpost stands with this name on it
  useClient(() => {
    if (!clock || asList) return
    const read = () => {
      const el = scene.current
      if (!el || !root.current) return
      const W = Math.round(el.clientWidth)
      const H = Math.round(el.clientHeight)
      if (W < 100 || H < 80) return
      const header = root.current.querySelector('header').offsetHeight
      const signH = Math.max(120, (sign.current?.offsetHeight || 250) + 8)
      setSize((old) => (old && old.W === W && old.H === H && old.header === header && Math.abs(old.signH - signH) < 2 ? old : { W, H, header, signH }))
    }
    read()
    const watch = new ResizeObserver(read)
    watch.observe(scene.current)
    if (sign.current) watch.observe(sign.current)
    document.fonts?.ready.then(read)
    return () => watch.disconnect()
  }, [clock, asList, v.phone, v.tablet, m])

  // a new size or a new model: stand at the same waypoint on the new drawing
  const opened = useRef(false)
  useClient(() => {
    if (!ready || asList) return
    const k = e.current
    k.cur = Math.min(k.cur, m.ways.length - 1)
    k.pos = v.wayU[k.cur]
    k.fly = null
    if (!opened.current) {
      opened.current = true
      if (settings?.opening === false || still()) Object.assign(k, { z: 0, reveal: 1, open: -1 })
      else Object.assign(k, { z: 1, reveal: 0, open: 0 })
    }
    drawing.current.settle?.()
    paint()
    wake()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, v, asList])

  useEffect(() => {
    const k = e.current
    return () => {
      cancelAnimationFrame(k.raf)
      k.raf = 0
      opened.current = false
    }
  }, [])

  useEffect(() => {
    body.current?.scrollTo?.(0, 0)
    if (ready && !asList) paint()
  }, [cur, ready, asList, paint])

  // the page behind the drawing is the same paper
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--paper')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  const style = {}
  for (const [k, name] of Object.entries(COLORS)) if (HEX.test(settings?.colors?.[k] || '')) style[name] = settings.colors[k]

  const w = m.ways[Math.min(cur, m.ways.length - 1)]
  const many = m.ways.length > 1
  const live = ready && !asList
  // only a name, or a name and one sentence: the signpost has said it all
  const bare = !many && !m.rest && !m.where && (m.fromLabel || !m.label) && !m.pack.length
  const walkFromList = (i) => {
    e.current.cur = i
    setCur(i)
    setAsList(false)
    Object.assign(e.current, { z: 0, hold: false, open: -1, reveal: 1, fly: null })
    setTouched(true)
    requestAnimationFrame(() => walker.current?.focus({ preventScroll: true }))
  }

  const drawn = (
    <Scene ref={drawing} m={m} v={v} cur={ready ? cur : -1} fast={fast} signRef={sign}>
      {live && (
        <div data-p="pin" className={s.pin}>
          <div
            ref={walker}
            className={s.walker}
            {...(many
              ? {
                  role: 'slider',
                  tabIndex: 0,
                  'aria-label': 'Walker on the trail',
                  'aria-orientation': 'horizontal',
                  'aria-valuemin': 1,
                  'aria-valuemax': m.ways.length,
                  'aria-valuenow': cur + 1,
                  'aria-valuetext': say(m, w),
                }
              : {})}
          >
            <Pin s={s} />
          </div>
          {many && !touched && whole && <span className={s.hint} data-at={v.phone || v.legWide <= 130 ? undefined : v.underHuts.length ? 'above' : 'below'}>Drag me along</span>}
        </div>
      )}
    </Scene>
  )

  return (
    <div ref={root} className={`${s.root} ${fontVars}`} style={style} data-ready={clock ? true : undefined} data-view={asList ? 'list' : 'trail'} data-tall={/[^\u0000-\u024f\u2000-\u206f]/.test(m.name) || undefined} data-bare={bare || undefined} data-light={!m.pack.length || undefined} onKeyDown={onKey}>
      <header className={s.header} dir={m.rtl ? 'rtl' : 'ltr'}>
        <h1 data-long={m.name.length > 24 || undefined} data-on={!ready || asList || nameplate || undefined}>
          <span dir="auto">{m.name}</span>
        </h1>
        {ready && many && (
          <div className={s.tools}>
            {!asList && (
              <button type="button" onClick={showWhole} data-off={whole || undefined} aria-disabled={whole}>
                Whole route
              </button>
            )}
            <button type="button" onClick={() => setAsList(!asList)}>
              {asList ? 'Back to the trail' : 'Read as a list'}
            </button>
          </div>
        )}
      </header>
      <main dir={m.rtl ? 'rtl' : 'ltr'}>
        {!asList && (
          <div ref={scene} className={s.scene} dir="ltr" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
            {ready ? (
              drawn
            ) : (
              // as built, the drawing is one picture that scales to the page
              <svg className={s.printed} viewBox={`0 0 ${BUILT.W} ${BUILT.H}`} aria-hidden="true">
                <foreignObject width={BUILT.W} height={BUILT.H}>
                  <div style={{ width: BUILT.W, height: BUILT.H, position: 'relative' }}>{drawn}</div>
                </foreignObject>
              </svg>
            )}
          </div>
        )}
        {live && (!bare || v.phone) && (
          <div className={s.under}>
            <section ref={card} className={s.card} aria-label="Waypoint" data-kind={w.kind} data-fast={fast || undefined} data-pack={m.pack.length > 0 || undefined}>
              <div className={s.top}>
                <Eyebrow w={w} />
                {many && (
                  <div className={s.steps}>
                    <button type="button" aria-label="Previous waypoint" onClick={() => go(cur - 1)} aria-disabled={cur === 0}>
                      <Arrow back={!m.rtl} />
                    </button>
                    <button type="button" aria-label="Next waypoint" onClick={() => go(cur + 1)} aria-disabled={cur === m.ways.length - 1}>
                      <Arrow back={m.rtl} />
                    </button>
                  </div>
                )}
              </div>
              <div ref={body} className={s.body}>
                <div key={cur} className={s.note} data-scrolls>
                  <Note m={m} w={w} go={go} name={v.phone} />
                </div>
                {m.pack.length > 0 && (
                  <div className={s.pack} data-scrolls>
                    <Pack m={m} at={cur} />
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
        {/* the same route for a screen reader, in order and with dates */}
        {live && many && (
          <ol className={s.sr} aria-label="The route in order">
            {m.ways.map((x) => (
              <li key={x.id}>{say(m, x)}</li>
            ))}
          </ol>
        )}
        {(!ready || asList) && <List m={m} go={asList ? walkFromList : undefined} />}
      </main>
    </div>
  )
}
