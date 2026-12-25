// Everything as text. It is always in the page: behind the button, at #report, and in place of the square
// when there are no scripts or no canvas.
import { Story } from './Register'
import s from './dig.module.css'

export default function Report({ m, onClose, headRef, ...rest }) {
  return (
    <section id="report" className={s.report} aria-labelledby="fd-report" {...rest}>
      <div className={s.sheet}>
        <header className={s.reportHead}>
          <p>Site report</p>
          <a href="#square" className={s.close} onClick={onClose}>
            Back to the square
          </a>
        </header>
        <h2 id="fd-report" tabIndex={-1} ref={headRef} dir="auto">
          {m.name}
        </h2>
        {(m.label || m.where) && (
          <p className={s.reportSub} dir="auto">
            {[m.label, m.where].filter(Boolean).join(', ')}
          </p>
        )}
        {m.links.length > 0 && (
          <ul className={s.reportLinks} aria-label="Contact">
            {m.links.map((l, i) => (
              <li key={i}>
                <span>{l.name}</span> <a href={l.href}>{l.text}</a>
              </li>
            ))}
          </ul>
        )}
        {m.sections.map((sec) => (
          <section key={sec.key} className={s.reportSection}>
            <h3>{sec.title}</h3>
            {sec.key === 'skills' ? (
              <dl>
                {m.groups.map((g, i) => (
                  <div key={i}>
                    {g.name && <dt dir="auto">{g.name}</dt>}
                    <dd dir="auto">{g.finds.map((id) => m.finds[id].title).join(', ')}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <ol>
                {sec.finds.map((f) => (
                  <li key={f.id}>
                    <span className={s.no} aria-hidden="true">
                      {f.n}
                    </span>
                    <div>
                      {sec.key !== 'about' && (
                        <>
                          <h4 dir="auto">{f.title}</h4>
                          {f.sub && (
                            <p className={s.sub} dir="auto">
                              {f.sub}
                            </p>
                          )}
                        </>
                      )}
                      <Story find={f} />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        ))}
      </div>
    </section>
  )
}
