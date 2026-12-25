import { host, period, year } from '../../lib/format'
import s from './story.module.css'

const Facts = ({ rows }) => {
  const list = rows.filter(([, v]) => v)
  return (
    list.length > 0 && (
      <dl className={s.facts}>
        {list.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd dir="auto">{v}</dd>
          </div>
        ))}
      </dl>
    )
  )
}
const Inside = ({ items, H }) =>
  items.length > 0 && (
    <>
      <H className={s.small}>Inside</H>
      <ul className={s.inside}>
        {items.map((t, i) => (
          <li key={i} dir="auto">{t}</li>
        ))}
      </ul>
    </>
  )
const Contains = ({ word, items }) =>
  items.length > 0 && (
    <p className={s.contains} dir="auto">
      <b>{word}:</b> {items.join(', ')}.
    </p>
  )
const See = ({ url }) =>
  url && (
    <p>
      <a className={s.link} href={url}>
        See it at {host(url)}
      </a>
    </p>
  )

// What is printed on the back of one pack. H is the heading level for its small headings.
export function Story({ item, H = 'h3', T = 'h3' }) {
  const e = item.entry
  if (item.rest)
    return (
      <ul className={s.rest}>
        {item.rest.map((x) => (
          <li key={x.id}>
            <T dir="auto">{x.title}</T>
            <Story item={x} H="h4" />
          </li>
        ))}
      </ul>
    )
  if (item.kind === 'about')
    return (
      <div className={s.story}>
        <Facts rows={[['Role', e.label], ['Place', e.where]]} />
        {e.text.map((p, i) => (
          <p key={i} dir="auto" className={i ? undefined : s.lead}>{p}</p>
        ))}
        {e.parts.map(([k, t]) => (
          <section key={k}>
            <H className={s.small}>{k}</H>
            <p dir="auto">{t}</p>
          </section>
        ))}
        {e.side && (
          <section>
            <H className={s.small}>On the side</H>
            <p dir="auto">
              <b>{e.side.name}</b>
              {e.side.description && <>. {e.side.description}</>}
            </p>
            <See url={e.side.url} />
          </section>
        )}
      </div>
    )
  if (item.kind === 'work')
    return (
      <div className={s.story}>
        <Facts rows={[['Role', e.position], ['Years', period(e.startDate, e.endDate)]]} />
        {e.summary && <p dir="auto" className={s.lead}>{e.summary}</p>}
        <Inside items={e.highlights} H={H} />
        <See url={e.url} />
      </div>
    )
  if (item.kind === 'projects')
    return (
      <div className={s.story}>
        <Facts rows={[['Years', item.when]]} />
        {e.description && <p dir="auto" className={s.lead}>{e.description}</p>}
        <Inside items={e.highlights} H={H} />
        <Contains word="Contains" items={e.keywords} />
        <See url={e.url} />
      </div>
    )
  if (item.kind === 'skills')
    return (
      <div className={s.story}>
        <Contains word="Ingredients" items={e.keywords} />
      </div>
    )
  return (
    <div className={s.story}>
      <Facts rows={[['School', item.title === e.institution ? '' : e.institution], ['Started', e.endDate && year(e.startDate)], ['Finished', year(e.endDate)], ['Since', e.endDate ? '' : year(e.startDate)]]} />
      <See url={e.url} />
    </div>
  )
}

export const Links = ({ contact, mark }) => (
  <ul className={s.links}>
    {contact.map((c) => (
      <li key={c.id}>
        <a href={c.href}>
          {mark?.(c)}
          <span>
            <b dir="auto">{c.name}</b>
            <span dir="auto">{c.text}</span>
          </span>
        </a>
      </li>
    ))}
  </ul>
)

// The packing list: everything in the machine, row by row, with nothing to key in.
export function Packing({ plan, contact, H = 'h2', T = 'h3', S = 'h4' }) {
  const groups = []
  for (const row of plan.rows) {
    const last = groups[groups.length - 1]
    if (last?.kind === row.kind) last.slots.push(...row.slots)
    else groups.push({ kind: row.kind, word: row.word, slots: [...row.slots] })
  }
  return (
    <div className={s.packing}>
      {groups.map((g) => (
        <section key={g.kind}>
          <H>{g.word}</H>
          <ul>
            {g.slots.map(({ code, item }) => (
              <li key={item.id}>
                <span className={s.code}>{code}</span>
                <div>
                  <T dir="auto">{item.title}</T>
                  <Story item={item} H={S} T={S} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {contact.length > 0 && (
        <section>
          <H>Coin return</H>
          <Links contact={contact} />
        </section>
      )}
    </div>
  )
}
