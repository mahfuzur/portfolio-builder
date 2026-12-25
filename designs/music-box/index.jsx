import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Bar from './Bar'
import { fonts } from './fonts'
import { DESK, flight, lay, lineY, links, paperAt, room, widest } from './layout'
import { PARTS, STUDS, bars as cutBars, model } from './model'
import { comb } from './sound'
import { midi, root } from './tune'
import { ARM, Comb, Crank, Slack, Thumb, archPath, combWidth } from './Works'
import s from './box.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['walnut', 'brass', 'steel', 'paper', 'ink', 'felt']
const useBefore = typeof window === 'undefined' ? useEffect : useLayoutEffect
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const LIMIT = 70 // words to a bar

export default function MusicBox({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const way = m.rtl ? -1 : 1
  const secs = Number(settings?.secondsPerTurn)
  const pace = 1 / (secs >= 0.5 && secs <= 6 ? secs : 1.8) // turns a second, when a key turns the crank

  // ---- the size of the box, and a band cut to fit it
  const [g, setG] = useState(DESK)
  const size = `${g.phone} ${g.W} ${g.H} ${g.d}`
  const [short, setShort] = useState({ size: '', of: {} }) // notes that need shorter bars than the others, by id
  const limits = short.size === size ? short.of : null
  const list = useMemo(() => cutBars(m.notes, (note) => limits?.[note.id] || (g.phone ? 56 : LIMIT), flight(g), links(g)), [m, limits, g])
  const [widths, setWidths] = useState({})
  const band = useMemo(() => lay(list, g, widths), [list, g, widths])
  const last = list.length - 1
  const facts = `${last} ${last === 1 ? 'turn' : 'turns'} of the crank, ${band.events.length} ${band.events.length === 1 ? 'hole' : 'holes'}.${g.phone ? '' : ' The letters of each title chose its notes.'}`

  const [at, setAt] = useState(0)
  const [sound, setSound] = useState(false)
  const now = Math.min(at, last)
  const part = list[now].part

  const rootRef = useRef(null)
  const trayRef = useRef(null)
  const floorRef = useRef(null)
  const trackRef = useRef(null)
  const combRef = useRef(null)
  const slackRef = useRef(null)
  const crankRef = useRef(null)
  const audio = useRef(null)
  // what moves is kept outside React: `p` is how many times the crank has gone round
  const live = useRef({ p: 0, x: 0, target: 0, held: 0, frame: 0, still: false, moved: false, lifts: [] }).current
  live.band = band
  live.g = g
  live.last = last
  live.list = list
  live.sound = sound
  live.base = useMemo(() => root(m.name), [m])

  const slackW = Math.max(40, g.phone ? g.W - g.tip - 50 - 22 : g.W - g.tip - combWidth(g) - 74)
  const lift = g.phone ? 9 : 17

  // ---- one number moves everything: nothing here has a life of its own
  const paint = useCallback(
    (p, secs = 0, spread = 0) => {
      const { band, g } = live
      const { places, events } = band
      const x = paperAt(places, p)
      const turn = live.still ? 0 : p * 360 * way
      trackRef.current.style.transform = `translate3d(${(x * way).toFixed(2)}px,0,0)`
      const css = rootRef.current.style
      css.setProperty('--x', `${(x * way).toFixed(1)}px`)
      css.setProperty('--roll', `${(live.still ? 0 : -x * way * 0.8).toFixed(1)}px`)
      for (const el of crankRef.current.querySelectorAll('[data-turn]')) {
        const k = el.dataset.turn
        if (k === 'knob') {
          const a = (turn * Math.PI) / 180
          el.setAttribute('transform', `translate(${(Math.sin(a) * ARM).toFixed(2)} ${(-Math.cos(a) * ARM).toFixed(2)})`)
        } else if (k === 'shade') el.setAttribute('transform', `translate(3 6) rotate(${turn.toFixed(2)})`)
        else el.setAttribute('transform', `rotate(${(k === 'big' ? -turn / 2 : k === 'small' ? turn + 15 : k === 'pinion' ? -turn * 2.5 + 15 : turn).toFixed(2)})`)
      }

      // the arch in the paper goes down as the first quarter turn pulls it tight
      const up = clamp(1 - p / 0.25, 0, 1)
      if (up !== live.up && slackRef.current) {
        live.up = up
        const box = slackRef.current
        const w = Number(box.getAttribute('width'))
        const d = archPath(w, g.H, up * (g.phone ? 9 : 17), Array.from({ length: 20 }, (_, i) => lineY(g, i) + 0.5))
        for (const el of box.querySelectorAll('[data-part]')) el.setAttribute('d', d[el.dataset.part])
        css.setProperty('--up', up.toFixed(3))
        box.style.visibility = up ? 'visible' : 'hidden'
      }

      // teeth: each is lifted by a hole that comes up to it, and let go as the hole passes
      const reach = g.phone ? 7 : 11
      const lifts = new Array(20).fill(0)
      let lo = 0
      let hi = events.length
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (events[mid].u < x - reach) lo = mid + 1
        else hi = mid
      }
      if (!live.still) for (let i = lo; i < events.length && events[i].u <= x + reach; i++) {
        const off = events[i].u - x
        const up = off >= 0 ? 1 - off / reach : Math.max(0, 0.35 + off / (reach * 0.6))
        lifts[events[i].pitch] = Math.max(lifts[events[i].pitch], up)
      }
      for (let i = 0; i < 20; i++) {
        if (lifts[i] === live.lifts[i]) continue
        live.lifts[i] = lifts[i]
        const el = combRef.current.querySelector(`[data-tooth="${i}"]`)
        el.style.setProperty('--lift', lifts[i].toFixed(2))
      }

      // a hole that has crossed the comb since the last frame sounds its tooth
      if (live.sound && audio.current && x !== live.x) {
        const fore = x > live.x
        const [a, b] = fore ? [live.x, x] : [x, live.x]
        let hit = events.filter((e) => e.u > a && e.u <= b)
        const quick = secs > 0 && Math.abs(x - live.x) / secs > 1500
        if (quick) hit = hit.slice(0, 1)
        for (const e of hit.slice(0, 60)) {
          const part = (fore ? e.u - a : b - e.u) / (b - a)
          audio.current.pluck(midi(live.base, e.pitch), part * (spread || secs), quick)
        }
      }
      live.x = x
      live.p = p
      setAt(clamp(Math.round(p), 0, live.last))
    },
    [live, way],
  )

  const settle = useCallback(() => {
    if (!live.moved) return
    const bar = live.list[clamp(Math.round(live.p), 0, live.last)]
    window.history.replaceState(window.history.state, '', bar.key === 'start' ? window.location.pathname + window.location.search : `#${encodeURIComponent(bar.key)}`)
  }, [live])

  const stop = useCallback(() => {
    cancelAnimationFrame(live.frame)
    live.frame = 0
    live.held = 0
    live.target = live.p
  }, [live])

  // Turn the crank to `target` at a steady speed. It starts at once and stops dead.
  const go = useCallback(
    (target, speed = pace) => {
      live.target = clamp(target, 0, live.last)
      live.speed = speed
      live.moved = true
      if (live.still) {
        // with reduced motion the band is simply there; its notes still sound one after another
        const far = Math.abs(live.target - live.p) > 1.01
        if (far) live.x = paperAt(live.band.places, live.target)
        paint(live.target, 0, 0.9)
        settle()
        return
      }
      if (live.frame) return
      let before = performance.now()
      const step = (t) => {
        const dt = clamp((t - before) / 1000, 0.001, 0.05)
        before = t
        const d = Math.sign(live.target - live.p)
        let p = live.p + d * live.speed * dt
        if (!d || (live.target - p) * d <= 0) {
          const next = clamp(live.target + live.held, 0, live.last)
          if (live.held && next !== live.target) live.target = next
          else {
            paint(live.target, dt)
            live.frame = 0
            settle()
            return
          }
        }
        paint(p, dt)
        live.frame = requestAnimationFrame(step)
      }
      live.frame = requestAnimationFrame(step)
    },
    [live, pace, paint, settle],
  )

  // one more turn, or one back
  const turn = useCallback(
    (by) => {
      const from = live.frame ? live.target : live.p
      const next = by > 0 ? Math.floor(from + 1.001) : Math.ceil(from - 1.001)
      go(next, Math.max(pace, Math.abs(next - live.p) * pace))
    },
    [go, live, pace],
  )
  const wind = useCallback((k) => go(k, Math.max(pace, Math.abs(k - live.p) / 1.6)), [go, live, pace])

  // turning by hand: the paper goes exactly as far as the hand does
  const byHand = useCallback(
    (dp, secs) => {
      if (live.frame) stop()
      live.moved = true
      if (live.still) {
        live.spare = (live.spare || 0) + dp
        if (Math.abs(live.spare) >= 0.5) {
          const by = Math.sign(live.spare)
          live.spare = 0
          go(Math.round(live.p) + by)
        }
        return
      }
      live.target = clamp(live.p + dp, 0, live.last)
      paint(live.target, secs)
    },
    [go, live, paint, stop],
  )

  // ---- measuring
  useBefore(() => {
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
    const phone = window.matchMedia('(max-width: 600px)')
    const still = () => {
      live.still = quiet.matches
      if (live.still) stop()
      paint(live.still ? Math.round(live.p) : live.p)
    }
    still()
    quiet.addEventListener('change', still)
    const measure = () => {
      const floor = floorRef.current.getBoundingClientRect()
      const track = trackRef.current.parentElement.getBoundingClientRect()
      const css = getComputedStyle(trayRef.current)
      const start = way > 0 ? track.left - floor.left : floor.right - track.left
      const wide = floor.width
      const next = { phone: phone.matches, W: Math.round(wide), tip: Math.round(start), H: Math.round(floor.height), d: parseFloat(css.getPropertyValue('--d')) || 15, m: parseFloat(css.getPropertyValue('--m')) || 24, col: wide < 800 ? 18 : wide > 1200 ? 25 : 20, step: wide < 800 ? 100 : wide > 1200 ? 124 : 104, gap: wide < 800 ? 60 : wide > 1200 ? 78 : 66 }
      setG((g) => (Object.keys(next).every((k) => g[k] === next[k]) ? g : next))
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(floorRef.current)
    return () => {
      quiet.removeEventListener('change', still)
      watch.disconnect()
      cancelAnimationFrame(live.frame)
      live.frame = 0
    }
  }, [live, paint, stop, way])

  const [lettered, setLettered] = useState(false)
  useEffect(() => {
    let here = true
    document.fonts?.ready.then(() => here && setLettered(true))
    return () => {
      here = false
    }
  }, [])

  // Give every text the narrowest column that still fits between the edges of the paper. A text that fits
  // nowhere is cut into shorter bars, and that starts the measuring again.
  useBefore(() => {
    const most = widest(g)
    const tall = room(g)
    const texts = [...trackRef.current.querySelectorAll('[data-text]')]
    const found = {}
    const over = {}
    const tooTall = ({ note, kind, blocks }) => {
      if (kind === 'label' || !blocks.length) return
      const had = limits?.[note.id] || (g.phone ? 56 : LIMIT)
      if (had > 10) over[note.id] = Math.floor(had * 0.88)
    }
    if (g.phone) texts.forEach((el, k) => el.scrollHeight > tall + 2 && tooTall(list[k]))
    else {
      const waiting = new Map()
      texts.forEach((el, k) => list[k].kind !== 'stair' && waiting.set(el, k))
      for (let w = Math.min(200, most); waiting.size; w = Math.min(most, w + 40)) {
        for (const el of waiting.keys()) el.style.width = `${w}px`
        const done = []
        for (const [el, k] of waiting) {
          const h = el.scrollHeight
          const fits = el.scrollWidth <= w + 1 && h <= tall + 1
          if ((fits && h <= Math.max(150, w * 0.72)) || w >= most) {
            done.push(el)
            found[list[k].key] = w
            if (h > tall + 1) tooTall(list[k])
          }
        }
        done.forEach((el) => waiting.delete(el))
      }
    }
    if (Object.keys(over).length) setShort({ size, of: { ...limits, ...over } })
    else if (!g.phone) setWidths((old) => (Object.keys(found).length === Object.keys(old).length && Object.keys(found).every((k) => old[k] === found[k]) ? old : found))
  }, [list, g, size, limits, lettered])

  // a band that has been cut or measured again keeps the note that was at the comb
  const kept = useRef('start')
  useBefore(() => {
    const k = list.findIndex((b) => b.key === kept.current || b.note.id === kept.current)
    const p = live.shown === list || live.frame ? clamp(live.p, 0, last) : Math.max(0, k)
    live.shown = list
    live.up = -1
    live.lifts = []
    live.x = paperAt(band.places, p)
    paint(p)
    if (!live.frame) live.target = p
  }, [band, list, last, live, paint])
  useEffect(() => {
    kept.current = list[Math.min(at, last)].key
  }, [at, list, last])

  // ---- an address for every note
  useBefore(() => {
    const named = () => {
      try {
        return decodeURIComponent(window.location.hash.slice(1))
      } catch {
        return ''
      }
    }
    const open = (jump) => {
      const id = named()
      const k = live.list.findIndex((b) => b.key === id || b.note.id === id)
      if (k < 0) return
      kept.current = live.list[k].key
      if (jump) {
        live.x = paperAt(live.band.places, k)
        paint(k)
        live.target = k
      } else wind(k)
    }
    open(true)
    const onHash = () => open(false)
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [live, paint, wind])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = '#a9afb3'
    return () => {
      document.body.style.background = before
    }
  }, [])

  // ---- keys: the arrows turn the crank wherever the focus is, the rest only on the crank itself
  useEffect(() => {
    const down = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest?.('dialog, input, textarea, select')) return
      const own = e.target === crankRef.current
      const by = { ArrowRight: way, ArrowLeft: -way, ...(own && { ArrowUp: 1, ArrowDown: -1 }) }[e.key]
      if (by) {
        e.preventDefault()
        if (e.repeat) {
          if (live.still) turn(by)
          else {
            live.held = by
            if (!live.frame) turn(by)
          }
        } else turn(by)
        return
      }
      if (!own) return
      const L = live.list
      const k = Math.round(live.target)
      let to
      if (e.key === 'Home') to = 0
      else if (e.key === 'End') to = live.last
      else if (e.key === 'PageDown') to = L.findIndex((b, i) => i > k && b.part !== L[k].part)
      else if (e.key === 'PageUp') {
        let i = k - 1
        while (i > 0 && L[i - 1].part === L[i].part) i--
        to = Math.max(0, i)
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        turn(1)
        return
      } else return
      e.preventDefault()
      wind(to < 0 ? live.last : to)
    }
    const up = () => (live.held = 0)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', up)
    }
  }, [live, turn, way, wind])

  // ---- the wheel, over the crank or over the paper
  useEffect(() => {
    const roll = (e) => {
      if (e.ctrlKey) return
      e.preventDefault()
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      byHand(clamp((d * (e.deltaMode ? 30 : 1)) / 620, -0.34, 0.34), 0.05)
      clearTimeout(live.wheel)
      live.wheel = setTimeout(settle, 250)
    }
    const on = [crankRef.current, trayRef.current]
    on.forEach((el) => el.addEventListener('wheel', roll, { passive: false }))
    return () => {
      clearTimeout(live.wheel)
      on.forEach((el) => el.removeEventListener('wheel', roll))
    }
  }, [byHand, live, settle])

  // ---- a hand on the crank
  const grip = useRef(null)
  const onCrankDown = (e) => {
    if (e.button) return
    const box = e.currentTarget.querySelector(g.phone ? `.${s.crankThumb}` : `.${s.crankWide}`).getBoundingClientRect()
    const cx = box.left + box.width * (g.phone ? (m.rtl ? 42 : 54) / 96 : (m.rtl ? 82 : 158) / 240)
    const cy = box.top + box.height * (g.phone ? 52 / 96 : 0.5)
    e.currentTarget.setPointerCapture(e.pointerId)
    grip.current = { cx, cy, a: Math.atan2(e.clientY - cy, e.clientX - cx), gone: 0, t: e.timeStamp }
  }
  const onCrankMove = (e) => {
    const h = grip.current
    if (!h) return
    if (Math.hypot(e.clientX - h.cx, e.clientY - h.cy) < 8) return // too near the axle to say which way
    const a = Math.atan2(e.clientY - h.cy, e.clientX - h.cx)
    let d = a - h.a
    if (d > Math.PI) d -= Math.PI * 2
    if (d < -Math.PI) d += Math.PI * 2
    h.a = a
    h.gone += Math.abs(d)
    if (!h.on && h.gone < 0.12) return
    h.on = true
    byHand((d / (Math.PI * 2)) * way, clamp((e.timeStamp - h.t) / 1000, 0.008, 0.05))
    h.t = e.timeStamp
  }
  const onCrankUp = (e) => {
    const h = grip.current
    grip.current = null
    if (!h) return
    if (h.on) settle()
    else if (e.type === 'pointerup') turn(1) // a tap is one turn
  }

  // ---- a hand on the paper
  const pull = useRef(null)
  const onPaperDown = (e) => {
    if (e.button || e.target.closest('a, button, dialog')) return
    pull.current = { x: e.clientX, from: e.clientX, t: e.timeStamp, k: e.target.closest('[data-k]')?.dataset.k }
  }
  const onPaperMove = (e) => {
    const h = pull.current
    if (!h) return
    if (!h.on) {
      if (Math.abs(e.clientX - h.from) < 6) return
      h.on = true
      h.x = e.clientX
      trayRef.current.setPointerCapture(e.pointerId)
    }
    const k = clamp(Math.floor(live.p), 0, last - 1)
    const one = last ? band.places[k + 1].rest - band.places[k].rest : 1
    byHand(((e.clientX - h.x) * way) / one, clamp((e.timeStamp - h.t) / 1000, 0.008, 0.05))
    h.x = e.clientX
    h.t = e.timeStamp
  }
  const onPaperUp = (e) => {
    const h = pull.current
    pull.current = null
    if (!h) return
    if (h.on) settle()
    else if (e.type === 'pointerup' && h.k !== undefined && Number(h.k) !== live.p) wind(Number(h.k))
  }
  // the band follows the keyboard from link to link
  const onPaperFocus = (e) => {
    const k = Number(e.target.closest('[data-k]')?.dataset.k)
    if (k >= 0 && !e.target.closest('dialog') && e.target.matches(':focus-visible') && Math.abs(k - live.p) > 0.01) wind(k)
  }

  // ---- sound, only once asked for
  const toggleSound = () => {
    if (!audio.current) audio.current = comb()
    if (!audio.current) return
    if (sound) audio.current.off()
    else audio.current.on()
    setSound(!sound)
  }
  useEffect(() => {
    if (!sound) return
    const hide = () => (document.hidden ? audio.current?.off() : audio.current?.on())
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [sound])
  useEffect(
    () => () => {
      audio.current?.close()
      audio.current = null
    },
    [],
  )

  const parts = PARTS.filter((x) => list.some((b) => b.part === x))
  const colors = Object.fromEntries(COLORS.filter((c) => HEX.test(settings?.colors?.[c] || '')).map((c) => [`--${c}`, settings.colors[c]]))
  const bar = list[now]
  const keys = parts.length + (settings?.sound !== false ? 1 : 0)
  const name = m.name.length > 44 ? 3 : m.name.length > 30 ? 2 : m.name.length > 16 ? 1 : 0

  return (
    <div ref={rootRef} className={`${s.root} ${fonts}`} dir={m.rtl ? 'rtl' : 'ltr'} style={colors}>
      <div className={s.scene} aria-hidden="true" />
      <main className={s.stage}>
        <header className={s.lid}>
          <span className={s.latch} aria-hidden="true" />
          <div className={s.felt}>
            <div className={s.plate} data-name={name}>
              <i aria-hidden="true" />
              <h1 dir="auto">{m.name}</h1>
              {m.sentence && <p dir="auto">{m.sentence}</p>}
            </div>
          </div>
          <span className={s.hinges} aria-hidden="true" />
        </header>

        <div className={s.front} data-few={keys < 5 || undefined} style={{ '--keys': keys }}>
          <nav className={s.studs} aria-label="Sections">
            {parts.map((x) => (
              <button key={x} type="button" aria-current={part === x ? 'true' : undefined} onClick={() => wind(list.findIndex((b) => b.part === x))}>
                <i aria-hidden="true" />
                <span>{STUDS[x]}</span>
              </button>
            ))}
          </nav>
          {settings?.sound !== false && (
            <button type="button" className={s.sound} aria-pressed={sound} aria-label="Sound" onClick={toggleSound}>
              <i aria-hidden="true" />
              <span aria-hidden="true">{sound ? 'Sound on' : 'Sound off'}</span>
            </button>
          )}
          <div
            ref={crankRef}
            className={s.crank}
            role="slider"
            tabIndex={0}
            aria-label="Crank"
            aria-orientation="horizontal"
            aria-valuemin={1}
            aria-valuemax={list.length}
            aria-valuenow={now + 1}
            aria-valuetext={`Note ${now + 1} of ${list.length}: ${bar.kicker ? `${bar.kicker}, ` : ''}${bar.title}${bar.sub ? `, ${bar.sub}` : ''}`}
            onPointerDown={onCrankDown}
            onPointerMove={onCrankMove}
            onPointerUp={onCrankUp}
            onPointerCancel={onCrankUp}
          >
            <Crank rtl={m.rtl} />
            <Thumb rtl={m.rtl} />
          </div>
        </div>

        <div ref={trayRef} className={s.tray} onPointerDown={onPaperDown} onPointerMove={onPaperMove} onPointerUp={onPaperUp} onPointerCancel={onPaperUp} onFocus={onPaperFocus}>
          <div className={s.bed} aria-hidden="true" />
          <div ref={floorRef} className={s.floor} aria-hidden="true" />
          <div className={s.window}>
            <div className={s.zero}>
              <div ref={trackRef} className={s.track}>
                <div className={s.paper} style={{ insetInlineEnd: band.head, width: band.tail - band.head }} aria-hidden="true">
                  <span className={s.tongue} />
                </div>
                <ol className={s.notes} aria-label="Notes on the band">
                  {list.map((b, k) => (
                    <Bar key={b.key} bar={b} place={band.places[k]} g={g} rtl={m.rtl} facts={k === 0 ? facts : ''} />
                  ))}
                </ol>
              </div>
            </div>
          </div>
          <div className={s.works} aria-hidden="true">
            <Slack ref={slackRef} g={g} width={slackW} lift={lift} />
            {last > 0 && (
              <p className={s.hint}>
                <b className={s.forCrank}>Turn the crank</b>
                <b className={s.forWheel}>Turn the wheel</b>
                <span className={s.forKeys}>Drag it round, or hold the arrow key</span>
                <span className={s.forHand}>or pull the paper along</span>
              </p>
            )}
            <span className={s.roller} data-end="in" />
            <span className={s.roller} data-end="out" />
            <Comb ref={combRef} g={g} rtl={m.rtl} />
          </div>
          <div className={s.walls} aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>
      </main>
    </div>
  )
}
