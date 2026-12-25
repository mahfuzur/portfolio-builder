// Drawings made of straight cuts: the crest of a role, and the small mark of a skill.
import { useId } from 'react'
import { isLatin } from './model'
import s from './select.module.css'

// eight plates on a 200 by 200 field, each with room for two letters across its middle
const PLATES = [
  '46,16 184,16 184,154 154,184 16,184 16,46',
  '18,18 182,18 182,122 100,194 18,122',
  '52,20 148,20 196,100 148,180 52,180 4,100',
  '56,24 198,24 144,176 2,176',
  '100,0 200,100 100,200 0,100',
  '16,26 80,26 100,46 120,26 184,26 184,174 120,174 100,154 80,174 16,174',
  '100,6 184,70 184,184 16,184 16,70',
  '60,12 140,12 188,60 188,140 140,188 60,188 12,140 12,60',
]

// Two letters cut out of a plate, so whatever lies behind the crest shows through them.
export default function Crest({ letters, frame, ring = false, className = '' }) {
  const id = `crest${useId().replace(/\W/g, '')}`
  const points = PLATES[frame % PLATES.length]
  const wide = (letters.match(/[MW]/g) || []).length
  const size = isLatin(letters) ? 92 - wide * 9 : 58
  return (
    <svg className={`${s.crest} ${className}`} viewBox="-6 -6 212 212" aria-hidden="true" focusable="false">
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x="-6" y="-6" width="212" height="212">
          <polygon points={points} fill="#fff" />
          <text x="100" y="100" dy="0.33em" textAnchor="middle" fontSize={size} fill="#000">
            {letters}
          </text>
          {ring && <path d="M118 212 L212 118" stroke="#000" strokeWidth="5" />}
        </mask>
      </defs>
      {ring && <polygon className={s.ring} points={points} pathLength="100" />}
      <g transform={ring ? 'translate(100 100) scale(.88) translate(-100 -100)' : undefined}>
        <g mask={`url(#${id})`}>
          <rect className={s.plate} x="-6" y="-6" width="212" height="212" />
          <polygon className={s.facet} points="206,-6 206,206 -6,206" />
        </g>
      </g>
    </svg>
  )
}

// One quarter of a mark; the other three are the same cut turned round.
const CUTS = [
  '16,16 16,2 2,16',
  '16,16 2,16 2,2',
  '16,2 9,9 16,16',
  '2,2 16,2 9,9',
  '16,16 4,16 10,4',
  '2,2 12,2 2,12',
]
function hash(text) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return (h ^ (h >>> 13)) >>> 0
}

// The same skill wears the same mark in every role. A line that names no skill gets a plain slash.
export function Mark({ of }) {
  const h = hash(of || '')
  const a = h % CUTS.length
  const b = (a + 1 + (Math.floor(h / 7) % (CUTS.length - 1))) % CUTS.length
  return (
    <svg className={s.mark} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      {of ? (
        [0, 90, 180, 270].map((turn) => <polygon key={turn} points={CUTS[turn % 180 ? b : a]} transform={`rotate(${turn} 16 16)`} />)
      ) : (
        <polygon points="20,3 27,3 12,29 5,29" />
      )}
    </svg>
  )
}
