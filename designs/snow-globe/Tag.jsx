// The words of one stop. On the tag one entry is open at a time and the others show their first line;
// in the list everything is open.
import s from './snow-globe.module.css'

function Links({ items }) {
  if (!items.length) return null
  return (
    <p className={s.links}>
      {items.map((l, i) => (
        <a key={i} href={l.href} dir="auto">{l.text}</a>
      ))}
    </p>
  )
}

function Detail({ e }) {
  return (
    <>
      {e.paras.map((p, i) => <p key={i} dir="auto">{p}</p>)}
      {e.points.length > 0 && (
        <ul className={s.points}>
          {e.points.map((p, i) => <li key={i}><bdi>{p}</bdi></li>)}
        </ul>
      )}
      {e.tags.length > 0 && <p className={s.tags} dir="auto">{e.tags.join(', ')}</p>}
      <Links items={e.links} />
    </>
  )
}
const says = (e) => e.paras.length + e.points.length + e.tags.length + e.links.length > 0

export function Words({ stop, open, onOpen, H = 'h2', full }) {
  const Sub = H === 'h2' ? 'h3' : 'h4'
  const { kind } = stop
  return (
    <>
      <H className={s.title} data-long={stop.title.length > 34 || undefined} dir="auto">{stop.title}</H>
      {stop.range && <p className={s.range}>{stop.range}</p>}
      {stop.where && <p className={s.where} dir="auto">{stop.where}</p>}
      {stop.lead && <p className={s.lead} dir="auto">{stop.lead}</p>}
      {stop.paras?.map((p, i) => <p key={i} dir="auto">{p}</p>)}
      {stop.notes?.map((n) => (
        <div key={n.head} className={s.note}>
          <Sub>{n.head}</Sub>
          {n.paras.map((p, i) => <p key={i} dir="auto">{p}</p>)}
        </div>
      ))}

      {kind === 'contact' && (
        <ul className={s.contact}>
          {stop.entries.map((e) => (
            <li key={e.n}>
              <span dir="auto">{e.title}</span>
              <a href={e.links[0].href} dir="auto">{e.links[0].text}</a>
            </li>
          ))}
        </ul>
      )}

      {stop.entries.length > 0 && kind !== 'contact' && (
        <ul className={s.entries} data-kind={kind}>
          {stop.entries.map((e) => {
            // a school has nothing to open: there is only one building, and little to say
            // elsewhere every line is a button: it opens what there is to read and lights its building, object or board
            const picks = !full && kind !== 'education' && stop.entries.length > 1
            const folds = picks && says(e)
            const on = open === e.n
            const line = (
              <>
                {kind === 'skills' && <span className={s.number}>{e.n + 1}</span>}
                <span className={s.head} dir="auto">{e.title}</span>
                {e.meta && <span className={s.meta} dir="ltr">{e.meta}</span>}
                {e.sub && <span className={s.sub} dir="auto">{e.sub}</span>}
              </>
            )
            return (
              <li key={e.n} data-on={(picks && on) || undefined}>
                <Sub>
                  {picks ? (
                    <button type="button" className={s.row} aria-expanded={folds ? on : undefined} aria-pressed={folds ? undefined : on} onClick={() => onOpen(on ? -1 : e.n)}>{line}</button>
                  ) : (
                    <span className={s.row}>{line}</span>
                  )}
                </Sub>
                {says(e) && (
                  <div className={s.detail} hidden={folds && !on}>
                    <Detail e={e} />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
