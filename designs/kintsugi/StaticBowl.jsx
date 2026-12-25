// The mended bowl as a plain drawing. It stands in the page for visitors without scripts, or without a canvas.
import { BAND, FOOT, RIM, pathOf } from './geometry'
import s from './kintsugi.module.css'

export default function StaticBowl({ m, g }) {
  const gold = g.edges.filter((e) => e.b && e.kind !== 'rim').map((e) => `M${e.pts.map((p) => p.join(' ')).join('L')}`).join('')
  const { colors: c } = m
  return (
    <svg className={s.still} viewBox="-520 -520 1040 1040" aria-hidden="true">
      <defs>
        <radialGradient id="kg-wall" cx="0.36" cy="0.32" r="0.78">
          <stop offset="0" stopColor="#1d2c25" stopOpacity="0.42" />
          <stop offset="0.45" stopColor="#1d2c25" stopOpacity="0.06" />
          <stop offset="1" stopColor="#fbfff2" stopOpacity="0.34" />
        </radialGradient>
      </defs>
      <circle cx="9" cy="14" r={RIM} fill="#000" opacity="0.5" />
      <path d={pathOf([g.rimLoop])} fill={c.glaze} />
      <circle r={(BAND[0] + BAND[1]) / 2} fill="none" stroke={c.band} strokeWidth={BAND[1] - BAND[0]} opacity="0.94" />
      <path d={pathOf([g.rimLoop])} fill="url(#kg-wall)" stroke="#84633f" strokeWidth="6" />
      <circle r={FOOT - 14} fill="none" stroke="#24382f" strokeOpacity="0.4" strokeWidth="2.4" />
      <path d={gold} fill="none" stroke="#48220f" strokeWidth="11" strokeLinejoin="round" strokeLinecap="round" />
      <path d={gold} fill="none" stroke={c.gold} strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />
      <path d={gold} fill="none" stroke={c.goldLight} strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" transform="translate(-1 -1.4)" />
    </svg>
  )
}
