// The help box: the highlighted setting in the person's own words. Turns pages when they run long.
import { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { Arrow, T } from './glyphs'
import s from './boot-screen.module.css'

export default function Help({ row, id, ref }) {
  const box = useRef(null)
  const [page, setPage] = useState({ at: 1, of: 1 })

  const measure = useCallback(() => {
    const el = box.current
    if (!el?.clientHeight) return
    const of = Math.max(1, Math.ceil((el.scrollHeight - 2) / el.clientHeight))
    const last = el.scrollTop + el.clientHeight >= el.scrollHeight - 2
    const at = last ? of : Math.min(of, Math.floor((el.scrollTop + 2) / el.clientHeight) + 1)
    setPage((p) => (p.at === at && p.of === of ? p : { at, of }))
  }, [])

  const turn = useCallback(
    (by) => {
      const el = box.current
      if (!el) return
      const end = el.scrollTop + el.clientHeight >= el.scrollHeight - 2
      el.scrollTop = by > 0 && end ? 0 : el.scrollTop + by * el.clientHeight
      measure()
    },
    [measure]
  )
  useImperativeHandle(ref, () => ({ turn }), [turn])

  useEffect(() => {
    box.current.scrollTop = 0
    measure()
  }, [id, measure])

  useEffect(() => {
    const ro = new ResizeObserver(measure)
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [measure])

  // the value whole, where the row on the left may have cut it
  const head = !row.value || row.prose || row.off || row.action || 'sub' in row ? row.label : row.value
  return (
    <section className={s.help} aria-labelledby="bs-help">
      <h3 id="bs-help" className={s.helpName}>
        Help
      </h3>
      <div ref={box} className={s.helpText} onScroll={measure}>
        <p className={s.helpHead} dir="auto">
          <T>{head}</T>
        </p>
        {row.lines ? (
          <ul dir="auto">
            {row.help.map((t, i) => (
              <li key={i}>
                <T>{t}</T>
              </li>
            ))}
          </ul>
        ) : (
          row.help.map((t, i) => (
            <p key={i} dir="auto">
              <T>{t}</T>
            </p>
          ))
        )}
      </div>
      {page.of > 1 && (
        <button type="button" className={s.turn} onClick={() => turn(1)} aria-label={`More help, page ${page.at} of ${page.of}`}>
          More {page.at}/{page.of} <Arrow to={page.at === page.of ? 'up' : 'down'} />
        </button>
      )}
    </section>
  )
}
