import { useEffect, useRef } from 'react'
import s from './card.module.css'
import { Pack, paintOf, Token } from './Pack'
import { Links, Story } from './Story'

const WORD = { about: 'A note', work: 'Job', projects: 'Project', skills: 'Skills', education: 'Study' }

function useFocus() {
  const ref = useRef(null)
  useEffect(() => ref.current?.focus({ preventScroll: true }), [])
  return ref
}

// An opened item: the pack folded out flat, its back label up.
export function Card({ open, contact, rtl, onClose, next, tray, onNext, onTray }) {
  const head = useFocus()
  const { item, code } = open
  return (
    <aside className={s.card} role="dialog" aria-labelledby="vm-card" dir={rtl ? 'rtl' : 'ltr'} style={item ? paintOf(item) : undefined} data-contact={item ? undefined : ''}>
      <header className={s.head}>
        {item ? (
          <span className={s.art}>
            <Pack item={item} width={Math.round(Math.min(126, 112 * item.ratio))} height={Math.round(Math.min(112, 126 / item.ratio))} id={`card-${item.id}`} />
          </span>
        ) : null}
        <div className={s.title}>
          <p>
            {code && <b>{code}</b>}
            <span>{item ? (item.rest ? 'Multipack' : WORD[item.kind]) : 'Coin return'}</span>
          </p>
          <h2 id="vm-card" ref={head} tabIndex={-1} dir="auto">{item ? item.title : 'Get in touch'}</h2>
        </div>
        <button type="button" className={s.close} onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4L16 16M16 4L4 16" /></svg>
        </button>
      </header>
      <div className={s.back} tabIndex={0} role="group" aria-labelledby="vm-card">
        {item ? <Story item={item} /> : <Links contact={contact} mark={(c) => <Token token={c} size={44} />} />}
      </div>
      {(next || tray.length > 0) && (
        <footer className={s.foot}>
          {tray.map((b) => (
            <button key={b.key} type="button" onClick={() => onTray(b.key)}>
              <span>In the tray</span>
              <b>{b.code}</b>
            </button>
          ))}
          {next && (
            <button type="button" className={s.next} onClick={() => onNext(next.code)}>
              <span>Next</span>
              <b>{next.code}</b>
              <em dir="auto">{next.item.short}</em>
            </button>
          )}
        </footer>
      )}
    </aside>
  )
}

export function List({ name, onClose, children }) {
  const head = useFocus()
  return (
    <aside className={s.card} data-list="" role="dialog" aria-labelledby="vm-list">
      <header className={s.head}>
        <div className={s.title}>
          <p>
            <span>Packing list</span>
          </p>
          <h2 id="vm-list" ref={head} tabIndex={-1} dir="auto">{name}</h2>
        </div>
        <button type="button" className={s.close} onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4L16 16M16 4L4 16" /></svg>
        </button>
      </header>
      <div className={s.back} tabIndex={0} role="group" aria-labelledby="vm-list">{children}</div>
    </aside>
  )
}
