import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { alpha, luminance } from './brush'
import { hangCurtain, paintHouse, weaveCurtain } from './building'
import { fonts } from './fonts'
import { FLOOR, HANG, fit, measure, pan, setOut } from './layout'
import { boardPages, palette, runningOrder } from './model'
import Painting from './Painting'
import { Printed, Programme } from './Programme'
import { Cloth, Scene } from './Scene'
import { floor, pots } from './scenery'
import { Spot } from './spot'
import s from './theatre.module.css'

const box = ({ x, y, w, h }) => ({ left: x, top: y, width: w, height: h })
const RISE = 1900 // milliseconds the curtain takes

export default function TheatreStage({ resume, settings }) {
  const m = useMemo(() => runningOrder(resume, settings), [resume, settings])
  const colors = useMemo(() => palette(settings), [settings])
  const paint = useMemo(() => pots(colors.scenery), [colors])
  const [geo, setGeo] = useState(null)
  const [calm, setCalm] = useState(false) // reduced motion
  const [stop, setStop] = useState(0)
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState(false)
  const [lineWidth, setLineWidth] = useState(null)
  const root = useRef(null)
  const houseRef = useRef(null)
  const curtainRef = useRef(null)
  const lightRef = useRef(null)
  const bookRef = useRef(null)
  const toggleRef = useRef(null)
  const spot = useRef(null)
  const hung = useRef({ up: 0 })
  const from = useRef(-1)
  const touch = useRef(null)

  const last = m.stops.length - 1
  const here = m.stops[Math.min(stop, last)]
  const act = m.acts[here.act]
  const item = act.items[here.item]
  const front = act.place === 'front'
  const curtainUp = !front || (calm && act.key !== 'contact')

  // the scene on the boards, or the one waiting behind the curtain
  const scenes = m.acts.map((a, i) => i).filter((i) => m.acts[i].place !== 'front')
  const boards = front ? (act.key === 'contact' ? scenes[scenes.length - 1] : scenes[0]) : here.act
  const sets = useMemo(() => geo && m.acts.map((a) => setOut(a, geo)), [m, geo])
  const firsts = useMemo(() => m.acts.map((_, i) => m.stops.findIndex((x) => x.act === i)), [m])

  // ---- size and preferences

  useEffect(() => {
    const el = root.current
    const size = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      if (w > 0 && h > 0) setGeo((g) => (g && g.w === w && g.h === h ? g : measure(w, h, m.rtl)))
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(el)
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pref = () => setCalm(mq.matches)
    pref()
    mq.addEventListener('change', pref)
    const before = document.body.style.background
    document.body.style.background = colors.house
    return () => {
      ro.disconnect()
      mq.removeEventListener('change', pref)
      document.body.style.background = before
    }
  }, [m.rtl, colors])

  // ---- the board: lines are measured in its own typeface once that has loaded

  const type = geo ? (geo.mode === 'phone' ? 17 : Math.max(19, Math.min(31, geo.board.h * 0.27))) : 17
  useEffect(() => {
    if (!geo) return undefined
    let live = true
    const ready = () => {
      if (!live) return
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.font = `600 ${type}px ${getComputedStyle(root.current).fontFamily}`
      setLineWidth(() => (t) => ctx.measureText(t).width)
    }
    ready()
    document.fonts?.ready.then(ready)
    return () => {
      live = false
    }
  }, [geo, type])
  const pages = useMemo(() => boardPages(item, lineWidth || ((t) => t.length * type * 0.44), geo ? geo.board.w - 36 : 330), [item, lineWidth, geo, type])
  const at = Math.min(page, pages.length - 1)

  // ---- moving through the evening

  const go = useCallback(
    (to) => {
      setStop(Math.max(0, Math.min(last, to)))
      setPage(0)
      setOpen(false)
    },
    [last]
  )
  const more = () => setPage((p) => (p + 1) % pages.length)
  const lift = (to) => {
    const inside = bookRef.current?.contains(document.activeElement)
    setOpen(to)
    if (to) bookRef.current?.focus({ preventScroll: true })
    else if (inside) toggleRef.current?.focus({ preventScroll: true })
  }

  const keys = useRef(null)
  keys.current = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    const step = m.rtl ? -1 : 1
    const does = {
      ArrowRight: () => go(stop + step),
      ArrowLeft: () => go(stop - step),
      ArrowUp: () => lift(true),
      ArrowDown: () => (open ? lift(false) : more()),
      Escape: () => open && lift(false),
      Home: () => {
        go(0)
        bookRef.current?.focus({ preventScroll: true })
      },
      End: () => go(last),
    }[e.key]
    if (!does) return
    e.preventDefault()
    does()
  }
  useEffect(() => {
    const onKey = (e) => keys.current(e)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // ---- the fixed parts of the building

  useEffect(() => {
    if (!geo) return
    const canvas = houseRef.current
    const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5e6 / (geo.w * geo.h)))
    canvas.width = Math.round(geo.w * scale)
    canvas.height = Math.round(geo.h * scale)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.scale(scale, scale)
    paintHouse(ctx, geo, colors, scale)
  }, [geo, colors])

  // ---- the curtain

  const drop = geo && geo.opening.h * HANG + 12
  useEffect(() => {
    if (!geo) return
    const canvas = curtainRef.current
    const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.4e6 / (geo.opening.w * drop)))
    const cloth = weaveCurtain(geo.opening.w, drop, scale, colors)
    canvas.width = cloth.width
    canvas.height = cloth.height
    hung.current.redraw = () => hangCurtain(canvas.getContext('2d'), cloth, geo.opening.w, drop, scale, hung.current.up)
    hung.current.redraw()
  }, [geo, drop, colors])

  const ready = Boolean(geo)
  useEffect(() => {
    if (!ready) return undefined
    const c = hung.current
    const to = curtainUp ? 1 : 0
    if (calm) {
      c.up = to
      c.redraw?.()
      return undefined
    }
    let raf
    let then = performance.now()
    const tick = (now) => {
      const d = Math.min(50, now - then) / RISE
      then = now
      c.up = to ? Math.min(1, c.up + d) : Math.max(0, c.up - d)
      c.redraw?.()
      if (c.up !== to) raf = requestAnimationFrame(tick)
    }
    if (c.up !== to) raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [curtainUp, calm, ready])

  // ---- the follow spot

  useEffect(() => {
    if (!geo) return undefined
    const lamp = (spot.current ||= new Spot(lightRef.current, colors))
    lamp.colors = colors
    lamp.resize(geo)
    lamp.jump = calm
    let raf = 0
    let then = 0
    let seen = true
    let odd = 0
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - then) / 1000)
      // at rest only the dust moves, and half the frames will do
      if (lamp.still && (odd = (odd + 1) % 3)) return
      then = now
      lamp.step(dt)
      lamp.draw(now / 1000)
    }
    const run = () => {
      cancelAnimationFrame(raf)
      raf = 0
      if (calm) {
        lamp.night = lamp.wantNight
        lamp.on = lamp.wantOn
        lamp.draw(0)
      } else if (seen && !document.hidden) {
        then = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }
    lamp.run = run
    run()
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      run()
    })
    io.observe(lightRef.current)
    document.addEventListener('visibilitychange', run)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      document.removeEventListener('visibilitychange', run)
    }
  }, [geo, colors, calm])

  // where the spot should be, in the window's own coordinates
  const target = useMemo(() => {
    if (!geo) return null
    const set = sets[here.act]
    const it = set.items[here.item]
    const { x, y, w, h } = geo.opening
    return { x: x + it.x + pan(set.world, it.x, w), y: y + h * it.spot.y, rx: it.spot.rx, ry: it.spot.ry }
  }, [geo, sets, here])
  const lit = useRef(null) // the geometry the lamp was last aimed in
  useEffect(() => {
    const lamp = spot.current
    if (!lamp || !target) return undefined
    const { opening: o } = geo
    const was = from.current
    const turned = lit.current !== geo
    from.current = here.act
    lit.current = geo
    lamp.wantNight = 1
    lamp.wantOn = 1
    if (calm) {
      lamp.go([target])
      lamp.run()
      return undefined
    }
    const spy = (x, y, k = 0.8) => ({ x: o.x + o.w * x, y: o.y + o.h * y, rx: target.rx * k, ry: target.rx * k })
    if (was < 0) {
      // the opening: the house goes dark, then the lamp comes on and looks for the middle of the curtain
      lamp.wantOn = 0
      lamp.at = spy(0.78, 0.2, 0.6)
      lamp.to = lamp.at
      const t = setTimeout(() => {
        lamp.wantOn = 1
        lamp.go([spy(0.7, 0.5, 0.6), spy(0.26, 0.34, 0.6), spy(0.34, 0.7, 0.7), target], true)
      }, 850)
      return () => {
        // pressed on before it was found: the show starts anyway
        clearTimeout(t)
        lamp.wantOn = 1
      }
    }
    if (turned) {
      lamp.jump = true
      lamp.go([target])
      lamp.jump = false
    } else if (was !== here.act) {
      // a new act: the lamp searches the stage while the scene changes
      const side = target.x > o.x + o.w / 2 ? 0.2 : 0.8
      lamp.go([spy(side, 0.42), spy(1 - side, 0.62), target])
    } else lamp.go([target])
    return undefined
  }, [target, geo, here, calm])

  // ---- fingers

  const onTouchStart = (e) => {
    touch.current = e.touches.length === 1 && !bookRef.current?.contains(e.target) ? [e.touches[0].clientX, e.touches[0].clientY] : null
  }
  const onTouchEnd = (e) => {
    if (!touch.current) return
    const dx = e.changedTouches[0].clientX - touch.current[0]
    const dy = e.changedTouches[0].clientY - touch.current[1]
    touch.current = null
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.6) go(stop + (dx < 0 === !m.rtl ? 1 : -1))
  }

  const hold = open ? 'open' : stop === 0 ? 'held' : 'down'
  const ink = luminance(colors.paper) > 0.3
  const vars = {
    '--house': colors.house,
    '--curtain': colors.curtain,
    '--gilt': colors.gilt,
    '--spot': colors.spot,
    '--scenery': colors.scenery,
    '--paper': colors.paper,
    '--ink': ink ? '#2a1720' : '#f8f1e2',
    '--ink-soft': ink ? '#5b4450' : '#d8ccc0',
    '--accent': ink ? (luminance(colors.curtain) < 0.16 ? colors.curtain : '#7c1a24') : colors.gilt,
    '--rule': alpha(ink ? '#2a1720' : '#f8f1e2', 0.35),
    ...(geo && { '--lip': `${geo.lip.y + geo.lip.h}px` }),
  }
  const lamps = geo ? (geo.mode === 'phone' ? 7 : geo.opening.w > 700 ? 13 : 9) : 0

  const arrow = (dir) => {
    const next = dir === 1
    const off = next ? stop >= last : stop <= 0
    const right = next !== m.rtl
    const x = geo.mode === 'phone' ? 8 : Math.max(8, geo.outer.x + geo.col / 2 - 24)
    return (
      <button
        type="button"
        className={s.arrow}
        data-cue={next && stop === 0 ? '' : undefined}
        aria-label={next ? 'Next' : 'Back'}
        aria-disabled={off}
        onClick={() => !off && go(stop + dir)}
        style={{ top: geo.lip.y + geo.lip.h / 2 - 22, [right ? 'right' : 'left']: x }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={right ? 'M5 12h13M12 5l7 7-7 7' : 'M19 12H6M12 5l-7 7 7 7'} />
        </svg>
      </button>
    )
  }

  const sceneOf = (i) => {
    const set = sets[i]
    const current = i === here.act ? here.item : i > here.act ? 0 : set.items.length - 1
    const shown = m.acts[i].place === 'front' ? here.act : boards
    return (
      <Scene
        key={m.acts[i].key}
        act={m.acts[i]}
        set={set}
        geo={geo}
        state={i === shown ? 'on' : i < shown ? 'gone' : 'waiting'}
        current={i === here.act ? current : -1}
        shift={pan(set.world, set.items[current].x, geo.opening.w)}
        paint={paint}
        colors={colors}
        rank={i}
        first={firsts[i]}
        onPick={go}
        begin={i === 0 && last > 0 ? 'Begin' : ''}
        onBegin={(e) => {
          e.stopPropagation()
          go(1)
        }}
        onProgramme={(e) => {
          e.stopPropagation()
          lift(true)
        }}
      />
    )
  }

  return (
    <div ref={root} className={`${s.theatre} ${fonts}`} style={vars} dir={m.rtl ? 'rtl' : 'ltr'} data-live={ready || undefined}>
      <main className={s.show} data-calm={calm || undefined} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {geo && (
          <>
            <div className={s.opening} style={box(geo.opening)} dir="ltr">
              {scenes.map((i) => (
                <Cloth key={m.acts[i].key} act={m.acts[i]} geo={geo} on={i === boards} paint={paint} rank={i} />
              ))}
              <Painting
                className={s.floor}
                style={{ top: geo.opening.h * FLOOR }}
                w={geo.opening.w}
                h={geo.opening.h * (1 - FLOOR) + 2}
                seed="floor"
                draw={floor}
              />
              {scenes.map(sceneOf)}
              <canvas ref={curtainRef} className={s.curtain} style={{ width: geo.opening.w, height: drop }} aria-hidden="true" />
              {m.acts.map((a, i) => a.place === 'front' && sceneOf(i))}
            </div>
            <canvas ref={houseRef} className={s.building} aria-hidden="true" />
            <canvas ref={lightRef} className={s.light} aria-hidden="true" />

            {geo.mode !== 'phone' &&
              ['left', 'right'].map((side) => (
                <span key={side} className={s.number} aria-hidden="true" style={{ [side]: geo.outer.x + geo.col * 0.11, top: geo.opening.y + geo.opening.h * 0.47, width: geo.col * 0.62, height: geo.col * 0.76, fontSize: geo.col * 0.34 }}>
                  {act.numeral || (act.key === 'education' ? 'P' : '✦')}
                </span>
              ))}

            <div className={s.foots} aria-hidden="true" style={{ left: geo.opening.x, width: geo.opening.w, top: geo.lip.y }}>
              <i key={here.act} className={s.warmth} style={{ height: geo.opening.h * 0.42 }} />
              {Array.from({ length: lamps }, (_, i) => (
                <svg key={i} viewBox="0 0 40 26">
                  <path d="M2 24C2 8 10 1 20 1s18 7 18 23Z" />
                  <path d="M20 24V2M20 24L9 5M20 24L31 5M20 24L4 13M20 24l16-11" />
                </svg>
              ))}
            </div>

            <section className={s.board} data-mode={geo.mode} style={{ ...box(geo.board), fontSize: type }} aria-label="Surtitles">
              <div aria-live="polite" aria-atomic="true" key={`${stop} ${at}`} className={s.words}>
                <p className={s.head}>
                  <span dir="auto">{item.head}</span>
                </p>
                <p className={s.lines}>
                  {pages[at]?.map((l, i) => (
                    <span key={i} dir="auto">
                      {l}{' '}
                    </span>
                  ))}
                </p>
              </div>
              {pages.length > 1 && (
                <button type="button" onClick={more} aria-label={`More of this: part ${at + 1} of ${pages.length}`}>
                  <span>
                    {at + 1}/{pages.length}
                    <svg viewBox="0 0 20 20" aria-hidden="true">
                      <path d={at < pages.length - 1 ? 'M4 7l6 6 6-6' : 'M4 13l6-6 6 6'} />
                    </svg>
                  </span>
                </button>
              )}
            </section>

            {arrow(-1)}
            {arrow(1)}
          </>
        )}
        {open && <div className={s.scrim} onClick={() => lift(false)} />}
        <Programme
          m={m}
          hold={hold}
          act={here.act}
          size={fit(m.name, 272, 128, 46, 22, 0.5, 1)}
          tucked={Boolean(geo && geo.mode === 'desktop' && (hold === 'down' || (hold === 'held' && geo.short)))}
          onToggle={() => lift(!open)}
          onAct={(i) => {
            go(firsts[i])
            toggleRef.current?.focus({ preventScroll: true })
          }}
          innerRef={bookRef}
          toggleRef={toggleRef}
        />
      </main>
      <Printed m={m} />
    </div>
  )
}
