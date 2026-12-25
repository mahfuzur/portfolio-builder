// What is on each sheet once it is open. `open(item, event)` opens a smaller piece of paper;
// without it (the plain page, for when scripts fail and for print) every item is written out in full.
import { Fragment, useEffect, useRef, useState } from 'react'
import { period, plainUrl } from '../../lib/format'
import { measure } from './sheets'
import s from './paper-sheets.module.css'

const FOLD = 12
const CARDS = 9

// An address may break after a slash before it breaks anywhere else.
const Address = ({ text }) =>
  text.split(/(?<=\/)/).map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <wbr />}
      {part}
    </Fragment>
  ))

// Years read left to right in every script.
export const When = ({ className = s.when, children }) => (
  <span className={className}>
    <bdi dir="ltr">{children}</bdi>
  </span>
)

const Plus = () => (
  <svg className={s.plus} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
    <path d="M12 4v16M4 12h16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
)

// The name, as large as its longest word allows. The wrapper is what it is measured against.
export function Name({ as: Tag = 'p', text, className = '', ...rest }) {
  const { widest, whole } = measure(text)
  const size = whole > 26 ? 2 : whole > 15 ? 1 : 0
  return (
    <div className={s.fit}>
      <Tag className={`${s.name} ${s[`size${size}`]} ${className}`} style={{ '--ems': widest.toFixed(2) }} dir="auto" {...rest}>
        {text}
      </Tag>
    </div>
  )
}

// A smaller piece of paper. One with nothing more to say is not a button.
function Piece({ item, open, className, label, children }) {
  const look = `${s.piece} ${className}`
  if (!open || !item.opens)
    return (
      <div className={look} style={item.tone}>
        {children}
      </div>
    )
  return (
    <button type="button" className={`${look} ${s.opens}`} style={item.tone} data-key={item.key} onClick={(e) => open(item, e)} aria-label={label} aria-haspopup="dialog">
      {children}
      <Plus />
    </button>
  )
}

// Years printed large along the foot of a sheet.
const Years = ({ text }) => (
  <div className={`${s.fit} ${s.foot}`}>
    <p className={s.years} style={{ '--ems': measure(text).whole.toFixed(2) }}>
      <bdi dir="ltr">{text}</bdi>
    </p>
  </div>
)

export function Item({ item, plain }) {
  if (item.key[0] === 'a')
    return (
      <p className={plain ? s.para : s.statement} dir="auto" data-long={item.text.length > 220 || undefined}>
        {item.text}
      </p>
    )
  const { under, when, text, points, keywords = [], url } = item
  return (
    <div className={plain ? s.plainItem : s.item}>
      {!plain && under && (
        <p className={s.meta} dir="auto">
          {under}
        </p>
      )}
      <div className={s.reading}>
        {text.map((t, i) => (
          <p key={i} className={i ? s.para : s.lead} dir="auto">
            {t}
          </p>
        ))}
        {points.length > 0 && (
          <ul className={s.points}>
            {points.map((t, i) => (
              <li key={i} dir="auto">
                {t}
              </li>
            ))}
          </ul>
        )}
        {keywords.length > 0 && (
          <p className={s.keywords} dir="auto">
            {keywords.join(', ')}
          </p>
        )}
        {url && (
          <a className={s.link} href={url} dir="ltr">
            <Address text={plainUrl(url)} />
          </a>
        )}
      </div>
      {!plain && when && <Years text={when} />}
    </div>
  )
}

function About({ sheet, name, open }) {
  const { text, facts, answers } = sheet.about
  return (
    <div className={answers.length ? `${s.about} ${s.withAnswers}` : s.about}>
      <Name text={name} data-target="name" data-rest />
      <div className={s.aboutText} data-rest>
        {text.map((t, i) => (
          <p key={i} className={i ? s.para : s.lead} dir="auto">
            {t}
          </p>
        ))}
        {facts.length > 0 && (
          <dl className={s.facts}>
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd dir="auto">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {answers.length > 0 && (
        <ul className={s.answers} data-rest>
          {answers.map((a) => (
            <li key={a.key}>
              <Piece item={{ ...a, opens: true }} open={open} className={s.answer} label={a.title}>
                <span className={s.pieceTitle} data-label data-travels>
                  {a.title}
                </span>
                {open ? (
                  <span className={s.taste} dir="auto">
                    {a.text}
                  </span>
                ) : (
                  <Item item={a} plain />
                )}
              </Piece>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Slip({ job, open }) {
  return (
    <li>
      <Piece item={job} open={open} className={s.slip}>
        <span className={s.slipText}>
          <span className={s.pieceTitle} data-label data-travels dir="auto">
            {job.title}
          </span>
          {(job.under || job.when) && (
            <span className={s.slipUnder}>
              {job.under && <span dir="auto">{job.under}</span>}
              {job.when && <When>{job.when}</When>}
            </span>
          )}
        </span>
        {!open && <Item item={job} plain />}
      </Piece>
    </li>
  )
}

function Experience({ sheet, open }) {
  const [more, setMore] = useState(false)
  const recent = open && sheet.jobs.length > FOLD ? sheet.jobs.slice(0, FOLD) : sheet.jobs
  const older = sheet.jobs.slice(recent.length)
  const dates = older.length ? period(older[older.length - 1].start || older[older.length - 1].end, older[0].end || older[0].start) : ''
  return (
    <div data-rest>
      <ul className={s.slips} data-few={sheet.jobs.length < 5 || undefined}>
        {recent.map((j) => (
          <Slip key={j.key} job={j} open={open} />
        ))}
      </ul>
      {older.length > 0 && (
        <>
          <h3 className={s.earlier}>
            <button type="button" aria-expanded={more} onClick={() => setMore(!more)}>
              <span>
                Earlier{dates && ', '}
                <bdi dir="ltr">{dates}</bdi>
              </span>
              <span className={s.howMany}>{more ? 'Fold away' : `${older.length} more`}</span>
            </button>
          </h3>
          {more && (
            <ul className={s.slips}>
              {older.map((j) => (
                <Slip key={j.key} job={j} open={open} />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

function Projects({ sheet, open }) {
  const [all, setAll] = useState(false)
  const grid = useRef(null)
  const cards = open && !all ? sheet.cards.slice(0, CARDS) : sheet.cards
  const n = sheet.cards.length
  // the button that was pressed is gone, so the first new card takes the focus
  useEffect(() => {
    if (all) grid.current?.children[CARDS]?.focus()
  }, [all])
  return (
    <div data-rest>
      <ul ref={grid} className={s.cards} data-many={n > 6 || undefined} data-cols={n === 1 ? 1 : n === 2 || n === 4 ? 2 : 3}>
        {cards.map((c) => (
          <li key={c.key} tabIndex={-1}>
            <Piece item={c} open={open} className={s.card}>
              <span className={s.pieceTitle} data-label data-travels dir="auto">
                {c.title}
              </span>
              {open && c.text.length > 0 && (
                <span className={s.taste} dir="auto">
                  {c.text[0]}
                </span>
              )}
              {!open && <Item item={c} plain />}
              {c.when && <When>{c.when}</When>}
            </Piece>
          </li>
        ))}
      </ul>
      {cards.length < n && (
        <button type="button" className={s.showAll} onClick={() => setAll(true)}>
          Show all {n}
        </button>
      )}
    </div>
  )
}

function Skills({ sheet }) {
  return (
    <div className={s.groups} data-rest>
      {sheet.groups.map((g, i) => (
        <section key={i} className={g.name ? s.group : `${s.group} ${s.loose}`}>
          {g.name && <h3 dir="auto">{g.name}</h3>}
          <ul>
            {g.keywords.map((k, n) => (
              <li key={n} className={s.chip} dir="auto">
                {k}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function Education({ sheet, open }) {
  const only = open && sheet.schools.length === 1 && sheet.schools[0].when
  return (
    <div className={only ? s.item : undefined} data-rest>
      <ul className={s.schools}>
        {sheet.schools.map((e, i) => (
          <li key={i}>
            <h3 dir="auto">{e.title}</h3>
            {(e.under || (e.when && !only)) && (
              <p>
                {e.under && <span dir="auto">{e.under}</span>}
                {e.when && !only && <When>{e.when}</When>}
              </p>
            )}
            {e.url && (
              <a className={s.link} href={e.url} dir="ltr">
                <Address text={plainUrl(e.url)} />
              </a>
            )}
          </li>
        ))}
      </ul>
      {only && <Years text={only} />}
    </div>
  )
}

function Contact({ sheet }) {
  // one size for all of them, set by the longest that still fits on a line; anything longer wraps
  const wide = sheet.links.map((l) => measure(l.text).whole)
  const size = Math.max(6, ...(wide.some((w) => w <= 20) ? wide.filter((w) => w <= 20) : [20]))
  return (
    <ul className={s.links} data-rest style={{ '--ems': size.toFixed(2) }}>
      {sheet.links.map((l, i) => (
        <li key={i} className={s.fit}>
          <a href={l.href}>
            <span className={s.linkKind} dir="auto">
              {l.kind}
            </span>
            <span className={s.linkText} dir="ltr">
              <Address text={l.text} />
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}

const PARTS = { about: About, experience: Experience, projects: Projects, skills: Skills, education: Education, contact: Contact }

export function Part({ sheet, name, open }) {
  const Body = PARTS[sheet.id]
  return (
    <div className={open && sheet.id === 'education' ? `${s.body} ${s.fill}` : s.body}>
      <Body sheet={sheet} name={name} open={open} />
    </div>
  )
}
