// What stands in the windows and on the stalls: parcels, jars, boxes, framed cards. Plain things that suit any trade.
import { Flat, Ink, Poly, v } from './paint'

const PAIRS = [
  ['gold', 'brick'],
  ['green', 'gold'],
  ['brick', 'cream'],
  ['navy', 'gold'],
  ['cream-d', 'green'],
  ['green-l', 'cream'],
  ['gold-l', 'navy'],
]

function Parcel({ a, b, s }) {
  return (
    <>
      <Flat x={7} y={22} w={50} h={36} c={a} seed={s} line />
      <path d="M28 21.5h7v36.5h-7zM7 36h50v6H7z" fill={v(b)} />
      <Ink d="M31 21C24 8 13 13 20 19c3 2 8 2 11 2M32 21C38 7 50 12 43 18c-3 3-8 3-11 3" c={b} w={3} />
      <Ink d="M31 21C24 8 13 13 20 19M32 21C38 7 50 12 43 18" w={1} o={0.6} />
    </>
  )
}
function Jar({ a, b, s }) {
  return (
    <>
      <path d="M15 21c-5 3-7 7-7 12v18c0 5 3 7.500 8 7.500h32c5 0 8-2.500 8-7.500V33c0-5-2-9-7-12z" fill={v('glass')} />
      <path d="M8.500 36c8 3 14-3 23 0s16 2 24 0v15c0 5-3 7-8 7h-31c-5 0-8-2-8-7z" fill={v(a)} />
      <path d="M14 46h6M24 42h7M36 47h6M45 42h5M19 53h7M33 53h6" stroke={v(b)} strokeWidth="4" strokeLinecap="round" />
      <Ink d="M15 21c-5 3-7 7-7 12v18c0 5 3 7.500 8 7.500h32c5 0 8-2.500 8-7.500V33c0-5-2-9-7-12" />
      <Flat x={14} y={11} w={36} h={10} c={b} seed={s} n={1} line />
      <Ink d="M14 30c-1 4-1 9 0 14" c="paper" w={2.6} o={0.8} />
    </>
  )
}
function Boxes({ a, b, s }) {
  return (
    <>
      <Flat x={4} y={36} w={56} h={22} c={a} seed={s} n={2} line />
      <Flat x={12} y={15} w={38} h={21} c={b} seed={s + 1} n={2} line />
      <path d="M26 15h9v9h-9zM26 36h9v8h-9z" fill={v('cream')} />
      <Ink d="M4 43h56M12 21h38" w={1} o={0.5} />
    </>
  )
}
function Round({ a, b, s }) {
  return (
    <>
      <path d="M8 26c0 0 1 24 1 27 2 7 44 7 46 0 0-3 1-27 1-27z" fill={v(a)} />
      <path d="M17 29v28M28 31v28M39 31v28M49 29v27" stroke={v(b)} strokeWidth="4.500" />
      <Ink d="M8 26c0 0 1 24 1 27 2 7 44 7 46 0 0-3 1-27 1-27" />
      <path d="M5 19c0-8 54-8 54 0v7c0 8-54 8-54 0z" fill={v(b)} />
      <Ink d="M5 19c0-8 54-8 54 0v7c0 8-54 8-54 0zM5 20c0 7 54 7 54 0" />
      <Ink d="M25 14c2-7 12-7 14 0" c={a} w={3} />
    </>
  )
}
function Frame({ a, b, s }) {
  return (
    <>
      <Flat x={9} y={8} w={46} h={50} c={a} seed={s} n={0} line />
      <Flat x={15} y={14} w={34} h={38} c="paper" seed={s + 1} n={0} line wob={0.6} />
      <circle cx="32" cy="29" r="8" fill={v(b === 'cream' ? 'gold' : b)} />
      <Ink d="M21 43c4-2 8 1 12-1s7 0 10 0M24 47.500h15" w={1.4} o={0.7} />
    </>
  )
}
function Vase({ a, b, s }) {
  return (
    <>
      <path d="M24 16c0 5-14 10-14 24 0 12 7 18 11 18h22c4 0 11-6 11-18 0-14-14-19-14-24z" fill={v(a)} />
      <path d="M11 36c10 5 32 5 42 0M13 46c9 4 29 4 38 0" stroke={v(b)} strokeWidth="4.500" fill="none" />
      <Ink d="M24 16c0 5-14 10-14 24 0 12 7 18 11 18h22c4 0 11-6 11-18 0-14-14-19-14-24" />
      <Flat x={21} y={9} w={22} h={7} c={b} seed={s} n={0} line />
    </>
  )
}
const KINDS = [Parcel, Jar, Boxes, Frame, Round, Vase]

// `n` picks the thing, `k` its paints: neighbours in a window never match.
export function Good({ n = 0, k = 0, className }) {
  const Kind = KINDS[n % KINDS.length]
  const [a, b] = PAIRS[(n + k * 3) % PAIRS.length]
  return (
    <svg className={className} viewBox="0 0 64 60" aria-hidden="true" focusable="false">
      <Kind a={a} b={b} s={`g${n % 6}${k % 7}`} />
    </svg>
  )
}

// A shelf of small jars for the general store as it looks from the pavement.
export function JarRow({ count, k }) {
  const n = Math.min(count, 6)
  return (
    <svg viewBox={`0 0 ${4 + n * 29.5} 40`} aria-hidden="true" focusable="false">
      {Array.from({ length: n }, (_, i) => {
        const [a, b] = PAIRS[(i * 2 + k * 3) % PAIRS.length]
        const x = 4 + i * 29.5
        return (
          <g key={i} transform={`translate(${x} ${i % 3 === 1 ? 3 : 0})`}>
            <path d={`M3 12c-3 3-3 6-3 9v14c0 3 2 4 4 4h17c2 0 4-1 4-4V21c0-3 0-6-3-9z`} fill={v(a)} />
            <path d="M4.500 22h16v10h-16z" fill={v('paper')} />
            <Ink d="M3 12c-3 3-3 6-3 9v14c0 3 2 4 4 4h17c2 0 4-1 4-4V21c0-3 0-6-3-9M7 27h11" w={1.3} />
            <path d="M2 6h21v6H2z" fill={v(b)} />
            <Ink d="M2 6h21v6H2z" w={1.300} />
          </g>
        )
      })}
    </svg>
  )
}

export { Poly }
