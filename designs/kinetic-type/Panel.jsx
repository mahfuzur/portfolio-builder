import { useEffect, useRef } from 'react'
import { Address } from './Facts'
import { plainUrl } from '../../lib/format'
import s from './kinetic.module.css'

// The off-white panel "more" raises. It is always in the page, so the long text is there when scripts are not.
export default function Panel({ section, open, onClose }) {
  const ref = useRef(null)
  const body = useRef(null)
  const shown = open !== null

  useEffect(() => {
    const el = ref.current
    if (!shown) return
    if (!el.open) el.showModal()
    const at = open > 0 && el.querySelector(`[data-item="${open}"]`)
    body.current.scrollTop = at ? at.offsetTop - 24 : 0
    // the poster behind must not turn while the panel is up
    const hold = (e) => !body.current.contains(e.target) && e.preventDefault()
    el.addEventListener('wheel', hold, { passive: false })
    el.addEventListener('touchmove', hold, { passive: false })
    return () => {
      el.removeEventListener('wheel', hold)
      el.removeEventListener('touchmove', hold)
      if (el.open) el.close()
    }
  }, [shown, open])

  return (
    <dialog
      ref={ref}
      className={s.panel}
      aria-label={section.heading}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className={s.sheet}>
        <div className={s.sheetTop}>
          <p className={s.sheetWord} aria-hidden="true">
            {section.menu}
          </p>
          <button type="button" className={s.close} onClick={onClose}>
            Close
          </button>
        </div>
        <div className={s.sheetBody} ref={body} tabIndex={-1}>
          {section.detail.map((d, i) => (
            <article key={i} data-item={i} data-again={d.again || undefined} className={s.entry}>
              {d.title && <h3 dir="auto">{d.title}</h3>}
              {d.sub?.length > 0 && (
                <p className={s.sub} dir="auto">
                  {d.sub.map((x, k) => (
                    <span key={k}>{x}</span>
                  ))}
                </p>
              )}
              {d.text?.map((p, k) => (
                <p key={k} dir="auto">
                  {p}
                </p>
              ))}
              {d.points?.length > 0 && (
                <ul>
                  {d.points.map((p, k) => (
                    <li key={k} dir="auto">
                      {p}
                    </li>
                  ))}
                </ul>
              )}
              {d.url && (
                <p>
                  <a className={s.link} href={d.url}>
                    <Address text={plainUrl(d.url)} />
                  </a>
                </p>
              )}
            </article>
          ))}
        </div>
      </div>
    </dialog>
  )
}
