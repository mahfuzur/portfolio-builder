// One shelf: a heading, a strip of cards that runs off the far edge, and the opened panel under it.
import { Fragment } from 'react'
import Mark, { paint } from './Mark'
import Panel from './Panel'
import s from './screening.module.css'

// three sizes by length, held down again by the longest word
function size(title) {
  const n = title.length
  const word = Math.max(...title.split(/\s+/).map((w) => w.length))
  return Math.min(n <= 14 ? 14 : n <= 32 ? 11 : 8, Math.max(5.8, 146 / word))
}

function Poster({ card, id }) {
  if (id === 'credits')
    return (
      <span className={`${s.poster} ${s.credit}`}>
        <span className={s.creditLabel}>{card.label}</span>
        <span className={s.creditName} style={{ '--fs': Math.min(8, Math.max(5.2, 150 / card.title.length)) }} dir="auto">
          {/* a long address breaks after its slashes */}
          {card.title.match(/[^/@]*[/@]?/g).filter(Boolean).map((part, i) => (
            <Fragment key={i}>
              {i > 0 && <wbr />}
              {part}
            </Fragment>
          ))}
        </span>
      </span>
    )
  if (id === 'genres')
    return (
      <span className={`${s.poster} ${s.genre}`}>
        <span className={s.title} style={{ '--fs': size(card.title) }} dir="auto">
          {card.title}
        </span>
        {card.list.length > 0 && (
          <span className={s.keywords} dir="auto">
            {card.list.join(', ')}
          </span>
        )}
      </span>
    )
  return (
    <span className={s.poster} style={paint(card.look)}>
      <Mark look={card.look} className={s.mark} />
      {card.tag && <span className={s.tag}>{card.tag}</span>}
      <span className={s.title} style={{ '--fs': size(card.title) }} dir="auto">
        {card.title}
      </span>
    </span>
  )
}

export default function Shelf({ shelf, index, pos, active, open, ep, more, on }) {
  const { id, name, plain, cards } = shelf
  const card = cards[pos]
  const captions = cards.some((c) => c.caption?.strong || c.caption?.text)
  const hint = id === 'credits' ? 'Enter follows the link' : 'Arrow keys browse, Enter opens'

  return (
    <section className={s.shelf} aria-labelledby={`shelf-${id}`} data-shelf={index} data-active={active || undefined}>
      <div className={s.label}>
        <h2 id={`shelf-${id}`}>
          {name} <span>{plain}</span>
        </h2>
        <p className={s.hint} aria-hidden="true">
          {active && (!open || card.bare) && (open ? 'Esc closes' : hint)}
        </p>
        {cards.length > 1 && (
          // the arrow keys do the same from any card, so these are for a pointer and stay out of the tab order
          <div className={s.arrows}>
            <button type="button" tabIndex={-1} aria-label={`Previous card in ${name}`} disabled={pos === 0} onClick={() => on.along(index, -1)}>
              <Arrow back />
            </button>
            <button type="button" tabIndex={-1} aria-label={`Next card in ${name}`} disabled={pos === cards.length - 1} onClick={() => on.along(index, 1)}>
              <Arrow />
            </button>
          </div>
        )}
      </div>

      <div className={s.rail}>
        <div className={s.strip} data-strip="" data-bare={captions ? undefined : ''}>
          <ul className={s.row} data-single={cards.length === 1 || undefined}>
            {cards.map((c, i) => {
              const here = i === pos
              const props = {
                className: s.card,
                'data-card': i,
                'data-lit': (active && here && ep < 0) || undefined,
                tabIndex: here ? 0 : -1,
                onFocus: (e) => on.focus(e, index, i),
              }
              return (
                <li key={i} className={s.item} data-open={(open && here && !c.bare) || undefined}>
                  {c.href ? (
                    <a {...props} href={c.href} onClick={() => on.rest(index, i)}>
                      <Poster card={c} id={id} />
                    </a>
                  ) : (
                    <button {...props} type="button" aria-expanded={c.bare ? undefined : open && here} aria-pressed={c.bare ? open && here : undefined} aria-controls={open && here && !c.bare ? 'opened' : undefined} onClick={() => on.press(index, i)}>
                      <Poster card={c} id={id} />
                    </button>
                  )}
                  {captions && (
                    <p className={s.caption} dir="auto">
                      {c.caption.strong && <b>{c.caption.strong}</b>}
                      {c.caption.text}
                    </p>
                  )}
                </li>
              )
            })}
            {cards.length > 2 && (
              <li className={s.count} data-end="">
                <b>{cards.length}</b> in all
              </li>
            )}
          </ul>
        </div>
      </div>

      {open && !card.bare && <Panel card={card} ep={ep} more={more} alone={cards.length === 1} on={on} />}
    </section>
  )
}

export const Arrow = ({ back }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={back ? s.back : s.forth}>
    <path d="M5 12h13M12.5 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.5" />
  </svg>
)
