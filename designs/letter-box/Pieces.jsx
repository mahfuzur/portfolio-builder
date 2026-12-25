// The small drawn things: a stamp, a postmark, the paper knife, and the objects on the table.
import { random } from './letters'
import s from './letterbox.module.css'

const f = (n) => Math.round(n * 100) / 100

// a stamp's outline, with its row of half-round holes
function perforated(w, h, nx, ny, r) {
  const px = w / nx
  const py = h / ny
  const run = (n, step, dx, dy) =>
    Array.from({ length: n }, () => {
      const gap = (step - 2 * r) / 2
      return `l${f(gap * dx)} ${f(gap * dy)}a${r} ${r} 0 0 0 ${f(2 * r * dx)} ${f(2 * r * dy)}l${f(gap * dx)} ${f(gap * dy)}`
    }).join('')
  return `M0 0${run(nx, px, 1, 0)}${run(ny, py, 0, 1)}${run(nx, px, -1, 0)}${run(ny, py, 0, -1)}Z`
}
const EDGE = perforated(40, 50, 8, 10, 1.45)

const INKS = [
  ['var(--blue)', 'var(--cream)', 'var(--red)'],
  ['var(--red)', 'var(--cream)', 'var(--ink)'],
  ['var(--ink)', 'var(--manila)', 'var(--cream)'],
  ['var(--manila)', 'var(--ink)', 'var(--red)'],
  ['var(--cream)', 'var(--blue)', 'var(--red)'],
]

// Pictures made only of shapes. The seed comes from the sender, so a place keeps its stamp.
const ART = [
  // rings around a corner
  (rnd, [, b, c]) => {
    const x = rnd() > 0.5 ? 0 : 32
    const y = rnd() > 0.5 ? 0 : 42
    return [40, 32, 24, 16, 8].map((r, i) => <circle key={r} cx={x} cy={y} r={r} fill={i === 4 ? c : i % 2 ? 'var(--bg)' : b} />)
  },
  // half-square triangles
  (rnd, [, b, c]) =>
    Array.from({ length: 12 }, (_, i) => {
      const x = (i % 3) * 10.67
      const y = Math.floor(i / 3) * 10.5
      const w = 10.67
      const h = 10.5
      const t = [`${x},${y} ${x + w},${y} ${x},${y + h}`, `${x + w},${y} ${x + w},${y + h} ${x},${y + h}`, `${x},${y} ${x + w},${y} ${x + w},${y + h}`, `${x},${y} ${x + w},${y + h} ${x},${y + h}`]
      return <polygon key={i} points={t[Math.floor(rnd() * 4)]} fill={rnd() > 0.78 ? c : b} />
    }),
  // a disc over bars
  (rnd, [, b, c]) => {
    const y = 12 + rnd() * 8
    return [
      <circle key="c" cx="16" cy={f(y)} r="9" fill={c} />,
      ...[0, 1, 2, 3, 4].map((i) => <rect key={i} x="0" y={f(y + 3 + i * 5.4)} width="32" height={f(1.6 + i * 0.7)} fill={b} />),
      <rect key="g" x="0" y={f(y + 3 + 5 * 5.4)} width="32" height="30" fill={b} />,
    ]
  },
  // quarter turns
  (rnd, [, b, c]) =>
    Array.from({ length: 12 }, (_, i) => {
      const x = (i % 3) * 10.67
      const y = Math.floor(i / 3) * 10.5
      const turn = Math.floor(rnd() * 4) * 90
      return <path key={i} d="M0 0H10.7A10.7 10.6 0 0 1 0 10.6Z" transform={`translate(${f(x)} ${f(y)}) rotate(${turn} 5.33 5.25)`} fill={i % 5 === 2 ? c : b} />
    }),
  // nested lozenges
  (rnd, [, b, c]) =>
    [21, 16, 11, 6].map((r, i) => <polygon key={r} points={`16,${21 - r} ${16 + r * 0.76},21 16,${21 + r} ${16 - r * 0.76},21`} fill={i === 3 ? c : i % 2 ? 'var(--bg)' : b} />),
  // two discs that overlap
  (rnd, [, b, c]) => {
    const d = 5 + rnd() * 3
    return [
      <circle key="a" cx={f(16 - d)} cy={f(21 - d)} r="10" fill={b} />,
      <circle key="b" cx={f(16 + d)} cy={f(21 + d)} r="10" fill={c} style={{ mixBlendMode: 'multiply' }} />,
      <rect key="l" x="0" y="37" width="32" height="2" fill={b} />,
    ]
  },
]

export function Stamp({ seed, className }) {
  const rnd = random(seed)
  const inks = INKS[Math.floor(rnd() * INKS.length)]
  const art = ART[Math.floor(rnd() * ART.length)]
  return (
    <svg className={className} viewBox="-1 -1 42 52" aria-hidden="true">
      <path d={EDGE} fill="#fffdf6" />
      <svg x="4" y="4" width="32" height="42" viewBox="0 0 32 42" style={{ '--bg': inks[0] }}>
        <rect width="32" height="42" fill={inks[0]} />
        {art(rnd, inks)}
      </svg>
    </svg>
  )
}

export function Postmark({ post, date, tilt }) {
  return (
    <span className={s.postmark} style={{ '--tilt': `${tilt}deg` }}>
      <svg viewBox="0 0 104 56" aria-hidden="true">
        <g fill="none" stroke="currentColor">
          <circle cx="28" cy="28" r="26" strokeWidth="1.7" />
          <circle cx="28" cy="28" r="22.4" strokeWidth=".8" />
          {[15, 23, 31, 39].map((y) => (
            <path key={y} strokeWidth="1.5" d={`M${y === 15 || y === 39 ? 52 : 55} ${y}q5 -4.5 10 0t10 0t10 0t10 0t10 0`} />
          ))}
        </g>
      </svg>
      <time dateTime={date}>
        {post.top && <small>{post.top} </small>}
        <b>{post.bottom}</b>
      </time>
    </span>
  )
}

// A paper knife, point to the right. 300 long; the tip is the middle of the right edge.
export function Knife({ id }) {
  return (
    <svg viewBox="0 0 300 30" width="300" height="30" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbf8ee" />
          <stop offset=".46" stopColor="#d9d6cc" />
          <stop offset=".5" stopColor="#8f8f8d" />
          <stop offset="1" stopColor="#c9c7bf" />
        </linearGradient>
        <linearGradient id={`${id}-h`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6d4630" />
          <stop offset=".3" stopColor="#8d6044" />
          <stop offset="1" stopColor="#38211a" />
        </linearGradient>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0d793" />
          <stop offset=".5" stopColor="#b98f3e" />
          <stop offset="1" stopColor="#7c5a20" />
        </linearGradient>
      </defs>
      <path d="M104 8Q200 5 262 9Q288 11 300 15Q288 19 262 21Q200 25 104 22Z" fill={`url(#${id}-b)`} stroke="#77756f" strokeWidth=".6" />
      <path d="M12 6Q50 1 92 7V23Q50 29 12 24Q3 22 3 15Q3 8 12 6Z" fill={`url(#${id}-h)`} />
      <path d="M16 9Q50 5 88 10" stroke="#fff" strokeOpacity=".28" strokeWidth="1.4" fill="none" />
      <rect x="90" y="5.5" width="17" height="19" rx="2" fill={`url(#${id}-g)`} />
      <path d="M95 5.5v19M101.5 5.5v19" stroke="#6b4c17" strokeOpacity=".5" strokeWidth=".8" />
      <circle cx="13" cy="15" r="3" fill={`url(#${id}-g)`} />
    </svg>
  )
}

// two keys on a ring, left by the edge of the hall table
export function Keys() {
  const key = (turn, teeth, metal) => (
    <g transform={`rotate(${turn} 70 62)`}>
      <circle cx="70" cy="98" r="17" fill="none" stroke={metal} strokeWidth="8" />
      <path d={`M66 113h8v84l-4 5-4-5Z${teeth}`} fill={metal} />
      <path d="M69 118v74" stroke="#fff" strokeOpacity=".35" strokeWidth="1.4" />
      <path d="M58 90a15 15 0 0 1 14-7" stroke="#fff" strokeOpacity=".5" strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  )
  return (
    <svg className={s.keys} viewBox="0 0 150 220" aria-hidden="true">
      <circle cx="70" cy="58" r="30" fill="none" stroke="#8b8a86" strokeWidth="4" />
      <circle cx="70" cy="58" r="30.6" fill="none" stroke="#e8e6df" strokeWidth="1.2" />
      {key(24, 'M74 170h12v7H74ZM74 182h8v7h-8Z', '#a8a59c')}
      {key(-13, 'M74 166h10v6H74ZM74 176h14v6H74ZM74 187h9v5h-9Z', '#bd9546')}
    </svg>
  )
}
