import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createFilm } from './film'
import { fonts } from './fonts'
import Frames, { RestList } from './Frames'
import { build, FULL, isRtl } from './model'
import { Dust, Letter, Spool } from './Parts'
import { paintTile } from './tile'
import s from './machine.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLOURS = { machine: '#8b9094', room: '#1a1c1e', glow: '#e9ebd8', film: '#0c0d0c', ink: '#2c2a24', amber: '#f0a73a' }
const LIMITS = [FULL, 76, 62, 50, 40, 32, 26] // words on a frame: tried in turn until the page fits the glass
const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// Runs while the page is being read in, before React: with scripts on, the machine is shown; without them,
// or when they fail to arrive, every frame of every reel is laid out as an ordinary document.
const EARLY = `(function(r){r.setAttribute('data-live','');setTimeout(function(){r.hasAttribute('data-ready')||r.removeAttribute('data-live')},9000)})(document.currentScript.parentNode)`

const plural = (n) => `${n} frame${n === 1 ? '' : 's'}`

export default function MicrofilmReader({ resume, settings }) {
  const [limits, setLimits] = useState({})
  const model = useMemo(() => build(resume, settings, limits), [resume, settings, limits])
  const { reels } = model
  const rtl = settings?.direction === 'rtl' || (settings?.direction !== 'ltr' && isRtl(resume))
  const dir = rtl ? -1 : 1
  const colours = useMemo(() => {
    const own = settings?.colors || {}
    return Object.fromEntries(Object.entries(COLOURS).map(([k, d]) => [k, HEX.test(own[k]) ? own[k] : d]))
  }, [settings])

  const [at, setAt] = useState(() => ({ reel: Math.max(0, reels.findIndex((r) => r.id === settings?.opening)), frame: 0 }))
  const [live, setLive] = useState(false)
  const [moving, setMoving] = useState(false)
  const [said, setSaid] = useState('')
  const [size, setSize] = useState('')
  const [list, setList] = useState(null)

  const reelNow = Math.min(at.reel, reels.length - 1)
  const reel = reels[reelNow]
  const frameNow = Math.min(at.frame, reel.frames.length - 1)
  const total = reel.frames.length
  const now = reel.frames[frameNow]

  const root = useRef(null)
  const glass = useRef(null)
  const screen = useRef(null)
  const strip = useRef(null)
  const stripBox = useRef(null)
  const spool = useRef(null)
  const film = useRef(null)
  const tiles = useRef(new Map())
  const painting = useRef(0)
  const wanted = useRef(null) // where focus should go once the film has stopped
  const place = useRef(null) // which document is under the lens, kept through a re-count of the frames
  const latest = useRef({})
  latest.current = { reels, reel, reelNow, frameNow, total }

  /* ---- the room behind the machine ---- */
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colours.room
    return () => {
      document.body.style.background = before
    }
  }, [colours.room])

  useBrowserLayout(() => {
    const el = root.current
    el.setAttribute('data-live', '')
    el.setAttribute('data-ready', '')
    setLive(true)
    // on paper the frames are an ordinary document
    const off = () => el.removeAttribute('data-live')
    const on = () => el.setAttribute('data-live', '')
    window.addEventListener('beforeprint', off)
    window.addEventListener('afterprint', on)
    return () => {
      window.removeEventListener('beforeprint', off)
      window.removeEventListener('afterprint', on)
    }
  }, [])

  /* ---- the small pictures the moving film is made of ---- */
  const paintOne = useCallback((i) => {
    if (tiles.current.has(i)) return
    const { reel } = latest.current
    const el = root.current?.querySelector(`[data-reel="${reel.id}"]`)?.querySelectorAll('[data-frame]')[i]
    const box = glass.current
    if (!el || !box) return
    const cs = getComputedStyle(root.current)
    const tile = paintTile(el, box.clientWidth, box.clientHeight, { film: colours.film, hole: cs.getPropertyValue('--hole').trim() || '#cfd1c0' })
    if (tile) tiles.current.set(i, tile)
  }, [colours])

  const paintAll = useCallback(() => {
    clearTimeout(painting.current)
    tiles.current.clear()
    const { frameNow, total } = latest.current
    // the ones nearest to the lens first, a few at a time
    const queue = Array.from({ length: total }, (_, i) => i).sort((a, b) => Math.abs(a - frameNow) - Math.abs(b - frameNow))
    const some = () => {
      const until = performance.now() + 9
      do paintOne(queue.shift())
      while (queue.length && performance.now() < until)
      film.current?.ready()
      if (queue.length) painting.current = setTimeout(some, 12)
    }
    some()
  }, [paintOne])

  /* ---- the transport ---- */
  useEffect(() => {
    if (!live) return
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
    const f = createFilm({
      screen: screen.current,
      strip: strip.current,
      dir,
      colours: { film: colours.film, page: colours.glow, leader: '#b4b7a6', gate: '#50555a', face: getComputedStyle(root.current).fontFamily },
      titleOf: () => {
        const { letter, title } = latest.current.reel
        return [`REEL ${letter}  ${title.toUpperCase()}`, title.toUpperCase()]
      },
      tileOf: (i) => tiles.current.get(i) || null,
      onIndex: (i) => {
        setList(null)
        setAt((a) => (a.frame === i ? a : { ...a, frame: i }))
      },
      onMove: setMoving,
      onCrank: (deg) => {
        if (spool.current) spool.current.style.transform = `rotate(${deg}deg)`
      },
      onRest: () => {
        const { reel, frameNow, total } = latest.current
        setSaid(`Frame ${frameNow + 1} of ${total}, reel ${reel.letter}, ${reel.title}`)
        if (wanted.current) {
          wanted.current = null
          root.current?.querySelector(`[data-reel="${reel.id}"] [data-cur]`)?.focus({ preventScroll: true })
        }
      },
    })
    film.current = f
    f.calm(quiet.matches)
    const change = () => f.calm(quiet.matches)
    quiet.addEventListener('change', change)
    const measure = () => {
      const g = glass.current
      const b = stripBox.current
      if (!g?.clientWidth || !b?.clientWidth) return
      const page = g.querySelector('[data-page]')
      const thumb = f.size({ page: { w: page.clientWidth, h: page.clientHeight }, W: g.clientWidth, H: g.clientHeight, SW: b.clientWidth, SH: b.clientHeight, density: Math.min(2, window.devicePixelRatio || 1) })
      b.style.setProperty('--gate', `${Math.round(thumb.w + 20)}px`)
      setSize(`${g.clientWidth}x${g.clientHeight}`)
    }
    measure()
    f.frames(latest.current.total, latest.current.frameNow)
    let wait = 0
    const seen = new ResizeObserver(() => {
      clearTimeout(wait)
      wait = setTimeout(measure, 120)
    })
    seen.observe(glass.current)
    seen.observe(stripBox.current)
    let gone = false
    // letters measured before their face arrived are measured again
    const again = () => !gone && setSize((v) => `${v} `)
    document.fonts?.ready.then(again)
    document.fonts?.addEventListener?.('loadingdone', again)
    return () => {
      gone = true
      document.fonts?.removeEventListener?.('loadingdone', again)
      clearTimeout(wait)
      clearTimeout(painting.current)
      seen.disconnect()
      quiet.removeEventListener('change', change)
      f.destroy()
      film.current = null
    }
  }, [live, dir, colours])

  // a new size of glass starts again from the full ninety words
  const sized = useRef('')
  useBrowserLayout(() => {
    if (!size || sized.current === size) return
    sized.current = size
    setLimits({})
  }, [size])

  // Too much text for this glass: put fewer words on each frame of this reel. Every frame of the loaded reel is laid out,
  // so this is settled before anything is drawn.
  useBrowserLayout(() => {
    if (!size) return
    // a card, a certificate or a slip is one piece: it is set smaller instead
    for (const p of root.current.querySelectorAll(`[data-reel="${reel.id}"] :is([data-kind="card"],[data-kind="certificate"],[data-kind="slip"],[data-kind="rest"]) > [data-page]`)) {
      p.removeAttribute('data-tight')
      if (p.scrollHeight > p.clientHeight + 1) p.setAttribute('data-tight', '')
    }
    const pages = root.current.querySelectorAll(`[data-reel="${reel.id}"] [data-kind]:not([data-kind="card"],[data-kind="certificate"],[data-kind="slip"],[data-kind="rest"]) > [data-page]`)
    const next = LIMITS[LIMITS.indexOf(limits[reel.id] || FULL) + 1]
    if (next && [...pages].some((p) => p.scrollHeight > p.clientHeight + 1)) setLimits((l) => ({ ...l, [reel.id]: next }))
  }, [size, limits, reel.id])

  // the count of frames changed under the lens: stay with the same document
  useBrowserLayout(() => {
    if (!film.current || !size) return
    const was = place.current
    if (was && was.reel === reel.id && was.frames !== reel.frames) {
      let to = reel.frames.findIndex((f) => f.key === was.key)
      if (to < 0) to = reel.frames.findLastIndex((f) => f.item === was.item)
      if (to < 0) to = 0
      film.current.frames(total, to)
      if (to !== frameNow) setAt((a) => ({ ...a, frame: to }))
    }
    paintAll()
  }, [reel, size, paintAll])
  useBrowserLayout(() => {
    place.current = { reel: reel.id, frames: reel.frames, key: now.key, item: now.item }
  })

  /* ---- where to ---- */
  const go = useCallback((id, frame = 0) => {
    const { reels, reelNow } = latest.current
    const to = typeof id === 'number' ? clamp(id, 0, reels.length - 1) : reels.findIndex((r) => r.id === id)
    const f = film.current
    if (to < 0 || !f) return
    setList(null)
    if (root.current.querySelector('[data-frame][data-cur]')?.contains(document.activeElement)) wanted.current = true
    if (to === reelNow) return f.wind(frame)
    f.thread(() => {
      setAt({ reel: to, frame })
      f.frames(latest.current.reels[to].frames.length, frame)
    })
  }, [])

  const openList = useCallback((f) => setList(f), [])
  const listBox = useRef(null)
  const opener = useRef(null)
  useEffect(() => {
    if (!list) return
    opener.current = document.activeElement
    listBox.current?.focus({ preventScroll: true })
    return () => opener.current?.focus?.({ preventScroll: true })
  }, [list])

  /* ---- the hand on the strip and on the glass ---- */
  const hand = (what) => ({
    onPointerDown: (e) => {
      if (e.button || !film.current || list) return
      const el = e.currentTarget
      const id = e.pointerId
      const x0 = e.clientX
      const y0 = e.clientY
      let x = x0
      let pulling = false
      const move = (m) => {
        if (m.pointerId !== id) return
        if (!pulling) {
          if (Math.abs(m.clientX - x0) < 6) return
          if (what === 'glass' && Math.abs(m.clientY - y0) > Math.abs(m.clientX - x0) * 1.4) return done(m)
          pulling = true
          x = m.clientX
          el.setPointerCapture?.(id)
          el.dataset.pulled = '1'
        }
        const dx = m.clientX - x
        x = m.clientX
        if (dx) film.current?.drag((-dir * dx) / film.current.pitch()[what])
      }
      const done = (m) => {
        if (m.pointerId !== id) return
        el.removeEventListener('pointermove', move)
        el.removeEventListener('pointerup', done)
        el.removeEventListener('pointercancel', done)
        if (pulling) {
          film.current?.release()
          setTimeout(() => delete el.dataset.pulled, 0)
        } else if (what === 'strip' && m.type === 'pointerup') {
          const r = el.getBoundingClientRect()
          film.current?.wind(film.current.under(m.clientX - r.left - r.width / 2))
        }
      }
      el.addEventListener('pointermove', move)
      el.addEventListener('pointerup', done)
      el.addEventListener('pointercancel', done)
    },
    // letting go of the film over a link is not a press on the link
    onClickCapture: (e) => {
      if (e.currentTarget.dataset.pulled) {
        e.preventDefault()
        e.stopPropagation()
      }
    },
    onDragStart: (e) => e.preventDefault(),
  })

  /* ---- the hand on the crank: one slow turn is one frame, and turning faster changes up a gear ---- */
  const wound = useRef(false)
  const crankDown = (e) => {
    if (e.button || !film.current) return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const angle = (m) => (Math.atan2(m.clientY - r.top - r.height / 2, m.clientX - r.left - r.width / 2) * 180) / Math.PI
    let a = angle(e)
    let t = performance.now()
    let sum = 0
    let rate = 0
    wound.current = false
    el.setPointerCapture?.(e.pointerId)
    const move = (m) => {
      const b = angle(m)
      const d = ((b - a + 540) % 360) - 180
      const now = performance.now()
      a = b
      sum += Math.abs(d)
      rate += (Math.abs(d) / 360 / Math.max(0.004, (now - t) / 1000) - rate) * 0.25
      t = now
      if (sum < 8) return
      wound.current = true
      film.current?.drag((dir * d * (1 + clamp((rate - 0.8) * 3, 0, 9))) / 360, (dir * d) / 360)
    }
    const done = () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', done)
      el.removeEventListener('pointercancel', done)
      if (wound.current) film.current?.release()
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', done)
    el.addEventListener('pointercancel', done)
  }
  const crankClick = () => {
    if (wound.current) wound.current = false
    else film.current?.step(1)
  }

  /* ---- wheel and keys ---- */
  useEffect(() => {
    if (!live) return
    const el = root.current
    const wheel = (e) => {
      if (e.ctrlKey || !film.current || !el.hasAttribute('data-live') || e.target.closest?.('[data-list]')) return
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX * dir : e.deltaY
      const page = e.target.closest?.('[data-page]')
      if (page && d === e.deltaY && page.scrollHeight > page.clientHeight + 1) {
        if (d > 0 ? page.scrollTop + page.clientHeight < page.scrollHeight - 1 : page.scrollTop > 0) return
      }
      e.preventDefault()
      const unit = e.deltaMode === 1 ? 32 : 1
      film.current.drag(clamp((d * unit) / 420, -0.9, 0.9))
    }
    const key = (e) => {
      const f = film.current
      if (!f || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !el.hasAttribute('data-live')) return
      if (e.target.closest?.('[data-list]')) {
        if (e.key === 'Escape') setList(null)
        return
      }
      const { reelNow, total } = latest.current
      const onStrip = e.target.closest?.('[role="slider"]')
      const act = {
        ArrowRight: () => f.step(dir),
        ArrowLeft: () => f.step(-dir),
        ArrowUp: onStrip && (() => f.step(1)),
        ArrowDown: onStrip && (() => f.step(-1)),
        PageDown: () => reelNow < latest.current.reels.length - 1 && go(reelNow + 1),
        PageUp: () => reelNow > 0 && go(reelNow - 1),
        Home: () => f.wind(0),
        End: () => f.wind(total - 1),
      }[e.key]
      if (!act) return
      e.preventDefault()
      if (el.querySelector('[data-frame][data-cur]')?.contains(document.activeElement)) wanted.current = true
      act()
    }
    el.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', key)
    return () => {
      el.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', key)
    }
  }, [live, dir, go])

  const style = Object.fromEntries(Object.entries(colours).map(([k, v]) => [`--${k}`, v]))
  const letter = reel.letter

  return (
    <div ref={root} className={`${s.root} ${fonts}`} dir={rtl ? 'rtl' : 'ltr'} style={style} data-moving={moving || undefined} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: EARLY }} />
      <h1 className={s.name}>{resume.basics.name}</h1>
      <div className={s.room} aria-hidden="true">
        <i className={s.shelves} />
        <i className={s.desk} />
        <i className={s.spill} />
      </div>

      <nav className={s.boxes} aria-label="Reels" data-n={reels.length}>
        <ul>
          {reels.map((r, i) => (
            <li key={r.id}>
              <button type="button" className={s.box} aria-current={i === reelNow ? 'true' : undefined} onClick={() => (i === reelNow ? film.current?.wind(0) : go(i))} aria-label={`Reel ${r.letter}, ${r.title}, ${plural(r.frames.length)}${i === reelNow ? ', on the machine' : ''}`}>
                <span className={s.label}>
                  <Letter letter={r.letter} />
                  <span className={s.boxText}>
                    <b>{r.title}</b>
                    <small dir="ltr">
                      {r.note && <span>{r.note}, </span>}
                      {plural(r.frames.length)}
                    </small>
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <main className={s.machine}>
        <i className={s.visor} aria-hidden="true" />
        <div className={s.recess}>
          <i className={s.wallTop} aria-hidden="true" />
          <i className={s.wallLeft} aria-hidden="true" />
          <i className={s.wallRight} aria-hidden="true" />
          <i className={s.wallFoot} aria-hidden="true" />
          <div ref={glass} className={s.glass} {...hand('glass')}>
            <Frames reels={reels} at={{ reel: reelNow, frame: frameNow }} live={live} go={go} openList={openList} />
            <canvas ref={screen} className={s.screen} aria-hidden="true" />
            <i className={s.bands} aria-hidden="true" />
            <i className={s.lamp} aria-hidden="true" />
            {settings?.dust !== false && <Dust />}
            {list && (
              <div className={s.list} data-list="" role="dialog" aria-modal="true" aria-label={`The rest of reel ${letter}`} ref={listBox} tabIndex={-1}>
                <div className={s.listTop}>
                  <h3>The rest of reel {letter}</h3>
                  <button type="button" onClick={() => setList(null)}>
                    Close
                  </button>
                </div>
                <RestList f={list} />
              </div>
            )}
          </div>
        </div>
        <div className={s.panel}>
          <p className={s.counter} dir="ltr" aria-hidden="true">
            <i className={s.pilot} />
            <span>Reel</span>
            <b>{letter}</b>
            <span>Frame</span>
            <b>{String(frameNow + 1).padStart(2, '0')}</b>
            <span>of</span>
            <b>{String(total).padStart(2, '0')}</b>
          </p>
          <div className={s.keys}>
            <button type="button" disabled={frameNow === 0} onClick={() => film.current?.step(-1)}>
              Back
            </button>
            <button type="button" disabled={frameNow === total - 1} onClick={() => film.current?.step(1)}>
              Forward
            </button>
            {model.contact && (
              <button type="button" onClick={() => film.current?.wind(total - 1)}>
                Contact
              </button>
            )}
          </div>
        </div>
      </main>

      <div className={s.side}>
        <div className={s.plate} dir="ltr" aria-hidden="true">
          <p>To read</p>
          <ol>
            <li>Pick a reel from the boxes.</li>
            <li>Wind with the crank, or pull the film.</li>
            <li>Let go. The page finds its own focus.</li>
          </ol>
        </div>
        <button type="button" className={s.crank} onPointerDown={crankDown} onClick={crankClick} aria-label="Crank: wind one frame on">
          <Spool turning={spool} />
        </button>
      </div>

      <div className={s.carriage}>
        <i className={s.lens} aria-hidden="true" />
        <div
          ref={stripBox}
          className={s.strip}
          role="slider"
          tabIndex={0}
          aria-label="Film"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={frameNow + 1}
          aria-valuetext={`Frame ${frameNow + 1} of ${total}, reel ${letter}: ${now.title}`}
          {...hand('strip')}
        >
          <canvas ref={strip} aria-hidden="true" />
          <i className={s.gate} aria-hidden="true" />
        </div>
        <i className={s.roller} aria-hidden="true" />
        <i className={s.roller} aria-hidden="true" />
      </div>
      <p className={s.sr} aria-live="polite">
        {said}
      </p>
    </div>
  )
}
