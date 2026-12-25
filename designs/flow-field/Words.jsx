import s from './flow-field.module.css'

// The text of one section. The same markup serves the one-screen page and the plain one.
export default function Words({ section, lit = -1 }) {
  const { paras, notes, entries, links } = section
  return (
    <>
      {paras.map((p, i) => (
        <p key={i} className={s.para} dir="auto">
          {p}
        </p>
      ))}
      {notes.length > 0 && (
        <dl className={s.notes}>
          {notes.map(([k, text]) => (
            <div key={k}>
              <dt>{k}</dt>
              {text.map((p, i) => (
                <dd key={i} dir="auto">
                  {p}
                </dd>
              ))}
            </div>
          ))}
        </dl>
      )}
      {entries.length > 0 && (
        <ol className={s.entries}>
          {entries.map((e, i) => (
            <li key={i} data-stream={e.stream ?? undefined} data-lit={(e.stream !== null && e.stream === lit) || undefined}>
              <h3 dir="auto">{e.url ? <a href={e.url}>{e.title}</a> : e.title}</h3>
              {e.sub && (
                <p className={s.sub} dir="auto">
                  {e.sub}
                </p>
              )}
              {e.text.map((p, k) => (
                <p key={k} dir="auto">
                  {p}
                </p>
              ))}
              {e.points.length > 0 && (
                <ul>
                  {e.points.map((p, k) => (
                    <li key={k} dir="auto">
                      {p}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}
      {links.length > 0 && (
        <ul className={s.links}>
          {links.map(([k, text, href], i) => (
            <li key={i}>
              {href ? (
                <a href={href}>
                  <span>{k}</span>
                  <b dir="auto">{text}</b>
                </a>
              ) : (
                <p>
                  <span>{k}</span>
                  <b dir="auto">{text}</b>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
