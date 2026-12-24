import s from './card-catalogue.module.css'
import { Mark } from './Card'

// The face of a drawer: oak, a brass frame with a typed label, a brass pull.
export function Front({ drawer, seed = 0 }) {
  return (
    <span className={s.front} style={{ '--gx': `${(seed * 37) % 100}%`, '--gy': `${(seed * 61 + 13) % 100}%`, '--tone': ((seed * 7) % 5) - 2 }}>
      <span className={s.frame}>
        <span className={s.label}>
          <span className={s.labelTitle}>{drawer.title}</span> <span className={s.labelNote}>{drawer.note}</span>
        </span>
      </span>
      <span className={s.pull} />
    </span>
  )
}

// A drawer in the round: front, sides, floor, and its cards standing in a row on hinges at their base.
// Cards before `active` are tipped forward, `active` stands clear, the rest lean back behind it.
export function Box({ drawer, seed, active = -1, lifted = false, cards = drawer.cards, slots, boxRef, onPick, onHover, onKeyDown }) {
  const live = Boolean(onPick)
  return (
    <div ref={boxRef} className={s.box} style={{ '--n': cards.length }}>
      <span className={s.floor} />
      <span className={`${s.side} ${s.left}`} />
      <span className={`${s.side} ${s.right}`} />
      <span className={`${s.rail} ${s.left}`} />
      <span className={`${s.rail} ${s.right}`} />
      <span className={s.back} />
      <span className={s.block} />
      <ul className={s.cards} role="list">
        {cards.map((c, i) => {
          const face = (
            <span className={s.slotFace} data-guide={c.guide || undefined} data-slip={c.slip || undefined} dir={c.rtl ? 'rtl' : 'ltr'}>
              {c.guide && <span className={s.tab}>{c.heading}</span>}
              <span className={s.slotHead}>{c.guide ? 'Guide' : c.heading}</span>
              <Mark card={c} short />
              <span className={s.slotBody}>
                {live && <Preview card={c} />}
              </span>
            </span>
          )
          return (
            <li
              key={c.id}
              className={s.slot}
              data-at={i < active ? 'front' : i === active ? (lifted ? 'gone' : 'up') : active >= 0 ? 'behind' : undefined}
              style={{ '--i': i, '--tab': c.guide ? c.group % 2 : undefined }}
            >
              {live ? (
                <button
                  type="button"
                  ref={(el) => {
                    slots.current[i] = el
                  }}
                  tabIndex={i === active ? 0 : -1}
                  aria-current={i === active ? 'true' : undefined}
                  onClick={() => onPick(i)}
                  onPointerMove={(e) => e.pointerType === 'mouse' && (e.movementX || e.movementY) && onHover(i)}
                  onKeyDown={onKeyDown}
                >
                  {face}
                </button>
              ) : (
                face
              )}
            </li>
          )
        })}
      </ul>
      <span className={s.lip} />
      <div className={s.frontAt}>
        <Front drawer={drawer} seed={seed} />
      </div>
    </div>
  )
}

const Preview = ({ card }) => (
  <>
    {card.sub.map((t, i) => (
      <span key={`s${i}`}>{t}</span>
    ))}
    {card.lines.map((l, i) => (
      <span key={i}>
        {l.lead ? `${l.lead}: ` : ''}
        {l.text}
      </span>
    ))}
    {card.link && <span dir="ltr">{card.link.text}</span>}
  </>
)
