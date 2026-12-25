import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Closer from './Closer'
import { fonts } from './fonts'
import { paints, streetOf } from './model'
import Plot, { DOOR, lengthOf } from './Plots'
import { Bicycle, Clouds, Figure, Lamp, Rooftops, Tree } from './street-things'
import { createWalk } from './walk'
import s from './street.module.css'

const NEAR = [
  [Lamp, 'lamp'],
  [Bicycle, 'bike'],
  [Tree, 'tree'],
  [Lamp, 'lamp'],
  [Bicycle, 'bike'],
]
const TAP = 220 // a press shorter than this is a tap, a longer one is a walk

const Arrow = ({ back }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" className={s.arrow}>
    <path d={back ? 'M20 12H5M11 5l-7 7 7 7' : 'M4 12h15M13 5l7 7-7 7'} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export default function ShopfrontStreet({ resume, settings }) {
  const { plots, stops, dir } = useMemo(() => streetOf(resume, settings), [resume, settings])
  const colours = useMemo(() => paints(settings), [settings])
  const [live, setLive] = useState(false)
  const [at, setAt] = useState(0) // the door the figure stands at, or stood at last
  const [walking, setWalking] = useState(false)
  const [open, setOpen] = useState(-1)
  const [said, setSaid] = useState('')
  const root = useRef(null)
  const stage = useRef(null)
  const world = useRef(null)
  const far = useRef(null)
  const sky = useRef(null)
  const near = useRef(null)
  const figure = useRef(null)
  const dots = useRef(null)
  const cameraRef = useRef(null)
  const walk = useRef(null)
  const wish = useRef(-1) // a door to go in at once on arrival
  const byKey = useRef(false)
  const held = useRef(false) // this press became a walk, so it is not a click
  const closers = useRef([])
  const openRef = useRef(-1)
  const spot = useRef({ at: 0, walking: false })
  openRef.current = open
  spot.current = { at, walking }

  const show = useCallback(
    (i) => {
      if (i >= 0 && stops[i] && !stops[i].bare) setOpen(i)
    },
    [stops]
  )

  const enter = useCallback((i) => {
    wish.current = i
    walk.current?.to(i)
  }, [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--cream')
    return () => {
      document.body.style.background = before
    }
  }, [colours])

  // the walk
  useEffect(() => {
    setLive(true)
    const w = createWalk({
      stage: stage.current,
      world: world.current,
      far: far.current,
      sky: sky.current,
      near: near.current,
      figure: figure.current,
      onStop(i) {
        setAt(i)
        setWalking(false)
        if (!byKey.current || byKey.current === 'arrow') setSaid([stops[i].title, stops[i].sub].filter(Boolean).join(', '))
        if (wish.current === i) show(i)
        wish.current = -1
      },
      onSetOff() {
        setWalking(true)
      },
    })
    walk.current = w
    const linked = stops.findIndex((d) => `#${d.id}` === decodeURIComponent(window.location.hash))
    // the street only has its real length once the page has taken its live shape
    const first = requestAnimationFrame(() => {
      window.scrollTo(0, 0)
      if (linked > 0) w.place(linked)
      else w.place(0)
      if (linked >= 0) show(linked)
    })
    const size = new ResizeObserver(() => w.resize())
    size.observe(stage.current)
    const sight = new IntersectionObserver(([e]) => (e.isIntersecting ? w.resume() : w.pause()))
    sight.observe(stage.current)
    const onHide = () => (document.hidden ? w.pause() : w.resume())
    document.addEventListener('visibilitychange', onHide)
    return () => {
      cancelAnimationFrame(first)
      size.disconnect()
      sight.disconnect()
      document.removeEventListener('visibilitychange', onHide)
      w.destroy()
      walk.current = null
    }
  }, [stops, show])

  // keys
  useEffect(() => {
    let down = 0
    let since = 0
    let timer = 0
    const forward = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    const back = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
    const stop = () => {
      clearTimeout(timer)
      if (!down) return
      if (performance.now() - since < TAP) walk.current?.step(down)
      else walk.current?.hold(0)
      down = 0
    }
    const onDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      byKey.current = e.key === 'Tab' ? 'tab' : e.key.startsWith('Arrow') ? 'arrow' : byKey.current
      if (openRef.current >= 0) {
        if (e.key === 'Escape') {
          e.preventDefault()
          setOpen(-1)
        }
        return
      }
      const w = walk.current
      if (!w) return
      if (e.key === forward || e.key === back) {
        e.preventDefault()
        const d = e.key === forward ? 1 : -1
        if (e.repeat || down === d) return
        clearTimeout(timer)
        down = d
        since = performance.now()
        timer = setTimeout(() => w.hold(d), TAP)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        if (!spot.current.walking) show(spot.current.at)
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault()
        w.to(e.key === 'Home' ? 0 : stops.length - 1)
      }
    }
    const onUp = (e) => (e.key === forward || e.key === back) && stop()
    const onBlur = () => {
      clearTimeout(timer)
      down = 0
      walk.current?.hold(0)
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', onBlur)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [dir, stops, show])

  // a finger or a button held on either half, and the wheel
  useEffect(() => {
    const el = stage.current
    let timer = 0
    let id = null
    let start = null
    const side = (x) => {
      const r = el.getBoundingClientRect()
      return (x - r.left > r.width / 2 ? 1 : -1) * (dir === 'rtl' ? -1 : 1)
    }
    const end = () => {
      clearTimeout(timer)
      if (id === null) return
      id = null
      if (held.current) walk.current?.hold(0)
      setTimeout(() => (held.current = false), 60)
    }
    const onDown = (e) => {
      byKey.current = false
      if (e.button || !e.isPrimary) return
      held.current = false
      id = e.pointerId
      start = [e.clientX, e.clientY]
      clearTimeout(timer)
      timer = setTimeout(() => {
        held.current = true
        walk.current?.hold(side(start[0]))
      }, TAP)
    }
    const onMove = (e) => {
      if (e.pointerId !== id) return
      if (held.current) walk.current?.hold(side(e.clientX))
      else if (Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 14) {
        // a swipe along the street is a wish to see the next door
        const dx = e.clientX - start[0]
        clearTimeout(timer)
        id = null
        if (Math.abs(dx) > Math.abs(e.clientY - start[1])) {
          held.current = true
          walk.current?.step((dx < 0 ? 1 : -1) * (dir === 'rtl' ? -1 : 1))
          setTimeout(() => (held.current = false), 400)
        }
      }
    }
    const onClick = (e) => {
      if (held.current) {
        e.preventDefault()
        e.stopPropagation()
        held.current = false
        return
      }
      if (!e.target.closest('a,button')) walk.current?.step(side(e.clientX))
    }
    const onMenu = (e) => id !== null && e.preventDefault()
    const onWheel = (e) => {
      if (e.ctrlKey || openRef.current >= 0) return
      const across = Math.abs(e.deltaX) > Math.abs(e.deltaY)
      const lines = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 600 : 1
      const delta = (across ? e.deltaX * (dir === 'rtl' ? -1 : 1) : e.deltaY) * lines
      // on a short window the page itself still has somewhere to go: that comes first
      const page = document.documentElement
      if (!across && (delta > 0 ? page.scrollTop + window.innerHeight < page.scrollHeight - 1 : page.scrollTop > 0)) return
      byKey.current = false
      if (walk.current?.wheel(delta)) e.preventDefault()
    }
    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    el.addEventListener('click', onClick, true)
    el.addEventListener('contextmenu', onMenu)
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      clearTimeout(timer)
      el.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      el.removeEventListener('click', onClick, true)
      el.removeEventListener('contextmenu', onMenu)
      el.removeEventListener('wheel', onWheel)
    }
  }, [dir])

  // stepping up to the glass and back
  useEffect(() => {
    if (open < 0) return
    const card = closers.current[open]
    const cam = cameraRef.current
    const glass = world.current.querySelector(`[data-window="${open}"]`)
    if (!card || !glass) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const r = glass.getBoundingClientRect()
    const vw = window.innerWidth
    const vh = window.innerHeight
    const from = `inset(${Math.max(0, r.top)}px ${Math.max(0, vw - r.right)}px ${Math.max(0, vh - r.bottom)}px ${Math.max(0, r.left)}px)`
    const c = stage.current.getBoundingClientRect()
    cam.style.transformOrigin = `${r.left + r.width / 2 - c.left}px ${r.top + r.height / 2 - c.top}px`
    const time = calm ? 160 : 520
    const ease = 'cubic-bezier(.5,.05,.2,1)'
    const a = card.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ clipPath: from, opacity: 0 }, { opacity: 1, offset: 0.45 }, { clipPath: 'inset(0px)', opacity: 1 }], { duration: time, easing: ease })
    const b = calm ? null : cam.animate([{ transform: 'scale(1)' }, { transform: 'scale(2.1)' }], { duration: time, easing: ease })
    card.scrollTop = 0
    // inside a gallery frame an address that opens a window must not take the keyboard from the gallery
    if (window.self === window.top || document.hasFocus()) card.focus({ preventScroll: true })
    return () => {
      a.cancel()
      b?.cancel()
      if (!calm && card.isConnected) {
        card.dataset.leaving = '1'
        const back = card.animate([{ clipPath: 'inset(0px)', opacity: 1 }, { opacity: 1, offset: 0.5 }, { clipPath: from, opacity: 0 }], { duration: 360, easing: ease })
        cam.animate([{ transform: 'scale(1.7)' }, { transform: 'scale(1)' }], { duration: 360, easing: ease })
        const done = () => delete card.dataset.leaving
        back.finished.then(done, done)
      }
      world.current?.querySelector(`[data-stop="${open}"]`)?.focus({ preventScroll: true })
    }
  }, [open])

  // the strip of dots keeps the lit one in sight
  useEffect(() => {
    const strip = dots.current
    const dot = strip?.children[stops[at]?.plot]
    if (!dot) return
    strip.scrollTo({ left: dot.offsetLeft - (strip.clientWidth - dot.offsetWidth) / 2, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [at, stops, live])

  const act = {
    live,
    press(e, i) {
      if (!live) return
      e.preventDefault()
      if (at === i && !walking) show(i)
      else enter(i)
    },
    focus(i) {
      if (byKey.current === 'tab' && wish.current < 0) walk.current?.to(i)
    },
  }
  const here = stops[at] || stops[0]
  const readable = stops.filter((d) => !d.bare)
  const nextOf = (i) => stops.slice(i + 1).find((d) => !d.bare)

  let along = 0
  const nearer = plots.map((p, i) => {
    const x = along + DOOR
    along += lengthOf(p)
    if (i === 0 || p.kind === 'end') return null
    const [Thing, kind] = NEAR[(i - 1) % NEAR.length]
    return (
      <span key={i} className={s[kind]} style={{ '--x': x }}>
        <Thing />
      </span>
    )
  })

  return (
    <main ref={root} className={`${fonts} ${s.root}`} data-live={live || undefined} data-walking={walking || undefined} style={colours}>
      <div className={s.street}>
        <div ref={stage} className={s.stage} dir={dir} inert={open >= 0 || undefined}>
          <div ref={cameraRef} className={s.camera}>
            <div ref={sky} className={s.sky} aria-hidden="true">
              <Clouds />
              <Clouds />
              <Clouds />
            </div>
            <div ref={far} className={s.far} aria-hidden="true">
              <Rooftops />
              <Rooftops />
              <Rooftops />
            </div>
            <ol ref={world} className={s.world} aria-label="The street">
              {plots.map((p, i) => (
                <li key={i} className={s.plot} data-kind={p.kind} data-lit={(here.plot === i && !walking) || undefined}>
                  <Plot p={p} name={resume.basics.name} act={act} />
                </li>
              ))}
              <li className={s.walker} aria-hidden="true" role="presentation">
                <div ref={figure} className={s.figure} data-k="facing">
                  <Figure classes={s} />
                </div>
              </li>
            </ol>
            <div ref={near} className={s.near} aria-hidden="true">
              {nearer}
            </div>
          </div>
        </div>

        <div className={s.kerb} dir={dir} inert={open >= 0 || undefined}>
          <div className={s.caption}>
            <p>
              <b dir="auto">{here.title}</b>
              {here.sub && <span dir="auto">{here.sub}</span>}
            </p>
            {!here.bare && (
              <a href={`#${here.id}`} className={s.look} role={live ? 'button' : undefined} onClick={(e) => act.press(e, here.i)}>
                {here.act}
              </a>
            )}
          </div>
          <nav className={s.steps} aria-label="Doors on the street">
            <button type="button" className={s.step} onClick={() => walk.current?.step(-1)} disabled={live && at === 0} aria-label="Previous door">
              <Arrow back={dir !== 'rtl'} />
            </button>
            <div className={s.dots} ref={dots}>
              {plots.map((p, i) => {
                const d = p.door || p.stalls[0]
                return (
                  <a
                    key={i}
                    href={d.bare ? '#' : `#${d.id}`}
                    aria-label={p.title || d.title}
                    aria-current={here.plot === i ? 'true' : undefined}
                    title={p.title || d.title}
                    onClick={(e) => {
                      if (!live) return
                      e.preventDefault()
                      walk.current?.to(d.i)
                    }}
                  >
                    <i data-kind={p.kind} />
                  </a>
                )
              })}
            </div>
            <button type="button" className={s.step} onClick={() => walk.current?.step(1)} disabled={live && at === stops.length - 1} aria-label="Next door">
              <Arrow back={dir === 'rtl'} />
            </button>
          </nav>
          <p className={s.keys}>
            <span className={s.forKeys}>
              Hold <kbd>{dir === 'rtl' ? '←' : '→'}</kbd> to walk, <kbd>↑</kbd> to look in
            </span>
            <span className={s.forTouch}>Hold either side of the street to walk</span>
            {readable.length > 0 && (
              <a className={s.below} href={`#${readable[0].id}`}>
                Every window is also written out below
              </a>
            )}
          </p>
          <p className={s.sr} aria-live="polite">
            {live ? said : ''}
          </p>
        </div>
      </div>

      <div className={s.closers} dir={dir}>
        {readable.map((d) => {
          const next = nextOf(d.i)
          return (
            <Closer
              key={d.id}
              d={d}
              n={d.i}
              live={live}
              open={open === d.i}
              next={next?.title}
              onBack={() => setOpen(-1)}
              onNext={() => {
                setOpen(-1)
                enter(next.i)
              }}
              refTo={(el) => {
                closers.current[d.i] = el
              }}
            />
          )
        })}
      </div>
    </main>
  )
}
