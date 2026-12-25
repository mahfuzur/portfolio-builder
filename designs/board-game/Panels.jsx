// The tool tray and the list of squares.
import { useEffect, useRef } from 'react'
import { KINDS, inkOf } from './Card'
import { KindIcon, ToolIcon } from './art'
import s from './panels.module.css'

const Close = ({ onClick, label }) => (
  <button type="button" className={s.close} onClick={onClick} aria-label={label}>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  </button>
)

// Skills are punched cardboard tokens. Each has its own hole in the tray, grouped by area, and drops in when its square is reached.
function Holes({ model, held }) {
  return (
    <ul className={s.areas}>
      {model.areas.map((a, i) => (
        <li key={i} className={s.area}>
          <h3 dir="auto">{a.name}</h3>
          <ul>
            {a.tools.map((t) => (
              <li key={t.id} className={held.has(t.id) ? s.held : s.hole}>
                <span className={s.token} dir="auto" aria-hidden={!held.has(t.id)}>
                  <ToolIcon area={t.area} />
                  {t.name}
                </span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  )
}

export function Tray({ model, held, inline, open, onToggle }) {
  const total = model.tools.length
  if (!total) return <div className={s.trayGap} />
  const count = `${held.size} of ${total}`
  if (inline)
    return (
      <section className={s.tray} aria-label={`Tool tray, ${count} collected`}>
        <div className={s.scroll} tabIndex={0} role="group" aria-label="Collected tools">
          <h2>
            Tool tray <span>{count}</span>
          </h2>
          <Holes model={model} held={held} />
        </div>
      </section>
    )
  return (
    <div className={s.trayGap}>
      <button type="button" className={s.trayButton} aria-expanded={open} onClick={onToggle}>
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <path d="M3 9h22v14H3ZM10 9V5h8v4M3 15h8v3h6v-3h8" />
        </svg>
        Tools {held.size}/{total}
      </button>
      {open && (
        <section className={s.trayPanel} aria-label="Tool tray">
          <h2>
            Tool tray <span>{count}</span>
          </h2>
          <Close onClick={onToggle} label="Close tray" />
          <div className={s.scroll} tabIndex={0} role="group" aria-label="Collected tools">
            <Holes model={model} held={held} />
          </div>
          {held.size < total && <p className={s.note}>The starred squares hold the rest.</p>}
        </section>
      )}
    </div>
  )
}

export function Squares({ model, at, seen, current, onOpen, onClose }) {
  const head = useRef(null)
  const rows = useRef(null)
  useEffect(() => {
    head.current?.focus({ preventScroll: true })
    // open the list where the peg stands
    const here = rows.current.querySelector('[data-here]')
    if (here) rows.current.scrollTop = here.offsetTop - rows.current.offsetTop - 120
  }, [])
  return (
    <section className={s.list} aria-label="Squares">
      <header>
        <h2 ref={head} tabIndex={-1}>
          Squares
        </h2>
        <Close onClick={onClose} label="Close list" />
      </header>
      <p className={s.note}>
        <bdi>Read any card here without rolling.</bdi>
      </p>
      <ol ref={rows}>
        {model.squares
          .filter((q) => q.type !== 'plain')
          .map((q) => {
            const e = q.type === 'star' && q.entries.length === 1 ? q.entries[0] : null
            const line = q.type === 'star' ? [KINDS[q.kind].one, e?.sub, e?.when || q.short].filter(Boolean).join(' · ') : ''
            return (
              <li key={q.i} data-here={at === q.i || undefined}>
                <button type="button" data-ink={inkOf(q)} aria-current={current === q.i || undefined} data-seen={seen.has(q.i) || undefined} onClick={(ev) => onOpen(q.i, ev.currentTarget)}>
                  <i aria-hidden="true">{q.type === 'chance' ? '?' : <KindIcon kind={q.kind || q.type} />}</i>
                  <span>
                    <b>
                      <bdi>{q.type === 'chance' ? 'Chance card' : q.title}</bdi>
                    </b>
                    {line && <small>{line}</small>}
                  </span>
                  {at === q.i && <em>You are here</em>}
                </button>
              </li>
            )
          })}
      </ol>
    </section>
  )
}
