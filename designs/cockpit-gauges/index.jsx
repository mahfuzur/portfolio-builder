import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { BANK, Blank, Bezel, Compass, Glass, LogFace, Paints, RadioFace, RoutesFace, SystemsFace, TimeFace, Toggle, TrainingFace, cluster } from './Dials'
import Printed from './Printed'
import { fonts } from './fonts'
import { PLAIN, SETS, TITLES, build, count, lastDate, say, short } from './model'
import { FULL, REST, makeNeedles } from './needles'
import s from './cockpit.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['panel', 'face', 'ink', 'needle', 'range', 'placard']
const SLOT = { log: 'a', routes: 'b', systems: 'c', training: 'd', radio: 'e', time: 'f' } // clockwise from upper left
const TICK = { log: ['Earlier job', 'Later job'], other: ['Previous', 'Next'] }
const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const turnTo = (a, b) => Math.abs(((a - b + 540) % 360) - 180)

/* ------------------------------------------------------------------ a dial that can be set */

// The ticks are a list of buttons with one Tab stop. They are read out and focused, not seen: what is seen is the
// drawing, and a press anywhere on it goes to the nearest tick.
function Ticks({ label, items, sel, onSelect, name, listRef }) {
  const refs = useRef([])
  const go = (i) => {
    const to = Math.max(0, Math.min(items.length - 1, i))
    onSelect(to)
    refs.current[to]?.focus({ preventScroll: true })
  }
  const keys = (e) => {
    const move = { ArrowRight: sel + 1, ArrowUp: sel + 1, ArrowLeft: sel - 1, ArrowDown: sel - 1, Home: 0, End: items.length - 1 }[e.key]
    if (move === undefined) return
    e.preventDefault()
    go(move)
  }
  return (
    <ul className={s.ticks} aria-label={label} onKeyDown={keys} ref={listRef}>
      {items.map((it, i) => (
        <li key={i}>
          <button type="button" ref={(el) => void (refs.current[i] = el)} tabIndex={i === sel ? 0 : -1} aria-current={i === sel || undefined} onClick={() => go(i)}>
            {name(it, i)}
          </button>
        </li>
      ))}
    </ul>
  )
}

// A press, or a drag with the mouse, over a round drawing. `pick` gets the angle from the top and the distance
// from the hub, both in the drawing's own units.
function useTurn(pick, units) {
  const held = useRef(false)
  const at = (e) => {
    const b = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - b.left) / b.width - 0.5) * units
    const y = ((e.clientY - b.top) / b.height - 0.5) * units
    const far = Math.hypot(x, y)
    if (far <= units / 2) pick((Math.atan2(x, -y) * 180) / Math.PI, far, x, y)
  }
  return {
    onPointerDown: (e) => {
      if (e.button || e.target.closest('button, a')) return
      if (e.pointerType === 'touch') return
      held.current = true
      e.currentTarget.setPointerCapture?.(e.pointerId)
      at(e)
    },
    onPointerMove: (e) => held.current && at(e),
    onPointerUp: () => (held.current = false),
    onPointerCancel: () => (held.current = false),
    onClick: (e) => {
      if (e.nativeEvent.pointerType === 'touch' && !e.target.closest('button, a')) at(e)
    },
  }
}

/* ------------------------------------------------------------------ a readout window */

function Scroll({ children, label, reset }) {
  const ref = useRef(null)
  const [over, setOver] = useState(false)
  const [end, setEnd] = useState(false)
  const check = useCallback(() => {
    const el = ref.current
    if (!el) return
    setOver(el.scrollHeight > el.clientHeight + 2)
    setEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 4)
  }, [])
  useEffect(() => {
    ref.current.scrollTop = 0
    check()
    const watch = new ResizeObserver(check)
    watch.observe(ref.current)
    if (ref.current.firstElementChild) watch.observe(ref.current.firstElementChild)
    return () => watch.disconnect()
  }, [reset, check])
  return (
    <div ref={ref} className={s.scroll} data-more={(over && !end) || undefined} onScroll={check} {...(over ? { tabIndex: 0, role: 'group', 'aria-label': label } : {})}>
      <div>{children}</div>
    </div>
  )
}

const Arrow = ({ back }) => (
  <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
    <path d={back ? 'M13 4L6.500 10L13 16' : 'M7 4L13.500 10L7 16'} fill="none" stroke="currentColor" strokeWidth="2.2" />
  </svg>
)

// The metal roller that is down over a window while its set is off
const Shutter = ({ open, title, tally, onWake }) => (
  <div className={s.shutter} data-open={open || undefined} aria-hidden="true" onClick={onWake}>
    <p>
      <b>{title}</b>
      <span>{tally}</span>
    </p>
  </div>
)

function Pane({ slot, title, lit, sel, total, onStep, steps = TICK.other, order, reset, children, onWake, tally, last, foot }) {
  return (
    <div className={s.window} data-slot={slot} data-lit={lit || undefined} data-last={last || undefined} style={{ '--o': order }}>
      <div className={s.head}>
        <span className={s.placard}>{title}</span>
        {lit && total > 1 && (
          <span className={s.step}>
            <button type="button" onClick={() => onStep(sel - 1)} aria-disabled={sel === 0} aria-label={`${steps[0]}, ${title}`}>
              <Arrow back />
            </button>
            <span>
              {sel + 1}/{total}
            </span>
            <button type="button" onClick={() => onStep(sel + 1)} aria-disabled={sel === total - 1} aria-label={`${steps[1]}, ${title}`}>
              <Arrow />
            </button>
          </span>
        )}
      </div>
      {lit && (
        <Scroll label={title} reset={reset}>
          {children}
        </Scroll>
      )}
      {lit && foot && <div className={s.foot}>{foot}</div>}
      <Shutter open={lit} title={title} tally={tally} onWake={onWake} />
    </div>
  )
}

const Points = ({ list }) =>
  list?.length > 0 && (
    <ul className={s.points}>
      {list.map((p, i) => (
        <li key={i} dir="auto">
          {p}
        </li>
      ))}
    </ul>
  )
const Title = ({ url, children }) => (
  <h3 className={s.title} dir="auto">
    {url ? <a href={url}>{children}</a> : children}
  </h3>
)

/* ------------------------------------------------------------------ the panel */

export default function CockpitGauges({ resume, settings }) {
  const [now, setNow] = useState(() => lastDate(resume))
  const m = useMemo(() => build(resume, settings, now), [resume, settings, now])
  const { log, routes, systems, training, radio } = m.sets
  const fitted = m.keys

  const [live, setLive] = useState(false)
  const [power, setPower] = useState('cold') // cold, warm (every lamp up, needles sweeping), ready
  const [on, setOn] = useState(() => {
    const start = Array.isArray(settings?.start) ? settings.start : ['log']
    return Object.fromEntries(SETS.map((k) => [k, start.includes(k)]))
  })
  const [sel, setSel] = useState({ compass: 0, log: Math.max(0, log.first), routes: 0, systems: 0, training: 0, radio: 0 })
  const [said, setSaid] = useState('')
  const [engine] = useState(makeNeedles)
  const root = useRef(null)
  const lists = useRef({})
  const focusNext = useRef('')
  const showNext = useRef('')
  const timers = useRef([])
  const uid = useId()

  /* ---- power-up: the lamps warm, then every needle sweeps to full scale and back, clockwise round the ring */
  const settle = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    engine.release()
    setPower('ready')
  }, [engine])

  useEffect(() => {
    const d = new Date()
    setNow(d.getFullYear() + d.getMonth() / 12)
    setLive(true)
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const heed = () => {
      engine.calm(mq.matches)
      if (mq.matches) settle()
    }
    heed()
    mq.addEventListener('change', heed)
    if (!mq.matches && settings?.powerUp !== false) {
      const later = (ms, fn) => timers.current.push(setTimeout(fn, ms))
      const sweep = (ms, id, a) => {
        later(ms, () => engine.hold(id, a))
        later(ms + 360, () => engine.hold(id, null))
      }
      later(60, () => setPower('warm'))
      sweep(560, 'compass', 120)
      ;['log', 'routes', 'systems', 'training', 'radio', 'time'].forEach((k, i) =>
        engine
          .ids()
          .filter((id) => id === k || id.startsWith(`${k}-`))
          .forEach((id) => sweep(700 + i * 170, id, FULL)),
      )
      later(2350, settle)
    } else settle()
    return () => {
      mq.removeEventListener('change', heed)
      timers.current.forEach(clearTimeout)
      timers.current = []
      engine.stop()
    }
  }, [engine, settle, settings])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = '#1f2224'
    return () => void (document.body.style.background = before)
  }, [])

  /* ---- switches */
  const flip = (key, want = !on[key], from) => {
    settle()
    setOn((v) => ({ ...v, [key]: want }))
    if (want && from) focusNext.current = key
    if (want) showNext.current = key
    setSaid(`${TITLES[key]} ${want ? `on. ${m.tally[key]}` : 'off'}.`)
  }
  useEffect(() => {
    const key = focusNext.current
    focusNext.current = ''
    if (key) lists.current[key]?.querySelector('[aria-current]')?.focus({ preventScroll: true })
    // On a tablet the window that woke may be below the edge of the screen. On a phone its dial comes to the top,
    // so that the pair of dials and the windows under them are seen together.
    const show = showNext.current
    showNext.current = ''
    if (!show || window.innerWidth >= 1100) return
    const phone = window.innerWidth < 640
    const el = root.current?.querySelector(`.${phone ? s.dial : s.window}[data-slot="${SLOT[show]}"]`)
    el?.scrollIntoView({ block: phone ? 'start' : 'nearest', behavior: isCalm() ? 'auto' : 'smooth' })
  }, [on])

  const choose = (key, i, aloud) => {
    const items = key === 'compass' ? m.heads : m.sets[key].items
    if (i < 0 || i >= items.length) return
    if (power !== 'ready') settle()
    setSel((v) => (v[key] === i ? v : { ...v, [key]: i }))
    if (aloud) setSaid(`${items[i].title}, ${i + 1} of ${items.length}`)
  }

  const lit = (k) => power === 'warm' || (live && on[k])
  const job = log.items[sel.log]
  const route = routes.items[sel.routes]
  const group = systems.items[sel.systems]
  const course = training.items[sel.training]
  const head = m.heads[sel.compass]
  // the ivory needle: the job the chosen project belonged to
  const other = on.routes && route && route.job !== null && log.items[route.job] ? route.job : null

  /* ---- picking by angle */
  const nearest = (items) => (deg) => items.reduce((best, it, i) => (turnTo(it.angle, deg) < turnTo(items[best].angle, deg) ? i : best), 0)
  const picks = {
    log: (deg, far) => {
      if (Math.abs(deg) > FULL && log.undated.length) return log.undated[Math.min(log.undated.length - 1, Math.max(0, Math.round((log.undated.length - 1) / 2 + (deg > 0 ? 180 - deg : -180 - deg) / 9)))]
      const under = log.arcs.filter((a) => deg >= a.from - 1 && deg <= a.to + 1)
      const lane = Math.max(0, Math.round((70 - far) / 5.6))
      if (under.length) return under.sort((a, b) => Math.abs(a.lane - lane) - Math.abs(b.lane - lane))[0].id
      const near = [...log.arcs].sort((a, b) => Math.min(turnTo(a.from, deg), turnTo(a.to, deg)) - Math.min(turnTo(b.from, deg), turnTo(b.to, deg)))[0]
      return near ? near.id : null
    },
    routes: (deg, far) => {
      const inner = routes.items.filter((r) => r.inner)
      if (inner.length && far < 66) return 20 + nearest(inner)(deg)
      return nearest(routes.items.filter((r) => !r.inner))(deg)
    },
    systems: (deg, far, x, y) => {
      const bank = Math.floor(sel.systems / BANK) * BANK
      const { at } = cluster(Math.min(BANK, systems.items.length - bank))
      return bank + at.reduce((b, p, i) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(at[b][0] - x, at[b][1] - y) ? i : b), 0)
    },
    training: nearest(training.items),
    radio: nearest(radio.items),
  }

  /* ---- on a phone the live dials stand two abreast, each pair followed by its windows */
  const pairs = fitted.filter((k) => on[k])
  if (pairs.length % 2 && on.log && log.items.length) pairs.push('time')
  // with the log on alone, or an odd number of sets, the second log dial makes up the pair
  const place = (k) => {
    const i = pairs.indexOf(k)
    return { dial: Math.floor(i / 2) * 10 + 20, pane: Math.floor(i / 2) * 10 + 21, solo: i === pairs.length - 1 && pairs.length % 2 === 1, out: i < 0 }
  }

  const dial = (key, face, extra) => {
    const at = place(key)
    const set = key === 'time' ? 'log' : key
    const bright = lit(set)
    return (
      <Dial key={key} slot={SLOT[key]} lit={bright} at={at} pick={bright && picks[key] ? (...a) => {
        const i = picks[key](...a)
        if (i !== null) choose(key, i, true)
      } : null}>
        <svg viewBox="-100 -100 200 200" className={s.art} aria-hidden="true">
          <Bezel seed={SETS.indexOf(key) + 1} />
          {face}
          <circle r="83" fill="url(#cg-lamp)" className={s.lamp} />
          <Glass />
        </svg>
        {!on[set] && power === 'ready' && key !== 'time' && (
          <button type="button" className={s.wake} onClick={() => flip(key, true, true)}>
            Switch on {TITLES[key]}
          </button>
        )}
        {extra}
      </Dial>
    )
  }
  const ticks = (key, label, name) =>
    live &&
    on[key] && <Ticks label={label} items={m.sets[key].items} sel={sel[key]} onSelect={(i) => choose(key, i)} name={name} listRef={(el) => void (lists.current[key] = el)} />
  const pane = (key, total, reset, children, foot) => (
    <Pane slot={SLOT[key]} title={TITLES[key]} lit={live && on[key]} sel={sel[key]} total={total} last={fitted.filter((k) => on[k]).pop() === key} onStep={(i) => choose(key, i, true)} steps={TICK[key] || TICK.other} order={place(key).pane} reset={reset} onWake={() => flip(key, true, true)} tally={m.tally[key]} foot={foot}>
      {children}
    </Pane>
  )
  const blank = (key, i) => (
    <div key={key} className={s.none} aria-hidden="true">
      <div className={s.dial} data-slot={SLOT[key]}>
        <Blank seed={i} />
      </div>
      <div className={`${s.window} ${s.cover}`} data-slot={SLOT[key]}>
        <i />
        <i />
        <i />
        <i />
      </div>
    </div>
  )

  const vars = Object.fromEntries(COLORS.filter((k) => HEX.test(settings?.colors?.[k] || '')).map((k) => [`--${k}`, settings.colors[k]]))
  const anyOn = pairs.length > 0
  const size = [...m.name].length

  return (
    <main ref={root} className={`${s.root} ${fonts}`} data-live={live || undefined} data-power={power} style={vars}>
      <noscript>
        <style>{`.${s.root} .${s.works}{display:none!important}.${s.printed}{animation-delay:0s!important}`}</style>
      </noscript>
      <Paints />
      <div className={s.stage} data-sets={fitted.filter((k) => on[k]).length}>
        <header className={s.plate} data-long={size > 44 ? 'most' : size > 26 ? 'very' : size > 17 ? 'yes' : undefined}>
          <i /> <i /> <i /> <i />
          <h1 dir="auto">{m.name}</h1>
          {m.lead && <p dir="auto">{m.lead}</p>}
        </header>

        {m.heads.length > 0 && (
          <section className={`${s.works} ${s.set}`} aria-labelledby={`${uid}c`}>
            <h2 id={`${uid}c`} className={s.unseen}>
              Compass: about
            </h2>
            <CompassDial pick={(deg, far) => far > 118 && choose('compass', nearest(m.heads)(deg - (head ? -head.angle : 0)), true)}>
              <Compass engine={engine} heads={m.heads} sel={sel.compass} />
              {live && <Ticks label="Parts of the story" items={m.heads} sel={sel.compass} onSelect={(i) => choose('compass', i)} name={(h) => h.title} />}
              <div className={s.centre}>
                <Scroll label={head.title} reset={head.key}>
                  <Title url={head.url}>{head.title}</Title>
                  {head.under && (
                    <p className={s.under} dir="auto">
                      {head.under}
                    </p>
                  )}
                  {head.body?.map((t, i) => (
                    <p key={i} dir="auto">
                      {t}
                    </p>
                  ))}
                  <Points list={head.list?.map((x) => (x.more ? `${x.name}: ${x.more}` : x.name))} />
                  {head.set && (
                    <button type="button" className={s.key} onClick={() => flip(head.set, !on[head.set])}>
                      Switch {on[head.set] ? 'off' : 'on'}
                    </button>
                  )}
                </Scroll>
              </div>
            </CompassDial>
          </section>
        )}

        {fitted.length > 0 && (
          <div className={`${s.works} ${s.switches}`} role="group" aria-label="Instrument sets" dir={m.rtl ? 'rtl' : undefined}>
            {fitted.map((k) => (
              <button key={k} type="button" aria-pressed={on[k]} onClick={() => flip(k)}>
                <Toggle />
                <span className={s.switchName}>{TITLES[k]}</span>
                <span className={s.switchPlain}>{PLAIN[k]}</span>
              </button>
            ))}
          </div>
        )}
        {fitted.length > 0 && !anyOn && live && <p className={`${s.works} ${s.hint}`}>Every set is off. Flip a switch to read one.</p>}

        {job ? (
          <section className={`${s.works} ${s.set}`} aria-labelledby={`${uid}l`}>
            <h2 id={`${uid}l`} className={s.unseen}>
              Flight Log: jobs
            </h2>
            {dial('log', <LogFace engine={engine} log={log} sel={sel.log} other={other} awake={on.log} paired={on.log && other !== null} />, ticks('log', 'Jobs, oldest first', (j) => [j.title, j.under, j.years].filter(Boolean).join(', ')))}
            {pane(
              'log',
              log.items.length,
              `log${sel.log}`,
              <>
                <Title url={job.url}>{job.title}</Title>
                {(job.under || job.years) && (
                  <p className={s.under}>
                    {job.under && <bdi>{job.under}</bdi>}
                    {job.years && <span className={s.years}>{job.years}</span>}
                  </p>
                )}
                {job.text && <p dir="auto">{job.text}</p>}
                <Points list={job.points} />
              </>,
routes.items.length > 0 && job.routes.length > 0 && (
                <div className={s.cross}>
                  <span>Projects in this job</span>
                  {job.routes.map((i) => (
                    <button
                      key={i}
                      type="button"
                      className={s.key}
                      onClick={() => {
                        choose('routes', i, true)
                        if (!on.routes) flip('routes', true)
                      }}
                    >
                      <bdi>{routes.items[i].title}</bdi>
                    </button>
                  ))}
                </div>
              ),
            )}
            {dial('time', <TimeFace engine={engine} time={m.time} job={job} awake={on.log} />)}
            <div className={s.window} data-slot="f" data-lit={(live && on.log) || undefined}>
              <div className={s.head}>
                <span className={s.placard}>Time in job</span>
              </div>
              {live && on.log && (
                <Scroll label="Time in job" reset="time">
                  <p className={s.big}>{job.length ? say(job.length) : 'Not dated'}</p>
                  {!job.length && <p>The résumé does not say how long this job lasted.</p>}
                  {log.items.some((j) => j.length) && log.items.length > 1 && (
                    <ul className={s.lengths}>
                      {[...log.items].reverse().map((j) => (
                        <li key={j.id} data-on={j === job || undefined}>
                          <bdi>{j.name}</bdi>
                          <span className={s.years}>{j.length ? short(j.length) : '-'}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Scroll>
              )}
              <Shutter open={live && on.log} title="Time in job" tally="Wakes with Flight Log" onWake={() => flip('log', true, true)} />
            </div>
          </section>
        ) : (
          ['log', 'time'].map(blank)
        )}

        {route ? (
          <section className={`${s.works} ${s.set}`} aria-labelledby={`${uid}r`}>
            <h2 id={`${uid}r`} className={s.unseen}>
              Routes: projects
            </h2>
            {dial('routes', <RoutesFace engine={engine} routes={routes} sel={sel.routes} awake={on.routes} />, ticks('routes', 'Projects', (r) => (r.group ? `Earlier: ${count(r.group.length, 'project')}` : [r.title, r.years].filter(Boolean).join(', '))))}
            {pane(
              'routes',
              routes.items.length,
              `routes${sel.routes}`,
              route.group ? (
                <>
                  <Title>Earlier projects</Title>
                  <p className={s.under}>
                    Numbers {route.id + 1} to {routes.total}
                  </p>
                  <ul className={s.group}>
                    {route.group.map((p, i) => (
                      <li key={i}>
                        <b dir="auto">{p.url ? <a href={p.url}>{p.title}</a> : p.title}</b> {p.years && <span className={s.years}>{p.years}</span>}
                        {p.text && <p dir="auto">{p.text}</p>}
                        <Points list={p.points} />
                        {p.tags.length > 0 && (
                          <p className={s.dim} dir="auto">
                            {p.tags.join(', ')}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <>
                  <Title url={route.url}>{route.title}</Title>
                  {route.years && (
                    <p className={s.under}>
                      <span className={s.years}>{route.years}</span>
                    </p>
                  )}
                  {route.text && <p dir="auto">{route.text}</p>}
                  <Points list={route.points} />
                  {route.tags.length > 0 && (
                    <p className={s.dim} dir="auto">
                      {route.tags.join(', ')}
                    </p>
                  )}
                </>
              ),
job && !route.group && (
                    <div className={s.cross}>
                      {route.job !== null ? (
                        <>
                          <span>{on.log ? 'The ivory needle: done in' : 'Done in'}</span>
                          <button
                            type="button"
                            className={s.key}
                            onClick={() => {
                              choose('log', route.job, true)
                              if (!on.log) flip('log', true)
                            }}
                          >
                            <bdi>{log.items[route.job].name}</bdi>
                          </button>
                        </>
                      ) : (
                        <span>No job is given for this one</span>
                      )}
                    </div>
                  ),
            )}
          </section>
        ) : (
          blank('routes', 2)
        )}

        {group ? (
          <section className={`${s.works} ${s.set}`} aria-labelledby={`${uid}s`}>
            <h2 id={`${uid}s`} className={s.unseen}>
              Systems: skills
            </h2>
            {dial('systems', <SystemsFace engine={engine} systems={systems} sel={sel.systems} awake={on.systems} />, ticks('systems', 'Groups of skills', (g) => `${g.title}, ${g.figure ? `${g.figure === '<1' ? 'less than one' : g.figure} years in use` : 'years not given'}`))}
            {pane(
              'systems',
              systems.items.length,
              `systems${sel.systems}`,
              <>
                <Title>{group.title}</Title>
                <p className={s.under}>{group.figure ? (group.figure === '<1' ? 'Less than a year in use' : `${count(Number(group.figure), 'year')} in use`) : 'Years not given'}</p>
                <Points list={group.tags} />
                <p className={s.dim}>{group.by.length ? <>Counted from <bdi>{group.by.join(', ')}</bdi>.</> : 'No dated entry names these, so no years are counted.'}</p>
              </>,
            )}
          </section>
        ) : (
          blank('systems', 3)
        )}

        {course ? (
          <section className={`${s.works} ${s.set}`} aria-labelledby={`${uid}t`}>
            <h2 id={`${uid}t`} className={s.unseen}>
              Training: education
            </h2>
            {dial('training', <TrainingFace engine={engine} training={training} sel={sel.training} awake={on.training} />, ticks('training', 'Courses', (e) => [e.title, e.under, e.years].filter(Boolean).join(', ')))}
            {pane(
              'training',
              training.items.length,
              `training${sel.training}`,
              <>
                <Title url={course.url}>{course.title}</Title>
                {course.under && (
                  <p className={s.under} dir="auto">
                    {course.under}
                  </p>
                )}
                {course.years && <p className={s.years}>{course.years}</p>}
              </>,
            )}
          </section>
        ) : (
          blank('training', 4)
        )}

        {radio.items.length > 0 ? (
          <section className={`${s.works} ${s.set}`} aria-labelledby={`${uid}k`}>
            <h2 id={`${uid}k`} className={s.unseen}>
              Radio: contact
            </h2>
            {dial('radio', <RadioFace engine={engine} radio={radio} sel={sel.radio} awake={on.radio} />, ticks('radio', 'Links', (l) => `${l.title}, ${l.text}`))}
            {pane(
              'radio',
              1,
              'radio',
              <ul className={s.bands}>
                {radio.items.map((l) => (
                  <li key={l.id}>
                    <a href={l.href} data-on={l.id === sel.radio || undefined} onPointerEnter={() => choose('radio', l.id)} onFocus={() => choose('radio', l.id)}>
                      <span dir="auto">{l.title}</span>
                      <b>{l.text}</b>
                    </a>
                  </li>
                ))}
              </ul>,
            )}
          </section>
        ) : (
          blank('radio', 5)
        )}
      </div>
      <p className={s.unseen} role="status">
        {said}
      </p>
      {!live && <Printed m={m} />}
    </main>
  )
}

function Dial({ slot, lit, at, pick, children }) {
  const turn = useTurn((...a) => pick?.(...a), 200)
  return (
    <div className={s.dial} data-slot={slot} data-lit={lit || undefined} data-solo={at.solo || undefined} data-out={at.out || undefined} style={{ '--o': at.dial }} {...turn}>
      {children}
    </div>
  )
}
function CompassDial({ pick, children }) {
  const turn = useTurn(pick, 374)
  // the card turns under the pointer, so it is pressed and not dragged
  return (
    <div className={s.compass} {...turn} onPointerMove={undefined}>
      {children}
    </div>
  )
}
