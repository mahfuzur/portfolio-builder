// The printed pieces an entry is made of.
import { Fragment } from 'react'
import { hasCase, marked } from './volume'
import s from './encyclopedia.module.css'

export const Arrow = () => (
  <svg className={s.arrow} viewBox="0 0 12 8" aria-hidden="true">
    <path d="M0 4h10.5M7.4 1l3.3 3-3.3 3" fill="none" stroke="currentColor" strokeWidth="1.3" />
  </svg>
)

export const Marked = ({ text, looked }) => <Pieces list={marked(text, looked)} />
function Pieces({ list }) {
  return list.map(([t, on], i) => (on ? <mark key={i}>{t}</mark> : <Fragment key={i}>{t}</Fragment>))
}

// A cross-reference: small capitals behind an arrow. Scripts without capitals are underlined instead.
export function Ref({ to, text, nth, looked }) {
  // the arrow is tied to the first letters, so it never stands alone at the end of a line
  const tied = []
  const free = []
  let room = 4
  for (const [t, on] of marked(text, looked)) {
    const letters = [...t]
    const a = letters.slice(0, room).join('')
    const b = letters.slice(room).join('')
    if (a) tied.push([a, on])
    if (b) free.push([b, on])
    room = Math.max(0, room - letters.length)
  }
  return (
    <a href={`#${to}`} className={hasCase(text) ? s.ref : `${s.ref} ${s.uncased}`}>
      <span className={s.keep}>
        <Arrow />
        <Pieces list={tied} />
      </span>
      <Pieces list={free} />
      {nth && <sup>{nth}</sup>}
    </a>
  )
}

export function Run({ nodes, looked, byId }) {
  return nodes.map((n, i) => {
    if (typeof n === 'string') return <Marked key={i} text={n} looked={looked} />
    if (n.to) return <Ref key={i} {...n} nth={byId.get(n.to)?.nth} looked={looked} />
    return (
      <a key={i} href={n.href} className={s.out}>
        <Marked text={n.text} looked={looked} />
      </a>
    )
  })
}

export function Infobox({ entry, looked, byId, className }) {
  if (!entry.facts.length) return null
  return (
    <dl className={`${s.infobox} ${className || ''}`}>
      {entry.facts.map((f) => (
        <div key={f.label}>
          <dt>{f.label}</dt>
          <dd dir="auto">
            <Run nodes={f.nodes} looked={looked} byId={byId} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

// A strip of ticks, one for each year the volume covers. The years of this entry stand tall.
export function Years({ axis, span, marks }) {
  if (!axis || !span) return null
  const total = axis.to - axis.from
  const x = (y) => `${5 + ((y - axis.from) / total) * 90}%`
  const step = total > 60 ? 5 : 1
  const ticks = []
  for (let y = axis.from; y <= axis.to; y += step) ticks.push(y)
  const inside = (y) => (marks ? marks.includes(y) : y >= span.from && y <= span.to)
  const near = (a, b) => Math.abs(a - b) / total < 0.12
  const end = span.open ? axis.to : span.to
  const labels = [[span.from, true]]
  if (!near(end, span.from)) labels.push([end, true])
  for (const y of [axis.from, axis.to]) if (labels.every(([l]) => !near(l, y))) labels.push([y, false])
  const words = span.open ? `From ${span.from} to the present` : span.from === span.to ? `The year ${span.from}` : `From ${span.from} to ${span.to}`
  return (
    <svg className={s.years} role="img" aria-label={`${words}, on a strip of the years ${axis.from} to ${axis.to}.`} dir="ltr">
      <line x1="0" x2="100%" y1="22" y2="22" className={s.base} />
      {ticks.map((y) => (
        <line key={y} x1={x(y)} x2={x(y)} y1={inside(y) ? 6 : 16} y2="22" className={inside(y) ? s.tall : s.tick} />
      ))}
      <line x1={x(span.from)} x2={span.open ? '100%' : x(end)} y1="22" y2="22" className={s.held} />
      {labels.map(([y, on]) => (
        <text key={y} x={x(y)} y="39" textAnchor="middle" className={on ? s.on : undefined}>
          {y}
        </text>
      ))}
    </svg>
  )
}

export function Headword({ entry, looked }) {
  return (
    <>
      <b className={s.main}>
        <Marked text={entry.main} looked={looked} />
      </b>
      {entry.nth && <sup>{entry.nth}</sup>}
      {entry.rest && (
        <span className={s.given}>
          , <Marked text={entry.rest} looked={looked} />
        </span>
      )}
    </>
  )
}

// One entry. `open` is the one looked up; the others on the page show their first sentence.
export function Entry({ entry, open, on, looked, volume, headRef }) {
  const { byId } = volume
  const H = open ? 'h1' : 'h2'
  const Side = open ? 'h2' : 'h3'
  const longest = Math.max(...entry.main.split(/[\s-]+/).map((w) => [...w].length))
  return (
    <article id={entry.id} className={`${s.entry} ${open ? s.open : on ? s.after : s.away}`}>
      <H ref={open ? headRef : undefined} tabIndex={open ? -1 : undefined} className={s.head} style={{ '--long': longest }} dir="auto">
        {open ? (
          <Headword entry={entry} looked={looked} />
        ) : (
          <a href={`#${entry.id}`}>
            <Headword entry={entry} looked={looked} />
          </a>
        )}
      </H>
      <Infobox entry={entry} looked={looked} byId={byId} className={s.inEntry} />
      <p className={s.lead} dir="auto">
        <Run nodes={entry.lead} looked={looked} byId={byId} />
      </p>
      <div className={s.more}>
        <Years axis={volume.axis} span={entry.span} marks={entry.marks} />
        {entry.body.map((b, i) =>
          b.points ? (
            <div key={i} className={s.para}>
              {b.head && <Side>{b.head}</Side>}
              <ol className={s.points}>
                {b.points.map((p, k) => (
                  <li key={k} dir="auto">
                    <Run nodes={p} looked={looked} byId={byId} />
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <div key={i} className={s.para}>
              {b.head && <Side>{b.head}</Side>}
              <p dir="auto">
                <Run nodes={b.nodes} looked={looked} byId={byId} />
              </p>
            </div>
          )
        )}
        {entry.outside?.length > 0 && (
          <div className={s.para}>
            <Side>External references</Side>
            <ol className={`${s.points} ${s.links}`}>
              {entry.outside.map(([label, link], i) => (
                <li key={i} dir="auto">
                  <Marked text={label} looked={looked} />: <Run nodes={[link]} looked={looked} byId={byId} />
                </li>
              ))}
            </ol>
          </div>
        )}
        {entry.closing.map((c) => (
          <p key={c.label} className={s.closing} dir="auto">
            <i>{c.label}:</i>{' '}
            {c.refs.map((r, i) => (
              <Fragment key={i}>
                <Ref {...r} nth={byId.get(r.to)?.nth} looked={looked} />
                {i < c.refs.length - 1 ? '; ' : '.'}
              </Fragment>
            ))}
          </p>
        ))}
      </div>
    </article>
  )
}
