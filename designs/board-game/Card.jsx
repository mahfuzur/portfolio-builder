// What a square says: on its card, in the list of squares, and on the plain page without scripts.
import { plainUrl } from '../../lib/format'
import { KindIcon, Star, ToolIcon } from './art'
import s from './card.module.css'

export const KINDS = {
  study: { one: 'Study', many: 'Study', ink: 'mustard' },
  job: { one: 'Job', many: 'Jobs', ink: 'teal' },
  project: { one: 'Project', many: 'Projects', ink: 'coral' },
}
export const inkOf = (q) => ({ star: q.ink, start: 'mustard', home: 'coral', chance: 'navy' }[q.type] || q.ink)

export function squareLabel(q, total) {
  const at = `Square ${q.i + 1} of ${total}`
  if (q.type === 'star') return `${at}, ${KINDS[q.kind].one.toLowerCase()}${q.entries.length === 1 && q.entries[0].side ? ' on the side' : ''}: ${[q.title, q.entries.length === 1 && q.entries[0].sub].filter(Boolean).join(', ')}`
  if (q.type === 'chance') return `${at}, chance card`
  if (q.type === 'plain') return `${at}, plain`
  return `${at}, ${q.title}`
}

const Text = ({ list }) => list?.map((p, i) => <p key={i}>{p}</p>)

export const Tools = ({ tools, areas }) => (
  <ul className={s.tools}>
    {tools.map((t) => (
      <li key={t.id}>
        <ToolIcon area={t.area} />
        <span>
          {t.name}
          <span className={s.sr}>{areas[t.area].name !== t.name && `, ${areas[t.area].name}`}</span>
        </span>
      </li>
    ))}
  </ul>
)

function Entry({ e, H }) {
  return (
    <section className={s.entry} dir="auto">
      <H>{e.title}</H>
      {(e.sub || e.when) && (
        <p className={s.sub}>
          {e.sub && <span>{e.sub}</span>}
          {e.when && <span className={s.when}>{e.when}</span>}
        </p>
      )}
      <Text list={e.text} />
      {e.points?.length > 0 && (
        <ul className={s.points}>
          {e.points.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      )}
      {e.tags?.length > 0 && <p className={s.tags}>{e.tags.join(' · ')}</p>}
      {e.url && (
        <p>
          <a className={s.link} href={e.url}>
            {plainUrl(e.url)}
          </a>
        </p>
      )}
    </section>
  )
}

// The words of one square. `chance` is the card of the deck to show on a question mark.
export function SquareText({ q, model, chance, H = 'h2' }) {
  const Sub = H === 'h2' ? 'h3' : 'h4'
  if (q.type === 'star')
    return (
      <>
        {q.entries.map((e, i) => (
          <Entry key={i} e={e} H={H} />
        ))}
        {q.tools?.length > 0 && (
          <div className={s.pickup}>
            <Sub>Tools for the tray</Sub>
            <Tools tools={q.tools} areas={model.areas} />
          </div>
        )}
      </>
    )
  if (q.type === 'start')
    return (
      <section className={s.entry} dir="auto">
        <H>{model.name}</H>
        {(q.label || q.where) && (
          <p className={s.sub}>
            {q.label && <span>{q.label}</span>}
            {q.where && <span className={s.when}>{q.where}</span>}
          </p>
        )}
        <Text list={q.about} />
        {q.how.length > 0 && <Sub>How I work</Sub>}
        <Text list={q.how} />
        {q.tools?.length > 0 && (
          <div className={s.pickup}>
            <Sub>Tools for the tray</Sub>
            <Tools tools={q.tools} areas={model.areas} />
          </div>
        )}
      </section>
    )
  if (q.type === 'home')
    return (
      <section className={s.entry} dir="auto">
        <H>{q.links.length ? 'Home. Come and say hello.' : 'Home. That was the whole board.'}</H>
        {q.links.length > 0 && (
          <ul className={s.links}>
            {q.links.map((l, i) => (
              <li key={i}>
                <a href={l.href}>
                  <b>{l.label}</b>
                  <span>{l.text}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
        {q.next.length > 0 && <Sub>What I want next</Sub>}
        <Text list={q.next} />
      </section>
    )
  if (q.type === 'chance' && chance)
    return (
      <section className={s.entry} dir="auto">
        <H>{chance.title || 'Away from work'}</H>
        {chance.text && <p className={chance.title ? undefined : s.big}>{chance.text}</p>}
      </section>
    )
  return null
}

export function Card({ q, model, chance, onAnother, onOpen, onClose, kept, stopped, refHead, sheet }) {
  const { squares } = model
  const read = (dir) => {
    for (let i = q.i + dir; i >= 0 && i < squares.length; i += dir) if (squares[i].type !== 'plain') return squares[i]
    return null
  }
  const [prev, next] = [read(-1), read(1)]
  const kind = q.type === 'star' ? KINDS[q.kind].one : { start: 'Start', home: 'Home', chance: 'Chance card', plain: 'Plain square' }[q.type]
  const side = q.type === 'star' && q.entries.length === 1 && q.entries[0].side
  return (
    <section className={`${s.card} ${sheet ? s.sheet : ''}`} data-ink={inkOf(q)} aria-label={squareLabel(q, squares.length)}>
      <header className={s.head}>
        {q.type !== 'plain' && q.type !== 'chance' && (
          <span className={s.stars} aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} />
            ))}
          </span>
        )}
        <span className={s.kind} ref={refHead} tabIndex={-1}>
          {q.type === 'chance' ? <b aria-hidden="true">?</b> : q.type !== 'plain' && <KindIcon kind={q.kind || q.type} />}
          {side ? 'Project on the side' : kind}
        </span>
        <button type="button" className={s.close} onClick={onClose} aria-label="Close card">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </header>
      <div className={s.body} tabIndex={0} role="group" aria-label="Card text">
        {stopped && (
          <p className={s.stopped}>
            <span className={s.pips} aria-hidden="true">
              {Array.from({ length: kept }, (_, i) => (
                <i key={i} />
              ))}
            </span>
            <span dir="ltr">
              Starred squares always stop you.{' '}
              <span className={s.keep}>
                {kept} {kept === 1 ? 'step' : 'steps'} kept.
              </span>
            </span>
          </p>
        )}
        {q.type === 'plain' ? (
          <div className={s.entry}>
            <h2>Just a step on the way</h2>
            <ul className={s.links}>
              {[prev, next].filter(Boolean).map((x, i) => (
                <li key={i}>
                  <button type="button" onClick={() => onOpen(x.i)}>
                    <b>{x === prev ? 'Behind' : 'Ahead'}</b>
                    <span>{x.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <SquareText q={q} model={model} chance={chance} />
        )}
      </div>
      <footer className={s.foot}>
        {q.type === 'chance' && model.deck.length > 1 ? (
          <button type="button" onClick={onAnother}>
            Turn up another
          </button>
        ) : (
          <>
            <button type="button" onClick={() => prev && onOpen(prev.i)} disabled={!prev}>
              Back a card
            </button>
            <button type="button" onClick={() => next && onOpen(next.i)} disabled={!next}>
              Next card
            </button>
          </>
        )}
      </footer>
    </section>
  )
}

// Without scripts, and until they run: the squares as an ordered list under the title.
export function PlainPage({ model }) {
  const read = model.squares.filter((q) => q.type === 'star' || q.type === 'start' || q.type === 'home')
  return (
    <main className={s.plain}>
      <h1>{model.name}</h1>
      {model.line && <p className={s.lead}>{model.line}</p>}
      <ol>
        {read.map((q) => (
          <li key={q.i} data-ink={inkOf(q)}>
            <span className={s.kind}>
              <KindIcon kind={q.kind || q.type} />
              {q.type === 'star' ? KINDS[q.kind].one : q.title}
            </span>
            <SquareText q={q} model={model} H="h2" />
          </li>
        ))}
      </ol>
      {model.deck.length > 0 && (
        <>
          <h2>Chance cards</h2>
          <ul>
            {model.deck.map((c, i) => (
              <li key={i} data-ink="navy">
                <SquareText q={{ type: 'chance' }} model={model} chance={c} H="h3" />
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}
