// The drawing: one set of shapes for the whole page, used again by every cell.
// Units are hundredths of a cell's width, with 0,0 in the middle of the cell.
import s from './honeycomb.module.css'

const SIDE = 100 / Math.sqrt(3)
const corner = (radius, i) => [Math.sin((i * Math.PI) / 3) * radius, -Math.cos((i * Math.PI) / 3) * radius]

// a six-sided outline with softened corners
const hexagon = (points, soft) => {
  const n = points.length
  const toward = (a, b) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [a[0] + ((b[0] - a[0]) * soft) / d, a[1] + ((b[1] - a[1]) * soft) / d].map((v) => v.toFixed(2)).join(' ')
  }
  return points.map((p, i) => `${i ? 'L' : 'M'}${toward(p, points[(i + n - 1) % n])}Q${p.map((v) => v.toFixed(2)).join(' ')} ${toward(p, points[(i + 1) % n])}`).join('') + 'Z'
}

// No bee builds two walls alike: six different openings, their corners moved a little by a fixed sequence.
const wobble = (n) => ((Math.sin(n * 127.1) * 43758.5453) % 1) * 1.9
export const HOLES = 6
const holes = Array.from({ length: HOLES }, (_, k) =>
  hexagon(
    Array.from({ length: 6 }, (_, i) => {
      const [x, y] = corner(SIDE - 9.6, i)
      return [x + wobble(k * 12 + i * 2 + 1), y + wobble(k * 12 + i * 2 + 2)]
    }),
    9
  )
)
const hull = hexagon(Array.from({ length: 6 }, (_, i) => corner(SIDE + 0.9, i)), 2.5)
const stud = hexagon(Array.from({ length: 6 }, (_, i) => corner(4.6, i)), 1)

const stop = (offset, color, opacity) => <stop offset={offset} style={{ stopColor: color, stopOpacity: opacity }} />

export function Shapes() {
  return (
    <svg className={s.shapes} width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <path id="hc-hull" d={hull} />
        <path id="hc-stud" d={stud} />
        {holes.map((d, k) => (
          <path key={k} id={`hc-hole-${k}`} d={d} />
        ))}
        {holes.map((d, k) => (
          <clipPath key={k} id={`hc-clip-${k}`}>
            <path d={d} />
          </clipPath>
        ))}
        {/* honey climbs the walls a little at both sides */}
        <path id="hc-honey" d="M-54-40C-44-40-41-31-28-29C-12-26.500 12-26.500 28-29C41-31 44-40 54-40V64H-54Z" />
        <path id="hc-surface" d="M-54-40C-44-40-41-31-28-29C-12-26.500 12-26.500 28-29C41-31 44-40 54-40" />
        <path id="hc-shine" d="M-34-17C-36.500-6-36.500 5-34.500 14" />
        <linearGradient id="hc-wall" x1="0.2" y1="0" x2="0.7" y2="1">
          {stop(0, 'var(--cap)')}
          {stop(0.35, 'var(--wax)')}
          {stop(1, 'var(--wax-low)')}
        </linearGradient>
        <linearGradient id="hc-floor" x1="0.3" y1="0" x2="0.6" y2="1">
          {stop(0, 'var(--floor-high)')}
          {stop(0.45, 'var(--floor)')}
          {stop(1, 'var(--floor-low)')}
        </linearGradient>
        <linearGradient id="hc-gold" x1="0" y1="0" x2="0" y2="1">
          {stop(0, 'var(--honey-light)')}
          {stop(0.45, 'var(--honey)')}
          {stop(0.68, 'var(--honey)')}
          {stop(1, 'var(--amber)')}
        </linearGradient>
        <radialGradient id="hc-dome" cx="0.42" cy="0.36" r="0.68">
          {stop(0, '#fff', 0.55)}
          {stop(0.55, 'var(--cap)', 0)}
          {stop(1, 'var(--amber)', 0.14)}
        </radialGradient>
        <radialGradient id="hc-press" cx="0.5" cy="0.46" r="0.62">
          {stop(0, 'var(--warm)', 0.5)}
          {stop(0.62, 'var(--warm)', 0.28)}
          {stop(1, 'var(--warm)', 0)}
        </radialGradient>
      </defs>
    </svg>
  )
}

export const Art = ({ children, className = '' }) => (
  <svg className={`${s.art} ${className}`} viewBox="-50 -57.735 100 115.47" aria-hidden="true" focusable="false">
    {children}
  </svg>
)

const Lid = () => (
  <g className={s.lid}>
    <use href="#hc-hull" className={s.capping} />
    <use href="#hc-hull" fill="url(#hc-dome)" />
  </g>
)

// An open cell: wall, darker floor, and the honey that comes up in it.
export function OpenCell({ hole, project }) {
  const shape = `#hc-hole-${hole}`
  return (
    <Art>
      <use href="#hc-hull" fill="url(#hc-wall)" />
      <use href={shape} className={s.rim} />
      <use href={shape} fill="url(#hc-floor)" />
      <use href={shape} className={s.warmth} />
      <g clipPath={`url(#hc-clip-${hole})`}>
        <g className={s.honey}>
          <use href="#hc-honey" fill="url(#hc-gold)" />
          <use href="#hc-surface" className={s.surface} />
          <use href="#hc-shine" className={s.shine} />
        </g>
        <use href={shape} className={s.shade} />
      </g>
      <Lid />
      {project && <use href="#hc-stud" y="-37" className={s.stud} />}
      <use href="#hc-hull" className={s.ring} />
    </Art>
  )
}

// A solid piece of wax with words pressed into it.
export const Pressed = ({ project }) => (
  <Art>
    <use href="#hc-hull" fill="url(#hc-wall)" />
    <use href="#hc-hull" fill="url(#hc-press)" />
    {project && <use href="#hc-stud" y="-30" className={s.stud} />}
  </Art>
)

// A small cell that is sealed: its word is on the lid and there is nothing behind it.
export const Sealed = () => (
  <Art>
    <use href="#hc-hull" fill="url(#hc-wall)" />
    <use href="#hc-hull" className={s.capping} transform="scale(.9)" />
    <use href="#hc-hull" fill="url(#hc-dome)" transform="scale(.9)" />
  </Art>
)

// The cap in the middle: many cells sealed over as one.
export function CapArt({ sites, rows, className }) {
  const w = 5 * 100 + 40
  const h = rows * 86.603 + 28.9 + 40
  const each = (scale, props) => sites.map(([x, r], i) => <use key={i} href="#hc-hull" transform={`translate(${x * 50} ${(r * 86.603).toFixed(2)}) scale(${scale})`} {...props} />)
  return (
    <svg className={`${s.capArt} ${className}`} style={{ '--box-w': w / 100, '--box-h': h / 100 }} viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`} aria-hidden="true" focusable="false">
      <g className={s.capShadow}>{each(1.06)}</g>
      <g className={s.capEdge}>{each(1.09)}</g>
      <g className={s.capRim}>{each(1.055)}</g>
      <g className={s.capHoney}>{each(1)}</g>
      <g className={s.capLid}>
        <g className={s.capping}>{each(1.005)}</g>
        {each(1, { fill: 'url(#hc-dome)' })}
      </g>
    </svg>
  )
}
