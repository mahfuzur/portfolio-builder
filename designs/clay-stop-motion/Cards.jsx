// The paper: flat cards on a cocktail stick. All of a set's text is here, as headings, paragraphs and links.
import { plainUrl } from '../../lib/format'
import { Sculpt, Tool } from './things'
import s from './clay.module.css'

const CHIP = ['var(--red)', 'var(--blue)', 'var(--green)']

// the clay thing a card belongs to, small, in its corner
function Icon({ card }) {
  if (card.object !== undefined)
    return (
      <svg className={s.icon} viewBox="-54 -102 108 112" aria-hidden="true">
        <Sculpt i={card.object} still />
      </svg>
    )
  if (card.tool !== undefined)
    return (
      <svg className={s.icon} viewBox="-82 -96 164 170" aria-hidden="true">
        <g transform="rotate(24)">
          <Tool i={card.tool} still />
        </g>
      </svg>
    )
  if (card.step !== undefined)
    return (
      <svg className={s.icon} viewBox="-54 -60 108 112" aria-hidden="true">
        <g filter="url(#csm-set-m)">
          <path d="M-44-14C-46-28-34-26 0-28C36-28 46-28 44-10C46 14 42 24 30 24L-32 25C-46 24-42 8-44-14Z" fill={CHIP[card.step % 3]} />
          <use href="#csm-thumb" x="-14" y="-18" width="28" height="38" transform="rotate(70)" />
        </g>
      </svg>
    )
  return null
}

function Entry({ e, as: H = 'h3' }) {
  return (
    <>
      {(e.h || e.when || e.sub) && (
        <header>
          {e.h && <H dir="auto">{e.h}</H>}
          {(e.sub || e.when) && (
            <p className={s.sub}>
              {e.sub && <span dir="auto">{e.url ? <a href={e.url}>{e.sub}</a> : e.sub}</span>}
              {e.when && <span className={s.when} dir="ltr">{e.when}</span>}
            </p>
          )}
        </header>
      )}
      {e.paras?.map((p, i) => (
        <p key={i} dir="auto">
          {p}
        </p>
      ))}
      {e.points?.length > 0 && (
        <ul className={s.points}>
          {e.points.map((p, i) => (
            <li key={i} dir="auto">
              {p}
            </li>
          ))}
        </ul>
      )}
      {e.tags?.length > 0 && (
        <ul className={s.tags}>
          {e.tags.map((k, i) => (
            <li key={i} dir="auto">
              {k}
            </li>
          ))}
        </ul>
      )}
      {e.link && (
        <p>
          <a href={e.link} dir="ltr">
            {plainUrl(e.link)}
          </a>
        </p>
      )}
      {e.url && !e.sub && (
        <p>
          <a href={e.url} dir="ltr">
            {plainUrl(e.url)}
          </a>
        </p>
      )}
    </>
  )
}

export default function Card({ card, state, isNew, onFocus, top = 'h3' }) {
  const cls = [s.card, state && s[state], card.lead && s.lead].filter(Boolean).join(' ')
  return (
    <li className={cls} data-card data-new={isNew || undefined} onFocus={onFocus}>
      <Icon card={card} />
      {card.lead && (
        <>
          <p className={s.line} dir="auto">
            {card.lead}
          </p>
          {(card.sub || card.when) && (
            <p className={s.sub}>
              {card.sub && <span dir="auto">{card.sub}</span>}
              {card.when && <span dir="auto">{card.when}</span>}
            </p>
          )}
        </>
      )}
      {!card.lead && !card.links && <Entry e={card} as={top} />}
      {card.list && (
        <ul className={s.list}>
          {card.list.map((e, i) => (
            <li key={i}>
              <Entry e={e} as={card.h ? 'h4' : top} />
            </li>
          ))}
        </ul>
      )}
      {card.links && (
        <dl className={s.links}>
          {card.links.map((l, i) => (
            <div key={i}>
              <dt>{l.k}</dt>
              <dd dir="ltr">{l.href ? <a href={l.href}>{l.text}</a> : l.text}</dd>
            </div>
          ))}
        </dl>
      )}
    </li>
  )
}
