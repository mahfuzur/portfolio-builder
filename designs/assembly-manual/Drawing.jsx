// The big drawings: one step of the build, with its moving parts, and the unit when it is done.
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { at, iso, poly, ring, shape, spoke, stroke, turned } from './iso'
import { axes, board, books, carcass, closed, cornersOf, DEPTH, frame, ghost, ghostShapes, ground, HANG, hang, legs, moduleReach, pull } from './unit'
import { Carton, Figure, Shapes, Thing } from './figure'
import { TOOLS } from './things'
import s from './manual.module.css'

const cx = (...names) => names.filter(Boolean).join(' ')

// ---- time. Parts move at one speed and stop dead; then the fitting turns.
const PART = 500
const GAP = 140
const LEAD = 260
const CAM = 700
const QUARTER = 240
const PAUSE = 200

export function partsOf(unit, step) {
  if (step.type === 'base') return Array.from({ length: unit.boards }, (_, k) => ({ board: k }))
  if (step.type === 'extra') return Array.from({ length: step.to - step.from }, (_, k) => ({ accessory: step.from + k }))
  const m = unit.modules[step.module]
  return [{ module: true }, ...(m.books.length ? [{ books: true }] : []), ...m.stand.map((_, k) => ({ stand: k })), ...(m.closed ? [{ closed: true }] : [])]
}
export function timing(count, cam) {
  const turnAt = LEAD + count * (PART + GAP)
  return { turnAt, total: turnAt + (cam ? CAM : 3 * QUARTER + 2 * PAUSE) }
}
const progress = (t, i) => Math.max(0, Math.min(1, (t - LEAD - i * (PART + GAP)) / PART))
const BACK = 1.5 // coming off again is a little quicker
export const undoing = (count) => timing(count).turnAt / BACK

// Runs towards the end while `on`, back to the start when not; `jump` goes there at once.
function useClock({ turnAt, total }, on, jump) {
  const [t, setT] = useState(total) // the page is delivered with every part in place
  const now = useRef(total)
  useEffect(() => {
    const set = (v) => {
      now.current = v
      setT(v)
    }
    if (jump) return set(on ? total : 0)
    let last = 0
    let id = 0
    const tick = (time) => {
      const passed = last ? Math.min(60, time - last) : 0
      last = time
      if (on) set(Math.min(total, now.current + passed))
      else set(Math.max(0, Math.min(now.current, turnAt) - passed * BACK))
      if (on ? now.current < total : now.current > 0) id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [on, jump, total, turnAt])
  return t
}

// ---- pieces drawn once and reused by every step
export const Stock = memo(function Stock({ unit, accessories }) {
  return (
    <svg className={cx(s.art, s.stock)} aria-hidden="true" focusable="false">
      <defs>
        <g id="am-legs">
          <Shapes list={[ground(unit), ...legs(unit)]} />
        </g>
        <g id="am-base">
          <Shapes list={[ground(unit), ...legs(unit), ...Array.from({ length: unit.boards }, (_, k) => board(unit, k)).flat()]} />
        </g>
        {unit.modules.map((m) => (
          <g id={`am-m${m.i}`} key={m.i}>
            <Shapes list={[...carcass(m), ...(m.closed ? closed(m) : books(m))]} />
            {m.stand.map((o) => (
              <g key={o.key} transform={`${at(o.x, o.y, o.z)} scale(${o.scale})`}>
                <Thing kind={o.kind} />
              </g>
            ))}
          </g>
        ))}
        {accessories.map((o, i) => (
          <g id={`am-a${i}`} key={o.key} transform={at(o.x, o.y, o.z)}>
            <Thing kind={o.kind} />
          </g>
        ))}
      </defs>
    </svg>
  )
})

// Column by column from the far side, so that nearer columns hide what is behind them.
function Built({ unit, modules, accessories, spots, moving = -1, renderModule, renderSpot }) {
  const cols = Array.from({ length: unit.cols + 1 }, (_, c) => c)
  return cols.map((c) => (
    <g key={c}>
      {unit.modules.filter((m) => m.col === c && m.i < modules && m.i !== moving).map((m) => (
        <use key={m.i} href={`#am-m${m.i}`} />
      ))}
      {renderModule && unit.modules[moving]?.col === c && renderModule(unit.modules[moving])}
      {spots.map((o, i) => (o.col !== c ? null : i < accessories ? <use key={o.key} href={`#am-a${i}`} /> : renderSpot ? renderSpot(o, i) : null))}
    </g>
  ))
}
const Axes = ({ list }) => <g className={s.axes}><Shapes list={list} /></g>
const Mark = ({ id }) => <circle className={s.mark} data-ring={id} cx={0} cy={-19} r={25} />

const reach = (o) => [iso(o.x, o.y, o.z + 44 + HANG), ...cornersOf(o.x - 14, o.y - 14, o.z, 28, 28, 42)]
export function frameOf(unit, step, accessories) {
  const points = cornersOf(-18, -14, 0, unit.width + 36, DEPTH + 36, 22)
  if (step.type === 'base') points.push(...cornersOf(-4, -4, 13, unit.width + 8, DEPTH + 8, unit.boards * 30 + HANG))
  const upTo = step.type === 'module' ? step.module + 1 : step.type === 'extra' ? unit.modules.length : 0
  unit.modules.slice(0, upTo).forEach((m) => points.push(...cornersOf(m.x, 0, m.z, m.w, DEPTH, m.h)))
  if (step.type === 'module') points.push(...moduleReach(unit.modules[step.module]))
  if (step.type === 'extra') accessories.slice(0, step.to).forEach((o) => points.push(...reach(o)))
  return frame(points)
}

export function StepDrawing({ unit, step, accessories, box, label, on, jump, cam, onPlaced }) {
  const parts = useMemo(() => partsOf(unit, step), [unit, step])
  const times = useMemo(() => timing(parts.length, cam), [parts, cam])
  const t = useClock(times, on, jump)
  const p = (test) => progress(t, parts.findIndex(test))
  const placed = t >= times.turnAt
  useEffect(() => onPlaced(placed), [placed, onPlaced])

  let inner
  if (step.type === 'base') {
    inner = (
      <>
        <use href="#am-legs" />
        <Axes list={axes.board(unit, unit.boards - 1)} />
        {parts.map((_, k) => (
          <g key={k} transform={`translate(0 ${-((1 - progress(t, k)) * (HANG + k * 22))})`}>
            <Shapes list={board(unit, k)} active />
          </g>
        ))}
      </>
    )
  } else if (step.type === 'module') {
    const m = unit.modules[step.module]
    const eBooks = pull(p((q) => q.books))
    const eDoor = pull(p((q) => q.closed))
    inner = (
      <>
        <use href="#am-base" />
        <Built
          unit={unit}
          modules={step.module}
          accessories={0}
          spots={[]}
          moving={step.module}
          renderModule={() => (
            <>
              <Axes list={axes.module(m)} />
              <g transform={`translate(0 ${-hang(p((q) => q.module))})`}>
                <Shapes list={carcass(m)} active />
              </g>
            </>
          )}
        />
        <Axes list={axes.inside(m)} />
        {m.closed && <Shapes list={closed(m, eDoor)} active />}
        {m.books.length > 0 && <Shapes list={books(m, eBooks)} active />}
        {m.stand.map((o, k) => (
          <g key={o.key} transform={`${at(o.x, o.y + pull(p((q) => q.stand === k)), o.z)} scale(${o.scale})`}>
            <Thing kind={o.kind} active />
            <Mark id={o.key} />
          </g>
        ))}
      </>
    )
  } else {
    inner = (
      <>
        <use href="#am-base" />
        <Built
          unit={unit}
          modules={unit.modules.length}
          accessories={step.from}
          spots={accessories.slice(0, step.to)}
          renderSpot={(o, i) => (
            <g key={o.key}>
              <Axes list={axes.spot(o)} />
              <g transform={at(o.x, o.y, o.z + hang(p((q) => q.accessory === i)))}>
                <Thing kind={o.kind} active />
                <Mark id={o.key} />
              </g>
            </g>
          )}
        />
      </>
    )
  }
  return (
    <>
      <svg className={cx(s.art, s.drawing)} viewBox={box.join(' ')} style={{ '--vw': box[2] }} role="img" aria-label={label}>
        {inner}
      </svg>
      <div className={s.detail} aria-hidden="true">
        <Turning cam={cam} t={t - times.turnAt} />
      </div>
    </>
  )
}

// ---- the inset circle: a cam lock that turns half round and clicks, or a screw in three quarter-turns
const arc = (axis, r, from, to, lift = 0) => {
  const c = axis === 'y' ? [0, lift, 0] : [0, 0, lift]
  const pts = Array.from({ length: 15 }, (_, i) => spoke(c, axis, r, from + ((to - from) * i) / 14))
  const dir = Math.sign(to - from)
  const tip = [spoke(c, axis, r, to + 16 * dir), spoke(c, axis, r + 5.5, to - 3 * dir), spoke(c, axis, r - 5.5, to - 3 * dir)]
  return [shape(stroke(pts).d, 'none', 3), shape(poly(tip), 'ink', 0)]
}
const slot = (c, axis, r, deg) => [0, 90].map((a) => shape(stroke([spoke(c, axis, r, a + deg), spoke(c, axis, r, a + deg + 180)]).d, 'none', 3))

function Turning({ cam, t }) {
  let list
  if (cam) {
    const q = Math.max(0, Math.min(1, t / CAM))
    const deg = 90 + 180 * q
    const c = [0, 3, 0]
    list = [
      shape(poly([iso(-90, 0, 33), iso(90, 0, 33), iso(90, 0, -120), iso(-90, 0, -120)]), 'orange', 2),
      shape(poly([iso(-90, 0, 33), iso(90, 0, 33), iso(90, -60, 33), iso(-90, -60, 33)]), 'rust', 2),
      shape(poly(ring([0, 0, 0], 'y', 25)), 'ink', 0),
      ...turned([0, 0, 0], 'y', [[-2, 23, 3, 23]]),
      ...slot(c, 'y', 11, deg + 45),
      shape(poly([spoke(c, 'y', 21, deg), spoke(c, 'y', 14.5, deg + 16), spoke(c, 'y', 14.5, deg - 16)]), 'ink', 0),
      shape(poly([spoke([0, 0, 0], 'y', 28, -90), spoke([0, 0, 0], 'y', 35, -80), spoke([0, 0, 0], 'y', 35, -100)]), 'ink', 0),
      ...arc('y', 33, 130, 228),
      ...(q >= 1 ? [shape('M27 -27L34 -36M33 -18L43 -24M18 -32L21 -43', 'none', 3)] : []),
    ]
  } else {
    const step = QUARTER + PAUSE
    const n = Math.max(0, Math.min(2, Math.floor(t / step)))
    const q = Math.max(0, Math.min(3, n + Math.min(1, Math.max(0, t - n * step) / QUARTER)))
    const up = 27 * (1 - q / 3)
    list = [
      shape(poly([iso(-90, -90), iso(30, -90), iso(30, 90), iso(-90, 90)]), 'orange', 2),
      shape(poly([iso(30, -90), iso(30, 90), iso(30, 90, -90), iso(30, -90, -90)]), 'rust', 2),
      shape(poly(ring([0, 0, 0], 'z', 7.5)), 'ink', 0),
      ...turned([0, 0, 0], 'z', [...(up > 1 ? [[Math.max(0, up - 24), 5, up, 5]] : []), [up, 9, up + 4, 15]]),
      ...slot([0, 0, up + 4], 'z', 8.5, 90 * q + 20),
      ...arc('z', 25, 95, -5, 2),
    ]
  }
  return (
    <svg className={s.art} viewBox="-46 -46 92 92">
      <Shapes list={list} />
    </svg>
  )
}

// ---- the unit when it is done
const far = (unit) => iso(unit.width, 0)[0]
const Whole = ({ unit, accessories, base }) => (
  <>
    {base && <use href="#am-base" />}
    <Built unit={unit} modules={unit.modules.length} accessories={accessories.length} spots={accessories} />
  </>
)
const wholePoints = (unit, accessories) => [
  ...cornersOf(-18, -14, 0, unit.width + 36, DEPTH + 36, 22),
  ...unit.modules.flatMap((m) => cornersOf(m.x, 0, m.z, m.w, DEPTH, m.h)),
  ...accessories.flatMap((o) => cornersOf(o.x - 14, o.y - 14, o.z, 28, 28, 40)),
]

export function CoverDrawing({ unit, accessories, built, label }) {
  const x = built ? far(unit) + 66 : 214
  const y = built ? iso(unit.width, DEPTH)[1] + 4 : 128
  const tall = 1.18
  const points = built ? wholePoints(unit, accessories) : cornersOf(-14, -14, 0, 180, 92, 118)
  const view = frame([...points, [x + 106, y + 14], [x, y - 178 * tall], [x - 50, y - 222 * tall]], 6)
  return (
    <svg className={cx(s.art, s.scene)} viewBox={view.join(' ')} role="img" aria-label={label}>
      <ellipse className={s.floor} cx={x} cy={y - 2} rx={58} ry={15} />
      {built ? <Whole unit={unit} accessories={accessories} base /> : <Carton />}
      <Figure x={x} y={y} scale={tall} arms={[112, -148]} look={-3} front>
        <g transform="translate(57 -160) rotate(118) scale(.95)">
          <Shapes list={TOOLS[0]()} active />
        </g>
      </Figure>
    </svg>
  )
}

export function FinishedDrawing({ unit, steps, accessories, next, digits, label }) {
  const g = ghost(unit)
  const points = [...wholePoints(unit, accessories), ...(next ? cornersOf(g.x, 0, g.z, g.w, DEPTH, g.h) : [])]
  const Tag = ({ x, y, z, n }) => (
    <g transform={at(x, y, z)}>
      <circle className={cx(s.face, s.w1)} r={11.5} />
      <text className={s.tag} y={4.4}>{digits(n)}</text>
    </g>
  )
  const numbers = steps.flatMap((step) => {
    if (step.type === 'base') return [{ n: step.n, x: 6, y: DEPTH + 4, z: 13 + unit.boards * 4 }]
    if (step.type === 'module') {
      const m = unit.modules[step.module]
      return [{ n: step.n, x: m.x + 9, y: DEPTH, z: m.z + m.h - 9 }]
    }
    if (accessories.length > 6) return [] // too close together to number
    return accessories.slice(step.from, step.to).map((o) => ({ n: step.n, x: o.x + 20, y: o.y - 4, z: o.z + 6 }))
  })
  return (
    <svg className={cx(s.art, s.scene)} viewBox={frame(points, 14).join(' ')} role="img" aria-label={label}>
      <Whole unit={unit} accessories={accessories} base />
      {next && <g className={s.ghost}><Shapes list={ghostShapes(g)} /></g>}
      {numbers.map((n, i) => <Tag key={i} {...n} />)}
    </svg>
  )
}
