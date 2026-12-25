// The ten pictures a poster can have. Each is two flat colours and halftone dots, on a 200 by 300 sheet,
// and shows something anybody could have on a poster: a stair, a road, a wave, a lit window.
//
// A is the paper and B the ink. b(1..6) and a(1..6) are dot screens of B and of A, from light to heavy.
// `title` says which end of the sheet is left clear for lettering, `ink` which colour the lettering is there,
// and `foot` which colour it is at the foot, where the credits go.

export const PAIRS = [
  ['#8e1b2f', '#f3ead7'],
  ['#f3ead7', '#174f4e'],
  ['#1b1420', '#ffd27a'],
  ['#f6c667', '#7d1a2e'],
  ['#174f4e', '#ffd98f'],
  ['#efe3c8', '#2a1a35'],
  ['#e8604c', '#1f1426'],
  ['#2a1a35', '#f2917c'],
  ['#9fc9bd', '#2a1a35'],
  ['#e9a13c', '#1b1420'],
]

const SHEET = { x: 0, width: 200 }
// dots that grow heavier from one height to another
function Fade({ screen, from, to, light = 1, heavy = 6 }) {
  const n = Math.abs(heavy - light) + 1
  const step = (to - from) / n
  return Array.from({ length: n }, (_, i) => {
    const y = from + step * i
    return <rect key={i} {...SHEET} y={Math.min(y, y + step)} height={Math.abs(step) + 0.05} fill={screen(light + Math.sign(heavy - light || 1) * i)} />
  })
}
const Clip = ({ id, children }) => (
  <clipPath id={id}>{children}</clipPath>
)
const ring = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0`

function Sunrise({ A, B, a, b, id, vary }) {
  const r = 52 + vary * 14
  const y = 212
  return (
    <>
      <Fade screen={b} from={132} to={y} light={1} heavy={4} />
      {Array.from({ length: 11 }, (_, i) => {
        const t = Math.PI + (Math.PI / 12) * (i + 1)
        const u = 0.045
        const p = (ang, d) => `${(100 + Math.cos(ang) * d).toFixed(1)} ${(y + Math.sin(ang) * d).toFixed(1)}`
        return <path key={i} d={`M${p(t, r + 6)}L${p(t - u, r + 34 + (i % 2) * 14)}L${p(t + u, r + 34 + (i % 2) * 14)}Z`} fill={B} />
      })}
      <circle cx="100" cy={y} r={r + 5} fill={A} />
      <Clip id={`${id}c`}>
        <circle cx="100" cy={y} r={r} />
      </Clip>
      <g clipPath={`url(#${id}c)`}>
        <rect {...SHEET} y="100" height="140" fill={B} />
        <Fade screen={a} from={y - r * 0.75} to={y} light={1} heavy={5} />
      </g>
      <rect {...SHEET} y={y} height="90" fill={B} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={100 - (r - 4) * (1 - i * 0.17)} width={(r - 4) * 2 * (1 - i * 0.17)} y={y + 5 + i * 8.5} height={4.6 - i * 0.75} fill={A} />
      ))}
    </>
  )
}

function Stairs({ A, B, a, b, id, vary }) {
  const n = 8
  const w = 200 / n
  const h = 13
  const top = (i) => 246 - i * h
  let d = 'M0 300'
  for (let i = 0; i < n; i++) d += `V${top(i)}H${(i + 1) * w}`
  const mx = 58 + vary * 10
  return (
    <>
      <circle cx={mx} cy="162" r="40" fill={b(2)} />
      <circle cx={mx} cy="162" r="27" fill={B} />
      <circle cx={mx + 11} cy="155" r="23" fill={A} />
      <path d={d + 'V300Z'} fill={B} />
      <Clip id={`${id}c`}>
        <path d={d + 'V300Z'} />
      </Clip>
      <g clipPath={`url(#${id}c)`}>
        {Array.from({ length: n }, (_, i) => (
          <g key={i}>
            <rect x={i * w} y={top(i)} width={w} height="2.6" fill={A} />
            <rect x={i * w} y={top(i) + 2.6} width={w * 0.34} height="200" fill={a(2)} />
          </g>
        ))}
        <rect {...SHEET} y="255" height="50" fill={B} />
      </g>
      {/* a small door at the top of the flight */}
      <path d={`M176 ${top(7)}v-20a8.5 8.5 0 0 1 17 0v20Z`} fill={B} />
      <path d={`M179.5 ${top(7)}v-19a5 5 0 0 1 10 0v19Z`} fill={A} />
    </>
  )
}

function OpenDoor({ A, B, a, b, id, vary }) {
  const x = 74 + vary * 14
  return (
    <>
      <rect {...SHEET} y="116" height="184" fill={B} />
      <Clip id={`${id}c`}>
        <rect {...SHEET} y="116" height="112" />
      </Clip>
      <g clipPath={`url(#${id}c)`}>
        {[62, 50, 39].map((r, i) => (
          <circle key={r} cx={x + 21} cy="180" r={r} fill={a(1 + i)} />
        ))}
      </g>
      <rect {...SHEET} y="227" height="1.6" fill={A} />
      <rect x={x - 5} y="133" width="52" height="95" fill={B} />
      <rect x={x} y="138" width="42" height="91" fill={A} />
      <Clip id={`${id}d`}>
        <rect x={x} y="138" width="42" height="91" />
      </Clip>
      <g clipPath={`url(#${id}d)`}>
        <Fade screen={b} from={138} to={196} light={4} heavy={1} />
      </g>
      <path d={`M${x} 229h42l44 28h-120Z`} fill={A} />
      <path d={`M${x + 42} 138l25 -11v112l-25 -10Z`} fill={B} stroke={A} strokeWidth="1.6" />
      <path d={`M${x + 42} 138l25 -11v112l-25 -10Z`} fill={a(2)} />
      <circle cx={x + 61} cy="186" r="2.2" fill={A} />
    </>
  )
}

function Peaks({ A, B, a, b, id, vary }) {
  const px = 62 + vary * 20
  return (
    <>
      <circle cx="150" cy="143" r="15" fill={B} />
      <path d={`M-10 232L38 160L70 196L118 138L160 184L182 166L215 210V300H-10Z`} fill={A} />
      <Clip id={`${id}c`}>
        <path d={`M-10 232L38 160L70 196L118 138L160 184L182 166L215 210V300H-10Z`} />
      </Clip>
      <g clipPath={`url(#${id}c)`}>
        <Fade screen={b} from={140} to={236} light={2} heavy={5} />
      </g>
      <path d={`M-10 250L${px} 172L${px + 74} 238L176 208L210 236V300H-10Z`} fill={B} />
      <path d={`M${px} 172L${px - 20} 194l9 -2l6 9l8 -10l9 9l5 -8l12 5Z`} fill={A} />
      <path d={`M${px} 178L${px + 74} 240L${px + 20} 246L${px + 8} 210Z`} fill={a(2)} />
      <path d="M0 246Q100 226 200 246V300H0Z" fill={B} />
      <path d="M84 262C120 252 150 250 128 243C112 238 92 239 104 233L107 233C98 239 124 237 138 242C166 251 130 254 122 262Z" fill={A} />
    </>
  )
}

function Bridge({ A, B, a, b, id, vary }) {
  const mx = 130 + vary * 24
  const arch = (x) => `M${x} 158V108a15 15 0 0 1 30 0V158Z`
  return (
    <>
      <Fade screen={b} from={0} to={92} light={3} heavy={1} />
      <circle cx={mx} cy="44" r="24" fill={A} />
      <circle cx={mx} cy="44" r="20" fill={B} />
      <circle cx={mx} cy="44" r="20" fill={a(2)} />
      <rect {...SHEET} y="78" height="80" fill={B} />
      <rect {...SHEET} y="82" height="1.6" fill={A} />
      {[-9, 28, 65, 102, 139, 176].map((x) => (
        <path key={x} d={arch(x)} fill={A} />
      ))}
      <Clip id={`${id}c`}>
        {[-9, 28, 65, 102, 139, 176].map((x) => (
          <path key={x} d={arch(x)} />
        ))}
      </Clip>
      <g clipPath={`url(#${id}c)`}>
        <Fade screen={b} from={96} to={158} light={1} heavy={3} />
      </g>
      {[16, 53, 90, 127, 164].map((x) => (
        <g key={x} fill={B}>
          <rect x={x + 7.1} y="64" width="1.8" height="15" />
          <circle cx={x + 8} cy="63" r="3" />
        </g>
      ))}
      <rect {...SHEET} y="158" height="3" fill={A} />
      <Fade screen={b} from={161} to={176} light={6} heavy={3} />
      {[20, 58, 95, 132, 168].map((x, i) => (
        <rect key={x} x={x - 9} y={163 + (i % 2) * 5} width="22" height="1.7" fill={A} />
      ))}
    </>
  )
}

function Whirl({ A, B, a, b, id, vary }) {
  const cx = 100
  const cy = 86
  const turns = 5 + Math.round(vary * 2)
  const edge = (shift) =>
    Array.from({ length: 150 }, (_, i) => {
      const t = (i / 149) * turns * Math.PI * 2
      const r = (i / 149) ** 1.25 * 150
      return `${(cx + Math.cos(t + shift) * r).toFixed(1)} ${(cy + Math.sin(t + shift) * r).toFixed(1)}`
    })
  // out along one edge, round the outside, and back in along the other
  const outside = Array.from({ length: 16 }, (_, i) => `${(cx + Math.cos((i / 15) * Math.PI * 0.95) * 150).toFixed(1)} ${(cy + Math.sin((i / 15) * Math.PI * 0.95) * 150).toFixed(1)}`)
  return (
    <>
      <Clip id={`${id}c`}>
        <rect {...SHEET} y="0" height="172" />
      </Clip>
      <g clipPath={`url(#${id}c)`}>
        <path d={`M${edge(0).join('L')}L${outside.join('L')}L${edge(Math.PI * 0.95).reverse().join('L')}Z`} fill={B} />
        {[92, 70, 48].map((r, i) => (
          <path key={r} d={`${ring(cx, cy, 170)}${ring(cx, cy, r)}`} fillRule="evenodd" fill={i % 2 ? a(1) : b(1)} />
        ))}
        <circle cx={cx} cy={cy} r="17" fill={A} />
        <circle cx={cx} cy={cy} r="12" fill={B} />
        <circle cx={cx + 3.5} cy={cy - 3.5} r="3.4" fill={A} />
      </g>
      <rect {...SHEET} y="170" height="3" fill={B} />
    </>
  )
}

function Windows({ A, B, a, b, vary }) {
  const lit = (i, j, k) => (i * 7 + j * 13 + k * 5 + Math.round(vary * 9)) % 5
  const block = (x, y, cols, rows, k) => (
    <g key={k}>
      <rect x={x} y={y} width={cols * 13 + 7} height={172 - y} fill={B} />
      <rect x={x} y={y} width="4" height={172 - y} fill={a(2)} />
      {Array.from({ length: cols * rows }, (_, n) => {
        const i = n % cols
        const j = Math.floor(n / cols)
        const v = lit(i, j, k)
        return v < 2 && y + 20 + j * 15 < 170 && <rect key={n} x={x + 6 + i * 13} y={y + 8 + j * 15} width="8" height="9.5" fill={A} />
      })}
    </g>
  )
  return (
    <>
      <Fade screen={b} from={0} to={150} light={4} heavy={1} />
      <circle cx="164" cy="30" r="17" fill={A} />
      <rect x="0" y="118" width="200" height="54" fill={b(5)} />
      {block(-6, 64, 4, 7, 1)}
      {block(136, 78, 5, 6, 2)}
      {block(56, 22, 5, 10, 3)}
      <path d="M72 22v-8h40v8ZM91 14V1h2v13Z" fill={B} />
      <rect {...SHEET} y="170" height="3" fill={B} />
    </>
  )
}

function Balloon({ A, B, a, b, id, vary }) {
  const x = 92 + vary * 18
  const env = `M${x - 48} 66a48 48 0 0 1 96 0C${x + 48} 96 ${x + 22} 112 ${x + 11} 130H${x - 11}C${x - 22} 112 ${x - 48} 96 ${x - 48} 66Z`
  const cloud = (cx, cy, k) => `M${cx - 34 * k} ${cy}a${9 * k} ${9 * k} 0 0 1 ${9 * k} ${-12 * k}a${14 * k} ${14 * k} 0 0 1 ${25 * k} ${-6 * k}a${11 * k} ${11 * k} 0 0 1 ${22 * k} ${6 * k}a${8 * k} ${8 * k} 0 0 1 ${10 * k} ${12 * k}Z`
  return (
    <>
      <Fade screen={b} from={0} to={176} light={3} heavy={1} />
      <path d={cloud(34, 58, 0.8)} fill={A} />
      <path d={cloud(170, 34, 0.7)} fill={A} />
      <path d={env} fill={B} stroke={A} strokeWidth="3" />
      <Clip id={`${id}c`}>
        <path d={env} />
      </Clip>
      <g clipPath={`url(#${id}c)`}>
        <path d={`M${x} 16C${x - 38} 30 ${x - 34} 96 ${x - 7} 132H${x + 7}C${x + 34} 96 ${x + 38} 30 ${x} 16Z`} fill={A} />
        <path d={`M${x} 16C${x - 13} 40 ${x - 13} 96 ${x - 3} 132H${x + 3}C${x + 13} 96 ${x + 13} 40 ${x} 16Z`} fill={B} />
        <rect x={x + 18} y="10" width="40" height="130" fill={b(4)} />
        <rect x={x - 52} y="10" width="22" height="130" fill={a(2)} />
      </g>
      <path d={`M${x - 10} 130L${x - 7} 146M${x + 10} 130L${x + 7} 146`} stroke={B} strokeWidth="1.4" />
      <rect x={x - 8.5} y="145" width="17" height="13" rx="2" fill={B} />
      <path d={cloud(150, 168, 1.25)} fill={A} />
      <path d={cloud(38, 172, 1.1)} fill={A} />
      <rect {...SHEET} y="167" height="14" fill={A} />
    </>
  )
}

function Waves({ A, B, a, b, id, vary }) {
  const bx = 96 + vary * 30
  const rows = [168, 186, 204, 222, 240]
  return (
    <>
      <Fade screen={b} from={122} to={184} light={1} heavy={2} />
      <path d={`M${bx} 124V160H${bx - 24}Z`} fill={B} />
      <path d={`M${bx + 3} 130V160H${bx + 22}Z`} fill={B} />
      <path d={`M${bx + 3} 130V160H${bx + 22}Z`} fill={a(3)} />
      <path d={`M${bx - 28} 163H${bx + 27}L${bx + 18} 174H${bx - 20}Z`} fill={B} />
      <Clip id={`${id}c`}>
        <rect {...SHEET} y="140" height="118" />
      </Clip>
      <g clipPath={`url(#${id}c)`}>
        {rows.map((y, j) =>
          Array.from({ length: 6 }, (_, i) => {
            const cx = i * 40 + (j % 2) * 20
            return (
              <g key={`${j}-${i}`}>
                <circle cx={cx} cy={y + 20} r="21.5" fill={B} />
                <circle cx={cx} cy={y + 20} r="18.6" fill={A} />
                <circle cx={cx} cy={y + 20} r="18.6" fill={b(Math.min(5, j + 1))} />
                <circle cx={cx} cy={y + 20} r="13.6" fill={B} />
                <circle cx={cx} cy={y + 20} r="9" fill={A} />
                <circle cx={cx} cy={y + 20} r="5" fill={B} />
              </g>
            )
          })
        )}
      </g>
      <rect {...SHEET} y="256" height="44" fill={B} />
    </>
  )
}

function Lamp({ A, B, a, id, vary }) {
  const x = 100
  const w = 62 + vary * 14
  return (
    <>
      <rect {...SHEET} y="0" height="300" fill={B} />
      <Clip id={`${id}c`}>
        <path d={`M${x - 15} 134L${x - w} 236H${x + w}L${x + 15} 134Z`} />
      </Clip>
      <g clipPath={`url(#${id}c)`}>
        <Fade screen={a} from={128} to={238} light={6} heavy={3} />
        <path d={`M${x - 10} 134L${x - w * 0.62} 240H${x + w * 0.62}L${x + 10} 134Z`} fill={A} />
      </g>
      <ellipse cx={x} cy="237" rx={w} ry="13" fill={A} />
      <rect x={x - 0.9} y="110" width="1.8" height="14" fill={A} />
      <path d={`M${x - 22} 136a22 15 0 0 1 44 0Z`} fill={A} />
      <path d={`M${x - 22} 136a22 15 0 0 1 44 0Z`} fill={B} opacity=".001" />
      {/* an empty chair, waiting */}
      <g fill={B}>
        <path d={`M${x - 15} 176h4.4v31h24.6v5h-2.2l3 27h-4l-3 -27h-17.8l-1.8 27h-4Z`} />
        <path d={`M${x - 15} 180h16v3.4h-16ZM${x - 15} 188h16v3.4h-16ZM${x - 15} 196h16v3.4h-16Z`} />
        <path d={`M${x - 3} 180h3.6v30h-3.6Z`} />
        <path d={`M${x - 20} 239h46l16 6h-46Z`} opacity=".85" />
      </g>
    </>
  )
}

export const ARTS = [
  { draw: Sunrise, title: 'top', ink: 'B', foot: 'A' },
  { draw: Whirl, title: 'low', ink: 'B', foot: 'B' },
  { draw: OpenDoor, title: 'top', ink: 'B', foot: 'A' },
  { draw: Balloon, title: 'low', ink: 'B', foot: 'B' },
  { draw: Peaks, title: 'top', ink: 'B', foot: 'A' },
  { draw: Windows, title: 'low', ink: 'B', foot: 'B' },
  { draw: Waves, title: 'top', ink: 'B', foot: 'A' },
  { draw: Bridge, title: 'low', ink: 'B', foot: 'B' },
  { draw: Lamp, title: 'top', ink: 'A', foot: 'A' },
  { draw: Stairs, title: 'top', ink: 'B', foot: 'A' },
]
