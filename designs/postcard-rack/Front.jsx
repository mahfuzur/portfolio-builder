// The picture sides. Every card is a 300 by 200 drawing with a white border.
import { memo } from 'react'
import { fit, isRtl } from './lettering'
import { drawScene, lightOf, SCENES } from './scenes'
import { Emblem, emblemsFor } from './Emblems'

const LETTER = { fontFamily: 'var(--letter)', fontWeight: 400 }
const INKS = ['#d1483b', '#2f7fa3', '#2f6c58', '#c98a12', '#2d3436']
export const inkOf = (i) => (i % 5 === 0 ? 'var(--red)' : i % 5 === 1 ? 'var(--sea)' : INKS[i % 5])

// Shared by every card on the page: the printer's dots and the engraver's lines.
export function Dots() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        {Array.from({ length: 10 }, (_, k) =>
          ['a', 'b'].map((s) => (
            <pattern key={k + s} id={`pr-dot-${k}${s}`} width="6" height="6" patternUnits="userSpaceOnUse" x={s === 'b' ? 3 : 0} y="2">
              <circle cx="3" cy="3" r={0.45 + k * 0.2} fill="#fff7e0" opacity=".42" />
            </pattern>
          ))
        )}
        <pattern id="pr-engrave" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)">
          <rect width="3" height="1" fill="#fffdf6" opacity=".32" />
        </pattern>
      </defs>
    </svg>
  )
}

const Scene = ({ card, x = 8, y = 8, w = 284, h = 184 }) => (
  <svg x={x} y={y} width={w} height={h} viewBox="0 0 284 184" preserveAspectRatio="xMidYMid slice" dangerouslySetInnerHTML={{ __html: drawScene(card.scene, card.time, card.seed) }} />
)

// ---- a place: its view with its name painted across the sky

function Place({ card }) {
  const c = lightOf(card.time)
  const { lines, size } = fit(card.name, { width: 246, max: 40, min: 23, lines: 2, most: 44 })
  const tilt = [-4, -2.5, 2.5, -3.5][card.seed % 4]
  const dark = card.time === 'night' || card.time === 'dusk'
  const [fill, back] = [
    ['#fbf7ec', 'var(--red)'],
    ['var(--sun)', c.ink],
    ['#fbf7ec', dark ? 'var(--red)' : 'var(--sea)'],
  ][card.seed % 3]
  const top = card.greet ? 38 : 24
  const rows = lines.map((t, i) => ({ t, y: top + size * 0.72 + i * size * 1.02 }))
  const text = (props, dx = 0, dy = 0) =>
    rows.map((r, i) => (
      <text key={i} x={150 + dx} y={r.y + dy} fontSize={size} textAnchor="middle" {...props}>
        {r.t}
      </text>
    ))
  const joinedUp = isRtl(card.name) // letters that touch take a thinner edge and no outline of their own
  const edge = joinedUp ? 3.2 : Math.max(3.5, size * 0.17)
  return (
    <>
      <Scene card={card} />
      <g transform={`rotate(${tilt} 150 56)`} style={LETTER} strokeLinejoin="round">
        {text({ fill: c.ink, stroke: c.ink, strokeWidth: edge }, 2.5, 3.5)}
        {text({ fill: back, stroke: back, strokeWidth: edge }, 0.8, 1.2)}
        {text({ fill, stroke: c.ink, strokeWidth: joinedUp ? 0 : 0.9 })}
        {card.greet && (
          <text x={Math.max(26, 150 - 124)} y="32" fontSize="21" fontWeight="700" fill="#fffdf4" stroke={c.ink} strokeWidth="3.200" paintOrder="stroke" style={{ fontFamily: 'var(--hand)' }}>
            Greetings from
          </text>
        )}
      </g>
    </>
  )
}

// ---- a project: its name in letters large enough to hold the view

function Letters({ card, id }) {
  const { lines } = fit(card.name.toUpperCase(), { width: 258, max: 80, min: 46, lines: 3, most: 40 })
  const grounds = [
    ['var(--red)', '#e2695b'],
    ['var(--sea)', '#4b98b8'],
    ['var(--sun)', '#f7cb63'],
    ['#2f6c58', '#4a8a72'],
  ][(card.ground || 0) % 4]
  const gap = 7
  const tall = (156 - gap * (lines.length - 1)) / lines.length
  // each line is set to the full width, then drawn out to the height it has been given
  const rows = lines.map((t, i) => {
    const one = fit(t, { width: 256, max: 96, min: 1, lines: 1, most: 60 })
    const cap = one.size * 0.7
    const stretch = Math.min(2.3, tall / cap)
    const h = cap * stretch
    return { t: one.lines[0], size: one.size, stretch, h, i }
  })
  const total = rows.reduce((n, r) => n + r.h, 0) + gap * (rows.length - 1)
  let y = 100 - total / 2
  for (const r of rows) {
    y += r.h
    r.at = `translate(150 ${y.toFixed(1)}) scale(1 ${r.stretch.toFixed(3)})`
    y += gap
  }
  const draw = (props, dx = 0, dy = 0) => (
    <g transform={`translate(${dx} ${dy})`}>
      {rows.map((r) => (
        <text key={r.i} transform={r.at} fontSize={r.size} textAnchor="middle" {...props}>
          {r.t}
        </text>
      ))}
    </g>
  )
  return (
    <>
      <svg x="8" y="8" width="284" height="184" viewBox="0 0 284 184">
        <rect width="284" height="184" fill={grounds[0]} />
        {Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2 + 0.1
          const b = a + Math.PI / 14
          return <path key={i} d={`M142 92L${(142 + Math.cos(a) * 220).toFixed(1)} ${(92 + Math.sin(a) * 220).toFixed(1)}L${(142 + Math.cos(b) * 220).toFixed(1)} ${(92 + Math.sin(b) * 220).toFixed(1)}z`} fill={grounds[1]} />
        })}
      </svg>
      <defs>
        <clipPath id={`${id}-in`}>
          {rows.map((r) => (
            <text key={r.i} transform={r.at} fontSize={r.size} textAnchor="middle" style={LETTER}>
              {r.t}
            </text>
          ))}
        </clipPath>
      </defs>
      <g style={LETTER} strokeLinejoin="round">
        {draw({ fill: '#2d3436', stroke: '#2d3436', strokeWidth: 7 }, 3.5, 4.5)}
        {draw({ fill: '#2d3436', stroke: '#2d3436', strokeWidth: 7 }, 1.5, 2)}
        {draw({ fill: '#fbf7ec', stroke: '#fbf7ec', strokeWidth: 6 })}
      </g>
      <g clipPath={`url(#${id}-in)`}>
        <Scene card={card} y={100 - total / 2 - 8} h={total + 16} />
      </g>
      <g style={LETTER}>{draw({ fill: 'none', stroke: '#2d3436', strokeWidth: 1.1 })}</g>
    </>
  )
}

// ---- the skills: a sheet of stamps, not yet torn apart

function Sheet({ card }) {
  const list = card.stamps
  const k = list.length
  const cols = k <= 2 ? k : k <= 4 ? 2 : k <= 6 ? 3 : 4
  const rows = Math.ceil(k / cols)
  const w = 268 / cols
  const h = 168 / rows
  const pics = emblemsFor(list)
  const cells = Array.from({ length: cols * rows }, (_, i) => i)
  return (
    <>
      <rect x="8" y="8" width="284" height="184" fill="var(--sea)" />
      <rect x="8" y="8" width="284" height="184" fill="url(#pr-engrave)" />
      <rect x="16" y="16" width="268" height="168" fill="#fffdf6" />
      {cells.map((i) => {
        const x = 16 + (i % cols) * w
        const y = 16 + Math.floor(i / cols) * h
        const s = Math.min(w - 20, h - 18) / 24
        const ink = list[i] ? inkOf(list[i].hue) : '#d8d0bc'
        return (
          <g key={i}>
            <rect x={x + 6} y={y + 6} width={w - 12} height={h - 12} fill={ink} />
            <rect x={x + 6} y={y + 6} width={w - 12} height={h - 12} fill="url(#pr-engrave)" />
            {list[i] && (
              <g transform={`translate(${x + w / 2 - 12 * s} ${y + h / 2 - 12 * s}) scale(${s})`}>
                <Emblem name={pics[i]} stroke="#fffdf6" width={1.5} />
              </g>
            )}
          </g>
        )
      })}
      <g stroke="#a99f86" strokeWidth="2" strokeDasharray="0 4.400" strokeLinecap="round">
        {Array.from({ length: cols - 1 }, (_, i) => (
          <path key={`v${i}`} d={`M${16 + (i + 1) * w} 18V184`} />
        ))}
        {Array.from({ length: rows - 1 }, (_, i) => (
          <path key={`h${i}`} d={`M18 ${16 + (i + 1) * h}H284`} />
        ))}
      </g>
    </>
  )
}

// ---- the card to send back

function Reply() {
  return (
    <>
      <svg x="8" y="8" width="284" height="184" viewBox="0 0 284 184">
        <rect width="284" height="184" fill="var(--sun)" />
        {Array.from({ length: 24 }, (_, i) => (
          <g key={i} fill={i % 2 ? 'var(--sea)' : 'var(--red)'}>
            <path d={`M${i * 13 - 6} 0h7l-6 9h-7z`} />
            <path d={`M${i * 13 - 6} 175h7l-6 9h-7z`} />
          </g>
        ))}
        <path d="M0 152H284V175H0z" fill="#2f6c58" />
        {/* a box to post it in */}
        <g transform="translate(214 26)">
          <path d="M14 96h26v30h-26z" fill="#2d3436" />
          <path d="M0 26C0 6 14 0 27 0s27 6 27 26v74H0z" fill="var(--red)" />
          <path d="M0 26C0 6 14 0 27 0s27 6 27 26v4H0z" fill="#2d3436" opacity=".18" />
          <rect x="9" y="38" width="36" height="7" rx="2" fill="#2d3436" />
          <rect x="13" y="56" width="28" height="20" fill="#fbf7ec" />
          <path d="M17 62h20M17 67h20M17 72h12" stroke="#2d3436" strokeWidth="1.500" />
          <path d="M16 40L-14 22L-24 38L8 54z" fill="#fbf7ec" stroke="#2d3436" strokeWidth="1.300" strokeLinejoin="round" />
          <path d="M-14 22L-6 38L16 40" fill="none" stroke="#2d3436" strokeWidth="1.300" strokeLinejoin="round" />
        </g>
      </svg>
      <g style={LETTER} strokeLinejoin="round" transform="rotate(-4 100 90)">
        {[
          ['WRITE', 78],
          ['BACK', 122],
        ].map(([t, y]) => (
          <g key={t} fontSize={t === 'WRITE' ? 40 : 46}>
            <text x="25" y={y + 3.5} fill="#2d3436" stroke="#2d3436" strokeWidth="7">
              {t}
            </text>
            <text x="22" y={y} fill="#fbf7ec" stroke="var(--red)" strokeWidth="6" paintOrder="stroke">
              {t}
            </text>
          </g>
        ))}
      </g>
      <text x="24" y="150" fontSize="22" fontWeight="700" fill="#2d3436" style={{ fontFamily: 'var(--hand)' }}>
        the reply is already paid
      </text>
    </>
  )
}

// ---- a plain view, with a printed line under it

function Plain({ card }) {
  return (
    <>
      <Scene card={card} h={166} />
      <text x="150" y="187.500" fontSize="9.500" letterSpacing="1.800" textAnchor="middle" fontWeight="600" fill="#5b5a50" style={{ fontFamily: 'var(--print)' }}>
        {SCENES[card.scene].title.toUpperCase()}
      </text>
    </>
  )
}

function Front({ card, id, stretch }) {
  return (
    <svg viewBox="0 0 300 200" preserveAspectRatio={stretch ? 'none' : 'xMidYMid meet'} width="100%" height="100%" aria-hidden="true" focusable="false">
      <rect width="300" height="200" fill="#fffdf6" />
      {card.kind === 'spare' ? <Plain card={card} /> : card.kind === 'skills' ? <Sheet card={card} /> : card.kind === 'contact' ? <Reply /> : card.kind === 'project' ? <Letters card={card} id={id} /> : <Place card={card} />}
    </svg>
  )
}
export default memo(Front)
