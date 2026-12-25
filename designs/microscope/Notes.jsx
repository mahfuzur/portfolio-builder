// The notes beside the disc. Text that does not fit runs on into further columns, one per page,
// so nothing scrolls and no words are lost.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import s from './microscope.module.css'

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect

// One run of text that keeps its own direction, with its years in order, on a page of either direction.
export const T = ({ children }) => <bdi>{String(children).replace(/\d{4}–(\d{4}|now)/g, '\u2066$&\u2069')}</bdi>

export default function Notes({ node, near, m, go, step, next, children }) {
  const flow = useRef(null)
  const [page, setPage] = useState(0)
  const [pages, setPages] = useState(1)
  const rtl = m.rtl ? 1 : -1

  useLayout(() => {
    const el = flow.current
    const measure = () => {
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0
      const n = Math.max(1, Math.round((el.scrollWidth + gap) / (el.clientWidth + gap)))
      setPages(n)
      setPage((p) => Math.min(p, n - 1))
    }
    setPage(0)
    measure()
    const seen = new ResizeObserver(measure)
    seen.observe(el)
    document.fonts?.ready.then(() => flow.current === el && measure())
    return () => seen.disconnect()
  }, [node])

  // the keyboard can reach a link on a later page: turn to it
  const onFocus = (e) => {
    const el = flow.current
    const a = el.getBoundingClientRect()
    const b = e.target.getBoundingClientRect()
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0
    const off = m.rtl ? a.right - b.right : b.left - a.left
    setPage(Math.max(0, Math.min(pages - 1, Math.floor((off + 4) / (a.width + gap)))))
  }

  const list = node.kind === 'detail' || node.paper ? [] : node.kids.filter((k) => !(node.kind === 'entry' && k.core && (k.title === node.meta || node.blocks.length > 0 || !k.long)))
  const above = node.parent && node.kind !== 'part' ? node.parent : null
  const turn = page < pages - 1

  return (
    <section className={s.notes} aria-label="Notes" data-kind={node.kind}>
      <div className={s.clip}>
        <div ref={flow} data-flow="" className={s.flow} onFocus={onFocus} style={{ transform: `translateX(calc(${rtl * page} * (100% + var(--gap))))` }}>
          {above && <p className={s.kicker}><T>{above.alone ? 'About' : above.title}</T></p>}
          <h2 className={node.kind === 'detail' ? (node.long || node.blocks.length ? s.whole : s.word) : s.title}><T>{node.title}</T></h2>
          {node.meta && <p className={s.meta}><T>{node.meta}</T></p>}
          {node.blocks.map((b, i) =>
            b.kind === 'p' ? (
              <p key={i} dir="auto">{b.text}</p>
            ) : (
              <p key={i} className={s.linkline}>
                {b.label && <span>{b.label}</span>}
                <a href={b.href}>{b.text}</a>
              </p>
            )
          )}
          {node.seen?.length > 0 && (
            <>
              <p className={s.meta}>Used in</p>
              <ul className={s.index}>
                {node.seen.map((k) => (
                  <li key={k}>
                    <button type="button" onClick={() => go(m.index[k])}>
                      <span><T>{m.index[k].title}</T></span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {list.length > 0 && (
            <ul className={s.index}>
              {list.map((k) => (
                <li key={k.key}>
                  <button type="button" onClick={() => go(k)}>
                    <span><T>{k.title}</T></span>
                    {node.kind !== 'entry' && k.meta && <small><T>{k.meta}</T></small>}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {node.hint && <p className={s.hint}><T>{node.hint}</T></p>}
        </div>
      </div>
      <div className={s.foot}>
        {near && (
          <button type="button" className={s.closer} onClick={() => go(near)}>
            Look closer
          </button>
        )}
        {(turn || page > 0 || next) && (
          <>
            <button type="button" className={s.turn} aria-label={page > 0 ? 'Previous page' : 'Previous'} onClick={() => (page > 0 ? setPage(page - 1) : step(-1))}>
              <i data-to="back" />
            </button>
            <button type="button" className={s.turn} data-wide="" onClick={() => (turn ? setPage(page + 1) : next ? step(1) : setPage(0))}>
              <span><T>{turn ? 'Read on' : next || 'First page'}</T></span>
              <i />
            </button>
          </>
        )}
        {pages > 1 && (
          <span className={s.count}>
            {page + 1}/{pages}
          </span>
        )}
        {children}
      </div>
    </section>
  )
}
