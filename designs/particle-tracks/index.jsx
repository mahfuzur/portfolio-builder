import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Caveat, Karla, Noto_Sans_Arabic, Noto_Sans_Hebrew, Space_Mono } from 'next/font/google'
import { Film, grain, hasCanvas } from './film'
import { layout, modeOf } from './layout'
import { model } from './model'
import Outline from './Outline'
import { Arrow, Ring } from './Pencil'
import Reading, { KindButton } from './Reading'
import s from './particle-tracks.module.css'

const mono = Space_Mono({ subsets: ['latin', 'latin-ext'], weight: ['400', '700'], variable: '--pt-mono' })
const text = Karla({ subsets: ['latin', 'latin-ext'], variable: '--pt-text' })
const hand = Caveat({ subsets: ['latin', 'latin-ext'], variable: '--pt-hand' })
// fetched only when the page has letters that need them
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], weight: 'variable', variable: '--pt-arabic', preload: false, adjustFontFallback: false })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], weight: 'variable', variable: '--pt-hebrew', preload: false, adjustFontFallback: false })
const FONTS = [mono, text, hand, arabic, hebrew].map((f) => f.variable).join(' ')

const COLORS = { film: '#121110', cream: '#efe7d3', faint: '#6f6a5f', yellow: '#f0c544', red: '#e0523f', paper: '#e9e2cf' }
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const CROSSING = 1300 // the beam's way across the first frame, in milliseconds
const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect
const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// A card laid on the film. It measures itself, keeps inside the print, and tells where its arrow starts.
function FilmCard({ place, plan, project, children, onTop, ...rest }) {
  const el = useRef(null)
  const [box, setBox] = useState(null)
  const { mode, height: H, beam, reach } = plan
  const under = mode === 'tablet'
  const lowest = under ? Math.round(beam + reach * 0.76 + 26) : 44
  const max = H - lowest - 14
  useIso(() => {
    const measure = () => {
      const h = el.current.offsetHeight
      const wish = under ? lowest : place.y + (project && place.y > beam ? -40 : 34)
      const y = Math.round(Math.max(lowest, Math.min(wish, H - 14 - h)))
      setBox((b) => (b && b.y === y && b.h === h ? b : { y, h }))
    }
    measure()
    const seen = new ResizeObserver(measure)
    seen.observe(el.current)
    return () => seen.disconnect()
  }, [H, beam, lowest, place.y, project, under])
  // the arrow runs from the nearest edge of the card to the ring; with the card right beside the event there is no need of one
  const x0 = place.cardX + place.cardW - place.x
  const beside = box && box.y < place.y + 26 && box.y + box.h > place.y - 26
  return (
    <>
      {box && !(beside && !under) && (
        <svg className={s.marks} style={{ insetInlineStart: place.x, top: place.y }} aria-hidden="true">
          {under ? (
            <Arrow x0={-34} y0={box.y - place.y - 6} x1={-15} y1={32} bow={-0.1} />
          ) : (
            <Arrow x0={x0 - 70} y0={box.y - place.y + (box.y > place.y ? -4 : box.h + 4)} x1={-30} y1={box.y > place.y ? 8 : -8} bow={box.y > place.y ? -0.3 : 0.3} />
          )}
        </svg>
      )}
      <section ref={el} {...rest} data-still-hand="" className={`${s.card} ${s.filmCard}`} style={{ insetInlineStart: place.cardX, width: place.cardW, top: box ? box.y : lowest, maxHeight: max }}>
        {children}
      </section>
    </>
  )
}

export default function ParticleTracks({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const colors = useMemo(() => {
    const c = { ...COLORS }
    for (const k of Object.keys(COLORS)) if (HEX.test(settings?.colors?.[k] || '')) c[k] = settings.colors[k]
    return c
  }, [settings])

  const root = useRef(null)
  const scroller = useRef(null)
  const canvas = useRef(null)
  const scanner = useRef(null)
  const bracket = useRef(null)
  const film = useRef(null)
  const buttons = useRef([])
  const wantFocus = useRef(null)
  const booted = useRef(false)
  const dragged = useRef(false)

  const [live, setLive] = useState(false) // the film can be drawn
  const [list, setList] = useState(false)
  const [size, setSize] = useState(null)
  const [noteH, setNoteH] = useState(0)
  const [fired, setFired] = useState([]) // events whose tracks are on the film
  const [opened, setOpened] = useState([]) // events whose card is out, oldest first
  const [lit, setLit] = useState(null)
  const [keyOut, setKeyOut] = useState(false)
  const [turned, setTurned] = useState(false)
  const [touched, setTouched] = useState(false)

  const plan = useMemo(() => size && layout(m, size.w, size.h, size.mode, noteH), [m, size, noteH])
  const phone = plan?.mode === 'phone'
  const cards = phone ? opened.slice(-1) : opened
  const sheet = phone && cards.length ? m.events[cards[0]] : null

  useIso(() => {
    if (hasCanvas()) setLive(true)
    else setList(true)
  }, [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.film
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  // sizes: of the window onto the film, and of the scanner's card
  useIso(() => {
    if (!live || list) return
    const measure = () => {
      const w = scroller.current.clientWidth
      const h = scroller.current.clientHeight
      if (!w || !h) return
      const mode = modeOf(w, root.current.clientHeight)
      setSize((v) => (v && v.w === w && v.h === h && v.mode === mode ? v : { w, h, mode }))
      if (!scanner.current.dataset.turned) setNoteH(scanner.current.offsetHeight)
    }
    measure()
    const seen = new ResizeObserver(measure)
    seen.observe(scroller.current)
    seen.observe(scanner.current)
    return () => seen.disconnect()
  }, [live, list])

  const along = useCallback(() => {
    const el = scroller.current
    return m.rtl ? el.scrollWidth - el.clientWidth - el.scrollLeft : el.scrollLeft
  }, [m])
  const panTo = useCallback(
    (x, quick) => {
      const el = scroller.current
      const most = el.scrollWidth - el.clientWidth
      const to = Math.max(0, Math.min(most, x))
      el.scrollTo({ left: m.rtl ? most - to : to, behavior: quick || isCalm() ? 'instant' : 'smooth' })
    },
    [m]
  )
  // bring an event and its card into the window, moving no more than needed
  const showEvent = useCallback(
    (id) => {
      const p = plan.events[id]
      const w = scroller.current.clientWidth
      const a = Math.max(0, p.start - (plan.mode === 'desktop' ? 14 : 0))
      const b = p.start + p.cell
      const at = along()
      if (plan.mode === 'phone' || b - a > w - 8) panTo(plan.mode === 'phone' ? (a + b) / 2 - w / 2 : a)
      else if (at > a) panTo(a - (w - (b - a)) * 0.3)
      else if (at + w < b) panTo(b - w + (w - (b - a)) * 0.3)
    },
    [plan, along, panTo]
  )

  // the film itself
  useEffect(() => {
    if (!live || list) return
    const f = new Film(canvas.current, colors)
    film.current = f
    canvas.current.parentElement.style.setProperty('--grain', `url(${grain(colors.cream)})`)
    return () => {
      f.destroy()
      film.current = null
    }
  }, [live, list, colors])

  const follow = useCallback(() => {
    const el = scroller.current
    if (!el || !film.current) return
    film.current.view(el.scrollLeft, el.scrollLeft + el.clientWidth)
    if (bracket.current) {
      bracket.current.style.left = `${(el.scrollLeft / el.scrollWidth) * 100}%`
      bracket.current.style.width = `${(el.clientWidth / el.scrollWidth) * 100}%`
    }
  }, [])

  const latest = useRef({})
  latest.current = { fired, lit }
  useEffect(() => {
    const f = film.current
    if (!f || !plan) return
    f.shown = new Set(latest.current.fired)
    f.lit = latest.current.lit
    f.beamed = booted.current
    f.scene(plan, m.rtl)
    if (m.rtl && !booted.current) panTo(0, true)
    follow()
    if (booted.current) return
    // the opening: the beam crosses the frame, and the first collision fires on its own
    const calm = isCalm()
    const frame = scroller.current.clientWidth
    const first = settings?.opening !== false && plan.events[0]
    const timer = setTimeout(
      () => {
        booted.current = true
        f.cross(calm ? 0 : CROSSING, frame)
        if (first) at = setTimeout(() => open(0, true), calm ? 0 : (CROSSING * first.x) / frame)
      },
      calm ? 0 : 200
    )
    let at
    return () => clearTimeout(timer) || (!booted.current && clearTimeout(at))
    // `open` only sets state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, m, live, list, colors, follow, panTo, settings])

  useEffect(() => film.current?.show(fired, isCalm()), [fired])
  useEffect(() => film.current?.light(lit), [lit])

  const open = (id, itself) => {
    setFired((v) => (v.includes(id) ? v : [...v, id]))
    // on a phone the card would cover the first picture, so the opening leaves it folded
    if (itself && window.innerWidth < 640) return
    setOpened((v) => [...v.filter((k) => k !== id), id])
    if (itself) return
    setKeyOut(false)
    setTouched(true)
    wantFocus.current = id
    showEvent(id)
  }
  const close = (id) => {
    setOpened((v) => (phone ? [] : v.filter((k) => k !== id)))
    buttons.current[id]?.focus({ preventScroll: true })
  }
  useEffect(() => {
    if (wantFocus.current === null) return
    const el = root.current.querySelector(`#pt-card-${wantFocus.current}`)
    if (el) el.focus({ preventScroll: true })
    wantFocus.current = null
  }, [opened])

  const onKey = (e) => {
    if (e.key === 'Escape') {
      const inside = e.target.closest?.('[data-event]')
      if (turned && scanner.current.contains(e.target)) setTurned(false)
      else if (inside) close(+inside.dataset.event)
      else if (keyOut) setKeyOut(false)
      else if (cards.length) close(cards[cards.length - 1])
      else if (lit) setLit(null)
      else return
      e.preventDefault()
    } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target.dataset?.knot) {
      const by = (e.key === 'ArrowRight') === !m.rtl ? 1 : -1
      const to = buttons.current[+e.target.dataset.knot + by]
      if (to) {
        e.preventDefault()
        to.focus({ preventScroll: true })
      }
    }
  }

  // dragging the film with the mouse; fingers use the browser's own panning
  const drag = (e) => {
    dragged.current = false
    if (e.pointerType !== 'mouse' || e.button || e.target.closest('[data-still-hand]')) return
    const el = scroller.current
    const x0 = e.clientX
    const from = el.scrollLeft
    let last = x0
    let speed = 0
    let id = 0
    const move = (v) => {
      if (Math.abs(v.clientX - x0) > 5 && !dragged.current) {
        dragged.current = true
        el.dataset.held = ''
      }
      if (!dragged.current) return
      speed = 0.7 * (last - v.clientX) + 0.3 * speed
      last = v.clientX
      el.scrollLeft = from + x0 - v.clientX
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      delete el.dataset.held
      if (!dragged.current || isCalm()) return
      const glide = () => {
        speed *= 0.93
        if (Math.abs(speed) < 0.6 || !el.isConnected) return
        el.scrollLeft += speed
        id = requestAnimationFrame(glide)
      }
      id = requestAnimationFrame(glide)
      el.addEventListener('pointerdown', () => cancelAnimationFrame(id), { once: true })
      el.addEventListener('wheel', () => cancelAnimationFrame(id), { once: true, passive: true })
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  // a wheel turns the film sideways, unless it is over a card that scrolls or the page itself does
  useEffect(() => {
    const el = scroller.current
    if (!live || list || !el) return
    const wheel = (e) => {
      if (e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return
      const card = e.target.closest('[data-still-hand]')
      if (card && card.scrollHeight > card.clientHeight + 1) return
      if (document.documentElement.scrollHeight > window.innerHeight + 1) return
      e.preventDefault()
      el.scrollLeft += (m.rtl ? -1 : 1) * e.deltaY * (e.deltaMode === 1 ? 30 : 1)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [live, list, m])

  const light = (kind) => setLit(kind)
  const litKind = m.kinds.find((k) => k.id === lit)
  const middle = () => along() + scroller.current.clientWidth * (phone ? 0.5 : 0.55)
  // the next or the last event from where the window is; with a sheet out, its neighbour
  const step = (by) => {
    const ids = plan.events.map((p) => p.id)
    if (sheet) {
      const to = ids[sheet.id + by]
      if (to !== undefined) open(to)
      return
    }
    const mid = middle()
    const near = plan.events.reduce((a, p) => (Math.abs(p.start + p.cell / 2 - mid) < Math.abs(a.start + a.cell / 2 - mid) ? p : a)).id
    const to = Math.max(0, Math.min(ids.length - 1, near + by))
    const p = plan.events[to]
    panTo(p.start + p.cell / 2 - scroller.current.clientWidth * 0.5)
  }
  const nextLit = () => {
    const mid = middle()
    const ahead = litKind.in.find((id) => plan.events[id].start + plan.events[id].cell / 2 > mid + 20)
    const p = plan.events[ahead ?? litKind.in[0]]
    panTo(p.start + p.cell / 2 - scroller.current.clientWidth * (phone ? 0.5 : 0.55))
  }
  const scrub = (e) => {
    const row = e.currentTarget
    const go = (x) => {
      const box = row.getBoundingClientRect()
      const el = scroller.current
      el.scrollTo({ left: ((x - box.left) / box.width) * el.scrollWidth - el.clientWidth / 2, behavior: 'instant' })
    }
    go(e.clientX)
    const move = (v) => go(v.clientX)
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  const vars = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]))
  const cardProps = (e) => ({ id: `pt-card-${e.id}`, 'data-event': e.id, tabIndex: -1, 'aria-labelledby': `pt-head-${e.id}` })
  const reading = (e) => <Reading e={e} m={m} lit={lit} onLight={light} onClose={() => close(e.id)} onGo={(id) => open(id)} headId={`pt-head-${e.id}`} />
  const shift = sheet && plan ? Math.max(0, plan.events[sheet.id].y - root.current.clientHeight * 0.23) : 0
  const wide = plan ? plan.width > size.w + 1 : false
  const second = plan?.events[1]

  return (
    <div ref={root} className={`${s.root} ${FONTS}`} style={vars} data-mode={size?.mode} onKeyDown={onKey}>
      {/* the plain list: what is on the page before the film is, and all of it when scripts or canvas are missing */}
      <Outline m={m} className={live && !list ? s.printed : live || list ? s.shown : s.waiting}>
        {live && (
          <button type="button" className={s.back} onClick={() => setList(false)}>
            Back to the film
          </button>
        )}
      </Outline>
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: `.${s.waiting}{animation:none!important;visibility:visible!important}` }} />
      </noscript>

      {live && !list && (
        <main className={s.frame}>
          <div ref={scroller} className={s.scroller} data-wide={wide || undefined} onScroll={follow} onPointerDown={drag} onClickCapture={(e) => dragged.current && (e.stopPropagation(), e.preventDefault(), (dragged.current = false))}>
            <div className={s.plane} dir={m.rtl ? 'rtl' : 'ltr'} style={{ width: plan?.width, transform: `translateY(${-shift}px)` }}>
              <div ref={canvas} className={s.canvas} aria-hidden="true" />

              <section ref={scanner} data-still-hand="" data-turned={turned || undefined} className={`${s.card} ${s.scanner}`} style={{ maxHeight: size ? size.h - 60 : undefined }}>
                <svg className={s.clip} viewBox="0 0 26 58" aria-hidden="true">
                  <path d="M7 17V44a6 6 0 0 0 12 0V12a8.5 8.5 0 0 0-17 0V46" />
                </svg>
                <h1 dir="auto">{m.name}</h1>
                {!turned && m.line && (
                  <p className={s.line} dir="auto">
                    {m.line}
                  </p>
                )}
                {[m.label !== m.line && m.label, m.where].filter(Boolean).length > 0 && (
                  <p className={s.role} dir="auto">
                    {[m.label !== m.line && m.label, m.where].filter(Boolean).join(' · ')}
                  </p>
                )}
                {turned && (
                  <div className={s.notes}>
                    {m.notes.map(([head, body], i) => (
                      <div key={i}>
                        {head && <h2>{head}</h2>}
                        <p className={s.lines} dir="auto">
                          {body}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                {m.notes.length > 0 && (
                  <button type="button" className={s.turn} aria-expanded={turned} onClick={() => setTurned(!turned)}>
                    {turned ? 'Turn back' : 'Turn the card over'}
                  </button>
                )}
              </section>

              {plan?.study.length > 0 && (
                <section className={s.study} aria-label="Education">
                  <ul>
                    {plan.study.map((e, i) => (
                      <li key={i} style={{ top: e.y }}>
                        <b dir="auto">{e.what}</b>
                        <span dir="auto">
                          {e.where}
                          {e.where && e.when && ', '}
                          <bdi dir="ltr">{e.when}</bdi>
                        </span>
                      </li>
                    ))}
                    {plan.more > 0 && (
                      <li style={{ top: plan.study[plan.study.length - 1].y + 30 }}>
                        <span>
                          <bdi dir="ltr">{plan.more} more in the List</bdi>
                        </span>
                      </li>
                    )}
                  </ul>
                </section>
              )}

              {plan && (
                <ol className={s.events} aria-label="Events in the order of the beam">
                  {plan.events.map((p) => {
                    const e = m.events[p.id]
                    const isOpen = cards.includes(p.id)
                    const isFired = fired.includes(p.id)
                    return (
                      <li key={p.id}>
                        <button
                          ref={(el) => {
                            buttons.current[p.id] = el
                          }}
                          type="button"
                          data-knot={p.id}
                          className={s.knot}
                          style={{ insetInlineStart: p.x, top: p.y }}
                          aria-expanded={isOpen}
                          aria-controls={isOpen ? `pt-card-${p.id}` : undefined}
                          onClick={() => (isOpen ? close(p.id) : open(p.id))}
                          onFocus={(ev) => ev.target.matches(':focus-visible') && showEvent(p.id)}
                        >
                          <span className={s.title} data-under={(isOpen && plan.mode === 'desktop') || undefined}>
                            {e.when && (
                              <i>
                                <bdi dir="ltr">{e.when}</bdi>
                              </i>
                            )}
                            <span dir="auto">{e.title}</span>
                          </span>
                        </button>
                        {isFired && (
                          <svg className={s.marks} style={{ insetInlineStart: p.x, top: p.y }} aria-hidden="true">
                            <Ring id={p.id} />
                          </svg>
                        )}
                        {(isFired || lit) &&
                          p.ends.map(
                            (l) =>
                              (isFired || l.kind === lit) && (
                                <span key={l.n} aria-hidden="true" className={s.end} data-lit={lit ? l.kind === lit : undefined} style={{ insetInlineStart: p.x + l.x, top: p.y + l.y }}>
                                  <b>{l.n}</b> <span dir="auto">{l.text}</span>
                                </span>
                              )
                          )}
                        {!isOpen && e.outcomes.length > 0 && (
                          <ul className={s.sr}>
                            {e.outcomes.map((t, i) => (
                              <li key={i}>{t.text}</li>
                            ))}
                          </ul>
                        )}
                        {isOpen && !phone && (
                          <FilmCard place={p} plan={plan} project={e.type !== 'job'} {...cardProps(e)}>
                            {reading(e)}
                          </FilmCard>
                        )}
                      </li>
                    )
                  })}
                </ol>
              )}

              {second && plan.mode === 'desktop' && !touched && (
                <p className={s.hint} aria-hidden="true" style={{ insetInlineStart: second.start - 24, top: plan.beam - 156 }}>
                  <bdi dir="ltr">drag the film along,</bdi>
                  <br />
                  <bdi dir="ltr">open any bright knot</bdi>
                  <svg className={s.marks} style={{ insetInlineStart: 96, top: 58 }}>
                    <Arrow x0={0} y0={0} x1={96} y1={34} bow={-0.22} />
                  </svg>
                </p>
              )}
              {plan && m.next && (
                <div className={s.next} style={{ insetInlineStart: plan.endX + 14, top: plan.beam, width: plan.end - 44 }}>
                  <p>
                    <b>Next</b>
                    <span dir="auto">{m.next}</span>
                  </p>
                  <svg className={s.marks} style={{ insetInlineStart: 0, top: 0 }} aria-hidden="true">
                    <Arrow className={`${s.pencil} ${s.redPencil}`} x0={10} y0={22} x1={plan.end - 70} y1={16} bow={-0.08} />
                  </svg>
                </div>
              )}
            </div>
          </div>

          {litKind && (
            <div className={s.lit} role="status">
              <span>
                <b>
                  {litKind.shape}
                  {litKind.group !== undefined && `, ${litKind.means}`}
                </b>{' '}
                {litKind.count === 0 ? 'no entry on this film names it' : `${litKind.count} on the film${litKind.id === 'v' ? '' : `, in ${litKind.in.length} ${litKind.in.length === 1 ? 'event' : 'events'}`}`}
              </span>
              {wide && litKind.in.length > 1 && (
                <button type="button" onClick={nextLit}>
                  Next one
                </button>
              )}
              <button type="button" onClick={() => setLit(null)}>
                Put out
              </button>
            </div>
          )}

          {sheet && (
            <section {...cardProps(sheet)} key={sheet.id} dir={m.rtl ? 'rtl' : 'ltr'} className={`${s.card} ${s.sheet}`}>
              {reading(sheet)}
            </section>
          )}
          {keyOut && (
            <section id="pt-key" dir={m.rtl ? 'rtl' : 'ltr'} className={`${s.card} ${s.keyCard}`} aria-label="Track key">
              <div className={s.cardTop}>
                <p>Track key</p>
                <button type="button" className={s.close} onClick={() => setKeyOut(false)} aria-label="Close the track key">
                  <svg viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M4 4.5L16 16M15.5 4L4.5 16" />
                  </svg>
                </button>
              </div>
              <div className={s.key}>
                {m.kinds.map((k) => (
                  <div key={k.id}>
                    <KindButton kind={k} lit={lit} onLight={light} />
                    {k.words?.length > 0 && (
                      <p className={s.words} dir="auto">
                        {k.words.join(', ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              <p className={s.faintNote} dir="auto">Faint tracks are the film's own. They stand for nothing.</p>
            </section>
          )}

          <footer className={s.strip} dir={m.rtl ? 'rtl' : 'ltr'}>
            {wide && (
              <div className={s.edge} dir="ltr">
                <button type="button" className={s.step} onClick={() => step(m.rtl ? 1 : -1)} aria-label={m.rtl ? 'Next event' : 'Previous event'}>
                  ◂
                </button>
                <div className={s.places} aria-hidden="true" onPointerDown={scrub}>
                  {plan.events.map((p) => (
                    <i key={p.id} data-job={m.events[p.id].type === 'job' || undefined} data-on={fired.includes(p.id) || undefined} data-lit={litKind?.in.includes(p.id) || undefined} style={{ left: `${((m.rtl ? plan.width - p.x : p.x) / plan.width) * 100}%` }} />
                  ))}
                  <span ref={bracket} />
                </div>
                <button type="button" className={s.step} onClick={() => step(m.rtl ? -1 : 1)} aria-label={m.rtl ? 'Previous event' : 'Next event'}>
                  ▸
                </button>
              </div>
            )}
            <div className={s.data}>
              {m.events.length > 0 && (
                <p dir="ltr">
                  {m.events.length} {m.events.length === 1 ? 'event' : 'events'}
                  {m.span && <span>{m.span}</span>}
                </p>
              )}
              <div className={s.tools}>
                {m.kinds.length > 0 && (
                  <button type="button" aria-expanded={keyOut} aria-controls={keyOut ? 'pt-key' : undefined} onClick={() => (setKeyOut(!keyOut), phone && setOpened([]))}>
                    Track key
                  </button>
                )}
                <button type="button" onClick={() => setList(true)}>
                  List
                </button>
              </div>
              {m.links.length > 0 && (
                <nav aria-label="Contact" className={s.links}>
                  {m.links.map(([kind, label, href], i) => (
                    <a key={i} href={href} title={kind === label ? undefined : kind}>
                      {label}
                    </a>
                  ))}
                </nav>
              )}
            </div>
          </footer>
        </main>
      )}
    </div>
  )
}
