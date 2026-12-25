import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { host, place, plainUrl } from '../../lib/format'
import { Calling, Pair, pairsFor, Part, Resting, Thing } from './figure'
import { CoverDrawing, FinishedDrawing, frameOf, partsOf, StepDrawing, Stock, undoing } from './Drawing'
import { booklet, colorsOf, nameLines, scriptOf, wordsOf } from './model'
import { fonts } from './fonts'
import s from './manual.module.css'

const cx = (...names) => names.filter(Boolean).join(' ')
const TURN = 380 // how long the column takes to move to another panel

const Arrow = ({ up }) => (
  <svg viewBox="0 0 40 40" aria-hidden="true">
    <path d="M20 35L5 19L14 19L14 5L26 5L26 19L35 19Z" transform={up ? 'rotate(180 20 20)' : undefined} />
  </svg>
)
const Out = ({ href, children }) => <a href={href}>{children}</a>

// A text of up to three lines and a "more" that opens the rest.
function Text({ text, points = [], word, about, lines = 3 }) {
  const ref = useRef(null)
  const [open, setOpen] = useState(false)
  const [long, setLong] = useState(points.length > 0)
  useEffect(() => {
    if (open) return
    const el = ref.current
    const look = () => setLong(points.length > 0 || Boolean(el && el.scrollHeight > el.clientHeight + 2))
    look()
    if (!el) return
    const watch = new ResizeObserver(look)
    watch.observe(el)
    return () => watch.disconnect()
  }, [open, points.length, text])
  if (!text && !points.length) return null
  return (
    <div className={s.text} data-open={open || undefined} style={{ '--lines': lines }}>
      {text && <p ref={ref}>{text}</p>}
      {points.length > 0 && (
        <ul className={s.points}>
          {points.map((h, i) => (
            <li key={i}>{h}</li>
          ))}
        </ul>
      )}
      {long && (
        <button type="button" className={s.more} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? word.less : word.more}
          <span className={s.sr}> {about}</span>
        </button>
      )}
    </div>
  )
}

const Letter = ({ part, digits, onGo, word }) => (
  <li className={s.fit} data-first={part.first || undefined}>
    <a href="#parts" onClick={onGo('parts')} title={part.name}>
      <Part draw={part.draw} />
      <b>{part.letter}</b>
      <span className={s.sr}>
        {part.name}
        {part.first ? `, ${word.first} ${digits(part.used[0])}` : ''}
      </span>
    </a>
  </li>
)

const Inset = ({ item, word }) => (
  <li className={s.inset}>
    <span className={s.circle} data-circle={item.key} aria-hidden="true">
      <svg className={s.art} viewBox="-33 -50 66 66">
        <Thing kind={item.kind} active />
      </svg>
    </span>
    <div>
      <h3>{item.url ? <Out href={item.url}>{item.name}</Out> : item.name}</h3>
      {item.when && <p className={s.when}>{item.when}</p>}
      <Text text={item.text} points={item.points} word={word} about={item.name} />
    </div>
  </li>
)

const Line = ({ title, at, when, url, as: Tag = 'h3' }) => (
  <>
    <Tag className={s.role}>{title}</Tag>
    {(at || when || url) && (
      <p className={s.at}>
        {at ? url ? <Out href={url}>{at}</Out> : <span>{at}</span> : url ? <Out href={url}>{host(url)}</Out> : null}
        {when && <span className={s.when}>{when}</span>}
      </p>
    )}
  </>
)

function Step({ step, cam, unit, accessories, live, still, on, near, word, digits, onGo }) {
  const root = useRef(null)
  const [off, setOff] = useState(false) // taken apart by hand
  const [placed, setPlaced] = useState(true)
  const [leaders, setLeaders] = useState([])
  const together = (still || !live || on) && !off
  useEffect(() => {
    if (!on) setOff(false)
  }, [on])

  // a thin line from each ringed object to the circle that shows it large
  useEffect(() => {
    const el = root.current
    if (!step.insets.length || !placed) return setLeaders([])
    const measure = () => {
      const from = el.getBoundingClientRect()
      const circles = [...el.querySelectorAll('[data-circle]')].map((c) => c.getBoundingClientRect().top)
      const beside = window.innerWidth >= 1240 && step.insets.length <= 3
      const middle = (r) => [r.left + r.width / 2 - from.left, r.top + r.height / 2 - from.top, r.width / 2]
      setLeaders(
        step.insets.flatMap((t) => {
          const a = el.querySelector(`[data-ring="${t.key}"]`)
          const b = el.querySelector(`[data-circle="${t.key}"]`)
          if (!a || !b) return []
          // under the drawing, a line to a second row would run through the words of the first
          if (!beside && b.getBoundingClientRect().top > Math.min(...circles) + 4) return []
          const [ax, ay, ar] = middle(a.getBoundingClientRect())
          const [bx, by, br] = middle(b.getBoundingClientRect())
          const far = Math.hypot(bx - ax, by - ay) || 1
          const [ux, uy] = [(bx - ax) / far, (by - ay) / far]
          return [[ax + ux * ar, ay + uy * ar, bx - ux * br, by - uy * br].map((v) => Math.round(v * 10) / 10)]
        }),
      )
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    el.querySelectorAll('[data-circle]').forEach((c) => watch.observe(c))
    return () => watch.disconnect()
  }, [placed, step])

  const box = useMemo(() => frameOf(unit, step, accessories), [unit, step, accessories])
  const label =
    step.type === 'base'
      ? `Line drawing: the base board comes down onto its four legs. It stands for ${step.schools.map((e) => [e.title, e.place].filter(Boolean).join(', ')).join('; ')}.`
      : step.type === 'extra'
        ? `Line drawing: ${step.insets.length > 1 ? `${step.insets.length} objects are` : 'an object is'} set on the unit, for ${step.insets.map((t) => t.name).join(', ')}.`
        : `Line drawing: ${step.block ? `a ready-made block for ${step.block.length} earlier entries` : `the module for ${[step.title, step.place].filter(Boolean).join(', ')}`} comes down onto the unit along dashed lines.`
  const side = step.insets.length > 0 && step.insets.length <= 3
  return (
    <div ref={root} className={s.step} data-type={step.type} data-insets={step.insets.length || undefined} data-side={side || undefined} data-wide={unit.cols > 1 || undefined}>
      <header className={s.head}>
        <h2 className={s.numeral} id={`${step.id}-title`}>
          <span className={s.sr}>{word.step} </span>
          {digits(step.n)}
        </h2>
        {(step.type === 'extra' || step.block) && <p className={s.kind}>{step.block ? word.preassembled : word.accessory}</p>}
        {step.fittings.length > 0 && (
          <ul className={s.fits}>
            {step.fittings.map((f) => (
              <Letter key={f.letter} part={f} digits={digits} onGo={onGo} word={word} />
            ))}
          </ul>
        )}
      </header>
      <div className={s.stage}>
        <StepDrawing unit={unit} step={step} accessories={accessories} box={box} label={label} cam={cam} on={together} jump={!live || still || !near} onPlaced={setPlaced} />
        <button type="button" className={s.undo} aria-pressed={!together} onClick={() => setOff(!off)} aria-label={together ? word.apart : word.together} title={together ? word.apart : word.together}>
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d={together ? 'M7 26L25 26M16 21L16 6M10 12L16 6L22 12' : 'M7 26L25 26M16 5L16 20M10 14L16 20L22 14'} />
          </svg>
        </button>
      </div>
      {step.insets.length > 0 && (
        <ul className={s.insets}>
          {step.insets.map((t) => (
            <Inset key={t.key} item={t} word={word} />
          ))}
        </ul>
      )}
      {step.type === 'base' && (
        <div className={s.caption}>
          {step.schools.map((e, i) => (
            <div key={i}>
              <Line title={e.title} at={e.place} when={e.when} url={e.url} />
            </div>
          ))}
        </div>
      )}
      {step.type === 'module' && (
        <div className={s.caption}>
          {step.block ? (
            <ol className={s.block}>
              {step.block.map((e, i) => (
                <li key={i}>
                  <Line title={e.title} at={e.place} when={e.when} url={e.url} />
                </li>
              ))}
            </ol>
          ) : (
            <>
              <Line title={step.title} at={step.place} when={step.when} url={step.url} />
              <Text text={step.text} points={step.points} word={word} about={step.title} />
            </>
          )}
        </div>
      )}
      {leaders.length > 0 && (
        <svg className={s.leaders} aria-hidden="true">
          {leaders.map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />
          ))}
        </svg>
      )}
    </div>
  )
}

export default function AssemblyManual({ resume, settings }) {
  const word = useMemo(() => wordsOf(settings), [settings])
  const colors = useMemo(() => colorsOf(settings), [settings])
  const { rtl, digits } = useMemo(() => scriptOf(resume, settings), [resume, settings])
  const m = useMemo(() => booklet(resume, settings, word), [resume, settings, word])
  const name = useMemo(() => nameLines(resume.basics.name), [resume.basics.name])
  const pairs = useMemo(() => pairsFor(m.before.how.slice(0, 3), settings?.pictures), [m, settings])

  const [live, setLive] = useState(false) // scripts run
  const [still, setStill] = useState(false) // reduced motion
  const [current, setCurrent] = useState(0)
  const panels = useRef([])
  const bar = useRef(null)
  const run = useRef({ id: 0, wait: 0, at: 0, busy: false })

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.paper
    return () => {
      document.body.style.background = before
    }
  }, [colors.paper])

  useEffect(() => {
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
    const read = () => setStill(quiet.matches)
    read()
    setLive(true)
    quiet.addEventListener('change', read)
    return () => quiet.removeEventListener('change', read)
  }, [])

  // the height that is not under the bar of buttons
  const room = () => {
    const b = bar.current
    return window.innerHeight - (b && getComputedStyle(b).getPropertyValue('--bar').trim() === '1' ? b.offsetHeight : 0)
  }
  const nearest = useCallback(() => {
    const middle = room() / 2
    let best = 0
    let far = Infinity
    panels.current.forEach((el, i) => {
      if (!el) return
      const r = el.getBoundingClientRect()
      const d = r.top > middle ? r.top - middle : r.bottom < middle ? middle - r.bottom : 0
      if (d < far) [far, best] = [d, i]
    })
    return best
  }, [])

  // the panel in the middle of the window is the one being built, however the visitor got there
  useEffect(() => {
    let id = 0
    const seen = () => {
      id = 0
      if (run.current.busy) return
      run.current.at = nearest()
      setCurrent(run.current.at)
    }
    const moved = () => {
      if (!id) id = requestAnimationFrame(seen)
    }
    const taken = () => {
      // a hand on the wheel or the glass always wins
      cancelAnimationFrame(run.current.id)
      clearTimeout(run.current.wait)
      run.current.wait = 0
      run.current.busy = false
    }
    seen()
    window.addEventListener('scroll', moved, { passive: true })
    window.addEventListener('resize', moved)
    window.addEventListener('wheel', taken, { passive: true })
    window.addEventListener('touchmove', taken, { passive: true })
    return () => {
      cancelAnimationFrame(id)
      taken()
      window.removeEventListener('scroll', moved)
      window.removeEventListener('resize', moved)
      window.removeEventListener('wheel', taken)
      window.removeEventListener('touchmove', taken)
    }
  }, [nearest])

  const slide = useCallback(
    (y, done) => {
      const from = window.scrollY
      const to = Math.max(0, Math.min(y, document.documentElement.scrollHeight - window.innerHeight))
      cancelAnimationFrame(run.current.id)
      run.current.busy = true
      const finish = () => {
        window.scrollTo(0, to)
        // the scroll event of that last move must still find us busy
        run.current.id = requestAnimationFrame(() => {
          run.current.id = requestAnimationFrame(() => {
            run.current.busy = false
            done?.()
          })
        })
      }
      if (still || Math.abs(to - from) < 2) return finish()
      const start = performance.now()
      const tick = (now) => {
        const p = Math.min(1, Math.max(0, now - start) / TURN)
        if (p >= 1) return finish()
        window.scrollTo(0, from + (to - from) * p) // one speed, no easing
        run.current.id = requestAnimationFrame(tick)
      }
      run.current.id = requestAnimationFrame(tick)
    },
    [still],
  )
  const centre = useCallback(
    (i) => {
      const r = panels.current[i].getBoundingClientRect()
      const space = room()
      slide(window.scrollY + r.top - (r.height + 24 < space ? (space - r.height) / 2 : 12))
    },
    [slide],
  )
  const goTo = useCallback(
    (i) => {
      clearTimeout(run.current.wait)
      run.current.at = i
      setCurrent(i)
      centre(i)
    },
    [centre],
  )
  const move = useCallback(
    (by) => {
      const here = run.current.at
      const el = panels.current[here]
      const waiting = Boolean(run.current.wait)
      clearTimeout(run.current.wait)
      run.current.wait = 0
      if (!run.current.busy && el) {
        // a panel taller than the window is read to its end first
        const r = el.getBoundingClientRect()
        const space = room()
        const hidden = by > 0 ? r.bottom + 12 - space : 12 - r.top
        if (r.height + 24 > space && hidden > 60) return slide(window.scrollY + by * Math.min(hidden, space * 0.8))
      }
      const next = here + by
      if (next < 0 || next >= m.panels.length) return
      const step = m.panels[here].step
      if (by < 0 && step && !still && !waiting && !run.current.busy) {
        // the part comes off in front of the visitor, then the page goes back
        run.current.busy = true
        run.current.at = next
        setCurrent(next)
        run.current.wait = setTimeout(() => {
          run.current.wait = 0
          centre(next)
        }, Math.min(1500, undoing(partsOf(m.unit, step).length)) + 120)
        return
      }
      goTo(next)
    },
    [centre, goTo, m, slide, still],
  )

  useEffect(() => {
    const key = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const by = { ArrowDown: 1, ArrowUp: -1, ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key]
      if (!by) return
      e.preventDefault()
      move(by)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [move, rtl])

  const onGo = useCallback(
    (id) => (e) => {
      const i = m.panels.findIndex((p) => p.id === id)
      if (i < 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      goTo(i)
      panels.current[i].focus({ preventScroll: true })
    },
    [goTo, m],
  )

  // one scale for every step, so the unit grows and the page does not
  const scale = useMemo(() => {
    const boxes = m.steps.map((step) => frameOf(m.unit, step, m.accessories))
    const w = Math.max(1, ...boxes.map((b) => b[2]))
    const h = Math.max(1, ...boxes.map((b) => b[3]))
    const fit = (a, b, most) => Math.round(Math.min(a / w, b / h, most) * 1000) / 1000
    return { '--k-desk': fit(560, 510, 1.5), '--k-tab': fit(600, 580, 1.6), '--k-phone': fit(322, 400, 1.2) }
  }, [m])

  const page = (id) => m.panels.findIndex((p) => p.id === id) + 1
  const firstStep = m.panels.findIndex((p) => p.kind === 'step') + 1
  const shown = m.panels[current] || m.panels[0]
  const where = place(resume.basics.location)
  const built = m.steps.length > 0
  const show = {
    cover: () => (
      <>
        <header className={s.title}>
          {m.cover.label && <p className={s.label}>{m.cover.label}</p>}
          <h1 className={s.name} aria-label={resume.basics.name} style={{ '--size': name.size }}>
            {name.lines.map((l, i) => (
              <span key={i} aria-hidden="true">
                {l}
              </span>
            ))}
          </h1>
          {m.cover.lead && <p className={s.lead}>{m.cover.lead}</p>}
        </header>
        <CoverDrawing unit={m.unit} accessories={m.accessories} built={built} label={built ? 'Line drawing: the finished shelving unit, full, with a round-headed figure standing beside it, looking pleased.' : 'Line drawing: a round-headed figure standing beside a closed box, looking pleased.'} />
        {m.panels.length > 1 && (
          <nav className={s.contents} aria-label="Contents">
            {m.panels.some((p) => p.kind === 'parts') && <a href="#parts" onClick={onGo('parts')}><bdi>{word.parts}</bdi> <b>{digits(page('parts'))}</b></a>}
            {firstStep > 0 && <a href="#step-1" onClick={onGo('step-1')}><bdi>{m.steps.length > 1 ? word.steps : word.step}</bdi> <b>{digits(m.steps.length > 1 ? `${firstStep}–${firstStep + m.steps.length - 1}` : firstStep)}</b></a>}
            {m.links.length > 0 && page('contact') > 0 && <a href="#contact" onClick={onGo('contact')}><bdi>{word.missing}</bdi> <b>{digits(page('contact'))}</b></a>}
          </nav>
        )}
      </>
    ),
    before: (p) => (
      <>
        <h2 className={s.heading}><bdi>{p.title}</bdi></h2>
        {m.before.about.length > 0 && (
          <div className={s.about}>
            {m.before.about.map((t, i) => (
              <p key={i}>{t}</p>
            ))}
          </div>
        )}
        {pairs.length > 0 && (
          <ul className={s.pairs} data-n={pairs.length}>
            {pairs.map((x) => (
              <li key={x.key}>
                <Pair id={x.key} label={([no, yes]) => `Two drawings. Crossed out: ${no}. Ticked: ${yes}.`} />
                <Text text={x.text} word={word} about={p.title} />
              </li>
            ))}
          </ul>
        )}
        {m.before.how.length > 3 && <Text text={m.before.how.slice(3).join(' ')} word={word} about={p.title} />}
        {m.before.why && (
          <div className={s.why}>
            <span className={s.note} aria-hidden="true">!</span>
            <Text text={m.before.why} word={word} about={p.title} lines={5} />
          </div>
        )}
      </>
    ),
    parts: (p) => (
      <>
        <h2 className={s.heading}><bdi>{p.title}</bdi></h2>
        <div className={s.bags}>
          {m.bags.map((b, i) => (
            <div key={i} className={s.bag}>
              {b.name && <h3>{b.name}</h3>}
              <ul>
                {b.parts.map((f) => (
                  <li key={f.letter} className={s.item} data-tool={f.used.length ? undefined : true}>
                    <Part draw={f.draw} />
                    <p className={s.count}>
                      <b>{f.letter}</b>
                      {f.used.length > 0 && (
                        <a href={`#step-${f.used[0]}`} onClick={onGo(`step-${f.used[0]}`)}>
                          <span aria-hidden="true">{digits(f.used.length)}×</span>
                          <span className={s.sr}>
                            {digits(f.used.length)} {word.count}, {word.first} {digits(f.used[0])}
                          </span>
                        </a>
                      )}
                    </p>
                    <p className={s.what}>{f.name}</p>
                    {f.note && <p className={s.of}>{f.note}</p>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {m.parts.some((f) => f.used.length) && (
          <p className={s.key} aria-hidden="true">
            <span><b>2×</b> {word.count}</span>
            <span><b className={s.ringed}>A</b> {word.ring}</span>
          </p>
        )}
      </>
    ),
    step: (p, i) => (
      <Step step={p.step} cam={p.step.n === 1} unit={m.unit} accessories={m.accessories} live={live} still={still} on={i <= current} near={Math.abs(i - current) <= 1} word={word} digits={digits} onGo={onGo} />
    ),
    finished: (p) => (
      <>
        <h2 className={s.heading}><bdi>{p.title}</bdi></h2>
        <FinishedDrawing unit={m.unit} steps={m.steps} accessories={m.accessories} next={m.next} digits={digits} label={`Line drawing: the finished unit with its ${m.steps.length} ${m.steps.length === 1 ? 'step' : 'steps'} numbered${m.next ? ', and a dashed outline where one more module would go' : ''}.`} />
        {m.next && (
          <div className={s.next}>
            <h3>{word.next}</h3>
            <Text text={m.next} word={word} about={word.next} />
          </div>
        )}
        <ol className={s.legend}>
          {m.steps.map((step) => (
            <li key={step.n}>
              <a href={`#${step.id}`} onClick={onGo(step.id)}>
                <b>{digits(step.n)}</b>
                <span>
                  {step.type === 'base' ? step.schools[0].place || step.schools[0].title : step.type === 'extra' ? step.insets.map((t) => t.name).join(', ') : step.block ? step.block.map((e) => e.place || e.title).join(', ') : step.place || step.title}
                  {(step.when || (step.type === 'base' && step.schools[0].when)) && <small>{step.when || step.schools[0].when}</small>}
                </span>
              </a>
            </li>
          ))}
        </ol>
      </>
    ),
    rest: (p) => (
      <>
        <h2 className={s.heading}><bdi>{p.title}</bdi></h2>
        <Resting label="Line drawing: the figure lies on the floor beside the empty box, arms behind its head." />
        {m.outside ? <Text text={m.outside} word={word} about={p.title} lines={5} /> : <ul className={s.interests}>{m.interests.map((t, i) => <li key={i}>{t}</li>)}</ul>}
      </>
    ),
    contact: (p) => (
      <>
        <h2 className={cx(s.heading, s.big)}><bdi>{p.title}</bdi></h2>
        <Calling label="Line drawing: a cabinet with one drawer missing, and the figure beside it on the telephone." />
        <ul className={s.links}>
          {m.links.map((l, i) => (
            <li key={i}>
              <a href={l.href}>
                <small>{l.label}</small>
                <span>{plainUrl(l.text)}</span>
              </a>
            </li>
          ))}
        </ul>
        {where && <p className={s.where}>{where}</p>}
      </>
    ),
  }

  const paint = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]))
  return (
    <div className={cx(s.root, fonts)} dir={rtl ? 'rtl' : 'ltr'} data-live={live || undefined} style={{ ...paint, ...scale }}>
      <Stock unit={m.unit} accessories={m.accessories} />
      <main className={s.column}>
        {m.panels.map((p, i) => (
          <section key={p.id} id={p.id} ref={(el) => void (panels.current[i] = el)} className={s.panel} data-kind={p.kind} data-current={i === current || undefined} tabIndex={-1} aria-label={p.kind === 'cover' ? resume.basics.name : p.title}>
            {show[p.kind](p, i)}
            {p.kind !== 'cover' && <p className={s.page} aria-hidden="true">{digits(i + 1)}</p>}
          </section>
        ))}
      </main>
      {m.panels.length > 1 && (
        <div className={s.bar} ref={bar}>
          <button type="button" onClick={() => move(-1)} aria-disabled={current === 0} aria-label={word.back}>
            <Arrow up />
          </button>
          <p aria-live="polite">
            <span className={s.sr}>{shown.title || resume.basics.name}. {word.page} </span>
            {digits(current + 1)}
            <i>/</i>
            {digits(m.panels.length)}
          </p>
          <button type="button" className={s.go} onClick={() => move(1)} aria-disabled={current === m.panels.length - 1} aria-label={word.forward}>
            <Arrow />
          </button>
        </div>
      )}
    </div>
  )
}
