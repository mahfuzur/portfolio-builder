import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { deck, presses } from './model'
import { fonts } from './fonts'
import Slide from './Slide'
import s from './slide-deck.module.css'

const HEX = /^#[0-9a-f]{6}$/i
const COLORS = ['surround', 'slide', 'ink', 'band', 'marker']
// black or white, whichever reads better on the given colour
const onto = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? '#1c1d21' : '#ffffff'
}

// ten slides may all be headed "Designer"; with the employer beside it they can be told apart
const called = (x) => (x.kind === 'job' && x.place ? `${x.title}, ${x.place}` : x.title)

const Arrow = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true" className={s.arrow}>
    <path d="M2 10h15M11 4l6 6-6 6" />
  </svg>
)

export default function SlideDeck({ resume, settings }) {
  const m = useMemo(() => deck(resume, settings), [resume, settings])
  const { slides } = m
  const total = slides.length
  const marks = useMemo(() => slides.map((x) => x.first), [slides])

  const [live, setLive] = useState(false) // false while the page is only the stack of slides the build wrote
  const [builds, setBuilds] = useState(settings?.builds !== false)
  const [pos, setPos] = useState({ i: 0, shown: 0 })
  const [open, setOpen] = useState(settings?.notes === 'open')
  const [pulled, setPulled] = useState(false) // the notes slide out when they are opened, not again on every slide
  const [over, setOver] = useState(false)
  const [keys, setKeys] = useState(true)
  const [now, setNow] = useState(m.latest)
  const [said, setSaid] = useState('')

  const root = useRef(null)
  const stage = useRef(null)
  const grid = useRef(null)
  const allButton = useRef(null)
  const back = useRef(false) // whether focus returns to the overview button
  const here = useRef(pos)
  here.current = pos

  const steps = useCallback((i) => (builds ? presses(slides[i]) : 0), [builds, slides])

  // `whole` shows the slide with all its points: every way of arriving does, except pressing on from the slide before
  const go = useCallback(
    (i, whole = true) => {
      const to = Math.max(0, Math.min(total - 1, i))
      if (to === here.current.i && !whole) return
      here.current = { i: to, shown: whole ? steps(to) : 0 }
      setPos(here.current)
      setKeys(false)
      setPulled(false)
      setSaid(`Slide ${to + 1} of ${total}: ${called(slides[to])}`)
      window.history.replaceState(window.history.state, '', to ? `#slide-${to + 1}` : window.location.pathname + window.location.search)
      window.scrollTo(0, 0)
    },
    [slides, steps, total]
  )
  const forward = useCallback(() => {
    const { i, shown } = here.current
    if (shown < steps(i)) {
      here.current = { i, shown: shown + 1 }
      setPos(here.current)
      setKeys(false)
    } else if (i < total - 1) go(i + 1, false)
  }, [go, steps, total])
  const backward = useCallback(() => {
    const { i, shown } = here.current
    if (shown > 0 && steps(i)) {
      here.current = { i, shown: shown - 1 }
      setPos(here.current)
    } else if (i > 0) go(i - 1)
  }, [go, steps])
  const toggleNotes = useCallback(() => {
    setPulled(true)
    setOpen((v) => !v)
  }, [])
  const closeAll = useCallback((i) => {
    back.current = true
    setOver(false)
    if (i !== undefined) go(i)
  }, [go])

  useEffect(() => {
    const today = new Date()
    setNow(Math.max(m.latest, today.getFullYear() + today.getMonth() / 12))
    setLive(true)
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const settle = () => {
      const on = settings?.builds !== false && !calm.matches
      setBuilds(on)
      if (!on) setPos((p) => ({ ...p, shown: 0 }))
    }
    settle()
    calm.addEventListener('change', settle)
    const read = () => {
      const n = Number(window.location.hash.match(/^#slide-(\d+)$/)?.[1])
      if (n > 1 && n <= total) setPos({ i: n - 1, shown: settings?.builds !== false && !calm.matches ? presses(slides[n - 1]) : 0 })
    }
    read()
    window.addEventListener('hashchange', read)
    return () => {
      calm.removeEventListener('change', settle)
      window.removeEventListener('hashchange', read)
    }
  }, [m, settings, slides, total])

  // the page behind the deck takes its colour, so nothing else shows when the page is pulled past its end
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--surround')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      const onControl = e.target.closest?.('a, button')
      if (k === 'o' || (over && k === 'Escape')) return e.preventDefault(), over ? closeAll() : setOver(true)
      if (over) {
        const all = [...grid.current.querySelectorAll('button[data-n]')]
        const at = all.indexOf(document.activeElement)
        const cols = all.filter((b) => b.offsetTop === all[0].offsetTop).length
        const side = m.rtl ? -1 : 1
        const by = { ArrowRight: side, ArrowLeft: -side, ArrowDown: cols, ArrowUp: -cols }[k]
        let to = by ? (at < 0 ? pos.i : at + by) : k === 'Home' ? 0 : k === 'End' ? all.length - 1 : -1
        if (k === 'ArrowDown' && to >= all.length && Math.floor(at / cols) < Math.floor((all.length - 1) / cols)) to = all.length - 1
        if (by || to >= 0) {
          e.preventDefault()
          all[to]?.focus()
        }
        return
      }
      if (k === 'n') return e.preventDefault(), toggleNotes()
      if (k === '?') return setKeys((v) => !v)
      if (k === ' ' && onControl) return
      const next = m.rtl ? 'ArrowLeft' : 'ArrowRight'
      const prev = m.rtl ? 'ArrowRight' : 'ArrowLeft'
      if (k === next || k === 'PageDown' || (k === ' ' && !e.shiftKey)) return e.preventDefault(), forward()
      if (k === prev || k === 'PageUp' || k === ' ') return e.preventDefault(), backward()
      if (k === 'Home') return e.preventDefault(), go(0)
      if (k === 'End') return e.preventDefault(), go(total - 1)
      if (open && (k === 'ArrowDown' || k === 'ArrowUp')) {
        const strip = stage.current.querySelector('[data-here] [data-strip]')
        if (strip && strip.scrollHeight > strip.clientHeight) {
          e.preventDefault()
          strip.scrollTop += k === 'ArrowDown' ? 60 : -60
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [backward, closeAll, forward, go, m, open, over, pos.i, toggleNotes, total])

  // the overview opens on the slide being shown, and closes back to its button
  useEffect(() => {
    if (over) grid.current.querySelector('[aria-current]')?.focus()
    else if (back.current) {
      back.current = false
      allButton.current?.focus({ preventScroll: true })
    }
  }, [over])

  // a swipe turns a whole slide; a tap or a click on the slide does what the next key does
  const touch = useRef(null)
  const swiped = useRef(false)
  const onTouchStart = (e) => {
    swiped.current = false
    touch.current = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null
  }
  const onTouchEnd = (e) => {
    if (!touch.current) return
    const dx = e.changedTouches[0].clientX - touch.current[0]
    const dy = e.changedTouches[0].clientY - touch.current[1]
    touch.current = null
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.5) return
    swiped.current = true
    const on = dx < 0 !== m.rtl
    if (on ? here.current.i < total - 1 : here.current.i > 0) go(here.current.i + (on ? 1 : -1))
  }
  const onClick = (e) => {
    if (swiped.current) return void (swiped.current = false)
    if (e.target.closest('a, button') || String(window.getSelection())) return
    forward()
  }

  const style = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]
  if (style['--band']) style['--on-band'] = onto(style['--band'])
  if (style['--marker']) style['--on-marker'] = onto(style['--marker'])

  const atEnd = pos.i === total - 1 && pos.shown >= steps(pos.i)
  const atStart = pos.i === 0

  return (
    <div ref={root} className={`${s.deck} ${fonts}`} style={style} dir={m.rtl ? 'rtl' : 'ltr'} data-live={live || undefined} data-open={open || undefined} data-pull={pulled || undefined} data-over={over || undefined}>
      <main ref={stage} className={s.stage} inert={over || undefined}>
        {live && <p className={s.sr}>A slide deck of {total} slides. Right and left arrow keys move through it, N opens the speaker notes, O shows every slide.</p>}
        {slides.map((x, i) => {
          const on = i === pos.i
          const shown = live && on && steps(i) ? pos.shown : x.points.length || 1
          return (
            <section key={i} id={`slide-${i + 1}`} className={s.sheet} aria-labelledby={`slide-${i + 1}-title`} data-here={on || undefined}>
              <div className={s.front} onClick={live ? onClick : undefined} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
                <Slide slide={x} n={i + 1} marks={marks} name={m.name} shown={shown} now={now} onGo={live ? go : undefined} onRestart={live ? () => go(0) : undefined} />
              </div>
              <aside id={`notes-${i + 1}`} className={s.notes} aria-label={`Notes for slide ${i + 1}`}>
                <div data-strip="" tabIndex={live && open ? 0 : undefined}>
                  <div>
                    {x.notes.map((para, k) => (
                      <p key={k} dir="auto">
                        {para.map((y, j) => (
                          <span key={j}>
                            {/* what the slide headlines is marked in the notes as its point appears */}
                            {y.p >= 0 ? <mark data-on={x.points.length === 1 || y.p < shown || undefined}>{y.t}</mark> : y.t}{' '}
                          </span>
                        ))}
                      </p>
                    ))}
                  </div>
                </div>
              </aside>
            </section>
          )
        })}
        {live && (
          <div className={s.bar}>
            <button type="button" className={s.tab} aria-expanded={open} aria-controls={`notes-${pos.i + 1}`} onClick={toggleNotes}>
              Notes
              <i aria-hidden="true" />
            </button>
            <div className={s.keys} data-on={keys || undefined}>
              <p data-for="keys">
                <span><kbd>{m.rtl ? '←' : '→'}</kbd> next</span>
                <span><kbd>{m.rtl ? '→' : '←'}</kbd> back</span>
                <span><kbd>N</kbd> notes</span>
                <span><kbd>O</kbd> all slides</span>
              </p>
              <p data-for="touch">Tap for the next point, swipe for the next slide</p>
            </div>
            <div className={s.moves}>
              <button type="button" className={s.back} aria-disabled={atStart} aria-label="Back" onClick={backward}>
                <Arrow />
              </button>
              <span className={s.count} dir="ltr" aria-hidden="true">
                {pos.i + 1} of {total}
              </span>
              <button type="button" className={s.forth} aria-disabled={atEnd} onClick={forward}>
                Next <Arrow />
              </button>
              <button type="button" ref={allButton} className={s.all} aria-label="All slides" onClick={() => setOver(true)}>
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M1 3h8v6H1zM11 3h8v6h-8zM1 11h8v6H1zM11 11h8v6h-8z" />
                </svg>
              </button>
            </div>
          </div>
        )}
        <p className={s.sr} aria-live="polite">
          {said}
        </p>
      </main>

      {over && (
        <div className={s.over} role="dialog" aria-modal="true" aria-label="All slides">
          <header>
            <h2>All {total} slides</h2>
            <button type="button" onClick={() => closeAll()}>
              Close
            </button>
          </header>
          <ol ref={grid}>
            {slides.map((x, i) => (
              <li key={i}>
                <button type="button" data-n={i + 1} aria-current={i === pos.i || undefined} aria-label={`Slide ${i + 1}: ${called(x)}`} onClick={() => closeAll(i)}>
                  <Slide thumb slide={x} n={i + 1} marks={marks} name={m.name} shown={x.points.length || 1} now={now} />
                  <span aria-hidden="true">
                    <b>{i + 1}</b> <bdi>{called(x)}</bdi>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}
