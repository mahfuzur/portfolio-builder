import { scriptOf } from './issue'
import s from './weekly.module.css'

const HOLD = 130 // letters an opening paragraph needs before it can carry a three-line initial

// Small capitals only where the script has capitals.
const Caps = ({ children, className = '' }) => (
  <span className={`${s.caps} ${className}`} data-cased={scriptOf(String(children)).cased}>
    {children}
  </span>
)

const Subject = ({ text, url }) => (url ? <a href={url}>{<Caps>{text}</Caps>}</a> : <Caps>{text}</Caps>)

function Paragraph({ b, initial }) {
  if (b.link)
    return (
      <p className={s.ours}>
        {b.ours} <a href={b.link.href}>{b.link.text}</a>
      </p>
    )
  if (b.ours) return <p className={s.ours}>{b.ours}</p>
  if (b.lead)
    return (
      <p className={s.runIn} dir="auto">
        <b data-cased={scriptOf(b.lead).cased}>
          {b.url ? <a href={b.url}>{b.lead}</a> : b.lead}
          {scriptOf(b.lead).cased && !/[.!?]$/.test(b.lead) && '.'}
        </b>{' '}
        {b.text}
        {b.proof?.length > 0 && (
          <span className={s.proof}>
            {' '}
            See{' '}
            {b.proof.map((n, i) => (
              <span key={n}>
                {i > 0 && (i === b.proof.length - 1 ? ' and ' : ', ')}
                <a href={`#${b.proofIds[i]}`} aria-label={`piece ${n}`}>
                  {n}
                </a>
              </span>
            ))}
            .
          </span>
        )}
      </p>
    )
  return (
    <>
      {b.head && <h3 className={s.crosshead}>{b.head}</h3>}
      <p className={initial ? s.initial : undefined} dir="auto">
        {b.text}
      </p>
    </>
  )
}

export default function Piece({ piece: p }) {
  const title = `${p.id}-title`
  const first = p.body.findIndex((b) => b.text && !b.lead)
  const plain = p.size === 'note'
  // three lines at most: the longer the claim, the smaller it is set
  const length = p.headline.length > 96 ? 'over' : p.headline.length > 62 ? 'long' : p.headline.length > 34 ? 'mid' : 'short'
  return (
    <article id={p.id} className={`${s.column} ${s.piece}`} data-size={p.size} aria-labelledby={p.no ? `${p.id}-no ${title}` : title}>
      <span className={s.rule} aria-hidden="true" data-rule="" />
      <header className={s.head}>
        <div className={s.kicker}>
          {p.no && (
            <span id={`${p.id}-no`} className={s.no}>
              {p.no}
            </span>
          )}
          {!plain && (
            <span className={s.kickerText}>
              {p.id.startsWith('work') ? <Subject text={p.kicker} url={p.url} /> : <Caps>{p.kicker}</Caps>}
              {p.subject && (
                <>
                  <Caps className={s.colon}>:</Caps> <Caps>{p.subject}</Caps>
                </>
              )}
            </span>
          )}
          {plain && (
            <h2 id={title} className={s.kickerText}>
              <Caps>{p.headline}</Caps>
            </h2>
          )}
          {p.note && (
            <span className={s.note}>
              <span className={s.comma}>, </span>
              {p.note}
            </span>
          )}
        </div>
        {!plain && (
          <h2 id={title} className={s.headline} data-length={length} dir="auto">
            {p.headline}
          </h2>
        )}
        {p.byline && (
          <p className={s.byline}>
            By <b>{p.byline}</b>
          </p>
        )}
        {p.dateline && <p className={s.dateline}>{p.dateline}</p>}
      </header>

      <div className={s.text}>
        {p.items?.map((it, i) => (
          <div key={i} className={s.item}>
            <h3>{it.url ? <a href={it.url}>{it.head}</a> : it.head}</h3>
            {it.text && <p>{it.text}</p>}
          </div>
        ))}
        {p.body.map((b, i) => (
          <Paragraph key={i} b={b} initial={p.size === 'lead' && i === first && b.text.length >= HOLD && scriptOf(b.text).cased} />
        ))}
        {p.contacts?.length > 0 && (
          <ul className={s.addresses}>
            {p.contacts.map((c, i) => (
              <li key={i}>
                <a href={c.href}>{c.text}</a>
              </li>
            ))}
          </ul>
        )}
        {p.aside && (
          <aside className={s.aside}>
            <h3>
              <Caps>{p.aside.head}</Caps>
            </h3>
            {p.aside.paras.map((t, i) => (
              <p key={i} dir="auto">
                {t}
              </p>
            ))}
            {p.aside.side && (
              <p dir="auto">
                <b>
                  {p.aside.side.url ? <a href={p.aside.side.url}>{p.aside.side.name}</a> : p.aside.side.name}
                  {p.aside.side.description && '.'}
                </b>{' '}
                {p.aside.side.description}
              </p>
            )}
          </aside>
        )}
        <p className={s.next}>
          {p.next ? (
            <>
              Next: <a href={`#${p.next.id}`}>{p.next.headline}</a>
            </>
          ) : (
            <a href="#contents">Back to the contents</a>
          )}
        </p>
      </div>
    </article>
  )
}
