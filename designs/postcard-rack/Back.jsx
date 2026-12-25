// The written side of a card.
import { useState } from 'react'
import { emblemFor, emblemsFor, Emblem, Postmark, Stamp } from './Emblems'
import { inkOf } from './Front'
import { isRtl } from './lettering'
import s from './cards.module.css'

const length = (t) => [...t].reduce((n, c) => n + (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af]/.test(c) ? 2.1 : 1), 0)
const sizeOf = (t) => {
  const n = length(t)
  return n < 90 ? 'xl' : n < 190 ? 'l' : n < 300 ? 'm' : 's'
}
const EMBLEM = { about: 'house', project: 'star', education: 'book' }

const Lines = ({ items }) => (
  <ul className={s.lines}>
    {items.map((a, i) => (
      <li key={i}>
        {a.label && <span className={s.label}>{a.label}</span>}
        {a.href ? <a href={a.href}>{a.text}</a> : <span dir="auto">{a.text}</span>}
      </li>
    ))}
    {Array.from({ length: Math.max(0, 4 - items.length) }, (_, i) => (
      <li key={`b${i}`} aria-hidden="true" />
    ))}
  </ul>
)

function Written({ card, id, sender, titleId, textId }) {
  const emblem = card.kind === 'work' ? emblemFor(`${card.address[0]?.text || ''} ${card.name}`) : EMBLEM[card.kind] || 'boat'
  return (
    <div className={s.halves} dir={card.rtl ? 'rtl' : undefined}>
      <div className={s.left}>
        <h2 id={titleId} className={s.printed} data-joined={isRtl(card.name) || undefined} dir="auto">
          {card.name}
        </h2>
        {card.list ? (
          <ul id={textId} className={s.list}>
            {card.list.map((l, i) => (
              <li key={i}>
                {l.href ? <a href={l.href}>{l.text}</a> : <span>{l.text}</span>}
                {l.dates && <small>{l.dates}</small>}
              </li>
            ))}
          </ul>
        ) : (
          <div className={s.note}>
            <p id={textId} className={s.message} data-size={sizeOf(card.message)} data-foreign={card.foreign || undefined} dir="auto">
              {card.message}
            </p>
            <p className={s.signed} dir="auto">
              {sender}
            </p>
          </div>
        )}
      </div>
      <span className={s.rule} aria-hidden="true">
        <i>Post card</i>
      </span>
      <div className={s.right}>
        <div className={s.corner} dir="ltr">
          <Postmark id={id} name={card.name} lines={card.mark} className={s.mark} />
          <Stamp emblem={emblem} ink={card.kind === 'project' ? 'var(--sea)' : 'var(--red)'} className={s.stamp} />
        </div>
        <Lines items={card.address} />
      </div>
    </div>
  )
}

function Stamps({ card, titleId, textId }) {
  const pics = emblemsFor(card.stamps)
  return (
    <div className={s.sheet}>
      <h2 id={titleId} className={s.printed}>
        {card.name}
      </h2>
      <ul id={textId} className={s.stamps} data-count={card.stamps.length <= 4 ? 'few' : card.stamps.length <= 6 ? 'some' : 'many'}>
        {card.stamps.map((p, i) => (
          <li key={i} style={{ '--ink': inkOf(p.hue) }}>
            <span className={s.engraved} aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <Emblem name={pics[i]} stroke="#fffdf6" width={1.3} />
              </svg>
            </span>
            <b dir="auto">{p.text}</b>
            {p.group && <small dir="auto">{p.group}</small>}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Reply({ card, id, titleId, textId }) {
  const [text, setText] = useState('')
  return (
    <div className={s.halves}>
      <div className={s.left}>
        <h2 id={titleId} className={s.printed}>
          {card.name}
        </h2>
        {card.email ? (
          <form
            className={s.form}
            onSubmit={(e) => {
              e.preventDefault()
              window.location.href = `mailto:${card.email}?subject=${encodeURIComponent('A postcard')}&body=${encodeURIComponent(text)}`
            }}
          >
            <label htmlFor={`${id}-text`} id={textId}>
              Your side of the card. Write a few lines, then post it.
            </label>
            <textarea id={`${id}-text`} value={text} onChange={(e) => setText(e.target.value)} placeholder="Dear…" dir="auto" />
            <button type="submit" className={s.post}>
              Post it by email
            </button>
          </form>
        ) : (
          <div className={s.note}>
            <p id={textId} className={s.message} data-size="l">
              This one is for you to send. The address is already on it, and the reply is paid.
            </p>
          </div>
        )}
      </div>
      <span className={s.rule} aria-hidden="true">
        <i>Reply card</i>
      </span>
      <div className={s.right}>
        <div className={s.corner} aria-hidden="true">
          <span className={s.stripes} />
          <span className={s.paid}>
            Reply paid
            <small>No stamp needed</small>
          </span>
        </div>
        <p className={s.to} dir="auto">
          {card.to}
        </p>
        <Lines items={card.address} />
      </div>
    </div>
  )
}

export default function Back(props) {
  if (props.card.kind === 'skills') return <Stamps {...props} />
  if (props.card.kind === 'contact') return <Reply {...props} />
  return <Written {...props} />
}
