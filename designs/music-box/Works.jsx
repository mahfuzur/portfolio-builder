// The steel and brass: the comb, the slack in the paper, and the crank with its two gears.
// Everything here is drawn once and then moved by index.jsx, which holds the refs.
import { forwardRef, memo } from 'react'
import { gear, lineY } from './layout'
import s from './box.module.css'

export const combWidth = (g) => (g.phone ? 50 : Math.min(112, g.W * 0.0895 + (g.W < 800 ? 20 : 0)))

export const Comb = memo(
  forwardRef(function Comb({ g, rtl }, ref) {
    const w = combWidth(g)
    const teeth = []
    // low notes have long teeth, high notes short ones; the tips stand in one line
    const reach = (n) => w * (0.76 - 0.27 * (n / 39))
    for (let p = 0; p < 20; p++) {
      const y = lineY(g, p)
      let steel = ''
      let shine = ''
      for (const side of [1, -1]) {
        const cy = y + side * g.d * 0.25
        const root = g.d * 0.2
        const tip = g.d * 0.075
        const x = reach(p * 2 + (side < 0 ? 1 : 0)) + 3
        steel += `M0 ${(cy - tip).toFixed(2)}L${x.toFixed(1)} ${(cy - root).toFixed(2)}V${(cy + root).toFixed(2)}L0 ${(cy + tip).toFixed(2)}Z`
        shine += `M0.5 ${(cy - tip + 0.5).toFixed(2)}L${x.toFixed(1)} ${(cy - root + 0.6).toFixed(2)}`
      }
      teeth.push(
        <g key={p}>
          <path d={steel} className={s.toothShade} />
          <g data-tooth={p}>
            <path d={steel} className={s.tooth} />
            <path d={shine} className={s.toothShine} />
          </g>
        </g>,
      )
    }
    const base = (a, b) => {
      const y1 = lineY(g, b) - g.d * 0.5
      const y2 = lineY(g, a) + g.d * 0.5
      return `M${reach(b * 2 + 1).toFixed(1)} ${y1}H${w}V${y2}H${reach(a * 2).toFixed(1)}Z`
    }
    const bases = g.phone ? [base(0, 9), base(10, 19)] : [base(0, 19)]
    const screws = g.phone ? [2, 7, 12, 17] : [2, 7, 12, 17]
    return (
      <svg ref={ref} className={s.comb} width={w} height={g.H} viewBox={`0 0 ${w} ${g.H}`} style={rtl ? { transform: 'scaleX(-1)' } : undefined} aria-hidden="true">
        <defs>
          <linearGradient id="mb-steel" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" className={s.steelLight} />
            <stop offset="0.55" className={s.steelMid} />
            <stop offset="1" className={s.steelDark} />
          </linearGradient>
          <radialGradient id="mb-screw" cx="0.4" cy="0.35" r="0.75">
            <stop offset="0" className={s.brassLight} />
            <stop offset="0.6" className={s.brassMid} />
            <stop offset="1" className={s.brassDark} />
          </radialGradient>
        </defs>
        {teeth}
        {bases.map((d, i) => (
          <g key={i}>
            <path d={d} className={s.combShade} />
            <path d={d} fill="url(#mb-steel)" />
            <path d={d} className={s.combEdge} />
          </g>
        ))}
        {screws.map((p) => {
          const y = lineY(g, p) - g.d * 0.5
          const r = g.phone ? 4 : 6
          return (
            <g key={p} transform={`translate(${w - r - 4} ${y}) rotate(${(p * 53) % 180})`}>
              <circle r={r} fill="url(#mb-screw)" className={s.screwEdge} />
              <path d={`M${-r + 1} 0H${r - 1}`} className={s.slot} />
            </g>
          )
        })}
      </svg>
    )
  }),
)

// ---- the slack: a stretch of paper that stands up in a soft arch until the crank has pulled it flat
export function archPath(w, H, lift, lines) {
  const curve = (y) => `C${w * 0.3} ${y - lift * 1.33} ${w * 0.7} ${y - lift * 1.33} ${w} ${y}`
  return {
    sheet: `M0 0${curve(0)}V${H}C${w * 0.7} ${H - lift * 1.33} ${w * 0.3} ${H - lift * 1.33} 0 ${H}Z`,
    under: `M0 ${H}C${w * 0.3} ${H - lift * 1.33} ${w * 0.7} ${H - lift * 1.33} ${w} ${H}Z`,
    rules: lines.map((y) => `M0 ${y}${curve(y)}`).join(''),
  }
}

export const Slack = memo(
  forwardRef(function Slack({ g, width, lift }, ref) {
    const lines = Array.from({ length: 20 }, (_, p) => lineY(g, p) + 0.5)
    const d = archPath(width, g.H, lift, lines)
    return (
      <svg ref={ref} className={s.slack} width={width} height={g.H} viewBox={`0 0 ${width} ${g.H}`} aria-hidden="true">
        <defs>
          <linearGradient id="mb-arch" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" className={s.archEdge} />
            <stop offset="0.2" className={s.archRise} />
            <stop offset="0.42" className={s.archTop} />
            <stop offset="0.72" className={s.archFall} />
            <stop offset="1" className={s.archEdge} />
          </linearGradient>
        </defs>
        <path data-part="under" d={d.under} className={s.archUnder} />
        <path data-part="sheet" d={d.sheet} className={s.archPaper} />
        <path data-part="sheet" d={d.sheet} fill="url(#mb-arch)" data-shade="" />
        <path data-part="rules" d={d.rules} className={s.archRules} />
      </svg>
    )
  }),
)

const BIG = gear(24, 42, 3.6)
const SMALL = gear(12, 21, 3.6)

function Wheel({ d, r, holes, name }) {
  return (
    <g data-turn={name}>
      <path d={d} className={s.gear} />
      <circle r={r * 0.8} className={s.gearDish} />
      {Array.from({ length: holes }, (_, i) => {
        const a = (i / holes) * Math.PI * 2
        return <circle key={i} cx={Math.cos(a) * r * 0.5} cy={Math.sin(a) * r * 0.5} r={r * 0.17} className={s.gearHole} />
      })}
      <circle r={r * 0.16} className={s.gearHub} />
    </g>
  )
}

export const ARM = 56
// the crank of the wide box: a window in the wood with the gears behind it, and the arm in front
export const Crank = memo(function Crank({ rtl }) {
  const hub = rtl ? 82 : 158
  const big = rtl ? 145 : 95
  return (
    <svg className={s.crankWide} viewBox="0 0 240 144" aria-hidden="true">
      <rect x={rtl ? 46 : 38} y="16" width="156" height="112" rx="56" className={s.bezel} />
      <rect x={rtl ? 52 : 44} y="22" width="144" height="100" rx="50" className={s.pit} />
      <g transform={`translate(${big} 72)`}>
        <Wheel d={BIG} r={42} holes={6} name="big" />
      </g>
      <g transform={`translate(${hub} 72)`}>
        <Wheel d={SMALL} r={21} holes={0} name="small" />
        <g data-turn="shade" className={s.armShade}>
          <path d={`M-11 0L-7 ${-ARM}A7 7 0 0 1 7 ${-ARM}L11 0A11 11 0 0 1 -11 0Z`} />
        </g>
        <g data-turn="arm">
          <path d={`M-12 0C-12 -16 -6.5 -26 -6.5 ${-ARM}A6.5 6.5 0 0 1 6.5 ${-ARM}C6.5 -26 12 -16 12 0A12 12 0 0 1 -12 0Z`} className={s.arm} />
          <path d={`M-7.5 -9C-6 -18 -3.6 -24 -3.4 ${-ARM + 14}`} className={s.armShine} />
        </g>
        <circle r="8.5" className={s.nut} />
        <path d="M-5 -2L5 2" className={s.slot} />
        <g data-turn="knob" transform={`translate(0 ${-ARM})`}>
          <ellipse cx="4" cy="8" rx="17" ry="15.5" className={s.knobShade} />
          <circle r="17" className={s.knob} />
          <circle r="17" fill="url(#mb-knob)" />
          <circle r="4.6" className={s.knobPin} />
        </g>
      </g>
      <defs>
        <radialGradient id="mb-knob" cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#000" stopOpacity="0.45" />
        </radialGradient>
      </defs>
    </svg>
  )
})

const KNURL = Array.from({ length: 48 }, (_, i) => {
  const a = (i / 48) * Math.PI * 2
  return `M${(Math.cos(a) * 27).toFixed(1)} ${(Math.sin(a) * 27).toFixed(1)}L${(Math.cos(a) * 32).toFixed(1)} ${(Math.sin(a) * 32).toFixed(1)}`
}).join('')
const UNDER = gear(30, 36, 2.6)
const PINION = gear(12, 14.4, 2.6)

// on a phone: a wheel for the thumb, 64 pixels across, on the shaft of the first gear
export const Thumb = memo(function Thumb({ rtl }) {
  const x = rtl ? 42 : 54
  // the pinion sits up and to the side, on the line between the two axles
  const a = rtl ? -Math.PI * 0.27 : -Math.PI * 0.73
  return (
    <svg className={s.crankThumb} viewBox="0 0 96 96" width="96" height="96" aria-hidden="true">
      <g transform={`translate(${x + Math.cos(a) * 50.4} ${52 + Math.sin(a) * 50.4})`}>
        <Wheel d={PINION} r={14.4} holes={0} name="pinion" />
      </g>
      <g transform={`translate(${x} 52)`}>
        <g data-turn="arm">
          <path d={UNDER} className={s.gear} />
        </g>
        <circle r="33" cy="2" className={s.thumbShade} />
        <circle r="32" className={s.thumb} />
        <g data-turn="arm">
          <path d={KNURL} className={s.knurl} />
          <circle r="26" className={s.thumbFace} />
          <circle cy="-16" r="7" className={s.dimple} />
          <path d="M0 8V20M-7 11L-10 19M7 11L10 19" className={s.knurl} />
        </g>
        <circle r="5" className={s.nut} />
      </g>
    </svg>
  )
})
