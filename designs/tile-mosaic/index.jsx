import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { cssVars, glazes } from './glaze'
import { homeFor, openFor, wallFor } from './layout'
import { joined, model } from './model'
import { Letters, Panel } from './Panels'
import { PATTERNS } from './patterns'
import { Wall } from './wall'
import s from './tile-mosaic.module.css'

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const inside = (b, x, y) => b && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h
const middle = (b) => [b.x + b.w / 2, b.y + b.h / 2]

// Sets the name as large as its field allows: at most three lines, and no word cut in two unless it must be.
function fitName(h1, t, phone) {
  const top = t * (phone ? 0.78 : 0.9)
  const low = t * (phone ? 0.3 : 0.32)
  h1.style.overflowWrap = 'normal'
  for (let size = top; ; size *= 0.94) {
    h1.style.fontSize = `${size}px`
    const lines = Math.round(h1.offsetHeight / (size * 1.12))
    if ((h1.scrollWidth <= h1.clientWidth + 1 && lines <= 3) || size < low) break
  }
  h1.style.overflowWrap = ''
}

export default function TileMosaic({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const vars = useMemo(() => cssVars(settings), [settings])
  const colors = useMemo(() => glazes(settings), [settings])
  const keys = m.sections

  const [view, setView] = useState(null) // the window, once scripts and canvas are known to work
  const [geo, setGeo] = useState(null) // the wall for that window
  const [open, setOpen] = useState(null)
  const [more, setMore] = useState({}) // sections whose "earlier" tile was pressed
  const [story, setStory] = useState(0) // the project whose plaque is open
  const [cursor, setCursor] = useState(null) // the loose tile the keyboard is on

  const root = useRef(null)
  const wallEl = useRef(null)
  const header = useRef(null)
  const wall = useRef(null)
  const panels = useRef({})
  const feet = useRef({})
  const from = useRef(null) // where the next change starts, in tiles
  const wantFocus = useRef(null)
  const wantNext = useRef(false)
  const scene = useRef(null)
  const on = Boolean(view)

  // the wall itself
  useEffect(() => {
    if (!Wall.works()) return
    const w = new Wall(wallEl.current, colors)
    wall.current = w
    let size = null
    const look = () => {
      const next = { w: document.documentElement.clientWidth, h: window.innerHeight, inner: window.innerWidth }
      // a window still opening can report itself a few pixels wide
      if (next.w < 160 || next.h < 120) return
      // a phone's address bar sliding away, or a scrollbar appearing, is not a new window
      const touch = window.matchMedia('(pointer: coarse)').matches
      if (size && size.inner === next.inner && Math.abs(size.h - next.h) < (touch ? 140 : 1)) return
      size = next
      setView(next)
    }
    look()
    window.addEventListener('resize', look)
    // measured again when the lettering has arrived
    let live = true
    document.fonts?.ready.then(() => live && setView((v) => (v ? { ...v } : v)))
    const hash = decodeURIComponent(window.location.hash.slice(1))
    if (keys.includes(hash)) setOpen(hash)
    return () => {
      live = false
      window.removeEventListener('resize', look)
      w.end()
      wall.current = null
      scene.current = null
      setGeo(null)
    }
  }, [colors, keys])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.grout
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  // window -> size of a tile, the name's lettering, the medallions' places
  useBrowserLayoutEffect(() => {
    if (!view || !wall.current) return
    const g = wallFor(view.w, view.h)
    root.current.style.setProperty('--t', `${g.t}px`)
    root.current.style.setProperty('--home', g.home)
    root.current.style.setProperty('--field', g.field)
    root.current.dataset.kind = g.kind
    fitName(header.current.querySelector('h1'), g.t, g.kind === 'phone')
    header.current.style.height = 'auto'
    const need = Math.ceil((header.current.offsetHeight - 2) / g.t)
    setGeo({ g, home: homeFor(g, keys, need) })
  }, [view, keys])

  // which section, what is open in it -> every tile's pattern, and the field cleared for reading
  useBrowserLayoutEffect(() => {
    const w = wall.current
    if (!geo || !w) return
    const { g, home } = geo
    const { t } = g
    const r = root.current
    const put = (el, b, y0) => {
      el.style.left = `${g.x0 + b.x * t}px`
      el.style.top = `${y0 + b.y * t}px`
      el.style.width = `${b.w * t}px`
      el.style.height = `${b.h * t}px`
    }
    const y0 = home.y0
    put(header.current, home.field, y0)

    let height = Math.max(g.h, home.must)
    let field = home.field
    let bar = null
    const flat = [] // lettered tiles: [box, glaze]
    if (open) {
      const panel = panels.current[open]
      const foot = feet.current[open]
      bar = openFor(g, keys, open, home)
      foot.hidden = true
      const parts = [...panel.querySelectorAll('[data-snap]')].filter((el) => el.offsetParent)
      parts.forEach((el) => (el.style.minHeight = ''))
      const tall = parts.map((el) => el.offsetHeight)
      parts.forEach((el, i) => (el.style.minHeight = `${Math.max(1, Math.ceil((tall[i] - 2) / t)) * t}px`))
      panel.style.height = 'auto'
      let F = Math.max(6, Math.round(panel.offsetHeight / t))
      const long = (bar.y + F + 1) * t + y0 > g.h
      if (long) {
        // the way back is far above by now, so there is one at the foot too
        foot.hidden = false
        foot.style.minHeight = `${t}px`
        F = Math.max(6, Math.round(panel.offsetHeight / t))
      }
      if (g.kind === 'desktop' && F <= 7) bar.y += 1
      field = { x: bar.x, y: bar.y, w: bar.w, h: F }
      height = long ? (field.y + F + 2) * t + y0 : g.h
      put(panel, field, y0)
      const base = panel.getBoundingClientRect()
      for (const el of panel.querySelectorAll('[data-glaze]')) {
        if (!el.offsetParent) continue
        const b = el.getBoundingClientRect()
        flat.push([
          {
            x: field.x + Math.round((b.left - base.left) / t),
            y: field.y + Math.round((b.top - base.top) / t),
            w: Math.round(b.width / t),
            h: Math.round(b.height / t),
          },
          el.dataset.glaze,
        ])
      }
    }
    r.style.height = `${height}px`

    const first = !scene.current
    const fresh = w.size({ ...g, y0, rows: Math.ceil((height - y0) / t) })
    const same = scene.current?.open === open
    const cut = still() || (!first && fresh)
    const start = from.current || middle(home.field)
    const spot = open && home.at[open]
    const slots = open ? [...Object.values(bar.at)] : Object.values(home.at).map((b) => ({ x: b.x, y: b.y + b.h - 1, w: b.w, h: 1 }))
    const plain = { tile: [0, 'plain', 'plain'], loose: false }
    w.set(
      (x, y) => {
        if (inside(field, x, y)) {
          const f = flat.find(([b]) => inside(b, x, y))
          return f ? { tile: [0, f[1], f[1]], loose: false } : plain
        }
        if (slots.some((b) => inside(b, x, y))) return plain
        if (open) {
          if (inside(bar.name, x, y)) return { tile: [0, 'cobalt', 'cobalt'], loose: false }
          // counted from the section's own medallion, so its tiles stay as they are and the wall joins them
          return { tile: PATTERNS[open](x - spot.x, y - spot.y), loose: true }
        }
        const k = keys.find((id) => inside(home.at[id], x, y))
        if (k) return { tile: PATTERNS[k](x - home.at[k].x, y - home.at[k].y), loose: false }
        return { tile: PATTERNS.opening(x - home.field.x + 2, y - home.field.y), loose: true }
      },
      { from: start, cut, keep: same }
    )

    // lettering arrives with the last ring of tiles beneath it
    const wait = (b) => {
      if (cut) return 0
      const bottom = Math.min(b.y + b.h, (g.h - y0) / t)
      const far = Math.max(...[b.x, b.x + b.w].flatMap((x) => [b.y, bottom].map((y) => Math.hypot(x - start[0], y - start[1]))))
      return Math.min(1000, Math.round(far * 40 + 160))
    }
    if (!same || first) {
      r.style.setProperty('--wait', `${first && !open ? 0 : wait(field)}ms`)
      for (const el of r.querySelectorAll('[data-slot]')) {
        const k = el.dataset.slot
        const b = open ? (k === 'name' ? bar.name : bar.at[k]) : home.at[k]
        if (b) el.style.setProperty('--wait', `${wait(b)}ms`)
      }
    }
    scene.current = { open, field, bar }
    from.current = null
    setCursor(null)
  }, [geo, open, more, story, keys])

  // Opening, going back: from the tile that was pressed.
  const go = (key, el) => {
    if (key === open) return
    if (el && geo) from.current = tileOf(el)
    wantFocus.current = key || open
    window.scrollTo(0, 0)
    setStory(0)
    setMore({})
    setOpen(key)
    // kept in the address so a section can be linked to; replaced, so a frame's own history is left alone
    window.history.replaceState(window.history.state, '', key ? `#${key}` : window.location.pathname + window.location.search)
  }
  const tileOf = (el) => {
    const b = el.getBoundingClientRect()
    const o = root.current.getBoundingClientRect()
    const { g, home } = geo
    return [(b.left + b.width / 2 - o.left - g.x0) / g.t, (b.top + b.height / 2 - o.top - home.y0) / g.t]
  }

  useEffect(() => {
    const key = wantFocus.current
    if (!key) return
    wantFocus.current = null
    const el = open ? panels.current[open].querySelector('h2') : root.current.querySelector(`[data-slot="${key}"]`)
    el?.focus({ preventScroll: true })
  }, [open])

  // the "earlier" tile is gone once pressed: the keyboard goes on from the first entry it set
  useEffect(() => {
    if (!wantNext.current) return
    wantNext.current = false
    panels.current[open]?.querySelector('[data-next]')?.focus({ preventScroll: true })
  }, [more, open])

  const goRef = useRef(go)
  goRef.current = go
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      const name = root.current.querySelector('[data-slot="name"]')
      goRef.current(null, name)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // the tile under a pointer
  const at = (e) => {
    const o = root.current.getBoundingClientRect()
    const { g, home } = geo
    return [Math.floor((e.clientX - o.left - g.x0) / g.t), Math.floor((e.clientY - o.top - home.y0) / g.t)]
  }
  const onWall = (e) => {
    if (geo) wall.current?.turn(...at(e), still())
  }
  const onMove = (e) => {
    if (!geo || e.pointerType !== 'mouse') return
    const [x, y] = at(e)
    wall.current?.point(x, y)
    wallEl.current.style.cursor = wall.current?.hover ? 'pointer' : ''
  }

  // the same for the keyboard: arrows choose a loose tile, Enter or Space turns it
  const whole = (x, y) => {
    const { g, home } = geo
    return wall.current?.cell(x, y)?.loose && g.x0 + x * g.t > -g.t / 2 && g.x0 + (x + 0.5) * g.t < g.w && home.y0 + y * g.t > -g.t / 2
  }
  const findLoose = () => {
    const { rows, cols } = wall.current
    const f = scene.current.field
    for (let y = Math.max(0, f.y - 1); y < rows; y++) for (let x = 0; x < cols; x++) if (whole(x, y)) return { x, y }
    return null
  }
  const step = (dx, dy) => {
    const { rows, cols } = wall.current
    let { x, y } = cursor
    do {
      x += dx
      y += dy
    } while (x >= 0 && y >= 0 && x < cols && y < rows && !whole(x, y))
    if (x >= 0 && y >= 0 && x < cols && y < rows) setCursor({ x, y })
  }
  const onLoose = (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (!d) return
    e.preventDefault()
    if (cursor) step(...d)
    else setCursor(findLoose())
  }
  const looseRef = useRef(null)
  useEffect(() => {
    if (cursor) looseRef.current?.scrollIntoView({ block: 'nearest' })
  }, [cursor])

  const bar = geo && open ? openFor(geo.g, keys, open, geo.home) : null
  const slot = (key) => {
    if (!geo) return undefined
    const { g, home } = geo
    const b = open ? (key === 'name' ? bar.name : bar.at[key]) : home.at[key]
    if (!b) return undefined
    return { left: g.x0 + b.x * g.t, top: home.y0 + b.y * g.t, width: b.w * g.t, height: b.h * g.t }
  }
  // the first guess at the name's size, before anything can be measured
  const longest = Math.max(4, ...m.name.split(/[\s-]+/).map((w) => w.length))

  return (
    <div
      ref={root}
      className={`${s.root} ${fonts}`}
      style={{ ...vars, '--fit': Math.min(0.9, 8.6 / longest).toFixed(2) }}
      data-on={on || undefined}
      data-open={open || undefined}
    >
      <div ref={wallEl} className={s.wall} aria-hidden="true" onClick={onWall} onPointerMove={onMove} onPointerLeave={() => wall.current?.point(null)} />

      <header ref={header} className={s.name} data-solid>
        <h1 dir="auto" className={joined(m.name) ? s.joined : undefined}>
          {m.name}
        </h1>
        {m.line && <p dir="auto">{m.line}</p>}
      </header>

      {keys.length > 0 && (
        <nav className={s.nav} aria-label="Sections">
          {on && (
            <button type="button" className={`${s.slab} ${s.caption} ${s.home}`} data-slot="name" data-glaze="cobalt" hidden={!open} style={slot('name')} onClick={(e) => go(null, e.currentTarget)}>
              <span className={s.sr}>Back to the opening wall: </span>
              <span key={open || 'home'} className={s.label}>
                <Letters data-long={m.name.length > 24 || undefined}>{m.name}</Letters>
              </span>
            </button>
          )}
          {keys.map((k) => (
            <a
              key={k}
              href={`#${k}`}
              role={on ? 'button' : undefined}
              data-slot={k}
              className={`${s.medallion} ${s.caption}`}
              hidden={on && open === k}
              style={slot(k)}
              onClick={(e) => {
                if (!on || e.metaKey || e.ctrlKey || e.shiftKey) return
                e.preventDefault()
                go(k, e.currentTarget)
              }}
              onKeyDown={(e) => {
                if (e.key !== ' ' || !on) return
                e.preventDefault()
                go(k, e.currentTarget)
              }}
            >
              <span key={open || 'home'} className={`${s.slab} ${s.label}`}>
                <Letters>{m.labels[k]}</Letters>
              </span>
            </a>
          ))}
        </nav>
      )}

      <main>
        {keys.map((k) => (
          <section key={k} id={on ? undefined : k} ref={(el) => void (panels.current[k] = el)} className={s.panel} dir={m.rtl ? 'rtl' : undefined} aria-labelledby={`title-${k}`} data-shown={open === k || undefined} inert={on && open !== k}>
            <div className={s.title} data-snap>
              <Letters as="h2" id={`title-${k}`} tabIndex={-1}>
                {m.labels[k]}
              </Letters>
              {k === 'about' && m.role.length > 0 && (
                <p>
                  {m.role.map((x, i) => (
                    <span key={i} dir="auto">
                      {x}
                    </span>
                  ))}
                </p>
              )}
              {k === 'contact' && !keys.includes('about') && m.where && <p dir="auto">{m.where}</p>}
            </div>
            <Panel
              id={k}
              m={m}
              on={on}
              across={geo?.g.kind === 'phone' ? 3 : 4}
              more={more[k]}
              setMore={(e) => {
                from.current = tileOf(e.currentTarget)
                wantNext.current = true
                setMore({ [k]: true })
              }}
              story={story}
              setStory={(i, e) => {
                from.current = tileOf(e.currentTarget)
                setStory(i)
              }}
            />
            <button type="button" ref={(el) => void (feet.current[k] = el)} className={`${s.slab} ${s.foot}`} data-snap data-glaze="cobalt" onClick={(e) => go(null, e.currentTarget)}>
              <Letters>Back to the wall</Letters>
            </button>
          </section>
        ))}
      </main>

      {geo && (
        <button
          ref={looseRef}
          type="button"
          className={s.loose}
          aria-label="Loose tiles: arrow keys choose one, Enter turns it"
          style={cursor ? { left: geo.g.x0 + cursor.x * geo.g.t, top: geo.home.y0 + cursor.y * geo.g.t } : undefined}
          onFocus={() => setCursor((c) => c || findLoose())}
          onKeyDown={onLoose}
          onClick={() => cursor && wall.current?.turn(cursor.x, cursor.y, still())}
        />
      )}
    </div>
  )
}
