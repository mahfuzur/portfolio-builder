import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Forum, Spectral } from 'next/font/google'
import { plainUrl } from '../../lib/format'
import { exhibits, words } from './content'
import { build, door, facing, print, route } from './building'
import { Defs, Names, Pin, Printed } from './drawing'
import { createView } from './view'
import s from './museum-floorplan.module.css'

const forum = Forum({ subsets: ['latin'], weight: '400', variable: '--font-forum' })
const spectral = Spectral({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-spectral' })

const HEX = /^#[0-9a-f]{3,8}$/i
const COLORS = { paper: '--paper', ink: '--ink', galleries: '--gallery', exhibitions: '--exhibition', stop: '--stop', here: '--here' }
const WINGS = { hall: 'Entrance hall', gallery: 'Permanent galleries', exhibition: 'Exhibitions wing', shut: 'Exhibitions wing', study: 'Study collection', outdoors: 'Forecourt' }
const COMPACT = '(max-width: 699px)'

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    <path d={d} />
  </svg>
)
const ICONS = {
  back: 'M18 5v14L8 12zM6 5h1.8v14H6z',
  next: 'M6 5v14l10-7zM16.200 5H18v14h-1.800z',
  play: 'M7 4.500v15L19.500 12z',
  pause: 'M7 5h3.500v14H7zM13.500 5H17v14h-3.500z',
  again: 'M12 5V1.500L7 6l5 4.500V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z',
  keys: 'M5 4h3.500v3.500H5zM10.250 4h3.500v3.500h-3.500zM15.500 4H19v3.500h-3.500zM5 10.250h3.500v3.500H5zM10.250 10.250h3.500v3.500h-3.500zM15.500 10.250H19v3.500h-3.500zM10.250 16.500h3.500V20h-3.500z',
  voice: 'M4 9.500v5h3.500l5 4v-13l-5 4zM15 8.300l1.100-1.400a6.500 6.500 0 0 1 0 10.200L15 15.700a4.700 4.700 0 0 0 0-7.400z',
  mute: 'M4 9.500v5h3.500l5 4v-13l-5 4zM15.200 9.600l1.200-1.200L18.500 10.500l2.100-2.100 1.200 1.200-2.100 2.100 2.100 2.100-1.200 1.200-2.100-2.100-2.100 2.100-1.200-1.200 2.100-2.100z',
}

const known = (stop) => (stop.desk ? 'Information desk, stop 0' : `Stop ${stop.n}, ${stop.room.name}: ${stop.brief || stop.title}`)

// The label's text as one list of short lines, with a number on each, so they can be shown one after another.
function numbered(stop) {
  let n = 0
  const pages = stop.pages.map((page) => page.map((block) => ({ li: block.li, lines: block.lines.map((text) => ({ text, n: ++n })) })))
  return { pages, upTo: pages.map((page) => page.at(-1).lines.at(-1).n), lines: pages.flat().flatMap((block) => block.lines) }
}

// The way starts from in front of a stop; from the desk, first clear of the counter.
const around = (q) => (q.desk ? [facing(q), { x: facing(q).x, y: q.y - 48 }] : [facing(q)])

// Consecutive list items as one list, the rest as paragraphs.
function Body({ blocks, line }) {
  const groups = []
  for (const block of blocks) {
    const last = groups.at(-1)
    if (block.li && last?.li) last.items.push(block)
    else groups.push({ li: block.li, items: [block] })
  }
  const text = (block) =>
    block.lines.map((l) => (
      <span key={l.n} className={s.line} data-on={line === undefined || l.n <= line || undefined}>
        {l.text}
      </span>
    ))
  return groups.map((g, i) =>
    g.li ? (
      <ul key={i} className={s.list}>
        {g.items.map((block, k) => (
          <li key={k} data-on={line === undefined || block.lines[0].n <= line || undefined}>
            {text(block)}
          </li>
        ))}
      </ul>
    ) : (
      <p key={i}>{text(g.items[0])}</p>
    )
  )
}

function Extra({ stop }) {
  return (
    <>
      {stop.tags?.length > 0 && <p className={s.tags}>{stop.tags.join(' · ')}</p>}
      {stop.note && <p className={s.note}>{stop.note}</p>}
      {stop.link && (
        <p>
          <a href={stop.link} className={s.link}>
            {plainUrl(stop.link)}
          </a>
        </p>
      )}
      {stop.links && (
        <dl className={s.links}>
          {stop.links.map((l, i) => (
            <div key={i}>
              <dt>{l.label}</dt>
              <dd>
                <a href={l.href} className={s.link}>
                  {l.text}
                </a>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </>
  )
}

export default function MuseumFloorplan({ resume, settings }) {
  const { x, b, sheet } = useMemo(() => {
    const x = exhibits(resume, settings)
    const b = build(x)
    return { x, b, sheet: print(b, x) }
  }, [resume, settings])
  const { stops } = b
  const most = Math.max(...stops.map((q) => q.n))
  const pace = settings?.wordsPerMinute >= 60 && settings?.wordsPerMinute <= 600 ? settings.wordsPerMinute : 180

  const [live, setLive] = useState(false)
  const [still, setStill] = useState(false)
  const [canSpeak, setCanSpeak] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [cur, setCur] = useState(null) // place in `stops`, or null over the whole plan
  const [last, setLast] = useState(null)
  const [trail, setTrail] = useState(null)
  const [level, setLevel] = useState(0)
  const [moving, setMoving] = useState(false)
  const [astray, setAstray] = useState(false) // the visitor has dragged the plan away
  const [playing, setPlaying] = useState(true)
  const [line, setLine] = useState(0) // the line being read; 0 is the heading
  const [all, setAll] = useState(false) // every line shown at once
  const [page, setPage] = useState(0)
  const [voice, setVoice] = useState(false)
  const [keys, setKeys] = useState('')
  const [notice, setNotice] = useState('')
  const [pad, setPad] = useState(false)

  const rootRef = useRef(null)
  const stageRef = useRef(null)
  const svgRef = useRef(null)
  const labelRef = useRef(null)
  const view = useRef(null)
  const room = useRef(null) // where the visitor stands
  const state = useRef({})
  const keyTimer = useRef(0)
  const dragged = useRef(false)

  const stop = cur === null ? null : stops[cur]
  const label = useMemo(() => (stop ? numbered(stop) : null), [stop])
  const end = label ? label.upTo[page] || 0 : 0
  const done = !stop || line > end
  state.current = { cur, last, level, still, keys, most, playing, done, moving, pad }

  /* ---------- going round ---------- */

  const go = useCallback(
    (i) => {
      const to = stops[i]
      if (!to || !view.current) return
      const from = room.current || b.yard
      const { still, cur, last } = state.current
      const before = cur ?? last
      const way = route(from, to.room)
      setTrail(from === to.room && before !== null ? null : [...(before === null ? [door(b)] : around(stops[before])), ...way.points, ...around(to).reverse()])
      setCur(i)
      setLast(i)
      setLevel(to.room.level)
      setLine(0)
      setPage(0)
      setAll(still)
      setPlaying(true)
      setAstray(false)
      setPad(false)
      setNotice('')
      setMoving(true)
      room.current = to.room
      labelRef.current?.scrollTo?.(0, 0)
      view.current.walk(from, to, still, () => setMoving(false))
    },
    [b, stops]
  )

  const whole = useCallback((to) => {
    const { still, level } = state.current
    const l = to ?? level
    setCur(null)
    setLevel(l)
    setAstray(false)
    setMoving(false)
    setPad(false)
    view.current?.rise(l, still)
  }, [])

  const step = useCallback(
    (by) => {
      const { cur, last } = state.current
      if (cur === null) return go(last ?? 0)
      const i = cur + by
      if (i >= 0 && i < stops.length) go(i)
    },
    [go, stops]
  )

  const commit = useCallback(
    (text) => {
      clearTimeout(keyTimer.current)
      setKeys('')
      if (!text) return
      const n = Number(text)
      const i = stops.findIndex((q) => q.n === n)
      if (i >= 0) go(i)
      else setNotice(`No stop ${n}`)
    },
    [go, stops]
  )

  // One figure at a time. A number that cannot become a longer one goes at once; any other waits a moment.
  const press = useCallback(
    (d) => {
      const text = (state.current.keys + d).slice(-3)
      state.current.keys = text
      setNotice('')
      clearTimeout(keyTimer.current)
      if (Number(text) * 10 > state.current.most || text === '0') return commit(text)
      setKeys(text)
      keyTimer.current = setTimeout(() => commit(state.current.keys), 1300)
    },
    [commit]
  )

  const play = useCallback(() => {
    const { cur, last, done, playing } = state.current
    if (cur === null) return go(last ?? 0)
    if (done) {
      setLine(0)
      setAll(state.current.still)
      setPlaying(true)
    } else setPlaying(!playing)
  }, [go])

  /* ---------- setting up ---------- */

  useEffect(() => {
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
    const compact = window.matchMedia(COMPACT)
    const touch = window.matchMedia('(pointer: coarse)')
    const v = createView(svgRef.current, b, sheet)
    view.current = v
    room.current = b.yard
    const measure = () => {
      const r = stageRef.current.getBoundingClientRect()
      if (!r.width || !r.height) return
      svgRef.current.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`)
      v.resize({ w: r.width, h: r.height, compact: compact.matches, finger: touch.matches || r.width < 900 })
      const { cur, level } = state.current
      v.cut(cur === null ? v.whole(level) : v.stopAt(stops[cur]))
      setMoving(false)
    }
    const onQuiet = () => setStill(quiet.matches)
    const onHide = () => setHidden(document.hidden)
    onQuiet()
    onHide()
    setCanSpeak('speechSynthesis' in window && settings?.voice !== false)
    setLive(true)
    const watch = new ResizeObserver(measure)
    watch.observe(stageRef.current)
    quiet.addEventListener('change', onQuiet)
    compact.addEventListener('change', measure)
    document.addEventListener('visibilitychange', onHide)
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(rootRef.current).getPropertyValue('--paper')
    return () => {
      v.stop()
      watch.disconnect()
      quiet.removeEventListener('change', onQuiet)
      compact.removeEventListener('change', measure)
      document.removeEventListener('visibilitychange', onHide)
      clearTimeout(keyTimer.current)
      window.speechSynthesis?.cancel()
      document.body.style.background = before
    }
  }, [b, sheet, stops, settings])

  /* ---------- the guide's voice, or its pace without one ---------- */

  useEffect(() => {
    if (!stop || moving || !playing || done) return
    const text = line === 0 ? [stop.title, stop.sub].filter(Boolean).join('. ') : label.lines[line - 1].text
    const on = () => setLine((n) => n + 1)
    if (voice) {
      const synth = window.speechSynthesis
      const say = new SpeechSynthesisUtterance(text.trim())
      let over = false
      let timer = 0
      const next = () => {
        if (over) return
        over = true
        on()
      }
      say.lang = x.rtl ? '' : document.documentElement.lang || ''
      say.onend = next
      say.onerror = () => (timer = setTimeout(next, 900))
      // a browser that has the feature but no voice says nothing at all: go on at reading pace
      const mute = setTimeout(() => !synth.speaking && next(), 2500 + words(text) * 400)
      synth.speak(say)
      return () => {
        over = true
        clearTimeout(timer)
        clearTimeout(mute)
        synth.cancel()
      }
    }
    if (all) {
      setLine(end + 1)
      return
    }
    if (hidden) return
    const t = setTimeout(on, line === 0 ? 500 : Math.max(650, (words(text) * 60000) / pace))
    return () => clearTimeout(t)
  }, [stop, label, moving, playing, done, line, voice, all, end, hidden, pace, x.rtl])

  const toggleVoice = () => {
    if (!voice) {
      // phones only let a page speak from inside a tap
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(' '))
      if (stop) {
        if (done) setLine(0)
        setPlaying(true)
      }
    }
    setVoice(!voice)
  }

  /* ---------- keyboard ---------- */

  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return
      const onControl = e.target.closest?.('a, button')
      if (/^[0-9]$/.test(e.key)) press(e.key)
      else if (e.key === 'ArrowRight') step(x.rtl ? -1 : 1)
      else if (e.key === 'ArrowLeft') step(x.rtl ? 1 : -1)
      else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !labelRef.current?.contains(e.target)) step(e.key === 'ArrowDown' ? 1 : -1)
      else if (e.key === 'Enter' && state.current.keys && !onControl) commit(state.current.keys)
      else if (e.key === 'Backspace' && state.current.keys) {
        clearTimeout(keyTimer.current)
        setKeys(state.current.keys.slice(0, -1))
      } else if (e.key === ' ' && !onControl && state.current.cur !== null) play()
      else if (e.key === 'Escape') {
        if (state.current.pad) setPad(false)
        else if (state.current.cur !== null) whole()
        else return
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press, step, commit, play, whole, x.rtl])

  /* ---------- the plan under a hand ---------- */

  useEffect(() => {
    const el = svgRef.current
    const down = new Map()
    let start = null
    const pair = () => {
      const [p, q] = [...down.values()]
      return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, d: Math.hypot(p.x - q.x, p.y - q.y) || 1 }
    }
    const onDown = (e) => {
      if (e.button) return
      down.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (down.size === 1) {
        start = { x: e.clientX, y: e.clientY }
        dragged.current = false
      }
    }
    const onMove = (e) => {
      const p = down.get(e.pointerId)
      if (!p || down.size > 2) return
      const was = down.size === 2 ? pair() : null
      const dx = e.clientX - p.x
      const dy = e.clientY - p.y
      if (!dragged.current && !was && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return
      if (!dragged.current) {
        dragged.current = true
        for (const id of down.keys()) el.setPointerCapture?.(id)
        setAstray(true)
        setMoving(false)
      }
      down.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (was) {
        const now = pair()
        const r = el.getBoundingClientRect()
        view.current.drag(now.x - was.x, now.y - was.y, now.d / was.d, now.x - r.left, now.y - r.top)
      } else view.current.drag(dx, dy)
    }
    const onUp = (e) => down.delete(e.pointerId)
    const onWheel = (e) => {
      if (!e.ctrlKey) return // an ordinary turn of the wheel is left alone
      e.preventDefault()
      const r = el.getBoundingClientRect()
      setAstray(true)
      setMoving(false)
      view.current.drag(0, 0, Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top)
    }
    const hold = (e) => e.preventDefault()
    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('dragstart', hold)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('dragstart', hold)
    }
  }, [])

  const onPlan = (e) => {
    const pin = e.target.closest('[data-pin]')
    if (pin && e.button === 0 && !e.metaKey && !e.ctrlKey) e.preventDefault()
    // the click that ends a drag is no press; one from the keyboard always is
    if (dragged.current && e.detail) return
    if (pin) return go(stops.findIndex((q) => q.n === Number(pin.dataset.pin)))
    // a tap on the floor of a room goes to its first stop
    const floor = e.target.closest('[data-room]')
    if (!floor || !live) return
    const id = Number(floor.dataset.room)
    if (stop?.room.id !== id || astray) go(stops.findIndex((q) => q.room.id === id))
  }
  const pick = (i) => (e) => {
    if (e.metaKey || e.ctrlKey || !live) return
    e.preventDefault()
    go(i)
    labelRef.current?.focus({ preventScroll: true })
  }
  const peek = (q) => (e) => e.currentTarget.matches(':focus-visible') && view.current?.show(q, state.current.still)

  /* ---------- on the page ---------- */

  const style = {}
  for (const [k, name] of Object.entries(COLORS)) if (HEX.test(settings?.colors?.[k] || '')) style[name] = settings.colors[k]
  const f = sheet.frames[0]
  const seen = last === null ? null : stops[last]
  const here = seen ? facing(seen) : door(b)
  const rooms = [...b.walk, stops.some((q) => q.desk) && { ...x.hall, name: 'Information desk', wing: 'desk', stops: [x.desk], id: 'desk' }].filter(Boolean)
  const morePages = label ? Math.max(0, label.pages.length - 1 - page) : 0
  const status = notice || (keys ? 'Key in a stop' : !stop ? 'Key in a stop' : moving ? 'On the way' : done ? (morePages > 0 ? 'More to read' : 'End of label') : playing ? (voice ? 'Speaking' : 'Reading') : 'Paused')
  const nextStop = cur === null ? null : stops[cur + 1]
  const playIcon = !stop ? 'play' : done ? 'again' : playing ? 'pause' : 'play'
  const playWord = !stop ? 'Start the guide' : done ? 'Read this label again' : playing ? 'Pause' : 'Go on reading'

  return (
    <div ref={rootRef} className={`${s.root} ${forum.variable} ${spectral.variable}`} style={style} data-live={live || undefined} data-rtl={x.rtl || undefined} data-at={stop ? 'stop' : 'plan'}>
      {/* the handset does nothing without scripts, so it is not shown then */}
      <noscript>
        <style>{'[data-mf-needs-scripts]{display:none!important}'}</style>
      </noscript>
      <main className={s.app}>
        <div ref={stageRef} className={s.stage}>
          <svg ref={svgRef} className={s.svg} viewBox={`${f.x} ${f.y} ${f.w} ${f.h}`} onClick={onPlan} role="group" aria-label={`Floor plan with ${stops.length} numbered stops`}>
            <Defs />
            <g data-cam transform={`rotate(${b.tilt})`}>
              <Printed b={b} sheet={sheet} rtl={x.rtl} />
              {trail && <path className={s.trail} d={trail.map((p, i) => `${i && !p.upstairs ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('')} />}
              <Names b={b} />
              <g transform={`translate(${here.x.toFixed(1)} ${here.y.toFixed(1)})`} className={s.here} aria-hidden="true">
                <g data-upright transform={`rotate(${-b.tilt})`}>
                  <circle r="10.5" className={s.halo} />
                  <circle r="6" className={s.dot} />
                  {!seen && (
                    <text y="25" className={s.hereText}>
                      You are here
                    </text>
                  )}
                </g>
              </g>
              {stops.map((q, i) => (
                <Pin key={i} stop={q} now={cur === i} tilt={b.tilt} label={known(q)} onFocus={peek(q)} />
              ))}
            </g>
          </svg>
          <div className={s.corner}>
            {(stop || astray) && (
              <button type="button" className={s.tab} onClick={() => whole()}>
                Whole plan
              </button>
            )}
            {stop && astray && (
              <button type="button" className={s.tab} onClick={() => go(cur)}>
                Back to stop {stop.desk ? 'i' : stop.n}
              </button>
            )}
            {!stop && b.levels.length > 1 && (
              <div className={s.levels} role="group" aria-label="Level">
                {b.levels.map((l, i) => (
                  <button key={i} type="button" className={s.tab} aria-pressed={level === i} onClick={() => whole(i)}>
                    Level {i + 1}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className={s.guide}>
          <div className={s.card}>
            <div ref={labelRef} className={s.scroll} tabIndex={-1}>
              <h1 className={s.h1} dir="auto">
                {x.name}
              </h1>
              <div className={s.start} hidden={Boolean(stop)}>
                {x.label && (
                  <p className={s.lead} dir="auto">
                    {x.label}
                  </p>
                )}
                {x.intro && (
                  <p className={s.introText} dir="auto">
                    {x.intro}
                  </p>
                )}
                <a href="#mf-stop-1" className={s.begin} onClick={pick(last ?? 0)}>
                  <span className={s.no} data-desk={seen?.desk || undefined}>
                    {seen ? (seen.desk ? 'i' : seen.n) : 1}
                  </span>
                  {seen ? 'Go on from here' : 'Start in the entrance hall'}
                </a>
                <p className={s.how} data-mf-needs-scripts>Press a number, here or on the plan, or key it in.<span> The arrow keys go to the next stop.</span></p>
                <ol className={s.rooms}>
                  {rooms.map((r) => (
                    <li key={r.id}>
                      <span className={s.swatch} data-wing={r.wing} aria-hidden="true" />
                      <span className={s.roomName} dir="auto">
                        {r.name}
                      </span>
                      <ol className={s.numbers}>
                        {r.stops.map((q) => (
                          <li key={q.n}>
                            <a href={`#mf-stop-${q.n}`} aria-label={known(q)} title={q.brief || q.title} onClick={pick(stops.indexOf(q))}>
                              <span className={s.no} data-desk={q.desk || undefined}>
                                {q.desk ? 'i' : q.n}
                              </span>
                            </a>
                          </li>
                        ))}
                      </ol>
                    </li>
                  ))}
                </ol>
              </div>

              <div aria-live="polite">
                {stop && (
                  <article key={cur} className={s.label}>
                    <p className={s.where}>
                      <span className={s.no} data-desk={stop.desk || undefined}>
                        {stop.desk ? 'i' : stop.n}
                      </span>
                      <span>{WINGS[stop.room.wing] || stop.room.name}</span>
                    </p>
                    <h2 dir="auto">{stop.title}</h2>
                    {stop.sub && (
                      <p className={s.sub} dir="auto">
                        {stop.sub}
                      </p>
                    )}
                    <div className={stop.work ? `${s.text} ${s.work}` : s.text} dir="auto">
                      <Body blocks={label.pages.slice(0, page + 1).flat()} line={all ? undefined : line} />
                    </div>
                    {morePages === 0 && <Extra stop={stop} />}
                  </article>
                )}
              </div>
              {stop && (morePages > 0 || (!all && line < end)) && (
                <p className={s.more}>
                  {!all && line < end ? (
                    <button type="button" className={s.quiet} onClick={() => setAll(true)}>
                      Show the whole label
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={s.quiet}
                      onClick={() => {
                        setLine(end + 1)
                        setPage(page + 1)
                        setPlaying(true)
                      }}
                    >
                      Read on
                    </button>
                  )}
                </p>
              )}
            </div>
            {nextStop && (
              <button type="button" className={s.onward} onClick={() => step(1)}>
                <span>Next</span>
                <span className={s.no} data-desk={nextStop.desk || undefined}>
                  {nextStop.desk ? 'i' : nextStop.n}
                </span>
                <span className={s.onwardName} dir="auto">
                  {nextStop.desk ? nextStop.title : nextStop.room === stop.room ? nextStop.brief || nextStop.title : nextStop.room.name}
                </span>
              </button>
            )}
          </div>

          <div className={s.handset} data-mf-needs-scripts role="group" aria-label="Audio guide">
            <div className={s.screen}>
              <b aria-hidden="true">{keys || (stop ? (stop.desk ? 'i' : stop.n) : '–')}</b>
              <span aria-hidden="true">{status}</span>
              <span role="status" className={s.sr}>
                {notice}
              </span>
            </div>
            <div className={s.transport}>
              <button type="button" aria-label="Previous stop" disabled={!cur} onClick={() => step(-1)}>
                <Icon d={ICONS.back} />
              </button>
              <button type="button" aria-label={playWord} onClick={play} className={s.play}>
                <Icon d={ICONS[playIcon]} />
              </button>
              <button type="button" aria-label="Next stop" disabled={cur === stops.length - 1} onClick={() => step(1)}>
                <Icon d={ICONS.next} />
              </button>
              {canSpeak && (
                <button type="button" aria-label="Read labels aloud" aria-pressed={voice} className={s.voice} onClick={toggleVoice}>
                  <Icon d={ICONS[voice ? 'voice' : 'mute']} />
                  <span aria-hidden="true">Voice {voice ? 'on' : 'off'}</span>
                </button>
              )}
              <button type="button" aria-label="Keypad" aria-expanded={pad} aria-controls="mf-keypad" className={s.keysButton} onClick={() => setPad(!pad)}>
                <Icon d={ICONS.keys} />
              </button>
            </div>
            <div id="mf-keypad" className={s.keypad} role="group" aria-label="Key in a stop number" data-open={pad || undefined}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button key={d} type="button" onClick={() => press(d)}>
                  {d}
                </button>
              ))}
              <button
                type="button"
                aria-label="Clear"
                className={s.clear}
                onClick={() => {
                  clearTimeout(keyTimer.current)
                  setKeys('')
                  setNotice('')
                }}
              >
                C
              </button>
              <button type="button" onClick={() => press('0')}>
                0
              </button>
              <button type="button" className={s.goKey} aria-label="Go to this stop" onClick={() => commit(keys)}>
                Go
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* every label in full: the page itself until the guide is running, and whenever it is printed */}
      <section className={s.book} aria-label="All labels">
        <ol>
          {stops.map((q) => (
            <li key={q.n} id={`mf-stop-${q.n}`}>
              <span className={s.no} data-desk={q.desk || undefined}>
                {q.desk ? 'i' : q.n}
              </span>
              <div>
                <h2 dir="auto">{q.title}</h2>
                {q.sub && (
                  <p className={s.sub} dir="auto">
                    {q.sub}
                  </p>
                )}
                <div className={s.text} dir="auto">
                  <Body blocks={numbered(q).pages.flat()} />
                </div>
                <Extra stop={q} />
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
