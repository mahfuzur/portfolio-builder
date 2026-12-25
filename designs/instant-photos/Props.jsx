// The other things on the table: a coffee ring, a stub of pencil, paper clips, tape and the envelope.
import { useState } from 'react'
import { byPen } from './lettering'
import { draw, random } from './scenes'
import s from './table.module.css'

const f = (v) => Math.round(v * 100) / 100

// A ring that dried unevenly: a wavering line, darker on one side, broken where the mug was lifted.
export function Ring({ seed, className }) {
  const r = random(seed)
  const phase = [r() * 6, r() * 6, r() * 6]
  const at = (a, base) => base + Math.sin(a * 2 + phase[0]) * 0.8 + Math.sin(a * 5 + phase[1]) * 0.45 + Math.sin(a * 11 + phase[2]) * 0.22
  const arc = (base, from, to) => Array.from({ length: 61 }, (_, i) => from + ((to - from) * i) / 60).map((a, i) => `${i ? 'L' : 'M'}${f(60 + Math.cos(a) * at(a, base))} ${f(60 + Math.sin(a) * at(a, base))}`).join('')
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <g fill="none" stroke="#8a5a30" strokeLinecap="round">
        <path d={arc(47, 0.35, 6.1)} strokeWidth="4.6" opacity=".13" />
        <path d={arc(48.8, 0.5, 5.7)} strokeWidth="1.5" opacity=".42" />
        <path d={arc(44.9, 1.5, 4.2)} strokeWidth=".8" opacity=".34" />
        <path d={arc(48.6, 2.1, 3.9)} strokeWidth="2.6" opacity=".22" />
        <path d={arc(53, 3.7, 4.05)} strokeWidth="1.8" opacity=".2" />
      </g>
      <g fill="#8a5a30" opacity=".3">
        <circle cx="103" cy="101" r="2.1" />
        <circle cx="109" cy="95" r="1" />
      </g>
    </svg>
  )
}

export function Pencil({ className }) {
  return (
    <svg className={className} viewBox="0 0 130 26" aria-hidden="true" focusable="false">
      <path d="M8 21.500L112 21.500L126 15L20 23z" fill="#5d4630" opacity=".22" />
      <path d="M10 5h12v15H10c-4 0-6-3-6-7.500S6 5 10 5z" fill="#d98b7c" />
      <path d="M20 4.500h15v16H20z" fill="#b9b7ae" />
      <path d="M23 4.500v16M27 4.500v16M31 4.500v16" stroke="#8f8d84" strokeWidth="1.300" />
      <path d="M35 4.500h64v16H35z" fill="#6ea69f" />
      <path d="M35 4.500h64v5H35z" fill="#8bbbb3" />
      <path d="M35 15.500h64v5H35z" fill="#558981" />
      <path d="M99 4.500L122 12.500L99 20.500C102 17.500 97 15.500 100 12.500C97 10 102 7.500 99 4.500z" fill="#e8c79a" />
      <path d="M114 9.700L122 12.500L114 15.300z" fill="#3c3936" />
    </svg>
  )
}

export function Clip({ keep }) {
  return (
    <svg ref={keep} className={s.clip} viewBox="0 0 16 44" aria-hidden="true" focusable="false">
      <path d="M4.600 14V33.500a3.600 3.600 0 0 0 7.200 0V8.500a5 5 0 0 0-10 0V31" transform="translate(.9 1.300)" fill="none" stroke="#3d3326" strokeWidth="1.700" opacity=".25" strokeLinecap="round" />
      <path d="M4.600 14V33.500a3.600 3.600 0 0 0 7.200 0V8.500a5 5 0 0 0-10 0V31" fill="none" stroke="#8d918f" strokeWidth="1.800" strokeLinecap="round" />
      <path d="M4.300 14V33M1.600 9V30.500M11.500 9V33" fill="none" stroke="#e9ebe6" strokeWidth=".6" strokeLinecap="round" />
    </svg>
  )
}

const CUT = 9 // words a strip shows before the rest is folded under

export function Tape({ tape, i, live, t }) {
  const [all, setAll] = useState(false)
  const folds = live && tape.words.length > CUT
  const words = folds && !all ? tape.words.slice(0, CUT - 1) : tape.words
  return (
    <li dir="auto" className={`${s.tape} ${tape.round ? s.round : ''}`} style={{ '--lean': `${[-0.9, 0.7, -0.3, 1.1, -0.6][i % 5]}deg`, '--tone': `${(i * 37) % 9}%` }}>
      <h3>{tape.name}</h3>{words.length > 0 && ': '}
      {words.length > 0 && (
        <ul>
          {words.map((w, j) => (
            <li key={j}>{w}</li>
          ))}
        </ul>
      )}
      {folds && (
        <button type="button" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? t.less : `+${tape.words.length - words.length} ${t.more}`}
        </button>
      )}
    </li>
  )
}

const pen = (text) => (byPen(text) ? '' : s.round)

export function Envelope({ keep, links, name, place, seed }) {
  return (
    <div className={s.envelope} ref={keep} data-envelope>
      <div className={s.flap} aria-hidden="true" />
      <div className={s.stamp} aria-hidden="true">
        <svg viewBox="0 0 100 100" focusable="false" dangerouslySetInnerHTML={{ __html: draw({ name: 'hills', light: 'gold', seed }) }} />
      </div>
      <address>
        <p dir="auto" className={`${s.to} ${pen(name)}`}>{name}</p>
        {place && <p dir="auto" className={`${s.town} ${pen(place)}`}>{place}</p>}
        <ul>
          {links.map((l, i) => (
            <li key={i} dir="auto" className={pen(l.label + l.text)}>
              {l.href ? (
                <a href={l.href}>
                  <span>{l.label}</span> {l.text}
                </a>
              ) : (
                <p>
                  <span>{l.label}</span> {l.text}
                </p>
              )}
            </li>
          ))}
        </ul>
      </address>
    </div>
  )
}
