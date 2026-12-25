// The words: what one year's card says, and the same years written out as a list, newest first.
import { Fragment } from 'react'
import { plainUrl } from '../../lib/format'
import s from './tree-rings.module.css'

// One entry in full.
function Full({ e, H, chosen, tab }) {
  return (
    <article className={s.entry} data-entry={e.id} data-chosen={chosen || undefined}>
      <H dir="auto">{e.title}</H>
      {(e.sub || e.when) && (
        <p className={s.sub}>
          {e.sub && <span dir="auto">{e.sub}</span>}
          {e.when && <span className={s.when}>{e.when}</span>}
        </p>
      )}
      {e.text && <p dir="auto">{e.text}</p>}
      {e.points.length > 0 && (
        <ul className={s.points}>
          {e.points.map((t, i) => (
            <li key={i} dir="auto">
              {t}
            </li>
          ))}
        </ul>
      )}
      {e.keywords.length > 0 && (
        <p className={s.words} dir="auto">
          {e.keywords.join(', ')}
        </p>
      )}
      {e.url && (
        <p>
          <a href={e.url} tabIndex={tab}>
            {plainUrl(e.url)}
          </a>
        </p>
      )}
    </article>
  )
}

// One entry in a line, pointing to the year that tells the rest.
function Brief({ e, here, go, tab }) {
  const away = e.home !== here
  return (
    <p className={s.brief}>
      <span dir="auto">{[e.title, e.sub].filter(Boolean).join(', ')}</span>
      {away && go && (
        <button type="button" className={s.jump} onClick={() => go(e.home)}>
          More at {e.home}
        </button>
      )}
      {away && !go && (
        <a className={s.jump} href={`#ring-${e.home}`} tabIndex={tab}>
          More at {e.home}
        </a>
      )}
    </p>
  )
}

export function YearBody({ y, H, go, chosen, tab }) {
  const part = (label, list) =>
    list.length > 0 && (
      <section className={s.part}>
        <p className={s.what}>{label}</p>
        {list.map((e) => (e.home === y.year ? <Full key={e.id} e={e} H={H} chosen={chosen === e.id} tab={tab} /> : <Brief key={e.id} e={e} here={y.year} go={go} tab={tab} />))}
      </section>
    )
  const done = y.ended.filter((e) => e.kind === 'project')
  const over = y.ended.filter((e) => e.kind !== 'project')
  const quiet = !y.amount && !y.first.length && !y.last.length
  return (
    <>
      {part('Finished', done)}
      {part('Began and ended', y.both)}
      {part('Began', y.began)}
      {part('Ended', over)}
      {part('Going on', y.running)}
      {y.first.length > 0 && (
        <section className={s.part}>
          <p className={s.what}>Skills first named</p>
          <p dir="auto">{y.first.join(', ')}</p>
        </section>
      )}
      {y.last.length > 0 && (
        <section className={s.part}>
          <p className={s.what}>Skills last named</p>
          <p dir="auto">{y.last.join(', ')}</p>
        </section>
      )}
      {quiet && <p className={s.quiet}>Plain wood. Nothing in this résumé is dated {y.year}.</p>}
    </>
  )
}

export function BarkBody({ a, tab }) {
  return (
    <>
      {(a.label || a.where) && (
        <p className={s.sub}>
          {a.label && <span dir="auto">{a.label}</span>}
          {a.where && <span dir="auto">{a.where}</span>}
        </p>
      )}
      {a.summary.length > 0 && (
        <div className={s.lead}>
          {a.summary.map((t, i) => (
            <p key={i} dir="auto">
              {t}
            </p>
          ))}
        </div>
      )}
      {a.parts.map(([label, list]) => (
        <section className={s.part} key={label}>
          <p className={s.what}>{label}</p>
          {list.map((t, i) => (
            <p key={i} dir="auto">
              {t}
            </p>
          ))}
        </section>
      ))}
      {a.side && (
        <section className={s.part}>
          <p className={s.what}>On the side</p>
          <p dir="auto">
            {a.side.url ? (
              <a href={a.side.url} tabIndex={tab}>
                {a.side.name}
              </a>
            ) : (
              <b>{a.side.name}</b>
            )}
          </p>
          {a.side.description && <p dir="auto">{a.side.description}</p>}
        </section>
      )}
    </>
  )
}

export function LooseBody({ l, H, tab }) {
  const part = (label, list) =>
    list.length > 0 && (
      <section className={s.part}>
        <p className={s.what}>{label}</p>
        {list.map((e) => (
          <Full key={e.id} e={e} H={H} tab={tab} />
        ))}
      </section>
    )
  const one = l.count === 1
  const why = l.title === 'Undated' ? 'no year' : one ? 'a year that has not come yet' : 'no year, or one that has not come yet,'
  const groups = [...new Set(l.skills.map((k) => k.group))]
  return (
    <>
      <p className={s.note}>{`The résumé gives ${why} for ${one ? 'this, so it has' : 'these, so they have'} no ring.`}</p>
      {part('Work', l.jobs)}
      {part('Projects', l.projects)}
      {part('Study', l.studies)}
      {l.skills.length > 0 && (
        <section className={s.part}>
          <p className={s.what}>Skills</p>
          <dl className={s.skills}>
            {groups.map((g) => (
              <Fragment key={g}>
                {g && <dt dir="auto">{g}</dt>}
                <dd dir="auto">
                  {l.skills
                    .filter((k) => k.group === g)
                    .map((k) => k.name)
                    .join(', ')}
                </dd>
              </Fragment>
            ))}
          </dl>
        </section>
      )}
    </>
  )
}

export function Contact({ list, tab }) {
  return (
    <ul className={s.links}>
      {list.map(([k, text, href], i) => (
        <li key={i}>
          <a href={href} tabIndex={tab}>
            <span>{k}</span>
            <b dir="ltr">{text}</b>
          </a>
        </li>
      ))}
    </ul>
  )
}

// The whole count on paper. It is the page itself when scripts are off.
export function Count({ m, tab }) {
  return (
    <>
      {m.hasBark && (
        <section className={s.year} id="ring-bark">
          <h3>Bark</h3>
          <div>
            <BarkBody a={m.about} tab={tab} />
          </div>
        </section>
      )}
      {m.years.length > 0 && (
        <ol className={s.years} reversed>
          {[...m.years].reverse().map((y) => (
            <li className={s.year} key={y.year} id={`ring-${y.year}`}>
              <h3>{y.year}</h3>
              <div>
                <YearBody y={y} H="h4" tab={tab} />
              </div>
            </li>
          ))}
        </ol>
      )}
      {m.loose && (
        <section className={s.year} id="ring-none">
          <h3 className={s.small}>{m.loose.title}</h3>
          <div>
            <LooseBody l={m.loose} H="h4" tab={tab} />
          </div>
        </section>
      )}
      {m.contact.length > 0 && (
        <section className={s.year}>
          <h3 className={s.small}>Contact</h3>
          <div>
            <Contact list={m.contact} tab={tab} />
          </div>
        </section>
      )}
    </>
  )
}
