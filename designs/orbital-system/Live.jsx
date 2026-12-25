import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { About, Item, Links } from './Parts'
import { Sections } from './Plain'
import { createScene } from './scene'
import s from './orbital.module.css'

const useSafeLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

export default function Live({ model, families, onFail }) {
  const rootRef = useRef(null)
  const canvasRef = useRef(null)
  const scene = useRef(null)
  const stars = useRef({}) // the buttons, by body
  const strands = useRef([])
  const surfaceRef = useRef(null)
  const rowRef = useRef(null)
  const navRef = useRef(null)
  const overRef = useRef(null)
  const groundRef = useRef(null)
  const headRef = useRef(null)
  const wantFocus = useRef(false)
  const items = useRef({}) // which item was last looked at, by body
  const box = useRef({ hy: 400, wide: true, land: 1000 })
  const stageRef = useRef(0)
  const [size, setSize] = useState({ hy: 400, title: 60, wide: true, land: 1000 })
  const [at, setAt] = useState({ stage: 0, aim: null, surface: null })
  const [item, setItem] = useState(0)
  const [paused, setPaused] = useState(false)
  const [still, setStill] = useState(false)
  const [used, setUsed] = useState(false)

  const targets = model.hasAbout ? [model.star, ...model.bodies] : model.bodies
  const body = targets.find((b) => b.id === at.surface)
  const aimed = targets.find((b) => b.id === at.aim)

  useEffect(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)')
    const read = () => setStill(q.matches)
    read()
    q.addEventListener('change', read)
    return () => q.removeEventListener('change', read)
  }, [])

  // ---- the scene, and what it moves in the page
  useEffect(() => {
    const root = rootRef.current
    const hooks = {
      itemOf: (id) => items.current[id] || 0,
      metrics(m) {
        box.current = m
        setSize(m)
      },
      state(next) {
        stageRef.current = next.stage
        setAt(next)
        if (next.surface) setItem(items.current[next.surface] || 0)
      },
      // where the row above the horizon has its places. The row follows the curve of the ground.
      slots() {
        const row = rowRef.current
        const over = overRef.current
        if (!row && !over) return null
        const { hy, land } = box.current
        const from = root.getBoundingClientRect()
        const out = { items: [], over: null }
        if (row) {
          const r = row.getBoundingClientRect()
          const x0 = r.left - from.left - row.scrollLeft
          const y0 = r.top - from.top
          const mid = root.clientWidth / 2
          for (const el of row.querySelectorAll('button')) {
            const spot = el.firstElementChild
            const x = x0 + el.offsetLeft + spot.offsetLeft + spot.offsetWidth / 2
            const y = y0 + el.offsetTop + spot.offsetTop + spot.offsetHeight / 2
            const R = land + hy - y
            const dx = Math.min(Math.abs(x - mid), R * 0.9)
            const drop = R - Math.sqrt(R * R - dx * dx)
            el.style.transform = `translateY(${drop.toFixed(1)}px)${row.dataset.kind === 'ringed' ? ` rotate(${Math.asin((x - mid) / R).toFixed(4)}rad)` : ''}`
            out.items.push({ x, y: y + drop, w: spot.offsetWidth, h: spot.offsetHeight, r: Math.min(spot.offsetWidth, spot.offsetHeight) / 2 })
          }
        }
        if (over?.offsetWidth) {
          const r = over.getBoundingClientRect()
          out.over = { x: r.left - from.left + r.width / 2, y: r.top - from.top + r.height / 2, r: r.width / 2 }
        }
        return out
      },
      frame({ places, d, e2, tails }) {
        const { wide, w, h } = box.current
        if (wide && d < 0.6)
          for (const [id, el] of Object.entries(stars.current)) {
            const p = places[id]
            if (!el || !p) continue
            const r = Math.max(22, Math.min(p.r + 7, 90))
            const x = Math.min(w - r, Math.max(r, p.x))
            const y = Math.min(h - r, Math.max(r, p.y))
            el.style.setProperty('--at', `translate(${(x - r).toFixed(1)}px, ${(y - r).toFixed(1)}px)`)
            el.style.setProperty('--d', `${(r * 2).toFixed(1)}px`)
          }
        const lines = []
        strands.current.forEach((el, i) => {
          if (!el) return
          const q = tails?.list[i]
          const show = q ? tails.show : 0
          el.style.opacity = show
          el.style.visibility = show > 0.05 ? 'visible' : 'hidden'
          if (!q) return
          const long = el.offsetWidth
          const x = Math.min(w - long - 6, Math.max(6, q.left ? q.x - long - 4 : q.x + 4))
          lines.push({ el, x, y: Math.min(h - 24, Math.max(4, q.y - el.offsetHeight / 2)), long })
        })
        // no name on top of another
        lines.sort((a, b) => a.y - b.y)
        lines.forEach((l, i) => {
          for (const o of lines.slice(0, i)) if (l.x < o.x + o.long + 4 && o.x < l.x + l.long + 4) l.y = Math.max(l.y, o.y + 17)
          l.el.style.transform = `translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px)`
        })
        if (surfaceRef.current) {
          const v = Math.min(1, Math.max(0, (e2 - 0.72) / 0.26))
          surfaceRef.current.style.opacity = v
          // it can take the focus from the moment it counts as landed
          surfaceRef.current.style.visibility = v > 0.02 || d > 1.55 ? 'visible' : 'hidden'
        }
      },
    }
    const sc = createScene({ canvas: canvasRef.current, root, model, families, still, hooks })
    if (!sc) return onFail()
    scene.current = sc

    const named = () => {
      const [id, n] = decodeURIComponent(window.location.hash.slice(1)).split('/')
      if (!targets.some((b) => b.id === id)) return null
      const i = Math.max(0, (parseInt(n, 10) || 1) - 1)
      const count = targets.find((b) => b.id === id).items?.length || 1
      return [id, Math.min(i, count - 1)]
    }
    let live = true
    const begin = () => {
      if (!live) return
      sc.type()
      const to = named()
      if (to) {
        items.current[to[0]] = to[1]
        sc.start(...to)
      }
    }
    const fonts = Promise.all([document.fonts.load(`600 30px ${families.label}`, model.name), document.fonts.load(`400 16px ${families.text}`, model.sentence || 'a'), document.fonts.load(`400 12px ${families.mono}`, '0')])
    let begun = false
    const once = () => {
      if (begun) return live && sc.type()
      begun = true
      begin()
    }
    fonts.then(once, once)
    const late = setTimeout(once, 1500)

    const onHash = () => {
      const to = named()
      if (!to) return
      items.current[to[0]] = to[1]
      sc.go(to[0], 2, to[1])
    }
    window.addEventListener('hashchange', onHash)
    const ro = new ResizeObserver(() => sc.resize())
    ro.observe(root)
    let on = true
    const see = () => sc.see(on && !document.hidden)
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting
      see()
    })
    io.observe(root)
    document.addEventListener('visibilitychange', see)
    return () => {
      live = false
      clearTimeout(late)
      window.removeEventListener('hashchange', onHash)
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', see)
      sc.stop()
      scene.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, still])

  useEffect(() => scene.current?.pause(paused), [paused, still])

  const travel = useCallback((id, depth, i, byKey) => {
    setUsed(true)
    wantFocus.current = Boolean(byKey) && depth === 2
    if (i !== undefined) {
      items.current[id] = i
      setItem(i)
    }
    scene.current?.go(id, depth, i)
  }, [])

  const leave = useCallback(() => {
    const sc = scene.current
    if (!sc?.aim) return
    const id = sc.aim
    if (surfaceRef.current?.contains(document.activeElement)) stars.current[id]?.focus({ preventScroll: true })
    if (sc.goal > 1.5) sc.go(id, 1)
    else sc.out()
  }, [])

  // ---- wheel, pinch, drag and tap
  useEffect(() => {
    const root = rootRef.current
    let idle = 0
    let scrolled = 0
    const settle = () => {
      clearTimeout(idle)
      idle = setTimeout(() => scene.current?.settle(), 230)
    }
    const point = (e) => {
      const r = root.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    // with reduced motion a turn of the wheel is one whole depth
    let sum = 0
    let block = 0
    const push = (by, p) => {
      const sc = scene.current
      if (!sc) return
      setUsed(true)
      if (!still) {
        sc.push(by, p)
        return settle()
      }
      const now = performance.now()
      if (now < block) return
      sum += by
      if (Math.abs(sum) < 0.25) return
      block = now + 700
      const way = Math.sign(sum)
      sum = 0
      sc.zoom(way, sc.nearest(p))
    }

    const onWheel = (e) => {
      const unit = e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? 400 : 1
      const dy = e.deltaY * unit
      const now = performance.now()
      if (!e.ctrlKey) {
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
        const pane = e.target.closest?.('[data-scroll]')
        if (pane && stageRef.current === 2) {
          const more = dy > 0 ? pane.scrollHeight - pane.clientHeight - pane.scrollTop > 1 : pane.scrollTop > 0
          if (more) {
            scrolled = now
            return
          }
          // the end of a scroll through the text is not yet the wish to leave
          if (now - scrolled < 400) {
            scrolled = now
            return e.preventDefault()
          }
        }
      }
      e.preventDefault()
      push(e.ctrlKey ? -dy * 0.014 : Math.max(-130, Math.min(130, dy)) * 0.0028, point(e))
    }

    const down = new Map()
    let moved = 0
    let apart = 0
    let lastTap = { t: 0, x: 0, y: 0 }
    const gap = () => {
      const [a, b] = [...down.values()]
      return Math.hypot(a.x - b.x, a.y - b.y)
    }
    const onDown = (e) => {
      if (e.pointerType === 'mouse' && e.button) return
      down.set(e.pointerId, { ...point(e), sky: e.target === canvasRef.current })
      if (down.size === 1) moved = 0
      if (down.size === 2) {
        apart = gap()
        moved = 99
      }
    }
    const onMove = (e) => {
      const p = point(e)
      const q = down.get(e.pointerId)
      const sc = scene.current
      if (!sc) return
      if (!q) {
        if (e.pointerType !== 'mouse') return
        const sky = e.target === canvasRef.current
        const id = sky || e.target.closest?.('[data-body]') ? sc.nearest(p, 14) : null
        sc.hover(sc.depth < 0.3 ? id : null)
        canvasRef.current.style.cursor = (sc.depth < 1.4 && id) || (sc.depth > 0.6 && sc.depth < 1.4 && sc.spot(p) !== null) ? 'pointer' : ''
        return
      }
      const before = { x: q.x, y: q.y }
      q.x = p.x
      q.y = p.y
      if (down.size === 2) {
        const now = gap()
        if (apart > 0 && now > 0) push(Math.log2(now / apart) * 1.05, midpoint())
        apart = now
        return
      }
      moved += Math.hypot(p.x - before.x, p.y - before.y)
      if (e.pointerType !== 'mouse' && q.sky && moved > 9) push((before.y - p.y) * 0.0045, p)
    }
    const midpoint = () => {
      const [a, b] = [...down.values()]
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    }
    const onUp = (e) => {
      const q = down.get(e.pointerId)
      down.delete(e.pointerId)
      if (e.type === 'pointercancel' || !q?.sky || moved > 9) return
      tap(point(e))
    }
    const tap = (p) => {
      const sc = scene.current
      if (!sc) return
      const now = performance.now()
      const twice = now - lastTap.t < 340 && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 30
      lastTap = { t: now, ...p }
      if (sc.goal < 0.5) {
        const hit = sc.nearest(p, 24)
        if (hit) {
          if (hit === 'skills') sc.pickRock(p)
          return travel(hit, 1)
        }
        if (twice) travel(sc.nearest(p), 1)
        return
      }
      if (sc.goal > 1.5) return
      const spot = sc.spot(p)
      if (spot !== null) return travel(sc.aim, 2, spot)
      const hit = sc.nearest(p, 12)
      if (hit) return travel(hit, hit === sc.aim ? 2 : 1)
      if (twice) travel(sc.aim, 2)
    }

    root.addEventListener('wheel', onWheel, { passive: false })
    root.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      clearTimeout(idle)
      root.removeEventListener('wheel', onWheel)
      root.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [still, travel])

  // ---- keys
  useEffect(() => {
    const onKey = (e) => {
      const sc = scene.current
      if (!sc || e.metaKey || e.ctrlKey || e.altKey) return
      const on = document.activeElement?.dataset?.body
      if (e.key === 'Escape') leave()
      else if (e.key === '+' || e.key === '=') {
        setUsed(true)
        sc.zoom(1, on)
      } else if (e.key === '-' || e.key === '_') sc.zoom(-1)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [leave])

  // a landing made by key goes on with reading
  useEffect(() => {
    if (at.stage === 2 && at.surface && wantFocus.current) {
      wantFocus.current = false
      headRef.current?.focus({ preventScroll: true })
    }
  }, [at])

  useSafeLayout(() => {
    if (groundRef.current) groundRef.current.scrollTop = 0
    const row = rowRef.current
    const el = row?.querySelectorAll('button')[item]
    if (el && row.scrollWidth > row.clientWidth) row.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - row.clientWidth / 2, behavior: still ? 'auto' : 'smooth' })
    scene.current?.redraw()
  }, [item, at.surface])

  // the chip of the body in view is kept in sight
  useEffect(() => {
    const el = stars.current[at.aim]
    const list = navRef.current
    if (el && list && list.scrollWidth > list.clientWidth) list.scrollTo({ left: el.parentElement.offsetLeft + el.offsetWidth / 2 - list.clientWidth / 2, behavior: still ? 'auto' : 'smooth' })
  }, [at.aim, still])

  const choose = (i) => {
    items.current[at.surface] = i
    setItem(i)
    scene.current?.item(i)
  }

  const landed = at.stage === 2 && at.surface
  const things = body?.items || []
  const now = things[Math.min(item, things.length - 1)]
  // one moon needs no row to choose from
  const row = things.length > 1 || (things.length === 1 && (body.kind === 'crater' || body.kind === 'ringed'))
  const over = body && (body.kind === 'planet' || body.kind === 'belt')
  const strandTag = size.wide ? 'a' : 'span'
  const Strand = strandTag
  const comet = model.bodies.find((b) => b.kind === 'comet')

  return (
    <div
      ref={rootRef}
      className={s.live}
      data-stage={at.stage}
      data-wide={size.wide || undefined}
      style={{ '--hy': `${size.hy}px`, '--title': `${size.title}px`, '--ground': body?.color, '--ink': body?.ink }}
    >
      <canvas ref={canvasRef} className={s.canvas} aria-hidden="true" />

      <nav className={s.nav} aria-label="Bodies in this system, from the star outward">
        <ul ref={navRef}>
          {targets.map((b) => (
            <li key={b.id}>
              <button
                type="button"
                ref={(el) => {
                  stars.current[b.id] = el
                }}
                data-body={b.id}
                aria-current={at.aim === b.id ? 'true' : undefined}
                onClick={(e) => {
                  // a key or a screen reader lands at once; a pointer aims first
                  if (e.detail === 0) return travel(b.id, 2, undefined, true)
                  travel(b.id, at.aim === b.id || at.stage === 2 ? 2 : 1)
                }}
              >
                <i style={{ background: b.color }} data-kind={b.kind} />
                <span>{b.short || b.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {comet && (
        <div className={s.strands} aria-hidden="true">
          {comet.links.slice(0, 6).map((l, i) => (
            <Strand
              key={`${strandTag}${i}`}
              ref={(el) => {
                strands.current[i] = el
              }}
              {...(size.wide ? { href: l.href, tabIndex: -1 } : {})}
            >
              {l.title}
            </Strand>
          ))}
        </div>
      )}

      {at.stage === 0 && (
        <p className={s.hint} data-used={used || undefined}>
          {size.wide ? 'Scroll to fall toward a body, or press one to aim at it. The more is written about a part, the larger its planet.' : 'Tap a body to aim at it, and again to land.'}
        </p>
      )}

      {at.stage === 1 && aimed && (
        <div className={s.caption} key={aimed.id}>
          <p>
            <b>{aimed.label}</b>
            <span>{aimed.note}</span>
          </p>
          <button type="button" className={s.solid} onClick={(e) => travel(aimed.id, 2, undefined, e.detail === 0)}>
            Land
          </button>
          <button type="button" className={s.line} onClick={leave}>
            Whole system
          </button>
        </div>
      )}

      <div className={s.controls} role="group" aria-label="View">
        <button type="button" aria-label="Zoom in" disabled={at.stage === 2} onClick={() => (setUsed(true), scene.current?.zoom(1))}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 4v12M4 10h12" />
          </svg>
        </button>
        <button type="button" aria-label="Zoom out" disabled={at.stage === 0} onClick={() => scene.current?.zoom(-1)}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 10h12" />
          </svg>
        </button>
        {!still && model.pace > 0 && (
          <button type="button" aria-label="Hold the orbits still" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              {paused ? <path d="M7 4.5v11l8.5-5.5z" /> : <path d="M7 4.5v11M13 4.5v11" />}
            </svg>
          </button>
        )}
      </div>

      {body && (
        <section ref={surfaceRef} key={body.id} className={s.surface} data-kind={body.kind} inert={!landed} aria-labelledby="os-landed" style={{ opacity: 0 }}>
          {body.kind === 'star' ? (
            <div className={s.disc} data-scroll ref={groundRef}>
              <div>
                <h2 id="os-landed" ref={headRef} tabIndex={-1} dir="auto">
                  {model.name}
                </h2>
                <About model={model} />
              </div>
            </div>
          ) : (
            <>
              <h2 id="os-landed" ref={headRef} tabIndex={-1} className={s.unseen}>
                {body.label}
              </h2>
              {over && <div ref={overRef} className={s.over} aria-hidden="true" />}
              {row && (
                <ul ref={rowRef} className={s.row} data-kind={body.kind} data-many={things.length > 5 || undefined} style={{ '--n': things.length }} onScroll={() => scene.current?.redraw()}>
                  {things.map((it, i) => (
                    <li key={i}>
                      <button type="button" aria-pressed={i === item} aria-label={it.rest ? it.name : undefined} onClick={() => choose(i)}>
                        {body.kind === 'ringed' ? (
                          <span className={s.seg}>
                            <b dir="auto">{it.name}</b>
                            {it.when && <small>{it.when}</small>}
                          </span>
                        ) : (
                          <>
                            <span className={s.spot} />
                            <b dir="auto">{it.rest ? it.title : it.name}</b>
                            {it.when && <small>{it.when}</small>}
                          </>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className={s.ground} data-scroll ref={groundRef} aria-live="polite">
                <div key={item}>
                  {body.links ? <Links links={body.links} /> : now?.rest ? now.rest.map((it, i) => <Item key={i} item={it} whole />) : now && <Item item={now} />}
                </div>
              </div>
            </>
          )}
          <button type="button" className={s.lift} onClick={leave}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M10 16V4M5 9l5-5 5 5" />
            </svg>
            Lift off
          </button>
        </section>
      )}

      <div className={s.unseen}>
        <h1>{model.name}</h1>
        {model.sentence && <p>{model.sentence}</p>}
        <Sections model={model} quiet skip={landed ? at.surface : null} />
      </div>
    </div>
  )
}
