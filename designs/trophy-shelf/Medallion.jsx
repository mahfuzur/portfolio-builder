import s from './trophy.module.css'

// The twelve reliefs, drawn in a 64 by 64 square. `--cut` is the colour of lines sunk into a shape.
const cut = { fill: 'none', stroke: 'var(--cut)', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' }
const bar = { fill: 'none', stroke: 'currentColor', strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round' }
const DRAWN = {
  star: (
    <>
      <path d="M32 5l7.6 17.6 19.1 1.8-14.4 12.7 4.2 18.7L32 46l-16.5 9.8 4.2-18.7L5.3 24.4l19.1-1.8z" />
      <path {...cut} d="M32 14v18m0 0l17-5.5M32 32l10.5 14.5M32 32L21.5 46.5M32 32l-17-5.5" />
    </>
  ),
  key: (
    <g transform="rotate(42 32 32)">
      <path fillRule="evenodd" d="M32-2a15 15 0 0 1 4 29.4V64h-8V27.4A15 15 0 0 1 32-2zm0 8a7 7 0 1 0 0 14 7 7 0 0 0 0-14z" />
      <path d="M35 43h13v7H35zM35 54h9v7h-9z" />
    </g>
  ),
  bridge: (
    <>
      <path d="M1 41h62v7H1zM15 7h7v51h-7zM42 7h7v51h-7z" />
      <path {...bar} strokeWidth="4" d="M3 35C10 31 15 23 18.5 12 23 27 27 33 32 33s9-6 13.5-21C49 23 54 31 61 35" />
    </>
  ),
  leaf: (
    <>
      <path d="M54 7C24 7 9 21 12 46c.3 2.5 1 4.3 1.6 5.6C40 54 56 38 54 7z" />
      <path {...cut} d="M9 57C20 40 32 28 45 17M22 40l-1.5-13M22 40l14 1.5M32 28.5L31 17M32 28.5l12 1" />
      <path {...bar} strokeWidth="3.5" d="M8 59l6-8" />
    </>
  ),
  wave: (
    <>
      <path {...bar} d="M5 22c6-8 12-8 18 0s12 8 18 0 12-8 18 0" />
      <path {...bar} d="M5 35c6-8 12-8 18 0s12 8 18 0 12-8 18 0" />
      <path {...bar} d="M5 48c6-8 12-8 18 0s12 8 18 0 12-8 18 0" />
    </>
  ),
  hill: (
    <>
      <path d="M2 53L25 13l11 18 7-9 19 31z" />
      <path {...cut} d="M16 29l6 4 4-5 5 6 3-4M25 13v13" />
      <circle cx="49" cy="12" r="5" />
    </>
  ),
  tower: (
    <>
      <path d="M24 22h16l5 35H19zM22 17h20v4H22zM26 9h12v7H26zM32 2l8 6H24z" />
      <path {...cut} d="M22.5 32h19M21 43h22" />
      <path {...bar} strokeWidth="3" d="M19 12L6 8M19 15L7 19M45 12l13-4M45 15l12 4" />
    </>
  ),
  anchor: (
    <>
      <path fillRule="evenodd" d="M32 3a7 7 0 0 1 3 13.3V20h10v6H35v25c8-1.3 13-6 14.5-12.5L44 40l9-13 6 15-5-1.5C51 52 43 60 32 60S13 52 10 40.5L5 42l6-15 9 13-5.5-1.5C16 45 21 49.7 29 51V26H19v-6h10v-3.7A7 7 0 0 1 32 3zm0 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" />
    </>
  ),
  compass: (
    <>
      <path d="M32 1l8 23 23 8-23 8-8 23-8-23-23-8 23-8z" />
      <path d="M50 14l-6 11-5-5zM50 50l-11-6 5-5zM14 50l6-11 5 5zM14 14l11 6-5 5z" />
      <path {...cut} d="M32 7v50M7 32h50M26 26l12 12M38 26L26 38" />
    </>
  ),
  bird: (
    <>
      <path d="M61 21l-9-1.5C49 14 43 13 39.5 17 36 21 35 25 31 27 22 20 12 16 3 16c3 13 11 22 22 25l-11 9c13 3 25 0 31-11 3-5.5 5-11 8-13.5z" />
      <path {...cut} d="M14 23c7 8 14 12 23 12M22 21c4 5 9 8 16 8" />
      <circle cx="46" cy="20" r="1.7" fill="var(--cut)" />
    </>
  ),
  book: (
    <>
      <path d="M30.5 15C24 9 14 8 4 10v40c10-2 20-1 26.5 5zM33.5 15C40 9 50 8 60 10v40c-10-2-20-1-26.5 5z" />
      <path {...cut} d="M10 20c5-.6 10 0 14 2.5M10 29c5-.6 10 0 14 2.5M10 38c5-.6 10 0 14 2.5M54 20c-5-.6-10 0-14 2.5M54 29c-5-.6-10 0-14 2.5M54 38c-5-.6-10 0-14 2.5" />
    </>
  ),
  gear: (
    <>
      <path
        fillRule="evenodd"
        d="M27.5 3h9l1.5 7.3 5.6 2.3 6.2-4.2 6.3 6.4-4.2 6.2 2.4 5.6 7.2 1.4v9l-7.2 1.4-2.4 5.6 4.2 6.2-6.3 6.4-6.2-4.2L38 54.7 36.5 62h-9L26 54.7l-5.6-2.3-6.2 4.2-6.3-6.4 4.2-6.2-2.4-5.6L2.5 37v-9l7.2-1.4 2.4-5.6-4.2-6.2 6.3-6.4 6.2 4.2 5.6-2.3zM32 20a12.5 12.5 0 1 0 0 25 12.5 12.5 0 0 0 0-25z"
      />
      <circle cx="32" cy="32.5" r="5.5" />
      <path {...bar} strokeWidth="3" d="M32 21v23M20.5 32.5h23" />
    </>
  ),
}
export const RELIEFS = Object.keys(DRAWN)

const at = (offset, color) => <stop offset={offset} style={{ stopColor: color }} />

// Everything the medallions are struck from, once for the page.
export function Dies() {
  return (
    <svg className={s.dies} width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        {['lit', 'dull'].map((k) => {
          const c = (to, n) => `color-mix(in oklab, var(--${k === 'lit' ? 'brass' : 'bronze'}), ${to} ${n}%)`
          const low = k === 'lit' ? 1 : 0.55
          return [
            <linearGradient key={`${k}r`} id={`ts-${k}-rim`} x1="0.15" y1="0.05" x2="0.85" y2="0.95">
              {at(0, c('white', 62 * low))}
              {at(0.35, c('white', 6))}
              {at(0.62, c('black', 42))}
              {at(1, c('white', 22 * low))}
            </linearGradient>,
            <linearGradient key={`${k}b`} id={`ts-${k}-bevel`} x1="0.15" y1="0.05" x2="0.85" y2="0.95">
              {at(0, c('black', 52))}
              {at(0.5, c('black', 14))}
              {at(1, c('white', 45 * low))}
            </linearGradient>,
            <radialGradient key={`${k}f`} id={`ts-${k}-field`} cx="0.34" cy="0.26" r="0.86">
              {at(0, c('white', 40 * low))}
              {at(0.4, c('black', 6))}
              {at(1, c('black', 46))}
            </radialGradient>,
            <symbol key={`${k}d`} id={`ts-${k}`} viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="49" fill={`url(#ts-${k}-rim)`} />
              <circle cx="50" cy="50" r="47.6" fill="none" stroke={c('black', 55)} strokeWidth="2.2" strokeDasharray="0.9 1.592" opacity="0.7" />
              <circle cx="50" cy="50" r="42.5" fill={`url(#ts-${k}-bevel)`} />
              <circle cx="50" cy="50" r="40.5" fill={`url(#ts-${k}-field)`} />
              <circle cx="50" cy="50" r="36.5" fill="none" stroke={c('white', 40 * low)} strokeWidth="1.5" strokeDasharray="0.010 3.813" strokeLinecap="round" />
              <circle cx="50" cy="50" r="33.5" fill="none" stroke={c('black', 48)} strokeWidth="0.5" />
            </symbol>,
          ]
        })}
        {RELIEFS.map((k) => (
          <symbol key={k} id={`ts-r-${k}`} viewBox="0 0 64 64" overflow="visible">
            <g fill="currentColor">{DRAWN[k]}</g>
          </symbol>
        ))}
      </defs>
    </svg>
  )
}

const Struck = ({ relief, className }) => (
  <g className={className}>
    <use href={`#ts-r-${relief}`} x="29.3" y="29.6" width="44" height="44" className={s.under} />
    <use href={`#ts-r-${relief}`} x="27.2" y="27.1" width="44" height="44" className={s.over} />
    <use href={`#ts-r-${relief}`} x="28" y="28" width="44" height="44" className={s.face} />
  </g>
)

// One disc, struck twice: in dull bronze, and in brass on top of it. Lighting it fades the brass in.
export default function Medallion({ relief }) {
  return (
    <svg className={s.medallion} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <use href="#ts-dull" width="100" height="100" />
      <Struck relief={relief} className={s.dull} />
      <g className={s.brass}>
        <use href="#ts-lit" width="100" height="100" />
        <Struck relief={relief} className={s.bright} />
      </g>
    </svg>
  )
}

// A brass counter bell, for the foot of the sidebar
export const Bell = () => (
  <svg className={s.bell} viewBox="0 0 64 48" aria-hidden="true" focusable="false">
    <path d="M32 5v7" stroke="var(--brass)" strokeWidth="3" />
    <circle cx="32" cy="5" r="4" fill="url(#ts-lit-field)" />
    <path d="M8 36C8 20 18 11 32 11s24 9 24 25z" fill="url(#ts-lit-field)" />
    <path d="M16 30c1-8 5-12 11-14" fill="none" stroke="color-mix(in oklab, var(--brass), white 75%)" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M4 37h56v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="url(#ts-lit-rim)" />
  </svg>
)
