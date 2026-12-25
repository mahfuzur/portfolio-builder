// The diagram: hatched squares, the pieces, the marks of the last move, and the trays beside it.
import { useId } from 'react'
import { PLIES, POSITIONS } from './game'
import { Figure, Piece } from './pieces'
import s from './board.module.css'

const FILES = 'abcdefgh'
const U = 100 // one square
const xy = (at) => [FILES.indexOf(at[0]) * U, (8 - at[1]) * U]
const DARK = [...Array(64).keys()].filter((i) => ((i >> 3) + i) % 2).map((i) => [(i % 8) * U, (i >> 3) * U])
// the ranks are set up one after another: White's two, then Black's
const TURN = { 1: 0, 2: 1, 7: 2, 8: 3 }

// a ring drawn by hand round a piece, not quite closed
const RING = 'M22 20 C44 0 84 8 93 38 C102 70 74 99 46 96 C16 93 0 66 8 40 C13 24 28 10 52 8'

export function Board({ ply, lift, landed, setting, ring, label }) {
  const id = useId()
  const pieces = POSITIONS[ply]
  const last = ply > 0 ? PLIES[ply - 1] : null
  const [fx, fy] = last ? xy(last.from) : []
  const [tx, ty] = last ? xy(last.to) : []
  return (
    <svg className={s.board} viewBox="-46 -12 860 860" role="img" aria-label={label} direction="ltr">
      <defs>
        <pattern id={id} width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0 V11" className={s.hatch} />
        </pattern>
      </defs>
      <rect x="-10" y="-10" width="820" height="820" className={s.frame} />
      <rect width="800" height="800" className={s.light} />
      {DARK.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={U} height={U} className={s.dark} />
      ))}
      {DARK.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={U} height={U} fill={`url(#${id})`} />
      ))}
      <rect width="800" height="800" className={s.edge} />
      <g className={s.marks}>
        {[...FILES].map((f, i) => (
          <text key={f} x={i * U + 50} y="835" textAnchor="middle">
            {f}
          </text>
        ))}
        {[8, 7, 6, 5, 4, 3, 2, 1].map((r, i) => (
          <text key={r} x="-29" y={i * U + 60} textAnchor="middle">
            {r}
          </text>
        ))}
      </g>
      {last && (
        <g className={s.last}>
          <path d={`M${fx + 5} ${fy + 28} v-23 h23 M${fx + 72} ${fy + 5} h23 v23 M${fx + 95} ${fy + 72} v23 h-23 M${fx + 28} ${fy + 95} h-23 v-23`} />
          <rect x={tx + 4} y={ty + 4} width="92" height="92" />
        </g>
      )}
      {pieces.map((p) => {
        if (!p.at) return null
        const [x, y] = xy(p.at)
        const how = lift.has(p.id) ? s.lifted : landed.has(p.id) ? s.landed : setting ? s.set : undefined
        return (
          <g key={p.id} transform={`translate(${x} ${y})`}>
            <g key={p.at} className={how} style={setting ? { '--turn': TURN[p.at[1]] } : undefined}>
              <Figure type={p.type} side={p.side} />
            </g>
          </g>
        )
      })}
      {ring &&
        pieces
          .filter((p) => p.at && p.side === 'w' && p.type === ring)
          .map((p) => {
            const [x, y] = xy(p.at)
            return <path key={p.id} d={RING} transform={`translate(${x} ${y})`} className={s.ring} />
          })}
    </svg>
  )
}

// What has been taken, in the order it went. Black's losses lie on White's side of the board.
export function Tray({ ply }) {
  const gone = POSITIONS[ply].filter((p) => p.taken).sort((a, b) => a.taken - b.taken)
  return (
    <div className={s.tray} aria-hidden="true">
      {['w', 'b'].map((side) => (
        <div key={side}>
          {gone
            .filter((p) => p.side === side)
            .map((p) => (
              <Piece key={p.id} type={p.type} side={side} className={s.taken} />
            ))}
        </div>
      ))}
    </div>
  )
}
