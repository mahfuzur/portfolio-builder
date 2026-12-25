// Ink over paper, wash over ink. The two are separate layers: the lines draw themselves stroke by
// stroke, and the colour, which is costly to soften, is painted once and only fades in.
import { memo } from 'react'
import { PLATE } from './specimens'
import s from './guide.module.css'

const TONE = { moss: 'var(--moss)', rust: 'var(--rust)', sky: 'var(--sky)', ochre: 'var(--ochre)', ink: 'var(--ink)' }

function Paints({ id, paints }) {
  return (
    <defs>
      {paints.map(([a, b], i) => (
        <linearGradient key={i} id={`${id}${'abc'[i]}`} x1="0" y1="0" x2=".6" y2="1">
          <stop style={{ stopColor: TONE[a] }} />
          <stop offset="1" style={{ stopColor: TONE[b] }} />
        </linearGradient>
      ))}
    </defs>
  )
}
const fill = (id, tone) => (tone === 'shade' ? 'var(--ink)' : `url(#${id}${tone})`)

const Ink = ({ art }) =>
  art.ink.map((i, n) => (
    <path key={n} d={i.d} data-p={i.part} data-solid={i.solid ? '' : undefined} data-faint={i.faint ? '' : undefined} style={{ '--w': i.w, '--l': i.len, '--f': i.from, '--t': i.time }} />
  ))
const Wash = ({ art, id }) => art.wash.map((w, n) => <path key={n} d={w.d} data-p={w.part} fill={fill(id, w.tone)} fillOpacity={w.a} />)

// one specimen, or several on one plate (`arts`), filling its parent
export const Art = memo(function Art({ id, arts, pool, slow }) {
  const box = `0 0 ${PLATE.w} ${PLATE.h}`
  return (
    <>
      <svg className={s.ink} viewBox={box} aria-hidden="true" data-slow={slow ? '' : undefined}>
        {arts.map((art, i) => (
          <Ink key={i} art={art} />
        ))}
      </svg>
      <svg className={s.wash} viewBox={box} aria-hidden="true" data-slow={slow ? '' : undefined}>
        {arts.map((art, i) => (
          <Paints key={i} id={`${id}-${i}`} paints={art.paints} />
        ))}
        <g filter="url(#fg-wash)">
          {pool && <path d={pool} fill="var(--sky)" fillOpacity=".34" />}
          {arts.map((art, i) => (
            <Wash key={i} art={art} id={`${id}-${i}`} />
          ))}
        </g>
      </svg>
    </>
  )
})

// a thumbnail: outlines and flat colour, drawn at once
export const Mini = memo(function Mini({ id, art }) {
  return (
    <svg className={s.mini} viewBox={art.view} aria-hidden="true">
      <Paints id={id} paints={art.paints} />
      {art.ink.map((i, n) => (
        <path key={n} d={i.d} fill={i.solid ? 'var(--page)' : 'none'} stroke={i.w ? 'var(--ink)' : 'none'} vectorEffect="non-scaling-stroke" />
      ))}
      <g className={s.miniwash}>
        <Wash art={art} id={id} />
      </g>
    </svg>
  )
})

// The watercolour: ragged edges, pigment gathering along them, pools and grain.
export function Water() {
  return (
    <svg className={s.water} width="0" height="0" aria-hidden="true">
      <filter id="fg-wash" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="3" seed="4" result="big" />
        <feDisplacementMap in="SourceGraphic" in2="big" scale="13" xChannelSelector="R" yChannelSelector="G" result="wet" />
        <feGaussianBlur in="wet" stdDeviation="4" result="soft" />
        <feComposite in="wet" in2="soft" operator="arithmetic" k1="-.6" k2="1.5" k3="0" k4="0" result="edge" />
        <feColorMatrix in="big" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 2.15" result="pools" />
        <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="9" result="fine" />
        <feColorMatrix in="fine" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.75" result="grain" />
        <feComposite in="edge" in2="pools" operator="in" result="a" />
        <feComposite in="a" in2="grain" operator="in" />
      </filter>
    </svg>
  )
}

const ICONS = {
  introduction: 'M4 22C9 14 15 9 24 5M9 16C6 15 5 12 6 9 9 9 11 12 9 16ZM15 10.5C13 8 13 5 15 3 17.500 5 17.500 8 15 10.500ZM12 13.500C15 12.500 18 14 19 17 16 18.500 13 17 12 13.500Z',
  habitats: 'M14 26V12M14 25C5 21 4 12 14 2 24 12 23 21 14 25ZM14 12 9.500 9M14 16 8 12.500M14 12 18.500 9M14 16 20 12.500M14 20 19 17M14 20 9 17',
  specimens: 'M14 24 3.500 12C4 5 9 3 14 3S24 5 24.500 12ZM14 24 8 5M14 24 12 3.500M14 24 16 3.500M14 24 20 5M10 24H18',
  marks: 'M6 26C9 18 13 12 20 5M9 19C4 14 9 4 23 2 25 13 18 21 9 19ZM12 14.500 9 11M15.500 10.500 13 7M12.500 15 18 16M16 11 21 11.500',
  origins: 'M14 26V14M14 14C14 8 9 6 4 7 4 12 8 15 14 14ZM14 11C14 5 19 3 24 4 24 9 20 12 14 11ZM8 26H20',
  sightings: 'M3 19C3 23.500 11 23.500 11 19L10 6H5ZM17 19C17 23.500 25 23.500 25 19L23 6H18ZM11 13H17M3 19C3 15.500 11 15.500 11 19M17 19C17 15.500 25 15.500 25 19',
}
export const Icon = ({ id }) => (
  <svg className={s.icon} viewBox="0 0 28 28" aria-hidden="true">
    <path d={ICONS[id]} />
  </svg>
)
