// The whole résumé as a plain list, for visitors whose browser runs no scripts.
import { plainUrl } from '../../lib/format'
import { Linked, Points } from './Clipboard'
import { usedAt } from './Hooks'
import s from './held.module.css'

export default function Plain({ m }) {
  return (
    <div className={s.plain}>
      <header>
        <h1 dir="auto">{m.name}</h1>
        {m.under.map((t, i) => (
          <p key={i} dir="auto">
            {t}
          </p>
        ))}
      </header>
      {m.about.map((b, i) => (
        <section key={i} dir="auto">
          {b.title && <h2>{b.title}</h2>}
          {b.text.map((t, k) => (
            <p key={k}>{t}</p>
          ))}
        </section>
      ))}
      {m.skills.length > 0 && (
        <section>
          <h2>Skills</h2>
          {m.skills.map((g, i) => (
            <div key={i} dir="auto">
              {!g.loose && <h3>{g.name}</h3>}
              <ul>
                {g.tools.map((t) => (
                  <li key={t.id}>
                    {t.name}
                    {t.places.length > 0 && <small> Used at {usedAt(t)}</small>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
      {m.jobs.length > 0 && (
        <section>
          <h2>Experience</h2>
          {m.jobs.map((j) => (
            <article key={j.id} dir="auto">
              <h3>
                <Linked href={!j.where && j.url}>{j.title}</Linked>
              </h3>
              <p>
                <Linked href={j.where && j.url}>{j.where}</Linked> <small dir="ltr">{j.when}</small>
              </p>
              <Points body={j.body} />
            </article>
          ))}
        </section>
      )}
      {m.pieces.length > 0 && (
        <section>
          <h2>Projects</h2>
          {m.pieces.map((p) => (
            <article key={p.id} dir="auto">
              <h3>{p.title}</h3>
              {(p.aside || p.when) && (
                <p>
                  <small dir="ltr">{p.aside || p.when}</small>
                </p>
              )}
              <Points body={p.body} />
              {p.keywords.length > 0 && <p>{p.keywords.join(', ')}</p>}
              {p.url && (
                <p>
                  <a href={p.url}>{plainUrl(p.url)}</a>
                </p>
              )}
            </article>
          ))}
        </section>
      )}
      {m.schools.length > 0 && (
        <section>
          <h2>Education</h2>
          {m.schools.map((e) => (
            <article key={e.id} dir="auto">
              <h3>
                <Linked href={!e.where && e.url}>{e.title}</Linked>
              </h3>
              <p>
                <Linked href={e.where && e.url}>{e.where}</Linked> <small dir="ltr">{e.when}</small>
              </p>
            </article>
          ))}
        </section>
      )}
      {m.contact.length > 0 && (
        <section>
          <h2>Contact</h2>
          <ul>
            {m.contact.map(([k, text, href], i) => (
              <li key={i}>
                {k}: <a href={href}>{text}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
