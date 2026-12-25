import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { WORDS, bands, model, pages, print, tune } from './model'
import { hiss } from './sound'
import Story from './Story'
import s from './radio.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const SIZES = [0.88, 1, 1.18, 1.38] // the four positions of the volume knob
const useBefore = typeof window === 'undefined' ? useEffect : useLayoutEffect
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

// with scripts off the set is a still drawing with the first station on, and every station is written out beside it
const unscripted =
  `.${s.room}{height:auto!important;overflow:visible!important}.${s.live}{display:none!important}.${s.tuner}{cursor:default!important}` +
  `@media(min-width:1001px){.${s.stage}{position:sticky!important;top:22vh;transform:scale(.52);transform-origin:0 0}.${s.stage}::before{display:none}.${s.written}{margin:-100vh 5vw 0 53vw!important}}` +
  // a small glass cannot carry every name of the wide one
  `@media(max-width:600px){.${s.names} :is([data-kind=project],[data-kind=note]) a{display:none}}`

export default function RadioDial({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const dir = m.rtl ? -1 : 1

  // what the glass can carry depends on its size; the build assumes a wide one
  const [glass, setGlass] = useState({ w: 620, h: 280, cloth: 0, phone: false, touch: false })
  const room = glass.w < 480 ? 7 : 12
  const all = useMemo(() => bands(m.stations, room), [m, room])
  const [bandNo, setBand] = useState(0)
  const b = Math.min(bandNo, all.length - 1)
  const few = all[b].list.length < 5 // then the names can be printed larger
  const em = Math.round((glass.phone ? 12 : clamp(Math.round(glass.w / 46), 13, 17)) * (few ? 1.4 : 1))
  const list = useMemo(() => {
    const l = tune(all[b].list)
    const rows = Math.min(clamp(Math.floor(glass.h / (glass.touch ? 44 : 38)), 3, 7), Math.max(3, l.length))
    const lines = Math.max(1, Math.floor((glass.h / rows - 5) / (em * 1.09)))
    return print(l, glass.w, rows, em, lines).map((st) => ({ ...st, rows, lines }))
  }, [all, b, glass, em])

  const [view, setView] = useState({ near: m.stations[0].id, locked: true, now: list[0].x })
  const [pageNo, setPage] = useState(0)
  const [vol, setVol] = useState(1)
  const [sound, setSound] = useState(false)
  const [used, setUsed] = useState(false) // has the visitor tuned yet?

  const near = list.find((st) => st.id === view.near) || list[0]
  // sixty words to a page, or fewer when the cloth is too small for them: see the effect that measures it
  const [lettered, setLettered] = useState(false) // are the typefaces in?
  const fitKey = `${near.id} ${vol} ${glass.w} ${glass.h} ${glass.cloth} ${lettered}`
  const [fit, setFit] = useState({ key: '', words: WORDS })
  const words = fit.key === fitKey ? fit.words : WORDS
  const text = useMemo(() => pages(near.blocks, words), [near.blocks, words])
  const page = Math.min(pageNo, text.length - 1)

  const setRef = useRef(null)
  const glassRef = useRef(null)
  const readRef = useRef(null)
  const namesRef = useRef(null)
  const tunerRef = useRef(null)
  const faintRef = useRef(null)
  const cardRef = useRef(null)
  const audio = useRef(null)
  // everything that moves lives here, outside React: the pointer, where it is going and what it has caught
  const live = useRef({ pos: list[0].x, raw: list[0].x, target: list[0].x, list, near: list[0].id, locked: true, want: null, frame: 0, still: false, tick: 0, clear: 1, letters: [], moved: false })

  // ---- the needle, the lamp, the eye and the letters follow one number: where the pointer is
  const letters = useCallback(() => {
    const L = live.current
    for (const el of L.letters) {
      const flicker = L.still ? 0 : (((el.t * 9973 + L.tick * 0.618) % 1) - 0.5) * 0.16
      const on = el.t + flicker < L.clear
      if (on !== el.on) {
        el.on = on
        if (on) el.node.setAttribute('data-on', '')
        else el.node.removeAttribute('data-on')
      }
    }
  }, [])

  const paint = useCallback(() => {
    const L = live.current
    let st = L.list[0]
    for (const x of L.list) if (Math.abs(x.x - L.pos) < Math.abs(st.x - L.pos)) st = x
    const away = Math.abs(st.x - L.pos)
    const signal = away < 0.02 ? 1 : clamp(1 - away / st.reach, 0, 1)
    L.clear = signal === 1 ? 2 : 0.07 + 0.95 * signal ** 1.4
    const css = setRef.current?.style
    if (css) {
      css.setProperty('--x', `${dir > 0 ? L.pos : 100 - L.pos}%`)
      css.setProperty('--signal', signal.toFixed(3))
      css.setProperty('--turn', `${(L.pos * 5.4 * dir).toFixed(2)}deg`)
      css.setProperty('--roll', `${(L.pos * 7 * dir).toFixed(1)}px`)
    }
    audio.current?.set(signal, away)
    letters()
    if (L.near !== st.id || (L.locked && away > 0.25)) {
      if (L.near !== st.id) setPage(0)
      L.near = st.id
      L.locked = false
      setView((v) => ({ ...v, near: st.id, locked: false }))
    }
    return { st, away }
  }, [dir, letters])

  const run = useCallback(() => {
    const L = live.current
    if (L.frame) return
    let last = performance.now()
    const step = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000)
      last = t
      const gap = L.target - L.pos
      // it eases in, and never crosses the band faster than the eye can follow
      const move = clamp(gap * (1 - Math.exp(-dt / 0.1)), -130 * dt, 130 * dt)
      L.pos = L.still || Math.abs(gap) < 0.04 ? L.target : L.pos + move
      const { st, away } = paint()
      if (L.pos !== L.target) {
        L.frame = requestAnimationFrame(step)
        return
      }
      L.frame = 0
      L.want = null
      const locked = away < 0.02
      L.locked = locked
      setView({ near: st.id, locked, now: Math.round(L.pos) })
      if (locked && L.moved && !L.drag) window.history.replaceState(window.history.state, '', `#${encodeURIComponent(st.id)}`)
    }
    L.frame = requestAnimationFrame(step)
  }, [paint])

  // Move the pointer to a place on the band. Close to a station it is pulled onto it.
  const aim = useCallback(
    (raw, way = 0) => {
      const L = live.current
      const from = L.raw
      L.raw = clamp(raw, 0, 100)
      L.target = L.raw
      // a step with the keys is only caught by a station ahead of it, so one step is enough to leave
      for (const st of L.list) if (Math.abs(st.x - L.raw) <= st.lock && (!way || (st.x - from) * way > 0.05)) L.target = st.x
      if (way) L.raw = L.target
      run()
    },
    [run],
  )

  const goTo = useCallback(
    (id) => {
      const L = live.current
      const st = L.list.find((x) => x.id === id)
      L.want = id // until it gets there, whatever happens to the glass in the meantime
      if (st) {
        L.raw = L.target = st.x
        run()
      } else {
        const i = all.findIndex((x) => x.list.some((y) => y.id === id))
        if (i >= 0) setBand(i)
      }
    },
    [all, run],
  )
  const pick = (id) => {
    live.current.moved = true
    setUsed(true)
    goTo(id)
  }

  const here = useRef(goTo)
  here.current = goTo

  // the glass has been reprinted: another band, or another size of window
  useBefore(() => {
    const L = live.current
    if (L.list === list) return
    L.list = list
    const st = list.find((x) => x.id === (L.want || L.near))
    if (L.want && st) here.current(L.want)
    else if (st && (L.locked || !L.moved)) {
      if (L.locked) L.pos = L.raw = L.target = st.x
      else if (L.target !== 0) L.raw = L.target = st.x
      paint()
      run()
    } else if (!st) here.current(L.want || L.near)
    else paint()
  }, [list, paint, run])

  // the letters on the cloth, looked up once each time they are set
  useBefore(() => {
    const L = live.current
    L.letters = faintRef.current ? [...faintRef.current.querySelectorAll('[data-t]')].map((node) => ({ node, t: Number(node.dataset.t), on: node.hasAttribute('data-on') })) : []
    letters()
  }, [near.id, page, text, view.locked, letters])

  useBefore(() => {
    const box = readRef.current
    if (glass.cloth && words > 12 && box.scrollHeight > box.clientHeight + 1) setFit({ key: fitKey, words: Math.max(12, Math.floor(words * 0.86)) })
  }, [fitKey, words, page, view.locked, glass.cloth])

  // while nothing is tuned the caught letters come and go
  useEffect(() => {
    if (view.locked || live.current.still) return
    let frame
    const t = setInterval(() => {
      if (document.hidden) return
      live.current.tick++
      // through a frame, so that a set scrolled out of sight in the gallery stays quiet
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(letters)
    }, 130)
    return () => {
      clearInterval(t)
      cancelAnimationFrame(frame)
    }
  }, [view.locked, letters])

  // ---- switching on
  const warm = settings?.warmup !== false
  useBefore(() => {
    const L = live.current
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
    const still = () => (L.still = quiet.matches)
    still()
    quiet.addEventListener('change', still)

    const named = () => {
      try {
        return decodeURIComponent(window.location.hash.slice(1))
      } catch {
        return ''
      }
    }
    const known = (id) => id && m.stations.some((st) => st.id === id)
    let t
    if (known(named())) here.current(named())
    else if (warm && !L.still) {
      // the pointer rests at the low end until the lamp is up, then drifts onto the first station
      L.pos = L.raw = L.target = 0
      paint()
      L.locked = false
      setView((v) => ({ ...v, locked: false }))
      t = setTimeout(() => !L.moved && here.current(m.stations[0].id), 1500)
    }
    const onHash = () => {
      if (!known(named())) return
      L.moved = true
      here.current(named())
    }
    window.addEventListener('hashchange', onHash)
    return () => {
      clearTimeout(t)
      quiet.removeEventListener('change', still)
      window.removeEventListener('hashchange', onHash)
      cancelAnimationFrame(L.frame)
      L.frame = 0
    }
  }, [m, warm, paint])

  useBefore(() => {
    const phone = window.matchMedia('(max-width: 600px)')
    const touch = window.matchMedia('(max-width: 1000px), (pointer: coarse)')
    const measure = () => {
      const r = namesRef.current.getBoundingClientRect()
      const next = { w: Math.round(r.width), h: Math.round(r.height), cloth: readRef.current.clientHeight, phone: phone.matches, touch: touch.matches }
      setGlass((g) => (Object.keys(next).every((k) => g[k] === next[k]) ? g : next))
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(namesRef.current)
    watch.observe(readRef.current)
    return () => watch.disconnect()
  }, [])

  useEffect(() => {
    let here = true
    document.fonts?.ready.then(() => here && setLettered(true))
    return () => {
      here = false
    }
  }, [])

  // the wall behind the set, for when the page is pulled past its end
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = '#1a100a'
    return () => {
      document.body.style.background = before
    }
  }, [])

  // ---- sound, only once asked for
  const toggleSound = () => {
    if (!audio.current) audio.current = hiss()
    if (!audio.current) return
    audio.current.pause(sound)
    setSound(!sound)
    paint()
  }
  useEffect(() => {
    if (!sound) return
    const onHide = () => audio.current?.pause(document.hidden)
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [sound])
  useEffect(
    () => () => {
      audio.current?.close()
      audio.current = null
    },
    [],
  )

  // ---- hands on the set
  const begin = () => {
    const L = live.current
    L.moved = true
    L.drag = true
    L.want = null
    L.raw = L.target
    setUsed(true)
  }
  const settle = () => {
    const L = live.current
    L.drag = false
    // let go near a station and it is caught; let go in empty air and the hiss stays
    let best = null
    for (const st of L.list) {
      const d = Math.abs(st.x - L.raw)
      if (d <= Math.max(st.lock, st.reach * 0.75) && (!best || d < best.d)) best = { d, st }
    }
    if (best) L.raw = L.target = best.st.x
    run()
  }
  const turn = (by) => {
    aim(live.current.raw + by)
  }

  const grip = useRef(null)
  const onTunerDown = (e) => {
    if (e.button) return
    const box = e.currentTarget.getBoundingClientRect()
    const cx = box.left + box.width / 2
    const cy = box.top + box.height / 2
    e.currentTarget.setPointerCapture(e.pointerId)
    grip.current = { cx, cy, r: box.width / 2, a: Math.atan2(e.clientY - cy, e.clientX - cx), x: e.clientX }
    begin()
  }
  const onTunerMove = (e) => {
    const g = grip.current
    if (!g) return
    if (glass.phone) {
      turn(((e.clientX - g.x) / (g.r * 2)) * 62 * dir)
      g.x = e.clientX
      return
    }
    const dx = e.clientX - g.cx
    const dy = e.clientY - g.cy
    if (Math.hypot(dx, dy) < g.r * 0.18) return // too close to the middle to say which way it turns
    const a = Math.atan2(dy, dx)
    let d = a - g.a
    if (d > Math.PI) d -= Math.PI * 2
    if (d < -Math.PI) d += Math.PI * 2
    g.a = a
    turn((d / (Math.PI * 2)) * 62 * dir)
  }
  const onTunerUp = () => {
    if (!grip.current) return
    grip.current = null
    settle()
  }

  // a finger or a mouse along the glass takes the pointer with it; a press on a name is a link
  const sweep = useRef(null)
  const swept = useRef(false)
  const along = (e) => {
    const box = namesRef.current.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * 100
    return dir > 0 ? x : 100 - x
  }
  const onGlassDown = (e) => {
    if (e.button) return
    swept.current = false
    sweep.current = { x: e.clientX, y: e.clientY, on: false }
  }
  const onGlassMove = (e) => {
    const g = sweep.current
    if (!g) return
    if (!g.on) {
      if (Math.abs(e.clientX - g.x) < 6) return
      g.on = true
      swept.current = true
      glassRef.current.setPointerCapture(e.pointerId)
      begin()
    }
    aim(along(e))
  }
  const onGlassUp = (e) => {
    const g = sweep.current
    sweep.current = null
    if (!g) return
    if (g.on) return settle()
    if (e.type === 'pointerup' && !e.target.closest('a')) {
      begin()
      aim(along(e))
      settle()
    }
  }

  // the wheel over the knob or the glass
  const wheelTo = useRef(null)
  wheelTo.current = (e) => {
    e.preventDefault()
    const L = live.current
    if (!L.wheel) begin()
    clearTimeout(L.wheel)
    turn(clamp((Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX * dir) * 0.025, -4, 4))
    L.wheel = setTimeout(() => {
      L.wheel = 0
      settle()
    }, 220)
  }
  useEffect(() => {
    const on = (e) => wheelTo.current(e)
    const spots = [tunerRef.current, glassRef.current]
    const L = live.current
    spots.forEach((n) => n.addEventListener('wheel', on, { passive: false }))
    return () => {
      clearTimeout(L.wheel)
      spots.forEach((n) => n.removeEventListener('wheel', on))
    }
  }, [])

  const nextStation = (way) => {
    const L = live.current
    const past = L.list.filter((st) => (way > 0 ? st.x > L.target + 0.05 : st.x < L.target - 0.05))
    const st = way > 0 ? past[0] : past[past.length - 1]
    // the contact station is on every band, so it is only the end of the last one
    const skip = st && st.kind === 'contact' && b < all.length - 1
    if (st && !skip) return pick(st.id)
    const other = all[b + way]?.list.filter((x) => x.kind !== 'contact' || b + way === all.length - 1)
    if (other) pick(way > 0 ? other[0].id : other[other.length - 1].id)
  }
  const changeBand = (to = (b + 1) % all.length) => pick(all[to].list[0].id)

  const keys = (e, tuning) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const right = { ArrowRight: dir, ArrowLeft: -dir, ArrowUp: 1, ArrowDown: -1 }[e.key]
    if (e.key === 'PageUp' || e.key === 'PageDown') nextStation(e.key === 'PageUp' ? 1 : -1)
    else if ((e.key === 'b' || e.key === 'B') && all.length > 1) changeBand()
    else if (tuning && right) {
      const L = live.current
      begin()
      L.drag = false
      aim(L.raw + right, right)
    } else if (tuning && (e.key === 'Home' || e.key === 'End')) pick(list[e.key === 'Home' ? 0 : list.length - 1].id)
    else return
    e.preventDefault()
  }
  const onKeys = useRef(null)
  onKeys.current = keys
  // arrows also work before anything has been pressed or tabbed to
  useEffect(() => {
    const on = (e) => {
      if (document.activeElement && document.activeElement !== document.body) return
      if (!/^(Arrow|Page|Home|End)/.test(e.key) || e.altKey || e.ctrlKey || e.metaKey) return
      tunerRef.current.focus({ preventScroll: true })
      onKeys.current(e, true)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])

  const turnVolume = (e) => {
    const by = { ArrowUp: 1, ArrowRight: dir, ArrowDown: -1, ArrowLeft: -dir }[e.key]
    if (by) setVol((v) => clamp(v + by, 0, SIZES.length - 1))
    else if (e.key === 'Home') setVol(0)
    else if (e.key === 'End') setVol(SIZES.length - 1)
    else return
    e.preventDefault()
    e.stopPropagation()
  }

  const colors = settings?.colors || {}
  const style = { '--x': `${dir > 0 ? list[0].x : 100 - list[0].x}%`, '--size': SIZES[vol] }
  for (const [k, v] of Object.entries({ cabinet: '--wood', cloth: '--cloth', glow: '--glow', pointer: '--red', eye: '--eye' })) if (HEX.test(colors[k] || '')) style[v] = colors[k]

  const contents = text[page]
  const band = all[b]
  const hasHiss = settings?.hiss !== false

  return (
    <main className={`${s.room} ${fonts}`} dir={m.rtl ? 'rtl' : 'ltr'} data-warm={warm ? '' : undefined} style={style}>
      <noscript>
        <style>{unscripted}</style>
      </noscript>

      <div className={s.stage}>
        <div ref={setRef} className={s.set} onKeyDown={(e) => !e.defaultPrevented && keys(e, false)}>
          <div className={s.halo} aria-hidden="true" />
          <div className={s.cabinet} aria-hidden="true">
            <div className={s.slits}>
              {Array.from({ length: 13 }, (_, i) => (
                <i key={i} />
              ))}
            </div>
          </div>

          <header className={s.plate}>
            <h1 dir="auto" style={{ '--len': [...m.name].length }}>
              {m.name}
            </h1>
          </header>

          <div
            ref={glassRef}
            className={s.glass}
            onPointerDown={onGlassDown}
            onPointerMove={onGlassMove}
            onPointerUp={onGlassUp}
            onPointerCancel={onGlassUp}
            onClickCapture={(e) => {
              if (!swept.current || !e.detail) return
              e.preventDefault()
              e.stopPropagation()
              swept.current = false
            }}
            onDragStart={(e) => e.preventDefault()}
          >
            <div className={s.lamp} aria-hidden="true" />
            {m.line && (
              <p className={s.line} dir="auto">
                {m.line}
              </p>
            )}
            <div className={s.dial}>
              <nav ref={namesRef} className={s.names} aria-label="Stations" style={{ fontSize: em }}>
                <div className={s.spot} aria-hidden="true" />
                <div className={s.rules} aria-hidden="true">
                  {Array.from({ length: list[0].rows }, (_, i) => (
                    <i key={i} />
                  ))}
                </div>
                <ul>
                  {list.map((st) => (
                    <li key={st.id} style={{ insetInlineStart: `${st.x}%`, top: `${(st.row / st.rows) * 100}%`, height: `${100 / st.rows}%` }} data-kind={st.kind} data-back={st.back ? '' : undefined}>
                      <a
                        href={`#${encodeURIComponent(st.id)}`}
                        style={{ width: st.w }}
                        aria-current={view.locked && near.id === st.id ? 'true' : undefined}
                        data-near={near.id === st.id ? '' : undefined}
                        draggable={false}
                        onClick={(e) => {
                          e.preventDefault()
                          pick(st.id)
                        }}
                      >
                        <span dir="auto" style={{ WebkitLineClamp: st.lines }}>
                          {st.label}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
              <div className={s.ruler} aria-hidden="true">
                {list
                  .filter((st, i) => (st.kind === 'job' || st.kind === 'study') && st.start && !list.slice(0, i).some((o) => o.kind === st.kind && o.start && ((st.x - o.x) / 100) * glass.w < 38))
                  .map((st) => (
                    <span key={st.id} style={{ insetInlineStart: `${st.x}%` }}>
                      {st.start.slice(0, 4)}
                    </span>
                  ))}
              </div>
              <div className={s.needle} aria-hidden="true" />
            </div>
            <div className={s.shine} aria-hidden="true" />
          </div>

          <section className={s.cloth} aria-label="On the air">
            <div className={s.weave} aria-hidden="true" />
            <div className={s.light} aria-hidden="true" />
            <div ref={readRef} className={s.reading}>
              <div aria-live="polite" className={s.clear}>
                {view.locked && <Story st={near} page={contents} />}
              </div>
              {!view.locked && (
                <div ref={faintRef} className={s.faint} aria-hidden="true">
                  <Story st={near} page={contents} faint />
                </div>
              )}
            </div>
            <div className={`${s.foot} ${s.live}`}>
              <p className={s.hint}>
                <bdi>{!used && view.locked && m.stations.length > 1 ? (glass.phone ? 'Slide the wheel or tap a name.' : 'Turn the knob, or press a name on the glass.') : ''}</bdi>
              </p>
              {text.length > 1 && (
                <button
                  type="button"
                  className={s.jewel}
                  onClick={() => setPage((page + 1) % text.length)}
                  aria-label={`Page ${page + 1} of ${text.length}. ${page + 1 < text.length ? 'Read on' : 'Back to the first page'}`}
                >
                  <span>
                    {page + 1} of {text.length}
                  </span>
                  <i />
                </button>
              )}
            </div>
          </section>

          <div className={s.controls} data-card={m.skills.length > 0 ? '' : undefined}>
            {m.skills.length > 0 && (
              <button type="button" className={`${s.card} ${s.live}`} onClick={() => cardRef.current.showModal()} aria-haspopup="dialog">
                <b>Skills</b>
                <span className={s.cardList}>
                  {m.skills.slice(0, 4).map((g, i) => (
                    <span key={i} dir="auto">
                      {g.name || g.keywords[0]}
                    </span>
                  ))}
                </span>
                <em>Where to hear them</em>
              </button>
            )}
            <div className={s.eyebox} aria-hidden="true">
              <div className={s.tube}>
                <i />
              </div>
            </div>
            <div className={s.small}>
              <div className={`${s.control} ${s.live}`}>
                <div
                  className={s.volume}
                  role="slider"
                  tabIndex={0}
                  aria-label="Volume: text size"
                  aria-valuemin={1}
                  aria-valuemax={SIZES.length}
                  aria-valuenow={vol + 1}
                  aria-valuetext={['Small text', 'Ordinary text', 'Large text', 'Largest text'][vol]}
                  onKeyDown={turnVolume}
                  onClick={() => setVol((v) => (v + 1) % SIZES.length)}
                  style={{ '--at': `${(-105 + vol * 70) * dir}deg` }}
                >
                  <i />
                </div>
                <span className={s.word}>Volume</span>
              </div>
              {all.length > 1 && (
                <button
                  type="button"
                  className={`${s.control} ${s.band} ${s.live}`}
                  onClick={() => changeBand()}
                  aria-label={`Wave band ${b + 1} of ${all.length}: ${[band.name, band.years].filter(Boolean).join(', ')}. Change band`}
                >
                  <span className={s.rocker}>
                    {all.map((x, i) => (
                      <i key={i} data-on={i === b ? '' : undefined} />
                    ))}
                  </span>
                  <span className={s.word}>
                    {band.name}
                    {band.years && <small>{band.years}</small>}
                  </span>
                </button>
              )}
              {hasHiss && (
                <button type="button" className={`${s.control} ${s.hiss} ${s.live}`} aria-pressed={sound} onClick={toggleSound} aria-label="Hiss between stations">
                  <span className={s.toggle}>
                    <i />
                  </span>
                  <span className={s.word}>Hiss {sound ? 'on' : 'off'}</span>
                </button>
              )}
            </div>
          </div>

          <p className={s.maker} aria-hidden="true">
            Orvenna
          </p>

          <div className={s.tuning}>
            <div
              ref={tunerRef}
              className={s.tuner}
              role="slider"
              tabIndex={0}
              aria-label="Tuning"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(view.now)}
              aria-valuetext={view.locked ? near.label : 'Between stations'}
              onKeyDown={(e) => keys(e, true)}
              onPointerDown={onTunerDown}
              onPointerMove={onTunerMove}
              onPointerUp={onTunerUp}
              onPointerCancel={onTunerUp}
            >
              <span className={s.skirt} />
              <span className={s.ridges} />
              <span className={s.cap}>
                <i />
              </span>
              <span className={s.sheen} />
            </div>
            <span className={s.word}>Tuning</span>
          </div>
        </div>
      </div>

      {m.skills.length > 0 && (
        <dialog ref={cardRef} className={s.sheet} aria-labelledby="rd-skills" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
          <div className={s.paper}>
            <header>
              <h2 id="rd-skills">Skills</h2>
              <p>and where to hear them</p>
              <button type="button" onClick={() => cardRef.current.close()} aria-label="Put the card back">
                <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
                  <path d="M3 3l14 14M17 3L3 17" stroke="currentColor" strokeWidth="1.8" fill="none" />
                </svg>
              </button>
            </header>
            <Skills
              list={m.skills}
              onHear={(id) => {
                cardRef.current.close()
                pick(id)
              }}
            />
          </div>
        </dialog>
      )}

      <noscript>
        <div className={s.written}>
          {m.stations.map((st) => (
            <Story key={st.id} id={st.id} st={st} page={pages(st.blocks, 1e6)[0]} />
          ))}
          {m.skills.length > 0 && (
            <div className={s.story}>
              <h2 id="skills" className={s.title}>
                Skills
              </h2>
              <Skills list={m.skills} />
            </div>
          )}
        </div>
      </noscript>
    </main>
  )
}

const Skills = ({ list, onHear }) => (
  <dl className={s.skills}>
    {list.map((g, i) => (
      <div key={i}>
        {g.name && <dt dir="auto">{g.name}</dt>}
        {g.keywords.length > 0 && <dd dir="auto">{g.keywords.join(', ')}</dd>}
        {g.heard.length > 0 && (
          <dd className={s.heard}>
            {g.heard.map((st) => (
              <a
                key={st.id}
                href={`#${encodeURIComponent(st.id)}`}
                onClick={
                  onHear &&
                  ((e) => {
                    e.preventDefault()
                    onHear(st.id)
                  })
                }
              >
                {st.label}
              </a>
            ))}
          </dd>
        )}
      </div>
    ))}
  </dl>
)
