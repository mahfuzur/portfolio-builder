import { useEffect, useRef } from 'react'
import { BLANK, choices } from './model'
import s from './sheet.module.css'

const WORDS = {
  date: ['Oldest first', 'Newest first'],
  number: ['Smallest first', 'Largest first'],
  text: ['A to Z', 'Z to A'],
}
export const sortWords = (col, dir) => WORDS[col.type || 'text'][dir > 0 ? 0 : 1]

// The small menu behind a header's arrow: sort the column, or tick which of its values to keep.
export default function Menu({ sheet, col, view, at, onSort, onKeep, onClose }) {
  const box = useRef(null)
  const all = useRef(null)
  const list = choices(sheet, col)
  const keep = view?.keep?.[col.id]
  const has = (v) => !keep || keep.has(v)
  const some = Boolean(keep && keep.size)

  useEffect(() => {
    box.current.querySelector('button').focus({ preventScroll: true })
  }, [])
  useEffect(() => {
    all.current.indeterminate = some
  }, [some])
  useEffect(() => {
    // the arrow that opened the menu closes it by itself
    const away = (e) => !box.current.contains(e.target) && !e.target.closest('th [aria-expanded="true"]') && onClose(false)
    const resized = () => onClose(false)
    document.addEventListener('pointerdown', away)
    window.addEventListener('resize', resized)
    return () => {
      document.removeEventListener('pointerdown', away)
      window.removeEventListener('resize', resized)
    }
  }, [onClose])

  const toggle = (v) => {
    const next = new Set(keep || list.map((c) => c.value))
    if (!next.delete(v)) next.add(v)
    onKeep(next.size === list.length ? null : next)
  }

  // Tab stays inside while the menu is open; up and down step through it as well
  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      return onClose(true)
    }
    const step = { Tab: e.shiftKey ? -1 : 1, ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const stops = [...box.current.querySelectorAll('button, input')]
    stops[(stops.indexOf(document.activeElement) + step + stops.length) % stops.length].focus()
  }

  return (
    <div ref={box} className={s.menu} role="dialog" aria-label={`Sort and filter ${col.name}`} style={at} onKeyDown={onKeyDown}>
      <p className={s.menuName}>{col.name}</p>
      <div className={s.sorts}>
        {[1, -1].map((dir) => {
          const on = view?.sort?.col === col.id && view.sort.dir === dir
          return (
            <button key={dir} type="button" aria-pressed={on} onClick={() => onSort(on ? null : { col: col.id, dir })}>
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d={dir > 0 ? 'M6 10V2M3 5l3-3 3 3' : 'M6 2v8M3 7l3 3 3-3'} />
              </svg>
              Sort {/^[AZ] /.test(sortWords(col, dir)) ? sortWords(col, dir) : sortWords(col, dir).toLowerCase()}
            </button>
          )
        })}
      </div>
      <fieldset>
        <legend>Rows to keep</legend>
        <label>
          <input ref={all} type="checkbox" checked={!keep} onChange={() => onKeep(keep ? null : new Set())} />
          <span>All values</span>
        </label>
        <div className={s.values}>
          {list.map(({ value, n }) => (
            <label key={value}>
              <input type="checkbox" checked={has(value)} onChange={() => toggle(value)} />
              <span className={value === BLANK ? s.dim : undefined}>{value}</span>
              <small>{n}</small>
            </label>
          ))}
        </div>
      </fieldset>
      <button type="button" className={s.done} onClick={() => onClose(true)}>
        Done
      </button>
    </div>
  )
}
