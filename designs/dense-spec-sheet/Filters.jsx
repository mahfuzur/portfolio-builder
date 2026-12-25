// The question: kind of entry, years, tags. Drawn in the sidebar, and again in the full-screen form on a phone.
import { useState } from 'react'
import { countRows, TITLES } from './model'
import s from './sheet.module.css'

const FEW = 10 // tags listed before the rest are asked for

function Tick({ label, on, n, onChange }) {
  return (
    <label className={s.tick} data-on={on || undefined} data-none={(!on && n === 0) || undefined}>
      <input type="checkbox" checked={on} disabled={!on && n === 0} onChange={onChange} />
      <span className={s.tickLabel}>
        <bdi>{label}</bdi>
      </span>
      <span className={s.n}>
        {n}
        <span className={s.sr}> {n === 1 ? 'row' : 'rows'}</span>
      </span>
    </label>
  )
}

export default function Filters({ m, q, ask, now }) {
  const [all, setAll] = useState(false)
  const flip = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])
  const tags = all || m.tags.length <= FEW + 2 ? m.tags : m.tags.filter((t, i) => i < FEW || q.tags.includes(t.id))

  const years = []
  if (m.years) for (let y = m.years.first; y <= (m.years.open ? now : m.years.last); y++) years.push(y)
  const year = (side, label, fits) => (
    <label className={s.year}>
      <span>{label}</span>
      <select value={q[side] ?? ''} onChange={(e) => ask({ ...q, [side]: e.target.value ? +e.target.value : null })}>
        <option value="">Any</option>
        {years.map((y) => {
          const n = fits(y) ? countRows(m, { ...q, [side]: y }) : 0
          return n > 0 || q[side] === y ? (
            <option key={y} value={y}>
              {y} ({n})
            </option>
          ) : null
        })}
      </select>
    </label>
  )

  const dated = q.from !== null || q.to !== null
  const undated = dated ? countRows(m, { ...q, from: null, to: null, undated: true }) : 0

  return (
    <form className={s.filters} onSubmit={(e) => e.preventDefault()} aria-label="Filters">
      {m.kinds.length > 0 && (
        <fieldset>
          <legend>Kind</legend>
          {m.kinds.map((k) => (
            <Tick key={k} label={TITLES[k]} on={q.kinds.includes(k)} n={countRows(m, { ...q, kinds: [k] })} onChange={() => ask({ ...q, kinds: m.kinds.filter((x) => flip(q.kinds, k).includes(x)) })} />
          ))}
        </fieldset>
      )}
      {years.length > 1 && (
        <fieldset>
          <legend>Years</legend>
          <div className={s.years}>
            {year('from', 'From', (y) => q.to === null || y <= q.to)}
            {year('to', 'To', (y) => q.from === null || y >= q.from)}
          </div>
          {undated > 0 && (
            <p className={s.hint}>
              {undated} {undated === 1 ? 'row without a date is' : 'rows without dates are'} left out.
            </p>
          )}
        </fieldset>
      )}
      {m.tags.length > 0 && (
        <fieldset>
          <legend>Tags</legend>
          {tags.map((t) => (
            <Tick key={t.id} label={t.label} on={q.tags.includes(t.id)} n={countRows(m, { ...q, tags: [t.id] })} onChange={() => ask({ ...q, tags: m.tags.map((x) => x.id).filter((x) => flip(q.tags, t.id).includes(x)) })} />
          ))}
          {m.tags.length > FEW + 2 && (
            <button type="button" className={s.act} aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? 'Fewer tags' : `All ${m.tags.length} tags`}
            </button>
          )}
        </fieldset>
      )}
    </form>
  )
}
