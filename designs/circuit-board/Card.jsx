import { forwardRef } from 'react'
import { paragraphs, plainUrl } from '../../lib/format'
import { KINDS } from './model'
import s from './board.module.css'

export const Texts = ({ text }) => paragraphs(text).map((p, i) => <p key={i} dir="auto">{p}</p>)

// Everything the résumé says about one part. The board's card and the printed list both use it.
export function Facts({ part, model, inCard }) {
  const H = inCard ? 'h3' : 'h4'
  const more = [
    ['Why', part.why],
    ['How', part.how],
    ['Outside work', part.outside || part.interests?.join(', ')],
    ['Next', part.next],
  ].filter(([, t]) => part.kind === 'me' && t)
  return (
    <>
      {part.role && <p className={s.cardRole} dir="auto">{part.role}</p>}
      {(part.when || part.where) && (
        <p className={s.cardWhen}>
          {part.when && <bdi dir="ltr">{part.when}</bdi>}
          {part.when && part.where && ' · '}
          {part.where && <bdi>{part.where}</bdi>}
        </p>
      )}
      {part.kind === 'skill' && <p className={s.cardWhen} dir="auto">{part.group}</p>}
      {part.summary && <Texts text={part.summary} />}
      {part.kind !== 'me' && !model.joined[part.id].length && <p>{part.spare ? 'A spare: not' : 'Not'} tied to one job here, so no copper leaves it.</p>}
      {part.points?.length > 0 && (
        <ol className={s.points}>
          {part.points.map((t, i) => (
            <li key={i} dir="auto">{t}</li>
          ))}
        </ol>
      )}
      {more.map(([h, t]) => (
        <div key={h} className={s.more}>
          <H>{h}</H>
          <Texts text={t} />
        </div>
      ))}
      {part.tags?.length > 0 && <p className={s.tags} dir="auto">{part.tags.join(', ')}</p>}
      {part.href && (
        <p>
          <a className={s.out} href={part.href}>{part.text}</a>
        </p>
      )}
      {part.url && (
        <p>
          <a className={s.out} href={part.url}>{plainUrl(part.url)}</a>
        </p>
      )}
    </>
  )
}

const WIRED = { me: 'Wired to the middle', job: 'Wired to jobs', project: 'Wired to projects', side: 'Wired to a side project', skill: 'Wired to skills', study: 'Powered by', link: 'Contact' }

const Card = forwardRef(function Card({ part, model, held, side, onClose, onGo, onHover }, ref) {
  const groups = model.joined[part.id]
  const onward = part.kind === 'skill' ? model.used[part.id].filter((id) => model.home[id]) : []
  return (
    <aside ref={ref} className={s.card} data-side={side} data-kind={part.kind} aria-label="Reference card">
      <header>
        <span>{KINDS[part.kind]}</span>
        {held && <span className={s.held}>held</span>}
        <button type="button" onClick={onClose} aria-label="Close the card">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="2" /></svg>
        </button>
      </header>
      <div className={s.cardBody} key={part.id}>
        <div className={s.cardText}>
          <h2 tabIndex={-1} dir="auto">{part.name}</h2>
          <Facts part={part} model={model} inCard />
        </div>
        {(groups.length > 0 || onward.length > 0) && (
          <div className={s.joined}>
            {groups.map((g) => (
              <section key={g.kind}>
                <h3>{part.kind === 'me' && g.kind === 'link' ? 'Contact' : WIRED[g.kind]}</h3>
                <ul>
                  {g.items.map((x) => {
                    const to = model.byId[x.id]
                    return (
                      <li key={x.id}>
                        {part.kind === 'me' && g.kind === 'link' ? (
                          <a href={to.href}>
                            <b>{to.name}</b> <span dir="auto">{to.text}</span>
                          </a>
                        ) : (
                          <button type="button" onClick={(e) => onGo(part.id, x.id, e.detail === 0)} onPointerEnter={(e) => e.pointerType === 'mouse' && onHover(x.id)} onPointerLeave={() => onHover(null)}>
                            <b dir="auto">{to.name}</b> {(x.why || to.kind === 'job') && <span dir="auto">{x.why || to.role}</span>}
                          </button>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
            {onward.length > 0 && (
              <section>
                <h3>And on to projects</h3>
                <ul>
                  {onward.map((id) => (
                    <li key={id}>
                      <button type="button" onClick={(e) => onGo(part.id, id, e.detail === 0)}>
                        <b dir="auto">{model.byId[id].name}</b>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </aside>
  )
})
export default Card
