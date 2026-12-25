// One stroke of a dry brush, drawn from a seed so that no two are alike and each is the same on every visit.
// A brush is some thirty hairs side by side. Each hair follows the same path, starts a little ragged,
// and lifts when its ink runs out, so the stroke is solid where it begins and breaks into streaks where it ends.
import { memo } from 'react'
import s from './ma.module.css'

function random(text) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const mix = (a, b, t) => a + (b - a) * t

// path: where the brush is at t (0 to 1), on a 400 by 400 sheet.
// half: half the brush's width. steps: points per hair. dry: how early the ink runs out.
const KINDS = {
  // an open circle, begun at the lower right, which stops before it meets itself
  circle: (r) => {
    const from = 1.28 + r() * 0.06
    const lean = r() * 6
    return {
      path: (t) => {
        const a = from + t * 5.42
        const radius = 150 + 5 * Math.sin(a * 2 + lean) - 9 * t
        return [200 + radius * Math.cos(a), 200 + radius * 0.97 * Math.sin(a)]
      },
      half: 19,
      steps: 44,
      dry: 0.6,
    }
  },
  // straight down; its length is given
  upright: (r, size) => {
    const long = mix(170, 350, size)
    const bow = mix(-9, 9, r())
    const lean = mix(-10, 10, r())
    return { path: (t) => [200 + bow * Math.sin(t * 3.1) + lean * (t - 0.5), 200 - long / 2 + long * t], half: 17, steps: 9, dry: 0.55 }
  },
  // a long diagonal, thrown from the upper right
  sweep: (r) => {
    const sag = mix(-22, 50, r())
    const rise = mix(110, 290, r())
    return { path: (t) => [385 - 370 * t, 200 - rise / 2 + rise * t ** 1.15 + sag * Math.sin(t * 3.14)], half: 21, steps: 14, dry: 0.8 }
  },
  // a short level stroke with a slight arch
  dash: (r) => {
    const arch = mix(-12, 16, r())
    const tilt = mix(-46, 22, r())
    const long = mix(150, 270, r())
    return { path: (t) => [200 + long * (t - 0.5), 200 - arch * Math.sin(t * 3.14) + tilt * (t - 0.5)], half: 19, steps: 9, dry: 0.7 }
  },
  // the brush set down and lifted
  dot: (r, size) => {
    const long = mix(40, 78, size)
    const slant = mix(-0.4, 1.9, r())
    return { path: (t) => [200 + long * (t - 0.5) * Math.cos(slant), 200 + long * (t - 0.5) * Math.sin(slant)], half: mix(26, 46, size), steps: 7, dry: 0.35, round: true }
  },
  // down, then turned up to the left
  hook: (r) => {
    const drop = mix(215, 250, r())
    return {
      path: (t) => {
        if (t < 0.7) return [240 + 5 * Math.sin(t * 4), 60 + (drop * t) / 0.7]
        const a = ((t - 0.7) / 0.3) * 2.5
        return [240 - 46 + 46 * Math.cos(a) - 14 * a, 60 + drop + 46 * Math.sin(a) - 4 * a]
      },
      half: 16,
      steps: 26,
      dry: 0.6,
    }
  },
}

// Pressure: the brush lands, swells, and is drawn away.
const press = (t, round) => (round ? Math.sqrt(Math.max(0, 1 - (1.86 * t - 0.93) ** 2)) : mix(0.72, 1, Math.min(1, t / 0.07)) * (t > 0.72 ? mix(1, 0.6, (t - 0.72) / 0.28) : 1))

function draw(kind, seed, size) {
  const r = random(kind + seed)
  const { path, half, steps, dry, round } = KINDS[kind](r, size)
  const point = (t, lane) => {
    const [x, y] = path(t)
    const [x1, y1] = path(Math.min(1, t + 0.01))
    const [x0, y0] = path(Math.max(0, t - 0.01))
    const len = Math.hypot(x1 - x0, y1 - y0) || 1
    const off = lane * half * press(t, round)
    return `${(x - ((y1 - y0) / len) * off).toFixed(1)} ${(y + ((x1 - x0) / len) * off).toFixed(1)}`
  }
  const hair = (lane, from, to) => {
    const n = Math.max(1, Math.round((to - from) * steps))
    return 'M' + Array.from({ length: n + 1 }, (_, i) => point(mix(from, to, i / n), lane)).join('L')
  }

  // ink runs out in bands, not hair by hair: neighbours share a slow wave of dryness
  const [a, b, c] = [r() * 6, r() * 6, r() * 6]
  const thirst = (lane) => 0.5 + 0.28 * Math.sin(lane * 4.1 + a) + 0.22 * Math.sin(lane * 9.7 + b)
  const hairs = Math.round(half * 1.3)
  const ink = []
  const thin = []
  for (let i = 0; i < hairs; i++) {
    const lane = mix(-1, 1, i / (hairs - 1))
    const need = Math.min(1, Math.max(0, thirst(lane) * 0.75 + r() * 0.35))
    const from = r() * (round ? 0.05 : 0.018)
    const to = 1 - need ** 1.4 * dry
    // a hair may skip once on its way
    if (need > 0.55 && r() < 0.6) {
      const gap = mix(from + 0.15, to, r())
      ink.push(hair(lane, from, Math.max(from + 0.05, gap - 0.03)), hair(lane, gap, Math.max(gap + 0.02, to)))
    } else ink.push(hair(lane, from, to))
    // and touches again after it has run out
    for (let t = to + 0.03 + r() * 0.08; t < 0.99; t += 0.05 + r() * 0.16) if (r() < 0.62 - need * 0.25) ink.push(hair(lane, t, Math.min(1, t + 0.02 + r() * 0.07)))
    // thin ink lies between the hairs, further along than the black
    if (i % 3 === 0) thin.push(hair(lane + 0.04, from, Math.min(1, to + 0.12 + 0.2 * Math.abs(Math.sin(lane * 5 + c)))))
  }
  // the pale side: water that ran ahead of the ink along one edge
  const pale = Array.from({ length: 7 }, (_, i) => hair(mix(0.1, 1.34, i / 6), 0.01 + r() * 0.05, 1 - r() * 0.06))
  return { ink: ink.join(''), thin: thin.join(''), pale: pale.join('') }
}

function Stroke({ kind, seed, size = 1, mirror, children }) {
  const { ink, thin, pale } = draw(kind, seed, size)
  return (
    <div className={`${s.stroke} ${s[kind] || ''}`} data-mirror={mirror || undefined} aria-hidden="true">
      <svg viewBox="0 0 400 400" focusable="false">
        <g className={s.pale} filter="url(#ma-dry)">
          <path d={pale} />
          <path className={s.thin} d={thin} />
        </g>
        <g className={s.ink} filter="url(#ma-dry)">
          <path d={ink} />
        </g>
      </svg>
      {children}
    </div>
  )
}
export default memo(Stroke)

// The roughness every stroke shares: its edge is pushed about, then the grain of the paper is taken out of it.
export const DryBrush = () => (
  <svg className={s.defs} width="0" height="0" aria-hidden="true" focusable="false">
    <filter id="ma-dry" filterUnits="userSpaceOnUse" x="-20" y="-20" width="440" height="440" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="7" result="wander" />
      <feDisplacementMap in="SourceGraphic" in2="wander" scale="9" xChannelSelector="R" yChannelSelector="G" result="edge" />
      <feTurbulence type="fractalNoise" baseFrequency="0.62" numOctaves="2" seed="3" />
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -6 5.05" result="grain" />
      <feComposite in="edge" in2="grain" operator="in" />
    </filter>
    <filter id="ma-seal" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="4" result="wander" />
      <feDisplacementMap in="SourceGraphic" in2="wander" scale="2" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </svg>
)
