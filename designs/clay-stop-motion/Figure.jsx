// The figure: one tall lump of clay with a hollow pressed into its crown, two thin coils wound round its belly,
// rolled arms and legs, and two dots. It has no mouth, no brows and no more face than that.
// Its own units: the feet stand at 0,0 and the crown is about 205 above them.
import { Lump, Thumb, coil } from './Clay'

const BODY = 'M-60-62C-64-26 64-26 61-63C58-96 39-112 38-142C38-164 40-178 32-191C26-202 13-203 7-195C4-190-3-190-6-195C-13-204-27-202-33-190C-40-177-38-162-38-142C-39-111-58-95-60-62Z'

const ARM = 96

// the elbow sags outward and down by whatever length the hand does not use
function arm([sx, sy], [hx, hy], side) {
  const d = Math.hypot(hx - sx, hy - sy)
  const slack = d < ARM ? Math.sqrt(ARM * ARM - d * d) * 0.55 : 0
  const up = hy < sy - 30
  return [(sx + hx) / 2 + side * slack * (up ? 0.9 : 0.75), (sy + hy) / 2 + slack * (up ? 0.35 : 0.5)]
}

function Arm({ side, hand, from = [side * 40, -116] }) {
  return (
    <Lump kind="s">
      <path d={coil(from, arm(from, hand, side), hand, 12.5, 9.5)} fill="var(--fig)" />
      <ellipse cx={hand[0]} cy={hand[1]} rx="14.5" ry="13.5" fill="var(--mitt)" />
      <ellipse cx={hand[0] - side * 9} cy={hand[1] - 10} rx="6" ry="7.5" fill="var(--mitt)" />
    </Lump>
  )
}

const Leg = ({ side, foot }) => (
  <Lump kind="s">
    <path d={coil([side * 24, -52], [side * 26 + foot[0] * 0.3, -28 + foot[1] * 0.5], [side * 26 + foot[0], -12 + foot[1]], 14, 11)} fill="var(--fig)" />
    <path
      d={`M${side * 26 + foot[0] - 21} ${foot[1] - 4}c0-13 12-18 24-17c12 1 22 7 22 14c0 8-8 9-22 9s-24 1-24-6Z`}
      fill="var(--mitt)"
    />
  </Lump>
)

// Under a thumb the whole figure is one patty: the coils are pushed apart to its two ends, the hands and feet stick out at the sides,
// and the two dots look straight up.
const Patty = ({ held }) => (
  <>
    <Lump kind="s">
      <ellipse cx="-92" cy="-20" rx="19" ry="12" fill="var(--mitt)" />
      <ellipse cx="94" cy="-22" rx="19" ry="12" fill="var(--mitt)" />
      <ellipse cx="-40" cy="-4" rx="27" ry="11" fill="var(--mitt)" />
      <ellipse cx="42" cy="-4" rx="27" ry="11" fill="var(--mitt)" />
    </Lump>
    <Lump kind="m">
      <path d="M-98-30C-102-54-62-66-34-64C-22-70 18-72 34-65C66-68 102-54 98-30C96-8 44-4 0-4S-96-8-98-30Z" fill="var(--fig)" />
    </Lump>
    <Lump kind="s">
      <path d={coil([-79, -53], [-90, -32], [-78, -12], 5, 5)} fill="var(--white)" />
      <path d={coil([-64, -58], [-74, -32], [-62, -8], 6, 6)} fill="var(--coil)" />
      <path d={coil([79, -53], [90, -32], [78, -12], 5, 5)} fill="var(--white)" />
      <path d={coil([64, -58], [74, -32], [62, -8], 6, 6)} fill="var(--coil)" />
    </Lump>
    <Thumb x={2} y={-39} r={33} turn={84} />
    <g fill="#2b2320">
      <ellipse cx="-44" cy="-50" rx="6.5" ry="5" />
      <ellipse cx="46" cy="-51" rx="6.5" ry="5" />
    </g>
    {held && <g transform="translate(0 6) scale(1.12 0.34)">{held}</g>}
  </>
)

/*
 * at       where the feet stand, in the set's units
 * s        size
 * lean     degrees, about the feet
 * sx, sy   squash, about the feet
 * look     -1 to 1: which way the dots have slid
 * left, right   the hands, in the figure's own units
 * footL, footR  how far each foot is from its place
 * held     what is in the hands: drawn over the body and under the arms
 */
export default function Figure({ at, s = 1, lean = 0, sx = 1, sy = 1, look = 0, nod = 0, left = [-66, -62], right = [66, -62], footL = [0, 0], footR = [0, 0], held, pressed, prints = 0 }) {
  return (
    <g transform={`translate(${at[0]} ${at[1]}) scale(${s})`}>
      <ellipse cx="8" cy="0" rx={74 * Math.max(1, sx)} ry="11" fill="#3a1f12" opacity="0.34" filter="url(#csm-blur)" />
      {pressed?.thumb ? (
        <Patty held={held} />
      ) : (
        <g transform={`rotate(${lean}) scale(${sx} ${sy})`}>
          <Leg side={-1} foot={footL} />
          <Leg side={1} foot={footR} />
          <Lump kind="m">
            <path d={BODY} fill="var(--fig)" />
            <g transform={`translate(${[0, 2, -2][prints]} ${[0, -2, 1][prints]})`}>
              <Thumb x={-14} y={-112} r={15} turn={-32} />
              <Thumb x={3} y={-186} r={13} turn={84} o={0.9} />
            </g>
          </Lump>
          <Lump kind="s">
            <path d={coil([-51, -92], [0, -70], [51, -94], 5.5, 5.5)} fill="var(--white)" />
            <path d={coil([-58, -74], [0, -48], [59, -76], 6.5, 6.5)} fill="var(--coil)" />
          </Lump>
          <g transform={`translate(${look * 15} ${nod})`} fill="#2b2320">
            <circle cx="-15" cy="-152" r="6.2" />
            <circle cx="16" cy="-153" r="6.2" />
            <circle cx="-17" cy="-154.500" r="1.700" fill="#fff" fillOpacity="0.7" />
            <circle cx="14" cy="-155.500" r="1.700" fill="#fff" fillOpacity="0.7" />
          </g>
          {held}
          <Arm side={-1} hand={left} />
          <Arm side={1} hand={right} />
        </g>
      )}
    </g>
  )
}
