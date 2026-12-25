import { useEffect, useMemo, useRef, useState } from 'react'
import { bands, cut, RUNOUT } from './model'
import Dial from './Dial'
import s from './deck.module.css'

// All measures are in hundredths of the record's radius, from the middle of the record.
const PIVOT = { x: 113, y: -80 }
const REACH = 141 // from the pivot to the needle
const FAR = Math.hypot(PIVOT.x, PIVOT.y)
const TOWARDS = (Math.atan2(-PIVOT.y, -PIVOT.x) * 180) / Math.PI
export const REST = 87

// The arm's angle when the needle is `r` from the middle, and the way back.
export const angleAt = (r) => TOWARDS - (Math.acos((FAR ** 2 + REACH ** 2 - r ** 2) / (2 * FAR * REACH)) * 180) / Math.PI
const radiusAt = (a) => {
  const t = (a * Math.PI) / 180
  return Math.hypot(PIVOT.x + REACH * Math.cos(t), PIVOT.y + REACH * Math.sin(t))
}

const TURN = 0.12 // degrees a millisecond: twenty turns a minute

// Turns the platter and the record while `on`. Stopping carries on to the next upright position,
// so the label can always be read when the record is still.
function useSpin(parts, root, on) {
  const wheel = useRef({ angle: 0, speed: 0, on: false, frame: 0, seen: true })
  useEffect(() => {
    const w = wheel.current
    w.on = on
    let last = 0
    let target = null
    const draw = () => parts.forEach((p) => p.current && (p.current.style.transform = w.angle ? `rotate(${w.angle}deg)` : ''))
    const tick = (time) => {
      const dt = last ? Math.min(50, time - last) : 16
      last = time
      if (on) {
        w.speed = Math.min(TURN, w.speed + dt * 0.00012)
        w.angle = (w.angle + w.speed * dt) % 360
      } else {
        if (target === null) target = Math.ceil((w.angle + w.speed * 420) / 360) * 360
        const left = target - w.angle
        w.angle += Math.min(left, Math.max(0.05, Math.min(Math.max(w.speed, TURN * 0.8), left * 0.0032)) * dt)
        if (target - w.angle < 0.1) {
          w.angle = 0
          w.speed = 0
          draw()
          w.frame = 0
          return
        }
      }
      draw()
      w.frame = w.seen ? requestAnimationFrame(tick) : 0
    }
    const watch = new IntersectionObserver(([e]) => {
      w.seen = e.isIntersecting
      if (w.seen && !w.frame && (w.on || w.angle)) {
        last = 0
        w.frame = requestAnimationFrame(tick)
      }
    })
    watch.observe(root.current)
    if (on || w.angle) w.frame = requestAnimationFrame(tick)
    return () => {
      watch.disconnect()
      cancelAnimationFrame(w.frame)
      w.frame = 0
    }
  }, [on]) // eslint-disable-line react-hooks/exhaustive-deps
}

const round = (n) => Math.round(n * 100) / 100

function Grooves({ list, lit, catalogue }) {
  return (
    <svg className={s.grooves} viewBox="-100 -100 200 200" aria-hidden="true">
      <circle r="99.4" className={s.wax} />
      <circle r="97.4" className={s.edge} />
      {list.map(({ from, to }, i) => {
        const wide = from - to
        const n = Math.max(3, Math.round(wide / 0.92))
        return (
          <g key={i} data-lit={lit === i + 1 || undefined} className={s.band}>
            <circle r={round((from + to) / 2)} strokeWidth={round(wide)} className={s.ground} />
            {Array.from({ length: n + 1 }, (_, k) => (
              <circle key={k} r={round(from - (wide * k) / n)} className={s.groove} strokeOpacity={round(0.09 + ((k * 7 + i * 3) % 5) * 0.028)} />
            ))}
          </g>
        )
      })}
      <circle r={RUNOUT - 3.4} className={s.edge} />
      <g className={s.dust}>
        <path d="M-61 -52l1.6 1M38 71l-1.2 1.4M-22 79l1 .3M70 -31l.4 1.2M12 -63l1.5 .1" />
        <path d="M-83 12A84 84 0 0 0 -70 46" className={s.scuff} />
      </g>
      <defs>
        <path id="vs-runout" d={`M0 ${RUNOUT - 6.2}A${RUNOUT - 6.2} ${RUNOUT - 6.2} 0 0 1 0 ${-(RUNOUT - 6.2)}`} />
      </defs>
      <text className={s.etched}>
        <textPath href="#vs-runout">{catalogue}</textPath>
      </text>
    </svg>
  )
}

function Arm() {
  return (
    <svg viewBox="-24 -14 170 28" aria-hidden="true">
      <rect x="-23" y="-7.5" width="15" height="15" rx="2.4" className={s.weight} />
      <rect x="-9" y="-1.6" width="9" height="3.2" className={s.tube} />
      <path d="M0 0H72C92 0 96 -11.5 112 -11.5C116 -11.5 119 -10.4 122 -9" className={s.line} />
      <g transform="translate(141 0) rotate(24)">
        <path d="M-22 -3.4H-5L1.6 -2.2V2.2L-5 3.4H-22Z" className={s.shell} />
        <path d="M-17 -3.4V3.4M-13 -3.4V3.4" className={s.slot} />
        <path d="M-4 3.4L-1.5 8" className={s.lift} />
      </g>
    </svg>
  )
}

export default function Deck({ m, disc, side, track, arm, motion, spin, sound, now, onTrack, onFlip, onDisc, onSound, onHold }) {
  const sides = m.discs[disc] || []
  const { tracks, letter } = sides[side] || { tracks: [], letter: 'A' }
  const list = useMemo(() => bands(tracks, now), [tracks, now])
  const root = useRef(null)
  const table = useRef(null)
  const platter = useRef(null)
  const rotor = useRef(null)
  const turner = useRef(null)
  const label = useRef(null)
  const loupe = useRef(null)
  const held = useRef(null)
  const [hover, setHover] = useState(0)
  const [near, setNear] = useState(false) // the label, brought closer
  useSpin([platter, rotor, turner], root, spin)

  useEffect(() => {
    if (near) loupe.current?.focus({ preventScroll: true })
  }, [near])
  const away = () => {
    setNear(false)
    label.current?.focus({ preventScroll: true })
  }

  // where a pointer is, in the record's own measure
  const spot = (e) => {
    const b = table.current.getBoundingClientRect()
    const u = b.width / 236
    return { x: (e.clientX - b.left) / u - 106, y: (e.clientY - b.top) / u - 106 }
  }
  const under = (r) => {
    if (r > 98) return 0
    const i = list.findIndex((b) => r >= b.to - 0.8)
    return i < 0 ? (r > RUNOUT - 4 ? tracks.length : 0) : i + 1
  }
  const bandAt = (e) => {
    const p = spot(e)
    return under(Math.hypot(p.x, p.y))
  }

  // the arm can be taken by hand
  const grab = (e) => {
    if (e.button || !tracks.length) return
    e.currentTarget.setPointerCapture(e.pointerId)
    held.current = { x: e.clientX, y: e.clientY, a: null }
  }
  const carry = (e) => {
    const h = held.current
    if (!h || (h.a === null && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 5)) return
    const p = spot(e)
    h.a = Math.max(REST, Math.min(angleAt(RUNOUT), (Math.atan2(p.y - PIVOT.y, p.x - PIVOT.x) * 180) / Math.PI))
    setHover(under(radiusAt(h.a)))
    onHold(h.a)
  }
  const drop = () => {
    const h = held.current
    held.current = null
    setHover(0)
    if (h && h.a !== null) onTrack(under(radiusAt(h.a)))
  }

  const shown = hover || track
  const now1 = tracks[shown - 1]
  const armStyle = { transform: `rotate(${arm.angle}deg)`, transitionDuration: `${arm.ms}ms`, transitionTimingFunction: arm.even ? 'linear' : undefined }
  const single = sides.length === 1
  const lines = m.contact.slice(0, single ? 1 : 2)

  return (
    <section ref={root} className={s.deck} aria-label="Turntable" dir="ltr" data-motion={motion || undefined}>
      <div ref={table} className={s.table}>
        <div className={s.well} aria-hidden="true">
          <div ref={platter} className={s.platter}>
            <svg viewBox="-105 -105 210 210">
              <circle r="104.4" className={s.rim} />
              <circle r="102.4" className={s.dots} />
              <circle r="99" className={s.felt} />
              <circle r="92" className={s.nap} />
              <circle r="66" className={s.nap} />
              <circle r="40" className={s.nap} />
            </svg>
          </div>
        </div>
        {m.discs.length > 1 && <div className={s.spare} aria-hidden="true" />}
        <div className={s.record}>
          <div
            className={s.hit}
            data-play={tracks.length ? true : undefined}
            onClick={(e) => tracks.length > 0 && onTrack(bandAt(e))}
            onPointerMove={(e) => e.pointerType === 'mouse' && setHover(bandAt(e))}
            onPointerLeave={() => setHover(0)}
          >
            <div ref={rotor} className={s.rotor}>
              <Grooves list={list} lit={shown} catalogue={m.catalogue} />
            </div>
            <div className={s.sheen} />
          </div>
          {/* over the hit area, so that it can be pressed; it turns with the record */}
          <div ref={turner} className={s.labelTurn}>
            <Label m={m} letter={letter} disc={disc} single={single} lines={lines} ref={label} onNear={() => setNear(true)} />
          </div>
          <i className={s.spindle} />
        </div>
        <div className={s.rest} aria-hidden="true" />
        <div className={s.base} aria-hidden="true" />
        <div className={s.shadow} data-raised={arm.raised || undefined} aria-hidden="true">
          <div className={s.arm} style={armStyle}>
            <Arm />
          </div>
        </div>
        <div className={s.boom} data-raised={arm.raised || undefined} aria-hidden="true">
          <div className={s.arm} style={armStyle}>
            <Arm />
            <span className={s.grip} onPointerDown={grab} onPointerMove={carry} onPointerUp={drop} onPointerCancel={drop} />
          </div>
        </div>

        {near && (
          <div
            ref={loupe}
            className={s.loupe}
            data-side={letter}
            role="dialog"
            aria-label="Centre label"
            tabIndex={-1}
            onKeyDown={(e) => {
              if (e.key !== 'Escape') return
              e.stopPropagation()
              away()
            }}
          >
            <div className={s.loupeText}>
              <p className={s.loupeName} dir="auto" data-long={Array.from(m.name).length > 20 || undefined}>{m.name}</p>
              {(m.role || m.place) && <p dir="auto">{m.role || m.place}</p>}
              <ul>
                {m.contact.map(([kind, text, href], i) => (
                  <li key={i}>
                    <a href={href}>
                      <small dir="auto">{kind}</small>
                      <span dir="auto">{text}</span>
                    </a>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={away}>Put it back</button>
            </div>
          </div>
        )}
      </div>

      <div className={s.panel}>
        <div className={s.readout}>
          {now1 ? (
            <>
              <p className={s.small}>Side {letter}, track {shown}</p>
              <p className={s.title} dir="auto">{cut(now1.name)}</p>
              {now1.by && <p className={s.by} dir="auto">{now1.by}</p>}
            </>
          ) : (
            <>
              <p className={s.small}>{tracks.length ? `Side ${letter}, arm up` : m.catalogue}</p>
              {tracks.length > 0 && <p className={s.hint}>Turn the dial, or press the record where you want the needle.</p>}
            </>
          )}
        </div>
        <div className={s.keys}>
          {m.discs.length > 1 && (
            <button type="button" className={s.key} data-key="disc" onClick={() => onDisc(disc ? 0 : 1)}>
              <span>
                <i>Put on</i> disc {disc ? 1 : 2}
              </span>
            </button>
          )}
          {!single && sides.length > 0 && (
            <button type="button" className={s.key} data-key="flip" onClick={onFlip} aria-label={`Flip the record to side ${letter === 'A' ? 'B' : 'A'}`}>
              <span>
                Flip <i>to side</i> {letter === 'A' ? 'B' : 'A'}
              </span>
            </button>
          )}
          {tracks.length > 0 && (
            <button type="button" className={s.key} data-key="sound" aria-pressed={sound} aria-label="Surface crackle" onClick={onSound}>
              <span>
                {m.discs.length < 2 && <i>Crackle </i>}
                <SoundMark on={sound} />
              </span>
            </button>
          )}
        </div>
        {tracks.length > 0 && <Dial names={tracks.map((t) => t.name)} value={track} onTurn={onTrack} side={letter} />}
      </div>
    </section>
  )
}

const SoundMark = ({ on }) => (
  <svg viewBox="0 0 20 16" className={s.mark} aria-hidden="true">
    <path d="M1 5.5H4L8.5 1.5V14.5L4 10.5H1Z" />
    {on ? <path d="M11.5 5Q13.4 8 11.5 11M14.4 2.8Q18 8 14.4 13.2" /> : <path d="M12.5 5.5L17.5 10.5M17.5 5.5L12.5 10.5" />}
  </svg>
)

function Label({ m, letter, disc, single, lines, ref, onNear }) {
  const face = (
    <>
      <span className={s.labelTop}>
        <b dir="auto" data-long={Array.from(m.name).length > 15 || undefined}>{m.name}</b>
      </span>
      <span className={s.labelMid}>
        <span>Side {letter}</span>
        <span>{m.discs.length > 1 ? `Disc ${disc + 1}` : m.catalogue}</span>
      </span>
      <span className={s.labelLow}>
        {single && <span>Single-sided</span>}
        {lines.map(([, text], i) => (
          <span key={i} dir="auto">{text}</span>
        ))}
      </span>
    </>
  )
  if (!m.contact.length)
    return (
      <div className={s.label} data-side={letter}>
        {face}
      </div>
    )
  return (
    <button ref={ref} type="button" className={s.label} data-side={letter} onClick={onNear} aria-label="Read the centre label: how to get in touch">
      {face}
    </button>
  )
}
