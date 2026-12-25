// The pictures, drawn as pixels. Each is a grid of letters, or a rule that colours a grid, turned into one path a colour.
import s from './nineties.module.css'

const INK = { K: '#000000', Y: '#ffee33', W: '#ffffff', G: '#808080', C: '#c0c0c0', B: '#0000ee', R: '#d40000', N: '#000033', O: '#ff9900' }

function paths(rows) {
  const out = {}
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const c = row[x]
      let n = 1
      while (row[x + n] === c) n++
      if (INK[c]) out[c] = `${out[c] || ''}M${x} ${y}h${n}v1h-${n}z`
      x += n
    }
  })
  return Object.entries(out)
}
const plot = (w, h, rule) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => rule(x, y) || '.').join(''))

const Drawing = ({ rows, scale = 2, className = '', children }) => {
  const [w, h] = [rows[0].length, rows.length]
  return (
    <svg className={className} width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`} shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {paths(rows).map(([c, d]) => (
        <path key={c} d={d} fill={INK[c]} />
      ))}
      {children}
    </svg>
  )
}

// --- the construction sign: a yellow diamond and a digger that has two positions
const DIAMOND = plot(54, 54, (x, y) => {
  const d = 27 - (Math.abs(x - 26.5) + Math.abs(y - 26.5)) // distance from the edge
  return d < 0 ? '' : d < 1 ? 'K' : d < 4 ? 'Y' : d < 6 ? 'K' : 'Y'
})
const UP = `
..............KKK.........
.............KKKKK........
............KKKKKKK.......
...........KKK...KKK......
..KKKKKK..KKK.....KKK.....
..K..K.K.KKK.......KK.....
..K..K.KKKK........KK.....
..K..K.KKK.......KKKK.....
KKKKKKKKKK.......KKKKK....
KKKKKKKKKKK......KKKK.....
KKKKKKKKKKK.......KK......
.KKKKKKKKK................
...KKKKKK.................
.KKKKKKKKKKK..............
KK.KK.KK.KKK..............
KK.KK.KK.KKK.......KKKK...
.KKKKKKKKKKK.....KKKKKKKK.`
const DOWN = `
..........................
..........................
..............KKKKK.......
............KKKKKKKKK.....
..KKKKKK...KKKK...KKKK....
..K..K.K.KKKK.......KKK...
..K..K.KKKKK.........KK...
..K..K.KKK...........KK...
KKKKKKKKKK...........KK...
KKKKKKKKKKK..........KK...
KKKKKKKKKKK........KKKK...
.KKKKKKKKK.........KKKKK..
...KKKKKK..........KKKK...
.KKKKKKKKKKK........KK....
KK.KK.KK.KKK..............
KK.KK.KK.KKK.....KKKKK....
.KKKKKKKKKKK...KKKKKKKKK..`
const map = (text) => text.trim().split('\n')

export const Digger = () => (
  <Drawing rows={DIAMOND} scale={2} className={s.digger}>
    {[UP, DOWN].map((frame, i) => (
      <g key={i} transform="translate(14 18)" className={i ? s.frame2 : s.frame1}>
        {paths(map(frame)).map(([c, d]) => (
          <path key={c} d={d} fill={INK[c]} />
        ))}
      </g>
    ))}
  </Drawing>
)

// --- an envelope with a stamp
const ENVELOPE = plot(40, 27, (x, y) => {
  if (x === 0 || y === 0 || x === 39 || y === 26) return 'K'
  const flap = Math.round(Math.min(x, 39 - x) * 0.78)
  if (y === flap) return 'K'
  if (y < flap) return y === 1 ? 'W' : 'C'
  const seam = 26 - Math.round(Math.min(x, 39 - x) * 0.72)
  if (y === seam && seam > flap) return 'G'
  return 'W'
})
export const Envelope = () => <Drawing rows={ENVELOPE} scale={3} className={s.envelope} />

// --- a ribbon, for a course passed with honours
const RIBBON = plot(17, 26, (x, y) => {
  const r = Math.hypot(x - 8, y - 8)
  if (r < 3.2) return 'W'
  if (r < 5.4) return 'Y'
  if (r < 7.4) return 'B'
  if (r < 8.6) return 'K'
  // two tails, each cut to a notch
  const side = Math.abs(x - 8)
  if (y > 13 && side >= 1 && side <= 6 && y < 23 + Math.abs(side - 3.5)) return side === 1 || side === 6 ? 'K' : 'B'
  return ''
})
export const Ribbon = () => <Drawing rows={RIBBON} scale={2} className={s.ribbon} />

// --- the guestbook, lying open
const BOOK = `
..KKKKKKKKKKK.KKKKKKKKKKK..
.KWWWWWWWWWWWKWWWWWWWWWWWK.
KKWWWWWWWWWWWKWWWWWWWWWWWKK
KKWGGGGGGGGWWKWWGGGGGGGGWKK
KKWWWWWWWWWWWKWWWWWWWWWWWKK
KKWGGGGGGWWWWKWWGGGGGGGWWKK
KKWWWWWWWWWWWKWWWWWWWWWWWKK
KKWGGGGGGGGWWKWWGGGGGWWWWKK
KKWWWWWWWWWWWKWWWWWWWWWWWKK
KKWGGGGGWWWWWKWWWWBBWBWBWKK
KKWWWWWWWWWWWKWWWBWWBWBWWKK
KKWWWWWWWWWWWKWWWWWWWWWWWKK
KKKKKKKKKKKKWKWKKKKKKKKKKKK
KRRRRRRRRRRRKKKRRRRRRRRRRRK
.KKKKKKKKKKKKKKKKKKKKKKKKK.`
export const Book = () => <Drawing rows={map(BOOK)} scale={2} className={s.bookArt} />

// --- the star on both sides of the welcome
const STAR = `
......Y......
......Y......
.....YYY.....
.....YWY.....
YYYYYWWWYYYYY
.YYWWWWWWWYY.
..YYWWWWWYY..
...YWWWWWY...
...YWWWWWY...
..YYWYYYWYY..
..YYYY.YYYY..
.YYY.....YYY.
.Y.........Y.`
export const Star = () => <Drawing rows={map(STAR)} scale={2} className={s.star} />
