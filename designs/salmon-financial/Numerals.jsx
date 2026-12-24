// The two ways a number is printed: still, inside a text, and on drums, in a table's last line.
import s from './salmon.module.css'

// Sets every number in a text in the figure face, left to right whatever the script around it
export function Fig({ children }) {
  const bits = String(children ?? '').split(/(\d(?:[\d.,:/–-]*\d)?)/)
  return bits.map((t, i) => (i % 2 ? <span key={i} className={s.fig}>{t}</span> : t))
}

const FACES = ['', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

// A counter `places` characters wide. Each digit is a drum of its own that turns to its new face; the units settle last.
export function Roll({ value, places }) {
  const chars = String(value).padStart(places, ' ').split('')
  return (
    <span className={s.roll}>
      {chars.map((c, i) => {
        const fromRight = chars.length - 1 - i
        if (c === '.') return <span key={fromRight} className={s.point}>.</span>
        return (
          <span key={fromRight} className={s.drum}>
            <span className={s.strip} style={{ '--at': FACES.indexOf(c.trim()), '--place': Math.min(fromRight, 4) }}>
              {FACES.map((f) => <span key={f}>{f}</span>)}
            </span>
          </span>
        )
      })}
    </span>
  )
}

// One range bar on the shared axis: from the first year to the last, as a share table shows a year's high and low
export function Range({ axis, span, slim }) {
  if (!axis) return null
  return (
    <span className={`${s.range} ${slim ? s.slim : ''}`} aria-hidden="true">
      {axis.ticks.map((t) => <i key={t.year} style={{ insetInlineStart: `${t.at}%` }} />)}
      {span && <b className={span.open ? s.stillOpen : ''} style={{ insetInlineStart: `${axis.at(span.a)}%`, width: `${axis.at(span.b) - axis.at(span.a)}%` }} />}
    </span>
  )
}

export function Ticks({ axis }) {
  return (
    <span className={s.ticks} aria-hidden="true">
      {axis.ticks.map((t) => (
        <span key={t.year} className={t.at < 8 ? s.tickFirst : t.at > 92 ? s.tickLast : ''} style={{ insetInlineStart: `${t.at}%` }}>
          {t.year}
        </span>
      ))}
    </span>
  )
}
