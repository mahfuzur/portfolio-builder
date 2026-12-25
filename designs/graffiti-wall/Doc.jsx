// The same wall as plain posters on a grey page. It is what the server sends, what stays when scripts are off or nothing can
// be drawn, and what is printed.
import s from './wall.module.css'

export default function Doc({ m, hidden }) {
  return (
    <div className={s.doc} data-hidden={hidden || undefined}>
      <noscript>
        <style>{`.${s.doc}{animation:none!important;opacity:1!important}`}</style>
      </noscript>
      {m.sections.map((x) => (
        <section key={x.id} data-part={x.id}>
          {x.id === 'about' ? <h1 dir="auto">{m.name}</h1> : <h2>{x.title}</h2>}
          <div>
            {x.items.map((i) =>
              i.kind === 'sticker' ? (
                <a key={i.id} className={s.docSticker} href={i.href}>
                  <b dir="auto">{i.name}</b>
                  <span dir="auto">{i.text}</span>
                </a>
              ) : (
                <article key={i.id} data-kind={i.kind}>
                  {i.kind === 'tags' ? (
                    <>
                      {i.name && <h3 dir="auto">{i.name}</h3>}
                      <p dir="auto">{i.tags.join(', ')}</p>
                    </>
                  ) : (
                    <>
                      {i.when && <p>{i.when}</p>}
                      {(i.title || i.rows) && <h3 dir="auto">{i.title || i.say}</h3>}
                      {(i.sub || i.name) && <p dir="auto"><b>{i.sub || i.name}</b></p>}
                      {i.text?.map((t, n) => <p key={n} dir="auto">{t}</p>)}
                      {(i.points?.length > 0 || i.rows) && (
                        <ul>
                          {i.points?.map((t, n) => <li key={n} dir="auto">{t}</li>)}
                          {i.rows?.map((r, n) => <li key={n} dir="auto">{[r.title, r.when].filter(Boolean).join(', ')}</li>)}
                        </ul>
                      )}
                      {i.words?.length > 0 && <p dir="auto">{i.words.join(', ')}</p>}
                      {i.url && <p><a href={i.url}>{i.link || i.url}</a></p>}
                    </>
                  )}
                </article>
              )
            )}
          </div>
        </section>
      ))}
    </div>
  )
}
