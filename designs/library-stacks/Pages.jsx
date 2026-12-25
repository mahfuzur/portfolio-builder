import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import Rosette from './Rosette'
import s from './pages.module.css'

const GAP = 60 // between two pages of the same book, never seen

// The inside of a volume. The text is one continuous run set in columns as wide as the page, so
// it falls into pages by itself, however long it is and however low the shelf.
export default function Pages({ v, petals, isOpen, onClose, find, onRef }) {
  const view = useRef(null)
  const [page, setPage] = useState(0)
  const [count, setCount] = useState(1)
  const now = useRef(0)
  const touch = useRef(null)

  const place = useCallback((p) => {
    const el = view.current
    if (!el) return
    const step = el.getBoundingClientRect().width + GAP
    const sign = getComputedStyle(el).direction === 'rtl' ? -1 : 1
    el.scrollLeft = sign * Math.round(p * step)
  }, [])
  const turn = useCallback(
    (p) => {
      now.current = p
      setPage(p)
      place(p)
    },
    [place]
  )

  // count the pages when the book opens, and again when the room or the type changes
  useLayoutEffect(() => {
    const el = view.current
    if (!isOpen || !el) return
    let alive = true
    const measure = () => {
      if (!alive) return
      const w = el.getBoundingClientRect().width
      if (!w) return
      const n = Math.max(1, Math.round((el.scrollWidth + GAP) / (w + GAP)))
      setCount(n)
      turn(Math.min(now.current, n - 1))
    }
    now.current = 0
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    document.fonts?.ready.then(measure)
    return () => {
      alive = false
      ro.disconnect()
    }
  }, [isOpen, turn])

  // tabbing to a link on another page turns to it
  const onScroll = () => {
    const el = view.current
    const step = el.getBoundingClientRect().width + GAP
    const p = Math.round(Math.abs(el.scrollLeft) / step)
    if (p !== now.current) turn(p)
    else if (Math.abs(Math.abs(el.scrollLeft) - p * step) > 2) place(p)
  }

  useEffect(() => {
    const el = view.current
    if (!isOpen || !el) return
    const host = el.closest('[data-book]')
    const onTurn = (e) => {
      const p = now.current + e.detail
      if (p >= 0 && p < count) turn(p)
    }
    host.addEventListener('turnpage', onTurn)
    return () => host.removeEventListener('turnpage', onTurn)
  }, [isOpen, count, turn])

  const onTouchStart = (e) => {
    touch.current = [e.touches[0].clientX, e.touches[0].clientY]
  }
  const onTouchEnd = (e) => {
    const from = touch.current
    touch.current = null
    // only where the book lies under the shelf; beside its neighbours a swipe moves the shelf
    if (!from || getComputedStyle(e.currentTarget.closest('[data-panel]')).position !== 'fixed') return
    const dx = e.changedTouches[0].clientX - from[0]
    const dy = e.changedTouches[0].clientY - from[1]
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.4) return
    const ahead = getComputedStyle(view.current).direction === 'rtl' ? dx > 0 : dx < 0
    const p = page + (ahead ? 1 : -1)
    if (p >= 0 && p < count) turn(p)
  }

  const refs = (v.refs || []).map(find).filter(Boolean)
  const hasText = v.paras?.length || v.points?.length || v.subjects?.length || v.url || refs.length
  const titled = v.kind !== 'about' && v.kind !== 'box'
  const by = [v.title, v.by, v.years].filter(Boolean).join(', ')

  return (
    <div className={s.page} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {titled && page === 0 && <span className={s.frame} aria-hidden="true" />}
      <span className={s.running} aria-hidden="true" data-on={!titled || page > 0 || undefined}>
        {v.title}
      </span>
      <div ref={view} className={s.view} onScroll={onScroll} style={{ '--gap': `${GAP}px` }}>
        {titled && (
          <div className={s.titlePage} data-long={v.title.length > 60 ? 'very' : v.title.length > 26 || undefined}>
            <p className={s.series} dir="auto">
              {v.series}
              <span className={s.pencil}>
                <span className={s.sr}>, shelf mark </span>
                {v.mark.join(' ')}
              </span>
            </p>
            <div className={s.head}>
              <h3 className={s.title}>{v.title}</h3>
              {v.by && <p className={s.by}>{v.by}</p>}
            </div>
            {v.contains?.length > 0 ? (
              <div className={s.contains}>
                <p>containing</p>
                <ul>
                  {v.contains.map((k, i) => (
                    <li key={i}>{k}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <Rosette petals={petals} className={s.device} />
            )}
            {(v.imprint || v.years) && (
              <p className={s.imprint}>
                {v.imprint && <span className={s.publisher}>{v.imprint.url ? <a href={v.imprint.url}>{v.imprint.text}</a> : v.imprint.text}</span>}
                {v.years && <bdi dir="ltr" className={s.edition}>{v.years}</bdi>}
              </p>
            )}
          </div>
        )}

        {v.kind === 'about' && (
          <div className={s.text}>
            <h3 className={s.sr}>{v.heading}</h3>
            {(v.label || v.where) && <p className={s.who}>{[v.label, v.where].filter(Boolean).join(', ')}</p>}
            {v.chapters.map((c, i) => (
              <div key={i} className={s.chapter}>
                {c.title && <h4>{c.title}</h4>}
                {c.paras.map((p, k) => (
                  <p key={k} className={i === 0 && k === 0 && !v.upright ? s.initial : undefined}>
                    {p}
                  </p>
                ))}
              </div>
            ))}
          </div>
        )}

        {v.kind === 'box' && (
          <div className={s.text}>
            <h3 className={s.boxTitle}>{v.title}</h3>
            <p className={s.boxBy}>{v.by}</p>
            <ol className={s.list}>
              {v.list.map((p) => (
                <li key={p.id}>
                  <h4>
                    {p.url ? <a href={p.url}>{p.title}</a> : p.title}
                    {p.years && <bdi dir="ltr">{p.years}</bdi>}
                  </h4>
                  {p.paras.map((t, i) => (
                    <p key={i}>{t}</p>
                  ))}
                  {p.points.map((t, i) => (
                    <p key={`h${i}`}>{t}</p>
                  ))}
                  {p.subjects?.length > 0 && <p className={s.fine}>{p.subjects.join(', ')}</p>}
                </li>
              ))}
            </ol>
          </div>
        )}

        {titled && hasText ? (
          <div className={s.text}>
            {v.paras?.map((p, i) => (
              <p key={i} className={i === 0 && p.length > 60 ? s.initial : undefined}>
                {p}
              </p>
            ))}
            {v.points?.length > 0 && (
              <ul className={s.points}>
                {v.points.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            )}
            {(v.subjects?.length > 0 || v.url || refs.length > 0) && (
              <dl className={s.colophon}>
                {v.subjects?.length > 0 && (
                  <div>
                    <dt>Subjects</dt>
                    <dd>{v.subjects.join(', ')}</dd>
                  </div>
                )}
                {v.url && (
                  <div>
                    <dt>See it</dt>
                    <dd>
                      <a className={s.out} href={v.url}>
                        {plainUrl(v.url)}
                      </a>
                    </dd>
                  </div>
                )}
                {refs.length > 0 && (
                  <div>
                    <dt>Shelved with</dt>
                    <dd>
                      {refs.map((r) => (
                        <a key={r.id} className={s.ref} href={`#${r.id}`} onClick={(e) => onRef(e, r.id)}>
                          <span className={s.chip}>{r.mark.join(' ')}</span>
                          {r.title}
                        </a>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>
            )}
          </div>
        ) : null}
      </div>

      <div className={s.foot}>
        <button type="button" onClick={onClose} aria-label={`Put back: ${by}`}>
          Put back
        </button>
        {count > 1 && (
          <>
            <span className={s.folio} role="status">
              <span className={s.sr}>Page </span>
              {page + 1}
              <span className={s.sr}> of {count}</span>
            </span>
            <span className={s.turns}>
              <button type="button" aria-label="Page before" aria-disabled={page === 0} onClick={() => page > 0 && turn(page - 1)}>
                <Arrow back />
              </button>
              <button type="button" className={s.next} aria-label="Next page" aria-disabled={page === count - 1} onClick={() => page < count - 1 && turn(page + 1)}>
                {page === 0 && <span>Next page</span>}
                <Arrow />
              </button>
            </span>
          </>
        )}
      </div>
    </div>
  )
}

function Arrow({ back }) {
  return (
    <svg className={back ? s.back : undefined} viewBox="0 0 22 12" width="22" height="12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M0 6h20M15 1l5 5-5 5" />
    </svg>
  )
}
