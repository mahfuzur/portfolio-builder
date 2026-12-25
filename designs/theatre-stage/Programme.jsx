import s from './theatre.module.css'

const Title = ({ m, as: Tag, size }) => (
  <div className={s.cover}>
    <p className={s.tonight}>Tonight’s programme</p>
    <Tag className={s.name} style={{ fontSize: size }}>
      {m.name}
    </Tag>
    {m.label && <p className={s.label}>{m.label}</p>}
    {m.synopsis && <p className={s.synopsis}>{m.synopsis}</p>}
  </div>
)

const Cast = ({ m }) =>
  m.cast.length > 0 && (
    <section className={s.leaf}>
      <h2>The cast</h2>
      <dl className={s.cast}>
        {m.cast.map((c, i) => (
          <div key={i}>
            <dt>{c.name}</dt>
            {c.keywords.length > 0 && <dd>{c.keywords.join(', ')}</dd>}
          </div>
        ))}
      </dl>
    </section>
  )

const Notes = ({ m }) => (
  <>
    {m.earlier.length > 0 && (
      <section className={s.leaf}>
        <h2>Earlier engagements</h2>
        <ul className={s.notes}>
          {m.earlier.map((e, i) => (
            <li key={i}>
              <b>{e.title}</b>
              {e.sub && `, ${e.sub}`}
              {e.text && <p>{e.text}</p>}
            </li>
          ))}
        </ul>
      </section>
    )}
    {m.interval.length > 0 && (
      <section className={s.leaf}>
        <h2>In the interval</h2>
        <p>{m.interval.join(', ')}</p>
      </section>
    )}
  </>
)

const Links = ({ m }) =>
  m.links.length > 0 && (
    <section className={s.leaf}>
      <h2>Stage door</h2>
      <ul className={s.links}>
        {m.links.map((l, i) => (
          <li key={i}>
            <a href={l.href}>
              <span>{l.label}</span> <b dir="auto">{l.text}</b>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )

// The programme in the visitor's hand. `hold` is held (the cover, before the show), down or open.
export function Programme({ m, hold, act, size, tucked, onToggle, onAct, innerRef, toggleRef }) {
  const open = hold === 'open'
  const more = m.cast.length + m.earlier.length + m.interval.length + m.links.length > 0
  return (
    <section ref={innerRef} className={s.programme} data-hold={hold} aria-label="Programme" tabIndex={-1}>
      <button ref={toggleRef} type="button" className={s.lift} onClick={onToggle} aria-expanded={open}>
        <span>{open ? 'Put the programme away' : more ? 'Open the programme' : 'Programme'}</span>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d={open ? 'M4 7l6 6 6-6' : 'M4 13l6-6 6 6'} />
        </svg>
      </button>
      <div className={s.pages} inert={tucked}>
        <div className={s.page}>
          <Title m={m} as="h1" size={size} />
          {m.acts.length > 1 && (
            <nav className={s.acts} aria-label="Acts">
              <ol>
                {m.acts.map(
                  (a, i) =>
                    i > 0 && (
                      <li key={a.key}>
                        <button type="button" onClick={() => onAct(i)} aria-current={i === act ? 'step' : undefined}>
                          <span className={s.numeral}>{a.numeral || '❧'}</span>
                          <span>
                            <b>{a.title}</b>
                            <i>{a.setting}</i>
                          </span>
                        </button>
                      </li>
                    )
                )}
              </ol>
            </nav>
          )}
        </div>
        {more && (
          <div className={`${s.page} ${s.second}`}>
            <Cast m={m} />
            <Notes m={m} />
            <Links m={m} />
          </div>
        )}
      </div>
    </section>
  )
}

// The whole programme on one sheet: what is read without scripts, and what comes out of a printer.
export function Printed({ m }) {
  return (
    <article className={s.printed}>
      <Title m={m} as="h1" />
      {m.acts.slice(1).map(
        (a) =>
          a.key !== 'contact' && (
            <section key={a.key} className={s.leaf}>
              <h2>
                {a.name}: {a.title}
              </h2>
              {a.items.map((it, i) => (
                <div key={i} className={s.entry}>
                  <h3>{[it.title, it.sub, it.when].filter(Boolean).join(', ')}</h3>
                  {/* where the board opens with the title, the heading has said it already */}
                  {it.pages.map((p, k) => (k || !p.startsWith(it.title)) && <p key={k}>{p}</p>)}
                  {it.url && (
                    <p>
                      <a href={it.url}>{it.url}</a>
                    </p>
                  )}
                </div>
              ))}
            </section>
          )
      )}
      <Cast m={m} />
      <Notes m={m} />
      <Links m={m} />
    </article>
  )
}
