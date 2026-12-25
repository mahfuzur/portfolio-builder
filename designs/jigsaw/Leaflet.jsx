// The leaflet from the box: a plain sheet for whatever was too long for the pieces.
import { useEffect, useRef } from 'react'
import { host } from '../../lib/format'
import s from './table.module.css'

export default function Leaflet({ sheet, onClose }) {
  const box = useRef(null)
  useEffect(() => {
    const el = box.current
    if (sheet && !el.open) el.showModal()
    if (!sheet && el.open) el.close()
  }, [sheet])
  return (
    <dialog ref={box} className={s.leaflet} onClose={onClose} onClick={(e) => e.target === box.current && box.current.close()} aria-label={sheet?.title}>
      {sheet && (
        <div className={s.paper} data-scroll="">
          <button type="button" className={s.close} onClick={() => box.current.close()}>
            Close
          </button>
          {sheet.lid || (
            <>
              <h2 dir="auto">{sheet.title}</h2>
              {sheet.sub && <p className={s.sub}>{sheet.sub}</p>}
              {sheet.items.map((it, i) => {
                const texts = it.texts || []
                const points = it.plain ? [] : it.said ? texts.slice(1) : texts
                return (
                  <div key={i} className={s.entry}>
                    {it.name && <h3 dir="auto">{it.name}</h3>}
                    {it.sub && (
                      <p className={s.sub} dir="auto">
                        {it.sub}
                      </p>
                    )}
                    {(it.plain ? texts : it.said ? texts.slice(0, 1) : []).map((t, k) => (
                      <p key={k} dir="auto">
                        {t}
                      </p>
                    ))}
                    {points.length > 0 && (
                      <ul>
                        {points.map((t, k) => (
                          <li key={k} dir="auto">
                            {t}
                          </li>
                        ))}
                      </ul>
                    )}
                    {it.url && (
                      <p>
                        <a href={it.url} target="_blank" rel="noreferrer">
                          {host(it.url)}
                        </a>
                      </p>
                    )}
                  </div>
                )
              })}
            </>
          )}
        </div>
      )}
    </dialog>
  )
}
