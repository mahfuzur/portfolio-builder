import { Fragment } from 'react'
import s from './card-catalogue.module.css'

// The unevenness is worked out from the word itself, so it is the same on every visit.
export function Typed({ children }) {
  return children.split(/(\s+)/).map((w, i) => {
    if (!w.trim()) return w
    const h = Array.from(w).reduce((n, c) => (n * 31 + c.codePointAt(0)) % 9973, i * 7)
    return (
      <span key={i} className={s.word} data-off={h % 7 < 4 ? h % 7 || undefined : undefined}>
        {w}
      </span>
    )
  })
}

const partOf = (c) => (c.part ? `Card ${c.part} of ${c.parts}` : '')

// The typed lines of a card, below its heading.
export function Lines({ card }) {
  return (
    <>
      {card.sub.length > 0 && (
        <p className={s.sub}>
          {card.sub.map((t, i) => (
            <Fragment key={i}>
              {i > 0 && <br />}
              <Typed>{t}</Typed>
            </Fragment>
          ))}
        </p>
      )}
      {card.lines.map((l, i) =>
        l.kind === 'li' ? (
          <p key={i} className={s.li}>
            <Typed>{l.text}</Typed>
          </p>
        ) : (
          <p key={i} className={s.p}>
            {l.lead && <span className={s.lead}>{l.lead}: </span>}
            <Typed>{l.text}</Typed>
          </p>
        )
      )}
    </>
  )
}

export function Mark({ card, short }) {
  return (
    <span className={s.mark}>
      {(short ? [card.entry.start || card.entry.end ? card.mark.slice(0, -1).join('') : card.mark.join(' ')] : card.mark).map((t, i) => (
        <Fragment key={i}>
          {i > 0 && <br />} {t}
        </Fragment>
      ))}
    </span>
  )
}

// A whole card, read face on: heading, call mark, lines, and at the foot the cards to see also.
// `go` follows a tracing; without it (no scripts) a tracing is a plain link down the page.
export function CardFace({ card, go, person, Heading = 'h3', headingId, children }) {
  const part = partOf(card)
  return (
    <div className={s.face} data-slip={card.slip || undefined} data-guide={card.guide || undefined} dir={card.rtl ? 'rtl' : 'ltr'}>
      {card.slip && <p className={s.slipTitle}>Request slip</p>}
      <Heading className={s.heading} id={headingId}>
        <Typed>{card.heading}</Typed>
      </Heading>
      <Mark card={card} />
      <div className={s.typed}>
        {card.slip && (
          <p className={s.ruled}>
            <span className={s.lead}>To reach</span> {person}
          </p>
        )}
        <Lines card={card} />
        {card.link && (
          <p className={card.slip ? s.ruled : s.p}>
            <span className={s.lead}>At</span>{' '}
            <a className={s.link} href={card.link.href} dir="ltr">
              {card.link.text}
            </a>
          </p>
        )}
        {part && (
          <p className={s.part}>
            {part}
            {card.part < card.parts ? ', continued on the card behind' : ''}
          </p>
        )}
      </div>
      {card.see.length > 0 && (
        <p className={s.see}>
          <span>See also</span>{' '}
          <span>
            {card.see.map((x, i) => (
              <Fragment key={x.id}>
                <span className={s.trace}>
                  {i + 1}.{' '}
                  {go ? (
                    <button type="button" onClick={() => go(x.id)}>
                      {x.heading}
                    </button>
                  ) : (
                    <a href={`#card-${x.id}`}>{x.heading}</a>
                  )}
                </span>{' '}
              </Fragment>
            ))}
          </span>
        </p>
      )}
      {children}
    </div>
  )
}
