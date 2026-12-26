import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Chivo, Chivo_Mono } from 'next/font/google'
import { place } from '../../lib/format'
import FullText from './FullText'
import Tape, { between, standing } from './Tape'
import { Back, Forward, Pause, Play, Replay } from './icons'
import { LABELS, SECTIONS, firstLine, makeMinute, rightToLeft, spoken, width } from './minute'
import s from './sixty.module.css'

const chivo = Chivo({ subsets: ['latin', 'latin-ext'], variable: '--font-sixty' })
const mono = Chivo_Mono({ subsets: ['latin', 'latin-ext'], variable: '--font-sixty-mono' })

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { ground: '--ground', text: '--text', accent: '--accent', rail: '--idle', quiet: '--quiet' }
const SLOW = 1.5 // the slower pace: ninety seconds for sixty
const TURN = 320 // ms a digit of the seconds takes to roll
const JUMP = 700 // ms the counters take to follow a jump
const SPIN = 8 // years rolled through one by one. A longer stretch goes digit by digit

const ease = (p) => p * p * (3 - 2 * p)
const clamp = (x) => Math.min(1, Math.max(0, x))

// what the stylesheet needs to size a text: its whole width and its widest word, in letters
function measure(...texts) {
  const all = texts.filter(Boolean)
  const longest = Math.max(1, ...all.flatMap((t) => t.split(/\s+/)).map((w) => Math.min(24, width(w))))
  return { '--c': Math.max(6, Math.ceil(all.reduce((n, t) => n + width(t), 0))), '--w': Math.ceil(longest) }
}

// Where the year tapes stand at time t. A year arrives together with its line, so it rolls during the end of the
// line before.
function yearAt(beats, i, t, still) {
  const b = beats[i]
  const next = beats[i + 1]
  const here = standing(b.stands, 4)
  if (still || !next || next.stands === b.stands) return here
  const gap = Math.abs(next.stands - b.stands)
  const time = Math.min((b.end - b.start) * 0.6, gap <= SPIN ? 500 + gap * 160 : 1300)
  const p = ease(clamp((t - (b.end - time)) / time))
  return gap <= SPIN ? standing(b.stands + (next.stands - b.stands) * p, 4) : between(here, standing(next.stands, 4), p)
}

// Seconds left on the clock, each rolling in just before it is due.
function leftAt(t, total, rate, still) {
  const gone = (t * rate) / 1000
  const all = (total * rate) / 1000
  const whole = Math.floor(gone + 1e-6)
  const roll = still || t >= total ? 0 : ease(clamp(1 - ((whole + 1 - gone) * 1000) / TURN))
  return standing(Math.max(0, all - whole - roll), 2)
}

export default function SixtySeconds({ resume, settings }) {
  const sections = useMemo(() => {
    const asked = Array.isArray(settings?.sections) ? settings.sections.filter((k) => SECTIONS.includes(k)) : []
    return asked.length ? asked : SECTIONS
  }, [settings])
  const minute = useMemo(() => {
    const first = (Array.isArray(settings?.first) ? settings.first : []).filter((x) => typeof x === 'string').map((x) => x.toLowerCase())
    return makeMinute(resume, { sections, first })
  }, [resume, settings, sections])
  const { beats, total, hasYears } = minute
  const line = useMemo(() => firstLine(resume), [resume])
  const rtl = useMemo(() => rightToLeft(resume), [resume])
  const times = useMemo(() => {
    const out = {}
    for (const b of beats) if (b.key && !b.last && out[b.key] === undefined) out[b.key] = b.start
    return out
  }, [beats])
  // beats of one section that follow each other share a label on the rail
  const runs = useMemo(() => {
    const out = []
    beats.forEach((b, i) => {
      const last = out[out.length - 1]
      if (last && last.section === b.section) last.items.push(i)
      else out.push({ section: b.section, items: [i] })
    })
    return out
  }, [beats])

  const usual = settings?.seconds === 90 ? SLOW : 1
  const other = usual === 1 ? SLOW : 1

  const [mode, setMode] = useState('cover') // 'cover', 'stage' or 'text'
  const [awake, setAwake] = useState(false) // scripts are running
  const [still, setStill] = useState(false) // the visitor asked for less motion
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [rate, setRate] = useState(usual)
  const [arrived, setArrived] = useState(0) // words of the skills beat that are in
  const [byHand, setByHand] = useState(0) // the line last reached by hand: what the rail tells a screen reader
  const [said, setSaid] = useState('') // spoken once after something the visitor did, never by the clock

  const rootRef = useRef(null)
  const stageRef = useRef(null)
  const playRef = useRef(null)
  const railRef = useRef(null)
  const headingRef = useRef(null)
  const yearTape = useRef(null)
  const leftTape = useRef(null)
  const fills = useRef([])
  const frame = useRef(0)
  const clock = useRef({ t: 0, i: 0, playing: false, rate: usual, still: false, last: 0, jump: null })
  const focusOn = useRef('')

  // ---- the clock ----

  const beatAt = useCallback((t) => {
    if (t >= total) return beats.length - 1
    let n = 0
    while (n < beats.length - 2 && beats[n + 1].start <= t) n++
    return n
  }, [beats, total])

  // draws the moment the clock stands at
  const paint = useCallback(() => {
    const c = clock.current
    const n = beatAt(c.t)
    const b = beats[n]
    c.i = n
    setI(n)
    if (b.words) setArrived(1 + Math.floor((clamp((c.t - b.start) / (b.end - b.start)) * 0.8 + 1e-6) * b.words.length))
    beats.forEach((x, k) => {
      const el = fills.current[k]
      if (el) el.style.transform = `scaleX(${k < n || b.last ? 1 : k > n ? 0 : c.still ? 1 : clamp((c.t - x.start) / (x.end - x.start))})`
    })
    // at a pause every digit comes to rest, so the counters can be read
    const rest = c.still || !c.playing
    let left = leftAt(c.t, total, c.rate, rest)
    let years = hasYears ? yearAt(beats, n, c.t, rest) : null
    if (c.jump) {
      const p = ease(clamp((performance.now() - c.jump.from) / JUMP))
      if (p >= 1) c.jump = null
      else {
        left = between(c.jump.left, left, p)
        if (years && c.jump.years) years = between(c.jump.years, years, p)
      }
    }
    leftTape.current?.put(left)
    if (years) yearTape.current?.put(years)
  }, [beats, beatAt, total, hasYears])

  const run = useCallback(() => {
    cancelAnimationFrame(frame.current)
    clock.current.last = performance.now()
    const tick = (now) => {
      const c = clock.current
      if (c.playing) {
        c.t = Math.min(total, c.t + Math.max(0, now - c.last) / c.rate)
        if (c.t >= total) {
          c.playing = false
          setPlaying(false)
          setByHand(beats.length - 1)
        }
      }
      c.last = now
      paint()
      if (c.playing || c.jump) frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }, [paint, total, beats])

  // Text for the ear: only ever set by something the visitor did.
  const tell = useCallback(
    (n) => {
      const b = beats[n]
      const words = b.words ? b.words.join(', ') : [b.of, b.head, b.text].filter(Boolean).join('. ')
      setSaid(`${LABELS[b.section] || 'The end'}, line ${n + 1} of ${beats.length}. ${words}`)
    },
    [beats]
  )

  // the counters roll on from wherever they stand
  const follow = useCallback(() => {
    if (!clock.current.still && leftTape.current) clock.current.jump = { from: performance.now(), left: leftTape.current.at(), years: yearTape.current?.at() }
  }, [])

  const go = useCallback(
    (t, play) => {
      const c = clock.current
      follow()
      c.t = t
      c.playing = play && t < total
      setPlaying(c.playing)
      setMode('stage')
      const n = beatAt(t)
      setByHand(n)
      if (c.playing) setSaid('')
      else tell(n)
      run()
    },
    [beatAt, follow, run, tell, total]
  )

  const pause = useCallback(
    (quietly) => {
      const c = clock.current
      if (!c.playing) return
      follow()
      c.playing = false
      setPlaying(false)
      setByHand(c.i)
      if (quietly !== true) tell(c.i)
      run()
    },
    [follow, run, tell]
  )

  const toggle = useCallback(() => {
    const c = clock.current
    if (c.playing) pause()
    else go(c.t >= total ? 0 : c.t, true)
  }, [go, pause, total])

  // A step takes the pace out of the clock's hands: it always pauses.
  const step = useCallback(
    (by) => {
      const n = Math.min(beats.length - 1, Math.max(0, clock.current.i + by))
      go(beats[n].start, false)
    },
    [beats, go]
  )

  const pace = useCallback((r) => {
    follow()
    clock.current.rate = r
    setRate(r)
    run()
  }, [follow, run])

  const start = (r, play) => {
    clock.current.rate = r
    setRate(r)
    focusOn.current = 'play'
    go(0, play)
  }
  const read = () => {
    pause(true)
    setSaid('')
    focusOn.current = 'text'
    setMode('text')
  }

  // ---- around it ----

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(rootRef.current).getPropertyValue('--ground')
    setAwake(true)
    return () => {
      document.body.style.background = before
      cancelAnimationFrame(frame.current)
    }
  }, [])

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => {
      clock.current.still = query.matches
      clock.current.jump = null
      setStill(query.matches)
    }
    change()
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])

  // Nothing goes by unseen: it pauses when the page is hidden or scrolled out of sight.
  useEffect(() => {
    if (mode !== 'stage') return
    const hidden = () => document.hidden && pause(true)
    document.addEventListener('visibilitychange', hidden)
    const seen = new IntersectionObserver(([e]) => !e.isIntersecting && pause(true))
    seen.observe(stageRef.current)
    return () => {
      document.removeEventListener('visibilitychange', hidden)
      seen.disconnect()
    }
  }, [mode, pause])

  // a change of screen starts at its top, and the focus goes along
  useEffect(() => {
    if (!focusOn.current) return
    window.scrollTo(0, 0)
    const to = focusOn.current === 'play' ? playRef.current : headingRef.current
    focusOn.current = ''
    to?.focus({ preventScroll: true })
    paint()
  }, [mode, paint])

  useEffect(() => {
    const key = (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
      const on = e.target instanceof Element ? e.target : document.body
      const control = on.closest('button, a, input, select, textarea')
      const does = {
        stage: {
          ' ': control ? null : toggle,
          ArrowRight: () => step(rtl ? -1 : 1),
          ArrowLeft: () => step(rtl ? 1 : -1),
          Home: () => step(-beats.length),
          End: () => step(beats.length),
          r: () => go(0, true),
          R: () => go(0, true),
        },
        cover: {
          // without the clock the text follows below, and Space scrolls to it
          ' ': control || still ? null : () => start(usual, true),
          ArrowRight: rtl ? null : () => start(usual, false),
          ArrowLeft: rtl ? () => start(usual, false) : null,
        },
        text: {},
      }[mode][e.key]
      if (!does || (e.repeat && e.key === ' ')) return
      e.preventDefault()
      does()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  // On the stage a swipe steps and a tap pauses. Links and marked text are left alone.
  const down = useRef(null)
  const onDown = (e) => (down.current = e.isPrimary && !e.target.closest('a') ? { x: e.clientX, y: e.clientY } : null)
  const onUp = (e) => {
    const from = down.current
    down.current = null
    if (!from || String(window.getSelection())) return
    const [dx, dy] = [e.clientX - from.x, e.clientY - from.y]
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.5) step((dx < 0) !== rtl ? 1 : -1)
    else if (Math.hypot(dx, dy) < 8 && !beats[i].last) toggle()
  }

  // The rail is one control: press a segment, or slide along it.
  const segmentAt = (x) => {
    let best = 0
    let near = Infinity
    fills.current.slice(0, beats.length).forEach((el, k) => {
      const box = el.parentElement.getBoundingClientRect()
      const d = Math.max(box.left - x, x - box.right, 0)
      if (d < near) [near, best] = [d, k]
    })
    return best
  }
  const slide = (e) => {
    if (e.type === 'pointerdown') {
      if (e.button) return
      e.currentTarget.setPointerCapture(e.pointerId)
    } else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const n = segmentAt(e.clientX)
    if (e.type === 'pointerdown' || n !== clock.current.i) go(beats[n].start, clock.current.playing)
  }
  const railKeys = (e) => {
    const n = clock.current.i
    const at = runs.findIndex((r) => r.items.includes(n))
    const to = { ArrowUp: n + 1, ArrowDown: n - 1, PageDown: runs[at - 1]?.items[0] ?? 0, PageUp: runs[at + 1]?.items[0] ?? beats.length - 1 }[e.key]
    if (to === undefined || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    step(to - n)
  }

  const style = {}
  for (const [k, name] of Object.entries(COLORS)) if (HEX.test(settings?.colors?.[k])) style[name] = settings.colors[k]

  const { basics } = resume
  const beat = beats[i]
  const label = beat.head
  const time = (r) => spoken((total * r) / 1000)
  // while the minute is on, the full text stays in the page for screen readers and is only out of sight
  const tucked = awake && (mode === 'stage' || (mode === 'cover' && !still))
  const playFrom = useCallback(
    (t) => {
      focusOn.current = 'play'
      go(t, true)
    },
    [go]
  )
  const text = useMemo(
    () => <FullText resume={resume} sections={sections} times={awake ? times : null} rate={rate} onPlayFrom={playFrom} tab={tucked ? -1 : undefined} />,
    [resume, sections, awake, times, rate, playFrom, tucked]
  )

  return (
    <div ref={rootRef} className={`${s.root} ${chivo.variable} ${mono.variable}`} style={style} data-mode={mode} data-rtl={rtl || undefined}>
      <noscript>
        <style>{`.${s.offer} button{display:none!important}`}</style>
      </noscript>
      <p className={s.sr} role="status">
        {said}
      </p>

      {mode === 'cover' && (
        <header className={s.cover}>
          <div className={s.opening} style={measure(basics.name, line)}>
            <h1 dir="auto">{basics.name}</h1>
            {line && <p dir="auto">{line}</p>}
          </div>
          <div className={s.offer}>
            <button type="button" className={s.go} onClick={() => start(usual, true)} aria-describedby="sixty-how">
              <span className={s.disc}>
                <Play />
              </span>
              <span>
                <span className={s.sr}>Play, </span>
                {time(usual)}
              </span>
            </button>
            <p id="sixty-how" className={s.sr}>
              Shows one line at a time and can be paused. The same content is on this page as ordinary text.
            </p>
            <div className={s.ways2}>
              <button type="button" onClick={() => start(other, true)}>
                {time(other)}
              </button>
              <button type="button" onClick={() => start(usual, false)}>
                line by line
              </button>
              <a
                href="#sixty-text"
                onClick={(e) => {
                  e.preventDefault()
                  read()
                }}
              >
                read it all
              </a>
            </div>
          </div>
        </header>
      )}

      {mode === 'stage' && (
        <main className={s.stage} ref={stageRef} data-end={beat.last || undefined}>
          <h1 className={s.sr}>{basics.name}</h1>
          <div className={s.counters} dir="ltr">
            {hasYears && (
              <div className={s.counter} data-dim={!beat.year || undefined}>
                <Tape ref={yearTape} places={4} value={beats[0].stands} />
                <span className={s.caption}>{beat.when}</span>
              </div>
            )}
            <div className={`${s.counter} ${s.left}`}>
              <Tape ref={leftTape} places={2} value={(total * rate) / 1000} />
              <span className={s.caption} aria-hidden="true">
                {beat.last ? time(rate) : playing ? 'seconds left' : 'paused'}
              </span>
            </div>
          </div>

          <div className={s.field} onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => (down.current = null)}>
            <div key={i} className={s.beat} style={beat.words ? measure(...beat.words) : measure(label, beat.text)} aria-hidden={playing || undefined}>
              {beat.of && (
                <p className={s.of} dir="auto">
                  {beat.of}
                </p>
              )}
              {beat.words ? (
                <ul className={s.words}>
                  {beat.words.map((w, k) => (
                    <li key={w} dir="auto" data-out={(playing && k >= arrived) || undefined}>
                      {w}
                    </li>
                  ))}
                </ul>
              ) : (
                <>
                  {label && (
                    <p className={s.head} dir="auto">
                      {label}
                    </p>
                  )}
                  {beat.text && (
                    <p className={s.text} dir="auto">
                      {beat.links?.length ? <a href={beat.links[0].href}>{beat.text}</a> : beat.text}
                    </p>
                  )}
                  {beat.links?.length > 1 && (
                    <ul className={s.others}>
                      {beat.links.slice(1).map((l) => (
                        <li key={l.key}>
                          <a href={l.href}>{l.label}</a>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
          </div>

          <div className={s.deck}>
            <div className={s.transport} role="group" aria-label="Playback" dir={rtl ? 'rtl' : 'ltr'}>
              <button ref={playRef} type="button" className={s.main} onClick={toggle} aria-label={beat.last ? 'Play again' : playing ? 'Pause' : 'Play'}>
                {beat.last ? <Replay /> : playing ? <Pause /> : <Play />}
              </button>
              <button type="button" className={s.back} onClick={() => step(-1)} aria-label="Back one line" aria-disabled={i === 0 || undefined}>
                <Back />
              </button>
              <button type="button" className={s.forward} onClick={() => step(1)} aria-label="Forward one line" aria-disabled={beat.last || undefined}>
                <Forward />
              </button>
              <button type="button" className={s.again} onClick={() => go(0, true)} aria-label="Start again">
                <Replay />
              </button>
              <button type="button" className={s.pace} onClick={() => pace(rate === 1 ? SLOW : 1)} aria-pressed={rate !== 1}>
                Slower
              </button>
            </div>
            <div
              ref={railRef}
              className={s.rail}
              dir={rtl ? 'rtl' : 'ltr'}
              role="slider"
              tabIndex={0}
              aria-label="Line"
              aria-valuemin={1}
              aria-valuemax={beats.length}
              aria-valuenow={byHand + 1}
              aria-valuetext={`${LABELS[beats[byHand].section] || 'The end'}, line ${byHand + 1} of ${beats.length}`}
              onPointerDown={slide}
              onPointerMove={slide}
              onKeyDown={railKeys}
            >
              {runs.map((r) => (
                <div key={r.items[0]} className={s.run} data-last={r.items.includes(beats.length - 1) || undefined} data-now={r.items.includes(i) || undefined} style={{ flexGrow: r.items.reduce((n, k) => n + beats[k].end - beats[k].start, 0) }}>
                  <span className={s.label}>{LABELS[r.section]}</span>
                  <span className={s.segments}>
                    {r.items.map((k) => (
                      <span key={k} className={s.segment} data-now={k === i || undefined} style={{ flexGrow: beats[k].end - beats[k].start || 1 }}>
                        <span ref={(el) => void (fills.current[k] = el)} className={s.fill} />
                      </span>
                    ))}
                  </span>
                </div>
              ))}
              <span className={s.count}>
                {/* kept in its own order in a right-to-left rail */}
                {'\u2066'}
                {`${i + 1} of ${beats.length}`}
                {'\u2069'}
              </span>
            </div>
            <button type="button" className={s.all} onClick={read}>
              Read it all
            </button>
          </div>
        </main>
      )}

      <div id="sixty-text" className={tucked ? s.tucked : s.full} dir={rtl ? 'rtl' : undefined} role={mode === 'stage' ? undefined : 'main'}>
        {mode === 'text' && (
          <header className={s.top}>
            <div className={s.name}>
              <h1 ref={headingRef} tabIndex={-1} dir="auto">
                {basics.name}
              </h1>
              {basics.label && <p dir="auto">{basics.label}</p>}
              {place(basics.location) && <p dir="auto">{place(basics.location)}</p>}
            </div>
            <button type="button" className={s.go} onClick={() => start(rate, true)}>
              <span className={s.disc}>
                <Play />
              </span>
              <span>
                <span className={s.sr}>Play, </span>
                {time(rate)}
              </span>
            </button>
            {Object.keys(times).some((k) => k !== 'who') &&<p className={s.hint} dir="ltr">Press a time to play from that line.</p>}
          </header>
        )}
        {text}
      </div>
    </div>
  )
}
