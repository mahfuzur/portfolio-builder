import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { build } from './model'
import { createSpin } from './spin'
import { fit, isForeign, isRtl } from './lettering'
import { fontVars } from './fonts'
import Front, { Dots } from './Front'
import Opened from './Opened'
import Shop from './Shop'
import s from './rack.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const PHONE = '(max-width: 599px)'
const mod = (a, n) => ((a % n) + n) % n
const useIsoLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const turned = (x) => `translateZ(calc(var(--side) / -2)) rotateY(${(-90 * x).toFixed(3)}deg)`
const shadeOf = (i, x) => Math.min(0.62, Math.abs(Math.sin(((i - x) * Math.PI) / 2)) * 0.55).toFixed(3)

function Card({ card, open, out }) {
  const id = `rack-${card.id}`
  if (card.kind === 'spare')
    return (
      <span className={s.card}>
        <Front card={card} id={id} />
      </span>
    )
  return (
    <button type="button" className={s.card} data-out={out || undefined} data-id={card.id} aria-label={[card.name, card.dates].filter(Boolean).join(', ')} aria-haspopup="dialog" onClick={(e) => open(card, e.currentTarget)}>
      <Front card={card} id={id} />
    </button>
  )
}

function Side({ i, base, x, stop, front, open, out, keep }) {
  return (
    <div ref={(el) => keep(i, el)} className={s.side} style={{ transform: `rotateY(${(i - base) * 90}deg) translateZ(calc(var(--side) / 2))` }} inert={!front} aria-hidden={!front || undefined}>
      <ul className={s.pockets} aria-label={stop.title}>
        {stop.cards.map((c) => (
          <li key={c.id} className={s.pocket} aria-hidden={c.kind === 'spare' || undefined} style={{ '--lean': `${((c.seed || 7) % 9) / 4 - 1}deg` }}>
            <Card card={c} open={open} out={out === c.id} />
          </li>
        ))}
      </ul>
      <i className={s.shade} style={{ opacity: shadeOf(i, x) }} />
    </div>
  )
}

export default function PostcardRack({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const [narrow, setNarrow] = useState(false)
  const stops = narrow ? m.narrow : m.wide
  const [goal, setGoal] = useState(0) // the face the rack is turning to, counted on without end
  const [near, setNear] = useState(-1) // the face nearest the visitor now
  // angles are counted from the face the rack last rested on, so a face at rest is not turned at all and prints sharp
  const [base, setBase] = useState(-1)
  const [opened, setOpened] = useState(null)
  const root = useRef(null)
  const stage = useRef(null)
  const drum = useRef(null)
  const sides = useRef(new Map())
  const spin = useRef(null)
  const target = useRef(0)
  const zero = useRef(-1)
  const refocus = useRef(false)
  const lastButton = useRef(null)

  const keep = useCallback((i, el) => {
    if (el) sides.current.set(i, el)
    else sides.current.delete(i)
  }, [])

  // ---- turning

  useEffect(() => {
    const paint = (x) => {
      if (!drum.current) return
      drum.current.style.transform = turned(x - zero.current)
      sides.current.forEach((el, i) => {
        el.lastChild.style.opacity = shadeOf(i, x)
      })
      setNear(Math.round(x))
    }
    const rest = (x, jumped) => {
      if (x === zero.current) return
      zero.current = x
      if (jumped) setBase(x)
      else flushSync(() => setBase(x))
    }
    const engine = createSpin(-1, paint, rest)
    spin.current = engine
    let wait = 0
    if (still()) engine.jump(0)
    // the one unhurried quarter turn, on load
    else wait = setTimeout(() => engine.to(target.current, 1.35), 450)
    return () => {
      clearTimeout(wait)
      engine.stop()
    }
  }, [])

  useIsoLayout(() => {
    if (drum.current && spin.current) drum.current.style.transform = turned(spin.current.x - base)
  }, [base])

  const turnTo = useCallback((next, move = false) => {
    const holds = stage.current?.contains(document.activeElement)
    if (holds || move) refocus.current = true
    target.current = next
    setGoal(next)
    if (still()) spin.current.jump(next)
    else spin.current.to(next)
  }, [])

  // to a face by its number, the shorter way round
  const turnToFace = (k) => {
    const n = stops.length
    let d = mod(k - target.current, n)
    if (d > n / 2) d -= n
    if (d) turnTo(target.current + d)
  }

  // focus that was on a card moves to the first card of the face that has come round
  useEffect(() => {
    if (!refocus.current || near !== goal) return
    refocus.current = false
    sides.current.get(goal)?.querySelector('button')?.focus({ preventScroll: true })
  }, [near, goal])

  useEffect(() => {
    const q = window.matchMedia(PHONE)
    const set = () => {
      setNarrow(q.matches)
      if (target.current !== 0) {
        target.current = 0
        setGoal(0)
        spin.current?.jump(0)
      }
    }
    set()
    q.addEventListener('change', set)
    return () => q.removeEventListener('change', set)
  }, [])

  useEffect(() => {
    if (opened) return
    const onKey = (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, select')) return
      e.preventDefault()
      turnTo(target.current + (e.key === 'ArrowRight' ? 1 : -1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [opened, turnTo])

  // ---- turning by hand

  const hand = useRef(null)
  const onDown = (e) => {
    if (e.button || spin.current === null) return
    hand.current = { id: e.pointerId, x: e.clientX, at: null, last: e.clientX, time: e.timeStamp, speed: 0 }
  }
  const onMove = (e) => {
    const h = hand.current
    if (!h || h.id !== e.pointerId) return
    const dx = e.clientX - h.x
    if (h.at === null) {
      if (Math.abs(dx) < 9) return
      h.at = spin.current.x + dx / stage.current.offsetWidth
      stage.current.setPointerCapture(e.pointerId)
      stage.current.dataset.held = ''
    }
    const dt = Math.max(1, e.timeStamp - h.time)
    h.speed = h.speed * 0.6 + ((e.clientX - h.last) / dt) * 0.4
    h.last = e.clientX
    h.time = e.timeStamp
    spin.current.hold(h.at - dx / stage.current.offsetWidth)
  }
  const onUp = () => {
    const h = hand.current
    hand.current = null
    if (!h || h.at === null) return
    delete stage.current.dataset.held
    stage.current.dataset.dragged = ''
    setTimeout(() => stage.current && delete stage.current.dataset.dragged, 0)
    const push = Math.max(-0.5, Math.min(0.5, -h.speed * 0.5))
    turnTo(Math.round(spin.current.x + push))
  }
  const onClickCapture = (e) => {
    if ('dragged' in stage.current.dataset) {
      e.preventDefault()
      e.stopPropagation()
    }
  }

  // ---- taking a card

  const open = useCallback((card, button) => {
    lastButton.current = button
    const r = button.getBoundingClientRect()
    setOpened({ card, from: { left: r.left, top: r.top, width: r.width, height: r.height } })
  }, [])
  const putBack = useCallback(() => setOpened(null), [])
  // the card is in its pocket again, and so is the focus
  useEffect(() => {
    if (opened) return
    lastButton.current?.focus({ preventScroll: true })
    lastButton.current = null
  }, [opened])

  // ---- paint

  const colors = settings?.colors || {}
  const wallColor = HEX.test(colors.wall || '') ? colors.wall : ''
  const style = {}
  for (const k of ['wall', 'wire', 'red', 'sea', 'sun']) if (HEX.test(colors[k] || '')) style[`--${k}`] = colors[k]
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = wallColor || '#e9e2d0'
    return () => {
      document.body.style.background = before
    }
  }, [wallColor])

  const name = useMemo(() => fit(m.sign.name, { width: 1, max: 1, min: 0.075, lines: 2, most: 60 }), [m])
  const here = mod(goal, stops.length)
  const visible = [near - 1, near, near + 1]

  return (
    <div ref={root} className={`${s.root} ${fontVars}`} style={style}>
      <Dots />
      <Shop />
      <noscript>
        <style>{`.${s.scene}{display:none!important}`}</style>
      </noscript>

      <main className={s.scene}>
        <header className={s.sign}>
          <span className={s.post} aria-hidden="true" />
          <div className={s.plank}>
            <h1 dir="auto" style={{ '--fit': Math.min(0.15, name.size * 0.9).toFixed(4) }}>
              {m.sign.name}
            </h1>
            {m.sign.small && <p className={s.trade} data-foreign={isForeign(m.sign.small) || undefined}>{m.sign.small}</p>}
            {m.sign.line && (
              <p className={s.line} dir={isRtl(m.sign.line) ? 'rtl' : undefined}>
                {m.sign.line}
              </p>
            )}
          </div>
        </header>

        <section className={s.rack} aria-label="Postcards">
          <button type="button" className={`${s.arrow} ${s.prev}`} onClick={() => turnTo(goal - 1)} aria-label="Turn the rack back">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M19 6C12 4 6 7 5 14M5 14L2.500 8.500M5 14l5.500-3" />
            </svg>
          </button>
          <div ref={stage} className={s.stage} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onClickCapture={onClickCapture}>
            <i className={s.cast} aria-hidden="true" />
            <div ref={drum} className={s.drum} style={{ transform: turned((spin.current ? spin.current.x : -1) - base) }}>
              <i className={s.spine} aria-hidden="true" />
              <div className={`${s.side} ${s.behind}`} style={{ transform: `rotateY(${(near + 2 - base) * 90}deg) translateZ(calc(var(--side) / 2))` }} aria-hidden="true">
                <ul className={s.pockets}>
                  {stops[0].cards.map((c) => (
                    <li key={c.id} className={s.pocket}>
                      <span className={s.card} />
                    </li>
                  ))}
                </ul>
              </div>
              {visible.map((i) => (
                <Side key={`${narrow}${i}`} i={i} base={base} x={spin.current ? spin.current.x : -1} stop={stops[mod(i, stops.length)]} front={i === goal} open={open} out={opened?.card.id} keep={keep} />
              ))}
            </div>
          </div>
          <button type="button" className={`${s.arrow} ${s.next}`} onClick={() => turnTo(goal + 1)} aria-label="Turn the rack on">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 6C12 4 18 7 19 14M19 14l2.500-5.500M19 14l-5.500-3" />
            </svg>
          </button>
          <div className={s.foot} aria-hidden="true">
            <i />
          </div>
          <p className={s.tag}>
            <span aria-live="polite">
              <b>{stops[here].title}</b>
              <span className={s.count}>
                Face {here + 1} of {stops.length}
              </span>
            </span>
          </p>
        </section>

        <nav className={s.board} aria-label="Faces of the rack">
          <p>On the rack</p>
          <ul>
            {stops.map((f, i) => (
              <li key={i}>
                <button type="button" aria-current={i === here || undefined} onClick={() => turnToFace(i)}>
                  {f.title}
                </button>
              </li>
            ))}
          </ul>
          <small>Pick a card to read the back.</small>
        </nav>
      </main>

      {opened && <Opened card={opened.card} from={opened.from} sender={resume.basics.name} onClosed={putBack} />}

      {/* with scripts off the rack cannot turn, so every card is written out */}
      <noscript>
        <div className={s.plain}>
          <h1>{m.sign.name}</h1>
          {m.sign.small && <p>{m.sign.small}</p>}
          {m.sign.line && <p>{m.sign.line}</p>}
          {m.cards
            .filter((c) => c.kind !== 'spare')
            .map((c) => (
              <section key={c.id}>
                <h2>{c.name}</h2>
                {c.message && <p>{c.message}</p>}
                {c.stamps && <p>{c.stamps.map((p) => p.text).join(', ')}</p>}
                {c.list && <p>{c.list.map((l) => [l.text, l.dates].filter(Boolean).join(', ')).join('; ')}</p>}
                <ul>
                  {c.address.map((a, i) => (
                    <li key={i}>
                      {a.label && `${a.label}: `}
                      {a.href ? <a href={a.href}>{a.text}</a> : a.text}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
        </div>
      </noscript>
    </div>
  )
}
