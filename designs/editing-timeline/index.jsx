import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { build, monthName, under } from './model'
import { light } from './shapes'
import { fonts } from './fonts'
import Monitor from './Monitor'
import { Canvas, Names } from './Strip'
import Bin from './Bin'
import Lists from './Lists'
import s from './editing-timeline.module.css'

const HEX = /^#[0-9a-f]{6}$/i
const COLORS = { suite: '#1b1c20', text: '#e7e8eb', job: '#4c8bd4', project: '#e58f38', learning: '#6dbd72', playhead: '#f2443f' }
const PHONE = 640 // up to this width the playhead stays in the middle and the strip slides under it
const START = 38 // where the playhead is when the page opens
const REST = 76 // and where it stops, a centimetre on
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const two = (n) => String(n).padStart(2, '0')

// The last month the résumé names. The visitor's own month replaces it once the page is awake,
// so the built page and the first drawing in the browser always agree.
function latest(resume) {
  const all = [...resume.work, ...resume.projects, ...resume.education].flatMap((e) => [e.startDate, e.endDate]).filter(Boolean)
  return Math.max(0, ...all.map((d) => +d.slice(0, 4) * 12 + (+d.slice(5, 7) || 12)))
}

export default function EditingTimeline({ resume, settings }) {
  const [env, setEnv] = useState({ now: 0, room: 1176, phone: false, awake: false })
  const m = useMemo(() => build(resume, settings, env.now || latest(resume), env.phone ? 700 : env.room, env.phone), [resume, settings, env.now, env.room, env.phone])
  const [at, setAt] = useState({ x: START, pan: 0, front: '' })
  const [touched, setTouched] = useState(false)
  const [still, setStill] = useState(false)
  const root = useRef(null)
  const strip = useRef(null)
  const knob = useRef(null)
  const drag = useRef(null)
  const roll = useRef(0)
  const live = useRef(null)
  live.current = { m, env, at }

  /* ---- moving ---- */
  // Puts the playhead at x. `screen` is where on the screen it should stay; without it the strip only
  // slides when the playhead would leave the middle of the view.
  const put = useCallback((x, front = '', screen = null) => {
    setAt((p) => {
      const { m, env } = live.current
      const to = clamp(x, 0, m.total - 1)
      if (env.phone) return { x: to, pan: to - env.room / 2, front }
      const most = Math.max(0, m.total - env.room)
      const seen = to - p.pan
      const pan = screen !== null ? to - screen : seen < env.room * 0.08 || seen > env.room * 0.86 ? to - env.room * 0.4 : p.pan
      return { x: to, pan: clamp(pan, 0, most), front }
    })
  }, [])
  const begin = useCallback(() => {
    cancelAnimationFrame(roll.current)
    setTouched(true)
  }, [])
  const go = useCallback(
    (id) => {
      const stop = live.current.m.stops.find((q) => q.id === id)
      if (!stop) return
      begin()
      put(stop.x, id)
    },
    [put, begin]
  )
  const show = useCallback(
    (id) => {
      begin()
      // the button that was pressed is about to go: keep the keyboard on the playhead
      if (document.activeElement?.closest('section')) knob.current?.focus({ preventScroll: true })
      setAt((p) => ({ ...p, front: id }))
    },
    [begin]
  )
  const step = useCallback(
    (way) => {
      const { m, at } = live.current
      begin()
      let i = m.stops.findIndex((q) => q.id === at.front && Math.abs(q.x - at.x) < 0.01)
      if (i < 0) {
        i = m.stops.findLastIndex((q) => q.x <= at.x + 0.01)
        if (way < 0 && i >= 0 && at.x - m.stops[i].x > 1) i += 1
      }
      const to = m.stops[clamp(i + way, 0, m.stops.length - 1)]
      put(to.x, to.id)
    },
    [put, begin]
  )
  const nudge = useCallback(
    (way) => {
      const { m, at } = live.current
      begin()
      let x = at.x + way * 12
      if (m.origin !== null && at.x >= m.x0 && at.x < m.x1) {
        const t = m.xOf(m.dateAt(at.x) + way)
        x = way > 0 ? Math.max(t, at.x + 2) : Math.min(t, at.x - 2)
      }
      put(x, '')
    },
    [put, begin]
  )

  /* ---- waking up: the visitor's month, the width there is, the opening ---- */
  useLayoutEffect(() => {
    const el = strip.current
    const d = new Date()
    const now = d.getFullYear() * 12 + d.getMonth() + 1
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const read = () => {
      const phone = window.innerWidth <= PHONE
      const room = el.clientWidth
      setEnv((e) => (e.awake && e.room === room && e.phone === phone ? e : { now, room, phone, awake: true }))
    }
    const quiet = () => setStill(calm.matches)
    read()
    quiet()
    const seen = new ResizeObserver(read)
    seen.observe(el)
    window.addEventListener('resize', read)
    calm.addEventListener('change', quiet)

    if (calm.matches) setAt((p) => ({ ...p, x: REST }))
    else {
      // the opening: a blink of the shutter, then the playhead rolls on a centimetre and stops
      const from = performance.now() + 420
      const tick = (t) => {
        const k = clamp((t - from) / 560, 0, 1)
        put(START + (REST - START) * k)
        if (k < 1) roll.current = requestAnimationFrame(tick)
      }
      roll.current = requestAnimationFrame(tick)
    }
    return () => {
      seen.disconnect()
      window.removeEventListener('resize', read)
      calm.removeEventListener('change', quiet)
      cancelAnimationFrame(roll.current)
    }
  }, [put])

  // when the strip changes size the playhead stays on what it was on
  const before = useRef(m)
  useLayoutEffect(() => {
    const old = before.current
    before.current = m
    if (old === m) return
    const { x, front } = live.current.at
    const c = old.clips.find((q) => x >= q.x && x < q.x + q.w)
    const same = c && m.clips.find((q) => q.id === c.id)
    put(same ? same.x + ((x - c.x) / c.w) * same.w : x, front)
  }, [m, put])

  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--suite')
    return () => {
      document.body.style.background = was
    }
  }, [])

  /* ---- keys ---- */
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      const free = e.target === document.body || e.target === knob.current
      const { m } = live.current
      const ahead = m.rtl ? 'ArrowLeft' : 'ArrowRight'
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const way = e.key === ahead ? 1 : -1
        if (e.shiftKey) nudge(way)
        else step(way)
      } else if (free && e.key === 'Home') go('title')
      else if (free && e.key === 'End') {
        const end = m.stops[m.stops.length - 1]
        begin()
        put(end.x, end.id)
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, nudge, put, step, begin])

  /* ---- the wheel moves along the strip while the pointer is over it ---- */
  useEffect(() => {
    const el = strip.current
    const onWheel = (e) => {
      if (e.ctrlKey) return
      const { m, at } = live.current
      const by = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX * (m.rtl ? -1 : 1) : e.deltaY
      const px = by * (e.deltaMode === 1 ? 18 : 1)
      if ((px < 0 && at.x <= 0) || (px > 0 && at.x >= m.total - 1)) return
      e.preventDefault()
      begin()
      put(at.x + px)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [put, begin])

  /* ---- dragging ---- */
  const spot = (e) => {
    const r = strip.current.getBoundingClientRect()
    return live.current.m.rtl ? r.right - e.clientX : e.clientX - r.left
  }
  const onDown = (e) => {
    if (e.button || drag.current) return
    const { at, env } = live.current
    const sx = spot(e)
    const held = knob.current.contains(e.target)
    begin()
    strip.current.setPointerCapture(e.pointerId)
    drag.current = {
      id: e.pointerId, from: sx, x: at.x, screen: at.x - at.pan, moved: false,
      // on a phone everything slides the strip; wider, taking hold of the playhead moves the playhead
      head: held && !env.phone, held,
      hit: e.target.closest('[data-flag]')?.dataset.flag || e.target.closest('[data-clip]')?.dataset.clip || '',
      flag: Boolean(e.target.closest('[data-flag]')), sx,
    }
    if (drag.current.head) {
      const pull = () => {
        const d = drag.current
        if (!d?.head) return
        const { at, env, m } = live.current
        const edge = d.sx > env.room - 70 ? (d.sx - env.room + 70) / 6 : d.sx < 70 ? (d.sx - 70) / 6 : 0
        // held near an edge, the strip runs on under the playhead
        if (d.moved && edge && ((edge > 0 && at.pan < m.total - env.room - 1) || (edge < 0 && at.pan > 0))) {
          const pan = clamp(at.pan + clamp(edge, -14, 14), 0, Math.max(0, m.total - env.room))
          const x = clamp(pan + clamp(d.sx - d.grip, 0, env.room - 4), 0, m.total - 1)
          put(x, '', x - pan)
        }
        d.raf = requestAnimationFrame(pull)
      }
      drag.current.grip = sx - (at.x - at.pan)
      drag.current.raf = requestAnimationFrame(pull)
    }
  }
  const onMove = (e) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const sx = spot(e)
    d.sx = sx
    if (!d.moved && Math.abs(sx - d.from) < 5) return
    d.moved = true
    if (d.head) {
      const screen = clamp(sx - d.grip, 0, live.current.env.room - 4)
      put(live.current.at.pan + screen, '', screen)
    } else put(d.x - (sx - d.from), '', d.screen)
  }
  const onUp = (e) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    cancelAnimationFrame(d.raf)
    drag.current = null
    // a press that did not move: put the playhead there
    if (d.moved || d.held || e.type === 'pointercancel') return
    const { m, at } = live.current
    if (d.flag) return go(d.hit)
    put(at.pan + d.from, m.clips.some((c) => c.id === d.hit) ? d.hit : '')
  }
  useEffect(() => () => cancelAnimationFrame(drag.current?.raf), [])

  /* ---- what is under the playhead ---- */
  const seen = under(m, at.x, at.front)
  const ids = [seen.main, ...seen.rest].map((c) => c.id)
  const cutKey = `${env.awake ? '' : 'asleep '}${ids.join(' ')}`
  const litKey = ids.join(' ')
  const viewKey = `${litKey}|${seen.beat}`
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const view = useMemo(() => seen, [m, viewKey])

  const dated = m.origin !== null && at.x >= m.x0 && at.x < m.x1
  const t = dated ? Math.floor(m.dateAt(at.x) + 0.0001) : null
  const nth = m.stops.findLastIndex((q) => q.x <= at.x + 0.01) + 1
  const elapsed = m.origin === null ? null : at.x < m.x0 ? 0 : t !== null ? t - m.origin : m.last - m.origin
  const lost = at.x >= m.x1 && at.x < m.x2
  const code = lost && elapsed !== null ? '––:––' : elapsed === null ? `${two(Math.max(1, nth))}/${two(m.stops.length)}` : `${two(Math.floor(elapsed / 12))}:${two(elapsed % 12)}`
  const where = dated ? monthName(t) : lost && m.origin !== null ? 'No date' : { title: 'Title', words: seen.main.title, end: 'Contact' }[seen.main.kind] || (m.origin === null ? seen.main.title : '')
  const tag = touched ? where || 'Drag' : 'Drag'
  const said = `${where && where !== seen.main.title ? `${where}: ` : ''}${[seen.main, ...seen.rest]
    .map((c) => (c.kind === 'title' ? m.basics.name : [c.title, c.org].filter(Boolean).join(', ')))
    .join('; ')}`

  const paint = {}
  const c = { ...COLORS }
  for (const k of Object.keys(COLORS)) if (HEX.test(settings?.colors?.[k] || '')) c[k] = settings.colors[k]
  // words on a clip are set in whichever of the two greys reads better on its colour
  const [dark, pale] = light(c.suite) < light(c.text) ? [c.suite, c.text] : [c.text, c.suite]
  const ink = (hex) => {
    const [a, d, p] = [light(hex), light(dark), light(pale)].map((v) => v + 0.05)
    return a / d >= p / a ? dark : pale
  }
  for (const k of Object.keys(COLORS)) paint[`--${k}`] = c[k]
  for (const k of ['job', 'project', 'learning', 'playhead']) paint[`--on-${k}`] = ink(c[k])

  const hasBin = m.bin.length > 0
  return (
    <div ref={root} className={`${s.suite} ${fonts}`} dir={m.rtl ? 'rtl' : 'ltr'} style={{ ...paint, '--rows': m.rows }} data-bin={hasBin || undefined} data-lone={m.clips.length === 1 || undefined} data-tracks={m.tracks.length}>
      <noscript>
        <style>{`.${s.strip},.${s.bar}{display:none!important}.${s.suite}{height:auto!important;display:block!important}.${s.lists}{position:static!important;width:auto!important;height:auto!important;clip-path:none!important;white-space:normal!important}.${s.lists} h1{display:none}`}</style>
      </noscript>

      <main className={s.main}>
        <div className={s.stage}>
          <Monitor m={m} view={view} cutKey={cutKey} show={show} still={still} />
        </div>

        <div className={s.bar}>
          <p className={s.code} data-count={elapsed === null || undefined} dir="ltr">
            <b>{code}</b>
          </p>
          <p className={s.where}>
            <b>{where}</b>
            <span>{elapsed === null ? 'clips' : 'years : months'}</span>
          </p>
          <p className={s.hint}>
            <span>Drag the red playhead, or step with the arrow keys</span>
            <span>Drag the strip to move through time</span>
          </p>
          <div className={s.moves}>
            <button type="button" onClick={() => step(-1)} disabled={at.x <= REST && seen.main.kind === 'title'}>
              <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M8 1.5 3.5 6 8 10.5" /></svg>
              <span>Previous</span>
            </button>
            <button type="button" onClick={() => step(1)} disabled={nth >= m.stops.length && at.x >= m.stops[m.stops.length - 1].x}>
              <span>Next</span>
              <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4 1.5 8.5 6 4 10.5" /></svg>
            </button>
            {m.links.length > 0 && (
              <button type="button" className={s.contact} onClick={() => go('end')}>
                Contact
              </button>
            )}
          </div>
        </div>

        <div className={s.strip}>
          {m.tracks.length > 0 && <Names m={m} go={go} />}
          <div
            ref={strip}
            className={s.view}
            style={{ '--pan': `${at.pan}px`, '--at': `${at.x - at.pan}px` }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <div aria-hidden="true">
              <Canvas m={m} litKey={litKey} />
            </div>
            <div
              ref={knob}
              className={s.playhead}
              role="slider"
              tabIndex={0}
              aria-label="Playhead"
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuemax={Math.round(m.total)}
              aria-valuenow={Math.round(at.x)}
              aria-valuetext={said}
            >
              <span className={s.knob}>
                <i>{tag}</i>
              </span>
            </div>
          </div>
        </div>

        {hasBin && (
          <div className={s.binbox}>
            <Bin m={m} litKey={litKey} go={go} />
          </div>
        )}
        <Lists m={m} className={s.lists} live={env.awake} />
      </main>
    </div>
  )
}
