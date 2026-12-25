import { useState } from 'react'
import { plainUrl } from '../../lib/format'
import { ground, Landscape } from './Landscape'
import { FIRST } from './model'
import Zoomer from './Zoomer'
import s from './phone.module.css'

const Title = ({ id, children }) => (
  <h2 id={`h-${id}`} className={s.title} data-head tabIndex={-1}>
    {children}
  </h2>
)
// dates read left to right in every script
const When = ({ children }) => <bdi dir="ltr">{children}</bdi>
const Words = ({ items }) => items.map((t, i) => <p key={i}>{t}</p>)
const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  )

// a notes app
export function About({ m }) {
  return (
    <div className={s.about}>
      <Title id="about">About</Title>
      <div className={s.note}>
        {m.note.lead.length > 0 && (
          <div className={s.lead}>
            <Words items={m.note.lead} />
          </div>
        )}
        {m.note.parts.map(([title, text]) => (
          <section key={title}>
            <h3>{title}</h3>
            <Words items={text} />
          </section>
        ))}
        {m.note.links.length > 0 && (
          <section>
            <h3>Where to find me</h3>
            <ul className={s.links}>
              {m.note.links.map((c, i) => (
                <li key={i}>
                  <a href={c.href}>
                    <b>{c.name}</b>
                    <span>{c.text}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}

function Story({ job }) {
  return (
    <article className={s.story}>
      <p className={s.big} aria-hidden="true">
        {job.big}
      </p>
      <h3 id={`h-${job.id}`} className={s.head} data-head tabIndex={-1}>
        {job.title}
      </h3>
      {job.at && <p className={s.at}>{job.url ? <a href={job.url}>{job.at}</a> : job.at}</p>}
      {!job.at && job.url && (
        <p className={s.at}>
          <a href={job.url}>{plainUrl(job.url)}</a>
        </p>
      )}
      {job.when && <p className={s.when}><When>{job.when}</When></p>}
      {job.summary && <p className={s.body}>{job.summary}</p>}
      <Points items={job.highlights} />
    </article>
  )
}

// a calendar in agenda view
export function Experience({ m, open, go, live }) {
  const now = m.jobs.filter((j) => j.now)
  const past = m.jobs.filter((j) => !j.now)
  const groups = now.length && past.length ? [['Now', now], ['Before', past]] : [['', m.jobs]]
  return (
    <Zoomer
      open={open}
      live={live}
      className={s.experience}
      screens={m.jobs.map((j) => ({ id: j.id, round: 0.22, node: <Story job={j} /> }))}
    >
      <Title id="experience">Experience</Title>
      <div className={s.agenda}>
        {groups.map(([title, jobs]) => (
          <section key={title}>
            {title && <h3>{title}</h3>}
            <ul>
              {jobs.map((j) => (
                <li key={j.id}>
                  <button type="button" data-goes={j.id} onClick={() => go(j.id)}>
                    <span className={s.day} data-anchor={j.id} />
                    <span className={s.entry}>
                      <b>{j.title}</b>
                      {j.at && <span>{j.at}</span>}
                      {j.when && <small><When>{j.when}</When></small>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Zoomer>
  )
}

function Shot({ p }) {
  return (
    <article className={s.shot}>
      <Landscape text={p.name} n={p.scheme} className={s.picture} />
      <div className={s.caption}>
        <h3 id={`h-${p.id}`} className={s.head} data-head tabIndex={-1}>
          {p.name}
        </h3>
        {(p.when || p.keywords.length > 0) && (
          <p className={s.when}>
            {p.when && <When>{p.when}</When>}
            {p.when && p.keywords.length > 0 && ' · '}
            {p.keywords.join(' · ')}
          </p>
        )}
        {p.description && <p className={s.body}>{p.description}</p>}
        <Points items={p.highlights} />
        {p.url && (
          <p className={s.see}>
            <a href={p.url}>{plainUrl(p.url)}</a>
          </p>
        )}
      </div>
    </article>
  )
}

// a gallery
export function Projects({ m, open, go, live }) {
  const [all, setAll] = useState(false)
  const shown = all ? m.shots : m.shots.slice(0, FIRST)
  const thumb = (p) => (
    <li key={p.id}>
      <button type="button" data-goes={p.id} onClick={() => go(p.id)}>
        <span className={s.thumb} data-anchor={p.id} />
        <span className={s.name}>{p.name}</span>
      </button>
    </li>
  )
  return (
    <Zoomer
      open={open}
      live={live}
      className={s.projects}
      screens={[...m.shots, m.side].filter(Boolean).map((p) => ({ id: p.id, round: 0.12, node: <Shot p={p} /> }))}
    >
      <Title id="projects">Projects</Title>
      <div className={s.gallery}>
        {shown.length > 0 && <ul data-few={shown.length < 5 ? '' : undefined}>{shown.map(thumb)}</ul>}
        {m.shots.length > FIRST && (
          <button type="button" className={s.all} aria-expanded={all} onClick={() => setAll(!all)}>
            {all ? `Show the first ${FIRST}` : `All ${m.shots.length} projects`}
          </button>
        )}
        {m.side && (
          <section>
            <h3>On the side</h3>
            <ul data-few="">{thumb(m.side)}</ul>
          </section>
        )}
      </div>
    </Zoomer>
  )
}

// a settings-style list
export function Skills({ m }) {
  return (
    <div className={s.skills}>
      <Title id="skills">Skills</Title>
      <div className={s.groups}>
        {m.skills.map((g, i) => (
          <section key={i}>
            <h3>{g.name}</h3>
            {g.keywords.length > 0 && (
              <ul>
                {g.keywords.map((k, n) => (
                  <li key={n}>{k}</li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  )
}

function Pass({ p, n }) {
  return (
    <article className={s.pass} data-tone={n % 4} data-long={p.title.length > 40 ? '' : undefined} style={{ '--ground': ground(n + 1) }}>
      <div className={s.face}>
        <h3 id={`h-${p.id}`} className={s.head} data-head tabIndex={-1}>
          {p.title}
        </h3>
        {p.from && <p className={s.at}>{p.from}</p>}
        {p.when && <p className={s.years}><When>{p.when}</When></p>}
        {p.url && (
          <p className={s.see}>
            <a href={p.url}>{plainUrl(p.url)}</a>
          </p>
        )}
      </div>
      <Landscape text={p.institution} n={n + 1} className={s.stub} />
    </article>
  )
}

// a wallet
export function Education({ m, open, go, live }) {
  return (
    <Zoomer
      open={open}
      live={live}
      className={s.education}
      screens={m.passes.map((p, i) => ({ id: p.id, round: 0.07, node: <Pass p={p} n={i} /> }))}
    >
      <Title id="education">Education</Title>
      <ul className={s.wallet}>
        {m.passes.map((p, i) => {
          const tilt = [-1.6, 1.4, -0.8, 1.9][i % 4]
          return (
            <li key={p.id}>
              <button type="button" data-goes={p.id} data-anchor={p.id} data-tilt={tilt} data-tone={i % 4} style={{ rotate: `${tilt}deg` }} onClick={() => go(p.id)}>
                <span className={s.sr}>{[p.title, p.from, p.when].filter(Boolean).join(', ')}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </Zoomer>
  )
}
