import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Centre, { Mark, fitCentre } from './Centre'
import Chart from './Chart'
import { About, HowToRead, Reading } from './Panel'
import { fonts } from './fonts'
import { GAP, TURN, bands, blend, ease, pick, scale, shape } from './geometry'
import { forget, labels } from './labels'
import { build } from './model'
import s from './dataviz.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLOURS = ['sheet', 'ink', 'teal', 'ochre', 'brick', 'slate']
const MORPH = 500
const OPENING = 2300
const LINGER = 450 // before the chart comes to rest once the pointer has left
const DWELL = 70 // so a pointer crossing the chart does not open everything on its way
const useBrowserEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function DataViz({ resume, settings }) {
  const [now, setNow] = useState(null)
  const m = useMemo(() => build(resume, settings, now), [resume, settings, now])
  const base = useMemo(() => scale(m), [m])
  const [size, setSize] = useState(null)
  const [family, setFamily] = useState('')
  const [{ id: focus, pinned }, setFocus] = useState({ id: null, pinned: false })
  const [frame, setFrame] = useState(null)
  const [intro, setIntro] = useState(0)

  const root = useRef(null)
  const box = useRef(null)
  const svg = useRef(null)
  const table = useRef(null)
  const heading = useRef(null)
  const panel = useRef(null)
  const drawn = useRef(null) // the frame on screen
  const timers = useRef({})
  const spot = useRef(null) // where the pointer last was

  const style = useMemo(() => {
    const own = settings?.colors || {}
    return Object.fromEntries(COLOURS.filter((k) => HEX.test(own[k])).map((k) => [`--${k}`, own[k]]))
  }, [settings])

  // ---- what only the browser knows: its clock, its size, its letters
  useEffect(() => {
    const d = new Date()
    setNow({ year: d.getFullYear(), month: d.getMonth() + 1 })
    if (table.current) table.current.open = false
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--sheet')
    let gone = false
    const name = () => {
      if (gone) return
      forget()
      setFamily(`${getComputedStyle(root.current).fontFamily}`)
    }
    const wait = setTimeout(name, 1500)
    document.fonts.ready.then(() => (clearTimeout(wait), name()))
    return () => {
      gone = true
      clearTimeout(wait)
      document.body.style.background = before
    }
  }, [])
  useBrowserEffect(() => {
    const read = () => {
      const W = box.current.clientWidth
      const H = box.current.clientHeight
      const compact = W < 560
      const side = compact ? 17 : 94
      const R = Math.round(Math.max(110, Math.min(400, W / 2 - side, H / 2 - (compact ? 17 : W > 780 ? 38 : 50))))
      const touch = window.matchMedia('(hover: none)').matches || compact
      setSize((old) => (old && old.W === W && old.H === H && old.touch === touch ? old : { W, H, R, compact, touch }))
    }
    read()
    const watch = new ResizeObserver(read)
    watch.observe(box.current)
    return () => watch.disconnect()
  }, [])

  // ---- from one state to the next
  useBrowserEffect(() => {
    if (!size || !family || !now) return
    const g = shape({ m, base, size, focus })
    const next = { m, base, size, focus, words: labels({ m, base, g, size, focus, family }) }
    const last = drawn.current
    const show = (f) => {
      drawn.current = f
      setFrame(f)
    }
    if (!last || last.m !== m || last.size !== size || last.focus === focus || still()) {
      show({ ...next, g, t: 1, before: null, wordsBefore: [] })
      return
    }
    if (focus) setIntro(1)
    let raf
    let start
    const step = (time) => {
      start ??= time
      const t = Math.min(1, (time - start) / MORPH)
      show({ ...next, g: t === 1 ? g : blend(last.g, g, ease(t)), t, before: last.focus, wordsBefore: last.words })
      if (t < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [m, base, size, focus, family, now])

  const begun = Boolean(frame)
  useEffect(() => {
    if (!begun) return
    if (still()) return setIntro(1)
    let raf
    let start
    const step = (time) => {
      start ??= time
      const p = Math.min(1, (time - start) / OPENING)
      setIntro((old) => (old === 1 ? 1 : p))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [begun])

  // ---- focus
  const stop = () => Object.values(timers.current).forEach(clearTimeout)
  useEffect(() => stop, [])
  const rest = useCallback(() => {
    stop()
    setFocus({ id: null, pinned: false })
  }, [])
  const pin = useCallback((id) => {
    stop()
    const inside = panel.current?.contains(document.activeElement) && document.activeElement.closest('article')
    setFocus({ id, pinned: true })
    // where the panel scrolls under the chart, bring its beginning back into view
    if (window.scrollY > 0 && getComputedStyle(box.current.parentElement).position === 'sticky') window.scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' })
    if (inside) requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }))
  }, [])
  const leave = () => {
    clearTimeout(timers.current.open)
    clearTimeout(timers.current.rest)
    timers.current.rest = setTimeout(() => setFocus((f) => (f.pinned ? f : { id: null, pinned: false })), LINGER)
  }
  const find = (e, reach) => {
    const r = svg.current?.getBoundingClientRect()
    const f = drawn.current
    if (!r || !f) return null
    const x = e.clientX - r.left - r.width / 2
    const y = e.clientY - r.top - r.height / 2
    let a = (Math.atan2(x, -y) * 180) / Math.PI
    if (a < -GAP) a += 360
    if (a > TURN) a -= 360
    return pick({ m: f.m, v: f.base.v, g: f.g, r: Math.hypot(x, y), a, reach })
  }
  const onMove = (e) => {
    if (e.pointerType === 'touch') return
    // the chart moves under a resting pointer; only a pointer that really moved may change the focus
    const last = spot.current
    if (last && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 3) return
    spot.current = { x: e.clientX, y: e.clientY }
    const id = e.target.closest('a') ? null : find(e, 7)
    box.current.style.cursor = id ? 'pointer' : ''
    if (pinned) return
    clearTimeout(timers.current.open)
    if (!id) {
      if (focus) leave()
      return
    }
    clearTimeout(timers.current.rest)
    if (id !== focus) timers.current.open = setTimeout(() => setFocus({ id, pinned: false }), DWELL)
  }
  const onClick = (e) => {
    if (e.target.closest('a')) return
    const id = e.detail === 0 && e.target.dataset?.id ? e.target.dataset.id : find(e, size?.touch ? 24 : 9)
    if (id && !(pinned && id === focus)) pin(id)
    else rest()
  }

  const walk = (id) => {
    setFocus({ id, pinned })
    svg.current.querySelector(`[data-id="${id}"]`)?.focus()
  }
  const onKey = (e) => {
    const x = m.byId[e.currentTarget.dataset.id]
    const rings = ['inner', 'middle', 'outer'].filter((r) => m.marks.some((k) => k.ring === r))
    const across = (d) => {
      const ring = rings[rings.indexOf(x.ring) + d]
      const mid = (k) => (k.v0 + (k.v1 ?? k.spans?.at(-1)?.[1] ?? k.v0)) / 2
      return m.marks.filter((k) => k.ring === ring).sort((p, q) => Math.abs(mid(p) - mid(x)) - Math.abs(mid(q) - mid(x)))[0]
    }
    const n = m.marks.length
    const next = {
      ArrowRight: () => m.marks[(x.order + 1) % n],
      ArrowLeft: () => m.marks[(x.order - 1 + n) % n],
      ArrowUp: () => across(1),
      ArrowDown: () => across(-1),
      Home: () => m.marks[0],
      End: () => m.marks[n - 1],
    }[e.key]
    if (next) {
      e.preventDefault()
      const to = next()
      if (to) walk(to.id)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (pinned && focus === x.id) setFocus({ id: x.id, pinned: false })
      else pin(x.id)
    }
  }
  const onSeen = (e) => {
    if (!e.currentTarget.matches(':focus-visible')) return
    const { id } = e.currentTarget.dataset
    stop()
    setFocus((f) => (f.id === id ? f : { id, pinned: f.pinned }))
  }
  useEffect(() => {
    if (!focus) return
    const onEscape = (e) => e.key === 'Escape' && rest()
    window.addEventListener('keydown', onEscape)
    return () => window.removeEventListener('keydown', onEscape)
  }, [focus, rest])

  const x = focus ? m.byId[focus] : null
  const count = m.marks.length
  const bare = !count && !m.label && !m.where && !m.about.length && !m.contact.length // a name and nothing more
  const go = (d) => pin(m.marks[x ? (x.order + d + count) % count : d > 0 ? 0 : count - 1].id)

  // ---- the middle: how big the name can be, and whether the link marks fit on their arc
  // the note on how to read it stands in a corner of the sheet, unless a job's label needs that corner
  const crowded = useMemo(() => {
    if (!size || !family) return false
    const words = labels({ m, base, g: shape({ m, base, size, focus: null }), size, focus: null, family })
    return words.some((l) => l.out && (m.rtl ? l.x : -l.x) > size.W / 2 - 270 && l.y > size.H / 2 - 190)
  }, [m, base, size, family])
  const radius = size ? bands(size.R, size.compact, m).centre : 0
  const marks = Boolean(size) && !size.compact && m.contact.length > 0 && (m.contact.length - 1) * ((size.touch ? 45 : 35) / (radius - 26)) < 2.3
  const fit = useMemo(() => (size && family ? fitCentre(m, radius, size.compact, marks, size.touch, family) : null), [m, radius, size, marks, family])

  return (
    <div ref={root} className={`${s.sheet} ${fonts}`} style={style} data-live={frame ? '' : undefined} data-rtl={m.rtl ? '' : undefined} data-bare={bare ? '' : undefined} data-crowded={crowded ? '' : undefined} data-graphic="">
      <noscript>
        <style>
          {`[data-graphic] [data-rest]{animation:none!important;visibility:visible!important;overflow:visible!important}
[data-graphic] main{display:block!important;height:auto!important;max-width:680px!important;padding:40px 24px!important}
[data-graphic] main>div>div{height:280px!important;flex:none!important}[data-graphic] main>div{position:static!important;border:0!important}
[data-graphic] [data-steps],[data-graphic] main>div>div>p{display:none!important}`}
        </style>
      </noscript>
      <main className={s.page}>
        <div className={s.stage}>
          <div className={s.chart} ref={box} onPointerMove={onMove} onPointerLeave={leave} onClick={onClick}>
            {frame && (
              <Chart {...frame} frame={frame} intro={intro} tab={focus || m.marks[0]?.id} onKey={onKey} onSeen={onSeen} onLost={(e) => e.relatedTarget?.closest?.('[data-panel]') || leave()} svg={svg} />
            )}
            <Centre m={m} radius={radius} fit={fit} marks={marks} touch={size?.touch} />
            <HowToRead m={m} className={s.keyOutside} />
          </div>
          {size && !marks && m.contact.length > 0 && (
            <nav className={s.strip} aria-label="Contact">
              {m.contact.map((link, i) => (
                <Mark key={i} link={link} words />
              ))}
            </nav>
          )}
        </div>

        {!bare && <aside
          className={s.panel}
          ref={panel}
          data-panel=""
          aria-label="Reading panel"
          dir={m.rtl ? 'rtl' : undefined}
          onPointerEnter={() => (clearTimeout(timers.current.rest), clearTimeout(timers.current.open))}
          onPointerLeave={(e) => e.pointerType !== 'touch' && leave()}
        >
          {count > 1 && (
            <div className={s.steps} data-steps="">
              <button type="button" onClick={() => go(-1)} aria-label="Previous mark, by date">
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                  <path d="M10 3 5 8l5 5" />
                </svg>
              </button>
              <button type="button" onClick={() => go(1)} aria-label="Next mark, by date">
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                  <path d="m6 3 5 5-5 5" />
                </svg>
              </button>
              <span>{x ? (pinned ? 'Kept open' : 'Click to keep open') : 'Step through by date'}</span>
              {x && (
                <button type="button" onClick={rest} className={s.close}>
                  Close
                </button>
              )}
            </div>
          )}
          <div className={s.text} data-rest="" hidden={Boolean(x)}>
            <About m={m} table={table} go={pin} />
          </div>
          {x && (
            <div className={s.text} key={x.id}>
              <Reading x={x} go={pin} heading={heading} />
            </div>
          )}
        </aside>}
      </main>
    </div>
  )
}
