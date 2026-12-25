import { useEffect, useRef } from 'react'
import { isLatin } from './model'
import s from './plain.module.css'

const face = (text) => (isLatin(text) ? undefined : s.system)

function Item({ item, H, links }) {
  return (
    <li className={s.item} data-kind={item.kind}>
      <H className={face(item.title)}>{item.title}</H>
      <div>
        {(item.sub || item.when) && <p className={s.facts}>{[item.sub, item.when].filter(Boolean).join(', ')}</p>}
        {item.paras.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        {item.points.length > 0 && (
          <ul className={s.points}>
            {item.points.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        )}
        {item.tags?.length > 0 && <p className={s.facts}>{item.tags.join(', ')}</p>}
        {item.link && links && (
          <p>
            <a href={item.link}>{item.link.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')}</a>
          </p>
        )}
      </div>
    </li>
  )
}

function Body({ section, links }) {
  const H = 'h3'
  if (section.id === 'about')
    return (
      <div className={s.about}>
        {(section.sub || section.where) && <p className={s.facts}>{[section.sub, section.where].filter(Boolean).join(', ')}</p>}
        {section.paras.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        {section.parts.map((part) => (
          <div key={part.head}>
            <H>{part.head}</H>
            {part.paras.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        ))}
      </div>
    )
  if (section.id === 'contact')
    return (
      <ul className={s.links}>
        {section.links.map((l, i) => (
          <li key={i}>
            <span>{l.label}</span> {links ? <a href={l.href}>{l.text}</a> : l.text}
          </li>
        ))}
      </ul>
    )
  if (section.id === 'skills')
    return (
      <ul className={s.skills}>
        {section.groups.map((g, i) => (
          <li key={i}>
            <H>{g.name}</H>
            {g.keywords.length > 0 && (
              <ul>
                {g.keywords.map((k, j) => (
                  <li key={j}>{k}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    )
  return (
    <ul className={s.items}>
      {section.items.map((item) => (
        <Item key={item.id} item={item} H={H} links={links} />
      ))}
    </ul>
  )
}

// Everything as headed sections, one under another. `quiet` is the copy a screen reader gets while the room
// itself is on screen: the same words, without a second set of links to tab through.
export default function Plain({ model, onRoom, quiet }) {
  const button = useRef(null)
  const live = Boolean(onRoom)
  useEffect(() => {
    if (live) button.current?.focus({ preventScroll: true })
  }, [live])

  const sections = model.sections.map((sec) => (
    <section key={sec.id} className={s.section}>
      <h2>{sec.title}</h2>
      <Body section={sec} links={!quiet} />
    </section>
  ))
  if (quiet) return <div className={s.quiet}>{sections}</div>
  return (
    <main className={s.page}>
      <header>
        <h1 className={face(model.name)}>{model.name}</h1>
        {model.sentence && <p>{model.sentence}</p>}
        {onRoom && (
          <button ref={button} type="button" onClick={onRoom}>
            Back to the room
          </button>
        )}
      </header>
      {sections}
    </main>
  )
}
