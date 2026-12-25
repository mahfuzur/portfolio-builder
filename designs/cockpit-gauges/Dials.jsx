// The instruments, drawn in SVG. Each face is 200 units across with the hub at the middle.
import { useEffect, useLayoutEffect, useRef } from 'react'
import { FULL, REST } from './needles'
import s from './cockpit.module.css'

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect
const r2 = (n) => Math.round(n * 100) / 100
const polar = (deg, r) => [r2(Math.sin((deg * Math.PI) / 180) * r), r2(-Math.cos((deg * Math.PI) / 180) * r)]
const ray = (deg, a, b) => {
  const [x1, y1] = polar(deg, a)
  const [x2, y2] = polar(deg, b)
  return { x1, y1, x2, y2 }
}
export function arcPath(from, to, r) {
  const [x1, y1] = polar(from, r)
  const [x2, y2] = polar(to, r)
  return `M${x1} ${y1}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`
}

/* ---- paints shared by every drawing on the panel */
export const Paints = () => (
  <svg className={s.paints} width="0" height="0" aria-hidden="true">
    <defs>
      <linearGradient id="cg-rim" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#63686c" />
        <stop offset="0.3" stopColor="#33373a" />
        <stop offset="0.75" stopColor="#17191a" />
        <stop offset="1" stopColor="#3a3e41" />
      </linearGradient>
      <linearGradient id="cg-lip" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#060707" />
        <stop offset="0.6" stopColor="#141617" />
        <stop offset="1" stopColor="#53585b" />
      </linearGradient>
      <linearGradient id="cg-screw" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0" stopColor="#a9adab" />
        <stop offset="0.5" stopColor="#6d7173" />
        <stop offset="1" stopColor="#3b3f41" />
      </linearGradient>
      <linearGradient id="cg-blank" x1="0.25" y1="0" x2="0.75" y2="1">
        <stop offset="0" stopColor="#44494c" />
        <stop offset="1" stopColor="#2a2e30" />
      </linearGradient>
      <radialGradient id="cg-shade" cx="0.5" cy="0.54" r="0.5">
        <stop offset="0.72" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.75" />
      </radialGradient>
      <radialGradient id="cg-edge">
        <stop offset="0.93" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.7" />
      </radialGradient>
      <radialGradient id="cg-lamp" cx="0.5" cy="0.04" r="0.95">
        <stop offset="0" stopColor="#ffe9c4" stopOpacity="0.34" />
        <stop offset="0.4" stopColor="#ffdca6" stopOpacity="0.12" />
        <stop offset="1" stopColor="#ffdca6" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="cg-glass" x1="0" y1="0" x2="0.7" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.26" />
        <stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <radialGradient id="cg-hub" cx="0.38" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#565b5e" />
        <stop offset="1" stopColor="#0b0c0c" />
      </radialGradient>
      <linearGradient id="cg-bat" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#6d7274" />
        <stop offset="0.35" stopColor="#f3f3ee" />
        <stop offset="1" stopColor="#5b6062" />
      </linearGradient>
      <pattern id="cg-stripe" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="8" height="8" fill="#d8d5ca" />
        <rect width="4" height="8" fill="#6f726f" />
      </pattern>
    </defs>
  </svg>
)

export const Screw = ({ x = 0, y = 0, r = 5, turn = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <circle r={r + 0.9} fill="#0a0b0b" opacity="0.7" />
    <circle r={r} fill="url(#cg-screw)" />
    <rect x={-r} y={-r * 0.17} width={r * 2} height={r * 0.34} fill="#15171a" />
  </g>
)
const TURNS = [24, 118, 71, 160]

// The metal round every instrument. `R` is its outer radius, `inner` where the glass begins.
export function Bezel({ R = 99, inner = 83, seed = 0 }) {
  const mid = (R + inner) / 2 + 0.6
  return (
    <>
      <circle r={R} fill="url(#cg-rim)" />
      <circle r={R - 1.2} fill="none" stroke="#fff" strokeOpacity="0.08" strokeWidth="0.8" />
      <circle r={inner + 2} fill="url(#cg-lip)" />
      <circle r={inner} className={s.face} />
      {[45, 135, 225, 315].map((a, i) => {
        const [x, y] = polar(a, mid)
        return <Screw key={a} x={x} y={y} r={(R - inner) * 0.29} turn={TURNS[(i + seed) % 4] + seed * 13} />
      })}
    </>
  )
}
// Lamp, shade and glass, laid over the face
export const Glass = ({ r = 83, clear }) => (
  <g className={s.glass}>
    <circle r={r} fill={clear ? 'url(#cg-edge)' : 'url(#cg-shade)'} />
    <path d={`M${polar(-72, r - 5)}A${r - 5} ${r - 5} 0 0 1 ${polar(28, r - 5)}A${r * 1.35} ${r * 1.35} 0 0 0 ${polar(-72, r - 5)}Z`} fill="url(#cg-glass)" />
  </g>
)

/* ---- needles */

// Draws `children` twice, once as a shadow, and lets the engine turn both.
export function Hand({ engine, id, angle, spring, from = REST, className, children }) {
  const a = useRef(null)
  const b = useRef(null)
  useIso(() => engine.join(id, [a.current, b.current], { spring, from }), [engine, id, spring, from])
  useEffect(() => engine.to(id, angle), [engine, id, angle])
  return (
    <g className={className}>
      <g transform="translate(1.6 3.2)" className={s.shadow}>
        <g ref={a} transform={`rotate(${from})`}>
          {children}
        </g>
      </g>
      <g ref={b} transform={`rotate(${from})`}>
        {children}
      </g>
    </g>
  )
}
const Pointer = ({ tip = 66, w = 3.4 }) => <path className={s.needle} d={`M0 ${-tip}L${w} ${-tip + 13}L${w * 0.75} 17H${-w * 0.75}L${-w} ${-tip + 13}Z`} />
const Hollow = ({ tip = 72 }) => <path className={s.second} d={`M0 ${-tip}L8.5 ${-tip + 15}L5 -13V20H-5V-13L-8.5 ${-tip + 15}Z`} />
const Hub = ({ r = 8.5 }) => (
  <g>
    <circle r={r} fill="url(#cg-hub)" />
    <circle r={r * 0.36} fill="#050606" />
  </g>
)

/* ---- drum counter: a digit to a drum, each clicking round after the one to its right */
const CW = 11.5
const CH = 17
export function Drum({ value, digits, x, y }) {
  const text = String(value || '').slice(-digits).padStart(digits, value ? '0' : ' ')
  return (
    <g transform={`translate(${r2(x - (digits * (CW + 1)) / 2)} ${y - CH / 2})`} className={s.drum}>
      <rect x="-2" y="-2" width={digits * (CW + 1) + 3} height={CH + 4} rx="1.5" className={s.drumBox} />
      {[...text].map((c, i) => {
        const d = c === ' ' ? 0 : Number(c) + 1
        return (
          <svg key={i} x={i * (CW + 1)} y="0" width={CW} height={CH} viewBox={`0 0 ${CW} ${CH}`} overflow="hidden">
            <rect width={CW} height={CH} fill="#1d1f20" />
            <g className={s.roll} style={{ transform: `translateY(${-d * CH}px)`, transitionDelay: `${(digits - 1 - i) * 80}ms` }}>
              {[' ', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n, k) => (
                <text key={k} x={CW / 2} y={k * CH + 13.4} textAnchor="middle">
                  {n}
                </text>
              ))}
            </g>
            <rect width={CW} height={CH} fill="url(#cg-shade)" opacity="0.5" />
          </svg>
        )
      })}
    </g>
  )
}

// The small flag that drops over an instrument with nothing to report
export function Flag({ down, y = 32, w = 74, text = 'No dates' }) {
  return (
    <svg x="-60" y={y - 13} width="120" height="26" viewBox="-60 -13 120 26" overflow="hidden">
      <g className={s.flag} data-down={down || undefined}>
        <rect x={-w / 2} y="-11.5" width={w} height="23" fill="url(#cg-stripe)" />
        {text && (
          <>
            <rect x={-w / 2 + 5} y="-8" width={w - 10} height="16" className={s.flagPlate} />
            <text y="4.4" textAnchor="middle" className={s.flagText}>
              {text}
            </text>
          </>
        )}
      </g>
    </svg>
  )
}

/* ---- the faces */

const Name = ({ children, y = 65 }) => (
  <text y={y} textAnchor="middle" className={s.faceName}>
    {children}
  </text>
)
const Marks = ({ marks, r = 82, long = 9, short = 5, at = 50 }) =>
  marks.map((m, i) => {
    const [x, y] = polar(m.at, at)
    return (
      <g key={i}>
        <line {...ray(m.at, r - (m.text ? long : short), r)} className={m.text ? s.major : s.minor} />
        {m.text && (
          <text x={x} y={y + 4.8} textAnchor="middle" className={s.figure}>
            {m.text}
          </text>
        )}
      </g>
    )
  })

export function LogFace({ engine, log, sel, other, awake, paired }) {
  const it = log.items[sel]
  const thick = log.lanes > 1 ? 4.6 : 8
  return (
    <>
      <g className={s.marks}>
        <Marks marks={log.marks} at={log.lanes > 1 ? 48 : 51} />
        {log.arcs.map((a) => (
          <path key={a.id} d={arcPath(a.from + 1, Math.max(a.from + 3, a.to - 1), (log.lanes > 1 ? 70 : 68) - a.lane * 5.6)} strokeWidth={thick} className={s.job} data-on={a.id === sel || undefined} data-tied={a.id === other || undefined} />
        ))}
        {log.undated.slice(0, 7).map((id, i, all) => {
          const [x, y] = polar(180 + ((all.length - 1) / 2 - i) * 9, 73)
          return <circle key={id} cx={x} cy={y} r="2.6" className={s.dot} data-on={id === sel || undefined} />
        })}
        <Name>LOG</Name>
        <Drum value={log.counts ? sel + 1 : (it.start || '').slice(0, 4)} digits={log.counts ? 2 : 4} x={0} y={33} />
        <Flag down={!log.counts && !it.arc} y={33} />
      </g>
      <Hand engine={engine} id="log-second" angle={paired ? log.items[other].angle : REST} className={paired ? s.secondHand : s.noHand}>
        <Hollow />
      </Hand>
      <Hand engine={engine} id="log" angle={awake ? it.angle : REST}>
        <Pointer tip={62} />
      </Hand>
      <Hub />
    </>
  )
}

export function TimeFace({ engine, time, job, awake }) {
  const len = job.length
  return (
    <>
      <g className={s.marks}>
        <Marks marks={time.marks} at={57} long={11} />
        <path d={arcPath(REST, FULL, 82.2)} className={s.hair} />
        {len && job.timeAngle > REST + 2 && <path d={arcPath(REST, job.timeAngle, 77)} strokeWidth="4" className={s.run} />}
        <Name y={67}>TIME</Name>
        <g data-gone={!len || undefined} className={s.fade}>
          <Drum value={len ? String(len.years).padStart(2, '0') : ''} digits={2} x={len && len.months === null ? 0 : -18} y={30} />
          {(!len || len.months !== null) && <Drum value={len ? String(len.months).padStart(2, '0') : ''} digits={2} x={18} y={30} />}
          <text x={len && len.months === null ? 0 : -18} y="50" textAnchor="middle" className={s.unit}>
            YEARS
          </text>
          {(!len || len.months !== null) && (
            <text x="18" y="50" textAnchor="middle" className={s.unit}>
              MTHS
            </text>
          )}
        </g>
        <Flag down={!len} y={30} />
      </g>
      <Hand engine={engine} id="time" angle={awake ? job.timeAngle : REST}>
        <Pointer tip={68} w={2.8} />
      </Hand>
      <Hub />
    </>
  )
}

export function RoutesFace({ engine, routes, sel, awake }) {
  const it = routes.items[sel]
  const n = Math.min(20, routes.items.length)
  return (
    <>
      <g className={s.marks}>
        {routes.items.map((r) => {
          const on = r.id === sel
          const a = r.inner ? 60 : 70
          const [x, y] = polar(r.angle, 55)
          const figure = !r.inner && (n <= 12 || (r.id + 1) % 5 === 0 || r.id === 0) && routes.items.length <= 20
          return (
            <g key={r.id}>
              <line {...ray(r.angle, a, r.inner ? 67 : 81)} className={s.tick} data-on={on || undefined} />
              {figure && (
                <text x={x} y={y + 4.8} textAnchor="middle" className={s.figure}>
                  {r.id + 1}
                </text>
              )}
            </g>
          )
        })}
        {routes.items.length > 1 && <path d={arcPath(REST, FULL, 82)} className={s.hair} />}
        <Name>ROUTES</Name>
        <Drum value={String(sel + 1).padStart(2, '0')} digits={2} x={-18} y={30} />
        <Drum value={String(routes.total).padStart(2, '0')} digits={2} x={18} y={30} />
        <text x="-18" y="51" textAnchor="middle" className={s.unit}>
          NO.
        </text>
        <text x="18" y="51" textAnchor="middle" className={s.unit}>
          OF
        </text>
      </g>
      <Hand engine={engine} id="routes" angle={awake ? it.angle : REST}>
        <Pointer tip={it.inner ? 58 : 67} />
      </Hand>
      <Hub />
    </>
  )
}

// Where up to six small gauges stand inside the bezel: [x, y] of each, and their radius
export const BANK = 6
export const cluster = (n) => {
  if (n === 1) return { r: 66, at: [[0, 0]] }
  if (n === 2) return { r: 39, at: [[-40.5, 0], [40.5, 0]] }
  if (n === 3) return { r: 37, at: [[-39, -21], [39, -21], [0, 44]] }
  if (n === 4) return { r: 33.5, at: [[-35, -35], [35, -35], [-35, 35], [35, 35]] }
  return { r: 27, at: [0, 1, 2, 3, 4, 5].map((i) => polar(-60 + i * (n === 5 ? 72 : 60) + (n === 5 ? 60 : 0), n === 5 ? 50 : 54)) }
}
export function SystemsFace({ engine, systems, sel, awake }) {
  const bank = Math.floor(sel / BANK)
  const items = systems.items.slice(bank * BANK, bank * BANK + BANK)
  const { r, at } = cluster(items.length)
  const k = r / 40
  return items.map((g, i) => (
    <g key={i} transform={`translate(${at[i][0]} ${at[i][1]})`}>
      <g className={s.marks}>
        <circle r={r} className={s.small} data-on={g.id === sel || undefined} />
        <path d={arcPath(REST, FULL, r - 4 * k)} className={s.hair} />
        {Array.from({ length: 7 }, (_, t) => (
          <line key={t} {...ray(REST + (t * (FULL - REST)) / 6, r - 10 * k, r - 4 * k)} className={s.minor} />
        ))}
        {g.angle > REST + 3 && <path d={arcPath(REST, g.angle, r - 7 * k)} strokeWidth={3.2 * k} className={s.run} data-dim={g.id !== sel || undefined} />}
        <text y={r * 0.8} textAnchor="middle" className={s.gaugeFigure}>
          {g.figure || '-'}
        </text>
      </g>
      <Hand engine={engine} id={`systems-${i}`} angle={awake ? g.angle : REST}>
        <path className={s.needle} d={`M0 ${-(r - 7 * k)}L${2.3 * k} ${9 * k}H${-2.3 * k}Z`} />
      </Hand>
      <Hub r={5 * k + 0.6} />
    </g>
  ))
}

export function TrainingFace({ engine, training, sel, awake }) {
  const it = training.items[sel]
  return (
    <>
      <g className={s.marks}>
        <circle r="74" className={s.track} />
        {training.items.map((e) => {
          const [x, y] = polar(e.angle, 74)
          return <rect key={e.id} x="-5" y="-5" width="10" height="10" transform={`translate(${x} ${y}) rotate(${e.angle + 45})`} className={s.course} data-on={e.id === sel || undefined} />
        })}
        <Name>TRAINING</Name>
        <Drum value={it.year} digits={4} x={0} y={33} />
        <Flag down={!it.year} y={33} />
      </g>
      <Hand engine={engine} id="training" angle={awake ? it.angle : REST}>
        <Pointer tip={62} />
      </Hand>
      <Hub />
    </>
  )
}

export function RadioFace({ engine, radio, sel, awake }) {
  const it = radio.items[sel]
  return (
    <>
      <g className={s.marks}>
        <path d={arcPath(REST, FULL, 80)} className={s.hair} />
        {[24, 34, 44].map((r) => (
          <path key={r} d={arcPath(-38, 38, r)} className={s.wave} />
        ))}
        {radio.items.map((l) => (
          <g key={l.id}>
            <line {...ray(l.angle, 66, 80)} className={s.tick} data-on={l.id === sel || undefined} />
          </g>
        ))}
        <Name>RADIO</Name>
        <text y="43" textAnchor="middle" className={s.figure}>
          {`${sel + 1} of ${radio.items.length}`}
        </text>
      </g>
      <Hand engine={engine} id="radio" angle={awake ? it.angle : REST}>
        <Pointer tip={64} w={3} />
      </Hand>
      <Hub />
    </>
  )
}

/* ---- the compass: the card turns, the orange mark at the top stays */
export function Compass({ engine, heads, sel }) {
  const R = 185
  return (
    <svg viewBox="-187 -187 374 374" className={s.art} aria-hidden="true">
      <Bezel R={R} inner={168} seed={2} />
      <Card engine={engine} turn={heads.length ? -heads[sel].angle : 0}>
        <circle r="167" className={s.cardRing} />
        {Array.from({ length: 72 }, (_, i) => (
          <line key={i} {...ray(i * 5, i % 6 ? 160 : 156, 166)} className={i % 6 ? s.minor : s.major} />
        ))}
        {heads.map((h) => (
          <g key={h.key} transform={`rotate(${h.angle})`} className={s.head} data-on={h.id === sel || undefined}>
            <text y="-139" textAnchor="middle">
              {h.mark}
            </text>
          </g>
        ))}
        <circle r="131" className={s.cardEdge} />
      </Card>
      <g>
        <path d="M0 -153L8 -170H-8Z" className={s.lubber} />
      </g>
      <circle r="168" fill="url(#cg-lamp)" />
      <Glass r={168} clear />
    </svg>
  )
}
function Card({ engine, turn, children }) {
  const a = useRef(null)
  const goal = useRef(0) // keeps counting past 360, so the card always takes the shorter way round
  useIso(() => engine.join('compass', [a.current], { spring: 12, from: 0 }), [engine])
  useEffect(() => {
    goal.current += ((((turn - goal.current) % 360) + 540) % 360) - 180
    engine.to('compass', goal.current)
  }, [engine, turn])
  return (
    <g ref={a} transform="rotate(0)">
      {children}
    </g>
  )
}

/* ---- metal that covers a hole with no instrument in it */
export const Blank = ({ seed }) => (
  <svg viewBox="-100 -100 200 200" className={s.art} aria-hidden="true">
    <circle r="93" fill="#101213" opacity="0.6" />
    <circle r="91.5" fill="url(#cg-blank)" />
    <circle r="90.6" fill="none" stroke="#fff" strokeOpacity="0.12" strokeWidth="0.9" />
    <circle r="62" fill="none" stroke="#000" strokeOpacity="0.28" strokeWidth="1.4" />
    <circle r="60.8" fill="none" stroke="#fff" strokeOpacity="0.07" strokeWidth="1" />
    {[45, 135, 225, 315].map((a, i) => {
      const [x, y] = polar(a, 77)
      return <Screw key={a} x={x} y={y} r={5} turn={TURNS[(i + seed) % 4] + seed * 29} />
    })}
  </svg>
)

/* ---- a toggle under its bent wire guard */
export const Toggle = () => (
  <svg viewBox="0 0 84 74" className={s.toggle} aria-hidden="true">
    <circle cx="42" cy="42" r="15" fill="#0b0c0d" opacity="0.55" />
    <path d="M42 28.6L53.6 35.3V48.7L42 55.4L30.4 48.7V35.3Z" fill="url(#cg-screw)" />
    <circle cx="42" cy="42" r="7.4" fill="#111314" />
    <g className={s.lever}>
      <path d="M38.6 42L36.6 14.5a5.4 5.4 0 0 1 10.8 0L45.4 42Z" fill="url(#cg-bat)" />
    </g>
    <path d="M12 69V26C12 9 24 4.500 42 4.500S72 9 72 26V69" className={s.wireShade} />
    <path d="M12 66V24C12 7 24 3 42 3S72 7 72 24V66" className={s.wire} />
  </svg>
)
