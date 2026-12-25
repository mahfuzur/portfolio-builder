// The small pieces every panel is made of: the rolling figure, the frame, the chips and the empty message.
import s from './panel.module.css'

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

// A number on wheels, `places` digits wide. The real number is in the page for screen readers and for search;
// the wheels are drawing only. The units stop first and the digit furthest left stops last.
export function Roll({ value, places = 1 }) {
  const text = String(value)
  const digits = text.padStart(places, '0').split('')
  const blank = digits.length - text.length
  return (
    <span className={s.roll}>
      <span className={s.hear}>{text}</span>
      <span className={s.wheels} aria-hidden="true">
        {digits.map((d, i) => {
          const place = digits.length - 1 - i
          return (
            <span key={place} className={i < blank ? `${s.wheel} ${s.blank}` : s.wheel}>
              <span style={{ '--digit': Number(d), '--place': Math.min(place, 3) }}>
                {DIGITS.map((n) => <i key={n}>{n}</i>)}
              </span>
            </span>
          )
        })}
      </span>
    </span>
  )
}

export function Tally({ n, of, what }) {
  return (
    <p className={s.tally}>
      <Roll value={n} places={String(of).length} />
      <span> of {of}</span>
      <span className={s.hear}> {what} shown</span>
    </p>
  )
}

const TableIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3">
    <rect x="1.65" y="2.65" width="12.7" height="10.7" rx="1.5" />
    <path d="M1.65 6.3h12.7M1.65 9.8h12.7M6.2 6.3v7" />
  </svg>
)
const ChartIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
    <path d="M2.5 3.5h7M5.5 8h8M2.5 12.5h5" />
  </svg>
)

// `order` is the panel's turn in the opening count
export function Panel({ title, children, tally, table, onTable, order = 0, className = '', label }) {
  return (
    <section className={`${s.panel} ${className}`} style={{ '--order': order }} aria-label={label || title}>
      <header className={s.head}>
        <h2>{title}</h2>
        <div className={s.headEnd}>
          {tally}
          {onTable && (
            <button type="button" className={s.icon} onClick={onTable} aria-pressed={table} aria-label={`Show ${label || title} as a table`} title={table ? 'Show the chart' : 'Show as a table'}>
              {table ? <ChartIcon /> : <TableIcon />}
            </button>
          )}
        </div>
      </header>
      {children}
    </section>
  )
}

export function Chip({ on, onClick, children, title }) {
  return (
    <button type="button" className={s.chip} aria-pressed={on} onClick={onClick} title={title}>
      <span>{children}</span>
    </button>
  )
}

// Skills as small buttons. A tag that is not a skill in the filter is plain text.
export function Tags({ tags, active, onTag }) {
  if (!tags.length) return null
  return (
    <ul className={s.tags}>
      {tags.map(({ id, label }, i) => (
        <li key={i}>
          {id ? (
            <button type="button" className={s.tag} aria-pressed={active.includes(id)} onClick={() => onTag(id)}>
              <span>{label}</span>
            </button>
          ) : (
            <span className={`${s.tag} ${s.flat}`}>
              <span>{label}</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}

export function Empty({ children, note, onClear }) {
  return (
    <div className={s.empty}>
      <p>{children}</p>
      {note && <p className={s.note}>{note}</p>}
      <button type="button" className={s.button} onClick={onClear}>
        Clear filters
      </button>
    </div>
  )
}

export function Points({ items }) {
  if (!items.length) return null
  return (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i} dir="auto">{t}</li>
      ))}
    </ul>
  )
}

// Entries as a table. `full` adds the texts, for a page whose script never arrived.
export function EntryTable({ caption, entries, heads, full }) {
  const under = entries.some((e) => e.under)
  const years = entries.some((e) => e.years)
  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        <caption className={s.hear}>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{heads[0]}</th>
            {under && <th scope="col">{heads[1]}</th>}
            {years && <th scope="col">Years</th>}
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.id}>
              <th scope="row">
                <span dir="auto">{e.title}</span>
                {full && e.text && <p dir="auto">{e.text}</p>}
                {full && <Points items={e.points} />}
                {full && e.tags.length > 0 && <p>{e.tags.join(', ')}</p>}
                {full && e.url && <p><a className={s.link} href={e.url}>{e.url}</a></p>}
              </th>
              {under && <td dir="auto">{e.under}</td>}
              {years && <td className={s.mono}>{e.years}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
