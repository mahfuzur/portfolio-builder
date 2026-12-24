import { useLayoutEffect, useRef, useState } from 'react'

const TAU = Math.PI * 2

// Numbers between 0 and 1 that are always the same for the same ad.
function dice(seed) {
  let a = Number(seed) * 7919
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// One loop of the pen round a box of w by h: a touch off-centre, the end passing outside the start and
// stopping short of it at the top. Drawn as an outline so that the line can swell and thin like felt tip.
export function loop(w, h, seed) {
  const r = dice(seed)
  const cx = w / 2 + (r() - 0.5) * 7
  const cy = h / 2 + (r() - 0.4) * 4
  const rx = w / 2 + 4 + r() * 2
  const ry = h / 2 + 3 + r() * 3
  const tilt = (r() - 0.5) * (h > w ? 0.02 : 0.035)
  const square = 2.8 + Math.min(2.4, (h / w) * 2.2) // the taller the ad, the squarer the ring, to stay off the words
  const start = -Math.PI / 2 + 0.1 + r() * 0.35
  const sweep = TAU * (0.955 + r() * 0.02)
  const [a, b, c] = [r() * TAU, r() * TAU, r() * TAU]
  const N = 110
  const mid = []
  for (let i = 0; i <= N; i++) {
    const u = i / N
    const t = start + sweep * u
    const wob = 1 + 0.012 * Math.sin(2 * t + a) + 0.008 * Math.sin(3 * t + b)
    const drift = 0.95 + 0.08 * u // the loop opens outward as it goes round
    const flat = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n)
    const x = rx * wob * (0.985 + 0.015 * u) * flat(Math.cos(t), square)
    const y = ry * wob * drift * flat(Math.sin(t), square - 0.2)
    mid.push([cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)])
  }
  const left = []
  const right = []
  mid.forEach(([x, y], i) => {
    const [x0, y0] = mid[Math.max(0, i - 1)]
    const [x1, y1] = mid[Math.min(N, i + 1)]
    const d = Math.hypot(x1 - x0, y1 - y0) || 1
    const u = i / N
    const press = 1.25 + 0.4 * Math.sin(u * 9 + c) + 0.15 * Math.sin(u * 31 + a)
    const lift = Math.min(1, 0.55 + u * 14, 0.18 + (1 - u) * 9) // set down round, lifted in a tail
    const half = press * lift
    left.push([x - ((y1 - y0) / d) * half, y + ((x1 - x0) / d) * half])
    right.unshift([x + ((y1 - y0) / d) * half, y - ((x1 - x0) / d) * half])
  })
  return `M${[...left, ...right].map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`
}

// Lies over its parent, whatever size that is.
export default function Ring({ seed, className }) {
  const ref = useRef(null)
  const [size, setSize] = useState(null)
  useLayoutEffect(() => {
    const box = ref.current.parentElement
    const read = () => setSize([box.offsetWidth, box.offsetHeight])
    read()
    const ro = new ResizeObserver(read)
    ro.observe(box)
    return () => ro.disconnect()
  }, [])
  return (
    <svg ref={ref} className={className} aria-hidden="true" focusable="false" width={size?.[0] || 1} height={size?.[1] || 1}>
      {size && <path d={loop(size[0], size[1], seed)} />}
    </svg>
  )
}
