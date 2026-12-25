import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Albert_Sans, Bricolage_Grotesque } from 'next/font/google'
import { Content, Mark, Under } from './contents'
import { fit } from './fit'
import { model } from './model'
import { fill, place, rowsOf, valid } from './pack'
import s from './bento.module.css'

const display = Bricolage_Grotesque({ subsets: ['latin', 'latin-ext'], variable: '--font-bento-display' })
const text = Albert_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-bento-text' })

const GAP = 16
const COLS = [
  [4, '(min-width: 1024px)'],
  [3, '(min-width: 640px)'],
]
const SIZES = [
  [1, 1],
  [2, 1],
  [1, 2],
  [2, 2],
]
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const shapeOf = (t) => (t.w * t.h === 1 ? 'small' : t.h === 1 ? 'wide' : t.w === 1 ? 'tall' : 'large')

// the numbers a tile stands on, for one count of columns, as custom properties
const slot = (t, cols) => ({ [`--x${cols}`]: t.x, [`--y${cols}`]: t.y, [`--w${cols}`]: t.w, [`--h${cols}`]: t.h })

const Name = ({ m }) => (
  <h1 className={s.name} data-one={m.name.whole <= 8 || undefined} data-loose={m.name.loose} style={{ '--em': m.name.em, '--whole': m.name.whole }}>
    {m.name.lines.map((l, i) => (
      <span key={i}>{i < m.name.lines.length - 1 && !l.endsWith('-') ? `${l} ` : l}</span>
    ))}
  </h1>
)

const Tile = memo(function Tile({ tile, m, shape, vars, state, rank, index, act, height }) {
  const inner = useRef(null)
  const head = useRef(null)
  const body = useRef(null)
  const was = useRef(null)
  const open = shape === 'open'
  const small = shape === 'small'

  useLayoutEffect(() => {
    const el = inner.current
    const measure = () => {
      el.dataset.more = tile.more && !small && !open ? '1' : ''
      if (open) return act.height(tile.id, el.offsetHeight)
      if (fit(body.current) && !small && !el.dataset.more && tile.deep) {
        el.dataset.more = '1'
        fit(body.current)
      }
    }
    measure()

    // the title glides from where it was, and what is new unfolds from under it
    const h = head.current
    const at = { shape, x: h.offsetLeft, y: h.offsetTop }
    if (was.current && was.current.shape !== shape && act.lively() && !calm()) {
      const dx = m.dir === 'rtl' ? 0 : was.current.x - at.x
      const from = `${dx}px ${was.current.y - at.y}px`
      h.animate([{ translate: from }, { translate: '0 0' }], { duration: 280, easing: 'cubic-bezier(.3,0,.1,1)' })
      ;[...body.current.children].slice(0, 12).forEach((c, i) =>
        c.animate([{ opacity: 0, translate: '0 -14px' }, { opacity: 1, translate: '0 0' }], { duration: 260, delay: 90 + i * 35, fill: 'backwards', easing: 'ease-out' })
      )
    }
    was.current = at

    const watch = new ResizeObserver(measure)
    watch.observe(el)
    let on = true
    document.fonts?.ready.then(() => on && measure())
    return () => {
      on = false
      watch.disconnect()
    }
  }, [tile, shape, open, small, act, m])

  const label = tile.title
  const style = { ...vars, '--rank': rank, '--i': index }
  if (open && height) style['--open'] = `${height}px`
  return (
    <article className={s.tile} data-id={tile.id} data-kind={tile.kind} data-tone={tile.tone} data-shape={shape} data-state={state} data-deep={tile.deep || undefined} data-long={(tile.kind === 'about' && m.long) || undefined} style={style}>
      <div ref={inner} className={s.inner}>
        <Mark tile={tile} m={m} />
        <div ref={head} className={s.head}>
          {tile.kind === 'about' ? (
            <Name m={m} />
          ) : (
            <h2 data-long={[...tile.title].length > 34 || undefined}>
              {small && tile.deep && tile.kind !== 'contact' ? (
                <button type="button" aria-expanded="false" onClick={() => act.open(tile.id)}>
                  {tile.title}
                </button>
              ) : (
                tile.title
              )}
            </h2>
          )}
          <p className={s.sub}>
            <Under tile={tile} shape={shape} />
          </p>
        </div>
        <div ref={body} className={s.body}>
          <Content key={shape} tile={tile} m={m} shape={shape} onOpen={() => act.open(tile.id)} />
        </div>
        <button type="button" data-tool className={s.more} aria-expanded="false" aria-label={`More about ${label}`} onClick={() => act.open(tile.id)}>
          {tile.kind === 'work' && tile.jobs.length > 6 ? 'All roles' : 'More'}
        </button>
      </div>
      {/* without scripts nothing can be opened, so everything is written out */}
      <noscript>
        <div className={`${s.body} ${s.written}`}>
          <Content tile={tile} m={m} shape="open" />
        </div>
      </noscript>
      {open ? (
        <button type="button" data-tool className={s.close} aria-label={`Close ${label}`} aria-expanded="true" onClick={() => act.close()}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      ) : (
        <>
          <button
            type="button"
            data-tool="grip"
            className={s.grip}
            aria-label={`Move ${label}`}
            aria-pressed={state === 'held'}
            aria-describedby="bento-keys"
            onClick={() => act.lift(tile.id)}
            onBlur={(e) => act.blur(e)}
          >
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
            </svg>
          </button>
          <button type="button" data-tool="size" className={s.size} aria-label={`Resize ${label}`} aria-describedby="bento-keys" onClick={() => act.step(tile.id)}>
            <svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              <path d="M34 16A18 18 0 0 1 16 34" />
            </svg>
          </button>
        </>
      )}
    </article>
  )
})

export default function BentoGrid({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const [cols, setCols] = useState(4)
  const [layouts, setLayouts] = useState(m.layouts)
  const [kept, setKept] = useState(null) // the tile last touched: it is never stretched to close a gap
  const [held, setHeld] = useState(null) // { id, tiles, by: 'pointer' | 'key' }
  const [opened, setOpened] = useState(null) // { id, height }
  const [said, setSaid] = useState('')
  const root = useRef(null)
  const tray = useRef(null)
  const probe = useRef(null)
  const pill = useRef(null)

  const base = held ? held.tiles : layouts[cols]
  const unit = useCallback(() => {
    const r = probe.current.getBoundingClientRect()
    return { x: r.width + GAP, y: r.height + GAP }
  }, [])

  // where every tile is drawn now
  const view = useMemo(() => {
    if (!opened) return { tiles: fill(base, cols, held?.id || kept), shift: 0, end: Infinity }
    const step = opened.step || 220
    const h = Math.max(1, Math.ceil(((opened.height || 200) + GAP) / step))
    const own = base.find((t) => t.id === opened.id)
    const tiles = fill(place(base, opened.id, { x: 0, y: own.y, w: cols, h }, cols), cols, opened.id)
    const top = tiles.find((t) => t.id === opened.id).y
    return { tiles, shift: opened.height ? h * step - GAP - opened.height : 0, end: top + h }
  }, [base, cols, opened, held, kept])

  // everything the listeners need, always current
  const now = useRef({})
  useLayoutEffect(() => {
    now.current = { cols, layouts, held, opened, kept, base }
  })

  const say = useCallback(
    (id, what, tiles) => {
      const t = tiles?.find((o) => o.id === id)
      const title = m.tiles.find((o) => o.id === id).title
      setSaid(`${title} ${what}${t ? `: row ${t.y + 1}, column ${t.x + 1}, ${t.w} wide and ${t.h} high` : ''}.`)
    },
    [m]
  )

  const act = useMemo(() => {
    const live = () => tray.current.setAttribute('data-live', '')
    const keep = (id, tiles) => {
      const { layouts, cols } = now.current
      const next = { ...layouts, [cols]: tiles }
      setLayouts(next)
      setKept(id)
      try {
        localStorage.setItem(m.key, JSON.stringify({ kept: id, layouts: next }))
      } catch {
        // private windows may refuse; the tray then lasts as long as the page
      }
    }
    const focusIn = (id, what) =>
      requestAnimationFrame(() => {
        const el = tray.current?.querySelector(`[data-id="${id}"]`)
        const to = [...(el?.querySelectorAll(what) || [])].find((b) => b.offsetParent)
        to?.focus({ preventScroll: true })
      })
    const show = (id) =>
      setTimeout(() => {
        const r = tray.current?.querySelector(`[data-id="${id}"]`)?.getBoundingClientRect()
        if (!r) return
        const by = r.top < 12 ? r.top - 12 : r.bottom > window.innerHeight - 12 ? Math.min(r.top - 12, r.bottom - window.innerHeight + 12) : 0
        if (by) window.scrollBy({ top: by, behavior: calm() ? 'auto' : 'smooth' })
      }, 280)

    const api = {
      live,
      lively: () => tray.current?.hasAttribute('data-live'),
      height(id, height) {
        const step = unit().y
        setOpened((o) => (o && o.id === id && (o.height !== height || o.step !== step) ? { ...o, height, step } : o))
      },
      open(id) {
        const tile = m.tiles.find((t) => t.id === id)
        if (!tile.deep || now.current.held) return
        live()
        setOpened({ id })
        say(id, 'opened')
        focusIn(id, 'button')
        show(id)
      },
      close() {
        const id = now.current.opened?.id
        if (!id) return
        live()
        setOpened(null)
        say(id, 'closed')
        focusIn(id, 'button')
        show(id)
      },
      // lift with the button or a key; the same again puts the tile down
      lift(id) {
        const { held, base, opened } = now.current
        if (held) return api.drop()
        live()
        if (opened) setOpened(null)
        setHeld({ id, tiles: base, by: 'key' })
        say(id, 'lifted. Arrow keys move it, Space puts it down, Escape cancels. It is at', base)
      },
      to(x, y) {
        const { held, cols, layouts } = now.current
        const tiles = place(layouts[cols], held.id, { x, y }, cols)
        const a = tiles.find((t) => t.id === held.id)
        const b = held.tiles.find((t) => t.id === held.id)
        if (a.x === b.x && a.y === b.y) return false
        live()
        setHeld({ ...held, tiles })
        if (held.by === 'key') say(held.id, 'moved', tiles)
        return true
      },
      drop() {
        const { held } = now.current
        if (!held) return
        keep(held.id, held.tiles)
        setHeld(null)
        say(held.id, 'put down', held.tiles)
        if (held.by === 'key') show(held.id)
      },
      cancel() {
        const { held } = now.current
        if (!held) return
        setHeld(null)
        say(held.id, 'back where it was')
      },
      blur(e) {
        const { held } = now.current
        if (held?.by === 'key' && e.relatedTarget && !pill.current?.contains(e.relatedTarget)) api.drop()
      },
      sizes: (id) => (id === 'about' && m.long ? SIZES.filter(([w]) => w === 2) : SIZES),
      resize(id, w, h) {
        const { cols, layouts, held } = now.current
        if (!api.sizes(id).some((q) => q[0] === w && q[1] === h)) return
        const from = held ? held.tiles : layouts[cols]
        const own = from.find((t) => t.id === id)
        if (own.w === w && own.h === h) return
        live()
        const tiles = place(from, id, { w, h }, cols)
        if (held) setHeld({ ...held, tiles })
        keep(id, tiles)
        say(id, 'resized', tiles)
        return true
      },
      // the corner goes round the sizes; plus and minus stop at the ends
      step(id, way = 0) {
        const { cols, layouts } = now.current
        const own = layouts[cols].find((t) => t.id === id)
        const list = api.sizes(id)
        const i = list.findIndex(([w, h]) => w === own.w && h === own.h)
        const next = way ? list[i + way] : list[(i + 1) % list.length]
        if (!next) return say(id, way > 0 ? 'is as large as it gets' : 'is as small as it gets')
        if (api.resize(id, ...next)) show(id)
      },
      reset() {
        live()
        setHeld(null)
        setOpened(null)
        setKept(null)
        setLayouts(m.layouts)
        try {
          localStorage.removeItem(m.key)
        } catch {
          // nothing was kept
        }
        setSaid('The tray is back to the way it was packed.')
      },
    }
    return api
  }, [m, say, unit])

  // how many columns there are, and the tray this visitor left last time
  useLayoutEffect(() => {
    const lists = COLS.map(([n, q]) => [n, window.matchMedia(q)])
    const pick = () => {
      tray.current?.removeAttribute('data-live')
      setHeld(null)
      setCols(lists.find(([, q]) => q.matches)?.[0] || 2)
    }
    pick()
    lists.forEach(([, q]) => q.addEventListener('change', pick))
    const still = () => !now.current.held && tray.current?.removeAttribute('data-live')
    window.addEventListener('resize', still)
    // once unpacked, nothing fades in again when it is measured anew
    const packed = setTimeout(() => tray.current?.setAttribute('data-packed', ''), 1400 + m.tiles.length * 75)
    let saved = null
    try {
      saved = JSON.parse(localStorage.getItem(m.key))
    } catch {
      // unreadable: start from the person's own layout
    }
    const next = { ...m.layouts }
    for (const n of [4, 3, 2]) if (valid(saved?.layouts?.[n], m.ids, n)) next[n] = saved.layouts[n]
    setLayouts(next)
    setOpened(null)
    setKept(m.ids.includes(saved?.kept) ? saved.kept : null)
    return () => {
      lists.forEach(([, q]) => q.removeEventListener('change', pick))
      window.removeEventListener('resize', still)
      clearTimeout(packed)
    }
  }, [m])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--ground')
    return () => {
      document.body.style.background = before
    }
  }, [m])

  // the hand: mouse, pen and finger
  useEffect(() => {
    const el = tray.current
    const side = m.dir === 'rtl' ? -1 : 1
    let press = null // a pointer that is down and may become a drag
    let quiet = false // swallow the click that ends a drag
    let frame = 0

    const start = () => {
      const { base, opened } = now.current
      if (opened) return end()
      const u = unit()
      clearTimeout(press.timer)
      press.on = true
      act.live()
      if (press.what === 'size') {
        press.from = base.find((t) => t.id === press.id)
        press.unit = u
        return
      }
      const box = press.tile.getBoundingClientRect()
      const area = el.getBoundingClientRect()
      press.x0 = side > 0 ? box.left - area.left : area.right - box.right
      press.y0 = box.top - area.top
      press.top0 = area.top + window.scrollY
      press.unit = u
      flushSync(() => setHeld({ id: press.id, tiles: base, by: 'pointer' }))
      follow()
      frame = requestAnimationFrame(creep)
    }
    const follow = () => {
      if (press.what === 'size') {
        const w = Math.max(1, Math.min(2, Math.round((press.from.w * press.unit.x + side * (press.cx - press.sx)) / press.unit.x)))
        const h = Math.max(1, Math.min(2, Math.round((press.from.h * press.unit.y + press.cy + window.scrollY - press.sy) / press.unit.y)))
        act.resize(press.id, w, h)
        return
      }
      const x = press.x0 + side * (press.cx - press.sx)
      const y = press.y0 + press.cy + window.scrollY - press.sy
      press.tile.style.translate = `${side * x}px ${y}px`
      act.to(Math.round(x / press.unit.x), Math.round(y / press.unit.y))
    }
    // near the top or bottom edge the page moves along
    const creep = () => {
      if (!press?.on) return
      const edge = 70
      const by = press.cy < edge ? press.cy - edge : press.cy > window.innerHeight - edge ? press.cy - window.innerHeight + edge : 0
      if (by) {
        const y = window.scrollY
        window.scrollBy(0, by / 6)
        if (window.scrollY !== y) follow()
      }
      frame = requestAnimationFrame(creep)
    }
    const end = (keep) => {
      if (!press) return
      const p = press
      press = null
      clearTimeout(p.timer)
      cancelAnimationFrame(frame)
      if (!p.on) return
      quiet = true
      setTimeout(() => (quiet = false), 60)
      if (p.what === 'size') return
      flushSync(() => (keep ? act.drop() : act.cancel()))
      p.tile.style.translate = ''
    }

    const down = (e) => {
      if (press || e.button || now.current.held) return
      const tile = e.target.closest('[data-id]')
      if (!tile || tile.dataset.shape === 'open') return
      const tool = e.target.closest('[data-tool]')?.dataset.tool
      if (tool === 'true' || tool === '') return
      press = { id: tile.dataset.id, tile, what: tool === 'size' ? 'size' : 'move', touch: e.pointerType === 'touch', pointer: e.pointerId, sx: e.clientX, sy: e.clientY + window.scrollY, cx: e.clientX, cy: e.clientY }
      // a finger on a tile may only want to scroll, so it has to stay a moment
      if (press.touch && !tool) {
        press.waits = true
        press.timer = setTimeout(() => press && !press.on && start(), 380)
      }
    }
    const move = (e) => {
      if (!press || e.pointerId !== press.pointer) return
      press.cx = e.clientX
      press.cy = e.clientY
      if (press.on) return follow()
      const far = Math.hypot(e.clientX - press.sx, e.clientY + window.scrollY - press.sy)
      if (press.waits) return far > 9 && end()
      if (far > 5) start()
    }
    const up = (e) => press && e.pointerId === press.pointer && end(true)
    const lost = (e) => press && e.pointerId === press.pointer && end(false)
    const touch = (e) => press?.on && e.cancelable && e.preventDefault()
    const menu = (e) => press?.touch && e.preventDefault()
    const native = (e) => e.preventDefault()
    const click = (e) => {
      if (quiet) {
        e.preventDefault()
        e.stopPropagation()
        return
      }
      const { held, opened } = now.current
      if (held) {
        if (e.target.closest('[data-tool]')?.closest('[data-id]')?.dataset.id === held.id) return
        // a tile lifted by its button goes where the next tap says
        e.preventDefault()
        e.stopPropagation()
        const u = unit()
        const box = el.getBoundingClientRect()
        const x = side > 0 ? e.clientX - box.left : box.right - e.clientX
        flushSync(() => act.to(Math.floor(x / u.x), Math.floor((e.clientY - box.top) / u.y)))
        act.drop()
        return
      }
      const tile = e.target.closest('[data-id]')
      if (!tile || tile.dataset.id === opened?.id || e.target.closest('a, button') || String(window.getSelection())) return
      act.open(tile.dataset.id)
    }
    const key = (e) => {
      if (e.key !== 'Escape') return
      if (press?.on) end(false)
      else if (now.current.held) act.cancel()
      else act.close()
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', lost)
    el.addEventListener('touchmove', touch, { passive: false })
    el.addEventListener('contextmenu', menu)
    el.addEventListener('dragstart', native)
    el.addEventListener('click', click, true)
    window.addEventListener('keydown', key)
    return () => {
      if (press) clearTimeout(press.timer)
      cancelAnimationFrame(frame)
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', lost)
      el.removeEventListener('touchmove', touch)
      el.removeEventListener('contextmenu', menu)
      el.removeEventListener('dragstart', native)
      el.removeEventListener('click', click, true)
      window.removeEventListener('keydown', key)
    }
  }, [act, m, unit])

  const onKey = (e) => {
    const id = e.target.closest('[data-id]')?.dataset.id
    if (!id || e.ctrlKey || e.metaKey || e.altKey || opened?.id === id) return
    if (e.key === '+' || e.key === '=') act.step(id, 1)
    else if (e.key === '-' || e.key === '_') act.step(id, -1)
    else if (held?.by === 'key' && e.key.startsWith('Arrow')) {
      const t = held.tiles.find((o) => o.id === held.id)
      const flip = m.dir === 'rtl' ? -1 : 1
      const [dx, dy] = { ArrowLeft: [-flip, 0], ArrowRight: [flip, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
      if (!act.to(t.x + dx, t.y + dy)) say(held.id, 'is at the edge')
    } else return
    e.preventDefault()
  }

  // largest first, for the unpacking
  const rank = useMemo(() => {
    const order = [...m.drawn[4]].sort((a, b) => b.w * b.h - a.w * a.h || a.y - b.y || a.x - b.x)
    return Object.fromEntries(order.map((t, i) => [t.id, i]))
  }, [m])

  const changed = JSON.stringify(layouts) !== JSON.stringify(m.layouts)
  const slots = {}
  for (const n of [4, 3, 2]) for (const t of n === cols ? view.tiles : m.drawn[n]) slots[t.id] = { ...slots[t.id], ...slot(t, n) }
  const size = {}
  for (const n of [4, 3, 2]) {
    size[`--rows${n}`] = rowsOf(n === cols ? view.tiles : m.drawn[n])
    size[`--base${n}`] = rowsOf(m.layouts[n])
  }
  const target = held && view.tiles.find((t) => t.id === held.id)

  return (
    <div ref={root} className={`${s.bento} ${display.variable} ${text.variable}`} dir={m.dir} style={m.colors}>
      <noscript>
        <style>{`.${s.bar},.${s.grip},.${s.size},.${s.more},.${s.inner} .${s.body}{display:none!important}
.${s.tray}{display:grid!important;height:auto!important;grid-template-columns:repeat(var(--cols),minmax(0,1fr));grid-auto-rows:minmax(var(--row),auto);gap:var(--gap)}
.${s.bento}{padding-top:24px}
.${s.written}{display:block!important}
.${s.tile}{position:relative!important;translate:none!important;width:auto!important;height:auto!important;grid-area:calc(var(--y) + 1)/calc(var(--x) + 1)/span var(--h)/span var(--w);animation:none!important}
.${s.inner}{width:auto!important;height:auto!important}`}</style>
      </noscript>
      <div className={s.bar} dir="ltr">
        <p>
          <span className={s.mouse}>Drag any tile somewhere else. Its corner decides how much it tells.</span>
          <span className={s.finger}>Hold a tile to move it. Tap its corner to hear more or less.</span>
        </p>
        <button type="button" onClick={act.reset} disabled={!changed}>
          Reset
        </button>
      </div>
      <p id="bento-keys" hidden>
        Press Space to lift this tile, the arrow keys to move it and Space to put it down. Plus and minus change its size.
      </p>

      <div className={s.room}>
        <main ref={tray} className={s.tray} data-held={held?.by} style={{ ...size, '--shift': `${view.shift}px` }} onKeyDown={onKey}>
          <div ref={probe} className={s.probe} aria-hidden="true" />
          {target && <div className={s.slot} style={slot(target, cols)} aria-hidden="true" />}
          {m.tiles.map((tile, i) => {
            const t = view.tiles.find((o) => o.id === tile.id)
            const open = opened?.id === tile.id
            return (
              <Tile
                key={tile.id}
                tile={tile}
                m={m}
                act={act}
                index={i}
                rank={rank[tile.id]}
                shape={open ? 'open' : shapeOf(t)}
                state={held?.id === tile.id ? (held.by === 'key' ? 'held' : 'dragged') : t.y >= view.end ? 'below' : undefined}
                height={open ? opened.height : undefined}
                vars={slots[tile.id]}
              />
            )
          })}
        </main>
      </div>

      {held?.by === 'key' && (
        <div ref={pill} className={s.pill}>
          <p>
            <span className={s.mouse}>Click a place, or use the arrow keys.</span>
            <span className={s.finger}>Tap the place where it should go.</span>
          </p>
          <button type="button" onClick={act.drop}>
            Put down
          </button>
          <button type="button" onClick={act.cancel}>
            Cancel
          </button>
        </div>
      )}
      <p className={s.sr} role="status">
        {said}
      </p>
    </div>
  )
}
