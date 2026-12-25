// The same town as plain text: what is shown without scripts, on paper, and behind "Read as a list".
import { period, place, plainUrl } from '../../lib/format'
import { about, contacts, degree } from './model'
import s from './night-skyline.module.css'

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
const Entry = ({ id, title, sub, when, text, points = [], words = [], url }) => (
  <article id={id && `${id}-text`}>
    <h3 dir="auto">{title}</h3>
    {(sub || when) && (
      <p className={s.sub}>
        {sub && <span dir="auto">{sub}</span>}
        {sub && when && ', '}
        {when && <span className={s.dates} dir="ltr">{when}</span>}
      </p>
    )}
    {text && <p dir="auto">{text}</p>}
    <Points items={points} />
    {words.length > 0 && <p className={s.sub}>{words.join(' · ')}</p>}
    {url && (
      <p>
        <a href={url}>{plainUrl(url)}</a>
      </p>
    )}
  </article>
)

export default function Reading({ resume, on, ids, onBack, headRef }) {
  const { basics, extras } = resume
  const words = on('about') ? about(resume) : []
  const links = on('contact') ? contacts(basics) : []
  const side = extras.sideProject
  const parts = [
    words.length > 0 && [
      'About',
      <article key="a" id={`${ids.house}-text`}>
        {words.map((p, i) => (
          <div key={i}>
            {p.label && <h3>{p.label}</h3>}
            {p.text.map((t, k) => (
              <p key={k} dir="auto">
                {t}
              </p>
            ))}
          </div>
        ))}
      </article>,
    ],
    on('experience') && resume.work.length > 0 && ['Work', resume.work.map((j, i) => <Entry key={i} id={ids.tower[i]} title={j.name} sub={j.position} when={period(j.startDate, j.endDate)} text={j.summary} points={j.highlights} url={j.url} />)],
    on('projects') && resume.projects.length > 0 && ['Projects', resume.projects.map((p, i) => <Entry key={i} id={ids.project[i]} title={p.name} when={period(p.startDate, p.endDate)} text={p.description} points={p.highlights} words={p.keywords} url={p.url} />)],
    on('side') && side.name && ['Side project', <Entry key="s" id={ids.side} title={side.name} text={side.description} url={side.url} />],
    on('skills') && resume.skills.length > 0 && ['Skills', resume.skills.map((g, i) => <Entry key={i} title={g.name} text={g.keywords.join(', ')} />)],
    on('education') && resume.education.length > 0 && ['Education', resume.education.map((e, i) => <Entry key={i} id={ids.school[i]} title={e.institution} sub={degree(e)} when={period(e.startDate, e.endDate)} url={e.url} />)],
    links.length > 0 && [
      'Contact',
      <article key="c" id={`${ids.light}-text`}>
        <ul className={s.links}>
          {links.map((l, i) => (
            <li key={i}>
              <span className={s.sub}>{l.label}</span> <a href={l.href}>{l.text}</a>
            </li>
          ))}
        </ul>
      </article>,
    ],
  ].filter(Boolean)
  return (
    <>
      <div className={s.listHead}>
        <h2 ref={headRef} tabIndex={-1} dir="auto">
          {basics.name}
        </h2>
        <p>{[basics.label, place(basics.location)].filter(Boolean).join(' · ')}</p>
        {onBack && (
          <button type="button" className={s.button} onClick={onBack}>
            Back to the town
          </button>
        )}
      </div>
      {parts.map(([title, body]) => (
        <section key={title} className={s.part}>
          <h2>{title}</h2>
          <div>{body}</div>
        </section>
      ))}
    </>
  )
}
