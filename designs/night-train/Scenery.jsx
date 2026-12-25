// What slides past outside. Drawn only once the page is running; without it the words stand on their own.
import { memo } from 'react'
import { PLATFORM } from './journey'
import s from './night-train.module.css'

const Moon = () => (
  <svg className={s.moon} viewBox="-30 -30 60 60">
    <defs>
      <radialGradient id="nt-halo">
        <stop offset="0" stopColor="#f3ead7" stopOpacity="0.34" />
        <stop offset="0.3" stopColor="#8fa3d6" stopOpacity="0.16" />
        <stop offset="1" stopColor="#8fa3d6" stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle r="30" fill="url(#nt-halo)" />
    <circle r="6" fill="#f3ead7" />
    <path d="M-3.4-3.4C-2-4.8.6-4.6 1-3S-.6-1.4-1.4-.4-3.8.4-4.2-1zM.8.8C2.4-.2 4.4.4 4.2 1.9S2 4 1.2 3.2-.4 1.6.8.8zM-3 2.6c1 0 1.6.6 1.2 1.2S-3.8 3-3 2.6z" fill="#ddd5c6" />
  </svg>
)

// The moon's track on the water. The lake is always there, behind the wood; its shores open to show it.
const Glint = () => (
  <svg className={s.glint} viewBox="-20 0 40 26" preserveAspectRatio="none">
    <path
      d="M-5 1.2h10v.5h-10zM-3 3h8v.6h-8zM-7 5h11v.6h-11zM-2.4 7h9v.7h-9zM-6 9.2h9.6v.7h-9.6zM-3.4 11.6h12v.8h-12zM-8.6 14h11v.8h-11zM-2 16.8h9.6v.9h-9.6zM-6 19.8h13v1h-13z"
      fill="#f3ead7"
    />
  </svg>
)

const STARS = [[6, 9], [13, 22], [17, 5], [29, 14], [35, 31], [41, 7], [47, 19], [53, 4], [58, 27], [63, 12], [69, 33], [74, 8], [79, 21], [86, 5], [91, 28], [96, 14], [38, 41], [82, 40], [9, 38]]

export const Lens = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`} data-lens="">
    <rect x="-2.3" y="-4.4" width="4.6" height="8.8" rx="2.2" fill="#05070f" />
    <circle className={s.red} cy="-2" r="1.45" />
    <circle className={s.green} cy="2" r="1.45" />
  </g>
)

function Country({ land }) {
  const { layers, lines, size } = land
  const layer = ({ speed, pieces }, i) => (
    <div key={i} className={s.layer} data-speed={speed} data-n={i}>
      {pieces.map((p) => (
        <svg key={p.x} style={{ left: `calc(var(--u) * ${p.x})` }} viewBox={`${p.x} 0 ${size} 100`}>
          <path d={p.d} />
          {p.lit && <path d={p.lit} className={s.lit} />}
        </svg>
      ))}
      {i === 4 &&
        lines.out.map((l) => (
          <svg key={l.x} style={{ left: `calc(var(--u) * ${l.x})` }} viewBox={`${l.x} 0 ${size} 100`}>
            <path d={l.wire} className={s.wire} />
            <path d={l.wood} />
          </svg>
        ))}
      {i === 4 && lines.signal !== null && (
        <svg className={s.signal} data-signal="" style={{ left: `calc(var(--u) * ${lines.signal})` }} viewBox={`0 0 ${size} 100`}>
          <path d="M-.7 24h1.4v76h-1.4zM-4 40h8v.8h-8zM2.6 40h.6v58h-.6zM2 46h1.6v.4h-1.6zM.6 52h2.4v.4h-2.4zM.6 60h2.4v.4h-2.4zM.6 68h2.4v.4h-2.4zM.6 76h2.4v.4h-2.4zM.6 84h2.4v.4h-2.4z" />
          <circle className={s.flare} cy="30" r="13" />
          <g transform="translate(0 30) scale(1.7)">
            <Lens x={0} y={0} />
          </g>
        </svg>
      )}
    </div>
  )
  return (
    <>
      <svg className={s.stars} viewBox="0 0 100 100" preserveAspectRatio="none">
        {STARS.map(([x, y], i) => (
          <path key={i} d={`M${x} ${y * 0.9}h0`} vectorEffect="non-scaling-stroke" strokeWidth={i % 3 ? 1.6 : 2.4} opacity={0.35 + (i % 4) * 0.16} />
        ))}
      </svg>
      <Moon />
      {layers.slice(0, 2).map(layer)}
      <div className={s.water}>
        <Glint />
      </div>
      {layers.slice(2).map((l, i) => layer(l, i + 2))}
    </>
  )
}
export default memo(Country)

// ---- a station: what is behind the notices -------------------------------

const range = (n) => Array.from({ length: n }, (_, i) => i)
const Win = ({ x, y, w = 5, h = 9, on = true, arch }) => (
  <g className={on ? s.lit : s.unlit}>
    <path d={arch ? `M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z` : `M${x} ${y}h${w}v${h}h${-w}z`} />
    <path className={s.bars} d={`M${x + w / 2} ${y}v${h}M${x} ${y + h * 0.55}h${w}`} />
  </g>
)

const Tree = ({ x, h }) => (
  <g className={s.leaf} transform={`translate(${x} 90) scale(${h / 10})`}>
    <path d="M-.4-5h.8v6h-.8z" />
    <circle cy="-6.6" r="3.4" />
    <circle cx="-2.4" cy="-5" r="2.3" />
    <circle cx="2.5" cy="-4.8" r="2.2" />
  </g>
)

const BEHIND = {
  // the waiting room
  about: () => (
    <>
      <path className={s.brick} d="M-94 90V38h188v52z" />
      <path className={s.slate} d="M-100 39l14-16h172l14 16zM-64 24v-9h7v9zM52 24v-9h7v9z" />
      {[-86, -72, -58, 53, 67, 81].map((x) => (
        <Win key={x} x={x} y={50} w={7} h={17} arch />
      ))}
      <path className={s.slate} d="M-40 90V54h12v36zM28 90V54h12v36z" />
      <Win x={-37.5} y={57} w={7} h={9} />
      <Win x={30.5} y={57} w={7} h={9} />
      <path className={s.bench} d="M-90 79h34v1.4h-34zM-90 84h34v1.6h-34zM-87 78h1.4v12h-1.4zM-61 78h1.4v12h-1.4zM58 84h30v1.6h-30zM58 79h30v1.4h-30zM61 78h1.4v12h-1.4zM83 78h1.4v12h-1.4z" />
    </>
  ),
  // the booking hall
  experience: () => (
    <>
      <path className={s.brick} d="M-98 90V30h196v60z" />
      <path className={s.slate} d="M-102 31v-4h204v4zM-98 74h196v1.6h-196z" />
      {range(12).map((i) => (
        <Win key={i} x={-93 + i * 16.4} y={37} w={9} h={30} arch on={i % 5 !== 3} />
      ))}
    </>
  ),
  // the goods shed
  projects: () => (
    <>
      <path className={s.brick} d="M-90 90V40L-45 22 0 40l45-18 45 18v50z" />
      <path className={s.slate} d="M-94 42l49-20 45 18 45-18 49 20v-3.4l-49-20-45 18-45-18-49 20z" />
      <path className={s.lit} opacity=".5" d="M-82 90V52h26v38zM56 90V52h26v38z" />
      <path className={s.slate} d="M-69.6 90V52h1.2v38zM68.4 90V52h1.2v38zM-84 52v-2h30v2zM54 52v-2h30v2z" />
      <path className={s.bench} d="M-79 90v-9h9v9zM-66 90v-14h8v14zM59 90v-12h8v12zM71 90v-7h9v7z" />
      <path className={s.slate} d="M100 90V26h2v64zM84 27h32v1.8h-32zM86 28h.6v16h-.6zM84.6 44h3.6v2h-3.6z" />
    </>
  ),
  // houses along the back of the platform
  skills: () => (
    <>
      {range(9).map((i) => {
        const x = -104 + i * 23.4
        const h = [46, 58, 40, 52, 62, 44, 56, 38, 50][i]
        return (
          <g key={i}>
            <path className={i % 2 ? s.brick : s.slate} d={`M${x} 90V${90 - h}l11.7-10 11.7 10V90zM${x + 17} ${90 - h}v-9h3v9z`} />
            {range(Math.floor(h / 15)).map((k) => (
              <g key={k}>
                <Win x={x + 4} y={96 - h + k * 15} w={5} h={8} on={(i * 3 + k * 5) % 4 !== 0} />
                <Win x={x + 14.5} y={96 - h + k * 15} w={5} h={8} on={(i + k * 3) % 3 !== 0} />
              </g>
            ))}
          </g>
        )
      })}
    </>
  ),
  // a halt with a fence and a small shelter
  education: () => (
    <>
      {[[-98, 40], [-80, 30], [72, 34], [96, 46], [58, 24]].map(([x, h]) => (
        <Tree key={x} x={x} h={h} />
      ))}
      <path className={s.slate} d="M-110 80h220v1.2h-220zM-110 85h220v1.2h-220z" />
      {range(45).map((i) => (
        <path key={i} className={s.slate} d={`M${-110 + i * 5} 91v-13.4l1-1.2 1 1.2V91z`} />
      ))}
      <path className={s.brick} d="M66 90V56h34v34z" />
      <path className={s.slate} d="M61 58l5-9h34l5 9z" />
      <path className={s.lit} opacity=".55" d="M70 84V62h26v22z" />
      <path className={s.bench} d="M73 79h20v1.4h-20zM75 80h1.2v10h-1.2zM90 80h1.2v10h-1.2z" />
    </>
  ),
  // the end of the line, under one iron arch
  contact: () => (
    <>
      <path className={s.brick} d="M-112 90V52h224v38z" opacity=".75" />
      <path className={s.pane} d="M-104 90C-104 26-58 4 0 4S104 26 104 90z" />
      <g className={s.rib}>
        <path d="M-104 90C-104 26-58 4 0 4S104 26 104 90M-88 90C-88 38-50 18 0 18S88 38 88 90" />
        <path d="M0 4v14M-24 6l2 14M24 6l-2 14M-47 11.6l5 13.6M47 11.6l-5 13.6M-68 23l9 12M68 23l-9 12M-86 40l12 9M86 40l-12 9M-98 62l14 5M98 62l-14 5" />
      </g>
      <g transform="translate(0 91)">
        <path d="M-9 0v-14h18V0h-3v-9H-6v9z" fill="#4a1f1e" />
        <path d="M-11-16h22v5h-22z" fill="#7d342c" />
        <path d="M-7-16h4l-3 5h-4zM1-16h4l-3 5h-4zM9-16h2v3l-1 2h-4z" fill="#f3ead7" />
        <circle cy="-17.8" r="1.5" className={s.red} data-always="" />
      </g>
    </>
  ),
}

const Lamp = ({ x, y = 5 }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-.3-3h.6v4h-.6z" fill="#080b17" />
    <path d="M-4 4.6Q-3.6 1 0 1t4 3.6z" fill="#0c1b1c" />
    <path d="M-2.2 4.6h4.4q-.4 1.8-2.2 1.8t-2.2-1.8z" className={s.bulb} />
  </g>
)

// Lamps hang where the light on the table expects them.
export const LAMPS = { canopy: [-88, -44, 0, 44, 88], posts: [-108, 108], halt: [-66, 0, 60] }

function Cone({ x, y, foot }) {
  return <path d={`M${x - 2.4} ${y}h4.8L${x + 21} ${foot}h-42z`} fill="url(#nt-cone)" />
}

export const Backdrop = memo(function Backdrop({ kind }) {
  const halt = kind === 'education'
  const terminus = kind === 'contact'
  const edge = PLATFORM
  return (
    <div className={s.backdrop} aria-hidden="true">
      <svg className={s.building} viewBox="-130 0 260 100">
        <defs>
          <linearGradient id="nt-cone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--lamp)" stopOpacity="0.5" />
            <stop offset="0.5" stopColor="var(--lamp)" stopOpacity="0.16" />
            <stop offset="1" stopColor="var(--lamp)" stopOpacity="0.05" />
          </linearGradient>
          <radialGradient id="nt-pool">
            <stop offset="0" stopColor="var(--lamp)" stopOpacity="0.6" />
            <stop offset="1" stopColor="var(--lamp)" stopOpacity="0" />
          </radialGradient>
        </defs>
        {BEHIND[kind]()}
        <path d={`M${-edge - 14} 130L${-edge} 90H${edge}L${edge + 14} 130z`} fill="#2a2a33" />
        <path d={`M${-edge} 90H${edge}l.6 1.6H${-edge - 0.6}z`} fill="#565058" />
        <path d={`M${-edge - 2.6} 97.4H${edge + 2.6}l.4 1.3H${-edge - 3}z`} fill="#f3ead7" opacity=".5" />
        {(halt ? LAMPS.halt : [...LAMPS.canopy, ...LAMPS.posts]).map((x) => (
          <ellipse key={x} cx={x} cy="93.6" rx="21" ry="5" fill="url(#nt-pool)" />
        ))}
        {LAMPS.posts.map((x) => (
          <g key={x} opacity={halt ? 0 : 1}>
            <path d={`M${x - 0.7} 91V32h1.4v59zM${x - 2} 91v-3h4v3z`} fill="#080b17" />
            <Cone x={x} y={34} foot={93} />
            <g transform={`translate(${x} 0) scale(1.3) translate(${-x} -8)`}>
              <Lamp x={x} y={28} />
            </g>
          </g>
        ))}
      </svg>
      {!halt && !terminus && [-66, 66].map((x) => <i key={x} className={s.column} style={{ '--x': x }} />)}
      <svg className={s.canopy} viewBox="-130 0 260 100">
        {(halt ? LAMPS.halt : LAMPS.canopy).map((x) => (
          <Cone key={x} x={x} y={10} foot={94} />
        ))}
        {!halt && !terminus && (
          <>
            <path d="M-104 0h208v3.6h-208z" fill="#0a1216" />
            <path d={`M-104 3.4H104${range(52).map((i) => `L${104 - i * 4} 6.4l-2 1.4-2-1.4`).join('')}z`} className={s.valance} />
          </>
        )}
        {halt && <path d="M-68 0h134v1.2h-134z" fill="#0a1216" />}
        {(halt ? LAMPS.halt : LAMPS.canopy).map((x) => (
          <Lamp key={x} x={x} y={halt ? 3.4 : 5.4} />
        ))}
      </svg>
    </div>
  )
})
