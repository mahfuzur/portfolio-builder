// What is read under a moon: one headed section per phase that has something in it.
import { paragraphs } from '../../lib/format'
import { FIRST, PHASES } from './model'
import s from './moon.module.css'

const Points = ({ items }) =>
  items?.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i} dir="auto">
          {t}
        </li>
      ))}
    </ul>
  )

const Text = ({ text }) =>
  paragraphs(text).map((t, i) => (
    <p key={i} dir="auto">
      {t}
    </p>
  ))

function Entry({ e }) {
  return (
    <li className={s.entry}>
      <div className={s.top}>
        <h3 dir="auto">{e.link ? <a href={e.link}>{e.title}</a> : e.title}</h3>
        {e.when && (
          <span className={s.when} dir="ltr">
            {e.when}
          </span>
        )}
      </div>
      {e.at && (
        <p className={s.at} dir="auto">
          {e.url ? <a href={e.url}>{e.at}</a> : e.at}
        </p>
      )}
      <Text text={e.text} />
      <Points items={e.points} />
      {e.tags?.length > 0 && (
        <p className={s.tags} dir="auto">
          {e.tags.join(', ')}
        </p>
      )}
    </li>
  )
}

function Entries({ entries, noun }) {
  const rest = entries.slice(FIRST)
  return (
    <>
      <ul className={s.entries}>
        {entries.slice(0, FIRST).map((e, i) => (
          <Entry key={i} e={e} />
        ))}
      </ul>
      {rest.length > 0 && (
        <details className={s.rest}>
          <summary>
            <span className={s.whenShut}>
              Show all {entries.length} {noun}
            </span>
            <span className={s.whenOpen}>Show the first {FIRST} only</span>
          </summary>
          <ul className={s.entries}>
            {rest.map((e, i) => (
              <Entry key={i} e={e} />
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

export default function Chapter({ c, i, on, head, onEnter, next, onNext }) {
  return (
    <section
      id={c.id}
      className={s.chapter}
      style={{ '--i': i }}
      data-chapter
      data-on={on || undefined}
      aria-labelledby={`${c.id}-title`}
      onFocus={on ? undefined : onEnter}
    >
      <h2 id={`${c.id}-title`} ref={head} tabIndex={-1}>
        <span className={s.phase}>{PHASES[i]}</span> <span className={s.part}>{c.part}</span>
      </h2>

      {c.about && (
        <div className={s.about}>
          {c.about.role && (
            <p className={s.role} dir="auto">
              {c.about.role}
            </p>
          )}
          {c.about.text.map((t, n) => (
            <p key={n} dir="auto">
              {t}
            </p>
          ))}
        </div>
      )}

      {c.entries && <Entries entries={c.entries} noun={c.noun} />}

      {c.skills && (
        <ul className={s.skills}>
          {c.skills.map((g, n) => (
            <li key={n}>
              <h3 dir="auto">{g.name}</h3>
              {g.keywords.length > 0 && <p dir="auto">{g.keywords.join(', ')}</p>}
            </li>
          ))}
        </ul>
      )}

      {c.more && (
        <ul className={s.entries}>
          {c.more.map((m, n) => (
            <Entry key={n} e={{ title: m.title, when: m.kind, text: m.text, link: m.link }} />
          ))}
        </ul>
      )}

      {c.next && (
        <div className={s.next}>
          <h3>What comes next</h3>
          <Text text={c.next} />
        </div>
      )}
      {c.links?.length > 0 && (
        <ul className={s.links}>
          {c.links.map((l, n) => (
            <li key={n}>
              <span className={s.label}>{l.label}</span>
              {l.href ? <a href={l.href}>{l.text}</a> : <span>{l.text}</span>}
            </li>
          ))}
        </ul>
      )}

      {next && (
        <button type="button" className={s.on} data-live-only onClick={onNext}>
          {next}
          <svg viewBox="0 0 20 10" width="20" height="10" aria-hidden="true">
            <path d="M0 5h18M14 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.3" />
          </svg>
        </button>
      )}
    </section>
  )
}
