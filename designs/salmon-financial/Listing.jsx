// One ruled table: filter chips above, headings that sort, lines that open, and a last line that counts again.
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Fig, Roll } from './Numerals'
import s from './salmon.module.css'

const MANY = 20 // more lines than this are broken up by decade
const CHIPS = 8 // chips shown in a group before "more" is offered

// the table roles are spelled out because the phone layout changes `display`, which would otherwise drop them
const Pad = ({ children }) => (
  <div className={s.cell}>
    <div className={s.clip}>
      <div className={s.pad}>{children}</div>
    </div>
  </div>
)

export function Chips({ label, options, value, onPick }) {
  const [all, setAll] = useState(false)
  const shown = all ? options : options.filter((o, i) => i < CHIPS || o.value === value)
  const more = options.length - shown.length
  return (
    <div className={s.chips} role="group" aria-label={label}>
      <span className={s.chipsLabel} aria-hidden="true">{label}</span>
      {shown.map((o) => (
        <button key={o.value} type="button" dir="auto" className={s.chip} aria-pressed={value === o.value} onClick={() => onPick(o.value)}>
          {o.label}
          {o.count !== undefined && <span className={`${s.fig} ${s.tagCount}`}>{o.count}</span>}
        </button>
      ))}
      {(more > 0 || (all && options.length > CHIPS)) && (
        <button type="button" className={s.more} aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? 'Fewer' : <Fig>{`${more} more`}</Fig>}
        </button>
      )}
    </div>
  )
}

const compare = (a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b)))
const blank = (v) => v === '' || v === null || v === undefined

export default function Listing({ id, title, caption, cols, rows, groups, filters, setFilters, query, clearQuery, count, detail, className, rtl }) {
  const [sort, setSort] = useState(null) // { key, dir }
  const [open, setOpen] = useState(() => new Set())
  const [zero, setZero] = useState(false)
  const [said, setSaid] = useState('')
  const foot = useRef(null)

  const passes = (r) => (!query || query.every((w) => r.find.includes(w))) && groups.every((g) => !filters[g.key] || g.test(r, filters[g.key]))
  const listed = rows.filter(passes)
  const inForce = groups.filter((g) => filters[g.key]).map((g) => g.options.find((o) => o.value === filters[g.key])?.label)
  if (query) inForce.push(`“${query.join(' ')}”`)

  const blocks = useMemo(() => {
    const col = sort && cols.find((c) => c.key === sort.key)
    let list = [...rows]
    // lines without a value stay at the end, whichever way the column runs
    if (col) list.sort((x, y) => blank(col.sort(x)) - blank(col.sort(y)) || (blank(col.sort(x)) ? 0 : compare(col.sort(x), col.sort(y)) * sort.dir))
    if (rows.length <= MANY || (sort && !['from', 'years'].includes(sort.key)) || !rows.some((r) => r.span)) return [{ key: 'all', rows: list }]
    if (!sort || sort.key === 'years') list = sort ? list : list.sort((x, y) => (y.span?.a ?? -1) - (x.span?.a ?? -1))
    if (sort?.key === 'years' && id === 'work') return [{ key: 'all', rows: list }]
    const out = new Map()
    for (const r of list) {
      const key = r.span ? `${Math.floor(r.span.firstYear / 10) * 10}s` : 'Undated'
      out.set(key, [...(out.get(key) || []), r])
    }
    return [...out].map(([key, rows]) => ({ key, head: key, rows }))
  }, [rows, cols, sort, id])

  // The opening count runs in CSS, so it needs no script. When the table is still below the fold it waits here
  // at zero instead, and runs the first time the last line is seen.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const el = foot.current
    const { top } = el.getBoundingClientRect()
    if (top < window.innerHeight) return
    setZero(true)
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      setZero(false)
      io.disconnect()
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const own = rtl ? { dir: 'ltr' } : {} // English lines keep their order in a right-to-left page
  const line = count(listed)
  const whole = count(rows)
  // a number that cannot be given shows blank drums, and is not read out
  const none = line.findIndex((x) => x.value === '')
  const sentence = (none < 0 ? line : line.slice(0, none - 1)).map((x) => x.value ?? x).join('')

  // read the new count out once the filters have settled
  const first = useRef(true)
  const changed = inForce.join(',')
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const t = setTimeout(() => setSaid(`${title}: ${sentence}`), 500)
    return () => clearTimeout(t)
  }, [changed]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (rowId) =>
    setOpen((o) => {
      const n = new Set(o)
      if (!n.delete(rowId)) n.add(rowId)
      return n
    })
  const sortBy = (c) => {
    const start = c.down ? -1 : 1
    setSort((x) => (x?.key !== c.key ? { key: c.key, dir: start } : x.dir === start ? { key: c.key, dir: -start } : null))
  }
  const clear = () => {
    setFilters({})
    clearQuery()
  }

  const chips = groups.filter((g) => g.options.length > 1 || filters[g.key])
  let stripe = 0

  return (
    <section className={`${s.listing} ${className || ''}`} aria-labelledby={`${id}-title`} id={`sf-${id}`} data-table={id}>
      <div className={s.top}>
        <h2 id={`${id}-title`}>{title}</h2>
        {rows.length > 1 && chips.length > 0 && (
          <div className={s.filters}>
            {chips.map((g) => (
              <Chips key={g.key} label={g.label} options={g.options} value={filters[g.key]} onPick={(v) => setFilters({ ...filters, [g.key]: filters[g.key] === v ? undefined : v })} />
            ))}
          </div>
        )}
      </div>
      <table role="table" className={`${s.table} ${cols.some((c) => c.key === 'sector') ? s.withSector : ''}`}>
        <caption {...own}><Fig>{caption}</Fig></caption>
        <thead role="rowgroup" className={rows.length > 1 ? undefined : s.single}>
          <tr role="row">
            {cols.map((c) => {
              const dir = sort?.key === c.key ? sort.dir : 0
              return (
                <th key={c.key} role="columnheader" scope="col" className={s[`c_${c.key}`]} aria-sort={dir ? (dir > 0 ? 'ascending' : 'descending') : undefined}>
                  {c.sort && rows.length > 1 ? (
                    <button type="button" className={s.sort} onClick={() => sortBy(c)}>
                      {c.label}
                      <span className={s.arrow} data-dir={dir} aria-hidden="true" />
                    </button>
                  ) : (
                    <span className={s.noSort}>{c.label}</span>
                  )}
                  {c.head}
                </th>
              )
            })}
          </tr>
        </thead>
        {blocks.map((b) => (
          <tbody key={b.key} role="rowgroup">
            {b.head && b.rows.some(passes) && (
              <tr role="row" className={s.decade}>
                <th role="rowheader" scope="rowgroup" colSpan={cols.length} {...own}><Fig>{b.head}</Fig></th>
              </tr>
            )}
            {b.rows.map((r) => {
              const out = !passes(r)
              const more = detail?.(r)
              const isOpen = open.has(r.id) && !out
              if (!out) stripe++
              return (
                <Fragment key={r.id}>
                  <tr
                    role="row"
                    className={[s.row, out && s.out, !out && stripe % 2 === 0 && s.tinted, more && s.opens, isOpen && s.isOpen].filter(Boolean).join(' ')}
                    onClick={more ? (e) => !e.target.closest('a, [data-own]') && !String(window.getSelection()) && toggle(r.id) : undefined}
                  >
                    {cols.map((c, i) => {
                      const Tag = i ? 'td' : 'th'
                      return (
                        <Tag key={c.key} role={i ? 'cell' : 'rowheader'} scope={i ? undefined : 'row'} className={s[`c_${c.key}`]}>
                          <Pad>
                            {i === 0 && more ? (
                              <button type="button" className={s.opener} aria-expanded={isOpen} aria-controls={`${r.id}-more`}>
                                <span className={s.mark} aria-hidden="true" />
                                <span className={s.two}>{c.cell(r)}</span>
                              </button>
                            ) : (
                              c.cell(r)
                            )}
                          </Pad>
                        </Tag>
                      )
                    })}
                  </tr>
                  {more && (
                    <tr role="row" id={`${r.id}-more`} className={`${s.detail} ${isOpen ? s.shown : ''}`}>
                      <td role="cell" colSpan={cols.length}>{more}</td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        ))}
        <tfoot role="rowgroup" ref={foot}>
          <tr role="row">
            <td role="cell" colSpan={cols.length}>
              <div className={s.last}>
                {listed.length === 0 && <p className={s.none} {...own}>No line matches. Every one is still on file.</p>}
                <div className={s.total}>
                  <p>
                    <span className={s.sr}>{sentence}</span>
                    <span className={s.count} {...own} aria-hidden="true">
                      {line.map((x, i) =>
                        typeof x === 'string' ? <span key={i}>{x}</span> : <Roll key={i} value={zero ? x.value.replace(/\d/g, '0') : x.value} places={whole[i].value.length} />
                      )}
                    </span>
                  </p>
                  {inForce.length > 0 && (
                    <p className={s.force}>
                      <Fig>{inForce.join(', ')}</Fig>
                      <button type="button" className={s.clear} onClick={clear}>Clear</button>
                    </p>
                  )}
                </div>
              </div>
            </td>
          </tr>
        </tfoot>
      </table>
      <p className={s.sr} role="status">{said}</p>
    </section>
  )
}
