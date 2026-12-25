// The page without scripts: every text of the comb as plain lists on wax.
import { CardText } from './Card'
import s from './honeycomb.module.css'

const Part = ({ title, items }) =>
  items.length > 0 && (
    <section>
      <h2>{title}</h2>
      <ul className={s.plainList}>
        {items.map((c) => (
          <li key={c.id}>
            <CardText c={{ ...c, kicker: c.kicker === title ? '' : c.kicker }} />
          </li>
        ))}
      </ul>
    </section>
  )

export default function Plain({ m }) {
  return (
    <div className={s.plain}>
      <h1>{m.name}</h1>
      {(m.role || m.where) && <p className={s.plainRole}>{[m.role, m.where].filter(Boolean).join(' · ')}</p>}
      {[m.line, ...m.rest].filter(Boolean).map((t, i) => (
        <p key={i}>{t}</p>
      ))}
      <Part title={m.captions.about} items={m.notes} />
      <Part title={m.captions.experience} items={m.jobs} />
      <Part title={m.captions.projects} items={m.projects} />
      {m.skillGroups.length > 0 && (
        <section>
          <h2>{m.captions.skills}</h2>
          <ul className={s.plainList}>
            {m.skillGroups.map((g) => (
              <li key={g.id}>
                {g.name && <h3 className={s.title}>{g.name}</h3>}
                <p>{g.items.map((k) => k.text).join(' · ')}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Part title={m.captions.education} items={m.schools} />
      {m.links.length > 0 && (
        <section>
          <h2>{m.captions.contact}</h2>
          <ul className={s.plainList}>
            {m.links.map((c) => (
              <li key={c.id}>
                {c.name}:{' '}
                <a className={s.out} href={c.href}>
                  {c.detail}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
