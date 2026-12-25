// The looping graphics. Eight simple machines made of plain forms; the seed, taken from the
// showcase's title, sets their counts, angles, speeds and centre. Two tones only: --a and --b.
import s from './art.module.css'

// a small repeatable random source: the same title always draws the same picture
function source(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const range = (n) => Array.from({ length: n }, (_, i) => i)
const r2 = (n) => Math.round(n * 100) / 100
const A = 'var(--a)'
const B = 'var(--b)'
const G = 'var(--g)'

// a field of turning squares, large on the left and small on the right
function squares(rnd) {
  const g = [200, 250][Math.floor(rnd() * 2)]
  const lean = 6 + rnd() * 10
  const flip = rnd() < 0.5 ? 1 : -1
  return range(Math.ceil(2400 / g)).flatMap((c) =>
    range(1000 / g).map((r) => {
      const size = g * (0.92 - 0.7 * Math.min(1, (c * g + r * 60) / 1900))
      const x = c * g + (g - size) / 2
      const y = r * g + (g - size) / 2
      return (
        <g key={`${c}-${r}`} transform={`rotate(${r2((c + r * flip) * lean)} ${c * g + g / 2} ${r * g + g / 2})`}>
          <rect className={s.quarter} x={r2(x)} y={r2(y)} width={r2(size)} height={r2(size)} fill={(c + r * 2) % 5 === 3 ? B : A} />
        </g>
      )
    })
  )
}

// rings that keep growing out of one point
function rings(rnd) {
  const q = 1.26 + rnd() * 0.12
  const cx = 420 + rnd() * 200
  const cy = 300 + rnd() * 260
  const n = Math.ceil(Math.log(2600 / 10) / Math.log(q)) + 1
  const start = n % 2 ? n : n + 1
  return (
    <g className={s.grow} style={{ '--q': r2(q * q * 1000) / 1000, transformOrigin: `${r2(cx)}px ${r2(cy)}px` }}>
      {range(start)
        .reverse()
        .map((i) => (
          <circle key={i} cx={r2(cx)} cy={r2(cy)} r={r2(10 * q ** i)} fill={i % 2 ? A : G} />
        ))}
    </g>
  )
}

// bars sliding past each other
function bars(rnd) {
  const rows = 7 + Math.floor(rnd() * 3)
  const h = 1000 / rows
  return range(rows).map((r) => {
    const a = 180 + rnd() * 420
    const b = 80 + rnd() * 160
    const gap = 60 + rnd() * 120
    const P = a + b + gap * 2
    const tone = r % 3 === 1 ? B : A
    return (
      <g key={r} className={s.slide} style={{ '--p': `${r2(r % 2 ? P : -P)}px`, animationDuration: `${r2(14 + rnd() * 14)}s` }}>
        {range(Math.ceil(2400 / P) + 2).flatMap((i) => [
          <rect key={`a${i}`} x={r2((i - 1) * P)} y={r2(r * h + h * 0.08)} width={r2(a)} height={r2(h * 0.84)} fill={tone} />,
          <rect key={`b${i}`} x={r2((i - 1) * P + a + gap)} y={r2(r * h + h * 0.08)} width={r2(b)} height={r2(h * 0.84)} fill={tone} />,
        ])}
      </g>
    )
  })
}

// quarter discs that turn a step at a time
function quarters(rnd) {
  const g = 250
  return range(10).flatMap((c) =>
    range(4).map((r) => {
      const x = c * g
      const y = r * g
      const turn = Math.floor(rnd() * 4) * 90
      const calm = c > 4 && rnd() < 0.45
      if (calm) return null
      return (
        <g key={`${c}-${r}`} transform={`rotate(${turn} ${x + g / 2} ${y + g / 2})`}>
          <g className={s.step} style={{ animationDelay: `${-r2(((c + r) % 4) * 1.5)}s`, transformOrigin: `${x + g / 2}px ${y + g / 2}px` }}>
            <path d={`M${x} ${y}h${g}a${g} ${g} 0 0 1 ${-g} ${g}z`} fill={rnd() < 0.3 ? B : A} />
          </g>
        </g>
      )
    })
  )
}

// a slow wheel of wedges with a disc on its axle
function wheel(rnd) {
  const n = 7 + Math.floor(rnd() * 5)
  const cx = 480 + rnd() * 160
  const cy = 380 + rnd() * 160
  const R = 2600
  const step = (Math.PI * 2) / n
  const p = (a) => `${r2(cx + Math.cos(a) * R)} ${r2(cy + Math.sin(a) * R)}`
  const hub = 130 + rnd() * 90
  return (
    <>
      <g className={s.wedge} style={{ '--turn': `${r2(360 / n)}deg`, transformOrigin: `${r2(cx)}px ${r2(cy)}px` }}>
        {range(n).map((i) => (
          <path key={i} d={`M${r2(cx)} ${r2(cy)}L${p(i * step)}L${p((i + 0.5) * step)}z`} fill={A} />
        ))}
      </g>
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(hub * 1.7)} fill={B} />
      <circle cx={r2(cx)} cy={r2(cy)} r={r2(hub)} fill={G} />
    </>
  )
}

// broken rings turning at their own speeds
function orbits(rnd) {
  const cx = 440 + rnd() * 140
  const cy = 420 + rnd() * 140
  const hub = <circle key="hub" cx={r2(cx)} cy={r2(cy)} r="62" fill={A} />
  const arcs = range(17).map((i) => {
    const r = 168 + i * 118
    const len = 2 * Math.PI * r
    const parts = i ? 1 + Math.floor(rnd() * 3) : 1
    const on = 0.45 + rnd() * 0.35
    // each ring starts somewhere else, so their gaps never line up
    return (
      <g key={i} transform={`rotate(${r2(rnd() * 360)} ${r2(cx)} ${r2(cy)})`}>
        <circle
          className={s.spin}
          cx={r2(cx)}
          cy={r2(cy)}
          r={r}
          fill="none"
          stroke={i % 3 === 2 ? B : A}
          strokeWidth="74"
          strokeDasharray={`${r2((len / parts) * on)} ${r2((len / parts) * (1 - on))}`}
          style={{ transformOrigin: `${r2(cx)}px ${r2(cy)}px`, animationDuration: `${r2(26 + i * 7 + rnd() * 10)}s`, animationDirection: i % 2 ? 'reverse' : 'normal' }}
        />
      </g>
    )
  })
  return [hub, ...arcs]
}

// thick zigzags on the march
function zigzags(rnd) {
  const P = 260 + Math.floor(rnd() * 3) * 60
  const amp = P * 0.42
  const rows = 5
  return range(rows + 1).map((r) => {
    const y = r * (1000 / rows) - 20
    const pts = range(Math.ceil((2400 / P) * 2) + 6).map((i) => `${r2((i - 3) * (P / 2))},${r2(y + (i % 2 ? amp : 0))}`)
    return <polyline key={r} className={s.slide} style={{ '--p': `${r % 2 ? P : -P}px`, animationDuration: r % 2 ? '9s' : '13s' }} points={pts.join(' ')} fill="none" stroke={r % 2 ? B : A} strokeWidth="84" strokeMiterlimit="8" />
  })
}

// columns rising and falling in a wave, black from above and shade from below
function columns(rnd) {
  const w = [100, 120, 150][Math.floor(rnd() * 3)]
  const beat = 0.35 + rnd() * 0.5
  return range(Math.ceil(2400 / w)).map((i) => {
    const h = 260 + 340 * (0.5 + 0.5 * Math.sin(i * beat)) + rnd() * 120
    return (
      <g key={i}>
        <rect className={s.rise} style={{ animationDelay: `${-r2(i * 0.7)}s`, transformOrigin: '0 1000px' }} x={r2(i * w)} y={r2(h + 40)} width={r2(w * 0.72)} height={r2(960 - h)} fill={B} />
        <rect className={s.fall} style={{ animationDelay: `${-r2(i * 0.7)}s`, transformOrigin: '0 0' }} x={r2(i * w)} y="0" width={r2(w * 0.72)} height={r2(h)} fill={A} />
      </g>
    )
  })
}

const KINDS = [rings, quarters, bars, squares, orbits, columns, wheel, zigzags]

export default function Art({ art, slit }) {
  return (
    <svg className={s.art} viewBox={slit ? '300 0 400 1000' : '0 0 2400 1000'} preserveAspectRatio={slit ? 'xMidYMid slice' : 'xMinYMid slice'} aria-hidden="true" focusable="false">
      {KINDS[art.kind](source(art.seed))}
    </svg>
  )
}
