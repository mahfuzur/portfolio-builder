// Every text in the room, written out. Screen readers find it here from the start, with nothing
// developed; without scripts it is shown below the room, one card for each print.
import { Body } from './Reading'
import s from './darkroom.module.css'

export default function Texts({ m, live }) {
  const links = live ? { tabIndex: -1 } : {}
  return (
    <section className={s.texts} aria-label="All the texts, written out">
      {m.sheets.map((x) => (
        <article key={x.id}>
          <h2 dir="auto">{x.title}</h2>
          <p className={s.written} dir="auto">
            {x.kind === 'name' ? x.sub : x.pencil}
          </p>
          {!x.parts.length && x.note && <p dir="auto">{x.note}</p>}
          {x.kind === 'name' && !x.parts.length && x.pencil !== x.sub && <p dir="auto">{x.pencil}</p>}
          <Body x={x} links={links} />
        </article>
      ))}
      {m.bottles.map((b, i) => (
        <article key={i}>
          <h2 dir="auto">{b.name}</h2>
          <p dir="auto">{b.keywords.join(', ')}</p>
        </article>
      ))}
      {m.schools.map((e, i) => (
        <article key={i}>
          <h2 dir="auto">{e.title}</h2>
          <p dir="auto">{[e.sub, e.when].filter(Boolean).join(', ')}</p>
        </article>
      ))}
      {m.contact.length > 5 && (
        <article>
          <h2>Contact</h2>
          {m.contact.map((c, i) => (
            <p key={i}>
              <a href={c.href} {...links}>
                {c.name}: {c.text}
              </a>
            </p>
          ))}
        </article>
      )}
    </section>
  )
}
