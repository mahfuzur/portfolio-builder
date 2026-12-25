import s from './graph.module.css'

// The piece of the graph beside one entry. Every entry draws its own piece, so the lines stay joined
// however tall an entry grows when it is opened, and the drawing needs no measuring and no script.
// The top of the piece has a fixed height and holds the dot and the curves; below it the lines simply run on.
const SIZES = {
  wide: { width: 120, lane: (n) => (n < 4 ? 14.5 + 28 * n : 114.5), dot: 36, height: 72, tightDot: 28, tight: 56 },
  narrow: { width: 56, lane: (n) => (n < 2 ? 13.5 + 20 * n : 47.5), dot: 39, height: 80, tightDot: 39, tight: 70 },
}

// a curve that leaves one lane upright and arrives in the other upright
const bend = (x1, y1, x2, y2) => `M${x1} ${y1}C${x1} ${y1 + (y2 - y1) * 0.62} ${x2} ${y1 + (y2 - y1) * 0.38} ${x2} ${y2}`

// a stem that grows out of the main line and ends in a dot beside it
const stem = (x0, y0, x, y) => `M${x0} ${y0}C${x0} ${y + (y0 - y) * 0.3} ${x0 + (x - x0) * 0.35} ${y} ${x} ${y}`

function Dot({ row, x, y, over, small }) {
  const color = over ? 'over' : row.color || 'main'
  const c = (r, name, extra) => <circle cx={x} cy={y} r={r} className={name} {...extra} />
  let marks
  if (row.kind === 'next') marks = c(10, s.dashed)
  else if (row.kind === 'job') marks = c(10, s.big)
  else if (row.kind === 'origin')
    marks = (
      <>
        {c(10, s.ring)}
        {c(4, s.pip)}
      </>
    )
  else if (row.kind === 'finish')
    marks = (
      <>
        {c(10.5, s.ring)}
        {c(4.75, s.inner)}
      </>
    )
  else if (row.kind === 'open' || row.kind === 'ring') marks = c(small ? 6.5 : 8.5, s.hollow)
  else marks = c(6, s.ring)
  return (
    <g className={s.dot} data-color={color} data-dot="">
      {marks}
    </g>
  )
}

function Piece({ size, row, cross, first, last, follow, within }) {
  const m = SIZES[size]
  const h = row.tight ? m.tight : m.height
  const y = row.tight ? m.tightDot : m.dot
  const x0 = m.lane(0)
  const narrow = size === 'narrow'
  const mine = cross.lines.find((l) => l.mine)
  // the dot sits on the main line, except for a branch's own entries
  const away = mine && row.kind !== 'start' && row.kind !== 'finish'
  const x = away ? m.lane(mine.lane) : x0
  const main = { 'data-dim': follow ? (within ? 'half' : 'yes') : undefined }

  const upright = [] // lines that pass through: [line, from, to]
  const curves = []
  const below = [] // lines that go on under the fixed part
  for (const l of cross.lines) {
    const to = m.lane(l.lane)
    const stub = narrow && l.over // on a phone a branch without a lane is only hinted at, until it is followed
    const { shape } = l
    if (shape === 'pass' && !(stub && follow !== l.id)) upright.push([l, 0, h])
    else if (shape === 'pass' && l.mine) upright.push([l, y - 16, y + 16])
    if (shape === 'end') upright.push([l, y, h])
    if (shape === 'fork') curves.push([l, stub ? bend(x0, y, to, 16) : bend(x0, y, to, 0)])
    if (shape === 'merge') curves.push([l, stub ? bend(to, h - 10, x0, y) : bend(to, h, x0, y)])
    if (shape === 'ring') curves.push([l, stem(x0, h, to, y)])
    if (shape === 'loop') curves.push([l, stem(x0, h, to, y)], [l, stem(x0, 0, to, y)])
    if (stub && follow === l.id && shape === 'fork') upright.push([l, 0, 16])
    if (stub && follow === l.id && shape === 'merge') upright.push([l, h - 10, h])
    if (['pass', 'merge', 'end'].includes(shape) && !(stub && follow !== l.id)) below.push(l)
  }
  const look = (l) => ({
    'data-color': l.over && follow !== l.id ? 'over' : l.color,
    'data-dim': follow && follow !== l.id ? 'yes' : undefined,
    'data-lit': follow === l.id ? '' : undefined,
  })
  const post = ([l, a, b], i) => <path key={i} className={s.line} d={`M${m.lane(l.lane)} ${a}V${b}`} {...look(l)} />

  return (
    <span className={`${s.piece} ${s[size]}`} aria-hidden="true">
      <svg width={m.width} height={h} viewBox={`0 0 ${m.width} ${h}`}>
        {upright.filter(([l]) => l.id !== follow).map(post)}
        {curves.map(([, d], i) => (
          <path key={i} className={s.halo} d={d} />
        ))}
        <path className={s.line} data-color="main" d={`M${x0} ${first ? -2 : 0}V${last ? y : h}`} {...main} />
        {upright.filter(([l]) => l.id === follow).map(post)}
        {curves.map(([l, d], i) => (
          <path key={i} className={s.line} d={d} {...look(l)} />
        ))}
        <Dot row={row} x={x} y={y} over={mine?.over && follow !== mine.id} small={narrow && mine?.over} />
        {cross.count > 0 && !follow && (
          <text className={s.count} x={m.lane(4)} y={narrow ? 9 : 22} textAnchor="middle">
            +{cross.count}
          </text>
        )}
      </svg>
      <span className={s.below} style={{ top: h }}>
        {!last && <i data-color="main" style={{ left: x0 }} {...main} />}
        {below.map((l) => (
          <i key={l.id} style={{ left: m.lane(l.lane) }} {...look(l)} />
        ))}
      </span>
    </span>
  )
}

export default function Gutter({ row, wide, narrow, ...rest }) {
  return (
    <>
      <Piece size="wide" row={row} cross={wide} {...rest} />
      <Piece size="narrow" row={row} cross={narrow} {...rest} />
    </>
  )
}

// The small line drawings in the key, on the labels and in the list of branches
export function Mark({ color }) {
  return (
    <svg className={s.mark} width="24" height="14" viewBox="0 0 24 14" aria-hidden="true" data-color={color}>
      <path className={s.line} d="M2 7H22" />
      <circle cx="12" cy="7" r="4.5" />
    </svg>
  )
}
