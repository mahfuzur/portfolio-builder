// What is printed: the same life at two lengths.
import { plainUrl } from '../../lib/format'
import { length, spanMonths } from './till'
import s from './receipt.module.css'

const Rule = ({ of = '-' }) => (
  <div className={s.rule} aria-hidden="true">
    {of.repeat(32)}
  </div>
)

// One line of the till: what it is on the left, how long it took on the right.
const Row = ({ as: Tag = 'div', className = '', children, time }) => (
  <div className={`${s.row} ${className}`}>
    <Tag className={s.what}>{children}</Tag>
    {time}
  </div>
)

export default function Receipt({ r, w, kind, live }) {
  // A current job is still getting longer. The page was built on some earlier day, so the time is
  // printed again (a new element, by its key) as soon as the reader's own clock is known.
  const Time = ({ n, less }) => {
    if (n === null || n === undefined) return null
    const t = length(n, w)
    return (
      <span className={s.time} key={live ? 'now' : 'built'}>
        <span aria-hidden="true" suppressHydrationWarning>{`${less ? '-' : ''}${t.print}`}</span>
        <span className={s.sr} suppressHydrationWarning>{`${less ? `${w.minus} ` : ''}${t.say}`}</span>
      </span>
    )
  }
  const Link = ({ href, children }) => (
    <a className={s.link} href={href}>
      <span>{children}</span>
    </a>
  )
  const Copy = ({ items }) => items.map((t, i) => <p key={i}>{t}</p>)
  const Points = ({ items, className = '' }) =>
    items.length > 0 && (
      <ul className={`${s.points} ${className}`}>
        {items.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
    )

  const header = (
    <header className={s.top}>
      <h1 className={s.name} data-size={r.plate.size} style={{ '--n': r.plate.size, '--lines': r.plate.lines.length }}>
        {r.plate.lines.map((t, i) => (
          <span key={i}>{`${t}${/[-‐–]$/.test(t) ? '' : ' '}`}</span>
        ))}
      </h1>
      {/* the Summary goes on to say what the work is, so there the sentence stands alone */}
      {r.label && (kind !== 'summary' || !r.line) && <p className={s.twice}>{r.label}</p>}
      {r.line && <p>{r.line}</p>}
      {r.where && kind !== 'summary' && <p>{r.where}</p>}
    </header>
  )

  const code = r.code && (
    <div className={s.code} aria-hidden="true">
      <span className={s.bars} style={{ '--size': r.code.size, '--tall': r.code.tall }}>{r.code.code}</span>
      <span>{r.code.text}</span>
    </div>
  )

  if (kind === 'summary')
    return (
      <>
        {header}
        {r.summary.length > 0 && (
          <>
            <Rule of="=" />
            {r.summary.map((x) => (
              <section key={x.label} className={s.said}>
                <div className={s.what}>
                  <h2>{x.label}</h2> {x.year ? <span className={s.time}>{x.year}</span> : <Time n={x.months} />}
                  <p>{x.text}</p>
                </div>
              </section>
            ))}
          </>
        )}
        {(r.contact.length > 0 || code) && <Rule of="=" />}
        {r.contact.length > 0 && (
          <ul className={s.brief} aria-label={w.contact}>
            {r.contact.slice(0, 2).map(([, text, href], i) => (
              <li key={i}>
                <Link href={href}>{text}</Link>
              </li>
            ))}
          </ul>
        )}
        {code}
      </>
    )

  const Dept = ({ title, dept, children }) =>
    dept.items.length > 0 && (
      <section>
        <h2 className={s.band}>{title}</h2>
        <ul>
          {dept.items.map((x, i) => (
            <li key={i} className={s.item}>
              {children(x)}
            </li>
          ))}
        </ul>
        {dept.known && (
          <>
            <Rule />
            <Row as="h3" className={s.subtotal} time={<Time n={dept.sum} />}>
              {w.subtotal}
            </Row>
          </>
        )}
      </section>
    )

  const Note = ({ title, items }) =>
    items.length > 0 && (
      <section>
        <h2 className={s.head}>{title}</h2>
        <div className={s.copy}>
          <Copy items={items} />
        </div>
      </section>
    )

  return (
    <>
      {header}
      {(r.education.length > 0 || r.message.length > 0 || r.work.items.length > 0 || r.projects.items.length > 0) && <Rule of="=" />}

      {r.education.length > 0 && (
        <section>
          <h2 className={s.head}>{w.education}</h2>
          <ul>
            {r.education.map((e, i) => (
              <li key={i}>
                <Row as="h3" time={e.year && <span className={s.time}>{e.year}</span>}>
                  {e.title}
                </Row>
                {e.under && <p className={s.under}>{e.under}</p>}
                {e.url && <Link href={e.url}>{plainUrl(e.url)}</Link>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {r.message.length > 0 && (
        <section>
          <h2 className={s.head}>
            <span aria-hidden="true">** </span>
            {w.message}
            <span aria-hidden="true"> **</span>
          </h2>
          <div className={r.message.some((t) => t.length > 220) ? s.copy : s.message}>
            <Copy items={r.message} />
          </div>
        </section>
      )}

      <Dept title={w.work} dept={r.work}>
        {(x) => (
          <>
            <Row as="h3" time={<Time n={spanMonths(x)} />}>
              {x.position || x.name}
            </Row>
            {(x.position || x.when) && (
              <p className={s.under}>
                {x.position && x.name}
                {x.position && x.when && ', '}
                <span className={s.keep}>{x.when}</span>
              </p>
            )}
            {x.summary && <p className={s.under}>{x.summary}</p>}
            <Points items={x.highlights} />
            {x.url && <Link href={x.url}>{plainUrl(x.url)}</Link>}
          </>
        )}
      </Dept>

      <Dept title={w.projects} dept={r.projects}>
        {(x) => (
          <>
            <Row as="h3" time={<Time n={spanMonths(x)} />}>
              {x.name}
            </Row>
            {x.description && <p className={s.under}>{x.description}</p>}
            <Points items={x.highlights} className={s.faded} />
            {(x.keywords.length > 0 || x.when) && <p className={`${s.under} ${s.faded}`}>{[x.when, ...x.keywords].filter(Boolean).join(' / ')}</p>}
            {x.url && <Link href={x.url}>{plainUrl(x.url)}</Link>}
          </>
        )}
      </Dept>

      {r.side && (
        <section>
          <h2 className={s.band}>{w.side}</h2>
          <div className={s.item}>
            <h3 className={s.what}>{r.side.name}</h3>
            {r.side.description && <p className={s.under}>{r.side.description}</p>}
            {r.side.url && <Link href={r.side.url}>{plainUrl(r.side.url)}</Link>}
          </div>
        </section>
      )}

      {r.total && (
        <section className={s.sum}>
          <Rule of="=" />
          {r.total.overlap > 0 && <Row time={<Time n={r.total.overlap} less />}>{w.overlap}</Row>}
          <Row as="h2" className={s.total} time={<Time n={r.total.months} />}>
            {w.total}
          </Row>
          <Rule of="=" />
        </section>
      )}

      {r.skills.length > 0 && (
        <section>
          <h2 className={s.head}>{w.skills}</h2>
          <ul>
            {r.skills.map((k, i) => (
              <li key={i}>
                <h3 className={s.what}>{k.name}</h3>
                {k.keywords.length > 0 && <p className={s.under}>{k.keywords.join(', ')}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <Note title={w.how} items={r.how} />
      <Note title={w.outside} items={r.outside} />
      <Note title={w.next} items={r.next} />

      <footer className={s.foot}>
        {(r.contact.length > 0 || code) && <Rule of="=" />}
        {r.contact.length > 0 && (
          <>
            <h2 className={s.head}>{w.contact}</h2>
            <ul>
              {r.contact.map(([label, text, href], i) => (
                <li key={i}>
                  <span className={s.what}>{label}</span>
                  <Link href={href}>{text}</Link>
                </li>
              ))}
            </ul>
          </>
        )}
        {code}
        <p className={s.thanks}>{w.thanks}</p>
      </footer>
    </>
  )
}
