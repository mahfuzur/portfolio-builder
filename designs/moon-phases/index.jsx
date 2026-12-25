import { useEffect, useMemo, useRef } from 'react'
import Chapter from './Chapter'
import { fonts } from './fonts'
import { model, palette, PHASES } from './model'
import { litShape, N, stars } from './moon'
import { useMonth } from './useMonth'
import s from './moon.module.css'

const STARS = stars()

// The disc as a flat shape. It is on the page before the canvas is ready, and stays where there is none.
const Shape = ({ phase }) => (
  <svg className={s.shape} viewBox="-50 -50 100 100" aria-hidden="true">
    <circle r="50" fill="var(--shadow)" />
    <circle r="49.5" fill="none" stroke="var(--quiet)" strokeOpacity="0.4" />
    <path d={litShape(phase)} fill="var(--lit)" transform={phase > 4 ? 'scale(-1 1)' : undefined} />
  </svg>
)

// With scripts off every chapter is open, one under another, and what only works by script is gone.
const unscripted = `[data-moon-phases] [data-chapter]{max-height:none!important;overflow:visible!important;opacity:1!important;animation:none!important;padding-bottom:56px!important}
[data-moon-phases] [data-live-only]{display:none!important}`

export default function MoonPhases({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const colors = useMemo(() => palette(settings), [settings])
  const month = useMonth({ filled: m.filled, start: m.start, colors, rtl: m.rtl, opening: settings?.opening !== false })
  const { active, ready, live, used, setUsed, go, engine, band, disc, ghost, still, probe, wash } = month
  const heads = useRef([])
  const chapters = useRef(null)
  const hold = useRef(null)
  const dragged = useRef(false)
  const none = m.filled.length === 0

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.sky
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  // a phase has an address, so a link can open the page at it
  useEffect(() => {
    const read = (first) => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      const i = m.chapters.findIndex((c) => c?.id === id)
      if (i < 0) return
      go(i, first === true)
      if (first === true) window.scrollTo(0, 0)
    }
    read(true)
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [m, go])

  const visit = (i) => {
    setUsed(true)
    go(i)
    const id = m.chapters[i]?.id
    if (id) window.history.replaceState(window.history.state, '', `#${id}`)
  }

  // the wheel over the band, sideways only: up and down still scroll the page
  useEffect(() => {
    const el = band.current
    if (!el || none) return
    let quiet = 0
    let p = null
    const onWheel = (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || !engine.current) return
      e.preventDefault()
      const move = engine.current
      if (p === null) p = move.p
      p = Math.max(0, Math.min(7, p + (e.deltaX / move.stepWidth()) * 0.6 * move.side))
      move.drag(p)
      setUsed(true)
      clearTimeout(quiet)
      quiet = setTimeout(() => {
        p = null
        engine.current?.drop()
      }, 160)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      clearTimeout(quiet)
      el.removeEventListener('wheel', onWheel)
    }
  }, [band, engine, none, setUsed])

  const onDown = (e) => {
    dragged.current = false
    if (none || (e.pointerType === 'mouse' && e.button !== 0) || !engine.current) return
    hold.current = { id: e.pointerId, x: e.clientX, p: engine.current.p, moved: false, last: e.clientX, at: e.timeStamp, v: 0 }
  }
  const onMove = (e) => {
    const h = hold.current
    const move = engine.current
    if (!h || h.id !== e.pointerId || !move) return
    const dx = e.clientX - h.x
    if (!h.moved) {
      if (Math.abs(dx) < 5) return
      h.moved = true
      h.x = e.clientX
      dragged.current = true
      band.current.setPointerCapture?.(e.pointerId)
      band.current.dataset.held = '1'
      // the text under the band may be shorter or longer: keep the page from jumping under the hand
      chapters.current.style.minHeight = `${chapters.current.offsetHeight}px`
      setUsed(true)
      return
    }
    const way = (move.bandMoves() ? -1 : 1) * move.side
    const step = move.stepWidth()
    const dt = Math.max(1, e.timeStamp - h.at)
    h.v += (((e.clientX - h.last) / dt) * way - h.v) * 0.4
    h.last = e.clientX
    h.at = e.timeStamp
    h.step = step
    move.drag(h.p + ((e.clientX - h.x) / step) * way)
  }
  const onUp = (e) => {
    const h = hold.current
    if (!h || h.id !== e.pointerId) return
    hold.current = null
    delete band.current.dataset.held
    chapters.current.style.minHeight = ''
    if (!h.moved) return
    setTimeout(() => (dragged.current = false), 0) // where the browser sends no click after a drag
    const push = e.type === 'pointerup' && e.timeStamp - h.at < 60 ? (h.v * 170) / (h.step || 100) : 0
    engine.current?.drop(push)
  }
  // a drag that began on a moon must not also count as a press on it
  const onClickCapture = (e) => {
    if (!dragged.current) return
    dragged.current = false
    e.preventDefault()
    e.stopPropagation()
  }

  const onKey = (e) => {
    const forward = m.rtl ? 'ArrowLeft' : 'ArrowRight'
    const back = m.rtl ? 'ArrowRight' : 'ArrowLeft'
    const by = { [forward]: 1, ArrowUp: 1, PageUp: 1, [back]: -1, ArrowDown: -1, PageDown: -1, Home: -9, End: 9 }[e.key]
    if (!by || e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    setUsed(true)
    engine.current?.step(by)
  }

  // the button at the end of a chapter goes to the next phase that has something in it
  const nextOf = (i) => {
    if (m.filled.length < 2) return null
    const at = m.filled.indexOf(i)
    const to = m.filled[(at + 1) % m.filled.length]
    const wraps = at === m.filled.length - 1
    return { to, text: wraps ? `Round again to ${PHASES[to].toLowerCase()}: ${m.chapters[to].part}` : `${PHASES[to]}: ${m.chapters[to].part}` }
  }
  const onNext = (to) => {
    visit(to)
    const top = band.current.getBoundingClientRect().top
    if (top < 0) {
      const slow = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      window.scrollTo({ top: window.scrollY + top - 24, behavior: slow ? 'smooth' : 'auto' })
    }
    heads.current[to]?.focus({ preventScroll: true })
  }

  const here = m.chapters[active]
  const vars = {
    '--sky': colors.sky,
    '--lit': colors.lit,
    '--shadow': colors.shadow,
    '--text': colors.text,
    '--accent': colors.accent,
    '--quiet': colors.quiet,
  }

  return (
    <div
      className={`${s.root} ${fonts}`}
      style={vars}
      dir={m.rtl ? 'rtl' : 'ltr'}
      data-moon-phases
      data-live={live || undefined}
      data-ready={ready || undefined}
    >
      <noscript>
        <style>{unscripted}</style>
      </noscript>
      <div className={s.stars} aria-hidden="true">
        <i style={{ boxShadow: STARS }} />
      </div>

      <main className={s.page}>
        <header className={s.head}>
          <h1 dir="auto" style={{ '--span': m.span }}>{m.name}</h1>
          {m.line && <p dir="auto">{m.line}</p>}
        </header>

        <div
          className={s.band}
          ref={band}
          style={{ '--p': m.start }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onClickCapture={onClickCapture}
        >
          <i className={s.probe} ref={probe} />
          <div className={s.wash} aria-hidden="true">
            <canvas ref={wash} width="1" height="1" />
          </div>
          <div className={s.rail} aria-hidden="true" />

          <nav aria-label="Chapters, one under each moon">
            <ol className={s.row}>
              {PHASES.map((name, i) => {
                const c = m.chapters[i]
                const moon = (
                  <span className={s.moon}>
                    <Shape phase={i} />
                    <canvas ref={(el) => void (still.current[i] = el)} width="1" height="1" aria-hidden="true" />
                  </span>
                )
                return (
                  <li key={name} className={s.slot} style={{ '--i': i }} data-empty={(!c && !none) || undefined} aria-hidden={c ? undefined : true}>
                    {c ? (
                      <a
                        href={`#${c.id}`}
                        draggable={false}
                        aria-current={active === i ? 'true' : undefined}
                        onClick={(e) => {
                          if (e.metaKey || e.ctrlKey || e.shiftKey) return
                          e.preventDefault()
                          visit(i)
                        }}
                      >
                        {moon}
                        <span className={s.name}>
                          {c.part}
                          <span className={s.unseen}>, {name}</span>
                        </span>
                      </a>
                    ) : (
                      moon
                    )}
                  </li>
                )
              })}
            </ol>
          </nav>

          <div
            className={s.ring}
            {...(none
              ? { 'aria-hidden': true }
              : {
                  role: 'slider',
                  tabIndex: live ? 0 : undefined,
                  'aria-label': 'Moon phase',
                  'aria-valuemin': 1,
                  'aria-valuemax': 8,
                  'aria-valuenow': active + 1,
                  'aria-valuetext': `${PHASES[active]}, phase ${active + 1} of 8. ${here?.part || ''}`,
                  onKeyDown: onKey,
                })}
          >
            <span className={s.moon}>
              <Shape phase={active} />
              <canvas ref={disc} width={N} height={N} aria-hidden="true" />
              <canvas ref={ghost} className={s.ghost} width={N} height={N} aria-hidden="true" />
            </span>
          </div>

          {m.filled.length > 1 && (
            <p className={s.hint} data-used={used || undefined} data-live-only aria-hidden="true">
              <span className={s.hintRow}>Slide the ring</span>
              <span className={s.hintPulled}>Slide the moons</span>
            </p>
          )}
        </div>

        {!none && (
          <div className={s.chapters} ref={chapters}>
            {m.chapters.map((c, i) => {
              if (!c) return null
              const next = nextOf(i)
              return (
                <Chapter
                  key={c.id}
                  c={c}
                  i={i}
                  on={active === i}
                  head={(el) => void (heads.current[i] = el)}
                  onEnter={() => visit(i)}
                  next={next?.text}
                  onNext={() => onNext(next.to)}
                />
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
