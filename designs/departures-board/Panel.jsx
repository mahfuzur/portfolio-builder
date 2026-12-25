// The notice under the board: the calling points of one row, or the person's own paragraph when no row is chosen.
// Without handlers (the printed version) the links between rows are plain text.
import { paragraphs, plainUrl } from '../../lib/format'
import { longDate } from './model'
import s from './departures-board.module.css'

const KIND = { job: 'Experience', project: 'Project', study: 'Education', skill: 'Skill', contact: 'Contact' }

function dates(row) {
  if (row.kind === 'skill') return row.first ? `First named here in ${row.time}` : ''
  const a = row.start ? longDate(row.start) : ''
  const b = row.end ? longDate(row.end) : ''
  if (a && b) return a === b ? a : `${a} to ${b}`
  if (b) return `Until ${b}`
  if (a) return row.kind === 'job' ? `${a} to the present` : `From ${a}`
  return ''
}

const Paras = ({ text }) => paragraphs(text).map((p, i) => <p key={i}>{p}</p>)

export default function Panel({ row, model, onOpen, onFilter, onBack, headRef, Heading = 'h2' }) {
  if (!row) {
    const { about } = model
    if (!about) return null
    return (
      <div className={`${s.sheet} ${about.text.length && about.notices.length ? s.split : ''}`}>
        <div className={s.lead}>
          {(about.label || about.where) && <p className={s.kicker}>{[about.label, about.where].filter(Boolean).join(' · ')}</p>}
          <Heading ref={headRef} tabIndex={-1}>
            About {model.name}
          </Heading>
          {about.text.length > 0 && (
            <div className={s.paras}>
              {about.text.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          )}
        </div>
        {about.notices.length > 0 && (
          <dl className={s.notices}>
            {about.notices.map((n) => (
              <div key={n.title}>
                <dt>{n.title}</dt>
                <dd>
                  <Paras text={n.text} />
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    )
  }

  const stops = []
  if (row.kind === 'skill') {
    for (const r of [...row.skill.rows].reverse()) stops.push({ to: r, when: r.time, text: r.dest, under: r.kind === 'job' && r.under ? r.heading : KIND[r.kind] })
  } else if (row.kind !== 'contact') {
    const inner = [...row.points.map((text) => ({ text })), ...(row.branches || []).map((r) => ({ to: r, change: true, text: r.dest }))]
    if (row.start) stops.push({ end: true, text: longDate(row.start) })
    stops.push(...inner)
    if (row.end && row.end !== row.start) stops.push({ end: true, text: longDate(row.end) })
    else if (row.current) stops.push({ end: true, on: true, text: 'The present' })
  }
  const link = (r, text) =>
    onOpen ? (
      <button type="button" className={s.hop} onClick={() => onOpen(r)}>
        {text}
      </button>
    ) : (
      <b>{text}</b>
    )
  const when = dates(row)
  const kicker = [KIND[row.kind], row.platform && row.kind !== 'skill' && `Platform ${row.platform}`].filter(Boolean).join(' · ')

  return (
    <div className={`${s.sheet} ${stops.length ? s.split : ''}`}>
      <div className={s.lead}>
        <p className={s.kicker}>{kicker}</p>
        <Heading ref={headRef} tabIndex={-1} dir="auto">
          {row.heading}
        </Heading>
        {row.under && row.under !== row.heading && (
          <p className={s.role} dir="auto">
            {row.under}
          </p>
        )}
        {when && <p className={s.when}>{when}</p>}
        {row.text && (
          <div className={s.paras} dir="auto">
            <Paras text={row.text} />
          </div>
        )}
        {row.parent && <p className={s.from}>Branches from {link(row.parent, row.parent.heading)}</p>}
        {row.url && (
          <p>
            <a className={s.out} href={row.url}>
              {plainUrl(row.url)}
            </a>
          </p>
        )}
        {row.links && (
          <ul className={s.links}>
            {row.links.map((l, i) => (
              <li key={i}>
                <a href={l.href}>
                  <span>{l.label}</span>
                  <b>{l.text}</b>
                </a>
              </li>
            ))}
          </ul>
        )}
        {row.skill?.rows.length > 0 && onFilter && (
          <p>
            <button type="button" className={s.show} onClick={() => onFilter(`skill:${row.skill.key}`)}>
              Show these on the board
            </button>
          </p>
        )}
        {row.skills?.length > 0 && (
          <div className={s.named}>
            <p>Named in this row</p>
            {onFilter ? (
              <ul>
                {row.skills.map((k) => (
                  <li key={k.key}>
                    <button type="button" onClick={() => onFilter(`skill:${k.key}`)} aria-label={`${k.label}: show the rows that name it`}>
                      {k.label}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p>{row.skills.map((k) => k.label).join(', ')}</p>
            )}
          </div>
        )}
      </div>
      {stops.length > 0 && (
        <div className={s.route}>
          <p className={s.kicker}>{row.kind === 'skill' ? 'Named in' : 'Calling points'}</p>
          <ol className={s.stops}>
            {stops.map((x, i) => (
              <li key={i} className={[x.end && s.terminus, x.on && s.on, x.change && s.change].filter(Boolean).join(' ')} style={{ '--n': i }} dir="auto">
                {x.change && 'Change here for '}
                {x.when && <span className={s.year}>{x.when}</span>}
                {x.to ? link(x.to, x.text) : x.text}
                {x.under && <span className={s.under}>{x.under}</span>}
              </li>
            ))}
          </ol>
        </div>
      )}
      {onBack && (
        <button type="button" className={s.back} onClick={onBack}>
          Back to the board
        </button>
      )}
    </div>
  )
}
