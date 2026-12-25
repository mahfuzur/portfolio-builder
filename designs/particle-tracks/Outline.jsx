// The whole print as a plain list: the page when scripts or canvas are missing, the List view, and what is printed.
import { plainUrl } from '../../lib/format'
import s from './particle-tracks.module.css'

export default function Outline({ m, className, children }) {
  return (
    <div className={className}>
      <div className={s.outline}>
        {children}
        <header>
          <h1 dir="auto">{m.name}</h1>
          {(m.label || m.where) && <p dir="auto">{[m.label, m.where].filter(Boolean).join(' · ')}</p>}
        </header>
        {m.notes.map(([head, text], i) => (
          <section key={i}>
            {head && <h2>{head}</h2>}
            <p className={s.lines} dir="auto">
              {text}
            </p>
          </section>
        ))}
        {m.events.length > 0 && (
          <section>
            <h2>Events, in the order of the beam</h2>
            <ol>
              {m.events.map((e) => (
                <li key={e.id}>
                  <details>
                    <summary>
                      <h3 dir="auto">{e.title}</h3>
                      <span>{e.when || { job: 'job', project: 'project', side: 'side project' }[e.type]}</span>
                    </summary>
                    <div>
                      {e.role && <p dir="auto">{e.role}</p>}
                      {e.text && <p dir="auto">{e.text}</p>}
                      {e.outcomes.length > 0 && (
                        <ul>
                          {e.outcomes.map((t, i) => (
                            <li key={i} dir="auto">
                              {t.text}
                            </li>
                          ))}
                        </ul>
                      )}
                      {e.children.length > 0 && <p dir="auto">Projects from the same years: {e.children.map((c) => c.title).join(', ')}</p>}
                      {e.url && (
                        <p>
                          <a href={e.url}>{plainUrl(e.url)}</a>
                        </p>
                      )}
                      {!e.role && !e.text && !e.outcomes.length && !e.children.length && !e.url && <p>Nothing more is recorded.</p>}
                    </div>
                  </details>
                </li>
              ))}
            </ol>
          </section>
        )}
        {m.groups.length > 0 && (
          <section>
            <h2>Skills</h2>
            <dl>
              {m.groups.map((g, i) => (
                <div key={i}>
                  <dt dir="auto">{g.name}</dt>
                  {g.keywords.length > 0 && <dd dir="auto">{g.keywords.join(', ')}</dd>}
                </div>
              ))}
            </dl>
          </section>
        )}
        {m.study.length > 0 && (
          <section>
            <h2>Education</h2>
            <ul>
              {m.study.map((e, i) => (
                <li key={i} dir="auto">
                  {[e.what, e.where, e.when].filter(Boolean).join(', ')}
                </li>
              ))}
            </ul>
          </section>
        )}
        {m.next && (
          <section>
            <h2>Next</h2>
            <p dir="auto">{m.next}</p>
          </section>
        )}
        {m.links.length > 0 && (
          <section>
            <h2>Contact</h2>
            <ul className={s.outLinks}>
              {m.links.map(([kind, text, href], i) => (
                <li key={i}>
                  <a href={href}>{kind === text ? plainUrl(href) : text}</a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}
