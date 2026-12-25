// The whole catalogue as plain headings and text. It is in the page as delivered and goes as soon as scripts
// are running, so it is only ever seen when they are off or did not arrive.
import s from './screening.module.css'

export default function Printed({ shelves }) {
  return (
    <div className={s.printed}>
      {shelves.map(({ id, name, plain, cards }) => (
        <section key={id}>
          <h2>
            {name} <span>{plain}</span>
          </h2>
          {cards.map((c, i) =>
            c.href ? (
              <p key={i}>
                {c.label}: <a href={c.href}>{c.title}</a>
              </p>
            ) : (
              <article key={i}>
                <h3 dir="auto">{c.title}</h3>
                {c.panel.facts && <p>{c.panel.facts}</p>}
                {c.panel.paras?.map((p, k) => (
                  <p key={k} dir="auto">
                    {p}
                  </p>
                ))}
                {(c.episodes || c.panel.outcomes)?.length > 0 && (
                  <ol>
                    {(c.episodes || c.panel.outcomes).map((t, k) => (
                      <li key={k} dir="auto">
                        {t}
                      </li>
                    ))}
                  </ol>
                )}
                {c.panel.tags?.length > 0 && <p dir="auto">{c.panel.tags.join(', ')}</p>}
                {c.panel.url && (
                  <p>
                    <a href={c.panel.url}>{c.panel.url}</a>
                  </p>
                )}
              </article>
            )
          )}
        </section>
      ))}
    </div>
  )
}
