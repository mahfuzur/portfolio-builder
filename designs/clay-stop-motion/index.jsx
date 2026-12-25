// Clay Stop-Motion: a film in small clay sets that runs only while somebody holds it.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Defs, slab } from './Clay'
import Card from './Cards'
import { FONTS } from './fonts'
import { buildSets, isRtl } from './model'
import { Back, Ball, Front, ROLL, backState, squeeze, swapped, whereabouts } from './scenes'
import s from './clay.module.css'

const FRAME = 125 // eight frames a second
const HELD = 2 // frames to a pose, so four poses a second
const TAP = 260 // a press shorter than this is a click
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const TONES = ['blue', 'red', 'yellow', 'green']

// flat under the finger, then three frames to stand up again
const FLAT = { sx: 1.4, thumb: true }
const POP = [{ sx: 0.8, sy: 1.16 }, { sx: 1.13, sy: 0.88 }, { sx: 0.97, sy: 1.04 }]

const useIsoLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const endOf = (set) => set.length * HELD - 1

// a link reached with Tab may be on a card that has not come in yet: once it has, bring it into view
const reveal = (el) => requestAnimationFrame(() => requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest' })))

// Moves the film one frame on. `to` says when a single click is spent.
function advance(film, sets) {
  const { i, f } = film
  const last = i === sets.length - 1
  if (f === endOf(sets[i]) && last && !film.again) return { ...film, run: null, over: true }
  if (f + 1 >= sets[i].length * HELD + ROLL * HELD) {
    const run = film.run === 'step' ? null : film.run
    return { ...film, i: (i + 1) % sets.length, f: 0, run, to: null, again: false, over: false, n: film.n + 1 }
  }
  const next = { ...film, f: f + 1, n: film.n + 1, over: false }
  if (film.run === 'step' && film.to !== null && f + 1 >= film.to) next.run = null
  return next
}
// the frame a click made now would play to: the next card, the end of the set, or (null) into the next set
function stopFor({ i, f }, sets) {
  const mark = sets[i].marks.find((m) => m * HELD + 1 > f)
  return mark === undefined ? null : mark * HELD + 1
}

function Sheet({ children, front, ...rest }) {
  return (
    <svg className={front ? `${s.sheet} ${s.front}` : s.sheet} viewBox="0 0 640 640" aria-hidden="true" focusable="false" {...rest}>
      {children}
    </svg>
  )
}

// One set as it stands on frame f. Past the set's own frames it is being rolled up, and the next pulled out.
function Stage({ sets, i, f, n = 0, rtl, pressed }) {
  const set = sets[i]
  const over = f - set.length * HELD
  const k = over < 0 ? -1 : Math.min(ROLL - 1, Math.floor(over / HELD))
  const shown = k >= 0 && swapped(k) ? sets[(i + 1) % sets.length] : set
  const p = k < 0 ? Math.floor(f / HELD) : shown === set && !swapped(k) ? set.length - 1 : 0
  const at = k < 0 ? undefined : squeeze(k)
  const state = backState(shown, p)
  return (
    <>
      <Sheet>
        {at !== null && (
          <g transform={at}>
            <Back set={shown} flip={rtl} {...state} />
          </g>
        )}
      </Sheet>
      <Sheet front>
        {at !== null && (
          <g transform={at}>
            <Front set={shown} p={p} prints={n % 3} pressed={pressed} flip={rtl} />
          </g>
        )}
        {k >= 0 && <Ball k={k} prints={n % 3} />}
      </Sheet>
    </>
  )
}

const Slab = ({ w = 300, h = 80, tone = 'yellow' }) => (
  <svg className={s.slab} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <g filter="url(#csm-set-m)">
      <path d={slab(4, 4, w - 8, h - 8, 24, 3)} fill={`var(--${tone})`} />
      <use href="#csm-thumb" x="-10" y="-14" width="22" height="30" transform={`translate(${w - 24} ${h - 26}) rotate(40)`} />
    </g>
  </svg>
)

// a ball for a set still to come, one being pressed for the set that is on, a flat patty for one that is done
function Dot({ i, state, done }) {
  const tone = TONES[(i + 1) % 4]
  const flat = state === 'done' ? 1 : state === 'now' ? done : 0
  const r = state === 'next' ? 11 : 15 + flat * 3
  return (
    <svg viewBox="-24 -20 48 40" aria-hidden="true" focusable="false">
      <g filter="url(#csm-set-s)" transform={`translate(0 ${flat * 5})`}>
        <ellipse rx={r} ry={r * (1 - flat * 0.52)} fill={`var(--${tone})`} />
        {flat > 0.6 && <use href="#csm-thumb" x="-5" y="-8" width="10" height="16" transform="rotate(86)" />}
      </g>
    </svg>
  )
}

export default function ClayStopMotion({ resume, settings }) {
  const sets = useMemo(() => buildSets(resume, settings), [resume, settings])
  const name = resume.basics.name
  const rtl = useMemo(() => isRtl(name), [name])

  // Until scripts run (and if they never do) every set stands finished, one under another, with all its cards.
  const [live, setLive] = useState(false)
  const [calm, setCalm] = useState(false) // reduced motion
  const [all, setAll] = useState(false)
  const [film, setFilm] = useState({ i: 0, f: 0, n: 0, run: null, to: null, again: false, over: false })
  const [seen, setSeen] = useState({}) // how far each set has been played: its cards stay
  const [started, setStarted] = useState(false)
  const [squash, setSquash] = useState(null)
  const root = useRef(null)
  const press = useRef(null)
  const papers = useRef(null)
  const latest = useRef(film)
  latest.current = film

  const whole = all || calm
  const set = sets[film.i]
  const pose = Math.min(set.length - 1, Math.floor(film.f / HELD))
  const rolling = film.f >= set.length * HELD
  const ended = film.f >= endOf(set) && !rolling
  const lastSet = film.i === sets.length - 1

  useIsoLayout(() => {
    const q = window.matchMedia('(prefers-reduced-motion: reduce)')
    const read = () => {
      setCalm(q.matches)
      if (q.matches) setFilm((x) => ({ ...x, f: endOf(sets[x.i]), run: null, over: false }))
    }
    read()
    setLive(true)
    q.addEventListener('change', read)
    return () => q.removeEventListener('change', read)
  }, [sets])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--backdrop')
    return () => {
      document.body.style.background = before
    }
  }, [])

  // the camera: one frame every 125 ms, and only while the film is wanted
  useEffect(() => {
    if (!film.run) return
    const t = setInterval(() => setFilm((x) => (x.run ? advance(x, sets) : x)), FRAME)
    return () => clearInterval(t)
  }, [film.run, sets])

  useEffect(() => {
    if (!rolling) setSeen((x) => ((x[film.i] ?? -1) >= pose ? x : { ...x, [film.i]: pose }))
  }, [film.i, pose, rolling])

  const start = useCallback(
    (run) => {
      setStarted(true)
      setFilm((x) => {
        // past the last frame of the last set the film begins again
        const again = x.i === sets.length - 1 && x.f >= endOf(sets[x.i])
        return advance({ ...x, run, again: x.again || again, to: run === 'step' ? stopFor(x, sets) : null }, sets)
      })
    },
    [sets]
  )
  const stop = useCallback(() => setFilm((x) => (x.run ? { ...x, run: null } : x)), [])

  const jump = useCallback(
    (i) => {
      const k = Math.max(0, Math.min(sets.length - 1, i))
      setFilm((x) => ({ ...x, i: k, f: whole ? endOf(sets[k]) : 0, run: null, to: null, again: false, over: false }))
      setSquash(null)
    },
    [sets, whole]
  )

  const down = useCallback(() => {
    if (press.current || calm) return
    press.current = { at: performance.now(), was: latest.current.run }
    start('hold')
  }, [calm, start])
  const up = useCallback(
    (cut) => {
      const was = press.current
      if (!was) return
      press.current = null
      if (cut || was.was || performance.now() - was.at >= TAP) stop()
      else
        // a click: the film goes on by itself as far as the next card
        setFilm((x) => (x.run ? { ...x, run: 'step', to: x.f >= sets[x.i].length * HELD ? null : stopFor(x, sets) } : x))
    },
    [sets, stop]
  )

  useEffect(() => {
    if (!live) return
    const lift = () => up(false)
    const cut = () => {
      up(true)
      stop()
    }
    const hidden = () => document.hidden && cut()
    const control = (t) => t instanceof Element && t.closest('button, input, textarea, select, [contenteditable]')
    const key = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === ' ' && !control(e.target)) {
        e.preventDefault()
        if (!e.repeat) down()
      } else if (e.key === 'Enter' && !control(e.target) && !(e.target instanceof Element && e.target.closest('a'))) {
        if (!e.repeat && !calm) latest.current.run ? stop() : start('step')
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        jump(latest.current.i + ((e.key === 'ArrowRight') !== rtl ? 1 : -1))
      } else if (e.key === 'Escape') stop()
    }
    const keyup = (e) => e.key === ' ' && up(false)
    window.addEventListener('pointerup', lift)
    window.addEventListener('pointercancel', cut)
    window.addEventListener('blur', cut)
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', keyup)
    return () => {
      window.removeEventListener('pointerup', lift)
      window.removeEventListener('pointercancel', cut)
      window.removeEventListener('blur', cut)
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', keyup)
    }
  }, [live, calm, rtl, down, up, start, stop, jump])

  // the figure under a finger
  const flatten = () => setSquash('flat')
  const release = useCallback(() => setSquash((x) => (x === 'flat' ? (calm ? null : 0) : x)), [calm])
  useEffect(() => {
    if (squash === null) return
    if (squash === 'flat') {
      window.addEventListener('pointerup', release)
      window.addEventListener('pointercancel', release)
      window.addEventListener('blur', release)
      return () => {
        window.removeEventListener('pointerup', release)
        window.removeEventListener('pointercancel', release)
        window.removeEventListener('blur', release)
      }
    }
    const t = setTimeout(() => setSquash(squash + 1 < POP.length ? squash + 1 : null), FRAME)
    return () => clearTimeout(t)
  }, [squash, release])
  const pressed = squash === null ? undefined : squash === 'flat' ? FLAT : POP[squash]

  const reach = Math.max(pose, seen[film.i] ?? -1)
  const shown = set.cards.filter((c) => whole || c.cue <= reach).length

  // a card that has just come in is brought into view
  const before = useRef([film.i, shown])
  useEffect(() => {
    const [i, n] = before.current
    before.current = [film.i, shown]
    const box = papers.current
    if (!box) return
    if (i !== film.i) box.scrollTop = 0
    else if (shown > n && film.run) {
      const card = box.querySelector('[data-new]') || box
      if (card !== box) box.scrollTop += card.getBoundingClientRect().top - box.getBoundingClientRect().top - 40
    }
  }, [film.i, film.run, shown])

  const colors = settings?.colors || {}
  const style = {}
  for (const [k, v] of Object.entries({ backdrop: 'backdrop', blue: 'blue', red: 'red', yellow: 'yellow', green: 'green', text: 'ink' })) if (HEX.test(colors[k] || '')) style[`--${v}`] = colors[k]
  const fig = TONES.includes(settings?.figure) ? settings.figure : 'blue'
  style['--fig'] = `var(--${fig})`
  style['--coil'] = `var(--${fig === 'red' ? 'blue' : 'red'})`
  style['--mitt'] = `var(--${fig === 'yellow' ? 'green' : 'yellow'})`

  const spot = live && !rolling ? whereabouts(set, pose) : null
  const box = spot && { '--x': (rtl ? 640 - spot.at[0] : spot.at[0]) / 640, '--y': spot.at[1] / 640, '--k': spot.s }

  let hint = ''
  if (calm) hint = 'Your device asks for less motion, so each set stands finished.'
  else if (film.run || rolling) hint = ''
  else if (ended && lastSet) hint = 'The end. Hold to start again.'
  else if (ended) hint = 'Hold on for the next set.'
  else if (!started) hint = 'Press and hold, or tap, to run the film.'

  return (
    <div ref={root} className={`${s.film} ${FONTS}`} style={style} dir={rtl ? 'rtl' : 'ltr'} data-live={live || undefined}>
      <Defs hand={film.n % 3} set={Math.floor(film.n / HELD) % 3} />
      <main>
        {sets.map((x, i) => {
          const on = !live || i === film.i
          const newest = live && i === film.i && !whole ? x.cards.reduce((a, c) => (c.cue <= pose && (!a || c.cue > a.cue) ? c : a), null) : null
          return (
            <section
              key={x.id}
              id={x.id}
              className={on ? s.set : `${s.set} ${s.away}`}
              data-kind={x.kind}
              data-bare={!x.cards.length || undefined}
              aria-label={x.title || name}
              onPointerDown={live && on ? (e) => e.button === 0 && !e.target.closest('a, button, [data-card]') && down() : undefined}
              onContextMenu={live && on ? (e) => press.current && e.preventDefault() : undefined}
              onFocus={
                live && !on
                  ? (e) => {
                      const card = e.target.closest('[data-card]')
                      const cue = card ? x.cards[[...card.parentElement.children].indexOf(card)].cue : 0
                      setSeen((v) => ({ ...v, [i]: Math.max(cue, v[i] ?? 0) }))
                      jump(i)
                      reveal(e.target)
                    }
                  : undefined
              }
            >
              <div className={s.stage} data-stage>
                {on && <Stage sets={sets} i={i} f={live ? film.f : i ? endOf(x) : 0} n={live ? film.n : 0} rtl={rtl} pressed={pressed} />}
                {live && on && spot && (
                  <button
                    type="button"
                    className={s.squash}
                    style={box}
                    aria-label="Squash the figure"
                    onPointerDown={(e) => {
                      if (e.button === 0) flatten()
                    }}
                    onKeyDown={(e) => {
                      if (e.key === ' ' || e.key === 'Enter') {
                        e.preventDefault()
                        if (!e.repeat) flatten()
                      }
                    }}
                    onKeyUp={(e) => (e.key === ' ' || e.key === 'Enter') && release()}
                    onContextMenu={(e) => e.preventDefault()}
                  />
                )}
                {live && on && hint && <p className={s.hint} dir="ltr">{hint}</p>}
              </div>
              {i === 0 && <h1 className={s.sr}>{name}</h1>}
              {x.title && (
                <h2 className={s.title} data-roll={(on && live && rolling) || undefined}>
                  <Slab />
                  <span>{x.title}</span>
                </h2>
              )}
              {x.cards.length > 0 && (
                <div className={s.papers} ref={on && live ? papers : undefined} data-roll={(on && live && rolling) || undefined}>
                  <ul>
                    {x.cards.map((c, n) => {
                      const out = live && on && !whole && c.cue > reach
                      const fresh = live && on && c === newest && film.run && c.cue > 0 && pose === c.cue
                      const bringIn = (e) => {
                        setSeen((v) => ({ ...v, [i]: Math.max(c.cue, v[i] ?? 0) }))
                        reveal(e.target)
                      }
                      return <Card key={n} card={c} top={x.title ? 'h3' : 'h2'} state={out ? 'out' : fresh ? 'fresh' : ''} isNew={c === newest} onFocus={out ? bringIn : undefined} />
                    })}
                  </ul>
                  <span className={s.foot} aria-hidden="true" />
                </div>
              )}
            </section>
          )
        })}
      </main>

      <footer className={s.strip}>
        {live && (
          <button
            type="button"
            className={s.label}
            onClick={() => {
              if (calm) jump(lastSet ? 0 : film.i + 1)
              else if (film.run) stop()
              else start('all')
            }}
          >
            {calm ? (lastSet ? 'First set' : 'Next set') : film.run === 'all' ? 'Stop' : 'Play'}
          </button>
        )}
        {sets.length > 1 && (
          <nav aria-label="Sets">
            <ol>
              {sets.map((x, i) => {
                const state = !live || i === film.i ? 'now' : i < film.i ? 'done' : 'next'
                return (
                  <li key={x.id}>
                    <a
                      href={`#${x.id}`}
                      aria-current={live && i === film.i ? 'step' : undefined}
                      onClick={(e) => {
                        if (!live || e.ctrlKey || e.metaKey || e.shiftKey) return
                        e.preventDefault()
                        jump(i)
                      }}
                    >
                      <Dot i={i} state={state} done={live ? Math.min(1, (film.f + 1) / (set.length * HELD)) : 0} />
                      <span>{x.dot}</span>
                    </a>
                  </li>
                )
              })}
            </ol>
          </nav>
        )}
        {live && !calm && (
          <button
            type="button"
            className={s.label}
            aria-pressed={all}
            onClick={() => {
              stop()
              setSeen({})
              setFilm((x) => ({ ...x, f: all ? 0 : endOf(sets[x.i]), run: null, to: null, again: false, over: false }))
              setAll(!all)
            }}
          >
            Show all
          </button>
        )}
      </footer>
      <p className={s.sr} role="status">
        {live && started ? `${set.title || name}, set ${film.i + 1} of ${sets.length}` : ''}
      </p>
    </div>
  )
}
