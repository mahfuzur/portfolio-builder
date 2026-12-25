import s from './neon-signs.module.css'

// Every sign is drawn here. A tube is one path stroked several times: its shadow on the brick, the grey glass,
// and over them the lit layers, which the style sheet switches on and off together.

const r1 = (v) => Math.round(v * 10) / 10

// A closed shape through these points with its corners bent, the way glass has to be.
// It starts and ends beside the last corner, leaving a small opening where the two ends of the tube meet.
function bent(pts, radii) {
  const k = pts.length
  const towards = (a, b, r) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [a[0] + ((b[0] - a[0]) * r) / len, a[1] + ((b[1] - a[1]) * r) / len]
  }
  let d = ''
  pts.forEach((p, i) => {
    const r = radii[i % radii.length]
    const a = towards(p, pts[(i + k - 1) % k], r)
    const b = towards(p, pts[(i + 1) % k], r)
    d += `${d ? 'L' : 'M'}${r1(a[0])} ${r1(a[1])}Q${r1(p[0])} ${r1(p[1])} ${r1(b[0])} ${r1(b[1])}`
  })
  const home = towards(pts[0], pts[k - 1], radii[0] + 14)
  return `${d}L${r1(home[0])} ${r1(home[1])}`
}

// A short stretch of the tube, given in hundredths of its length.
const at = (start, len) => ({ pathLength: 100, strokeDasharray: `0 ${start} ${len} 200` })

// `paint` lists where the tube is blacked out with paint and `clips` where a metal stand-off holds it to the wall,
// both in hundredths of its length. `caps` is how much of each end its black end caps cover.
function Tube({ d, w = 8, paint = [], clips = [], caps = 0, ends = [] }) {
  return (
    <>
      <path d={d} className={s.shade} strokeWidth={w} transform="translate(5 8)" />
      {clips.map((c) => (
        <path key={c} d={d} {...at(c, 0.8)} className={s.clip} strokeWidth={w * 2.1} />
      ))}
      <path d={d} className={s.glass} strokeWidth={w} />
      <path d={d} className={s.glassIn} strokeWidth={w * 0.52} />
      <path d={d} className={s.shine} strokeWidth={w * 0.16} transform={`translate(${-w * 0.16} ${-w * 0.2})`} />
      <g className={s.on}>
        <path d={d} className={s.haloFar} strokeWidth={w * 3.4} />
        <path d={d} className={s.haloNear} strokeWidth={w * 1.7} />
        <path d={d} className={s.gas} strokeWidth={w} />
        <path d={d} className={s.gasIn} strokeWidth={w * 0.62} />
        <path d={d} className={s.core} strokeWidth={w * 0.3} />
      </g>
      {paint.map((p) => (
        <path key={p} d={d} {...at(p, 1.8)} className={s.blackout} strokeWidth={w + 0.8} />
      ))}
      {caps > 0 && [0, 100 - caps].map((c) => <path key={c} d={d} {...at(c, caps)} className={s.capPath} strokeWidth={w * 1.5} />)}
      {ends.map(([x, y, a = 0], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${a})`} className={s.cap}>
          <rect x={-w * 0.75} y={-5} width={w * 1.5} height={17} rx={3} />
          <rect x={-w * 0.75} y={-1} width={w * 1.5} height={2} className={s.capBand} />
        </g>
      ))}
    </>
  )
}

// The black transformer box each sign is wired to. Its small lamp burns while the sign is kept on.
function Feed({ x, y, wire }) {
  return (
    <>
      <path d={wire} className={s.wireShade} transform="translate(3 5)" />
      <path d={wire} className={s.wire} />
      <g transform={`translate(${x} ${y})`}>
        <rect x="4" y="6" width="50" height="32" rx="2" className={s.boxShade} />
        <rect width="50" height="32" rx="2" className={s.box} />
        <path d="M3 2.5H47" className={s.boxEdge} />
        <path d="M8 11H26M8 16H26M8 21H26" className={s.vents} />
        <circle cx="39" cy="16" r="4" className={s.lampOff} />
        <circle cx="39" cy="16" r="4" className={s.lamp} />
      </g>
    </>
  )
}

// A word in tube letters: the grey glass, and the lit copy over it.
export function Word({ children, className = '' }) {
  return (
    <span className={`${s.word} ${className}`}>
      {children}
      <span className={`${s.on} ${s.wordOn}`} aria-hidden="true">
        {children}
      </span>
    </span>
  )
}

const STAR = bent(
  Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI * i) / 5 - Math.PI / 2 + Math.PI / 5
    const r = i % 2 ? 142 : 66
    return [155 + r * Math.cos(a), 156 + r * Math.sin(a)]
  }),
  [16, 12]
)

export function Star({ word }) {
  return (
    <span className={s.star}>
      <svg viewBox="0 0 310 300" aria-hidden="true">
        <Feed x={246} y={12} wire="M186 78C206 74 214 28 246 28" />
        <Tube d={STAR} w={9} clips={[14, 25, 34, 45, 54, 65, 74, 94]} paint={[20.5, 59.5]} caps={2} />
      </svg>
      <Word>{word}</Word>
    </span>
  )
}

const HAND =
  'M84 292C84 258 72 240 56 218L22 170C8 150 32 130 48 148L76 180L58 74C55 50 84 45 90 68L104 146L103 38C103 13 134 13 134 38L136 146L153 54C158 31 186 37 182 61L168 154L194 104C204 85 228 96 220 117L192 206C184 236 172 254 172 292'

export function Hand({ word }) {
  return (
    <span className={s.hand}>
      <svg viewBox="0 0 250 330" aria-hidden="true">
        <Feed x={104} y={296} wire="M84 300C84 316 92 314 104 314M172 300C172 316 164 312 154 312" />
        <Tube d={HAND} w={8.5} clips={[6, 17, 29, 47, 53, 72, 82, 95]} paint={[22, 40.5, 59]} caps={1.6} />
      </svg>
      <Word>{word}</Word>
    </span>
  )
}

const BOOK = 'M140 176C118 156 72 152 24 164V46C72 34 118 40 140 62C162 40 208 34 256 46V164C208 152 162 156 140 176V62'

export function Book({ word }) {
  return (
    <span className={s.book}>
      <svg viewBox="0 0 280 196" aria-hidden="true">
        <Feed x={196} y={0} wire="M140 66C150 30 168 14 196 14" />
        <Tube d={BOOK} w={8} clips={[8, 21, 33, 48, 61, 72, 93]} paint={[27, 66]} caps={1.6} />
        <Tube d="M52 78C74 73 96 76 112 86" w={4.5} />
        <Tube d="M168 86C184 76 206 73 228 78" w={4.5} />
      </svg>
      <Word>{word}</Word>
    </span>
  )
}

const MOON = 'M150 26C84 14 26 62 28 122C30 184 92 222 152 200C108 184 84 154 86 114C88 76 112 44 150 26'

export function Moon({ word }) {
  return (
    <span className={s.moon}>
      <svg viewBox="0 0 300 226" aria-hidden="true">
        <Feed x={222} y={28} wire="M156 24C186 14 206 26 222 42" />
        <Tube d={MOON} w={8.5} clips={[10, 24, 38, 62, 82]} paint={[47]} caps={2.4} />
        <Tube d={bent([[206, 88], [212, 104], [228, 110], [212, 116], [206, 132], [200, 116], [184, 110], [200, 104]], [3])} w={4.5} />
      </svg>
      <Word>{word}</Word>
    </span>
  )
}

const PENCIL = 'M12 146C44 126 62 166 94 146S146 128 176 146S214 154 238 146L250 116L300 34C308 20 330 34 322 48L272 130L238 146'

export function Write({ word }) {
  return (
    <span className={s.write}>
      <svg viewBox="0 0 340 176" aria-hidden="true">
        <Feed x={6} y={8} wire="M10 140C-2 110 4 70 18 40" />
        <Tube d={PENCIL} w={8} clips={[16, 34, 60, 82]} paint={[47.5]} caps={2.2} />
      </svg>
      <Word>{word}</Word>
    </span>
  )
}

// The arrow runs the whole length of the list of jobs, so it is a head, two straight tubes that stretch, and a tail.
export function Arrow({ word }) {
  return (
    <span className={s.arrow}>
      <svg viewBox="0 0 120 112" aria-hidden="true">
        <Tube d="M32 114V82Q32 76 26 76H16Q6 76 12 68L54 16Q60 9 66 16L108 68Q114 76 104 76H94Q88 76 88 82V114" w={8} clips={[30, 69]} />
      </svg>
      <span className={s.shaft}>
        <i className={s.rail}>
          <i className={s.on} />
        </i>
        <i className={s.rail}>
          <i className={s.on} />
        </i>
        <Word>{word}</Word>
      </span>
      <svg viewBox="0 0 120 104" aria-hidden="true">
        <Feed x={36} y={68} wire="M74 40C80 52 72 58 66 68" />
        <Tube d="M32 -2V22Q32 34 44 34H56M72 34H76Q88 34 88 22V-2" w={8} ends={[[56, 34, -90], [73, 34, 90]]} />
      </svg>
    </span>
  )
}

// One long flourish under the name, bent back on itself once.
export function Swash() {
  return (
    <svg className={s.swash} viewBox="0 0 520 70" aria-hidden="true">
      <Feed x={452} y={34} wire="M428 26C440 24 446 36 456 44" />
      <Tube
        d="M22 44C96 18 170 14 236 26C286 35 296 58 268 58C240 58 246 30 296 22C340 15 386 18 424 26"
        w={6}
        clips={[16, 34, 84]}
        paint={[52]}
        caps={2.4}
      />
    </svg>
  )
}
