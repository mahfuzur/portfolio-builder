// The six figurines, drawn for this design on a 100 by 100 square: closed shapes that take the
// piece's colour, then the lines cut into them. The same drawings serve the board, the trays and
// the legend; the notation on the sheet uses the font's own small figures.
import s from './board.module.css'

const FOOT = 'M25 90 V84 Q25 78 31 78 H69 Q75 78 75 84 V90 Z'
const ball = (x, y, r) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`

const SHAPES = {
  P: {
    body: ['M43 52 C43 64 38 71 32 78 H68 C62 71 57 64 57 52 Z', 'M37 47 H63 Q65 53 60 53 H40 Q35 53 37 47 Z', ball(50, 36, 12), FOOT],
    lines: [],
  },
  R: {
    body: ['M36 78 L39 44 H61 L64 78 Z', 'M29 22 H39 V29 H45.5 V22 H54.5 V29 H61 V22 H71 V37 L63 45 H37 L29 37 Z', FOOT],
    lines: ['M37 45 H63', 'M50 54 V67'],
  },
  N: {
    body: [
      'M34 78 C34 66 45 60 48 49 C42 53 36 55 31 60 C27 64 19 60 19 54 C20 47 26 42 29 35 C31 29 35 25 40 23 L40 12 L50 20 C67 23 76 38 75 57 C75 65 73 72 71 78 Z',
      FOOT,
    ],
    lines: ['M54 29 C64 35 68 47 66 64', 'M25 55 L28 52'],
    dots: [[40, 35, 3]],
  },
  B: {
    body: ['M43 62 C43 69 38 74 33 78 H67 C62 74 57 69 57 62 Z', 'M50 21 C64 31 70 43 64 56 H36 C30 43 36 31 50 21 Z', 'M35 56 H65 Q67 63 62 63 H38 Q33 63 35 56 Z', ball(50, 16, 5.5), FOOT],
    lines: ['M50 33 V48', 'M43 40 H57'],
  },
  Q: {
    body: [
      'M34 78 L31 62 H69 L66 78 Z',
      'M31 62 L20 33 L36 47 L37 26 L50 44 L63 26 L64 47 L80 33 L69 62 Z',
      ball(19, 30, 5),
      ball(37, 22, 5),
      ball(63, 22, 5),
      ball(81, 30, 5),
      FOOT,
    ],
    lines: ['M31 62 H69', 'M33 70 H67'],
  },
  K: {
    body: ['M35 78 L32 64 H68 L65 78 Z', 'M31 64 C16 46 28 29 50 29 C72 29 84 46 69 64 Z', 'M46.5 29 V21 H39 V14 H46.5 V7 H53.5 V14 H61 V21 H53.5 V29 Z', FOOT],
    lines: ['M31 64 H69', 'M50 30 V63', 'M41 63 C33 51 36 39 48 31', 'M59 63 C67 51 64 39 52 31'],
  },
}

// Drawn inside another svg.
export function Figure({ type, side }) {
  const { body, lines, dots = [] } = SHAPES[type]
  return (
    <g className={side === 'w' ? s.white : s.black}>
      {body.map((d, i) => (
        <path key={`h${i}`} d={d} className={s.halo} />
      ))}
      {body.map((d, i) => (
        <path key={i} d={d} className={s.body} />
      ))}
      {lines.map((d, i) => (
        <path key={`l${i}`} d={d} className={s.cut} />
      ))}
      {dots.map(([x, y, r], i) => (
        <circle key={`d${i}`} cx={x} cy={y} r={r} className={s.dot} />
      ))}
    </g>
  )
}

// A figurine standing by itself.
export const Piece = ({ type, side, className }) => (
  <svg viewBox="12 4 76 90" className={className} aria-hidden="true">
    <Figure type={type} side={side} />
  </svg>
)
