import { useEffect, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import { lengthOf, many } from './model'
import s from './room.module.css'

const Link = ({ href }) => (
  <p>
    <a href={href}>{plainUrl(href)}</a>
  </p>
)

function Item({ item, now }) {
  const long = item.kind === 'job' ? lengthOf(item, now) : ''
  return (
    <>
      {item.sub && <p className={s.sub}>{item.sub}</p>}
      {(item.when || long) && <p className={s.when}>{[item.when, long].filter(Boolean).join(', ')}</p>}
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
      {item.tags?.length > 0 && <p className={s.when}>{item.tags.join(', ')}</p>}
      {item.beside?.length > 0 && <p>With {item.beside.join(', ')}.</p>}
      {item.link && <Link href={item.link} />}
    </>
  )
}

const Index = ({ items, onPick }) => (
  <ul className={s.index}>
    {items.map((i) => (
      <li key={i.id}>
        <button type="button" onClick={() => onPick(i)}>
          <span>{i.title}</span>
          {(i.when || i.sub) && <small>{i.when || i.sub}</small>}
        </button>
      </li>
    ))}
  </ul>
)

function Section({ section, open, onPick, onOpen }) {
  if (section.id === 'about')
    return (
      <>
        {section.sub && <p className={s.sub}>{section.sub}</p>}
        {section.where && <p className={s.when}>{section.where}</p>}
        {section.paras.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        {section.parts.map((part) => (
          <div key={part.head}>
            <h3>{part.head}</h3>
            {part.paras.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        ))}
      </>
    )
  if (section.id === 'contact')
    return (
      <ul className={s.contact}>
        {section.links.map((l, i) => (
          <li key={i}>
            <a href={l.href}>
              <small>{l.label}</small> <span>{l.text}</span>
            </a>
          </li>
        ))}
      </ul>
    )
  return (
    <>
      <div className={s.act}>
        <button type="button" className={s.break} onClick={onOpen}>
          {open ? 'Put it back together' : 'Break it open'}
        </button>
        <span className={s.when}>{many(section.id, section.items.length)} inside</span>
      </div>
      {section.id === 'skills' ? (
        section.groups.map((g, i) => (
          <p key={i}>
            <b>{g.name}</b>
            {g.keywords.length > 0 && <> {g.keywords.join(', ')}</>}
          </p>
        ))
      ) : (
        <Index items={section.items} onPick={onPick} />
      )}
    </>
  )
}

// What is printed on the wall above the ledge: the text of the one block that rests there.
export default function Wall({ model, geo, on, open, now, onOpen, onBack, titleRef }) {
  const [picked, setPicked] = useState(null)
  const [more, setMore] = useState(false)
  const box = useRef(null)
  const key = on ? `${on.id}${picked?.id || ''}${on.kind === 'heading' && open ? '+' : ''}` : ''
  const shown = picked || on
  const section = on?.kind === 'heading' ? on : null

  // a long text scrolls inside its place on the wall; its last line fades while there is more
  const look = () => {
    const el = box.current
    if (el) setMore(el.scrollHeight - el.clientHeight - el.scrollTop > 6)
  }
  useEffect(() => {
    if (box.current) box.current.scrollTop = 0
    look()
  }, [key, geo])

  const pick = (item) => {
    setPicked(item)
    requestAnimationFrame(() => titleRef.current?.focus({ preventScroll: true }))
  }

  const { text, ledge } = geo
  const tall = on ? on.height : 0
  const place = { left: text.x, top: text.y, width: text.w, height: Math.max(80, ledge.y - tall - (geo.mode === 'phone' ? 8 : 14) - text.y) }

  if (!on)
    return (
      <div className={`${s.wall} ${s.hint}`} style={place}>
        <div>
          <p>Whatever lies on this ledge is printed here.</p>
          <p>
            Drag a block up to it, or <span className={s.fine}>click</span>
            <span className={s.coarse}>tap</span> one.
            {model.sections.some((x) => x.items.length) && (
              <>
                {' '}
                Double-<span className={s.fine}>click</span>
                <span className={s.coarse}>tap</span> a cracked one to break it open.
              </>
            )}
          </p>
        </div>
      </div>
    )

  return (
    <div
      ref={box}
      className={s.wall}
      style={place}
      role="region"
      aria-label="On the wall"
      tabIndex={-1}
      data-more={more || undefined}
      onScroll={look}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          if (picked) pick(null)
          else onBack()
        }
      }}
    >
      <div key={key}>
        <h2 ref={titleRef} tabIndex={-1}>
          {shown.title}
        </h2>
        {picked && (
          <button type="button" className={s.back} onClick={() => pick(null)}>
            Back to {on.title}
          </button>
        )}
        {picked ? (
          <Item item={picked} now={now} />
        ) : section ? (
          <Section section={section} open={open} onPick={pick} onOpen={onOpen} />
        ) : on.kind === 'crate' ? (
          <Index items={on.items} onPick={pick} />
        ) : (
          <Item item={on} now={now} />
        )}
      </div>
    </div>
  )
}
