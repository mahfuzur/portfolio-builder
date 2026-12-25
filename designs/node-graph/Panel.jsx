// What opens at the edge: the reading card of one node, or the list of all of them.
import { forwardRef } from 'react'
import { paragraphs, plainUrl } from '../../lib/format'
import { KINDS } from './model'
import { about, groups } from './Outline'
import Shape from './Shape'
import s from './graph.module.css'

const Text = ({ children }) =>
  paragraphs(children).map((p, i) => (
    <p key={i} dir="auto">
      {p}
    </p>
  ))

const heading = {
  person: 'Linked to',
  work: 'What goes with it',
  study: 'First learned there',
  project: 'What goes with it',
  side: 'What goes with it',
  skill: 'Used in',
  topic: 'Found in',
}

function Story({ n }) {
  if (n.kind === 'person')
    return (
      <>
        <Text>{n.summary}</Text>
        {about(n).map(([title, text]) => (
          <section key={title}>
            <h3>{title}</h3>
            <Text>{text}</Text>
          </section>
        ))}
        {n.outside && n.interests.length > 0 && <p className={s.quiet}>{n.interests.join(' · ')}</p>}
      </>
    )
  return (
    <>
      {n.area && (
        <p dir="auto" className={s.quiet}>
          {n.area}
        </p>
      )}
      <Text>{n.summary}</Text>
      {n.points?.length > 0 && (
        <ul className={s.points}>
          {n.points.map((t, i) => (
            <li key={i} dir="auto">
              {t}
            </li>
          ))}
        </ul>
      )}
      {n.url && (
        <p>
          <a className={s.out} href={n.url}>
            {plainUrl(n.url)}
          </a>
        </p>
      )}
    </>
  )
}

const Close = ({ onClick }) => (
  <button type="button" className={s.close} onClick={onClick} aria-label="Close">
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="2" fill="none" />
    </svg>
  </button>
)

export const Card = forwardRef(function Card({ graph, id, at, pinned, onPick, onPin, onClose }, ref) {
  const by = Object.fromEntries(graph.nodes.map((n) => [n.id, n]))
  const n = by[id]
  const near = graph.near[id].filter((x) => x.id !== graph.me && by[x.id])
  const told = n.area || n.summary || n.points?.length || n.url || (n.kind === 'person' && about(n).length)
  return (
    <aside ref={ref} className={s.card} data-at={at} aria-labelledby="ng-title">
      <span className={s.hook} data-hook="">
        <Shape kind={n.kind} size={n.kind === 'skill' || n.kind === 'topic' ? 22 : 28} />
      </span>
      <header>
        <p className={s.meta}>{[n.kind === 'person' ? n.where : KINDS[n.kind].one, n.when].filter(Boolean).join(' · ') || KINDS[n.kind].one}</p>
        <h2 id="ng-title" tabIndex={-1} dir="auto">
          {n.name}
        </h2>
        {n.role && (
          <p className={s.role} dir="auto">
            {n.role}
          </p>
        )}
        <Close onClick={onClose} />
      </header>
      <div className={s.body} key={id}>
        {told && (
          <div className={s.story}>
            <Story n={n} />
          </div>
        )}
        <div className={s.ties}>
        {near.length > 0 && (
          <section>
            <h3>{heading[n.kind]}</h3>
            <ul className={s.near}>
              {near.map((x) => (
                <li key={x.id}>
                  <button type="button" onClick={() => onPick(x.id)}>
                    <Shape kind={by[x.id].kind} size={16} />
                    <span dir="auto">{by[x.id].name}</span>
                    {x.note && <small>{x.note}</small>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {n.kind !== 'person' && (
          <button type="button" className={s.pin} aria-pressed={pinned} onClick={() => onPin(id, !pinned)}>
            {pinned ? 'Let it go' : 'Pin it where it is'}
          </button>
        )}
        </div>
      </div>
      {graph.contact.length > 0 && (
        <footer>
          {graph.contact.map((c, i) => (
            <a key={i} href={c.href} title={c.text}>
              {c.name}
            </a>
          ))}
        </footer>
      )}
    </aside>
  )
})

export const List = forwardRef(function List({ graph, at, onPick, onClose }, ref) {
  const me = graph.nodes.find((n) => n.id === graph.me)
  return (
    <aside ref={ref} className={`${s.card} ${s.list}`} data-at={at} aria-labelledby="ng-title">
      <header>
        <h2 id="ng-title" tabIndex={-1}>
          Outline
        </h2>
        <Close onClick={onClose} />
      </header>
      <div className={s.body}>
        <button type="button" className={s.row} onClick={() => onPick(me.id)}>
          <Shape kind="person" size={18} />
          <span dir="auto">{me.name}</span>
        </button>
        {groups(graph).map(([title, list]) => (
          <section key={title}>
            <h3>{title}</h3>
            <ul>
              {list.map((n) => (
                <li key={n.id}>
                  <button type="button" className={s.row} onClick={() => onPick(n.id)}>
                    <Shape kind={n.kind} size={16} />
                    <span dir="auto">{n.name}</span>
                    {n.when && <small>{n.when}</small>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </aside>
  )
})
