import { Fragment } from 'react'
import s from './table.module.css'

// One mark for each family, so that colour is never the only sign of it.
const SHAPES = [
  <circle key="0" cx="5" cy="5" r="4" />,
  <path key="1" d="M5 .8 9.6 9H.4z" />,
  <path key="2" d="M1 1h8v8H1z" />,
  <path key="3" d="M5 0l5 5-5 5-5-5z" />,
  <path key="4" d="M3.5 0h3v3.5H10v3H6.5V10h-3V6.5H0v-3h3.5z" />,
  <path key="5" d="M0 5a5 5 0 0 1 10 0z M0 7h10v2H0z" />,
  <path key="6" d="M5 1.2A3.8 3.8 0 1 1 5 8.8 3.8 3.8 0 0 1 5 1.2z" fill="none" stroke="currentColor" strokeWidth="2" />,
  <path key="7" d="M1.5 1.5h7v7h-7z" fill="none" stroke="currentColor" strokeWidth="2" />,
]
export const Glyph = ({ look }) => (
  <svg className={s.glyph} viewBox="0 0 10 10" aria-hidden="true">
    {SHAPES[look]}
  </svg>
)

export const Symbol = ({ of }) => (
  <>
    {of.text}
    {of.sub && <sub>{of.sub}</sub>}
  </>
)

// Dates keep their direction in a chart that runs from right to left.
const Line = ({ children }) => <bdi dir={/[\u0590-\u08ff]/.test(children) ? undefined : 'ltr'}>{children}</bdi>

// The printed face of a cell: number, glyph, symbol, name, one line of properties.
export function Face({ c, look }) {
  return (
    <>
      <span className={s.number}>{c.number}</span>
      <Glyph look={look} />
      <span className={s.symbol}>
        <Symbol of={c.symbol} />
      </span>
      <span className={s.name}>
        <span>{c.name}</span>
      </span>
      <span className={s.prop}>
        <Line>{c.prop}</Line>
      </span>
    </>
  )
}

// Everything the résumé says about a cell. `onPick` turns the names of other cells into buttons.
export function Details({ d, kind, onPick }) {
  const groups = d.groups.filter((g) => g.cells.length)
  const meta = [kind, ...d.meta].filter(Boolean)
  return (
    <>
      {meta.length > 0 && (
        <p className={s.meta}>
          {kind && <b>{kind}</b>}
          {meta.slice(kind ? 1 : 0).map((x, i) => (
            <Fragment key={i}>
              {(kind || i > 0) && ' · '}
              <Line>{x}</Line>
            </Fragment>
          ))}
        </p>
      )}
      {(d.paras || []).map((p, i) => (
        <p key={i} dir="auto">{p}</p>
      ))}
      {d.points?.length > 0 && (
        <ul className={s.points}>
          {d.points.map((p, i) => (
            <li key={i} dir="auto">{p}</li>
          ))}
        </ul>
      )}
      {groups.map((g) => (
        <div key={g.label} className={s.bonds}>
          <span className={s.bondLabel}>{g.label}</span>
          <ul>
            {g.cells.map((c) => (
              <li key={c.id} data-look={c.family.look}>
                {onPick ? (
                  <button type="button" onClick={() => onPick(c.id)}>
                    <b><Symbol of={c.symbol} /></b> {c.name}
                  </button>
                ) : (
                  c.name
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  )
}
