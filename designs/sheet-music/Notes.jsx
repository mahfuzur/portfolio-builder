// The programme notes: every movement as headed text, whole. The page being played is brought into view.
import { plainUrl } from '../../lib/format'
import { Address, Tempo } from './Score'
import s from './notes.module.css'

function Block({ b, on }) {
  const Title = b.lead ? 'p' : 'h3'
  return (
    <article className={s.block} data-block={b.id} data-on={on || undefined} data-lead={b.lead || undefined}>
      {(b.title || b.letter) && (
        <header data-lettered={b.letter ? true : undefined}>
          {b.letter && <span className={s.letter} aria-hidden="true">{b.letter}</span>}
          <Title className={s.name} dir="auto">
            {b.title}
          </Title>
          {[b.note, b.at, b.when].some(Boolean) && (
            <p className={s.when} dir="auto">
              {[b.note, b.at, b.when].filter(Boolean).join(', ')}
            </p>
          )}
        </header>
      )}
      {b.paras.map((p, i) => (
        <p key={i} dir="auto">
          {p}
        </p>
      ))}
      {b.points.length > 0 && (
        <ul>
          {b.points.map((p, i) => (
            <li key={i} dir="auto">
              {p}
            </li>
          ))}
        </ul>
      )}
      {b.groups && (
        <dl>
          {b.groups.map((g, i) => (
            <div key={i} dir="auto">
              <dt>{g.name}</dt>
              {g.keywords.length > 0 && <dd>{g.keywords.join(', ')}</dd>}
            </div>
          ))}
        </dl>
      )}
      {b.tags.length > 0 && (
        <p className={s.tags} dir="auto">
          {b.tags.join(', ')}
        </p>
      )}
      {b.url && (
        <p>
          <a href={b.url} dir="ltr">
            <Address text={plainUrl(b.url)} />
          </a>
        </p>
      )}
    </article>
  )
}

export function Notes({ score, active, onSeek }) {
  return (
    <>
      {score.parts.map((p, i) => {
        // a job whose heading says all there is needs no note below it
        const blocks = p.blocks.filter((b) => b.paras.length || b.points.length || b.groups || b.url || (b.title && !(p.kind === 'job' && !b.letter)))
        return (
        <section key={i} className={s.page} data-page={i} data-bare={blocks.length ? undefined : true}>
          <header className={s.head}>
            <h2>
              {p.numeral && <span className={s.numeral}>{p.numeral}</span>}
              <span dir="auto">{p.kind === 'intro' ? 'Introduction' : p.title}</span>
            </h2>
            {(p.sub || p.at) && p.kind !== 'prelude' && (
              <p className={s.at} dir="auto">
                {[p.sub, p.at].filter(Boolean).join(', ')}
              </p>
            )}
            {p.tempo[0] && (
              <p className={s.tempo}>
                <Tempo part={p} />
              </p>
            )}
            <button type="button" className={s.from} onClick={() => onSeek(p.start)}>
              From bar {p.start + 1}
            </button>
            {i === 0 && (
              <p className={s.remark}>
                Every word makes its own few notes: its length sets the rhythm, its letters choose the pitches. The key is {score.keyName}
                {score.named && ', which the name decides'}.
              </p>
            )}
          </header>
          <div className={s.blocks}>
            {blocks.map((b) => (
              <Block key={b.id} b={b} on={active.has(b.id)} />
            ))}
          </div>
        </section>
        )
      })}
      {score.end && (
        <section className={s.page} data-page="end">
          <header className={s.head}>
            <h2>Composer’s note</h2>
            {(score.end.where || score.end.date) && (
              <p className={s.at} dir="auto">
                {[score.end.where, score.end.date].filter(Boolean).join(', ')}
              </p>
            )}
          </header>
          {score.end.links.length > 0 && (
            <ul className={s.links}>
              {score.end.links.map((l, i) => (
                <li key={i}>
                  <span>{l.label}</span>
                  <a href={l.href} dir="ltr">
                    <Address text={l.text} />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  )
}
