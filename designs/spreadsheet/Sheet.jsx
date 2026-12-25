import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { isFiltered, letter } from './model'
import s from './sheet.module.css'

const ROW = { d: 30, t: 44, p: 44 } // the height of a plain row, as in the stylesheet
const HEAD = { d: 46, t: 44, p: 36 } // the width of the row numbers
const SIZE = { d: 0, t: 1, p: 2 }
const FILL = 112 // about how wide a blank column beyond the data is

// layout effects are skipped, with a warning, while the page is being built
const useLayout = typeof window === 'undefined' ? () => {} : useLayoutEffect

const flexes = (col, size) => col.flex && !(size === 2 && col.w[0]) // on a phone data columns are fixed and the frame scrolls

const Chevron = () => (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <path d="M2.5 4.25 6 7.75l3.5-3.5" />
  </svg>
)
const Kept = () => (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <path d="M1.5 3h9M3.5 6h5M5 9h2" />
  </svg>
)
const Sorted = ({ dir }) => (
  <svg className={s.sorted} viewBox="0 0 12 12" aria-hidden="true">
    <path d={dir > 0 ? 'M6 10V2M3 5l3-3 3 3' : 'M6 2v8M3 7l3 3 3-3'} />
  </svg>
)

function Value({ cell, result, live, onSheet }) {
  const tab = live ? -1 : undefined // in the live sheet the arrow keys and Enter reach links; without scripts Tab does
  if (cell.look === 'name') return <h1 className={s.t}>{cell.text}</h1>
  if (cell.go)
    return (
      <span className={s.t}>
        <a
          href={`#sheet-${cell.go}`}
          tabIndex={tab}
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onSheet(cell.go)
          }}
        >
          {cell.text}
        </a>
      </span>
    )
  if (cell.formula) return <span className={s.t}>{result(cell.formula)}</span>
  if (!cell.text) return null
  const value = cell.href ? (
    <>
      <a href={cell.href} tabIndex={tab} className={cell.linkText && s.part}>
        {cell.linkText || cell.text}
      </a>
      {cell.linkText && cell.text.slice(cell.linkText.length)}
    </>
  ) : (
    cell.text
  )
  if (cell.bar === undefined) return <span className={s.t} data-full={cell.full && cell.full !== cell.text ? cell.full : undefined}>{value}</span>
  return (
    <span className={s.length}>
      <span>{value}</span>
      <i>
        <i style={{ inlineSize: `${cell.bar * 100}%` }} />
      </i>
    </span>
  )
}

// One sheet of the workbook. `rows` are already sorted, with hidden ones marked; `active` is the anchor of the active cell.
export default function Sheet({ sheet, rows, view, active, live, size, off, only, result, onSelect, onKey, onMenu, onSheet, menuCol, frameRef, spare }) {
  const frame = useRef(null)
  const thead = useRef(null)
  const data = useRef(null)
  const [room, setRoom] = useState({ w: 0, h: 0 })
  const table = Boolean(sheet.items)
  const { cols } = sheet

  // how much of the frame the data leaves empty; blank rows and columns fill it, as on any sheet
  const measure = useCallback(() => {
    const f = frame.current
    if (!f?.clientWidth) return
    const next = { w: f.clientWidth, h: f.clientHeight - thead.current.offsetHeight - data.current.offsetHeight }
    setRoom((r) => (r.w === next.w && r.h === next.h ? r : next))
  }, [])
  useLayout(() => {
    if (live) measure()
  })
  useLayout(() => {
    if (!live) return
    const ro = new ResizeObserver(measure)
    ro.observe(frame.current)
    return () => ro.disconnect()
  }, [live, measure])

  const i = SIZE[size || 'd']
  const flex = cols.find((c) => flexes(c, i))
  const rest = (k) => cols.reduce((n, c) => n + (c === flex ? 0 : c.w[k] ?? 0), 0)
  const taken = rest(i) + (flex ? Math.min(flex.cap, Math.max(flex.w[i], room.w - HEAD[size || 'd'] - rest(i))) : 0)
  const over = room.w ? room.w - HEAD[size] - taken : 0
  const extra = live && over > 24 ? Math.max(1, Math.round(over / FILL)) : 0
  const total = cols.length + extra
  const last = rows.length ? rows[rows.length - 1].n : 1
  const more = live && room.w ? Math.max(2, Math.ceil(room.h / ROW[size])) : 0
  useLayout(() => {
    spare.current[sheet.id] = { cols: total, last, more }
  })

  const width = (c) => {
    const px = (k) => (c === cols.find((x) => flexes(x, k)) ? `clamp(${c.w[k]}px, calc(var(--fw, 100vw) - ${HEAD['dtp'[k]] + rest(k)}px), ${c.cap}px)` : `${c.w[k] ?? 0}px`)
    return { '--d': px(0), '--t': px(1), '--p': px(2) }
  }

  const filtered = isFiltered(view)
  const isOn = (r, c) => active?.r === r && active?.c === c
  // everything a cell needs to be selected, reached by keyboard and read out
  const cellProps = (r, c, extraClass, cell) => {
    const on = isOn(r, c)
    return {
      'data-r': r,
      'data-c': c,
      className: [extraClass, on && s.on, c === 0 && s.lead].filter(Boolean).join(' ') || undefined,
      ...(live && { tabIndex: on ? 0 : -1, 'aria-selected': on, 'aria-colindex': c + 1 }),
      ...(cell?.span > 1 && { colSpan: cell.span + (cell.span === cols.length ? extra : 0) }), // a full-width block takes the blank columns too
      ...(cell?.down > 1 && { rowSpan: cell.down }),
    }
  }
  const inRow = (n) => active && active.r <= n && n < active.r + (active.down || 1)
  const number = (n) => (
    <th scope="row" className={inRow(n) ? `${s.num} ${s.at}` : s.num} data-r={n} data-c={0} data-num>
      {n}
    </th>
  )
  const blanks = (r) => Array.from({ length: extra }, (_, k) => <td key={`x${k}`} aria-hidden={isOn(r, cols.length + k) ? undefined : live || undefined} {...cellProps(r, cols.length + k, s.fill)} />)

  let before = 1
  return (
    <div
      ref={(el) => {
        frame.current = el
        if (!off) frameRef.current = el
      }}
      id={`sheet-${sheet.id}${only === 'narrow' ? '-narrow' : ''}`}
      className={[s.frame, off && s.off, only && s[only]].filter(Boolean).join(' ')}
      style={room.w ? { '--fw': `${room.w}px` } : undefined}
      {...(live && { role: 'tabpanel', 'aria-labelledby': `tab-${sheet.id}` })}
    >
      <table
        className={table ? s.table : `${s.table} ${s.readme}`}
        {...(live && { role: 'grid', 'aria-readonly': true, 'aria-label': sheet.name, 'aria-rowcount': last, 'aria-colcount': cols.length })}
        onClick={onSelect}
        onKeyDown={onKey}
      >
        <caption>
          <h2>{sheet.name}</h2>
        </caption>
        <colgroup>
          <col className={s.numCol} />
          {cols.map((c, k) => (
            <col key={k} style={width(c)} />
          ))}
          {Array.from({ length: extra }, (_, k) => (
            <col key={`x${k}`} className={s.fillCol} />
          ))}
        </colgroup>
        <thead ref={thead}>
          <tr className={s.letters} aria-hidden={table || undefined}>
            <td className={s.corner} />
            {Array.from({ length: total }, (_, k) => (
              <th key={k} scope={table ? undefined : 'col'} className={[k === 0 && s.lead, active && active.c <= k && k < active.c + (active.span || 1) && s.at, k >= cols.length && s.fill].filter(Boolean).join(' ') || undefined}>
                {letter(k)}
              </th>
            ))}
          </tr>
          {table && (
            <tr className={s.head} aria-rowindex={live ? 1 : undefined}>
              {number(1)}
              {cols.map((c, k) => {
                const kept = Boolean(view?.keep?.[c.id])
                const dir = view?.sort?.col === c.id ? view.sort.dir : 0
                return (
                  <th key={c.id} scope="col" {...cellProps(1, k, c.type === 'number' ? s.right : '')} aria-sort={dir ? (dir > 0 ? 'ascending' : 'descending') : undefined}>
                    <span className={s.title}>
                      <b>{c.name}</b>
                      {dir !== 0 && <Sorted dir={dir} />}
                      {live && (
                        <button
                          type="button"
                          tabIndex={-1}
                          className={kept ? `${s.arrow} ${s.kept}` : s.arrow}
                          aria-label={`Sort and filter ${c.name}${kept ? ', filtered' : ''}`}
                          aria-haspopup="dialog"
                          aria-expanded={menuCol === c.id}
                          onClick={(e) => {
                            e.stopPropagation()
                            onMenu(c.id, k)
                          }}
                        >
                          <span>{kept ? <Kept /> : <Chevron />}</span>
                        </button>
                      )}
                    </span>
                  </th>
                )
              })}
              {Array.from({ length: extra }, (_, k) => (
                <td key={`x${k}`} aria-hidden={isOn(1, cols.length + k) ? undefined : true} {...cellProps(1, cols.length + k, s.fill)} />
              ))}
            </tr>
          )}
        </thead>
        <tbody ref={data}>
          {rows.map((r) => {
            if (r.hidden) return null
            const gap = r.n > before + 1 && filtered
            before = r.n
            const cells = table ? cols.map((c, k) => ({ ...r.it[c.id], c: k, span: 1, num: c.type === 'number' })) : r.cells
            return (
              <tr key={r.n} data-look={r.look || undefined} aria-rowindex={live ? r.n : undefined} className={[filtered && s.filtered, gap && s.gap].filter(Boolean).join(' ') || undefined}>
                {number(r.n)}
                {cells.map((cell) => (
                  <td key={cell.c} {...cellProps(r.n, cell.c, [cell.look && s[cell.look], cell.num && s.right].filter(Boolean).join(' '), cell)}>
                    <Value cell={cell} result={result} live={live} onSheet={onSheet} />
                  </td>
                ))}
                {(table || (cells.length > 0 && cells[0].span < cols.length)) && blanks(r.n)}
              </tr>
            )
          })}
        </tbody>
        {more > 0 && (
          <tbody className={s.filler}>
            {Array.from({ length: more }, (_, k) => {
              const n = last + 1 + k
              const gap = k === 0 && filtered && n > before + 1
              return (
                <tr key={n} aria-hidden={active?.r === n ? undefined : true} className={gap ? s.gap : undefined}>
                  {number(n)}
                  {Array.from({ length: total }, (_, c) => (
                    <td key={c} {...cellProps(n, c, '')} />
                  ))}
                </tr>
              )
            })}
          </tbody>
        )}
      </table>
    </div>
  )
}
