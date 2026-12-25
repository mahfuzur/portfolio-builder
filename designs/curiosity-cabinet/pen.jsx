// The pen and the brush. Every shape is a loose wash of colour laid down first and a pen line drawn
// over it, never quite in register. A Turn layer slides a little when the object is turned.
import s from './cabinet.module.css'

export const INK = 'var(--ink)'
export const C = {
  paper: '#eadfc2', cream: '#f3e9d0', white: '#f8f1df', ochre: '#d8ab58', brass: '#cf9f49', gold: '#e3bf6c', rust: '#bd6840',
  rose: '#dba08c', blush: '#ebc3b0', sage: '#a3b389', moss: '#74854f', sky: '#a9c3c6', blue: '#64899f', plum: '#93697c',
  slate: '#949891', stone: '#b9b4a2', wood: '#ae7842', bark: '#7a5636', dark: '#54402f', glass: '#cfdcd2', red: '#a9442f',
}

export const el = (cx, cy, rx, ry = rx) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`
export const box = (x, y, w, h, r = 0) =>
  r ? `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(h - 2 * r)}q0 ${-r} ${r} ${-r}Z` : `M${x} ${y}h${w}v${h}h${-w}Z`
export const at = (cx, cy, r, deg, ry = r) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + ry * Math.sin((deg * Math.PI) / 180)].map((n) => Math.round(n * 10) / 10)
export const range = (n) => Array.from({ length: n }, (_, i) => i)
// small steady wobble, the same on every visit
export const wob = (i, by = 1) => Math.round(Math.sin(i * 12.9898 + 4.1) * by * 100) / 100

// a washed and outlined shape
export function P({ d, f = C.paper, w = 4.5, shade = 'side', o = [4, 3], a = 1 }) {
  return (
    <>
      <path d={d} fill={f} stroke={f} strokeWidth="9" strokeLinejoin="round" opacity={a} transform={`translate(${o[0]} ${o[1]})`} />
      {shade && <path d={d} fill={`url(#cc-${shade})`} />}
      <path d={d} fill="none" stroke={INK} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" />
      <path d={d} fill="none" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" opacity="0.55" transform="translate(-2.5 2)" />
    </>
  )
}
// pen lines only
export const L = ({ d, w = 2.6, o = 0.9, k = INK }) => <path d={d} fill="none" stroke={k} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={o} />
// brush only
export const B = ({ d, f, o = 0.5 }) => <path d={d} fill={f} opacity={o} />
// a stroke of the brush
export const S = ({ d, k = C.white, w = 8, o = 0.7 }) => <path d={d} fill="none" stroke={k} strokeWidth={w} strokeLinecap="round" opacity={o} />

export const T = ({ d, children }) => (
  <g className={s.layer} style={{ '--d': d }}>
    {children}
  </g>
)
// What only the turned object shows
export const Hid = ({ d = 0, children }) => (
  <g className={s.hid} style={{ '--d': d }}>
    {children}
  </g>
)

export const Defs = () => (
  <svg className={s.defs} width="0" height="0" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="cc-side" x1="0" y1="0.1" x2="1" y2="0.3">
        <stop offset="0" stopColor="#fff6dd" stopOpacity="0.4" />
        <stop offset="0.35" stopColor="#fff6dd" stopOpacity="0" />
        <stop offset="0.6" stopColor="#3b2413" stopOpacity="0.06" />
        <stop offset="1" stopColor="#3b2413" stopOpacity="0.46" />
      </linearGradient>
      <linearGradient id="cc-under" x1="0" y1="0" x2="0.15" y2="1">
        <stop offset="0" stopColor="#fff6dd" stopOpacity="0.35" />
        <stop offset="0.4" stopColor="#3b2413" stopOpacity="0.02" />
        <stop offset="1" stopColor="#3b2413" stopOpacity="0.46" />
      </linearGradient>
      <radialGradient id="cc-ball" cx="0.36" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#fffaea" stopOpacity="0.62" />
        <stop offset="0.28" stopColor="#fff6dd" stopOpacity="0.08" />
        <stop offset="0.6" stopColor="#3b2413" stopOpacity="0.1" />
        <stop offset="1" stopColor="#3b2413" stopOpacity="0.55" />
      </radialGradient>
      <linearGradient id="cc-metal" x1="0" y1="0" x2="1" y2="0.12">
        <stop offset="0" stopColor="#4a2d10" stopOpacity="0.32" />
        <stop offset="0.22" stopColor="#fff4cf" stopOpacity="0.62" />
        <stop offset="0.45" stopColor="#fff4cf" stopOpacity="0" />
        <stop offset="0.8" stopColor="#4a2d10" stopOpacity="0.4" />
        <stop offset="1" stopColor="#4a2d10" stopOpacity="0.2" />
      </linearGradient>
      <linearGradient id="cc-glass" x1="0" y1="0" x2="1" y2="0.2">
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.42" />
        <stop offset="0.2" stopColor="#ffffff" stopOpacity="0.05" />
        <stop offset="0.8" stopColor="#1f2f2c" stopOpacity="0.04" />
        <stop offset="1" stopColor="#1f2f2c" stopOpacity="0.3" />
      </linearGradient>
    </defs>
  </svg>
)
