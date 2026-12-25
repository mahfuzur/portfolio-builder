import { viewBox } from './Plate'
import { Entry, Names } from './Reading'
import s from './atlas.module.css'

// a window on each leaf, large enough to show the engraving
const DETAIL = { bone: '-88 150 176 132', muscle: '2 156 172 129', vessel: '-74 180 160 120', nerve: '-10 120 172 129' }

// The key printed after the plate. Every leaf in full, whether it is laid or lifted, scripts or none.
export default function Explanation({ m, art }) {
  const person = m.rest.length > 0 || m.notes.length > 0
  if (!person && !m.leaves.length) return null
  return (
    <section className={s.key2} aria-labelledby="aa-key">
      <h2 id="aa-key" className={s.keyTitle}>Explanation of the plate</h2>

      {person && (
        <div className={s.system}>
          <div className={s.sysHead}>
            <h3>The person</h3>
          </div>
          <div className={s.person}>
            {m.rest.length > 0 && <div className={s.rest}>{m.rest.map((t, i) => <p key={i} dir="auto">{t}</p>)}</div>}
            {m.notes.map(([h, ps]) => (
              <div key={h}>
                <h4>{h}</h4>
                {ps.map((t, i) => <p key={i} dir="auto">{t}</p>)}
              </div>
            ))}
          </div>
        </div>
      )}

      {m.leaves.map((k) => (
        <div key={k} className={s.system} data-leaf={k}>
          <div className={s.sysHead}>
            <h3>{m.about[k].name}: {m.about[k].about}</h3>
            {art && (
              <svg className={s.detail} viewBox={DETAIL[k] || viewBox} aria-hidden="true" focusable="false">
                <use href={`#aa-${k === 'vessel' ? 'vessel-0' : k}`} />
              </svg>
            )}
          </div>
          {k === 'muscle' ? (
            <div className={s.groups}>
              {m.groups.map((g, i) => (
                <div key={i}>
                  {g.items[0]?.sub && <h4 dir="auto">{g.name}</h4>}
                  <ul>
                    {g.items.map((x) => (
                      <li key={x.key}>
                        <span className={s.num}>{x.n}</span>
                        <span>
                          <bdi>{x.name}</bdi>
                          {x.usedIn.length > 0 && <span className={s.drawn} data-leaf="vessel"> in <Names list={x.usedIn} most={3} /></span>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <ol className={s.entries} data-few={m.items[k].length < 3 ? '' : undefined}>
              {m.items[k].map((x) => (
                <li key={x.key}>
                  <span className={s.num}>{x.n}</span>
                  <div>
                    <h4 dir="auto">{x.name}</h4>
                    {x.sub && <p className={s.under2} dir="auto">{x.sub}</p>}
                    <Entry item={x} m={m} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      ))}
      <p className={s.colophon} dir="ltr">The figure is a diagram, the same in every copy. It says nothing about the body of the person named above it.</p>
    </section>
  )
}
