// The picture on the front: three flat shapes, two inks, one place where they overlap.
// Everything is chosen by the letters of the name, so each name gets its own cover and keeps it.
import { useId } from 'react'
import s from './sleeve.module.css'

// shapes of radius 1 around the origin
const SHAPES = {
  disc: 'M-1 0A1 1 0 1 1 1 0A1 1 0 1 1 -1 0Z',
  half: 'M-1.12 .5A1.12 1.12 0 0 1 1.12 .5Z',
  arch: 'M-.82 1V-.12A.82 .82 0 0 1 .82 -.12V1Z',
  square: 'M-.88 -.88H.88V.88H-.88Z',
  quarter: 'M-.9 .9V-.9A1.8 1.8 0 0 1 .9 .9Z',
  leaf: 'M-.95 .95V-.1A1.05 1.05 0 0 1 .1 -.95H.95V.1A1.05 1.05 0 0 1 -.1 .95Z',
  gable: 'M-1.05 .9L0 -.95L1.05 .9Z',
}
const PAIRS = [
  ['disc', 'arch'], ['half', 'disc'], ['square', 'disc'], ['disc', 'leaf'], ['arch', 'half'], ['quarter', 'disc'],
  ['disc', 'gable'], ['leaf', 'half'], ['disc', 'half'], ['arch', 'quarter'], ['gable', 'disc'], ['disc', 'square'],
]

function numbers(text) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296
  }
}

export default function CoverArt({ name }) {
  const id = useId()
  const next = numbers(name)
  const [a, b] = PAIRS[Math.floor(next() * PAIRS.length)]
  const swap = next() < 0.5
  const round = (n) => Math.round(n * 100) / 100
  const spin = (kind) => (kind === 'disc' || kind === 'arch' ? 0 : Math.floor(next() * 4) * 90)
  const one = `translate(${round(32 + next() * 4)} ${round(53 + next() * 2)}) scale(${round(28 + next() * 2)}) rotate(${spin(a)})`
  const two = `translate(${round(73 + next() * 5)} ${round(45 + next() * 3)}) scale(${round(29 + next() * 2)}) rotate(${spin(b)})`
  const [ink, other] = swap ? [s.tomato, s.teal] : [s.teal, s.tomato]
  const line = next() < 0.5 ? ink : other
  return (
    <svg className={s.art} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <path d={SHAPES[a]} transform={one} />
        </clipPath>
      </defs>
      <rect className={line} x="-60" y="88.5" width="220" height="4" />
      <path className={ink} d={SHAPES[a]} transform={one} />
      <path className={other} d={SHAPES[b]} transform={two} />
      <g clipPath={`url(#${id})`}>
        <path className={s.both} d={SHAPES[b]} transform={two} />
      </g>
    </svg>
  )
}
