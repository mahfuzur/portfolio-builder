import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Entry, { piecesOf } from './Entry'
import Sheet from './Sheet'
import { fontVars } from './fonts'
import { drawAll } from './ink'
import { build } from './model'
import { layOut } from './plan'
import { makeWalk } from './walk'
import s from './map.module.css'

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const ARROWS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }
const COLORS = ['paper', 'grid', 'ink', 'pencil', 'marker', 'floor']

// a square's reference: letters across the sheet, numbers down it
const letter = (x) => (x < 26 ? '' : String.fromCharCode(64 + Math.floor(x / 26))) + String.fromCharCode(65 + (x % 26))
const refOf = (x, y) => `${letter(x)}${y + 1}`

const Arrow = ({ to }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" style={{ rotate: `${{ up: 0, right: 90, down: 180, left: 270 }[to]}deg` }}>
    <path d="M12.2 20.5C11.8 15 12.4 9.5 12 4.2M5.4 10.6C8 8.8 10.2 6.6 12 4C13.6 6.7 15.9 9 18.7 10.8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export default function DungeonMap({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const plan = useMemo(() => layOut(m.stems, m.seed, m.rtl), [m])
  const ink = useMemo(() => drawAll(plan, m.seed), [plan, m])

  const [live, setLive] = useState(false) // false: the plain page the server sends
  const [here, setHere] = useState(null) // the chamber whose entry is open
  const [inked, setInked] = useState(() => new Set())
  const [read, setRead] = useState(() => new Set())
  const [walking, setWalking] = useState(false)
  const [whole, setWhole] = useState(false)

  const view = useRef(null)
  const svg = useRef(null)
  const across = useRef(null)
  const down = useRef(null)
  const square = useRef(null)
  const list = useRef(null)
  const walk = useRef(null)
  const typed = useRef({ text: '', timer: 0 })

  /* ---------- the walk ---------- */

  useIsoLayoutEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const w = makeWalk({
      svg: svg.current,
      view: view.current,
      rulers: [across.current, down.current],
      plan,
      ink,
      calm: () => calm.matches,
      onArrive: (i) => {
        setHere(i)
        setRead((r) => (r.has(i) ? r : new Set(r).add(i)))
      },
      onInk: (i) => setInked((r) => new Set(r).add(i)),
      onSquare: (x, y) => square.current && (square.current.textContent = refOf(x, y)),
      onTrip: (going, all) => {
        setWalking(going)
        if (all !== undefined) setWhole(all)
      },
    })
    walk.current = w
    setInked(new Set())
    setRead(new Set())
    setHere(null)
    setLive(true)
    return () => {
      w.destroy()
      walk.current = null
    }
  }, [plan, ink])

  // the page has its live layout only now, so only now can the view be measured
  useIsoLayoutEffect(() => {
    if (!live || !walk.current) return
    const w = walk.current
    w.open()
    const seen = new ResizeObserver(() => w.resize())
    seen.observe(view.current)
    return () => seen.disconnect()
  }, [live, plan, ink])

  const go = useCallback((i) => {
    // asked twice for the same chamber: no more walking, straight there
    if (walk.current?.walking() === i) walk.current.jump(i)
    else walk.current?.go(i)
  }, [])

  useEffect(() => {
    if (!live) return
    const t = typed.current
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const dir = ARROWS[e.key]
      if (dir) {
        e.preventDefault()
        if (!e.repeat) walk.current?.hold(dir)
        return
      }
      if (/^\d$/.test(e.key)) {
        // two figures typed close together make one number
        clearTimeout(t.timer)
        t.text = +(t.text + e.key) <= m.chambers.length ? t.text + e.key : e.key
        const n = +t.text
        const jump = () => {
          t.text = ''
          if (n >= 1 && n <= m.chambers.length) walk.current?.jump(n - 1)
        }
        if (n * 10 > m.chambers.length || n === 0) jump()
        else t.timer = setTimeout(jump, 450)
      } else if (e.key === 'm' || e.key === 'M') walk.current?.setWhole(!whole)
      else if (e.key === 'Escape') walk.current?.setWhole(false)
    }
    const onUp = (e) => ARROWS[e.key] && walk.current?.release(ARROWS[e.key])
    const stop = () => walk.current?.release()
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', stop)
    return () => {
      clearTimeout(t.timer)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', stop)
    }
  }, [live, m, whole])

  // drag to look around, click to walk. The wheel moves the sheet as well.
  useEffect(() => {
    if (!live) return
    const el = view.current
    let from = null
    const at = (e) => {
      const b = el.getBoundingClientRect()
      return [e.clientX - b.left, e.clientY - b.top]
    }
    const press = (e) => {
      if (e.button || !e.isPrimary) return
      from = { x: e.clientX, y: e.clientY, moved: false }
    }
    const move = (e) => {
      if (!from || !e.isPrimary) return
      if (!from.moved && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 7) return
      if (!from.moved) el.setPointerCapture(e.pointerId)
      from.moved = true
      walk.current?.pan(e.clientX - from.x, e.clientY - from.y, true)
      from.x = e.clientX
      from.y = e.clientY
    }
    const lift = (e) => {
      if (from && !from.moved && e.type === 'pointerup') walk.current?.visit(...at(e))
      if (from?.moved) walk.current?.drop()
      from = null
    }
    const wheel = (e) => {
      if (e.ctrlKey) return
      e.preventDefault()
      const k = e.deltaMode ? 24 : 1
      walk.current?.pan(-(e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * k, -(e.shiftKey && !e.deltaX ? 0 : e.deltaY) * k, false)
    }
    el.addEventListener('pointerdown', press)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', lift)
    el.addEventListener('pointercancel', lift)
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', press)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', lift)
      el.removeEventListener('pointercancel', lift)
      el.removeEventListener('wheel', wheel)
    }
  }, [live])

  /* ---------- the key ---------- */

  // the open entry is brought to the top of the key when it does not fit where it is
  useEffect(() => {
    if (!live || here === null) return
    const box = list.current
    const item = box.querySelector(`[data-no="${here}"]`)
    const [a, b] = [box.getBoundingClientRect(), item.getBoundingClientRect()]
    if (b.top >= a.top && b.bottom <= a.bottom) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    box.scrollTo({ top: here === 0 ? 0 : box.scrollTop + b.top - a.top - 4, behavior: calm ? 'auto' : 'smooth' })
  }, [here, live])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = m.colors.paper || '#eef3f5'
    return () => {
      document.body.style.background = before
    }
  }, [m])

  const style = {}
  for (const k of COLORS) if (m.colors[k]) style[`--${k}`] = m.colors[k]

  const n = m.chambers.length
  // the next one down the corridor that has not been read, else the first that was missed
  const onward = [...Array(n).keys()].map((k) => (k + (here ?? 0) + 1) % n).find((i) => !read.has(i))
  const said = here === null ? '' : [`Chamber ${here + 1}. ${m.chambers[here].title}.`, ...piecesOf(m.chambers[here]).map((p) => [p.head, p.text].filter(Boolean).join(': ').replace(/([^.!?…。！？])$/, '$1.'))].join(' ')

  const press = (dir) => ({
    onPointerDown: (e) => {
      if (e.button) return
      e.currentTarget.setPointerCapture?.(e.pointerId)
      walk.current?.hold(dir)
    },
    onPointerUp: () => walk.current?.release(dir),
    onPointerCancel: () => walk.current?.release(dir),
    onContextMenu: (e) => e.preventDefault(),
    // from the keyboard or a screen reader there is only a click
    onClick: (e) => {
      if (e.detail) return
      walk.current?.hold(dir)
      walk.current?.release(dir)
    },
  })

  return (
    <div className={`${s.root} ${fontVars}`} style={style} dir={m.rtl ? 'rtl' : 'ltr'} data-live={live || undefined}>
      <noscript>
        <style>{`.${s.root}{visibility:visible!important;animation:none!important}`}</style>
      </noscript>

      <main className={s.map}>
        <div className={s.corner} aria-hidden="true">
          <span ref={square}>{refOf(...plan.rooms[0].steps.at(-1))}</span>
        </div>
        <div className={s.across} dir="ltr" aria-hidden="true">
          <div ref={across}>{Array.from({ length: plan.w }, (_, i) => <i key={i}>{letter(i)}</i>)}</div>
        </div>
        <div className={s.down} aria-hidden="true">
          <div ref={down}>{Array.from({ length: plan.h }, (_, i) => <i key={i}>{i + 1}</i>)}</div>
        </div>
        <div ref={view} className={s.view} dir="ltr" tabIndex={live ? 0 : undefined} role="application" aria-label="Map. The arrow keys walk the marker one square at a time. The numbered key beside the map goes to any chamber.">
          <Sheet plan={plan} ink={ink} uid="dm" svgRef={svg} />
        </div>
      </main>

      <aside className={s.key} aria-label="Key to the map">
        <header className={s.head}>
          <h1 dir="auto">{m.name}</h1>
          {m.label && <p dir="auto">{m.label}</p>}
        </header>
        <div ref={list} className={s.list}>
          <h2>Key</h2>
          <ol>
            {m.chambers.map((c, i) => {
              const open = !live || here === i
              const r = plan.rooms[i]
              return (
                <li key={i} data-no={i} data-inked={!live || inked.has(i) || undefined} data-open={open || undefined} data-side={c.off ? '' : undefined}>
                  <h3>
                    <button type="button" onClick={() => go(i)} aria-expanded={open} aria-current={live && here === i ? 'location' : undefined}>
                      <span className={s.no}>{c.no}</span>
                      <span className={s.title} dir="auto">{c.title}</span>
                      <span className={s.ref}>{refOf(r.x, r.y)}</span>
                    </button>
                  </h3>
                  <div className={s.entry} hidden={!open}>
                    <Entry chamber={c} folds={live} fresh={live && here === i} />
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
        <footer className={s.deck}>
          {n > 1 && (
            <button type="button" className={s.next} onClick={() => go(onward ?? 0)} data-walking={walking || undefined}>
              <span>{onward === undefined ? 'All read. Back to' : 'Walk on to'}</span>
              <b dir="auto">
                <i>{(onward ?? 0) + 1}</i> {m.chambers[onward ?? 0].title}
              </b>
            </button>
          )}
          <button type="button" className={s.whole} aria-pressed={whole} onClick={() => walk.current?.setWhole(!whole)}>
            {whole ? 'To the marker' : 'Whole sheet'}
          </button>
          <p className={s.count} dir="ltr">
            {inked.size} of {n} inked
          </p>
          <p className={s.help} dir="ltr">
            <kbd>←</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <kbd>→</kbd> walk. Click a chamber to be led there, or type its number.
          </p>
          <div className={s.pad} role="group" aria-label="Walk one square" dir="ltr">
            {Object.values(ARROWS).map((d) => (
              <button key={d} type="button" className={s[d === 'down' ? 'south' : d]} aria-label={{ left: 'Left', right: 'Right', up: 'Up', down: 'Down' }[d]} {...press(d)}>
                <Arrow to={d} />
              </button>
            ))}
          </div>
        </footer>
      </aside>

      <p className={s.sr} role="status">{said}</p>
    </div>
  )
}
