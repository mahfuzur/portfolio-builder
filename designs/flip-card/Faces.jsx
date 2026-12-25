// What is printed on the card: one component for every kind of atom, and the faces they are set on.
import { Fragment } from 'react'
import { host, plainUrl } from '../../lib/format'
import s from './flip-card.module.css'

// an address short enough for one line, or else only the site it is on
const address = (url) => (plainUrl(url).length <= 34 ? plainUrl(url) : host(url))

const Words = ({ atom, text, again }) => (
  <>
    {atom.over && !again && <h3 className={s.over}>{atom.over}</h3>}
    <p className={s[atom.kind]} dir="auto" data-text="">
      {text ?? atom.text}
    </p>
  </>
)

// A line in a list. When there is more to tell, the whole line opens the face that tells it.
function Row({ atom, live, open, children }) {
  if (atom.to && open)
    return (
      <button type="button" className={s.row} data-more="" tabIndex={live ? 0 : -1} onClick={() => open(atom.to)}>
        {children}
      </button>
    )
  return <div className={s.row}>{children}</div>
}
const Title = ({ atom, live, className }) =>
  atom.url ? (
    <a className={`${className} ${s.titleLink}`} href={atom.url} tabIndex={live ? undefined : -1} dir="auto">
      {atom.title}
    </a>
  ) : (
    <span className={className} dir="auto">
      {atom.title}
    </span>
  )

export function Atom({ item, live = true, open }) {
  const { atom, again } = item
  const tab = live ? undefined : -1
  switch (atom.kind) {
    case 'job':
      return (
        <Row atom={atom} live={live} open={open}>
          <span className={s.what}>
            <Title atom={atom} live={live} className={s.title} />
            {atom.by && (
              <>
                <span className={s.comma}>{/[\u0600-\u06ff]$/.test(atom.title) ? '، ' : ', '}</span>
                <i className={s.by} dir="auto">
                  {atom.by}
                </i>
              </>
            )}
          </span>
          {atom.years && (
            <span className={s.years}>
              <bdi dir="ltr">{atom.years}</bdi>
            </span>
          )}
        </Row>
      )
    case 'project':
      return (
        <Row atom={atom} live={live} open={open}>
          <span className={s.what}>
            <Title atom={atom} live={live} className={s.title} />
            {atom.line && (
              <span className={s.line} dir="auto">
                {atom.line}
              </span>
            )}
          </span>
        </Row>
      )
    case 'study':
      return (
        <div className={s.row}>
          <span className={s.what}>
            <Title atom={atom} live={live} className={s.title} />
            {(atom.line || atom.years) && (
              <span className={s.line} dir="auto">
                {atom.line}
                {atom.line && atom.years && ' '}
                {atom.years && (
                  <bdi className={s.years} dir="ltr">
                    {atom.years}
                  </bdi>
                )}
              </span>
            )}
          </span>
        </div>
      )
    case 'head':
      return again ? (
        <h3 className={s.again} dir="auto">
          {atom.title}, continued
        </h3>
      ) : (
        <>
          {(atom.over || atom.years || atom.url) && (
            <div className={s.meta}>
              {(atom.over || atom.years) && (
                <p className={s.over}>
                  {atom.over}
                  {atom.over && atom.years && ' · '}
                  <bdi dir="ltr">{atom.years}</bdi>
                </p>
              )}
              {atom.url && (
                <a className={s.url} href={atom.url} tabIndex={tab} dir="ltr" aria-label={`${atom.title}: ${plainUrl(atom.url)}`}>
                  {address(atom.url)}
                </a>
              )}
            </div>
          )}
          <h3 className={s.head} dir="auto">
            {atom.title}
          </h3>
        </>
      )
    case 'link': {
      const inner = (
        <>
          {atom.over && <span className={s.over}>{atom.over}</span>}
          <span className={s.big} data-long={atom.text.length > 36 ? '' : undefined} dir="ltr">
            {atom.text.split(/(?<=[/@])/).map((bit, i) => (
              <Fragment key={i}>
                {bit}
                <wbr />
              </Fragment>
            ))}
          </span>
        </>
      )
      return atom.href ? (
        <a className={s.link} href={atom.href} tabIndex={tab}>
          {inner}
        </a>
      ) : (
        <p className={s.link}>{inner}</p>
      )
    }
    case 'column':
      return (
        <>
          <h3 className={s.over}>
            {atom.name || '\u00a0'}
            {again && <span className={s.said}>, continued</span>}
          </h3>
          <ul className={s.words}>
            {(item.words || atom.words).map((w, i) => (
              <li key={i} dir="auto">
                {w}
              </li>
            ))}
          </ul>
        </>
      )
    default:
      return <Words atom={atom} text={item.text} again={again} />
  }
}

export function Front({ front }) {
  return (
    <div className={s.front} data-step={front.step} data-wrap={front.wrap ? '' : undefined}>
      <h1 className={s.name} dir="auto">
        {front.name}
      </h1>
      {front.role && (
        <p className={s.role} dir="auto">
          {front.role}
        </p>
      )}
      {front.say && (
        <p className={s.sentence} dir="auto">
          {front.say}
        </p>
      )}
    </div>
  )
}

export function Mark({ letters, where }) {
  return (
    <div className={s.mark}>
      <p className={s.letters} data-many={letters.length > 2 ? '' : undefined} aria-hidden="true">
        {letters.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </p>
      {where && (
        <p className={s.where} dir="auto">
          {where}
        </p>
      )}
    </div>
  )
}

// One printed face. `heading` is what it is called, `home` goes back to the first face of its section.
export function Page({ id, on, live, heading, count, page, home, children, plain }) {
  const name = count > 1 ? `${heading}, ${page + 1} of ${count}` : heading
  return (
    <section className={s.page} data-page={id} data-on={on ? '' : undefined} data-first={page === 0 ? '' : undefined} aria-label={name} tabIndex={-1}>
      {!plain && (
        <h2 className={s.heading}>
          {page > 0 && home ? (
            <button type="button" className={s.home} onClick={home} tabIndex={live ? 0 : -1} aria-label={`${heading}, back to the first face`}>
              {heading}
            </button>
          ) : (
            heading
          )}
        </h2>
      )}
      <div className={s.body}>{children}</div>
    </section>
  )
}

// A corner of the card, folded over. The word beside it says what lies behind.
export function Corner({ at, word, label, live, onClick, more }) {
  return (
    <button type="button" className={s.corner} data-at={at} data-more={more ? '' : undefined} aria-label={label} tabIndex={live ? 0 : -1} onClick={onClick}>
      <span className={s.flap} aria-hidden="true" />
      <span className={s.word} dir="auto">
        {word}
      </span>
    </button>
  )
}
