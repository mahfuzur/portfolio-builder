import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { model } from './model'
import Print from './Print'
import Reading, { hasBack } from './Reading'
import Texts from './Texts'
import { fonts } from './fonts'
import s from './darkroom.module.css'

const READ = 0.4 // from here on the words can be read
const FLIGHT = 850 // a print drifting from one place to the next, in ms
const DWELL = 650 // how long it lies in the stop and the fix
const HEX = /^#[0-9a-f]{6}$/i
const useEarly = typeof window === 'undefined' ? useEffect : useLayoutEffect

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// how bright a colour is, once the safelight has tinted it; only a paper the ink stands 7 to 1 on is accepted
function readable(hex) {
  const tint = [0.955, 0.733, 0.69]
  const [r, g, b] = [1, 3, 5].map((i, n) => {
    const c = (parseInt(hex.slice(i, i + 2), 16) / 255) * tint[n]
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) / 0.0675 >= 7
}

// Where each sheet hangs: its share of the cord, and how far the cord sags there.
function hang(line) {
  const widths = line.map((x) => (x.kind === 'name' ? (x.wide ? 1.4 : 0.98) : x.kind === 'project' ? 0.84 : 0.76))
  const units = widths.reduce((a, b) => a + b, 0) + line.length * 0.17
  let x = 0
  return {
    units,
    sag: widths.map((w) => {
      const mid = (x + w / 2 + 0.085) / units
      x += w + 0.17
      return Math.round(4 * mid * (1 - mid) * 100) / 100
    }),
  }
}

export default function Darkroom({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const hold = settings?.hold >= 1 && settings?.hold <= 6 ? settings.hold : 2.5
  const opens = settings?.opening !== false
  const [white, setWhite] = useState(settings?.light === 'white')
  const [live, setLive] = useState(false)
  const [dens, setDens] = useState({ name: opens ? 0 : 1 })
  const [at, setAt] = useState(opens ? { name: 'dev' } : {}) // sheets that are not on the line
  const [flights, setFlights] = useState([])
  const [run, setRun] = useState('') // '', 'hold' or 'auto'
  const [over, setOver] = useState(false) // past the point where the words can be read, in this go
  const [ring, setRing] = useState(null)
  const [slow, setSlow] = useState(false)
  const [open, setOpen] = useState(null)
  const [seen, setSeen] = useState(false) // the opening is over

  const root = useRef(null)
  const timer = useRef(null)
  const strip = useRef(null)
  const trayButton = useRef(null)
  const now = useRef({ raf: 0, d: 0, id: '', mode: '', since: 0 })
  const waits = useRef(new Set())
  const count = useRef(0)
  const focusNext = useRef('')

  const d = (id) => dens[id] || 0
  const inDev = Object.keys(at).find((id) => at[id] === 'dev') || ''
  const devSheet = m.sheets.find((x) => x.id === inDev)
  const hung = m.sheets.filter((x) => !m.folder.includes(x))
  const blanks = hung.filter((x) => d(x.id) < READ && !at[x.id]).length
  const allDone = hung.every((x) => d(x.id) >= 1)

  const later = useCallback((fn, ms) => {
    const t = setTimeout(() => {
      waits.current.delete(t)
      fn()
    }, ms)
    waits.current.add(t)
  }, [])

  // ---- moving a print from place to place ----
  const go = useCallback((id, to) => {
    const box = root.current
    if (!box) return
    const el = box.querySelector(`[data-fly="${id}"]`) || box.querySelector(`[data-spot="${id}"]`)
    const from = el && el.offsetWidth ? el.getBoundingClientRect() : null
    if (to === 'line' && strip.current && strip.current.scrollWidth > strip.current.clientWidth) {
      const slot = box.querySelector(`[data-slot="${id}"]`)
      if (slot) {
        const a = slot.getBoundingClientRect()
        const b = strip.current.getBoundingClientRect()
        strip.current.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2
      }
    }
    setAt((old) => {
      const next = { ...old }
      if (to === 'line') delete next[id]
      else next[id] = to
      return next
    })
    if (from && !still()) setFlights((l) => [...l.filter((x) => x.id !== id), { id, from, key: ++count.current }])
  }, [])

  // out of the developer, through whichever of the other trays this screen has room for, and up
  const onward = useCallback(
    (id, stages) => {
      if (document.activeElement === trayButton.current) focusNext.current = `slot-${id}`
      const list = (stages || ['stop', 'fix']).filter((k) => root.current?.querySelector(`[data-tray="${k}"]`)?.offsetWidth)
      if (still() || !list.length) return go(id, 'line')
      go(id, list[0])
      later(() => onward(id, list.slice(1).length ? list.slice(1) : ['none']), FLIGHT + DWELL)
    },
    [go, later]
  )

  // ---- developing ----
  const paint = useCallback((v) => {
    trayButton.current?.querySelector(`.${s.print}`)?.style.setProperty('--dk-d', v)
    timer.current?.style.setProperty('--dk-d', v)
  }, [])

  const stop = useCallback(() => {
    const n = now.current
    cancelAnimationFrame(n.raf)
    n.mode = ''
    setRun('')
    if (n.id) {
      const { id, d: v } = n
      setDens((old) => ({ ...old, [id]: v }))
    }
  }, [])

  const start = useCallback(
    (id, from, mode, after) => {
      const n = now.current
      n.since = performance.now()
      if (n.mode && n.id === id) {
        n.mode = mode
        return setRun(mode)
      }
      Object.assign(n, { id, d: from, mode })
      setRun(mode)
      setOver(from >= READ)
      let last = performance.now()
      const step = (t) => {
        n.d = Math.min(1, n.d + Math.min(100, Math.max(0, t - last)) / (hold * 1000))
        last = t
        paint(n.d)
        if (n.d >= READ) setOver(true)
        if (n.d < 1) n.raf = requestAnimationFrame(step)
        else {
          stop()
          later(after || (() => onward(id)), after ? 0 : 500)
        }
      }
      if (still()) {
        n.d = 1
        paint(1)
        stop()
        return later(after || (() => onward(id)), 300)
      }
      n.raf = requestAnimationFrame(step)
    },
    [hold, later, onward, paint, stop]
  )

  // the opening: the name print is already in the tray and comes up by itself
  useEffect(() => {
    const pending = waits.current
    const n = now.current
    setLive(true)
    if (still()) {
      setDens(Object.fromEntries(m.sheets.map((x) => [x.id, 1])))
      setAt({})
      setSeen(true)
    } else if (opens)
      later(
        () =>
          start('name', 0, 'auto', () => {
            later(() => {
              // unless somebody has already put another sheet in its place
              if (n.id === 'name') onward('name')
              setSeen(true)
            }, 1500)
          }),
        600
      )
    else setSeen(true)
    return () => {
      cancelAnimationFrame(n.raf)
      n.mode = ''
      pending.forEach(clearTimeout)
      pending.clear()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!focusNext.current) return
    const [kind, id] = [focusNext.current.slice(0, 4), focusNext.current.slice(5)]
    focusNext.current = ''
    if (kind === 'tray') trayButton.current?.focus({ preventScroll: true })
    else root.current?.querySelector(`[data-slot="${id}"] button`)?.focus({ preventScroll: true })
  })

  // the timer shows whatever is in the developer
  useEffect(() => {
    if (!run) timer.current?.style.setProperty('--dk-d', inDev ? dens[inDev] || 0 : 0)
  }, [inDev, run, dens])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue(white ? '--wall' : '--room')
    return () => {
      document.body.style.background = before
    }
  }, [white])

  useEffect(() => {
    const key = (e) => {
      if (e.key.toLowerCase() !== 'l' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      if (e.target.closest?.('input, textarea, select, [contenteditable]')) return
      setWhite((w) => !w)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  // the liquid is only moved while it can be seen
  useEffect(() => {
    const el = root.current
    if (!('IntersectionObserver' in window)) return
    const eye = new IntersectionObserver((list) => list.forEach((x) => x.target.toggleAttribute('data-off', !x.isIntersecting)))
    el.querySelectorAll('[data-tray]').forEach((x) => eye.observe(x))
    return () => eye.disconnect()
  }, [])

  const drop = (sheet, byKey) => {
    if (inDev) {
      const id = inDev
      if (now.current.mode) stop()
      if (id === 'name') {
        setDens((old) => ({ ...old, name: 1 }))
        setSeen(true)
      }
      if (id !== 'name' && !(now.current.id === id ? now.current.d : d(id))) go(id, 'line')
      else onward(id)
    }
    now.current.id = sheet.id
    now.current.d = d(sheet.id)
    setOver(false)
    if (byKey) focusNext.current = 'tray-'
    go(sheet.id, 'dev')
  }

  const press = (sheet, e) => {
    if (at[sheet.id]) return
    if (d(sheet.id) >= READ) setOpen({ type: 'print', sheet })
    else drop(sheet, e.detail === 0)
  }

  const flip = () => {
    // everything out, or everything but the name back to blank paper
    const v = allDone ? 0 : 1
    if (now.current.mode) stop()
    now.current.id = ''
    setSlow(true)
    later(() => setSlow(false), 2700)
    setSeen(true)
    setDens(Object.fromEntries(m.sheets.map((x) => [x.id, x.id === 'name' ? 1 : v])))
    if (inDev) later(() => go(inDev, 'line'), still() ? 0 : 900)
  }

  const down = (e) => {
    if (e.button !== 0 || !devSheet || flights.some((x) => x.id === inDev)) return
    const v = now.current.id === inDev ? now.current.d : d(inDev)
    if (v >= 1) return
    const box = e.currentTarget.getBoundingClientRect()
    setRing({ key: ++count.current, x: e.clientX - box.left, y: e.clientY - box.top })
    start(inDev, v, inDev === 'name' ? 'auto' : 'hold')
  }
  // a short press is a click: the print goes on by itself. A long one that ends early leaves it pale.
  const up = () => {
    const n = now.current
    if (n.mode !== 'hold') return
    if (performance.now() - n.since < 260) {
      n.mode = 'auto'
      setRun('auto')
    } else stop()
  }
  const cancel = () => now.current.mode === 'hold' && stop()

  const pale = devSheet && !run ? d(inDev) : 0
  const paused = pale > 0 && pale < 1 && inDev !== 'name'
  const note = !live
    ? ''
    : inDev === 'name'
      ? 'The first print is coming up by itself.'
      : run
        ? over
          ? 'You can read it now. The rest is detail.'
          : 'Here it comes, the darkest shapes first.'
        : paused
          ? pale < READ
            ? 'Too pale to read. Hold it under again.'
            : 'Pale, but it can be read. Hold it again for the rest.'
          : devSheet && pale === 0
            ? 'Hold the sheet under to bring it up. One click or tap works too.'
            : blanks
              ? `Pick a blank sheet${m.hasJobs && m.hasCards ? ': tall ones are jobs, small ones projects' : ' and it drops into the developer'}.`
              : `Pick a print to read it${m.sheets.some(hasBack) ? ', and turn it over' : ''}.`

  const colors = settings?.colors || {}
  const style = { '--hold': `${hold}s` }
  for (const k of ['room', 'safelight', 'liquid']) if (HEX.test(colors[k] || '')) style[`--${k}`] = colors[k]
  if (HEX.test(colors.paper || '') && readable(colors.paper)) style['--paper'] = colors.paper

  const show = m.bottles.length > 6 ? 'names' : 'full'
  const listed = m.contact.length > 5 ? m.contact.slice(0, 4) : m.contact
  // the dial counts real seconds; the mark is where the words can be read
  const every = hold > 4 ? 1 : 0.5
  const ticks = Array.from({ length: Math.ceil(hold / every - 0.001) }, (_, i) => i * every)

  return (
    <main
      ref={root}
      className={`${s.room} ${fonts}`}
      data-light={white ? 'white' : 'red'}
      data-live={live ? '' : undefined}
      data-slow={slow ? '' : undefined}
      data-lines={m.lines.length}
      dir={m.dir}
      style={style}
    >
      <h1 className={s.sr}>{m.name.label}</h1>
      <div className={s.scene}>
        <div className={s.wall} aria-hidden="true" />
        <div className={s.bench} aria-hidden="true" />
        <div className={s.dark} aria-hidden="true" />

        <section className={s.lines} aria-label="Prints on the line">
          <div className={s.strip} ref={strip}>
            {m.lines.map((line, row) => {
              const { units, sag } = hang(line)
              return (
                <div key={row} className={s.line} data-row={row} data-few={line.length < 4 ? '' : undefined} style={{ '--units': Math.round(units * 100) / 100 }}>
                  <svg className={s.cord} viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M0 0Q50 20 100 0" />
                  </svg>
                  <ul>
                    {line.map((x, i) => (
                      <li key={x.id} data-slot={x.id} data-kind={x.kind} data-wide={x.wide ? '' : undefined} style={{ '--sag': sag[i], '--turn': `${(((i * 7 + row * 3) % 5) - 2) * 0.45}deg` }}>
                        <button type="button" onClick={(e) => press(x, e)} aria-label={`${x.label}, ${at[x.id] ? 'in the trays' : d(x.id) >= READ ? 'developed, opens to read' : 'blank sheet, goes into the developer'}`}>
                          <i className={s.peg} />
                          <i className={s.peg} />
                          <Print sheet={x} d={d(x.id)} spot={!at[x.id]} away={Boolean(at[x.id]) || flights.some((q) => q.id === x.id)} />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </section>

        <section className={s.dev} aria-label="Developer tray">
          <div className={s.tray} data-tray="dev" data-run={run || undefined}>
            <div className={s.liquid} />
            {devSheet && (
              <button
                ref={trayButton}
                type="button"
                className={s.under}
                aria-label={`Develop: ${devSheet.label}`}
                onPointerDown={down}
                onPointerUp={up}
                onPointerLeave={cancel}
                onPointerCancel={cancel}
                onContextMenu={(e) => e.preventDefault()}
                // detail is 0 for Enter, Space and screen readers: those never have to hold
                onClick={(e) => e.detail === 0 && !flights.length && d(inDev) < 1 && !run && start(inDev, d(inDev), 'auto')}
              >
                <Print key={inDev} sheet={devSheet} d={d(inDev)} spot away={flights.some((q) => q.id === inDev)} />
                {ring && <i key={ring.key} className={s.ring} style={{ left: ring.x, top: ring.y }} />}
              </button>
            )}
            <div className={s.film} aria-hidden="true" />
          </div>
          <span className={`${s.tape} ${s.paper}`}>Developer</span>
        </section>

        {['stop', 'fix'].map((k) => (
          <div key={k} className={s[k]} aria-hidden="true">
            <div className={s.tray} data-tray={k}>
              <div className={s.liquid} />
              {m.sheets
                .filter((x) => at[x.id] === k)
                .map((x) => (
                  <Print key={x.id} sheet={x} d={d(x.id)} spot away={flights.some((q) => q.id === x.id)} />
                ))}
              <div className={s.film} />
            </div>
            <span className={`${s.tape} ${s.paper}`}>{k === 'stop' ? 'Stop' : 'Fix'}</span>
          </div>
        ))}

        <div className={s.clock} aria-hidden="true">
          <svg ref={timer} className={s.timer} viewBox="0 0 120 120" style={{ '--dk-d': 0 }}>
            <circle className={s.case} cx="60" cy="60" r="58" />
            <circle className={s.face} cx="60" cy="60" r="50" />
            {Array.from({ length: Math.round(hold * 10) }, (_, i) => (
              <path key={i} className={s.tick} d={`M60 12.5V${i % 5 ? 16 : 20}`} transform={`rotate(${(i * 36) / hold} 60 60)`} />
            ))}
            {ticks.map((t) => {
              const a = (t / hold) * Math.PI * 2
              return (
                <text key={t} x={(60 + Math.sin(a) * 32).toFixed(1)} y={(64.4 - Math.cos(a) * 32).toFixed(1)}>
                  {t % 1 ? `${Math.floor(t) || ''}½` : t}
                </text>
              )
            })}
            <path className={s.mark} d="M60 4L55.5 12H64.5Z" transform={`rotate(${360 * READ} 60 60)`} />
            <g className={s.hand}>
              <path d="M58.4 70L59.2 16H60.8L61.6 70Z" />
              <circle cx="60" cy="60" r="5" />
            </g>
          </svg>
        </div>

        <div className={`${s.note} ${s.paper}`}>
          <p role="status" dir="ltr">{note}</p>
          {paused && (
            <button type="button" onClick={() => onward(inDev)}>
              Take it out
            </button>
          )}
        </div>

        <div className={s.lamp} aria-hidden="true">
          <i />
        </div>

        <div className={s.plate} role="group" aria-label="Switches" dir="ltr">
          <button type="button" aria-pressed={white} aria-keyshortcuts="L" onClick={() => setWhite(!white)}>
            <i className={s.toggle} />
            <span>
              White light <kbd>L</kbd>
            </span>
          </button>
          {hung.length > 1 && (
            <button type="button" aria-pressed={allDone} onClick={flip}>
              <i className={s.toggle} />
              <span>Develop all</span>
            </button>
          )}
        </div>

        {m.bottles.length > 0 && (
          <section className={s.shelf} aria-label="Skills" data-show={show} style={{ '--n': m.bottles.length }}>
            <ul>
              {m.bottles.map((b, i) => (
                <li key={i} data-shape={i % 3}>
                  <button type="button" onClick={() => setOpen({ type: 'bottle', bottle: b })} aria-label={`Skills: ${[b.name, ...b.keywords].join(', ')}`}>
                    <i className={s.neck} />
                    <i className={s.glass} />
                    <span className={`${s.label} ${s.paper}`} dir="auto">
                      <b>{b.name}</b>
                      {b.keywords.length > 0 && <span>{b.keywords.join(', ')}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {m.schools.length > 0 && (
          <section className={s.frame} aria-label="Education">
            <button type="button" onClick={() => setOpen({ type: 'frame' })}>
              <span className={`${s.mount} ${s.paper}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.frame} alt="" draggable={false} />
                <b dir="auto">{m.schools[0].title}</b>
                <span dir="auto">{[m.schools[0].sub, m.schools[0].when].filter(Boolean).join(', ')}</span>
                {m.schools.length > 1 && <span dir="ltr">and {m.schools.length - 1} more</span>}
              </span>
            </button>
          </section>
        )}

        {(m.contact.length > 0 || m.folder.length > 0) && (
          <div className={s.end}>
            {m.contact.length > 0 && (
              <section className={s.box} aria-label="Contact">
                <div className={`${s.sticker} ${s.paper}`}>
                  <h2>Contact</h2>
                  <ul>
                    {listed.map((c, i) => (
                      <li key={i}>
                        <a href={c.href} title={c.text}>
                          <b>{c.name}</b> <span dir="ltr">{c.text}</span>
                        </a>
                      </li>
                    ))}
                    {m.contact.length > listed.length && (
                      <li>
                        <button type="button" onClick={() => setOpen({ type: 'contact' })}>
                          {m.contact.length - listed.length} more
                        </button>
                      </li>
                    )}
                  </ul>
                </div>
              </section>
            )}
            {m.folder.length > 0 && (
              <button type="button" className={s.folder} onClick={() => setOpen({ type: 'folder' })}>
                <span className={`${s.tab} ${s.paper}`}>
                  Folder: {m.folder.length} more {m.folder.length === 1 ? 'print' : 'prints'}
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      {flights.map((q) => (
        <Flight key={q.key} flight={q} sheet={m.sheets.find((x) => x.id === q.id)} d={d(q.id)} room={root} onDone={() => setFlights((l) => l.filter((x) => x.key !== q.key))} />
      ))}

      <Reading
        m={m}
        open={open}
        dens={dens}
        read={READ}
        onOpen={setOpen}
        onClose={() => setOpen(null)}
        onDevelop={(sheet, byKey) => {
          setOpen(null)
          drop(sheet, byKey)
        }}
      />
      <Texts m={m} live={live} />
    </main>
  )
}

// A print on its way: a copy over everything, drifting from where it was to where it now belongs.
function Flight({ flight, sheet, d, room, onDone }) {
  const el = useRef(null)
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })
  useEarly(() => {
    const to = room.current.querySelector(`[data-spot="${flight.id}"]`)?.getBoundingClientRect()
    if (!to || !to.width) return done.current()
    const { from } = flight
    const node = el.current
    node.style.width = `${to.width}px`
    const move = node.animate(
      [
        { transform: `translate(${from.left}px,${from.top}px) scale(${from.width / to.width})`, opacity: 1 },
        { opacity: 0.72, offset: 0.5 },
        { transform: `translate(${to.left}px,${to.top}px)`, opacity: 1 },
      ],
      { duration: FLIGHT, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'both' }
    )
    const t = setTimeout(() => done.current(), FLIGHT + 40)
    return () => {
      clearTimeout(t)
      move.cancel()
    }
  }, [flight, room])
  return (
    <div ref={el} className={s.flight} data-fly={flight.id}>
      <Print sheet={sheet} d={d} />
    </div>
  )
}

