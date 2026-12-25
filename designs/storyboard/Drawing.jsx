import { memo, useMemo } from 'react'
import { fit, latin, lay } from './letters'
import { hash, pencil } from './pen'
import { arrows, KEY, trace } from './shots'
import s from './storyboard.module.css'

const Ops = ({ list }) => list.map((o, i) => <path key={i} className={s[o.k]} d={o.d} />)

// ---------- pencil lettering ----------
// Three states laid over each other: blue construction, a rough pencil outline, the final line.
// `step` 1 to 3 shows it that far; without it all three are there and CSS brings them in on load.
export function Letters({ text, weight, step, middle, high = 690, wide = 1470, size: given, seed = 3 }) {
  const f = useMemo(() => fit(text, wide, high), [text, wide, high])
  const size = Math.min(given || 1e4, f.size)
  const rows = useMemo(() => lay(f, size, middle), [f, size, middle])
  const guide = useMemo(() => {
    const p = pencil(hash(text) + seed, weight)
    for (const r of rows) {
      const x = Math.min(790, r.half + 70)
      p.line([800 - x, r.y], [800 + x, r.y], { blue: 1 })
      p.line([800 - x, r.y - r.cap], [800 + x, r.y - r.cap], { blue: 1 })
      p.line([800 - x + 40, r.y - r.cap * 0.48], [800 + x - 60, r.y - r.cap * 0.52], { blue: 1, w: 0.7 })
      for (const k of [-1, 1]) p.line([800 + k * r.half + 26, r.y - r.cap - 40], [800 + k * r.half - 14, r.y + 40], { blue: 1 })
    }
    return p.under
  }, [text, rows, weight, seed])
  const own = latin(text) ? undefined : { fontFamily: 'var(--system)', fontWeight: 700 }
  const line = (cls, dx, dy) =>
    rows.map((r, i) => (
      <text key={i} className={s[cls]} x={800 + dx} y={r.y + dy} fontSize={Math.round(size)} textAnchor="middle" style={own} strokeWidth={cls === 'final' ? undefined : weight * 0.55} textLength={r.half * 2 > wide * 1.02 ? wide : undefined} lengthAdjust="spacingAndGlyphs">
        {r.text}
      </text>
    ))
  const show = (n) => (step ? { visibility: step >= n ? 'visible' : 'hidden' } : undefined)
  return (
    <g aria-hidden="true" className={step ? undefined : s.arrive}>
      <g className={s.under} style={show(1)}>
        <Ops list={guide} />
        {line('ghost', -weight * 0.9, weight * 0.5)}
      </g>
      <g style={show(2)}>{line('rough', weight * 0.45, -weight * 0.4)}</g>
      <g style={show(3)}>{line('final', 0, 0)}</g>
    </g>
  )
}

// ---------- one frame's drawing ----------
// On the board it is a key pose with its camera arrows; in the animatic it is the drawing at the moment `t`.
function Drawing({ shot, seed, weight, t, tracing = 0, marks = false, letters, name, look = 'board' }) {
  const at = t ?? KEY[shot] ?? 0.55
  const bare = letters === 1
  const d = useMemo(() => (bare ? null : trace(shot, seed, weight, at, tracing)), [bare, shot, seed, weight, at, tracing])
  const over = useMemo(() => (marks && !bare ? arrows(shot, seed, weight) : null), [marks, bare, shot, seed, weight])
  const step = t === undefined ? undefined : t < 0.18 ? 1 : t < 0.36 ? 2 : 3
  return (
    <svg className={`${s.drawing} ${look === 'film' ? s.film : ''}`} viewBox="0 0 1600 900" aria-hidden="true" focusable="false" style={{ '--side': Math.max(15, weight * 1.5) * 0.95 }}>
      {d && (
        <>
          <Ops list={d.ops} />
          <g className={s.under}>
            <Ops list={d.under} />
          </g>
        </>
      )}
      {over && <Ops list={over} />}
      {bare && <Letters text={name} weight={weight} step={step} seed={tracing} />}
      {letters === 2 && <Letters text="End" weight={weight} step={t === undefined ? 3 : step} middle={250} high={330} seed={tracing} />}
    </svg>
  )
}
export default memo(Drawing)

// the marker ring round the shot the board was left on
export const Ring = memo(function Ring({ seed, wide = 30 }) {
  const d = useMemo(() => {
    const p = pencil(seed + 5, 11)
    const from = -2.2 + (seed % 7) * 0.05
    const pts = Array.from({ length: 60 }, (_, i) => {
      const a = from + (i / 59) * 6.75
      const k = 1 + (i / 59) * 0.03 + Math.sin(i * 0.4 + seed) * 0.007
      // a loop with full corners, since it has a rectangle to go round
      const c = Math.cos(a)
      const q = Math.sin(a)
      const sq = Math.pow(Math.pow(Math.abs(c), 6) + Math.pow(Math.abs(q), 6), -1 / 6)
      return [800 + c * sq * 832 * k, 450 + q * sq * 482 * k]
    })
    p.stroke(pts, { once: 1, w: wide / 11 })
    return p.ops[0]?.d
  }, [seed, wide])
  return (
    <svg className={s.ring} viewBox="0 0 1600 900" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  )
})

// ---------- lead on paper: flat colour with the tooth of the sheet showing through ----------
const DOTS = (() => {
  let a = 9
  const r = () => ((a = (a * 16807) % 2147483647) / 2147483647)
  return (n) => Array.from({ length: n }, () => [Math.round(r() * 47), Math.round(r() * 47), r() > 0.6 ? 2 : 1])
})()
const FEW = DOTS(70)
const MANY = DOTS(420)
const TILES = [
  ['line', 'pencil', FEW, 0.5],
  ['blue', 'construction', FEW, 0.55],
  ['tone', 'pencil', MANY, 0.75],
]
export function Leads() {
  return (
    <svg width="0" height="0" className={s.defs} aria-hidden="true" focusable="false">
      <defs>
        {[['a', 6], ['b', 1.9]].map(([k, by]) =>
          TILES.map(([id, colour, dots, o]) => (
            <pattern key={id + k} id={`sb-${id}-${k}`} width="48" height="48" patternUnits="userSpaceOnUse" patternTransform={`scale(${by})`}>
              <rect width="48" height="48" fill={`var(--${colour})`} />
              <path d={dots.map(([x, y, w]) => `M${x} ${y}h${w}v1h-${w}z`).join('')} fill="var(--sheet)" opacity={o} />
            </pattern>
          ))
        )}
      </defs>
    </svg>
  )
}
