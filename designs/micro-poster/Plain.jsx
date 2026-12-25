import { Fragment } from 'react'
import s from './poster.module.css'

const Runs = ({ runs }) =>
  runs.map((r, i) => {
    const cls = [r.b || r.c ? s.bold : '', r.c ? s.small : '', r.when ? s.when : ''].filter(Boolean).join(' ') || undefined
    if (r.href) return <a key={i} href={r.href} className={cls}>{r.t}</a>
    return cls ? <span key={i} className={cls}>{r.t}</span> : <Fragment key={i}>{r.t}</Fragment>
  })

const loose = (runs) => runs.filter((r) => r.t !== ' ·').map((r) => ({ ...r, t: r.t.replace(/ ·$/, '') }))

// The same text as an ordinary page: 18px, one column. This is what the server sends and what shows without scripts.
export default function Plain({ model, onPoster, pageRef, buttonRef }) {
  return (
    <main className={s.plain} dir={model.rtl ? 'rtl' : 'ltr'} tabIndex={-1} ref={pageRef}>
      {onPoster && (
        <div className={s.plainBar}>
          <button type="button" className={s.button} onClick={onPoster} ref={buttonRef}>Back to the poster</button>
        </div>
      )}
      <h1 dir="auto">{model.name}</h1>
      {model.sentence && <p className={s.lead} dir="auto">{model.sentence}</p>}
      {model.trade && <p dir="auto">{model.trade}</p>}
      {model.keys.map((x) => (
        <section key={x.key}>
          <h2>{x.label}</h2>
          {model.bands
            .filter((b) => b.key === x.key)
            .map((b) => (
              <Fragment key={b.id}>
                {b.head.length > 0 && <h3 dir="auto"><Runs runs={loose(b.head)} /></h3>}
                {b.items.map((runs, i) => (
                  <p key={i} dir="auto"><Runs runs={loose(runs)} /></p>
                ))}
              </Fragment>
            ))}
        </section>
      ))}
    </main>
  )
}
