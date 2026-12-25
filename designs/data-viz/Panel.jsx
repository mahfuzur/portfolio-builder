import { memo } from 'react'
import { plainUrl } from '../../lib/format'
import { hatched, hue } from './Chart'
import s from './dataviz.module.css'

const KIND = { job: 'Job', study: 'Study', project: 'Project', skill: 'Skill area' }

const Swatch = ({ of }) => <i className={s.swatch} data-kind={of.kind} data-hatched={of.kind === 'skill' && hatched(of) ? '' : undefined} style={of.kind === 'skill' ? { '--hue': `var(--${hue(of)})` } : undefined} />

const Ties = ({ title, list, go }) =>
  list?.length > 0 && (
    <section className={s.ties}>
      <h3>{title}</h3>
      <ul>
        {list.map((x) => (
          <li key={x.id}>
            <button type="button" onClick={() => go(x.id)}>
              <Swatch of={x} />
              <span dir="auto">{x.kind === 'job' && x.org ? `${x.title}, ${x.org}` : x.title}</span>
              {x.years && <em dir="ltr">{x.years}</em>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )

export const Reading = memo(function Reading({ x, go, heading }) {
  return (
    <article className={s.reading}>
      <header>
        <p className={s.kicker}>
          <Swatch of={x} />
          {[KIND[x.kind], x.years, x.lasted].filter(Boolean).join(' · ')}
        </p>
        <h2 ref={heading} tabIndex={-1} dir="auto">
          {x.title}
        </h2>
        {x.org && (
          <p className={s.org} dir="auto">
            {x.url ? <a href={x.url}>{x.org}</a> : x.org}
          </p>
        )}
      </header>
      {x.text && <p dir="auto">{x.text}</p>}
      {x.points?.length > 0 && (
        <ul className={s.points}>
          {x.points.map((p, i) => (
            <li key={i} dir="auto">
              {p}
            </li>
          ))}
        </ul>
      )}
      {x.keywords?.length > 0 && <p dir="auto">{x.keywords.join(', ')}</p>}
      {x.tags?.length > 0 && (
        <p className={s.tags} dir="auto">
          {x.tags.join(', ')}
        </p>
      )}
      {x.url && !x.org && (
        <p>
          <a href={x.url}>{plainUrl(x.url)}</a>
        </p>
      )}
      {x.kind === 'skill' ? (
        <>
          <Ties title="Jobs that name it" list={x.uses.filter((u) => u.kind === 'job')} go={go} />
          <Ties title="Projects that name it" list={x.uses.filter((u) => u.kind === 'project')} go={go} />
          {!x.uses.length && <p className={s.quiet}>No job or project names it, so its line is dotted and has no years.</p>}
        </>
      ) : (
        <>
          <Ties title="During" list={x.jobs} go={go} />
          <Ties title={x.projects?.length === 1 ? 'Project from these years' : 'Projects from these years'} list={x.projects} go={go} />
          <Ties title="Skill areas it names" list={x.skills} go={go} />
        </>
      )}
    </article>
  )
})

export const HowToRead = ({ m, className }) => {
  if (!m.marks.length) return null
  const jobs = m.inner.filter((x) => x.kind === 'job')
  const lines = [
    m.dated && 'Read clockwise from the top.',
    jobs.length === 1 && !jobs[0].span ? 'The solid arc is a job, given without dates.' : jobs.length > 0 && 'Solid arcs are jobs, as long as they lasted.',
    m.inner.length > jobs.length && 'Hatched arcs are study.',
    m.dots.length > 0 && 'Dots are projects.',
    m.lanes.length > 0 && 'Outer arcs are skill areas, in the years that jobs and projects name them.',
  ].filter(Boolean)
  return (
    <p className={`${s.key} ${className || ''}`}>
      {lines.join(' ')} <span className={s.point}>Point at a mark to open it.</span>
      <span className={s.tap}>Tap a mark to open it.</span>
    </p>
  )
}

export const About = memo(function About({ m, table, go }) {
  const alone = !m.about.length && !m.label && !m.where && m.inner.find((x) => x.kind === 'job') // nothing to say but a job
  return (
    <div className={s.about}>
      {m.about.length + m.contact.length + (m.label || m.where ? 1 : 0) > 0 && (
        <div className={s.account}>
          {m.label && <h2 dir="auto">{m.label}</h2>}
          {m.where && <p className={s.where}>{m.where}</p>}
          {m.about.map((part) => (
            <section key={part.key}>
              {part.title && <h3>{part.title}</h3>}
              {part.lead && <p dir="auto">{part.url ? <a href={part.url}>{part.lead}</a> : part.lead}</p>}
              {part.text.map((t, i) => (
                <p key={i} dir="auto">
                  {t}
                </p>
              ))}
            </section>
          ))}
          {m.contact.length > 0 && (
            <section>
              <h3>Contact</h3>
              <ul className={s.contact}>
                {m.contact.map((c, i) => (
                  <li key={i}>
                    <span>{c.label}</span> <a href={c.href}>{c.text}</a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
      {alone && <Reading x={alone} go={go} />}
      <div className={s.index}>
        <Ties title="Skill areas" list={m.lanes} go={go} />
      </div>
      <HowToRead m={m} className={s.keyInside} />
      {m.marks.length > 0 && (
        <details className={s.table} ref={table} open>
          <summary>The chart as a table</summary>
          <table>
            <thead>
              <tr>
                <th scope="col">Years</th>
                <th scope="col">What it was</th>
              </tr>
            </thead>
            <tbody>
              {m.marks.map((x) => (
                <tr key={x.id}>
                  <th scope="row" dir="ltr">{x.years || 'no dates'}</th>
                  <td dir="auto">
                    <strong>{x.title}</strong>
                    {x.org && `, ${x.org}`}
                    <small>
                      {[
                        KIND[x.kind],
                        x.keywords?.join(', '),
                        x.skills?.length > 0 && `skills: ${x.skills.map((k) => k.title).join(', ')}`,
                        x.jobs?.length > 0 && `during: ${x.jobs.map((k) => k.title).join(', ')}`,
                      ]
                        .filter(Boolean)
                        .join('; ')}
                    </small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </div>
  )
})
