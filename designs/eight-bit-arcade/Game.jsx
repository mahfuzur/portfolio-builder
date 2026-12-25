// The cabinet and everything on its screen. The engine draws the pictures; this keeps track of where the visitor is.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { PIP } from './art'
import { measure, paintCabinet, paintMoving } from './cabinet'
import { NAME_TOP, createEngine } from './engine'
import { setName } from './name'
import { watchPads } from './pad'
import { Clear, Continue, Items, Pause, Rows, Select, Table, steer } from './Screens'
import Sprite from './Sprite'
import TextBar from './TextBar'
import s from './game.module.css'

const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
const NAME_ROOM = 104 // the height kept for the name, in game pixels

// How many rows a text takes in so many columns, words kept whole: the face is the same width throughout.
function rowsOf(text, wide) {
  let rows = 1
  let used = 0
  for (const w of text.split(/\s+/)) {
    if (used && used + 1 + w.length > wide) {
      rows++
      used = 0
    }
    used += w.length + (used ? 1 : 0)
    while (used > wide) {
      rows++
      used -= wide
    }
  }
  return rows
}

// The table cut into screenfuls for attract mode; the rest of a long one is a press away.
function screenfuls(table, rows) {
  const wide = table.some((r) => r.when) ? 20 : 30
  const room = rows - 74
  const out = [[]]
  let used = 0
  for (const r of table) {
    const tall = rowsOf(r.text, wide) * 10 + 6
    if (used && used + tall > room) {
      out.push([])
      used = 0
    }
    out[out.length - 1].push(r)
    used += tall
  }
  return out[0].length ? out.slice(0, 3) : []
}

export default function Game({ m, palette, settings, on, onRead }) {
  const [box, setBox] = useState(null) // the measurements of the cabinet
  const [view, setView] = useState({ at: settings?.start === 'levels' ? 'select' : 'attract', part: 0 })
  const [cleared, setCleared] = useState(() => new Set())
  const [got, setGot] = useState(0)
  const [line, setLine] = useState({ tag: '', text: '' })
  const [spoken, setSpoken] = useState('')
  const [still, setStill] = useState(false)
  const [tall, setTall] = useState(NAME_ROOM) // how much of its room the name takes
  const [pad, setPad] = useState(false)
  const [touch, setTouch] = useState(false)
  const [input, setInput] = useState({ dir: '', go: false })
  const [cursor, setCursor] = useState('') // the row the level list opens on
  const root = useRef(null)
  const glass = useRef(null)
  const picture = useRef(null)
  const veil = useRef(null)
  const back = useRef(null)
  const engine = useRef(null)
  const art = useRef(null)
  const turnPage = useRef(null)
  const now = useRef({})
  const told = useRef(false)

  const level = view.level
  const done = level ? got >= level.lines.length : false
  const hasList = m.levels.length > 0 || m.items.length > 0 || m.table.length > 0 || m.links.length > 0
  const tables = useMemo(() => screenfuls(m.table, box?.rows || 224), [m.table, box?.rows])
  now.current = { view, got, done, still, on, tables, cleared }

  // ---- measuring ----
  useLayoutEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const coarse = window.matchMedia('(pointer: coarse)')
    const look = () => {
      if (!root.current?.clientWidth) return
      setBox(measure(root.current.clientWidth, root.current.clientHeight, window.devicePixelRatio || 1))
      setStill(calm.matches)
      setTouch(coarse.matches)
    }
    look()
    const watch = new ResizeObserver(look)
    watch.observe(root.current)
    calm.addEventListener('change', look)
    coarse.addEventListener('change', look)
    return () => {
      watch.disconnect()
      calm.removeEventListener('change', look)
      coarse.removeEventListener('change', look)
    }
  }, [])

  // ---- what the engine shows for each view ----
  const sceneOf = useCallback(
    (v) => {
      if (v.at === 'level') return { kind: 'room', level: v.level }
      if (v.at === 'attract' && v.level) return { kind: 'room', level: v.level, demo: true }
      if (v.at === 'attract' && v.part === 0) return { kind: 'title', art: art.current }
      if (v.at === 'attract' || v.at === 'continue') return { kind: 'stroll' }
      return { kind: 'off' }
    },
    []
  )

  const ready = Boolean(box)
  useEffect(() => {
    if (!ready) return
    const e = createEngine({
      canvas: picture.current,
      veil: veil.current,
      palette,
      still,
      onToken: (n) => {
        const { view } = now.current
        const l = view.level.lines[n - 1]
        setGot(n)
        setLine(l)
        setSpoken([l.tag, l.text].filter(Boolean).join(': '))
        if (n >= view.level.lines.length) setCleared((c) => new Set(c).add(view.level.id))
      },
    })
    engine.current = e
    e.show(sceneOf(now.current.view))
    if (now.current.view.at === 'level') setGot(0)
    let gone = false
    setName(m.name, getComputedStyle(root.current).getPropertyValue('--font-press'), NAME_ROOM).then((made) => {
      if (gone) return
      art.current = made
      setTall(made.h)
      const v = now.current.view
      if (v.at === 'attract' && v.part === 0) e.show(sceneOf(v))
    })
    return () => {
      gone = true
      e.run(false)
      engine.current = null
    }
  }, [ready, palette, still, m.name, sceneOf])

  useLayoutEffect(() => {
    if (box) engine.current?.size(box.rows)
  }, [box, still, palette])

  // nothing runs while the page is hidden, scrolled out of its frame, or showing the plain text
  useEffect(() => {
    if (!ready) return
    let seen = true
    const set = () => engine.current?.run(on && seen && !document.hidden)
    const watch = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      set()
    })
    watch.observe(root.current)
    document.addEventListener('visibilitychange', set)
    set()
    return () => {
      watch.disconnect()
      document.removeEventListener('visibilitychange', set)
    }
  }, [ready, on, still, palette, m.name])

  // ---- going from screen to screen ----
  const go = useCallback(
    (next, cut) => {
      const e = engine.current
      if (!e || e.busy) return
      const change = () => {
        flushSync(() => {
          setView(next)
          if (next.at === 'level') {
            setGot(0)
            const n = next.level.lines.length
            const much = n === 1 ? 'One token' : `${n} tokens`
            const how = told.current ? '' : now.current.touch ? 'Tap one and the lamp walks to it.' : 'Walk with the arrow keys, or press Enter to go to the nearest.'
            told.current = true
            setLine({ tag: '', text: [next.level.sub && `${next.level.sub}.`, `${much} in this room.`, how].filter(Boolean).join(' ') })
            setSpoken(`${next.level.title}. ${next.level.sub}`)
          }
        })
        e.show(sceneOf(next))
      }
      if (cut) change()
      else e.wipe(change)
    },
    [sceneOf]
  )
  now.current.touch = touch

  const play = (l) => {
    setCursor(l.id)
    go({ at: 'level', level: l, focus: true })
  }
  const select = (id) => {
    if (typeof id === 'string') setCursor(id)
    go({ at: 'select', focus: true })
  }
  const title = () => go({ at: 'attract', part: 0, focus: true })
  const open = (what) => {
    setCursor(what)
    go(what === 'contact' ? { at: 'continue', open: true, focus: true } : { at: what, focus: true })
  }
  const start = () => (hasList ? select(cursor || m.main[0]?.id || '') : onRead())

  // screens that lie over a room leave it as it is
  const pause = () => {
    engine.current?.freeze(true)
    setView((v) => ({ ...v, at: 'pause', focus: true }))
  }
  const resume = () => {
    engine.current?.freeze(false)
    setView((v) => ({ ...v, at: 'level', focus: true }))
  }
  const finish = () => {
    engine.current?.freeze(true)
    setView((v) => ({ ...v, at: 'clear', focus: true }))
  }

  const list = level && (level.kind === 'bonus' ? m.bonus : m.main)
  const following = level && list[list.indexOf(level) + 1]
  const onward = () => {
    if (following) play(following)
    else if (level.kind === 'bonus') select(level.id)
    else go({ at: 'continue', open: false, focus: true })
  }

  // ---- one press of the round button, Enter, or a gamepad's south button ----
  const confirm = () => {
    if (engine.current?.busy) return
    if (view.at === 'attract') return start()
    if (view.at === 'level') {
      // the opening line says how to begin, so a press begins
      if (got > 0 && turnPage.current?.()) return
      if (done) return finish()
      return engine.current.nearest()
    }
    const screen = glass.current.querySelector('[data-screen]')
    const at = document.activeElement
    if (screen?.contains(at) && at.matches('button, a')) at.click()
    else (screen?.querySelector('[data-first]') || screen?.querySelector('button, a'))?.click()
  }
  const goBack = () => {
    if (view.at === 'level') pause()
    else if (view.at === 'pause') resume()
    else if (view.at === 'clear') select(level.id)
    else if (view.at === 'select') title()
    else if (view.at !== 'attract') select()
  }
  const push = (dir, down) => {
    setInput((i) => (down ? { ...i, dir } : i.dir === dir ? { ...i, dir: '' } : i))
    if (view.at === 'level') engine.current?.hold(dir, down)
    else if (down && view.at !== 'attract') steer(glass.current.querySelector('[data-screen]'), dir)
  }
  const strike = (down) => {
    setInput((i) => ({ ...i, go: down }))
    if (down) confirm()
  }

  const acts = useRef({})
  acts.current = { push, strike, goBack, pause: () => (view.at === 'level' ? pause() : view.at === 'pause' ? resume() : confirm()) }

  useEffect(() => {
    if (!on) return
    const key = (down) => (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const dir = ARROWS[e.key]
      if (dir) {
        e.preventDefault()
        if (down && e.repeat && now.current.view.at === 'level') return
        return acts.current.push(dir, down)
      }
      if (e.key === 'Enter' || e.key === ' ') {
        if (!down) return acts.current.strike(false)
        if (e.target.closest?.('button, a')) return // it presses itself
        e.preventDefault()
        if (!e.repeat) acts.current.strike(down)
      }
      if (e.key === 'Escape' && down && !e.repeat) {
        e.preventDefault()
        acts.current.goBack()
      }
    }
    const onDown = key(true)
    const onUp = key(false)
    const drop = () => {
      engine.current?.release()
      setInput({ dir: '', go: false })
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', drop)
    const unwatch = watchPads(setPad, (name, down) => {
      if (name === 'go') acts.current.strike(down)
      else if (name === 'back') down && acts.current.goBack()
      else if (name === 'pause') down && acts.current.pause()
      else acts.current.push(name, down)
    })
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', drop)
      unwatch()
    }
  }, [on])

  // in a room the keys belong to the walker; on the title they belong to the start button
  useEffect(() => {
    if (!view.focus) return
    if (view.at === 'level') glass.current.focus({ preventScroll: true })
    if (view.at === 'attract') glass.current.querySelector('[data-start]')?.focus({ preventScroll: true })
  }, [view])

  // ---- attract mode: title, table, then a look into each level ----
  useEffect(() => {
    if (!on || still || view.at !== 'attract' || settings?.attract === false) return
    const reel = [{ part: 0 }, ...tables.map((_, i) => ({ part: 1, page: i })), ...m.levels.map((level) => ({ part: 2, level }))]
    if (reel.length < 2) return
    const here = reel.findIndex((r) => r.part === (view.part || 0) && r.page === view.page && r.level === view.level)
    const id = setInterval(() => !document.hidden && go({ at: 'attract', ...reel[(here + 1) % reel.length] }), view.part === 2 ? 6000 : 9000)
    return () => clearInterval(id)
  }, [view, on, still, tables, m.levels, go, settings])

  // ---- the cabinet's own art ----
  useEffect(() => {
    if (!box) return
    const c = back.current
    const { px, x, y, vw, vh } = box
    const gx = Math.ceil(x / px)
    const gy = Math.ceil(y / px)
    const size = { gx, gy, w: gx + Math.ceil((vw - x) / px), h: gy + Math.ceil((vh - y) / px) }
    c.width = size.w
    c.height = size.h
    Object.assign(c.style, { left: `${x - gx * px}px`, top: `${y - gy * px}px`, width: `${size.w * px}px`, height: `${size.h * px}px` })
    const base = document.createElement('canvas')
    base.width = size.w
    base.height = size.h
    paintCabinet(base.getContext('2d'), box, size, palette, touch)
    const ctx = c.getContext('2d')
    let t = 0
    const paint = () => {
      ctx.drawImage(base, 0, 0)
      paintMoving(ctx, box, size, palette, t, input.dir, input.go, touch)
    }
    paint()
    if (still || !on) return
    const id = setInterval(() => {
      if (document.hidden) return
      t++
      paint()
    }, 250)
    return () => clearInterval(id)
  }, [box, palette, still, on, input, touch])

  // ---- a tap or click on the playfield ----
  const tap = (e) => {
    if (e.target.closest('button, a')) return
    if (view.at === 'attract') return start()
    if (view.at !== 'level') return
    const r = picture.current.getBoundingClientRect()
    const y = (e.clientY - r.top) / box.px
    if (y > 176) turnPage.current?.() || (done && finish())
    else engine.current.tap((e.clientX - r.left) / box.px, y, Math.max(14, 26 / box.px))
  }

  const keep = (e) => e.preventDefault() // a drawn button does not take the cursor away from the screen
  const arm = (dir, sign) => (
    <button
      type="button"
      tabIndex={-1}
      className={s.arm}
      data-dir={dir}
      data-down={input.dir === dir ? '' : undefined}
      aria-label={{ up: 'Up', down: 'Down', left: 'Left', right: 'Right' }[dir]}
      onMouseDown={keep}
      onContextMenu={keep}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId)
        push(dir, true)
      }}
      onPointerUp={() => push(dir, false)}
      onPointerCancel={() => push(dir, false)}
    >
      <svg viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true">
        <path d={sign} />
      </svg>
    </button>
  )
  const cross = (
    <div className={s.cross}>
      {arm('up', 'M3 1h1v1h1v1h1v2H1V3h1V2h1z')}
      {arm('left', 'M1 3h1V2h1V1h2v5H3V5H2V4H1z')}
      {arm('right', 'M6 3H5V2H4V1H2v5h2V5h1V4h1z')}
      {arm('down', 'M3 6h1V5h1V4h1V2H1v2h1v1h1z')}
    </div>
  )
  const round = (
    <div className={s.round}>
      <button type="button" tabIndex={-1} aria-label={view.at === 'attract' ? 'Start' : 'Go'} data-down={input.go ? '' : undefined} onMouseDown={keep} onContextMenu={keep} onClick={() => { setInput((i) => ({ ...i, go: true })); setTimeout(() => setInput((i) => ({ ...i, go: false })), 160); confirm() }} />
      <span aria-hidden="true">{view.at === 'attract' ? 'Start' : 'Go'}</span>
    </div>
  )
  const inRoom = view.at === 'level' || view.at === 'pause'
  const quick = (
    <div className={s.quick}>
      {hasList && (
        <button type="button" onClick={() => select(cursor)} disabled={view.at === 'select'}>
          Levels
        </button>
      )}
      <button type="button" onClick={() => (view.at === 'pause' ? resume() : pause())} disabled={!inRoom}>
        {view.at === 'pause' ? 'Resume' : 'Pause'}
      </button>
      <button type="button" onClick={onRead}>
        Read
      </button>
      {m.links.length > 0 && (
        <button type="button" onClick={() => open('contact')} disabled={view.at === 'continue' && view.open}>
          Contact
        </button>
      )}
    </div>
  )

  const drawn = touch || box?.mode === 'tall' // the drawn control panel instead of the printed cards
  const css = box && {
    '--px': `${box.px}px`,
    '--rows': box.rows,
    '--body': `${Math.max(17, Math.min(40, box.px * 8))}px`,
    '--marquee': `${box.marquee}px`,
    '--under': `${box.under}px`,
    '--side': `${box.x}px`,
  }
  const place = box && { left: box.x, top: box.y, width: box.w, height: box.h }
  const showing = view.at === 'attract' ? view.level : inRoom || view.at === 'clear' ? level : null
  const count = showing && (showing.kind === 'bonus' ? `Bonus ${m.bonus.indexOf(showing) + 1}/${m.bonus.length}` : `Level ${showing.no}/${m.main.length}`)

  return (
    <div className={s.cabinet} ref={root} style={css || undefined} hidden={!on} data-mode={box?.mode} data-still={still ? '' : undefined}>
      <canvas className={s.back} ref={back} aria-hidden="true" />
      {box && (
        <>
          <div className={s.glass} style={place} ref={glass} tabIndex={-1} role="group" aria-label="Game" onClick={tap}>
            <canvas className={s.picture} ref={picture} aria-hidden="true" />

            {showing && view.at !== 'clear' && (
              <div className={s.head} aria-hidden="true">
                <span className={s.count}>{count}</span>
                {view.at !== 'attract' && (
                  <span className={s.pips}>
                    {level.lines.map((_, i) => (
                      <Sprite key={i} rows={i < got ? PIP.on : PIP.off} palette={palette} />
                    ))}
                  </span>
                )}
                <b dir="auto">{showing.title}</b>
              </div>
            )}

            {view.at === 'attract' && (
              <>
                {!view.part && (
                  <div className={s.title} style={{ '--top': NAME_TOP + tall, '--lines': box.rows > 250 || tall < 60 ? 3 : 2 }} aria-hidden="true">
                    {m.label && m.pitch !== m.label && <p className={s.role} dir="auto">{m.label}</p>}
                    {m.pitch && <p className={s.pitch} dir="auto">{m.pitch}</p>}
                  </div>
                )}
                {view.part === 1 && tables[view.page] && (
                  <div className={s.board} aria-hidden="true">
                    <h2>Achievements</h2>
                    <Rows rows={tables[view.page]} />
                  </div>
                )}
                <button type="button" className={s.start} onClick={start} data-start="">
                  <span>{hasList ? 'Press start' : 'Read on'}</span>
                </button>
              </>
            )}
            {inRoom && <TextBar key={level.id} line={line} size={box.rows * box.px} still={still} more={done ? (box.w > 420 ? 'The full story ▶' : 'Story ▶') : ''} handle={turnPage} />}
            {view.at === 'select' && <Select m={m} cleared={cleared} at={cursor} focus={view.focus} palette={palette} onLevel={play} onOpen={open} onBack={title} />}
            {view.at === 'clear' && (
              <Clear palette={palette} level={level} focus next={following ? 'Next level' : level.kind === 'bonus' ? 'Done' : 'Go on'} onNext={onward} onSelect={() => select(level.id)} onAgain={() => play(level)} />
            )}
            {view.at === 'pause' && <Pause palette={palette} m={m} level={level} got={got} cleared={cleared} focus onResume={resume} onSelect={() => select(level.id)} onRead={onRead} onContact={() => open('contact')} />}
            {view.at === 'items' && <Items m={m} cleared={cleared} palette={palette} focus={view.focus} onBack={() => select('items')} />}
            {view.at === 'table' && <Table palette={palette} m={m} focus={view.focus} onBack={() => select('table')} />}
            {view.at === 'continue' && (
              <Continue key={view.open ? 'open' : 'ask'} palette={palette} m={m} open={view.open} focus={view.focus} onYes={() => go({ at: 'continue', open: true, focus: true }, true)} onNo={title} onSelect={() => select(cursor)} />
            )}
            <canvas className={s.veil} ref={veil} aria-hidden="true" />
          </div>

          {drawn && box.mode === 'tall' && (
            <div className={s.deck}>
              {quick}
              <div className={s.sticks}>
                {cross}
                {round}
              </div>
            </div>
          )}
          {drawn && box.mode === 'wide' && (
            <>
              <div className={s.side}>{cross}</div>
              <div className={`${s.side} ${s.thumb}`}>
                {quick}
                {round}
              </div>
            </>
          )}
          {!drawn && (
            <>
              {box.px >= 2.5 && box.under >= box.px * 30 && <p className={s.plate}>Coins not required</p>}
              <div className={`${s.side} ${s.left}`}>
                <div className={s.card}>
                  <h2>{pad ? 'Gamepad' : 'Keys'}</h2>
                  <dl>
                    <dt>{pad ? 'Direction pad' : <><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></>}</dt>
                    <dd>Walk</dd>
                    <dt>{pad ? 'South button' : <kbd>Enter</kbd>}</dt>
                    <dd>Go to the nearest token, read on</dd>
                    <dt>{pad ? 'Start' : <kbd>Esc</kbd>}</dt>
                    <dd>Pause</dd>
                  </dl>
                  <p>Or click a token. Nothing here can catch you.</p>
                </div>
              </div>
              <div className={`${s.side} ${s.right}`}>
                <div className={s.card}>
                  <h2>Menu</h2>
                  {quick}
                </div>
              </div>
            </>
          )}
        </>
      )}
      <p className={s.sr} aria-live="polite">
        {spoken}
      </p>
    </div>
  )
}
