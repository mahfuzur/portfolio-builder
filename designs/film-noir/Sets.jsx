// The sets. Flat shapes in four greys on a 1600 by 1000 field, each drawn once, fully lit.
// A set has up to four layers, from back to front:
//   back  what the beam falls on       cast  shadows that slide as the beam passes
//   glow  lamps that light themselves  fore  black shapes nearest the eye, never lit
// The darkness and the beam are laid between them by Stage.jsx.
import { memo } from 'react'

const K = '#0c0c0d'
const D = '#2a2a2d'
const M = '#6b6b6e'
const L = '#a9a8a4'
const P = '#ecebe6'
const B = 'var(--brass)'

const range = (n) => Array.from({ length: n }, (_, i) => i)
const pts = (list) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
const Poly = ({ p, ...rest }) => <polygon points={pts(p)} {...rest} />
// the same picture every time: a small number made from two others
const chance = (a, b = 0) => {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return x - Math.floor(x)
}
// a point on the way from p to the vanishing point v
const toward = (p, v, t) => [p[0] + (v[0] - p[0]) * t, p[1] + (v[1] - p[1]) * t]

// Light falling from a lamp: bright at the top, gone at the bottom.
const Fall = ({ id, from, to, y0, y1, strength = 0.5 }) => (
  <>
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={P} stopOpacity={strength} />
      <stop offset="1" stopColor={P} stopOpacity="0" />
    </linearGradient>
    <Poly p={[[from[0], y0], [from[1], y0], [to[1], y1], [to[0], y1]]} fill={`url(#${id})`} />
  </>
)
const Halo = ({ id, x, y, r, strength = 0.5 }) => (
  <>
    <radialGradient id={id}>
      <stop offset="0" stopColor={P} stopOpacity={strength} />
      <stop offset="0.35" stopColor={P} stopOpacity={strength * 0.35} />
      <stop offset="1" stopColor={P} stopOpacity="0" />
    </radialGradient>
    <circle cx={x} cy={y} r={r} fill={`url(#${id})`} />
  </>
)

// ---- the office door ----------------------------------------------------

export const GLASS = { x: 545, y: 132, w: 510, h: 462 }

function door(id) {
  const v = [800, 400]
  const far = { x0: 380, x1: 1220, y0: -20, y1: 830 }
  const out = (x, y) => [x + (x - v[0]) * 1.1, y + (y - v[1]) * 1.1]
  const floor = range(9).map((i) => far.x0 + (i * (far.x1 - far.x0)) / 8)
  const depth = [0, 0.16, 0.36, 0.62, 1]
  const at = (x, t) => {
    const [ox, oy] = out(x, far.y1)
    return [x + (ox - x) * t, far.y1 + (oy - far.y1) * t]
  }
  const side = (s) => {
    const X = (x) => (s ? 1600 - x : x)
    const w = (t, h) => {
      // a point on the side wall: t runs from the far end (0) to the eye (1), h from floor (0) to ceiling (1)
      const x = far.x0 - (far.x0 + 82) * t
      const top = far.y0 + (x - far.x0) * 1.0
      const low = far.y1 - (x - far.x0) * 1.024
      return [X(x), low + (top - low) * h]
    }
    return (
      <g key={s}>
        <Poly p={[w(0, 0), w(1, 0), w(1, 1), w(0, 1)]} fill={P} />
        <Poly p={[w(0, 0), w(1, 0), w(1, 0.3), w(0, 0.3)]} fill={M} />
        <Poly p={[w(0, 0.3), w(1, 0.3), w(1, 0.32), w(0, 0.32)]} fill={D} />
        <Poly p={[w(0.3, 0), w(0.74, 0), w(0.74, 0.8), w(0.3, 0.8)]} fill={D} />
        <Poly p={[w(0.34, 0), w(0.7, 0), w(0.7, 0.77), w(0.34, 0.77)]} fill={M} />
        <Poly p={[w(0.39, 0.38), w(0.65, 0.38), w(0.65, 0.72), w(0.39, 0.72)]} fill={D} />
        <Poly p={[w(0.39, 0.06), w(0.65, 0.06), w(0.65, 0.3), w(0.39, 0.3)]} fill={L} />
      </g>
    )
  }
  return {
    back: (
      <>
        <rect width="1600" height="1000" fill={D} />
        {side(0)}
        {side(1)}
        <rect x={far.x0} y={far.y0} width={840} height={850} fill={L} />
        <rect x={far.x0} y="596" width="840" height="240" fill={M} />
        <rect x={far.x0} y="590" width="840" height="10" fill={D} />
        <Poly p={[[far.x0, far.y1], [far.x1, far.y1], out(far.x1, far.y1), out(far.x0, far.y1)]} fill={P} />
        {range(4).map((r) =>
          range(8).map((c) =>
            (r + c) % 2 ? <Poly key={`${r}-${c}`} p={[at(floor[c], depth[r]), at(floor[c + 1], depth[r]), at(floor[c + 1], depth[r + 1]), at(floor[c], depth[r + 1])]} fill={D} /> : null
          )
        )}
        <rect x="452" y="30" width="696" height="800" fill={D} />
        <rect x="470" y="48" width="660" height="782" fill={K} />
        <rect x="484" y="62" width="632" height="768" fill={M} />
        <rect x="545" y="650" width="510" height="136" fill={D} />
        <rect x="557" y="662" width="486" height="112" fill={M} />
      </>
    ),
    glow: (
      <>
        <defs>
          <radialGradient id={`${id}g`} cx="0.72" cy="0.8" r="0.95">
            <stop offset="0" stopColor="#fffef8" />
            <stop offset="0.45" stopColor={P} />
            <stop offset="1" stopColor={L} />
          </radialGradient>
          <filter id={`${id}b`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
          <clipPath id={`${id}c`}>
            <rect x={GLASS.x} y={GLASS.y} width={GLASS.w} height={GLASS.h} />
          </clipPath>
        </defs>
        <Halo id={`${id}h`} x={800} y={370} r={640} strength={0.42} />
        <Fall id={`${id}f`} from={[545, 1055]} to={[330, 1270]} y0={836} y1={1000} strength={0.55} />
        <rect x={GLASS.x - 10} y={GLASS.y - 10} width={GLASS.w + 20} height={GLASS.h + 20} fill={K} />
        <rect x={GLASS.x} y={GLASS.y} width={GLASS.w} height={GLASS.h} fill={`url(#${id}g)`} />
        {/* what stands behind the frosted glass: a desk lamp, a stack of paper, the bars of a blind */}
        <g clipPath={`url(#${id}c)`}>
          <g filter={`url(#${id}b)`}>
            {range(7).map((i) => (
              <rect key={i} x="545" y={150 + i * 30} width="190" height="9" fill={M} opacity="0.35" />
            ))}
            <path d="M905 600V516l52-54" fill="none" stroke={D} strokeWidth="13" opacity="0.75" />
            <path d="M880 470l70-48 62 66-20 14z" fill={B} />
            <rect x="860" y="574" width="96" height="30" fill={D} opacity="0.8" />
            <rect x="620" y="560" width="150" height="40" fill={M} opacity="0.6" />
          </g>
        </g>
        <circle cx="1087" cy="616" r="15" fill={L} />
        <circle cx="1083" cy="611" r="6" fill={P} />
      </>
    ),
  }
}

// ---- the office wall ----------------------------------------------------

function office(id) {
  return {
    back: (
      <>
        <rect width="1600" height="1000" fill={P} />
        <rect y="54" width="1600" height="10" fill={M} />
        <rect y="648" width="1600" height="230" fill={L} />
        <rect y="640" width="1600" height="14" fill={M} />
        {range(9).map((i) => (
          <rect key={i} x={30 + i * 190} y="684" width="150" height="150" fill="none" stroke={M} strokeWidth="6" />
        ))}
        <rect y="862" width="1600" height="26" fill={D} />
        <rect y="888" width="1600" height="112" fill={M} />
        {/* a radiator under the blind's light */}
        {range(11).map((i) => (
          <rect key={i} x={1130 + i * 30} y="690" width="22" height="176" rx="11" fill={D} />
        ))}
        <rect x="1122" y="712" width="346" height="12" fill={K} />
        <rect x="1122" y="832" width="346" height="12" fill={K} />
      </>
    ),
    // somebody standing at the window: a plain outline, the same for everyone
    cast: <path d="M560 1000C566 820 584 700 690 662C738 646 748 628 746 600C716 572 704 530 708 486C714 424 752 392 800 392C848 392 886 424 892 486C896 530 884 572 854 600C852 628 862 646 910 662C1016 700 1034 820 1040 1000Z" fill={K} opacity="0.72" />,
    glow: (
      <>
        <Halo id={`${id}h`} x={196} y={764} r={300} strength={0.4} />
        <Fall id={`${id}f`} from={[122, 262]} to={[20, 380]} y0={742} y1={900} strength={0.7} />
      </>
    ),
    fore: (
      <>
        <rect y="896" width="1600" height="104" fill={K} />
        <path d="M118 742q74-96 148 0z" fill={B} />
        <path d="M188 742h9v120h-9zM142 862h100v36H142z" fill={K} />
        <path d="M560 896v-22h210v22zM590 874v-16h170v16zM576 858v-14h196v14z" fill={K} />
        <path d="M1240 1000V742q0-34 34-34h170q34 0 34 34v258z" fill={K} />
        <path d="M1212 806h24v110h-24zM1482 806h24v110h-24z" fill={K} />
      </>
    ),
  }
}

// ---- the desk from above ------------------------------------------------

function desk(id) {
  return {
    back: (
      <>
        <rect width="1600" height="1000" fill={M} />
        {range(16).map((i) => (
          <path key={i} d={`M0 ${30 + i * 64}q400 ${chance(i) * 40 - 20} 800 0t800 ${chance(i, 2) * 30 - 15}`} fill="none" stroke={D} strokeWidth={2 + chance(i, 3) * 4} opacity="0.6" />
        ))}
        <g transform="rotate(-1.5 760 440)">
          <rect x="40" y="30" width="1440" height="800" fill={D} />
          <rect x="62" y="52" width="1396" height="756" fill="#38383b" />
          {[[62, 52, 0], [1458, 52, 90], [1458, 808, 180], [62, 808, 270]].map(([x, y, r]) => (
            <path key={r} d="M0 0h130L0 130z" transform={`translate(${x} ${y}) rotate(${r})`} fill={L} />
          ))}
        </g>
        <g transform="rotate(8 1480 760)">
          <rect x="1330" y="560" width="300" height="400" fill={L} />
          <rect x="1316" y="546" width="300" height="400" fill={P} />
          {range(9).map((i) => (
            <rect key={i} x="1346" y={590 + i * 34} width={220 - chance(i) * 90} height="6" fill={M} />
          ))}
        </g>
      </>
    ),
    glow: (
      <>
        <Halo id={`${id}h`} x={690} y={360} r={760} strength={0.34} />
        <circle cx="1392" cy="86" r="150" fill={K} />
        <circle cx="1392" cy="86" r="128" fill={B} />
        <circle cx="1392" cy="86" r="60" fill={K} opacity="0.35" />
        <path d="M1392 72h260v28h-260z" fill={K} />
      </>
    ),
  }
}

// ---- eight places for cases ---------------------------------------------

function corner(id) {
  const windows = (x, y, cols, rows, w, h, gx, gy, seed) =>
    range(rows * cols).map((i) => {
      const lit = chance(i, seed) > 0.86
      return <rect key={`${seed}-${i}`} x={x + (i % cols) * gx} y={y + Math.floor(i / cols) * gy} width={w} height={h} fill={lit ? P : D} />
    })
  return {
    back: (
      <>
        <rect width="1600" height="1000" fill={D} />
        <rect x="880" y="120" width="260" height="600" fill="#3a3a3d" />
        <rect x="1130" y="40" width="200" height="680" fill={M} />
        {windows(1156, 80, 4, 9, 24, 40, 42, 66, 5)}
        <rect x="0" y="0" width="760" height="712" fill={L} />
        <rect x="700" y="0" width="60" height="712" fill={M} />
        {windows(64, 60, 4, 3, 92, 130, 164, 180, 1)}
        {range(12).map((i) => (
          <rect key={i} x={64 + (i % 4) * 164 - 10} y={60 + Math.floor(i / 4) * 180 + 130} width="112" height="12" fill={P} />
        ))}
        <rect y="566" width="764" height="16" fill={D} />
        <rect x="60" y="600" width="300" height="112" fill={D} />
        <rect x="430" y="596" width="120" height="116" fill={D} />
        <rect y="712" width="1600" height="60" fill={L} />
        <rect y="764" width="1600" height="14" fill={P} />
        <rect y="778" width="1600" height="222" fill={M} />
        {range(26).map((i) => (
          <rect key={i} x={chance(i, 9) * 1600} y={800 + chance(i, 8) * 170} width={60 + chance(i, 7) * 150} height="4" fill={i % 3 ? L : P} />
        ))}
      </>
    ),
    cast: <path d="M596 1000V330h10v670zM560 330h84l-18-40h-48z" fill={K} opacity="0.6" />,
    glow: (
      <>
        <Fall id={`${id}f`} from={[556, 640]} to={[250, 950]} y0={232} y1={800} strength={0.62} />
        <Halo id={`${id}h`} x={598} y={222} r={250} strength={0.75} />
        <radialGradient id={`${id}p`}>
          <stop offset="0" stopColor={P} stopOpacity="0.85" />
          <stop offset="0.6" stopColor={P} stopOpacity="0.4" />
          <stop offset="1" stopColor={P} stopOpacity="0" />
        </radialGradient>
        <ellipse cx="600" cy="772" rx="420" ry="62" fill={`url(#${id}p)`} />
        {range(9).map((i) => (
          <rect key={i} x={540 + chance(i, 4) * 120} y={822 + i * 18} width={30 + chance(i, 5) * 70} height="6" fill={P} opacity={0.6 - i * 0.055} />
        ))}
      </>
    ),
    fore: (
      <>
        <path d="M592 236h16v560h-16zM578 760h44v44h-44zM584 420h32v14h-32z" fill={K} />
        <path d="M550 232l20-44h60l20 44z" fill={B} />
        <path d="M566 188h68l-34-34z" fill={K} />
        <path d="M0 150Q420 260 800 190T1600 120" fill="none" stroke={K} strokeWidth="5" />
        <path d="M0 90Q500 210 900 130T1600 50" fill="none" stroke={K} strokeWidth="4" />
        <path d="M960 850v-90q0-46 40-46t40 46v90zM946 770h108v18H946zM982 716v-20h36v20z" fill={K} />
      </>
    ),
  }
}

function stairs(id) {
  // One continuous spiral. The radius shrinks by a third with every turn.
  const c = [600, 430]
  const per = 30
  const total = per * 5.2
  const r = (i) => 760 * Math.pow(0.645, i / per)
  const at = (i, k) => {
    const a = (i / per) * Math.PI * 2 + 0.5
    return [c[0] + Math.cos(a) * r(i) * k, c[1] + Math.sin(a) * r(i) * k * 0.94]
  }
  const steps = range(Math.floor(total))
  const shade = (i) => {
    const a = (i / per) * Math.PI * 2 + 0.5
    const lit = Math.cos(a - 3.9) * 0.5 + 0.5 + (i % 2 ? 0.16 : -0.1)
    return lit > 0.86 ? P : lit > 0.52 ? L : lit > 0.22 ? M : D
  }
  return {
    back: (
      <>
        <rect width="1600" height="1000" fill={L} />
        {range(14).map((i) => (
          <rect key={i} x={i * 122} y="0" width="6" height="1000" fill={M} />
        ))}
        <circle cx={c[0]} cy={c[1]} r="770" fill={D} />
        {steps.map((i) => (
          <Poly key={i} p={[at(i, 1), at(i + 1.04, 1), at(i + 1.04, 0.79), at(i, 0.79)]} fill={shade(i)} />
        ))}
        {/* the drop between two turns, and its balusters */}
        {steps.map((i) => (
          <Poly key={`d${i}`} p={[at(i, 0.79), at(i + 1.04, 0.79), at(i + 1.04, 0.64), at(i, 0.64)]} fill={K} />
        ))}
        {steps.map((i) => {
          const [a, b] = [at(i + 0.5, 0.79), at(i + 0.5, 0.715)]
          return <line key={`b${i}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={L} strokeWidth={r(i) / 130} />
        })}
        <polyline points={pts(range(Math.floor(total * 2)).map((i) => at(i / 2, 0.715)))} fill="none" stroke={P} strokeWidth="5" />
      </>
    ),
    glow: (
      <>
        <Halo id={`${id}h`} x={c[0]} y={c[1]} r={420} strength={0.75} />
        <circle cx={c[0]} cy={c[1]} r="40" fill={P} />
        <circle cx={c[0]} cy={c[1]} r="17" fill={B} />
      </>
    ),
    fore: <path d="M-10 1010V690Q190 850 560 880T1610 760V1010z" fill={K} />,
  }
}

function platform(id) {
  const v = [560, 500]
  const near = [[-240, 40], [-240, 1040]]
  const side = (t, h) => {
    const a = toward(near[0], v, t)
    const b = toward(near[1], v, t)
    return [a[0], b[1] + (a[1] - b[1]) * h]
  }
  const stops = [0.1, 0.34, 0.5, 0.62, 0.71, 0.78, 0.835]
  const columns = [0, 0.38, 0.6, 0.735, 0.82]
  return {
    back: (
      <>
        <rect width="1600" height="1000" fill={D} />
        <Poly p={[v, [1600, 640], [1600, 1000], [-400, 1160]]} fill={L} />
        <Poly p={[v, [-240, 1040], [-90, 1040]]} fill={P} />
        {range(6).map((i) => (
          <line key={i} x1={v[0]} y1={v[1]} x2={260 + i * 300} y2="1040" stroke={M} strokeWidth="3" />
        ))}
        {/* the roof and its ribs */}
        <Poly p={[v, [60, -420], [1700, -420], [1700, 120]]} fill={M} />
        {[0, 0.3, 0.5, 0.64, 0.74, 0.81].map((t) => {
          const a = toward([60, -420], v, t)
          const b = toward([1700, 120], v, t)
          const c = toward([1700, -420], v, t)
          const w = 40 * (1 - t)
          return <path key={t} d={`M${a}L${c}L${b}L${b[0]} ${b[1] + w}L${c[0] - w} ${c[1] + w}L${a[0]} ${a[1] + w}z`} fill={D} />
        })}
        <Poly p={[side(0, 0.02), side(0.93, 0.02), side(0.93, 0.98), side(0, 0.98)]} fill={M} />
        <Poly p={[side(0, 0.3), side(0.93, 0.3), side(0.93, 0.36), side(0, 0.36)]} fill={L} />
        <Poly p={[side(0, 0.9), side(0.93, 0.9), side(0.93, 0.98), side(0, 0.98)]} fill={D} />
        <Poly p={[side(0, 0.02), side(0.93, 0.02), side(0.93, 0.12), side(0, 0.12)]} fill={K} />
      </>
    ),
    cast: (
      <>
        {columns.slice(0, 3).map((t) => {
          const [x, y] = toward([1310, 960], v, t)
          const w = 46 * (1 - t)
          return <path key={t} d={`M${x} ${y}h${w}l${-520 * (1 - t)} ${240 * (1 - t)}h${-w * 2}z`} fill={K} opacity="0.7" />
        })}
      </>
    ),
    glow: (
      <>
        {stops.map((t, i) => {
          const u = t + (1 - t) * 0.17
          return (
            <g key={t}>
              <Poly p={[side(t, 0.44), side(u, 0.44), side(u, 0.8), side(t, 0.8)]} fill={i === 2 ? L : P} />
              <Poly p={[side(t, 0.44), side(u, 0.44), side(u, 0.53), side(t, 0.53)]} fill={L} />
            </g>
          )
        })}
        <Fall id={`${id}s`} from={[120, 500]} to={[-100, 660]} y0={690} y1={1000} strength={0.4} />
        {[0.1, 0.45, 0.65, 0.77].map((t, i) => {
          const [x, y] = toward([1000, 40], v, t)
          const k = 1 - t
          return (
            <g key={t}>
              <Fall id={`${id}l${i}`} from={[x - 34 * k, x + 34 * k]} to={[x - 260 * k, x + 260 * k]} y0={y + 60 * k} y1={y + 780 * k} strength={0.5} />
              <Halo id={`${id}h${i}`} x={x} y={y + 54 * k} r={170 * k} strength={0.75} />
              <path d={`M${x - 40 * k} ${y + 56 * k}h${80 * k}l${-22 * k} ${-36 * k}h${-36 * k}z`} fill={K} />
              <rect x={x - 4 * k} y={y - 120 * k} width={8 * k} height={150 * k} fill={K} />
            </g>
          )
        })}
      </>
    ),
    fore: (
      <>
        {columns.map((t) => {
          const [x, y] = toward([1310, 960], v, t)
          const [, top] = toward([1310, -160], v, t)
          const k = 1 - t
          return (
            <g key={t}>
              <rect x={x} y={top} width={46 * k} height={y - top} fill={K} />
              <rect x={x - 16 * k} y={y - 60 * k} width={78 * k} height={60 * k} fill={K} />
              <path d={`M${x} ${top + 330 * k}q${-10 * k} ${-190 * k} ${-190 * k} ${-210 * k}v${-24 * k}h${430 * k}v${24 * k}q${-184 * k} ${20 * k} ${-194 * k} ${210 * k}z`} fill={K} />
            </g>
          )
        })}
        {/* the platform clock: hands only, and no figures to read a date into */}
        <rect x="726" y="150" width="8" height="90" fill={K} />
        <circle cx="730" cy="280" r="60" fill={K} />
        <circle cx="730" cy="280" r="50" fill={B} />
        <path d="M730 280V244M730 280l26 14" stroke={K} strokeWidth="7" strokeLinecap="round" />
      </>
    ),
  }
}

function quay(id) {
  const lattice = (x0, y0, x1, y1, w, n) => {
    const dx = (x1 - x0) / n
    const dy = (y1 - y0) / n
    const len = Math.hypot(dx, dy)
    const [nx, ny] = [(-dy / len) * w, (dx / len) * w]
    let d = `M${x0} ${y0}L${x1} ${y1}M${x0 + nx} ${y0 + ny}L${x1 + nx} ${y1 + ny}`
    for (let i = 0; i < n; i++) d += `M${x0 + dx * i} ${y0 + dy * i}L${x0 + dx * (i + 1) + nx} ${y0 + dy * (i + 1) + ny}M${x0 + dx * i + nx} ${y0 + dy * i + ny}L${x0 + dx * (i + 1)} ${y0 + dy * (i + 1)}`
    return d
  }
  return {
    back: (
      <>
        <rect width="1600" height="1000" fill={M} />
        <rect y="60" width="1600" height="70" fill="#5a5a5d" />
        <rect y="190" width="1600" height="50" fill="#5a5a5d" />
        <circle cx="900" cy="210" r="86" fill={P} />
        <rect x="780" y="196" width="260" height="20" fill={M} />
        <rect x="830" y="236" width="180" height="12" fill={M} />
        {range(15).map((i) => (
          <rect key={i} x={i * 110} y={520 - chance(i, 3) * 90} width="114" height="130" fill={D} />
        ))}
        <rect y="590" width="1600" height="410" fill={D} />
        {range(44).map((i) => {
          const y = 604 + i * 8
          const w = 30 + chance(i, 6) * (60 + i * 5)
          return <rect key={i} x={900 - w / 2 + (chance(i, 2) - 0.5) * (30 + i * 4)} y={y} width={w} height="4" fill={P} />
        })}
        {range(40).map((i) => (
          <rect key={`w${i}`} x={chance(i, 12) * 1600} y={600 + chance(i, 13) * 260} width={50 + chance(i, 14) * 130} height="3" fill={M} />
        ))}
        {/* the ship */}
        <path d="M-40 400H560l70 40-46 236H-40z" fill={L} />
        <path d="M-40 560H606l-22 116H-40z" fill={D} />
        <rect x="40" y="280" width="350" height="124" fill={P} />
        <rect x="80" y="196" width="220" height="88" fill={L} />
        <path d="M150 60h100l8 140H142z" fill={M} />
        <rect x="146" y="92" width="108" height="26" fill={D} />
        <path d="M470 120v282M470 130L300 280M470 130L600 418" stroke={D} strokeWidth="6" fill="none" />
      </>
    ),
    cast: <path d={lattice(1180, 760, 700, -20, 40, 12)} stroke={K} strokeWidth="9" fill="none" opacity="0.6" />,
    glow: (
      <>
        {range(5).map((i) => (
          <g key={i}>
            <circle cx={70 + i * 105} cy="486" r="25" fill={K} />
            <circle cx={70 + i * 105} cy="486" r="17" fill={P} />
          </g>
        ))}
        {range(4).map((i) => (
          <rect key={i} x={68 + i * 80} y="310" width="50" height="36" fill={i === 2 ? M : P} />
        ))}
        {range(3).map((i) => (
          <rect key={`b${i}`} x={104 + i * 64} y="222" width="40" height="28" fill={P} />
        ))}
        <Halo id={`${id}h`} x={470} y={112} r={150} strength={0.6} />
        <circle cx="470" cy="112" r="14" fill={B} />
        {range(16).map((i) => (
          <rect key={`r${i}`} x={60 + (i % 5) * 105 + chance(i, 21) * 30} y={690 + Math.floor(i / 5) * 26 + chance(i, 22) * 10} width={26 + chance(i, 23) * 34} height="5" fill={P} opacity="0.6" />
        ))}
      </>
    ),
    fore: (
      <>
        <path d={lattice(1230, 860, 1230, 120, 64, 11)} stroke={K} strokeWidth="11" fill="none" />
        <path d={lattice(1230, 150, 640, 6, 34, 13)} stroke={K} strokeWidth="9" fill="none" />
        <path d="M1130 96h170v96h-170z" fill={K} />
        <path d="M694 26v350" stroke={K} strokeWidth="5" />
        <path d="M676 376h36v26l-18 26-18-26z" fill={K} />
        <path d="M0 826h1600v174H0z" fill={K} />
        <path d="M690 826v-66q-26-6-26-26t26-20h70q26 0 26 20t-26 26v66z" fill={K} />
        <path d="M584 676Q600 800 704 772" stroke={K} strokeWidth="11" fill="none" />
      </>
    ),
  }
}

function lift(id) {
  const leaf = (x, w) => (
    <g key={x}>
      <rect x={x} y="250" width={w} height="560" fill={L} />
      <rect x={x + 16} y="270" width={Math.max(0, w - 32)} height="520" fill="none" stroke={D} strokeWidth="5" />
      {range(5).map((i) => (
        <path key={i} d={`M${x + 16} ${790 - i * 92}L${x + w / 2} ${690 - i * 92}L${x + w - 16} ${790 - i * 92}`} fill="none" stroke={i % 2 ? M : D} strokeWidth="7" />
      ))}
    </g>
  )
  const dial = (x, turn, needle) => (
    <>
      <path d={`M${x - 150} 196a150 150 0 0 1 300 0z`} fill={D} />
      <path d={`M${x - 126} 184a126 126 0 0 1 252 0z`} fill={P} />
      {range(9).map((i) => {
        const a = Math.PI * (1 - i / 8)
        return <circle key={i} cx={x + Math.cos(a) * 102 * (i % 8 ? 1 : 0.98)} cy={180 - Math.sin(a) * 102 - (i % 8 ? 0 : 6)} r="7" fill={D} />
      })}
      <path d="M-6 0L0-88L6 0z" transform={`translate(${x} 184) rotate(${turn})`} fill={needle} />
    </>
  )
  return {
    back: (
      <>
        <rect width="1600" height="1000" fill={L} />
        {range(7).map((i) => (
          <rect key={i} x={i * 250 - 40} y="0" width="60" height="810" fill={P} />
        ))}
        {range(7).map((i) => (
          <rect key={i} x={i * 250 - 14} y="0" width="8" height="810" fill={M} />
        ))}
        <rect x="190" y="216" width="440" height="596" fill={D} />
        <rect x="690" y="216" width="440" height="596" fill={D} />
        {leaf(210, 198)}
        {leaf(412, 198)}
        {dial(410, -48, K)}
        <rect y="808" width="1600" height="192" fill={P} />
        {range(3).map((r) =>
          range(18).map((c) => ((r + c) % 2 ? <Poly key={`${r}-${c}`} p={[[-800 + c * 180 + (800 - (-800 + c * 180)) * 0.3 * (1 - r / 3), 808 + r * 64], [-800 + (c + 1) * 180 + (800 - (-800 + (c + 1) * 180)) * 0.3 * (1 - r / 3), 808 + r * 64], [-800 + (c + 1) * 180 + (800 - (-800 + (c + 1) * 180)) * 0.3 * (1 - (r + 1) / 3), 872 + r * 64], [-800 + c * 180 + (800 - (-800 + c * 180)) * 0.3 * (1 - (r + 1) / 3), 872 + r * 64]]} fill={D} /> : null))
        )}
        <rect x="646" y="430" width="30" height="80" fill={D} />
      </>
    ),
    cast: <path d="M330 830V470l-70-120 80 60 10-150 26 150 90-70-80 130v360zM280 830h120l-14 130H294z" fill={K} opacity="0.55" />,
    glow: (
      <>
        <rect x="710" y="250" width="400" height="560" fill={P} />
        <rect x="760" y="250" width="300" height="470" fill="#fbfaf5" />
        <path d="M760 720L710 810H1110L1060 720z" fill={L} />
        <rect x="760" y="560" width="300" height="10" fill={M} />
        <rect x="710" y="250" width="86" height="560" fill={M} />
        <rect x="1024" y="250" width="86" height="560" fill={M} />
        <path d="M796 250v560M1024 250v560" stroke={K} strokeWidth="6" />
        <Halo id={`${id}h`} x={910} y={520} r={520} strength={0.35} />
        <Fall id={`${id}f`} from={[796, 1024]} to={[620, 1200]} y0={810} y1={1000} strength={0.75} />
        {dial(910, 32, 'var(--brass)')}
        <circle cx="661" cy="452" r="9" fill={P} />
      </>
    ),
    fore: (
      <>
        <path d="M126 1000l-24-170h176l-24 170z" fill={K} />
        {range(11).map((i) => {
          const a = -Math.PI * (0.06 + (i / 10) * 0.88)
          const [x, y] = [190 + Math.cos(a) * 270, 640 + Math.sin(a) * 250]
          return <path key={i} d={`M190 836Q${190 + Math.cos(a) * 60} ${560 + Math.sin(a) * 100} ${x} ${y + 90}Q${190 + Math.cos(a) * 150} ${600 + Math.sin(a) * 170} 178 836z`} fill={K} />
        })}
      </>
    ),
  }
}

function roof(id) {
  const block = (x, w, top, fill, seed) => (
    <g key={x}>
      <rect x={x} y={top} width={w} height={900 - top} fill={fill} />
      {range(Math.floor(w / 34) * 9).map((i) => {
        const cols = Math.floor(w / 34)
        const lit = chance(i, seed) > 0.72
        return <rect key={i} x={x + 14 + (i % cols) * 33} y={top + 26 + Math.floor(i / cols) * 44} width="13" height="22" fill={lit ? P : K} opacity={lit ? 1 : 0.5} />
      })}
    </g>
  )
  return {
    back: (
      <>
        <rect width="1600" height="1000" fill={D} />
        {[[0, 170, 380], [150, 120, 250], [260, 190, 440], [640, 150, 330], [780, 110, 170], [880, 180, 400], [1050, 150, 230], [1190, 210, 350], [1390, 230, 280]].map(([x, w, t], i) => block(x, w, t, i % 2 ? M : '#4a4a4d', i + 1))}
        <rect y="700" width="1600" height="300" fill={L} />
        <rect y="690" width="1600" height="22" fill={P} />
        {/* the tank */}
        <path d="M330 262q150-128 300 0z" fill={L} />
        <rect x="344" y="262" width="272" height="250" fill={P} />
        {range(9).map((i) => (
          <rect key={i} x={344 + i * 31} y="262" width="5" height="250" fill={M} />
        ))}
        <rect x="330" y="300" width="300" height="9" fill={D} />
        <rect x="330" y="384" width="300" height="9" fill={D} />
        <rect x="330" y="468" width="300" height="9" fill={D} />
        <rect x="326" y="512" width="308" height="20" fill={D} />
        <path d="M352 532L336 760M608 532l16 228M480 532v228M344 640h270M352 532l266 226M608 532L342 758" stroke={D} strokeWidth="13" fill="none" />
        {/* the stair head */}
        <path d="M1010 712V500l210-54v266z" fill={P} />
        <rect x="1080" y="556" width="92" height="156" fill={D} />
      </>
    ),
    cast: <path d="M700 1000L640 512h230l110 488zM660 512q100-90 200 0z" fill={K} opacity="0.55" />,
    glow: (
      <>
        <Halo id={`${id}h`} x={820} y={770} r={360} strength={0.5} />
        <path d="M690 850l70-120h190l70 120z" fill={P} />
        <path d="M690 850l70-120h190l70 120zM772 730l-24 120M860 730v120M940 730l30 120M722 792h264" fill="none" stroke={K} strokeWidth="9" />
        <Halo id={`${id}b`} x={1126} y={520} r={150} strength={0.7} />
        <circle cx="1126" cy="524" r="14" fill={B} />
      </>
    ),
    fore: (
      <>
        <path d="M0 900h1600v100H0z" fill={K} />
        <path d="M170 900V610h84v290zM156 610h112v-24H156z" fill={K} />
        <path d="M640 900V210M560 250h160M580 300h120M596 350h88" stroke={K} strokeWidth="8" fill="none" />
        <path d="M640 260Q300 420 0 330" stroke={K} strokeWidth="4" fill="none" />
        <path d="M640 260Q1100 420 1600 300" stroke={K} strokeWidth="4" fill="none" />
      </>
    ),
  }
}

function cafe(id) {
  return {
    back: (
      <>
        <rect width="1600" height="1000" fill={M} />
        {range(14).map((r) =>
          range(18).map((c) => (chance(r, c) > 0.45 ? <rect key={`${r}-${c}`} x={c * 96 - (r % 2) * 48} y={r * 34} width="88" height="27" fill="#77777a" /> : null))
        )}
        {range(5).map((i) => (
          <g key={i}>
            <rect x={90 + i * 300} y="-40" width="150" height="190" fill={D} />
            <rect x={76 + i * 300} y="150" width="178" height="16" fill={L} />
          </g>
        ))}
        <rect x="170" y="270" width="940" height="520" fill={D} />
        <rect x="1180" y="300" width="200" height="490" fill={D} />
        <rect x="1206" y="326" width="148" height="300" fill={K} />
        <rect y="790" width="1600" height="50" fill={L} />
        <rect y="838" width="1600" height="12" fill={P} />
        <rect y="850" width="1600" height="150" fill={D} />
      </>
    ),
    glow: (
      <>
        <Halo id={`${id}h`} x={640} y={540} r={720} strength={0.34} />
        <rect x="200" y="360" width="880" height="330" fill={P} />
        <rect x="200" y="360" width="880" height="96" fill={L} />
        <rect x="256" y="480" width="300" height="8" fill={M} />
        {range(8).map((i) => (
          <path key={i} d={`M${266 + i * 36} 480v-24h22v24z`} fill={i % 3 ? M : D} />
        ))}
        <rect x="700" y="470" width="150" height="100" fill={L} />
        <rect x="724" y="440" width="102" height="30" fill={M} />
        {[380, 640, 900].map((x, i) => (
          <g key={x}>
            <Fall id={`${id}l${i}`} from={[x - 30, x + 30]} to={[x - 120, x + 120]} y0={430} y1={600} strength={0.9} />
            <rect x={x - 3} y="360" width="6" height="46" fill={K} />
            <path d={`M${x - 42} 432q42-60 84 0z`} fill={i === 1 ? B : K} />
          </g>
        ))}
        <rect x="200" y="590" width="880" height="22" fill={K} />
        <rect x="200" y="612" width="880" height="78" fill={D} />
        {[300, 430, 560, 690, 820, 950].map((x) => (
          <path key={x} d={`M${x} 640h66v12h-26v38h-14v-38h-26z`} fill={K} />
        ))}
        <path d="M486 590v-26h34v26zM520 570h10v12h-10z" fill={K} />
        <path d="M494 360h9v330h-9zM784 360h9v330h-9z" fill={K} />
        <Fall id={`${id}f`} from={[200, 1080]} to={[60, 1220]} y0={792} y1={960} strength={0.55} />
        {range(24).map((i) => (
          <rect key={`r${i}`} x={220 + chance(i, 31) * 820} y={862 + chance(i, 32) * 110} width={30 + chance(i, 33) * 90} height="5" fill={P} opacity="0.5" />
        ))}
      </>
    ),
    fore: (
      <>
        {/* the awning */}
        <path d="M150 270H1130L1180 372H100z" fill={K} />
        {range(9).map((i) => (
          <path key={i} d={`M${204 + i * 109} 270h54l${(i - 4) * 5.5 + 3} 102h-60z`} fill={L} opacity="0.5" />
        ))}
        {range(18).map((i) => (
          <circle key={i} cx={130 + i * 60} cy="372" r="30" fill={K} />
        ))}
        <path d="M1470 1000V360h30v640zM1430 360h110l-20-60h-70z" fill={K} />
      </>
    ),
  }
}

function viaduct(id) {
  const v = [610, 560]
  // an arch of a given size around the vanishing point: a pier either side and a round head
  const arch = (k) => {
    const [l, r, spring, base] = [v[0] - 430 * k, v[0] + 430 * k, v[1] - 110 * k, v[1] + 330 * k]
    return `M${l} ${base}V${spring}A${430 * k} ${430 * k} 0 0 1 ${r} ${spring}V${base}z`
  }
  const sizes = range(7).map((i) => Math.pow(0.7, i))
  return {
    back: (
      <>
        <rect width="1600" height="1000" fill={L} />
        {range(20).map((r) =>
          range(14).map((c) => (chance(r + 40, c) > 0.5 ? <rect key={`${r}-${c}`} x={c * 130 - (r % 2) * 65} y={r * 46} width="122" height="38" fill={chance(r, c + 9) > 0.5 ? '#b9b8b3' : '#98979a'} /> : null))
        )}
        <rect y="890" width="1600" height="110" fill={M} />
        {sizes.map((k, i) => (
          <g key={k}>
            <path d={arch(k * 1.07)} fill={P} />
            <path d={arch(k)} fill={[D, M, D, M, D, M, P][i]} />
            {/* the lit inside face of each pier */}
            {i < 6 && <path d={`M${v[0] - 430 * k} ${v[1] + 330 * k}V${v[1] - 110 * k}Q${v[0] - 425 * k} ${v[1] - 250 * k} ${v[0] - 380 * k} ${v[1] - 310 * k}L${v[0] - 330 * k} ${v[1] - 200 * k}V${v[1] + 250 * k}z`} fill={i % 2 ? P : L} />}
          </g>
        ))}
      </>
    ),
    cast: (
      <>
        <path d="M250 1000l240-420h90L460 1000zM820 1000L700 590h70l240 410z" fill={K} opacity="0.55" />
      </>
    ),
    glow: (
      <>
        <Halo id={`${id}h`} x={v[0]} y={v[1]} r={420} strength={0.85} />
        <path d={arch(0.118)} fill="#fffef8" />
        <Fall id={`${id}f`} from={[v[0] - 40, v[0] + 40]} to={[v[0] - 330, v[0] + 330]} y0={v[1] + 40} y1={1000} strength={0.7} />
        <Halo id={`${id}b`} x={610} y={268} r={170} strength={0.6} />
      </>
    ),
    fore: (
      <>
        <path d="M607 128h6v104h-6zM584 232h52l12 20h-76zM584 300h52v12h-52z" fill={K} />
        <path d="M588 252h44l-6 48h-32z" fill={B} />
        <path d="M0 960h1600v40H0z" fill={K} />
        <path d="M0 0h70v1000H0z" fill={K} />
      </>
    ),
  }
}

// ---- cabinet, records room, window --------------------------------------

function cabinet(id) {
  return {
    back: (
      <>
        <rect width="1600" height="1000" fill={L} />
        <rect y="760" width="1600" height="240" fill={M} />
        <rect y="748" width="1600" height="16" fill={D} />
        {range(3).map((i) => (
          <g key={i}>
            <rect x={1120 + i * 170} y="330" width="150" height="420" fill={M} />
            <rect x={1132 + i * 170} y="344" width="126" height="110" fill={D} />
            <rect x={1132 + i * 170} y="468" width="126" height="110" fill={D} />
            <rect x={1132 + i * 170} y="592" width="126" height="110" fill={D} />
          </g>
        ))}
      </>
    ),
    glow: (
      <>
        <Fall id={`${id}f`} from={[520, 640]} to={[120, 1040]} y0={52} y1={860} strength={0.4} />
        <Halo id={`${id}h`} x={580} y={52} r={420} strength={0.5} />
        <path d="M510 56q70-84 140 0z" fill={B} />
        <rect x="577" y="-60" width="6" height="80" fill={K} />
      </>
    ),
  }
}

function records(id) {
  return {
    back: (
      <>
        <rect width="1600" height="1000" fill={M} />
        {range(5).map((i) => (
          <rect key={i} x={i * 400 - 60} y="0" width="30" height="800" fill={D} />
        ))}
        <rect y="820" width="1600" height="180" fill={D} />
      </>
    ),
    glow: (
      <>
        <Halo id={`${id}h`} x={620} y={400} r={620} strength={0.3} />
      </>
    ),
  }
}

function office2(id) {
  const [x, y, w, h] = [210, 60, 800, 640]
  return {
    back: (
      <>
        <rect width="1600" height="1000" fill={L} />
        <rect y="800" width="1600" height="200" fill={M} />
        <rect x={x - 46} y={y - 60} width={w + 92} height={h + 110} fill={P} />
        <rect x={x - 80} y={y + h + 44} width={w + 160} height="30" fill={P} />
        <rect x={x - 80} y={y + h + 74} width={w + 160} height="12" fill={M} />
      </>
    ),
    glow: (
      <>
        <defs>
          <clipPath id={`${id}c`}>
            <rect x={x} y={y} width={w} height={h} />
          </clipPath>
          <filter id={`${id}s`}>
            <feGaussianBlur stdDeviation="2.5" />
          </filter>
        </defs>
        <rect x={x} y={y} width={w} height={h} fill="#46464a" />
        <g clipPath={`url(#${id}c)`} filter={`url(#${id}s)`}>
          {range(12).map((i) => {
            const top = 260 + chance(i, 41) * 260
            const bx = x - 20 + i * 72
            return (
              <g key={i}>
                <rect x={bx} y={top} width="82" height="500" fill={i % 2 ? D : '#1b1b1d'} />
                {range(18).map((n) => (chance(n, i + 50) > 0.62 ? <rect key={n} x={bx + 10 + (n % 3) * 23} y={top + 22 + Math.floor(n / 3) * 40} width="13" height="18" fill={i === 5 && n === 7 ? B : P} /> : null))}
              </g>
            )
          })}
          <rect x={x + 370} y={278} width="13" height="18" fill={B} />
          <circle cx={x + 590} cy={170} r="44" fill={P} opacity="0.85" />
        </g>
        <Halo id={`${id}h`} x={x + w / 2} y={y + h / 2} r={640} strength={0.16} />
      </>
    ),
    fore: (
      <>
        <path d={`M${x + w / 2 - 12} ${y}h24v${h}h-24zM${x} ${y + 330}h${w}v18H${x}z`} fill={K} />
        <path d={`M${x - 14} ${y - 14}h${w + 28}v${h + 28}H${x - 14}zM${x} ${y}v${h}h${w}v-${h}z`} fillRule="evenodd" fill={K} />
        {/* the blind, drawn up, and its cord */}
        {range(8).map((i) => (
          <rect key={i} x={x - 24} y={y - 20 + i * 11} width={w + 48} height="7" fill={i % 2 ? M : D} />
        ))}
        <path d={`M${x + w - 40} ${y + 66}v300`} stroke={K} strokeWidth="4" />
        <circle cx={x + w - 40} cy={y + 372} r="9" fill={K} />
        {/* on the sill: a cup, a plant and a wireless */}
        <path d={`M${x + 90} ${y + h + 44}v-58h62v58zM${x + 152} ${y + h}h20v30h-20v-8h12v-14h-12z`} fill={K} />
        <path d={`M${x + 560} ${y + h + 44}v-96q0-44 44-44h96q44 0 44 44v96z`} fill={K} />
        <circle cx={x + 652} cy={y + h - 24} r="30" fill={D} />
        <path d={`M${x + 246} ${y + h + 44}l-10-60h80l-10 60z`} fill={K} />
        {range(7).map((i) => {
          const a = -Math.PI * (0.14 + i * 0.12)
          return <path key={i} d={`M${x + 276} ${y + h - 14}q${Math.cos(a) * 30} ${Math.sin(a) * 90} ${Math.cos(a) * 110} ${Math.sin(a) * 130}q${Math.cos(a) * -10} ${Math.sin(a) * -20 + 60} ${Math.cos(a) * -96} ${Math.sin(a) * -130}z`} fill={K} />
        })}
        <rect y="900" width="1600" height="100" fill={K} />
      </>
    ),
  }
}

// ---- the door from the inside -------------------------------------------

export const INNER = { x: 640, y: -60, w: 560, h: 400 }

function last(id) {
  return {
    back: (
      <>
        <rect width="1600" height="1000" fill={L} />
        <rect y="470" width="1600" height="140" fill={M} />
        <rect y="462" width="1600" height="10" fill={D} />
        <rect y="596" width="1600" height="24" fill={D} />
        <rect y="620" width="1600" height="380" fill={M} />
        {range(12).map((i) => (
          <path key={i} d={`M${920 + (i - 6) * 130} 620L${920 + (i - 6) * 330} 1000`} stroke={D} strokeWidth="5" />
        ))}
        <rect x="562" y="-20" width="716" height="640" fill={D} />
        <rect x="584" y="-20" width="672" height="632" fill={M} />
        <rect x="640" y="400" width="560" height="160" fill={D} />
        <rect x="654" y="414" width="532" height="132" fill={M} />
        <rect x="120" y="40" width="260" height="330" fill={D} />
        <rect x="136" y="56" width="228" height="298" fill={P} />
      </>
    ),
    glow: (
      <>
        <defs>
          <linearGradient id={`${id}g`} x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0" stopColor={P} />
            <stop offset="1" stopColor={L} />
          </linearGradient>
        </defs>
        <Halo id={`${id}h`} x={920} y={160} r={620} strength={0.3} />
        <rect x="630" y="-70" width="580" height="420" fill={K} />
        <rect x={INNER.x} y={INNER.y} width={INNER.w} height={INNER.h} fill={`url(#${id}g)`} />
        {/* the corridor's light: a line under the door, and the shape of the glass on the floor */}
        <rect x="590" y="610" width="660" height="7" fill="#fffef8" />
        <Fall id={`${id}f`} from={[590, 1250]} to={[380, 1460]} y0={618} y1={1040} strength={0.62} />
        <circle cx="614" cy="392" r="15" fill={B} />
      </>
    ),
  }
}

const SETS = { door, office, desk, corner, stairs, platform, quay, lift, roof, cafe, viaduct, cabinet, records, window: office2, last }

// what the light does in each: through a blind, or straight from a passing car
export const LIGHT = { corner: 'car', platform: 'blind', quay: 'car', roof: 'car', viaduct: 'car', cafe: 'car' }

const Layer = ({ className, children }) =>
  children ? (
    <svg className={className} viewBox="0 0 1600 1000" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {children}
    </svg>
  ) : null

export const Drawn = memo(function Drawn({ set, layer, id, className }) {
  return <Layer className={className}>{SETS[set](id)[layer]}</Layer>
})
