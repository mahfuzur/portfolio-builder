// What opens in place: a poster off the wall, the lobby card, the programme, the tickets, the side passage.
import Poster from './Poster'
import { plainUrl } from '../../lib/format'
import s from './panels.module.css'

const Text = ({ list }) => list.map((p, i) => <p key={i}>{p}</p>)

export function PosterPanel({ film, count, place, go, poster }) {
  const jobs = film.kind === 'work'
  return (
    <div className={s.feature}>
      <div className={s.bill} ref={poster}>
        <Poster film={film} full uid="full" />
      </div>
      <article className={s.sheet} key={film.id}>
        <p className={s.kicker}>{jobs ? 'Experience' : 'Project'}</p>
        <h2 className={s.title} dir="auto" id="feature-title">
          {film.title}
        </h2>
        {(film.studio && jobs) || film.when ? (
          <p className={s.by}>
            {jobs && film.studio && <b dir="auto">{film.studio}</b>}
            {film.when && <span dir="ltr">{film.when}</span>}
          </p>
        ) : null}
        <div className={s.words} dir="auto">
          <Text list={film.text} />
          {film.points.length > 0 && (
            <ul>
              {film.points.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          )}
        </div>
        {film.keywords.length > 0 && <p className={s.tags}>{film.keywords.join(' · ')}</p>}
        {film.url && (
          <a className={s.link} href={film.url}>
            {plainUrl(film.url)}
          </a>
        )}
        {count > 1 && (
          <p className={s.flip}>
            <button type="button" onClick={() => go(-1)} aria-label="Poster before this one">
              <Arrow back />
            </button>
            <span>
              {place + 1} of {count}
            </span>
            <button type="button" onClick={() => go(1)} aria-label="Next poster">
              <Arrow />
            </button>
          </p>
        )}
      </article>
    </div>
  )
}

export const Arrow = ({ back }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className={back ? s.back : s.on}>
    <path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.4" />
  </svg>
)

export function Listing({ films, open }) {
  const groups = [
    ['Experience', films.filter((f) => f.kind === 'work')],
    ['Projects', films.filter((f) => f.kind === 'project')],
  ].filter(([, l]) => l.length)
  return (
    <div className={s.listing}>
      {groups.map(([name, list]) => (
        <section key={name}>
          <h4>{name}</h4>
          <ul>
            {list.map((f) => (
              <li key={f.id}>
                <button type="button" data-film={f.id} onClick={(e) => open(f.id, e.currentTarget)}>
                  <b dir="auto">{f.title}</b>
                  <span>
                    {f.kind === 'work' && f.studio && <bdi>{f.studio}</bdi>}
                    {f.kind === 'work' && f.studio && f.when && ', '}
                    {f.when && <bdi>{f.when}</bdi>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

export function LobbyPanel({ m, open, listing }) {
  const { about, why, how, outside, next, side } = m.lobby
  const more = [
    ['Why', why],
    ['How', how],
    ['After hours', outside],
    ['Coming next', next],
  ].filter(([, l]) => l.length)
  return (
    <div className={s.card}>
      <div className={s.cardIn}>
        <h2 className={s.title} dir="auto">
          {m.name}
        </h2>
        {m.strip.length > 0 && <p className={s.by}>{m.strip.map((t, i) => (i ? <span key={i} dir="auto">{t}</span> : <b key={i} dir="auto">{t}</b>))}</p>}
        {about.length > 0 && (
          <div className={s.lead} dir="auto">
            <Text list={about} />
          </div>
        )}
        {(more.length > 0 || side) && (
          <div className={s.columns}>
            {more.map(([name, list]) => (
              <section key={name}>
                <h3>{name}</h3>
                <div dir="auto">
                  <Text list={list} />
                </div>
              </section>
            ))}
            {side && (
              <section>
                <h3>On the side</h3>
                <div dir="auto">
                  {side.name && <p className={s.strong}>{side.name}</p>}
                  {side.description && <p>{side.description}</p>}
                </div>
                {side.url && (
                  <a className={s.link} href={side.url}>
                    {plainUrl(side.url)}
                  </a>
                )}
              </section>
            )}
          </div>
        )}
        {m.school.length > 2 && (
          <section className={s.school}>
            <h3>Education</h3>
            <ul>
              {m.school.map((e, i) => (
                <li key={i}>
                  <b dir="auto">{e.name}</b>
                  <span>{[e.what, e.when].filter(Boolean).join(', ')}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {m.rest.length > 0 && (
          <section className={s.full} ref={listing} tabIndex={-1}>
            <h3>Full programme</h3>
            <Listing films={m.features} open={open} />
          </section>
        )}
      </div>
    </div>
  )
}

export function ProgrammePanel({ m }) {
  return (
    <div className={s.brass}>
      <div className={s.brassIn}>
        <h2 className={s.title}>Skills</h2>
        <dl>
          {m.skills.map((k, i) => (
            <div key={i}>
              {k.name && <dt dir="auto">{k.name}</dt>}
              {k.keywords.map((w, j) => (
                <dd key={j} dir="auto">
                  {w}
                </dd>
              ))}
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}

export function TicketsPanel({ m }) {
  return (
    <div className={s.counter}>
      <h2 className={s.title}>Get in touch</h2>
      <ul className={s.tickets}>
        {m.contact.map((c, i) => (
          <li key={i}>
            <a href={c.href} className={s.ticket}>
              <span className={s.stub} aria-hidden="true">
                <i>ADMIT ONE</i>
              </span>
              <span className={s.print}>
                <b dir="auto">{c.kind}</b>
                <span dir="ltr">{c.text}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function PassagePanel({ m, cases, programme }) {
  return (
    <div className={s.passage}>
      <h2 className={s.neon}>Side passage</h2>
      <div className={s.row}>{cases}</div>
      {m.rest.length > 0 && (
        <button type="button" className={s.arrowSign} onClick={programme}>
          {m.rest.length} more on the full programme <Arrow />
        </button>
      )}
    </div>
  )
}
