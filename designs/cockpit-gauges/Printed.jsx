// Every set as plain sections: what a visitor gets when scripts are off or never arrive.
import { TITLES, PLAIN, say } from './model'
import s from './cockpit.module.css'

const Points = ({ list }) =>
  list?.length > 0 && (
    <ul className={s.points}>
      {list.map((p, i) => (
        <li key={i} dir="auto">
          {p}
        </li>
      ))}
    </ul>
  )
const Link = ({ url, children }) => (url ? <a href={url}>{children}</a> : children)
const Project = ({ p }) => (
  <li>
    <h3 dir="auto">
      <Link url={p.url}>{p.title}</Link>
    </h3>
    {p.years && <p className={s.years}>{p.years}</p>}
    {p.text && <p dir="auto">{p.text}</p>}
    <Points list={p.points} />
    {p.tags.length > 0 && <p dir="auto">{p.tags.join(', ')}</p>}
  </li>
)

export default function Printed({ m }) {
  const { log, routes, systems, training, radio } = m.sets
  const head = (k) => (
    <h2>
      {TITLES[k]} <small>{PLAIN[k]}</small>
    </h2>
  )
  return (
    <div className={s.printed}>
      {m.about.map((a) => (
        <section key={a.key}>
          <h2 dir="auto">{a.url ? <a href={a.url}>{a.title}</a> : a.title}</h2>
          {a.under && <p dir="auto">{a.under}</p>}
          {a.body.map((t, i) => (
            <p key={i} dir="auto">
              {t}
            </p>
          ))}
          <Points list={a.list?.map((x) => (x.more ? `${x.name}: ${x.more}` : x.name))} />
        </section>
      ))}
      {log.items.length > 0 && (
        <section>
          {head('log')}
          <ul>
            {[...log.items].reverse().map((j) => (
              <li key={j.id}>
                <h3 dir="auto">
                  <Link url={j.url}>{[j.title, j.under].filter(Boolean).join(', ')}</Link>
                </h3>
                {/* a job still going on gets no length here: this page was printed when the site was built */}
                {j.years && <p className={s.years}>{j.years.endsWith('now') || !j.length ? j.years : `${j.years}, ${say(j.length)}`}</p>}
                {j.text && <p dir="auto">{j.text}</p>}
                <Points list={j.points} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {routes.items.length > 0 && (
        <section>
          {head('routes')}
          <ul>{routes.items.flatMap((r) => r.group || [r]).map((p, i) => <Project key={i} p={p} />)}</ul>
        </section>
      )}
      {systems.items.length > 0 && (
        <section>
          {head('systems')}
          <ul>
            {systems.items.map((g) => (
              <li key={g.id}>
                <h3 dir="auto">{g.title}</h3>
                {g.tags.length > 0 && <p dir="auto">{g.tags.join(', ')}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {training.items.length > 0 && (
        <section>
          {head('training')}
          <ul>
            {training.items.map((e) => (
              <li key={e.id}>
                <h3 dir="auto">
                  <Link url={e.url}>{e.title}</Link>
                </h3>
                {e.under && <p dir="auto">{e.under}</p>}
                {e.years && <p className={s.years}>{e.years}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {radio.items.length > 0 && (
        <section>
          {head('radio')}
          <ul>
            {radio.items.map((l) => (
              <li key={l.id}>
                {l.title}: <a href={l.href}>{l.text}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
