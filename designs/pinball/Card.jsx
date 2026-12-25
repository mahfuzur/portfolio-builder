// A story card, and the same story as plain print for when there is no table.
import { useEffect, useRef } from 'react'
import { GROUPS } from './model'
import s from './pinball.module.css'

function Story({ item, h: H = 'h3' }) {
  return (
    <>
      {item.paras.map((p, i) => <p key={i}>{p}</p>)}
      {item.list.length > 0 && (
        <ul className={s.words2}>
          {item.list.map((w, i) => <li key={i}>{w}</li>)}
        </ul>
      )}
      {item.points.length > 0 && (
        <ul className={s.points}>
          {item.points.map((p, i) => <li key={i}>{p}</li>)}
        </ul>
      )}
      {item.contact.length > 0 && (
        <dl className={s.contact}>
          {item.contact.map((c, i) => (
            <div key={i}>
              <dt>{c.label}</dt>
              <dd><a href={c.href}>{c.text}</a></dd>
            </div>
          ))}
        </dl>
      )}
      {item.more.map((b, i) => (
        <section key={i} className={s.part}>
          <H>{b.url ? <a href={b.url}>{b.title}</a> : b.title}</H>
          {b.note && <p className={s.note}>{b.note}</p>}
          {b.paras.map((p, j) => <p key={j}>{p}</p>)}
        </section>
      ))}
      {item.tags.length > 0 && <p className={s.note}>{item.tags.join(', ')}</p>}
      {item.links.map((l, i) => <p key={i}><a href={l.href}>{l.text}</a></p>)}
    </>
  )
}

export function Card({ item, next, count, total, rtl, onClose, onNext, onStep, onReset, cardRef }) {
  const body = useRef(null)
  // a new story starts at its top, and a screen reader is taken to it
  useEffect(() => {
    if (body.current) body.current.scrollTop = 0
    cardRef.current?.focus({ preventScroll: true })
  }, [item.id, cardRef])
  const g = GROUPS[item.group]
  return (
    <div className={s.card} role="dialog" aria-labelledby="pb-title" tabIndex={-1} ref={cardRef} data-ui="" dir={rtl ? 'rtl' : undefined}>
      <header className={s.cardHead}>
        <i className={s.dot} aria-hidden="true" />
        <p>{item.of > 1 ? `${g.one} ${item.n} of ${item.of}` : g.title}</p>
        {item.of > 1 && (
          <span className={s.steps}>
            <button type="button" onClick={() => onStep(-1)} disabled={item.n === 1} aria-label={`Previous in ${g.title}`}><Chevron back /></button>
            <button type="button" onClick={() => onStep(1)} disabled={item.n === item.of} aria-label={`Next in ${g.title}`}><Chevron /></button>
          </span>
        )}
        <button type="button" className={s.close} onClick={onClose} aria-label="Close and let the ball go">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4L16 16M16 4L4 16" /></svg>
        </button>
      </header>
      <div className={s.cardBody} ref={body}>
        <h2 id="pb-title">{item.title}</h2>
        {item.meta && <p className={s.meta}>{item.meta}</p>}
        <Story item={item} />
      </div>
      <footer className={s.cardFoot}>
        {next ? (
          <button type="button" className={s.next} onClick={onNext}>
            <span>Next:</span> <b>{next.title}</b>
          </button>
        ) : (
          <>
            <p>{total > 1 ? `All ${total} lit. ` : ''}That is everything on the table.</p>
            <button type="button" className={s.plain} onClick={onReset}>Start again</button>
          </>
        )}
        {next && <p className={s.tally} aria-label={`Lit ${count} of ${total}`}>{count}/{total}</p>}
      </footer>
    </div>
  )
}

const Chevron = ({ back }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true" className={s.chev}><path d={back ? 'M12.5 4L6.5 10L12.5 16' : 'M7.5 4L13.5 10L7.5 16'} /></svg>
)

// no scripts, no table: everything as a list
export function Printed({ m }) {
  return (
    <div className={s.printed}>
      <h1>{m.name}</h1>
      {(m.label || m.where) && <p className={s.meta}>{[m.label, m.where].filter(Boolean).join(', ')}</p>}
      {m.keys.map((k) => {
        const items = m.items.filter((i) => i.group === k)
        return (
          <section key={k}>
            <h2>{GROUPS[k].title}</h2>
            <ul>
              {items.map((it) => (
                <li key={it.id}>
                  {!(items.length === 1 && it.title === GROUPS[k].title) && <h3>{it.title}</h3>}
                  {it.meta && <p className={s.meta}>{it.meta}</p>}
                  <Story item={it} h="h4" />
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
