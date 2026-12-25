// The clay itself: filters that turn a flat shape into a lit, lumpy lump, thumbprints, rolled coils and slabs.
import { memo } from 'react'

// How far the lumps have shifted on each of three frames. Three, not two, so an edge never flips to and fro.
const SHIFT = [
  [0, 0],
  [5, -3],
  [-3, 5],
]

// One kind of clay. `round` is how far the edge rolls over, `lump` how far it wanders from the drawn line.
function Filter({ id, round, lump, grain, rough, deep, drop, shift }) {
  return (
    <filter id={id} x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency={grain} numOctaves="2" seed="7" result="noise" />
      <feOffset in="noise" dx={shift[0]} dy={shift[1]} result="moved" />
      <feDisplacementMap in="SourceGraphic" in2="moved" scale={lump} xChannelSelector="R" yChannelSelector="G" result="shape" />
      <feGaussianBlur in="shape" stdDeviation={round} result="soft" />
      <feComposite in="soft" in2="noise" operator="arithmetic" k2="0.8" k3={rough} result="height" />
      <feDiffuseLighting in="height" surfaceScale={deep} diffuseConstant="0.86" lightingColor="#fff" result="light">
        <feDistantLight azimuth="238" elevation="56" />
      </feDiffuseLighting>
      <feSpecularLighting in="height" surfaceScale={deep} specularConstant="0.34" specularExponent="16" lightingColor="#fff6e6" result="sheen">
        <feDistantLight azimuth="238" elevation="52" />
      </feSpecularLighting>
      <feComposite in="shape" in2="light" operator="arithmetic" k1="1.4" result="lit" />
      <feComposite in="lit" in2="sheen" operator="arithmetic" k2="1" k3="0.55" result="shiny" />
      <feComposite in="shiny" in2="shape" operator="in" result="clay" />
      <feOffset in="shape" dx={drop * 0.6} dy={drop} result="under" />
      <feGaussianBlur in="under" stdDeviation={drop * 0.75} result="dim" />
      <feColorMatrix in="dim" type="matrix" values="0 0 0 0 0.2  0 0 0 0 0.11  0 0 0 0 0.08  0 0 0 0.42 0" result="shadow" />
      <feMerge>
        <feMergeNode in="shadow" />
        <feMergeNode in="clay" />
      </feMerge>
    </filter>
  )
}

// Small, middling and large pieces roll over at different widths. Each comes twice: the pieces the animator
// touches shift on every frame, the set only when a new pose is struck.
const KINDS = {
  s: { round: 5, lump: 6, grain: 0.032, rough: 0.14, deep: 8, drop: 4 },
  m: { round: 11, lump: 10, grain: 0.02, rough: 0.18, deep: 17, drop: 6 },
  l: { round: 14, lump: 18, grain: 0.011, rough: 0.2, deep: 24, drop: 9 },
}

export const Defs = memo(function Defs({ hand = 0, set = 0 }) {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
      <defs>
        {Object.entries(KINDS).map(([k, v]) => (
          <Filter key={k} id={`csm-${k}`} {...v} shift={SHIFT[hand]} />
        ))}
        {Object.entries(KINDS).map(([k, v]) => (
          <Filter key={k} id={`csm-set-${k}`} {...v} shift={SHIFT[set]} />
        ))}
        <radialGradient id="csm-dent" cx="0.62" cy="0.64" r="0.66">
          <stop offset="0" stopColor="#fff" stopOpacity="0.3" />
          <stop offset="0.4" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="0.72" stopColor="#2b1208" stopOpacity="0.14" />
          <stop offset="1" stopColor="#2b1208" stopOpacity="0.42" />
        </radialGradient>
        <filter id="csm-blur" x="-40%" y="-80%" width="180%" height="260%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        {/* a thumbprint: an oval dent with the ridges of the skin in it */}
        <symbol id="csm-thumb" viewBox="-30 -40 60 80" overflow="visible">
          <ellipse rx="28" ry="38" fill="url(#csm-dent)" />
          <path d="M-20 26C-8 42 14 40 24 18" fill="none" stroke="#fff" strokeOpacity="0.38" strokeWidth="3" strokeLinecap="round" />
          <g fill="none" stroke="#2b1208" strokeOpacity="0.27" strokeWidth="1.9" strokeLinecap="round">
            <path d="M-3 6C-4-3 5-3 4 5C4 10 3 13 3 17" />
            <path d="M-8 13C-11-10 11-13 10 5C10 14 8 18 8 24" />
            <path d="M-13 17C-19-18 17-22 16 4C16 15 14 21 12 27" />
            <path d="M-18 13C-25-25 23-30 21 2C21 8 20 12 19 16" />
            <path d="M-21 0C-20-34 22-36 23-10" />
            <path d="M-15-21C-8-33 11-33 16-22" />
            <path d="M-3 13C-3 20-5 25-7 30M-8 20C-9 24-10 25-12 28" />
          </g>
        </symbol>
      </defs>
    </svg>
  )
})

export const Thumb = ({ x, y, r = 24, turn = 0, o = 1 }) => (
  <use href="#csm-thumb" x={-r * 0.75} y={-r} width={r * 1.5} height={r * 2} transform={`translate(${x} ${y}) rotate(${turn})`} opacity={o} />
)

// one lump of clay: whatever is inside is lit as a single piece
export const Lump = ({ kind = 'm', still, children, ...rest }) => (
  <g filter={`url(#csm-${still ? 'set-' : ''}${kind})`} {...rest}>
    {children}
  </g>
)

const n1 = (n) => Math.round(n * 10) / 10

// a coil rolled between two hands, bent through `c`, drawn as an outline so the filter knows its size
export function coil([ax, ay], [cx, cy], [bx, by], r0, r1) {
  const left = []
  const right = []
  const N = 9
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const u = 1 - t
    const x = u * u * ax + 2 * u * t * cx + t * t * bx
    const y = u * u * ay + 2 * u * t * cy + t * t * by
    let dx = 2 * u * (cx - ax) + 2 * t * (bx - cx)
    let dy = 2 * u * (cy - ay) + 2 * t * (by - cy)
    const l = Math.hypot(dx, dy) || 1
    dx /= l
    dy /= l
    const r = r0 + (r1 - r0) * t
    left.push(`${n1(x - dy * r)} ${n1(y + dx * r)}`)
    right.unshift(`${n1(x + dy * r)} ${n1(y - dx * r)}`)
  }
  return `M${left.join('L')}A${r1} ${r1} 0 0 0 ${right[0]}L${right.slice(1).join('L')}A${r0} ${r0} 0 0 0 ${left[0]}Z`
}

// a slab patted flat: a rectangle whose corners were never quite square
export function slab(x, y, w, h, r = 14, k = 0) {
  const q = Math.min(r, w / 2, h / 2)
  const a = ((k * 37) % 7) - 3
  const b = ((k * 53) % 7) - 3
  return `M${n1(x + q)} ${n1(y + a * 0.5)}L${n1(x + w - q)} ${n1(y - b * 0.5)}Q${n1(x + w)} ${n1(y)} ${n1(x + w + a * 0.4)} ${n1(y + q)}L${n1(x + w - b * 0.4)} ${n1(y + h - q)}Q${n1(x + w)} ${n1(y + h)} ${n1(x + w - q)} ${n1(y + h + b * 0.4)}L${n1(x + q)} ${n1(y + h - a * 0.4)}Q${n1(x)} ${n1(y + h)} ${n1(x - b * 0.4)} ${n1(y + h - q)}L${n1(x + a * 0.4)} ${n1(y + q)}Q${n1(x)} ${n1(y)} ${n1(x + q)} ${n1(y + a * 0.5)}Z`
}
