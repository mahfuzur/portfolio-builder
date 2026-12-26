import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { scenes } from './content'
import { fitSheet } from './fit'
import { at } from './fold'
import { fonts } from './fonts'
import { models } from './models'
import { drawSheet, makeFaces, readPrint } from './paper'
import { Creases, Entry, Overleaf, Reverse } from './Print'
import s from './origami.module.css'

const STEP = 350 // one fold
const OPENING = 4000 // the first crane, all eleven folds
const TURN = 460 // turning a sheet over
const TRAVEL = 1.25 // screens of scrolling from one model to the next
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const NAMES = { about: 'about', work: 'work', projects: 'projects', skills: 'skills', education: 'school', contact: 'contact' }

export default function Origami({ resume, settings }) {
  const site = useMemo(() => scenes(resume, settings), [resume, settings])
  const { colours, list, nav, line, rtl } = site
  const shapes = models(rtl)
  const last = (k) => shapes[list[k].model].stops.length - 1
  const startFlat = settings?.start === 'flat'

  const [live, setLive] = useState(false)
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState(() => list.map((_, k) => (startFlat ? last(k) : 0))) // how often each was unfolded
  const [over, setOver] = useState(null) // the entry whose reverse is showing
  const [cut, setCut] = useState(() => list.map(() => new Set()))
  const [calm, setCalm] = useState(false)

  const rootRef = useRef(null)
  const trackRef = useRef(null)
  const stageRef = useRef(null)
  const canvasRef = useRef(null)
  const sceneRefs = useRef([])
  const engine = useRef(null)
  const now = useRef({})
  now.current = { open, over, active, calm }

  // the page behind the design
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colours.ground
    return () => {
      document.body.style.background = before
    }
  }, [colours.ground])

  // go live once the letters are there: until then the sheets lie flat under each other, as without scripts
  useEffect(() => {
    let on = true
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => setCalm(still.matches)
    change()
    still.addEventListener('change', change)
    const wait = new Promise((r) => setTimeout(r, 2500))
    Promise.race([document.fonts.ready, wait]).then(() => on && setLive(true))
    return () => {
      on = false
      still.removeEventListener('change', change)
    }
  }, [])

  // ---- the paper: everything that moves ----
  useIsomorphicLayoutEffect(() => {
    if (!live) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const track = trackRef.current
    const stage = stageRef.current
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const n = list.length
    const shape = (k) => shapes[list[k].model]
    const folds = (k) => shape(k).states.length - 1
    const goal = (k) => shape(k).stops[now.current.open[k]]

    const e = {
      level: list.map((_, k) => goal(k)), // folds in each sheet now
      pos: 0, // which scene, with fractions on the way to the next
      scrolled: 0,
      jump: null,
      opening: !still && !startFlat,
      hold: 1100,
      peek: 0,
      hover: false,
      drag: null,
      turn: 0,
      faces: new Map(),
      raf: 0,
      then: 0,
    }
    if (e.opening) e.level[0] = 0
    engine.current = e

    let S = 0
    let dpr = 1
    let room = 1
    let unit = 1
    const measure = () => {
      const sheet = sceneRefs.current[0].querySelector('[data-sheet]')
      S = sheet.clientWidth
      dpr = Math.min(2, window.devicePixelRatio || 1)
      room = clamp((stage.clientWidth - 24) / S, 1, 1.22)
      unit = stage.clientHeight * TRAVEL
      const side = Math.round(S * 1.5 * dpr)
      if (canvas.width !== side) canvas.width = canvas.height = side
      e.faces.clear()
      setCut(sceneRefs.current.map((el) => {
        const all = new Set()
        el.querySelectorAll('[data-print]').forEach((p) => fitSheet(p).forEach((id) => all.add(id)))
        return all
      }))
    }

    const facesOf = (k, name) => {
      const key = `${k}${name ? 'n' : ''}`
      let f = e.faces.get(key)
      if (!f) {
        const node = sceneRefs.current[k].querySelector(name ? '[data-print="name"]' : '[data-print="main"]')
        f = makeFaces({ model: shape(k), colours, S, dpr, print: readPrint(node) })
      }
      // keep the last four used
      e.faces.delete(key)
      e.faces.set(key, f)
      if (e.faces.size > 4) e.faces.delete(e.faces.keys().next().value)
      return f
    }

    const paint = () => {
      const c = canvas.width / 2
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const put = (k, level, more = {}) => {
        const name = k === 0 && e.opening
        drawSheet(ctx, {
          model: shape(k), faces: facesOf(k, name), colour: list[k].colour, deep: list[k].deep, colours, level, size: S * dpr, cx: c, cy: c, room, dpr, ...more,
        })
      }
      const from = e.jump ? e.jump.from : Math.min(n - 1, Math.floor(e.pos + 1e-4))
      const to = e.jump ? e.jump.to : Math.min(n - 1, from + 1)
      const f = e.jump ? e.jump.f : e.pos - from
      const resting = f < 2e-3 || from === to
      const flat = resting && e.level[from] < 1e-3 && !e.turn
      sceneRefs.current.forEach((el, k) => {
        const here = resting && k === from
        const print = k === 0 && e.opening ? 'name' : 'main'
        el.dataset.flat = here && flat ? print : ''
        el.dataset.back = here && e.turn === 1 && now.current.over ? 'yes' : ''
        el.dataset.near = (f < 0.5 ? k === from && f < 0.16 : k === to && f > 0.84) && !(print === 'name' && e.level[0] < 8) ? 'yes' : ''
        el.dataset.folded = here && !flat && !e.turn ? 'yes' : ''
      })
      if (resting) {
        const peek = e.level[from] > 0.5 ? e.peek * 0.3 : 0
        put(from, Math.max(0, e.level[from] - peek), { print: flat ? 0 : 1, turn: e.turn })
        return
      }
      const x = clamp((f - 0.08) / 0.84)
      const [a, b] = [e.level[from], e.level[to]]
      const between = 1.4
      const y = x * (a + b + between)
      if (y <= a) put(from, a - y)
      else if (y < a + between) {
        const u = (y - a) / between
        put(from, 0, { print: clamp(1 - u * 2) })
        put(to, 0, { print: clamp(u * 2 - 1), fade: u * u * (3 - 2 * u) })
      } else put(to, y - a - between)
    }

    const tick = (t) => {
      const dt = Math.min(50, t - (e.then || t))
      e.then = t
      let busy = false
      const reach = (v, to, by) => {
        if (v === to) return v
        busy = true
        return Math.abs(to - v) <= by ? to : v + Math.sign(to - v) * by
      }

      // the scene follows the scroll, and comes to rest at the nearest model when the scrolling stops
      if (e.jump) {
        busy = true
        e.jump.t += dt / e.jump.time
        const p = clamp(e.jump.t)
        e.jump.f = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2
        if (e.jump.t >= 1) {
          e.pos = e.jump.to
          e.jump = null
        }
      } else {
        const raw = clamp((stage.getBoundingClientRect().top - track.getBoundingClientRect().top) / unit, 0, n - 1)
        const idle = t - e.scrolled > 200
        const to = still || idle ? Math.round(raw) : raw
        if (!idle && to !== Math.round(to)) busy = true
        if (still) e.pos = to
        else if (Math.abs(to - e.pos) > 1e-3) {
          busy = true
          const want = (to - e.pos) * (1 - Math.exp(-dt / (idle ? 150 : 90)))
          e.pos += Math.sign(want) * Math.max(Math.abs(want), 0.0008 * Math.min(dt, 20) / 16)
          if (Math.abs(to - e.pos) < 2e-3) e.pos = to
        } else e.pos = to
      }
      const here = e.jump ? (e.jump.f < 0.5 ? e.jump.from : e.jump.to) : Math.round(e.pos)
      if (here !== now.current.active) setActive(here)

      // folds
      for (let k = 0; k < n; k++) {
        if (e.drag && k === here) continue
        if (still) e.level[k] = goal(k)
        else if (k === 0 && e.opening) {
          if (e.hold > 0) {
            e.hold -= dt
            busy = true
          } else e.level[0] = reach(e.level[0], folds(0), (dt / OPENING) * folds(0))
          if (e.level[0] === folds(0)) {
            e.opening = false
            busy = true
          }
        } else e.level[k] = reach(e.level[k], goal(k), dt / (e.hurry || STEP))
      }
      if (!busy) e.hurry = 0
      e.peek = reach(e.peek, e.hover && !e.drag && !still ? 1 : 0, dt / 180)
      const turned = now.current.over && now.current.over.scene === here && e.level[here] < 1e-3 ? 1 : 0
      e.turn = still ? turned : reach(e.turn, turned, dt / TURN)
      if (now.current.over && Math.abs(e.pos - now.current.over.scene) > 0.02) setOver(null)

      paint()
      e.raf = busy || e.drag ? requestAnimationFrame(tick) : 0
      if (!e.raf) e.then = 0
    }
    e.wake = () => {
      if (!e.raf) e.raf = requestAnimationFrame(tick)
    }

    // straight to a scene, however far: the sheet opens and becomes that model
    e.go = (k) => {
      const from = e.jump ? e.jump.to : Math.round(e.pos)
      const top = window.scrollY + track.getBoundingClientRect().top + k * unit
      if (k !== from && !still) {
        const many = e.level[from] + e.level[k]
        e.jump = { from, to: k, t: 0, f: 0, time: clamp(300 + many * 110, 600, 1500) }
      }
      if (still) e.pos = k
      window.scrollTo({ top, behavior: 'instant' })
      e.wake()
    }

    const onScroll = () => {
      e.scrolled = performance.now()
      e.wake()
    }
    let width = 0
    const resize = new ResizeObserver(() => {
      const size = stage.clientWidth * 1e5 + stage.clientHeight
      if (size === width) return
      const first = !width
      width = size
      measure()
      if (!first) window.scrollTo({ top: window.scrollY + track.getBoundingClientRect().top + Math.round(e.pos) * unit, behavior: 'instant' })
      paint()
      e.wake()
    })
    measure()
    e.pos = clamp(Math.round(-track.getBoundingClientRect().top / unit), 0, n - 1)
    paint()
    resize.observe(stage)
    e.wake()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(e.raf)
      resize.disconnect()
      window.removeEventListener('scroll', onScroll)
      e.faces.clear()
      engine.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, site, calm])

  useEffect(() => engine.current?.wake(), [open, over, active])

  // ---- what a visitor can do ----
  const go = useCallback((k) => engine.current?.go(clamp(k, 0, list.length - 1)), [list.length])
  const set = useCallback((k, v) => setOpen((o) => o.map((x, i) => (i === k ? clamp(v, 0, last(k)) : x))), [site]) // eslint-disable-line react-hooks/exhaustive-deps
  const unfold = useCallback((k, by = 1) => {
    const e = engine.current
    if (!e || (k === 0 && e.opening)) return
    setOver(null)
    set(k, now.current.calm ? (by > 0 ? last(k) : 0) : now.current.open[k] + by)
  }, [set]) // eslint-disable-line react-hooks/exhaustive-deps
  const all = (k, flat) => {
    if (engine.current) engine.current.hurry = 150
    setOver(null)
    set(k, flat ? last(k) : 0)
  }

  useEffect(() => {
    if (!live) return
    const onKey = (ev) => {
      if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.defaultPrevented) return
      const k = now.current.active
      const el = ev.target instanceof Element ? ev.target : null
      if (el?.closest('input, textarea, select, [contenteditable]')) return
      if (ev.key === ' ') {
        if (now.current.over) {
          if (el?.closest('button, a, [data-scroll]')) return
          ev.preventDefault()
          return setOver(null)
        }
        if (ev.shiftKey) {
          ev.preventDefault()
          return unfold(k, -1)
        }
        if (el?.closest('button, a')) return
        ev.preventDefault()
        if (now.current.open[k] < last(k)) unfold(k)
        else go(k + 1)
      } else if (ev.key === 'PageDown' || ev.key === 'PageUp') {
        ev.preventDefault()
        go(k + (ev.key === 'PageDown' ? 1 : -1))
      } else if (ev.key === 'Home' || ev.key === 'End') {
        ev.preventDefault()
        go(ev.key === 'Home' ? 0 : list.length - 1)
      } else if (ev.key === 'Escape' && now.current.over) setOver(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [live, unfold, go, list.length]) // eslint-disable-line react-hooks/exhaustive-deps

  // focus that lands on something printed inside a folded or distant sheet brings it up, open
  const onFocus = (ev) => {
    if (!live) return
    const el = ev.target.closest('[data-scene]')
    if (!el) return
    const k = Number(el.dataset.scene)
    if (k !== now.current.active) go(k)
    if (ev.target.closest('[data-print]') && now.current.open[k] < last(k)) all(k, true)
  }

  // a flap can be pulled open by hand
  const onDown = (ev) => {
    const e = engine.current
    if (!e || e.opening || e.jump || ev.button || calm) return
    const k = now.current.active
    const model = shapes[list[k].model]
    const [a, b] = [model.stops[now.current.open[k]], model.stops[now.current.open[k] + 1]]
    if (b === undefined) return
    // the corner that travels farthest shows which way the flap opens
    const [A, B] = [model.states[a], model.states[a - 1]]
    const turn = A.view.rot
    let far = [0, 0]
    model.facets.forEach((f, i) => f.forEach((p) => {
      const [p1, p2] = [at(A.m[i], p), at(B.m[i], p)]
      const v = [p2[0] - p1[0], p2[1] - p1[1]]
      if (Math.hypot(...v) > Math.hypot(...far)) far = v
    }))
    const size = sceneRefs.current[k].querySelector('[data-sheet]').clientWidth * A.view.zoom
    const way = [(far[0] * Math.cos(turn) - far[1] * Math.sin(turn)) * size, (far[0] * Math.sin(turn) + far[1] * Math.cos(turn)) * size]
    e.pull = { x: ev.clientX, y: ev.clientY, a, b, k, way, l: Math.hypot(...way), id: ev.pointerId }
  }
  const onMove = (ev) => {
    const e = engine.current
    const d = e?.pull
    if (!d) return
    const v = [ev.clientX - d.x, ev.clientY - d.y]
    if (!e.drag) {
      if (Math.hypot(...v) < 9) return
      e.drag = d
      ev.currentTarget.setPointerCapture(d.id)
      e.wake()
    }
    // pulling another way still opens it, only with more effort
    const along = Math.max((v[0] * d.way[0] + v[1] * d.way[1]) / d.l, Math.hypot(...v) * 0.45)
    d.part = clamp(along / (d.l * 0.8))
    e.level[d.k] = d.a + (d.b - d.a) * d.part
    d.moved = true
  }
  const onUp = (ev) => {
    const e = engine.current
    const d = e?.pull
    if (!d) return
    e.pull = null
    if (!e.drag) return
    e.drag = null
    if (ev.type === 'pointerup' && d.part > 0.28) set(d.k, now.current.open[d.k] + 1)
    e.dragged = performance.now()
    e.wake()
  }
  const onPress = () => {
    if (performance.now() - (engine.current?.dragged || 0) < 80) return
    unfold(now.current.active)
  }
  const hover = (on) => (ev) => {
    const e = engine.current
    if (!e || ev.pointerType !== 'mouse') return
    e.hover = on
    e.wake()
  }

  // turning a sheet over and back takes the focus along
  const opener = useRef(null)
  const turnOver = (k, entry) => (ev) => {
    opener.current = ev.currentTarget
    setOver({ scene: k, entry })
  }
  const backRef = useRef(null)
  useEffect(() => {
    if (over) backRef.current?.focus({ preventScroll: true })
    else if (opener.current) {
      if (document.activeElement === document.body || !document.activeElement) opener.current.focus({ preventScroll: true })
      opener.current = null
    }
  }, [over])

  const vars = {
    '--ground': colours.ground, '--paper': colours.paper, '--ink': colours.ink,
    '--scenes': list.length, '--travel': TRAVEL,
  }
  const everyFlat = open.every((v, k) => v === last(k))
  const first = (key) => list.findIndex((x) => x.key === key)

  return (
    <div ref={rootRef} className={`${fonts} ${s.root}`} style={vars} data-live={live ? 'yes' : undefined} dir={rtl ? 'rtl' : 'ltr'} onFocus={onFocus}>
      <header className={s.bar}>
        {nav.length > 1 && (
          <nav aria-label="Sheets">
            <ul>
              {nav.map((key) => (
                <li key={key}>
                  <a
                    href={`#${key}`}
                    aria-current={list[active].key === key ? 'true' : undefined}
                    style={{ '--dye': list[first(key)].colour }}
                    onClick={(ev) => {
                      if (!live) return
                      ev.preventDefault()
                      go(first(key))
                    }}
                  >
                    {NAMES[key]}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {live && (
          <button type="button" className={s.every} onClick={() => {
            engine.current.hurry = 150
            setOver(null)
            setOpen(list.map((_, k) => (everyFlat ? 0 : last(k))))
          }}>
            {everyFlat ? 'Fold every sheet' : 'Open every sheet'}
          </button>
        )}
      </header>

      <main ref={trackRef} className={s.track}>
        <div ref={stageRef} className={s.stage}>
          {live && <canvas ref={canvasRef} className={s.canvas} aria-hidden="true" />}
          {list.map((scene, k) => {
            const Title = k ? 'h2' : 'h1'
            const head = k ? 'h3' : 'h2' // what is on the sheet, one level under its title
            const left = last(k) - open[k]
            const model = shapes[scene.model]
            const next = list[k + 1]
            const shown = over?.scene === k ? over.entry : null
            return (
              <section key={scene.id} id={scene.id} data-scene={k} ref={(el) => { sceneRefs.current[k] = el }} className={s.scene} aria-labelledby={`og-${scene.id}`} style={{ '--dye': scene.colour, '--deep': scene.deep }}>
                <div className={s.caption}>
                  <div className={s.words}>
                    <Title id={`og-${scene.id}`} className={k ? s.title : s.person} data-long={!k && scene.title.length > 24 ? 'yes' : undefined} dir="auto">{scene.title}</Title>
                    {scene.sub && <p className={s.sub} dir="auto">{scene.sub}{scene.count && `, ${scene.model} ${scene.count}`}</p>}
                  </div>
                  {live && (
                    <div className={s.acts} dir="ltr">
                      {shown ? (
                        <button type="button" ref={backRef} className={s.main} onClick={() => setOver(null)}>Turn it back</button>
                      ) : left > 0 ? (
                        <button type="button" className={s.main} onClick={() => unfold(k)}>
                          Unfold{!calm && <span className={s.left}>{left} {left === 1 ? 'step' : 'steps'} left</span>}
                        </button>
                      ) : (
                        <button type="button" className={s.main} onClick={() => all(k, false)}>Fold it again</button>
                      )}
                      {left > 0 && !calm && <button type="button" className={s.quiet} onClick={() => all(k, true)}>Open it flat</button>}
                      {left > 0 && calm && open[k] > 0 && <button type="button" className={s.quiet} onClick={() => all(k, false)}>Fold it again</button>}
                      {left === 0 && next && <button type="button" className={s.quiet} onClick={() => go(k + 1)}>Next: {next.nth > 1 ? `${next.model} ${next.nth}` : `the ${next.title.replace(/^The /, '')}`}</button>}
                    </div>
                  )}
                </div>

                <div className={s.sheet} data-sheet>
                  {!live && <Creases model={model} ink={colours.ink} />}
                  {k === 0 && (
                    <div className={s.print} data-print="name" aria-hidden="true">
                      <div className={s.nameplate} data-region data-max="0.112" data-min="22">
                        <p className={s.bigname} dir="auto" data-trim>{resume.basics.name}</p>
                        {line && <p className={s.line} dir="auto" data-trim>{line}</p>}
                      </div>
                    </div>
                  )}
                  <div className={s.print} data-print="main">
                    {scene.entries.map((entry) => (
                      <Entry key={entry.id} entry={entry} head={head} more={live && entry.back && (entry.more || cut[k]?.has(entry.id))} onTurn={turnOver(k, entry)} />
                    ))}
                  </div>
                  {live && (
                    <button type="button" className={s.hit} tabIndex={-1} aria-hidden="true" onClick={onPress} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onPointerEnter={hover(true)} onPointerLeave={hover(false)} />
                  )}
                  {shown && (
                    <Reverse back={shown.back} head={head} onBack={() => setOver(null)} />
                  )}
                </div>
                {!live && <Overleaf entries={scene.entries} head={head} />}
              </section>
            )
          })}
        </div>
      </main>
    </div>
  )
}
