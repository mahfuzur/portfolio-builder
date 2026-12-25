// Everything in the game as plain text: the "read" mode, the page without scripts, and what a screen reader gets.
import { period, plainUrl } from '../../lib/format'
import { degree, span } from './levels'
import s from './article.module.css'

const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i} dir="auto">
          {t}
        </li>
      ))}
    </ul>
  )

const Paras = ({ text }) =>
  text
    .split(/\n\s*\n/)
    .filter((t) => t.trim())
    .map((t, i) => (
      <p key={i} dir="auto">
        {t}
      </p>
    ))

export default function Article({ m, open, onBack }) {
  const { basics, work, projects, skills, education, interests, extras } = m.resume
  // while the game is on, the text is only there for screen readers, so its links stay out of the tab order
  const a = (href, text) => (
    <a href={href} tabIndex={open ? undefined : -1}>
      {text}
    </a>
  )
  const side = extras.sideProject
  const when = (x) => period(x.startDate, x.endDate)
  const own = m.shows('extras')
  const about = m.shows('about')
  return (
    <article className={s.article}>
      {open && onBack && (
        <div className={s.bar}>
          <button type="button" onClick={onBack} data-back="">
            Back to the game
          </button>
        </div>
      )}
      <header>
        <h1 dir="auto">{basics.name}</h1>
        {basics.label && (
          <p className={s.label} dir="auto">
            {basics.label}
          </p>
        )}
        {m.where && <p dir="auto">{m.where}</p>}
      </header>
      {about && basics.summary && (
        <section>
          <h2>About</h2>
          <Paras text={basics.summary} />
        </section>
      )}
      {m.shows('experience') && work.length > 0 && (
        <section>
          <h2>Experience</h2>
          {work.map((w, i) => (
            <div key={i} className={s.entry}>
              <h3 dir="auto">{w.position || w.name}</h3>
              {(w.position || when(w)) && (
                <p className={s.meta} dir="auto">
                  {w.position && (w.url ? a(w.url, w.name) : w.name)}
                  {w.position && when(w) && ', '}
                  {when(w)}
                </p>
              )}
              <Paras text={w.summary} />
              <Points items={w.highlights} />
            </div>
          ))}
        </section>
      )}
      {m.shows('projects') && projects.length > 0 && (
        <section>
          <h2>Projects</h2>
          {projects.map((p, i) => (
            <div key={i} className={s.entry}>
              <h3 dir="auto">{p.name}</h3>
              {span(p) && <p className={s.meta}>{span(p)}</p>}
              <Paras text={p.description} />
              <Points items={p.highlights} />
              {p.keywords.length > 0 && <p dir="auto">{p.keywords.join(', ')}</p>}
              {p.url && <p>{a(p.url, plainUrl(p.url))}</p>}
            </div>
          ))}
        </section>
      )}
      {m.shows('skills') && skills.length > 0 && (
        <section>
          <h2>Skills</h2>
          {skills.map((k, i) => (
            <p key={i} dir="auto">
              <b>{k.name}</b>
              {k.keywords.length > 0 && `: ${k.keywords.join(', ')}`}
            </p>
          ))}
        </section>
      )}
      {m.shows('education') && education.length > 0 && (
        <section>
          <h2>Education</h2>
          {education.map((e, i) => (
            <div key={i} className={s.entry}>
              <h3 dir="auto">{degree(e) || e.institution}</h3>
              {(degree(e) || span(e)) && (
                <p className={s.meta} dir="auto">
                  {degree(e) && (e.url ? a(e.url, e.institution) : e.institution)}
                  {degree(e) && span(e) && ', '}
                  {span(e)}
                </p>
              )}
            </div>
          ))}
        </section>
      )}
      {own &&
        [
          ['Why', extras.why],
          ['How', extras.how],
          ['Away from work', extras.outside],
          ['Next', extras.next],
        ].map(
          ([title, text]) =>
            text && (
              <section key={title}>
                <h2>{title}</h2>
                <Paras text={text} />
              </section>
            )
        )}
      {own && (side.name || side.description) && (
        <section>
          <h2>On the side</h2>
          {side.name && <h3 dir="auto">{side.name}</h3>}
          <Paras text={side.description} />
          {side.url && <p>{a(side.url, plainUrl(side.url))}</p>}
        </section>
      )}
      {own && interests.length > 0 && (
        <section>
          <h2>Interests</h2>
          <Points items={interests.map((i) => (i.keywords.length ? `${i.name}: ${i.keywords.join(', ')}` : i.name))} />
        </section>
      )}
      {m.links.length > 0 && (
        <section>
          <h2>Contact</h2>
          <ul className={s.links}>
            {m.links.map((l, i) => (
              <li key={i}>
                <span>{l.kind}</span> {a(l.href, l.text)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}
