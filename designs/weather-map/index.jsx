import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Chivo, Chivo_Mono } from 'next/font/google'
import Chart from './Chart'
import Rose from './Rose'
import Synopsis, { Links, Printed } from './Synopsis'
import { buildModel, stopAt } from './model'
import { survey } from './field'
import s from './weather-map.module.css'

const chivo = Chivo({ subsets: ['latin', 'latin-ext'], variable: '--font-chart' })
const mono = Chivo_Mono({ subsets: ['latin', 'latin-ext'], variable: '--font-synopsis' })

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { paper: '--paper', sea: '--sea', land: '--land', ink: '--ink', cold: '--cold', warm: '--warm' }
const OPENING = 3000

// the chart as it is built, before the browser has said how much room there is
const BUILT = { W: 860, H: 720 }
const builtBoxes = (m) => {
  const list = [
    { x: 16, y: 16, w: 330, h: 190 },
    m.rose.length && { x: 16, y: 578, w: 280, h: 126 },
    m.links.length && { x: 604, y: 548, w: 240, h: 156 },
  ].filter(Boolean)
  return m.rtl ? list.map((b) => ({ ...b, x: BUILT.W - b.x - b.w })) : list
}

export default function WeatherMap({ resume, settings }) {
  // the visitor's own date, known only in the browser: "now" is wherever they are
  const [clock, setClock] = useState(null)
  const m = useMemo(() => buildModel(resume, settings, clock), [resume, settings, clock])
  const [size, setSize] = useState(null)
  const land = useMemo(() => (size ? survey(m, size.W, size.H, size.boxes) : survey(m, BUILT.W, BUILT.H, builtBoxes(m))), [m, size])
  const live = Boolean(clock && size)

  const [t, setT] = useState(m.tMax)
  const [focus, setFocus] = useState(null)
  const [busy, setBusy] = useState(false)
  const drawn = useRef(m.tMax) // the time the chart shows, which follows the handle
  const painter = useRef(null)
  const sim = useRef({ goal: m.tMax, raf: 0, last: 0, from: 0, open: -1 })
  const rootRef = useRef(null)
  const sheetRef = useRef(null)
  const scaleRef = useRef(null)
  const panelRef = useRef(null)

  const stop = m.stops[stopAt(m, t)]
  const many = m.stops.length > 1

  const tick = useCallback((now) => {
    const k = sim.current
    const dt = Math.min(50, now - (k.last || now - 16))
    k.last = now
    if (k.open >= 0) {
      k.open = Math.min(1, k.open + dt / OPENING)
      const q = k.open
      const ease = q < 0.5 ? 2 * q * q : 1 - 2 * (1 - q) ** 2
      k.goal = k.from + (k.to - k.from) * ease
      setT(k.goal)
      if (q === 1) {
        k.open = -1
        setBusy(false)
      }
    }
    // the weather settles about half a second behind the handle
    const gap = k.goal - drawn.current
    drawn.current = Math.abs(gap) < 0.003 && k.open < 0 ? k.goal : drawn.current + gap * (1 - Math.exp(-dt / 170))
    painter.current?.(drawn.current)
    if (drawn.current !== k.goal || k.open >= 0) k.raf = requestAnimationFrame(tick)
    else k.raf = 0
  }, [])

  const go = useCallback(
    (to) => {
      const k = sim.current
      k.open = -1
      setBusy(false)
      k.goal = to
      setT(to)
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        drawn.current = to
        painter.current?.(to)
      } else if (!k.raf) {
        k.last = 0
        k.raf = requestAnimationFrame(tick)
      }
    },
    [tick]
  )

  useEffect(() => {
    const d = new Date()
    setClock(d.getFullYear() + (d.getMonth() + d.getDate() / 32) / 12)
    const k = sim.current
    return () => {
      cancelAnimationFrame(k.raf)
      k.raf = 0
    }
  }, [])

  // how much room the chart has, and where the boxes on it stand
  useEffect(() => {
    const sheet = sheetRef.current
    const marked = () => [...sheet.parentElement.querySelectorAll('[data-box]')]
    const read = () => {
      const a = sheet.getBoundingClientRect()
      const W = Math.round(a.width)
      const H = Math.round(a.height)
      if (W < 50 || H < 50) return
      const boxes = marked()
        .map((el) => el.getBoundingClientRect())
        .filter((b) => b.width && b.bottom > a.top + 1)
        .map((b) => ({ x: Math.round(b.left - a.left), y: Math.round(b.top - a.top), w: Math.round(b.width), h: Math.round(b.height) }))
      const scale = scaleRef.current ? scaleRef.current.clientWidth * 0.93 : W
      const next = { W, H, boxes, scale }
      setSize((old) => (old && JSON.stringify(old) === JSON.stringify(next) ? old : next))
    }
    read()
    const watch = new ResizeObserver(read)
    watch.observe(sheet)
    marked().forEach((el) => watch.observe(el))
    document.fonts?.ready.then(read)
    return () => watch.disconnect()
  }, [])

  // the opening: the whole career crosses the map once, and then the slider is the visitor's
  const opened = useRef(false)
  useEffect(() => {
    if (!live || opened.current) return
    opened.current = true
    const k = sim.current
    k.goal = m.tMax
    drawn.current = m.tMax
    const still = settings?.opening === false || m.stops.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (still) {
      setT(m.tMax)
      painter.current?.(m.tMax)
      return
    }
    Object.assign(k, { from: m.t0, to: m.tMax, open: 0, last: 0, goal: m.t0 })
    drawn.current = m.t0
    painter.current?.(m.t0)
    setT(m.t0)
    setBusy(true)
    cancelAnimationFrame(k.raf)
    k.raf = requestAnimationFrame(tick)
  }, [live, m, settings, tick])

  // the page behind the chart is the same paper
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(rootRef.current).getPropertyValue('--paper')
    return () => {
      document.body.style.background = before
    }
  }, [])

  // a new synopsis is read from its first line
  const page = busy ? 'now' : focus ? `${focus.kind}-${focus.i}` : stop.y
  useEffect(() => {
    panelRef.current?.scrollTo(0, 0)
  }, [page])

  const step = useCallback(
    (by) => {
      setFocus(null)
      const at = stopAt(m, sim.current.goal)
      go(m.stops[Math.min(m.stops.length - 1, Math.max(0, at + by))].t)
    },
    [go, m]
  )
  const onKeyDown = (e) => {
    const right = m.rtl ? -1 : 1
    const by = { ArrowRight: right, ArrowLeft: -right, ArrowUp: 1, ArrowDown: -1, PageUp: 5, PageDown: -5, Home: -1e4, End: 1e4 }[e.key]
    if (!by || e.altKey || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    step(by)
  }

  const pick = useCallback(
    (kind, i) => {
      setFocus({ kind, i })
      const e = kind === 'system' ? m.systems[i] : kind === 'front' ? m.fronts[i] : null
      const now = stopAt(m, sim.current.open >= 0 ? m.tMax : sim.current.goal)
      let to = now
      if (kind === 'system') {
        const y = m.stops[now].y
        // stay if it is on the chart already, or else go to its first full year
        if (y < e.from || y > e.to) to = stopAt(m, Math.min(e.to, e.from + 1) + 0.5)
      } else if (kind === 'front') to = stopAt(m, e.at + 0.5)
      else if (kind === 'side') to = m.stops.length - 1
      go(m.stops[to].t)
    },
    [go, m]
  )
  const back = () => setFocus(null)

  // which stations carry a name: the systems on the chart, and the ones on either side of them in time
  const show = useMemo(() => {
    const on = m.systems.map((x) => x.from <= stop.y && x.to >= stop.y)
    const prev = m.systems.findLastIndex((x, i) => !on[i] && x.to < stop.y)
    const next = m.systems.findIndex((x, i) => !on[i] && x.from > stop.y)
    return m.systems.map((x, i) => (on[i] ? 'on' : i === prev ? 'past' : i === next ? 'next' : x.to < stop.y ? 'gone' : 'later'))
  }, [m, stop.y])

  const said = m.systems.filter((_, i) => show[i] === 'on').map((x) => x.name)
  const span = m.tMax - m.t0
  const every = useMemo(() => {
    const room = (size?.scale || 1000) / span
    return [1, 2, 5, 10, 20].find((n) => n * room >= 46) || 50
  }, [size, span])

  const style = {}
  for (const [key, name] of Object.entries(COLORS)) if (HEX.test(settings?.colors?.[key] || '')) style[name] = settings.colors[key]

  const heading = focus ? null : busy ? m.stops[m.stops.length - 1] : stop
  const stamp = stop.label === '–' ? stop.say : m.years || stop.now ? stop.label : stop.say
  const letters = [...m.name].length

  return (
    <div
      ref={rootRef}
      className={`${s.root} ${chivo.variable} ${mono.variable}`}
      style={style}
      dir={m.rtl ? 'rtl' : 'ltr'}
      data-live={live || undefined}
      data-weather
      data-many={many || undefined}
      data-bare={m.bare || undefined}
    >
      <noscript>
        <style>{`[data-weather]{height:auto!important;display:block!important;padding:0 max(0px,calc((100% - 860px)/2)) 40px}
[data-weather] [data-map]{display:block!important;height:auto!important;overflow:hidden!important}
[data-weather] section[data-box]{display:block!important}
[data-weather] button[data-box]{display:none!important}
[data-weather] [data-over] span{font-size:clamp(9px,1.65vw,14px)!important}
[data-weather] [data-sheet]{position:relative!important;inset:auto!important;aspect-ratio:860/720}
[data-weather] [data-sheet] *{animation:none!important}
[data-weather] [data-sheet] button{pointer-events:none}
[data-weather] [data-over]{opacity:1!important}
[data-weather] [data-box]{position:static!important;width:auto!important;max-width:none!important;border-width:0 0 1px!important}
[data-weather] [data-needs-script]{display:none!important}
[data-weather] [data-printed]{padding-top:24px!important;max-height:none!important;visibility:visible!important;animation:none!important}`}</style>
      </noscript>

      <main className={s.map} data-map>
        <header className={s.title} data-box data-title>
          <div className={s.who}>
            <h1 dir="auto" data-size={letters > 28 ? 'long' : letters > 16 ? 'mid' : undefined}>
              {m.name}
            </h1>
            {m.sentence && <p dir="auto">{m.sentence}</p>}
          </div>
          <p className={s.valid}>
            <span>Valid for</span> <b data-long={stamp.length > 4 || undefined}>{stamp}</b>
          </p>
        </header>

        <div className={s.sheet} ref={sheetRef} data-sheet>
          <Chart land={land} t={drawn} painter={painter} stop={stop} show={show} focus={focus} onPick={pick} />
        </div>

        {m.rose.length > 0 && (
          <button type="button" className={s.roseBox} data-box onClick={() => pick('skills', 0)} aria-label={`Skills: ${m.rose.map((g) => g.name).join(', ')}`}>
            <Rose rose={m.rose} t={t} rtl={m.rtl} />
            <ol>
              {m.rose.slice(0, 6).map((g, i) => (
                <li key={i} dir="auto">
                  <span>{i + 1}</span> <b>{g.name}</b>
                </li>
              ))}
              {m.rose.length > 6 && <li>and {m.rose.length - 6} more</li>}
            </ol>
          </button>
        )}

        {m.links.length > 0 && (
          <>
            <section className={s.issued} data-box aria-label="Contact">
              <h2>Issued by</h2>
              <Links m={m} />
              {m.city && <p dir="auto">{m.city}</p>}
            </section>
            <button type="button" className={s.issuedSmall} data-box data-needs-script onClick={() => pick('contact', 0)}>
              Issued by
            </button>
          </>
        )}
      </main>

      {!m.bare && (
      <article className={s.panel} aria-labelledby="synopsis" data-needs-script>
        <div className={s.bar}>
          <h2 id="synopsis">{heading ? `Synopsis, ${heading.say.replace(/^[NSB]/, (c) => c.toLowerCase())}` : 'Synopsis'}</h2>
          {focus && (
            <button type="button" onClick={back}>
              Back to {stop.say.replace(/^[NSB]/, (c) => c.toLowerCase())}
            </button>
          )}
        </div>
        <div className={s.scroll} ref={panelRef} tabIndex={0} role="group" aria-label="Synopsis text" aria-live="polite" aria-busy={busy}>
          <Synopsis m={m} stop={busy ? m.stops[m.stops.length - 1] : stop} focus={focus} onPick={pick} />
        </div>
      </article>
      )}

      {many && (
        <div className={s.time} data-needs-script>
          <button type="button" className={s.step} onClick={() => step(-1)} disabled={stop === m.stops[0]} aria-label={m.years ? 'One year earlier' : 'One step earlier'}>
            <Arrow back />
          </button>
          <div className={s.scale} ref={scaleRef} style={{ '--f': (t - m.t0) / span }}>
            <div className={s.ticks} aria-hidden="true">
              {m.stops.map((x, i) => {
                const f = x.now ? 1 : (x.t - m.t0) / span
                const lettered = x.now || ((m.years ? x.y % every === 0 : i % every === 0) && (1 - f) * span > every * 0.62)
                return (
                  <span key={x.y} data-lettered={lettered || undefined} style={{ '--at': f }}>
                    {lettered && <i>{x.label}</i>}
                  </span>
                )
              })}
              {m.fronts.map((f) => (
                <svg key={f.id} viewBox="0 0 10 7" style={{ '--at': Math.min(1, (f.mark - m.t0) / span), '--off': f.beside }} data-warm={f.warm || undefined} data-undated={!f.dated || undefined}>
                  <path d={f.warm ? 'M0 7A5 5 0 0 1 10 7Z' : 'M0 7L5 0L10 7Z'} />
                </svg>
              ))}
            </div>
            <input
              type="range"
              min={m.t0}
              max={m.tMax}
              step="any"
              value={t}
              aria-label={m.years ? 'Year on the chart' : 'Step on the chart'}
              aria-valuetext={[stop.say, ...said].join(', ')}
              onChange={(e) => {
                setFocus(null)
                go(Number(e.target.value))
              }}
              onKeyDown={onKeyDown}
            />
            <div className={s.handle} aria-hidden="true">
              <b>{stop.label}</b>
            </div>
          </div>
          <button type="button" className={s.step} onClick={() => step(1)} disabled={Boolean(stop.now)} aria-label={m.years ? 'One year later' : 'One step later'}>
            <Arrow />
          </button>
        </div>
      )}

      {/* the same words as a dated list: it shows itself when scripts are off, or when they never arrive */}
      {!live && (
        <div className={s.printed} data-printed>
          <Printed m={m} />
        </div>
      )}
    </div>
  )
}

const Arrow = ({ back }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" data-back={back || undefined}>
    <path d="M6 2.5L11.5 8L6 13.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
)
