// The name, a sentence and the link marks, in the middle of the rings.
import s from './dataviz.module.css'
import { measure } from './labels'

// Break into lines no wider than `room`; words may also break after a hyphen
function wrap(text, room, width) {
  const lines = ['']
  for (const bit of text.split(/(?<=[\s-])/u)) {
    const last = lines[lines.length - 1]
    if (last && width((last + bit).trim()) > room) lines.push(bit)
    else lines[lines.length - 1] = last + bit
  }
  return { count: lines.length, widest: Math.max(...lines.map((l) => width(l.trim()))) }
}

// The biggest size at which the name takes three lines at most, and whether the sentence fits under it
export function fitCentre(m, radius, compact, links, touch, family) {
  const room = radius * (compact ? 1.62 : 1.5)
  let size = Math.round(Math.min(compact ? 27 : radius > 200 ? 50 : 38, radius * (links && touch ? 0.28 : 0.32)))
  let set
  for (; size > 12; size--) {
    set = wrap(m.name, room, (t) => measure(t, size, 650, family))
    if (set.count <= 3 && set.widest <= room && set.count * size * 1.06 <= radius * (compact ? 0.95 : 0.66)) break
  }
  const text = compact ? 12 : 13.5
  const left = radius * (compact ? 1.35 : links ? (touch ? 1.22 : 1.36) : 1.5) - set.count * size * 1.06
  const good = (t) => t && wrap(t, room * 0.96, (x) => measure(x, text, 400, family)).count * text * 1.36 <= left
  const line = (compact ? [m.label] : [m.sentence, m.label]).find(good) || ''
  return { size, room, line, text }
}

const Glyph = ({ link }) =>
  link.kind === 'mail' ? (
    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
      <path d="M1.7 3.7h12.6v8.6H1.7zM1.7 4l6.3 5 6.3-5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  ) : link.kind === 'web' ? (
    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
      <path d="M8 1.7a6.3 6.3 0 1 0 0 12.6A6.3 6.3 0 0 0 8 1.7zM1.7 8h12.6M8 1.7c2.2 1.8 2.9 4 2.9 6.3S10.2 12.5 8 14.3C5.8 12.5 5.1 10.3 5.1 8S5.8 3.5 8 1.7z" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  ) : (
    <span aria-hidden="true">{Array.from(link.label).slice(0, 2).join('')}</span>
  )

export const Mark = ({ link, style, words }) => (
  <a className={words ? s.linkWide : s.link} style={style} href={link.href} aria-label={`${link.label}: ${link.text}`} data-tip={link.label}>
    <i>
      <Glyph link={link} />
    </i>
    {words && <span>{link.label}</span>}
  </a>
)

export default function Centre({ m, radius, fit, marks, touch }) {
  const step = touch ? 45 : 35
  const r = radius - (touch ? 27 : 25)
  const turn = step / r
  return (
    <div className={s.centre} style={radius ? { width: radius * 2, height: radius * 2 } : undefined} data-marks={marks || undefined}>
      <div className={s.who} style={fit ? { width: fit.room } : undefined}>
        <h1 dir="auto" style={fit ? { fontSize: fit.size } : undefined}>
          {m.name}
        </h1>
        {fit ? fit.line && <p dir="auto" style={{ fontSize: fit.text }}>{fit.line}</p> : (m.sentence || m.label) && <p dir="auto">{m.sentence || m.label}</p>}
      </div>
      {marks &&
        m.contact.map((link, i) => {
          const a = Math.PI + ((m.contact.length - 1) / 2 - i) * turn
          return <Mark key={link.href + i} link={link} style={{ left: radius + r * Math.sin(a), top: radius - r * Math.cos(a) }} />
        })}
    </div>
  )
}
