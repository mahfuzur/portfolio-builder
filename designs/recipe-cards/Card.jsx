import { isOther, long, sides } from './recipes'
import s from './recipe-cards.module.css'

// Handwriting. Scripts the hand has no letters for lean a little instead.
export const Hand = ({ as: Tag = 'span', className = '', children, ...rest }) => (
  <Tag dir="auto" className={`${s.hand} ${isOther(children) ? s.other : ''} ${className}`} {...rest}>
    {children}
  </Tag>
)

// A cup ring, a grease spot and one soft corner, in a different place on every card.
const marks = (n) => ({
  '--ring-x': `${[78, 12, 88, 40, 66, 20][n % 6]}%`,
  '--ring-y': `${[84, 78, 30, 92, 58, 60][(n * 5) % 6]}%`,
  '--spot-x': `${[18, 70, 46, 84, 30][n % 5]}%`,
  '--spot-y': `${[70, 22, 88, 64, 40][(n * 3) % 5]}%`,
})

const Links = ({ links }) =>
  links.map((l, i) => (
    <p key={i} className={s.see}>
      <span className={s.printed}>{l.label}</span>
      <a href={l.href}>
        <Hand>{l.text}</Hand>
      </a>
    </p>
  ))

// One side of a card, or the whole of it when no side is given.
export function Face({ card, side = 0, fit, thread, onThread, uses, headingId, level: H = 'h3' }) {
  const all = fit ? sides(card, fit) : [{ ingredients: card.ingredients, blocks: card.blocks, from: 1, note: card.note }]
  const f = all[Math.min(side, all.length - 1)]
  const L = H === 'h3' ? 'h4' : 'h5'
  const paras = f.blocks.filter((b) => b.type === 'p')
  const steps = f.blocks.filter((b) => b.type === 'step')
  const last = side >= all.length - 1
  const recipesWith = (key) => (uses?.get(key) || []).filter((id) => !id.startsWith('skills')).length

  return (
    <div className={s.face} style={marks(card.n)} data-soft={card.n % 3} data-shopping={card.shopping || undefined}>
      <header className={s.head}>
        <p className={s.printed}>{side ? `${card.printed}, over` : card.printed}</p>
        <Hand as={H} id={headingId} className={s.title}>
          {card.title}
        </Hand>
      </header>
      <div className={s.lines}>
        {!side && card.slots.length > 0 && (
          <dl className={s.slots} data-long={long(card.slots) || undefined}>
            {card.slots.map((x) => (
              <div key={x.label}>
                <dt className={s.printed}>{x.label}</dt>
                <Hand as="dd">{x.text}</Hand>
              </div>
            ))}
          </dl>
        )}
        <div className={s.cols}>
          {f.ingredients.length > 0 && (
            <section className={s.ingredients}>
              <L className={s.printed}>{card.shopping ? 'To keep in' : 'Ingredients'}</L>
              <ul role="list">
                {f.ingredients.map((i) => {
                  const n = recipesWith(i.key)
                  const tally = card.shopping && n > 0 && <small className={s.printed}>{n === 1 ? 'in 1 recipe' : `in ${n} recipes`}</small>
                  return (
                    <li key={i.key}>
                      {onThread && !(card.shopping && !n) ? (
                        <button type="button" aria-pressed={thread === i.key} onClick={() => onThread(i.key)}>
                          <Hand>{i.text}</Hand>
                          {tally}
                        </button>
                      ) : (
                        <span className={s.item}>
                          <Hand>{i.text}</Hand>
                          {tally}
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
          {(f.blocks.length > 0 || card.contacts) && (
            <section className={s.method}>
              {steps.length > 0 && !paras.length && <L className={s.printed}>{side ? 'Method, continued' : 'Method'}</L>}
              {paras.map((b, i) => (
                <Hand as="p" key={i}>
                  {b.text}
                </Hand>
              ))}
              {steps.length > 0 && paras.length > 0 && <L className={s.printed}>Method</L>}
              {steps.length > 0 && (
                <ol start={f.from}>
                  {steps.map((b, i) => (
                    <li key={i}>
                      <span className={s.num} aria-hidden="true">
                        {f.from + i}.
                      </span>
                      <Hand as="p">{b.text}</Hand>
                    </li>
                  ))}
                </ol>
              )}
              {!side && card.contacts && (
                <ul role="list" className={s.contacts}>
                  {card.contacts.map((c, i) => (
                    <li key={i}>
                      <span className={s.printed}>{c.label}</span>
                      <a href={c.href}>
                        <Hand>{c.text}</Hand>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
        {f.note && (
          <section className={s.note}>
            <L className={s.printed}>{f.note.label}</L>
            <Hand as="p">{f.note.text}</Hand>
          </section>
        )}
        {last && <Links links={card.links} />}
      </div>
    </div>
  )
}
