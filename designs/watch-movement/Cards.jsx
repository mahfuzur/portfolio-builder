// The notes beside the watch: one card for each part of the résumé, all of them real text in the page.
import { useId } from 'react'
import { FINGERS, TITLES } from './model'
import s from './page.module.css'

const PARTS = {
  about: ['The balance wheel', 'The steady beat of the piece.'],
  experience: ['The calendar ring', 'One engraved sector for each job, as wide as the years it lasted.'],
  projects: ['The chronograph wheel', 'One tooth for each project.'],
  skills: ['The jewels', 'One ruby for each skill, set in a bridge for each group.'],
  education: ['The mainspring barrel', 'One blued screw for each course.'],
  contact: ['The crown', 'The part a finger turns.'],
}

const Words = ({ text }) =>
  text.map((t, i) => (
    <p key={i} dir="auto">
      {t}
    </p>
  ))

function Item({ item, chosen, choose, live }) {
  const id = useId()
  const more = item.text.length + item.points.length > 0 || item.url || item.tags?.length > 0
  return (
    <li className={s.item} data-chosen={chosen || undefined}>
      <h3>
        <button type="button" onClick={choose} aria-expanded={more ? chosen || !live : undefined} aria-controls={more ? id : undefined} aria-pressed={more ? undefined : chosen}>
          <span className={s.title} dir="auto">
            {item.title}
          </span>
          {item.when && <span className={s.when} dir="ltr">{item.when}</span>}
          {item.sub && (
            <span className={s.sub} dir="auto">
              {item.sub}
            </span>
          )}
        </button>
      </h3>
      {more && (
        <div id={id} className={s.more}>
          <Words text={item.text} />
          {item.points.length > 0 && (
            <ul className={s.points}>
              {item.points.map((t, i) => (
                <li key={i}>
                  <span dir="auto">{t}</span>
                </li>
              ))}
            </ul>
          )}
          {item.tags?.length > 0 && (
            <p className={s.tags} dir="auto">
              {item.tags.join(', ')}
            </p>
          )}
          {item.url && (
            <p>
              <a className={s.link} href={item.url}>
                {item.link}
              </a>
            </p>
          )}
        </div>
      )}
    </li>
  )
}

const List = ({ items, link, ...rest }) => (
  <ol className={s.items}>
    {items.map((it, i) => (
      <Item key={i} item={{ ...it, link: link(it) }} chosen={i === rest.chosen} choose={() => rest.choose(i)} live={rest.live} />
    ))}
  </ol>
)

function About({ m }) {
  return (
    <>
      {m.summary.length > 0 && (
        <div className={s.lead}>
          <Words text={m.summary} />
        </div>
      )}
      {m.notes.map(([k, text]) => (
        <div key={k} className={s.note}>
          <h3>{k}</h3>
          <Words text={text} />
        </div>
      ))}
      {m.side.name && (
        <div className={s.note}>
          <h3>Side project</h3>
          <p dir="auto">
            {m.side.url ? (
              <a className={s.link} href={m.side.url}>
                {m.side.name}
              </a>
            ) : (
              <b>{m.side.name}</b>
            )}
          </p>
          {m.side.description && <p dir="auto">{m.side.description}</p>}
        </div>
      )}
    </>
  )
}

function Skills({ m, chosen, choose, light }) {
  return (
    <ol className={s.items}>
      {m.groups.map((g, i) => (
        <li key={i} className={s.item} data-chosen={(i === chosen && i < FINGERS) || undefined}>
          <h3>
            {i < FINGERS ? (
              <button type="button" aria-pressed={i === chosen} onClick={() => choose(i)}>
                <span className={s.title} dir="auto">
                  {g.name}
                </span>
              </button>
            ) : (
              <span className={s.title} dir="auto">
                {g.name}
              </span>
            )}
          </h3>
          {!g.bare && (
            <ul className={s.stones}>
              {g.list.map((t, n) => (
                <li key={n} data-set={n < g.set || undefined} onPointerEnter={() => n < g.set && light(`${i}:${n}`)} onPointerLeave={() => light('')}>
                  <span dir="auto">{t}</span>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  )
}

export default function Card({ part, m, chosen, choose, light, live, showName }) {
  const [works, whole] = PARTS[part]
  // widths mean years only when the résumé gives any
  const says = part === 'experience' && !m.jobs.some((j) => j.from) ? 'One engraved sector for each job.' : whole
  return (
    <>
      <header className={s.head}>
        {part === 'about' ? (
          <>
            {showName && <h1 dir="auto">{m.name}</h1>}
            {(m.role || m.where) && (
              <p className={s.role}>
                {m.role && <span dir="auto">{m.role}</span>}
                {m.where && <span dir="auto">{m.where}</span>}
              </p>
            )}
            <h2 className={s.sr}>{TITLES.about}</h2>
          </>
        ) : (
          <h2>{TITLES[part]}</h2>
        )}
        <p className={s.works}>
          <span dir="ltr">
            <b>{works}.</b> {says}
          </span>
        </p>
      </header>
      <div className={s.body}>
        {part === 'about' && <About m={m} />}
        {part === 'experience' && <List items={m.jobs} link={(j) => `About ${j.title}`} chosen={chosen} choose={choose} live={live} />}
        {part === 'projects' && <List items={m.projects} link={(p) => `See ${p.title}`} chosen={chosen} choose={choose} live={live} />}
        {part === 'skills' && <Skills m={m} chosen={chosen} choose={choose} light={light} />}
        {part === 'education' && <List items={m.courses} link={(c) => `See ${c.sub || c.title}`} chosen={chosen} choose={choose} live={live} />}
        {part === 'contact' && (
          <ul className={s.links}>
            {m.contact.map((c, i) => (
              <li key={i}>
                <a href={c.href}>
                  <span className={s.kind}>{c.kind}</span>
                  <span className={s.address}>{c.text}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
