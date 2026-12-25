import { Fragment } from 'react'
import { dark, pale } from './weave'
import s from './loom.module.css'

// A pattern band across the whole cloth. It says nothing, so it is hidden from screen readers.
export const Strip = ({ of, className = '' }) => (
  <div
    className={`${s.strip} ${className}`}
    data-rows={of.yarn.join()}
    style={{ height: of.h, '--c': of.yarn[0], backgroundImage: of.src, backgroundSize: `${of.w}px ${of.h}px` }}
    aria-hidden="true"
  />
)

// A length of plain weave: the only ground words are placed on.
export const Field = ({ of, className = '', children, ...rest }) => (
  <div
    className={`${s.field} ${className}`}
    data-rows={of ? of.colour : ''}
    style={of ? { '--c': of.colour, '--ink': of.ink, backgroundImage: of.ground } : undefined}
    {...rest}
  >
    {children}
  </div>
)

export const Link = ({ href, children }) => (
  <a className={s.link} href={href}>
    {children}
  </a>
)

// An address that may be broken after a slash, a dot or an @, but not in the middle of a word.
export const Address = ({ children }) =>
  children.split(/(?<=[/@.])/).map((t, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {t}
    </Fragment>
  ))

export const Paragraphs = ({ of, className }) => of.map((t, i) => <p key={i} className={className}>{t}</p>)

export const Points = ({ of }) =>
  of.length > 0 && (
    <ul className={s.points}>
      {of.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  )

const round = (n) => Math.round(n * 10) / 10

// A hank of dyed yarn on a peg.
export function Skein({ colour }) {
  const strands = Array.from({ length: 13 }, (_, i) => {
    const k = (i - 6) / 6
    const wide = 9 + Math.abs(k) * 15
    const side = k < 0 ? -1 : 1
    const low = 150 + (1 - Math.abs(k)) * 9 + ((i * 7) % 5)
    return {
      d: `M32 13C${round(32 + side * wide * 1.2)} ${round(16 + i)} ${round(32 + side * wide)} 62 ${round(32 + side * wide * 0.42)} 82S${round(32 - side * wide * 0.9)} 124 ${round(32 - side * wide * 0.5 + k * 3)} ${low}`,
      c: i % 3 === 0 ? pale(colour, 0.16) : i % 3 === 1 ? colour : dark(colour, 0.2),
    }
  })
  return (
    <svg viewBox="0 0 64 170" width="64" height="170">
      <g fill="none" strokeLinecap="round">
        {strands.map((x, i) => (
          <path key={`u${i}`} d={x.d} stroke={dark(colour, 0.5)} strokeWidth="7" />
        ))}
        {strands.map((x, i) => (
          <path key={i} d={x.d} stroke={x.c} strokeWidth="4" />
        ))}
        <path d="M19 78q13 9 26 0M18 83q14 9 28 0M19 88q13 9 26 0" stroke={dark(colour, 0.34)} strokeWidth="3.4" />
        <path d="M19 77.5q13 9 26 0M18 82.5q14 9 28 0M19 87.5q13 9 26 0" stroke={pale(colour, 0.12)} strokeWidth="1.6" />
      </g>
      <circle cx="32" cy="12" r="7" fill="#8d5f34" />
      <circle cx="30.5" cy="10.5" r="3.4" fill="#c79560" />
    </svg>
  )
}

// A tassel at the end of the cloth, one for each link.
export function Tassel({ colour }) {
  const n = 11
  return (
    <svg className={s.tassel} viewBox="0 0 44 92" width="44" height="92" aria-hidden="true">
      <g fill="none" strokeLinecap="round">
        {Array.from({ length: n }, (_, i) => {
          const k = (i - (n - 1) / 2) / ((n - 1) / 2)
          const d = `M${round(22 + k * 5)} 24C${round(22 + k * 13)} 36 ${round(22 + k * 13)} 60 ${round(22 + k * 15)} ${86 - ((i * 5) % 4)}`
          return (
            <g key={i}>
              <path d={d} stroke={dark(colour, 0.45)} strokeWidth="4.2" />
              <path d={d} stroke={i % 2 ? colour : pale(colour, 0.16)} strokeWidth="2.6" />
            </g>
          )
        })}
      </g>
      <ellipse cx="22" cy="14" rx="9.5" ry="10" fill={colour} />
      <path d="M14 9q8-6 16 0M13 14q9-6 18 0M14 19q8-5 16 0" fill="none" stroke={dark(colour, 0.3)} strokeWidth="1.2" />
      <path d="M15 24.5h14M15 28h14" stroke="var(--warp)" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

// The tools put down on the lower beam when the cloth is finished.
export const Tools = () => (
  <svg className={s.tools} viewBox="0 0 210 40" width="210" height="40" aria-hidden="true">
    <path d="M4 28C30 14 50 16 72 16s42-2 68 12c-26 12-46 11-68 11S30 40 4 28Z" fill="#6f451d" />
    <path d="M4 26C30 12 50 14 72 14s42-2 68 12c-26 11-46 10-68 10S30 37 4 26Z" fill="#c08a4f" />
    <path d="M10 25C32 14 52 15.500 72 15.500s40-1.500 62 9.500" fill="none" stroke="#e8c08a" strokeWidth="1.400" />
    <ellipse cx="72" cy="25" rx="36" ry="6" fill="#3a2413" />
    <ellipse cx="72" cy="25" rx="29" ry="4.400" fill="var(--madder)" />
    <path d="M54 22l2 6M62 21l2 8M70 21l2 8M78 21l2 8M86 22l2 6" stroke="#5f2017" strokeWidth="1" />
  </svg>
)
