import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Chapter from './Chapter'
import Land from './Land'
import { css } from './colour'
import { createDay } from './day'
import { fonts } from './fonts'
import { boxes, dots, measure } from './layout'
import { hourAt, model } from './model'
import { palette } from './sky'
import s from './sky-hours.module.css'

const useBefore = typeof window === 'undefined' ? useEffect : useLayoutEffect
const number = (v, low, high, or) => (typeof v === 'number' && v >= low && v <= high ? v : or)

export default function SkyHours({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const colours = useMemo(() => palette(settings), [settings])
  const drift = number(settings?.drift, 0, 3, 1)
  const opening = settings?.opening !== false

  const [geo, setGeo] = useState(null) // the measures of the window; none until the scripts are here
  const [near, setNear] = useState(0) // the hour the sun is at, or on its way to
  const [shown, setShown] = useState(0) // the hour whose words are open, -1 between two hours
  const [picks, setPicks] = useState({})
  const [held, setHeld] = useState(false)

  const stageRef = useRef(null)
  const canvasRef = useRef(null)
  const sunRef = useRef(null)
  const day = useRef(null)
  const nearRef = useRef(0)

  const clouds = useMemo(() => (geo ? m.stops.map((stop) => boxes(stop, geo)) : []), [m, geo])
  const line = useMemo(() => geo && dots(geo), [geo])

  const go = useCallback(
    (i, options) => {
      const to = Math.min(m.stops.length - 1, Math.max(0, i))
      nearRef.current = to
      setNear(to)
      day.current?.go(to, options)
      if (!options?.jump) window.history.replaceState(window.history.state, '', `#${m.stops[to].id}`)
    },
    [m],
  )

  const setPick = useCallback((id, i) => {
    setPicks((p) => ({ ...p, [id]: i }))
    day.current?.pick(id, i)
  }, [])

  // ---- start the day
  useBefore(() => {
    const stage = stageRef.current
    const d = createDay({ stage, canvas: canvasRef.current, sun: sunRef.current, model: m, colours, drift, onShow: setShown })
    day.current = d

    const size = () => {
      const g = measure(stage.clientWidth, stage.clientHeight, m)
      g.dpr = Math.min(1.75, Math.max(1, window.devicePixelRatio || 1))
      setGeo((old) => (old && old.W === g.W && old.H === g.H && old.dpr === g.dpr ? old : g))
    }
    stage.setAttribute('data-live', '')
    size()
    const watch = new ResizeObserver(size)
    watch.observe(stage)

    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
    const still = () => d.still(quiet.matches)
    quiet.addEventListener('change', still)

    // the address can name an hour
    const named = () => m.stops.findIndex((x) => `#${x.id}` === window.location.hash)
    const start = named()
    if (start > 0) go(start, { jump: true })
    else if (opening && !quiet.matches) d.open()
    still()
    const onHash = () => named() >= 0 && named() !== nearRef.current && go(named())
    window.addEventListener('hashchange', onHash)

    const seen = new IntersectionObserver(([e]) => d.see(e.isIntersecting))
    seen.observe(stage)

    const before = document.body.style.background
    document.body.style.background = css(colours.land)
    return () => {
      stage.removeAttribute('data-live')
      watch.disconnect()
      seen.disconnect()
      quiet.removeEventListener('change', still)
      window.removeEventListener('hashchange', onHash)
      document.body.style.background = before
      d.stop()
      day.current = null
    }
  }, [m, colours, drift, opening, go])

  useBefore(() => {
    if (geo) day.current?.resize(geo, clouds)
  }, [geo, clouds])

  // ---- the sun follows a hand
  const grab = useRef(null)
  const along = (e) => {
    const box = stageRef.current.getBoundingClientRect()
    const x = m.rtl ? box.right - e.clientX : e.clientX - box.left
    return (x - geo.x0) / (geo.x1 - geo.x0)
  }
  const onDown = (e) => {
    if (e.button || !geo) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const box = e.currentTarget.getBoundingClientRect()
    grab.current = { off: along(e) - along({ clientX: box.left + box.width / 2 }), moved: false }
    setHeld(true)
  }
  const onMove = (e) => {
    if (!grab.current) return
    grab.current.moved = true
    const i = day.current.drag(along(e) - grab.current.off)
    if (i !== nearRef.current) {
      nearRef.current = i
      setNear(i)
    }
  }
  const onUp = () => {
    if (!grab.current) return
    const { moved } = grab.current
    grab.current = null
    setHeld(false)
    if (moved) go(day.current.let())
  }

  // ---- keys, wheel and swipe move it by one hour
  const onKey = useCallback(
    (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return false
      const ahead = m.rtl ? 'ArrowLeft' : 'ArrowRight'
      const back = m.rtl ? 'ArrowRight' : 'ArrowLeft'
      const i = nearRef.current
      const to = { [ahead]: i + 1, [back]: i - 1, ArrowUp: i + 1, ArrowDown: i - 1, PageUp: i + 1, PageDown: i - 1, Home: 0, End: m.stops.length - 1 }[e.key]
      if (to === undefined) return false
      e.preventDefault()
      go(to)
      return true
    },
    [m, go],
  )
  useEffect(() => {
    // left and right work wherever the focus is; up, down and the rest only on the sun, because they also scroll text
    const keys = (e) => (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.defaultPrevented && (document.activeElement === document.body || stageRef.current.contains(document.activeElement)) && onKey(e)
    window.addEventListener('keydown', keys)

    const stage = stageRef.current
    let pushed = 0
    let rest = 0
    const wheel = (e) => {
      const by = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX * (m.rtl ? -1 : 1)
      const box = e.target.closest?.(`.${s.scroll}`)
      if (box && box.scrollHeight > box.clientHeight + 2) return
      const now = performance.now()
      if (now < rest || e.ctrlKey) return
      pushed = now - (wheel.last || 0) > 400 ? by : pushed + by
      wheel.last = now
      if (Math.abs(pushed) < 60) return
      rest = now + 1100
      const to = nearRef.current + Math.sign(pushed)
      pushed = 0
      if (to >= 0 && to < m.stops.length) go(to)
    }
    stage.addEventListener('wheel', wheel, { passive: true })

    let from = null
    const down = (e) => {
      from = e.touches.length === 1 && !e.target.closest('[role="slider"]') ? e.touches[0] : null
    }
    const up = (e) => {
      const to = e.changedTouches[0]
      if (!from || !to) return
      const dx = (to.clientX - from.clientX) * (m.rtl ? -1 : 1)
      const dy = to.clientY - from.clientY
      from = null
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.8) go(nearRef.current - Math.sign(dx))
    }
    stage.addEventListener('touchstart', down, { passive: true })
    stage.addEventListener('touchend', up, { passive: true })
    return () => {
      window.removeEventListener('keydown', keys)
      stage.removeEventListener('wheel', wheel)
      stage.removeEventListener('touchstart', down)
      stage.removeEventListener('touchend', up)
    }
  }, [m, go, onKey])

  const at = m.stops[near]
  const inks = useMemo(() => m.stops.map((x) => css(colours.ink(x.hour))), [m, colours])
  const first = colours.at(6)
  const vars = {
    '--cloud': css(colours.cloud),
    '--land': css(colours.land),
    '--s0': css(first[0]),
    '--s1': css(first[1]),
    '--s2': css(first[2]),
    '--s3': css(first[3]),
    '--ground': css(colours.ground(first, 1)),
    '--sun': css(colours.sun(0)),
    '--line': css(colours.land),
  }
  const sizes = geo && {
    '--measure': `${geo.measure}px`,
    '--room': `${geo.text - geo.top}px`,
    '--open': `${geo.open - geo.top}px`,
    '--contact': `${geo.contact - geo.top}px`,
    '--linksh': `${geo.links.h}px`,
    '--linksx': `${geo.links.x}px`,
    '--linksw': `${geo.links.w}px`,
    '--linksb': `${geo.links.bottom}px`,
    '--strip': `${geo.land}px`,
    '--r': `${geo.r}px`,
  }
  const place = (x, w = 0) => ({ insetInlineStart: x, width: w || undefined })

  return (
    <div ref={stageRef} className={`${s.stage} ${fonts}`} dir={m.rtl ? 'rtl' : 'ltr'} data-small={geo?.small ? '' : undefined} data-held={held ? '' : undefined} style={{ ...vars, ...sizes }}>
      <canvas ref={canvasRef} className={s.air} aria-hidden="true" />

      {geo && (
        <svg className={s.arc} viewBox={`0 0 ${geo.W} ${geo.H}`} aria-hidden="true">
          <g transform={m.rtl ? `matrix(-1 0 0 1 ${geo.W} 0)` : undefined}>
            {line.map((d, i) => (
              <path key={i} d={d} />
            ))}
            {m.stops.map((x, i) => (
              <circle key={x.id} cx={geo.X(x.u)} cy={geo.Y(x.u)} r={i === near ? 6 : 4.5} />
            ))}
          </g>
        </svg>
      )}
      {geo &&
        m.stops.map((x, i) => (
          <button key={x.id} type="button" tabIndex={-1} aria-hidden="true" className={s.mark} style={{ ...place(geo.X(x.u)), top: Math.min(geo.Y(x.u), geo.horizon - 22) }} onClick={() => go(i)} />
        ))}

      <div
        ref={sunRef}
        className={s.sun}
        role="slider"
        tabIndex={0}
        aria-label="The sun: hour of the day"
        aria-valuemin={6}
        aria-valuemax={m.stops[m.stops.length - 1].hour}
        aria-valuenow={at.hour}
        aria-valuetext={`${at.spoken}, ${at.title}${at.part || ''}`}
        onKeyDown={onKey}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onLostPointerCapture={onUp}
      >
        <i />
      </div>

      <Land />

      <main className={s.chapters}>
        {m.stops.map((stop, i) => (
          <Chapter
            key={stop.id}
            stop={stop}
            model={m}
            hours={m.stops.length}
            live={Boolean(geo)}
            on={i === shown}
            ink={inks[i]}
            pick={picks[stop.id] || 0}
            setPick={setPick}
            onEnter={() => geo && i !== nearRef.current && go(i)}
          />
        ))}
      </main>

      {/* the names under the clouds; the same entries can be opened with the buttons in the text */}
      {geo &&
        m.stops.map((stop, k) => (
          <div key={stop.id} className={s.names} data-on={k === shown ? '' : undefined} style={{ '--ink': inks[k] }} aria-hidden="true">
            {clouds[k].map((b, i) => {
              const Tag = b.press && stop.items.length > 1 ? 'button' : 'div'
              return (
                <Tag
                  key={i}
                  {...(Tag === 'button' ? { type: 'button', tabIndex: -1, onClick: () => setPick(stop.id, i) } : {})}
                  className={s.name}
                  data-cloud={stop.cloud}
                  data-picked={stop.kind === 'pick' && stop.items.length > 1 && (picks[stop.id] || 0) === i ? '' : undefined}
                  style={{ ...place(b.hit.x, b.hit.w), top: b.hit.y, height: b.hit.h, '--foot': `${b.y - b.hit.y + b.h}px`, '--from': `${b.tagX || 0}px` }}
                >
                  {b.tag && (
                    <span dir="auto">
                      {stop.cloud === 'tower' && geo.small && stop.items.length > 1 ? stop.items[i].when.split('–')[0] || stop.before + i + 1 : stop.items[i].label}
                    </span>
                  )}
                </Tag>
              )
            })}
          </div>
        ))}

      <nav className={s.hours} aria-label="Hours of the day">
        {m.stops.map((x, i) => (
          <a
            key={x.id}
            href={`#${x.id}`}
            aria-current={i === near ? 'step' : undefined}
            style={geo ? { ...place(geo.X(x.u)), '--gap': `${(geo.x1 - geo.x0) * m.step}px` } : undefined}
            onClick={(e) => {
              if (!geo || e.metaKey || e.ctrlKey || e.shiftKey) return
              e.preventDefault()
              go(i)
            }}
          >
            <b dir="ltr">{x.short}</b>
            <span>{x.title}</span>
          </a>
        ))}
      </nav>
    </div>
  )
}
