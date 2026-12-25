import { plainUrl } from '../../lib/format'
import { LABELS } from './model'
import s from './kanban.module.css'

const LINKS = 5 // links on the face of the contact card before the rest fold away

const length = (list) => (list || []).join(' ').length

// Has this card more to say than its face shows?
export function folds(card) {
  if (card.id === 'about') return card.more.length > 0 || length(card.face) > 260
  if (card.id === 'contact') return card.links.length > LINKS
  if (card.id === 'next') return false
  const { text, points, url } = card.story
  return text.length > 0 || points.length > 0 || Boolean(url) || card.labels.length > LABELS || length(card.face) > 70
}

export function Links({ links }) {
  return (
    <ul className={s.links}>
      {links.map((l, i) => (
        <li key={i}>
          <span>{l.name}</span>
          <a href={l.href}>{l.text}</a>
        </li>
      ))}
    </ul>
  )
}

export function Labels({ labels, colorOf, lit = null, limit = Infinity }) {
  if (!labels.length) return null
  const rest = labels.length - limit
  return (
    <ul className={s.labels} aria-label="Skills used">
      {labels.map((l, i) => (
        <li key={i} className={s.label} data-over={i >= limit || undefined} data-lit={(lit !== null && l.area === lit) || undefined} style={{ '--c': colorOf(l.area) }}>
          {l.name}
        </li>
      ))}
      {rest > 0 && (
        <li className={s.plus} aria-label={`and ${rest} more`}>
          +{rest}
        </li>
      )}
    </ul>
  )
}

export default function Card({ card, open, menu, places, lit, lifted, mark, moving, landed, older, delay, colorOf, on }) {
  const can = folds(card)
  const hit = lit !== null && card.labels.some((l) => l.area === lit)
  const links = card.links || []
  return (
    <li
      className={s.slot}
      data-card={card.id}
      data-older={older || undefined}
      data-lifted={lifted || undefined}
      data-mark={mark || undefined}
      style={{ '--at': `${delay}ms` }}
      onPointerDown={(e) => on.press(e, card.id)}
      onKeyDown={(e) => on.key(e, card.id)}
      onBlur={(e) => on.blur(e, card.id)}
    >
      <article
        className={s.card}
        data-kind={card.kind}
        data-open={open || undefined}
        data-folds={can || undefined}
        data-moving={moving || undefined}
        data-landed={landed || undefined}
        data-sunk={(lit !== null && !hit) || undefined}
        onClick={(e) => can && on.click(e, card.id)}
      >
        <div className={s.top}>
          {card.no && <span className={s.no}>{card.no}</span>}
          <span className={s.tag}>{card.tag}</span>
          {card.when && <span className={s.when}>{card.when}</span>}
          <button
            type="button"
            className={s.grip}
            data-grip
            aria-label={`Move ${card.title}`}
            aria-expanded={menu}
            aria-keyshortcuts="M"
            onClick={() => on.menu(card.id)}
          >
            <i aria-hidden="true" />
          </button>
        </div>
        <h3 className={s.title}>{card.title}</h3>
        {card.sub && <p className={s.sub}>{card.sub}</p>}
        {card.face?.length > 0 && (
          <div className={s.face} data-long={card.kind === 'self' || undefined}>
            {card.face.map((t, i) => (
              <p key={i}>{t}</p>
            ))}
          </div>
        )}
        {links.length > 0 && <Links links={links.slice(0, LINKS)} />}
        <Labels labels={card.labels} colorOf={colorOf} lit={lit} limit={LABELS} />

        {can && (
          <div className={s.story} data-text>
            {card.story.text.map((t, i) => (
              <p key={i}>{t}</p>
            ))}
            {card.story.points.length > 0 && (
              <ul className={s.points}>
                {card.story.points.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            )}
            {(card.more || []).map(([title, list]) => (
              <div key={title}>
                <h4>{title}</h4>
                {list.map((t, i) => (
                  <p key={i}>{t}</p>
                ))}
              </div>
            ))}
            {links.length > LINKS && <Links links={links.slice(LINKS)} />}
            {card.story.url && (
              <p>
                <a href={card.story.url}>{plainUrl(card.story.url)}</a>
              </p>
            )}
          </div>
        )}

        <div className={s.foot} data-empty={!can || undefined}>
          {can && (
            <button type="button" className={s.fold} data-fold aria-expanded={open} aria-label={`${open ? 'Fold' : 'Unfold'} ${card.title}`} onClick={() => on.fold(card.id)}>
              {open ? 'Fold' : 'Unfold'}
            </button>
          )}
          <button type="button" className={s.moveTo} data-moveto aria-label={`Move ${card.title} to another column`} aria-expanded={menu} onClick={() => on.menu(card.id)}>
            Move to
          </button>
        </div>

        {menu && (
          <div className={s.menu} data-text>
            <p>Move to</p>
            <ul>
              {places.map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => on.send(card.id, c.id)}>
                    {c.title}
                  </button>
                </li>
              ))}
            </ul>
            <p className={s.keys}>Or press M, then the arrow keys.</p>
          </div>
        )}
      </article>
    </li>
  )
}
