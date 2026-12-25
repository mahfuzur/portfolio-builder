// The lower panels of one tab: the figures at left, the report at right, the strip beneath.
import { Fragment, useEffect, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import Drums from './Drums'
import Lit from './Lit'
import s from './scoreboard.module.css'

const Away = ({ href, children, ...rest }) => (
  <a className={s.link} href={href} dir="auto" {...rest}>
    {children}
  </a>
)
const Paras = ({ text, className }) =>
  text.map((p, i) => (
    <p key={i} className={className} dir="auto">
      {p}
    </p>
  ))
const Points = ({ items }) =>
  items.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i} dir="auto">
          {t}
        </li>
      ))}
    </ul>
  )

// what is painted over the figures
const ABOVE = { season: 'Season', academy: 'Training ground', 'ticket-office': 'At the gate' }

function Figure({ kind, label, value, places, ...drums }) {
  if (value === undefined) return null
  return (
    <span className={s.figure}>
      <span className={s.figLabel} aria-hidden="true">
        {label}
      </span>
      <Drums kind={kind} value={value} places={places} {...drums} />
    </span>
  )
}

function Figures({ t, ...drums }) {
  const years = t.from !== undefined || t.to !== undefined
  const spoken = t.period || (t.from !== undefined ? (t.from === t.to ? String(t.from) : `${t.from} to ${t.to}`) : '')
  return (
    <section className={s.figures}>
      <p className={`${s.title} ${s.pass}`}>{ABOVE[t.kind] || 'Every season'}</p>
      {(years || t.count) && (
        <div className={s.years}>
          {years && <p className={s.sr}>{spoken.replace('–', ' to ')}</p>}
          <Figure kind="from" label="From" value={t.from} {...drums} />
          <Figure kind="to" label="To" value={t.to} {...drums} />
          {t.count && (
            <>
              <p className={s.sr}>{`${t.count.label}: ${t.count.n} ${t.count.hint}`}</p>
              <Figure kind="count" label={t.count.label} value={t.count.n} places={Math.max(2, String(t.count.n).length)} {...drums} />
            </>
          )}
        </div>
      )}
      <div className={`${s.club} ${s.pass}`}>
        <Lit as="h2" text={t.name} className={s.clubName} data-long={t.name.length > 42 || undefined} />
        {t.role && (
          <p className={s.role} dir="auto">
            {t.role}
          </p>
        )}
        {t.url && (
          <p>
            <Away href={t.url}>{plainUrl(t.url)}</Away>
          </p>
        )}
      </div>
      <Idle />
    </section>
  )
}

function Fixture({ p, id, friendly }) {
  const points = p.highlights || []
  return (
    <li className={s.fixture} id={id} tabIndex={-1}>
      <h3 className={s.fixName} dir="auto">
        <Lit text={p.name} />
      </h3>
      {(p.when || friendly) && <p className={s.when}>{friendly ? 'Friendly: a side project' : p.when}</p>}
      {p.description && <p dir="auto">{p.description}</p>}
      <Points items={points} />
      {p.keywords?.length > 0 && (
        <p className={s.quiet} dir="auto">
          {p.keywords.join(', ')}
        </p>
      )}
      {p.url && (
        <p>
          <Away href={p.url}>{plainUrl(p.url)}</Away>
        </p>
      )}
    </li>
  )
}

const Turnstile = () => (
  <svg viewBox="0 0 34 34" width="34" height="34" aria-hidden="true">
    <path d="M6 3v28M28 3v28" stroke="currentColor" strokeWidth="3" />
    <path d="M17 17V5M17 17l10 6M17 17L7 23" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    <circle cx="17" cy="17" r="3.500" fill="currentColor" />
  </svg>
)

function body(t) {
  if (t.kind === 'squad')
    return [
      'Team sheet',
      <ul key="b" className={s.sheet}>
        {t.lines.map((g, i) => (
          <li key={i}>
            <h3 className={s.line} dir="auto">
              {g.name}
            </h3>
            {g.keywords.length > 0 && (
              <ul>
                {g.keywords.map((k, n) => (
                  <Lit key={n} as="li" text={k} />
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>,
    ]
  if (t.kind === 'academy')
    return [
      'Trained at',
      <ul key="b" className={s.schools}>
        {t.schools.map((e, i) => (
          <li key={i}>
            <h3 className={s.fixName} dir="auto">
              <Lit text={e.institution} />
            </h3>
            {e.study && <p dir="auto">{e.study}</p>}
            {e.when && <p className={s.when}>{e.when}</p>}
            {e.url && (
              <p>
                <Away href={e.url}>{plainUrl(e.url)}</Away>
              </p>
            )}
          </li>
        ))}
      </ul>,
    ]
  if (t.kind === 'cup-runs')
    return [
      'Fixture list',
      <ul key="b" className={s.fixtures}>
        {t.fixtures.map((p, i) => (
          <Fixture key={i} p={p} id={`fixture-${i}`} />
        ))}
        {t.side && <Fixture p={t.side} friendly />}
      </ul>,
    ]
  if (t.kind === 'ticket-office')
    return [
      'This way in',
      <ul key="b" className={s.gates}>
        {t.links.map((l, i) => (
          <li key={i}>
            <a href={l.href}>
              <Turnstile />
              <span>
                <b>{l.label}</b>
                <span>
                  {l.text.split(/(?<=[/@])/).map((bit, n) => (
                    <Fragment key={n}>
                      {bit}
                      <wbr />
                    </Fragment>
                  ))}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>,
    ]
  if (t.kind === 'season' && (t.longRole || t.summary.length || t.points.length))
    return [
      'Match report',
      <div key="b" className={s.report}>
        {t.longRole && (
          <p className={s.role} dir="auto">
            {t.longRole}
          </p>
        )}
        <Paras text={t.summary} className={s.lead} />
        <Points items={t.points} />
      </div>,
    ]
  return null
}

// the part of a panel nothing is written on: dots, none of them lit
const Idle = () => <div className={s.idle} aria-hidden="true" />

function Report({ parts, notes }) {
  const box = useRef(null)
  const [scrolls, setScrolls] = useState(false)
  const [ended, setEnded] = useState(false)
  useEffect(() => {
    const el = box.current
    const look = () => {
      setScrolls(el.scrollHeight > el.clientHeight + 2)
      setEnded(el.scrollTop + el.clientHeight > el.scrollHeight - 8)
    }
    el.addEventListener('scroll', look, { passive: true })
    const watch = new ResizeObserver(look)
    watch.observe(el)
    for (const c of el.children) watch.observe(c)
    return () => {
      watch.disconnect()
      el.removeEventListener('scroll', look)
    }
  }, [])
  const label = parts?.[0] || notes[0].title
  return (
    <div className={s.paper} data-more={(scrolls && !ended) || undefined}>
      <div ref={box} className={`${s.scroll} ${s.pass}`} {...(scrolls && { tabIndex: 0, role: 'region', 'aria-label': label })}>
        {parts && (
          <div>
            <p className={s.title}>{parts[0]}</p>
            {parts[1]}
          </div>
        )}
        {notes?.map((n, i) => (
          <div key={i} className={s.notes}>
            <h3 className={s.title}>{n.title}</h3>
            <Paras text={n.text} />
          </div>
        ))}
      </div>
      <Idle />
    </div>
  )
}

export default function Panels({ t, skills, state, memory, onFixture, onSquad, onCups }) {
  const drums = { live: state === 'live', memory }
  const parts = body(t)
  const right = parts || t.notes?.length ? <Report parts={parts} notes={t.notes} /> : null
  const left = t.kind !== 'notes' && <Figures t={t} {...drums} />
  const squad = t.kind === 'season' && skills.length > 0
  const played = t.played?.length > 0 && onFixture
  return (
    <div
      className={s.panels}
      id={`panel-${t.id}`}
      role="tabpanel"
      aria-labelledby={`tab-${t.id}`}
      tabIndex={state === 'live' ? 0 : -1}
      data-state={state}
      data-alone={!(left && right) || undefined}
      data-kind={t.kind}
    >
      {left}
      {right}
      {(squad || played || t.strip) && (
        <div className={s.strip}>
          <div className={`${s.stripIn} ${s.pass}`}>
            {played && (
              <div className={s.played}>
                <p className={s.title}>Played in</p>
                <ul>
                  {t.played.slice(0, t.played.length > 4 ? 3 : 4).map((p) => (
                    <li key={p.n}>
                      <button type="button" onClick={() => onFixture(p.n)}>
                        <Lit text={p.name} />
                        {p.when && <small>{p.when}</small>}
                      </button>
                    </li>
                  ))}
                  {t.played.length > 4 && (
                    <li>
                      <button type="button" className={s.more} onClick={onCups}>
                        The rest, in Cup Runs
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            )}
            {squad && (
              <div className={s.lines}>
                <p className={s.title}>Squad</p>
                <dl>
                  {skills.slice(0, 4).map((g, i) => (
                    <div key={i}>
                      <dt dir="auto">{g.name}</dt>
                      {g.keywords.length > 0 && <dd dir="auto">{g.keywords.join(', ')}</dd>}
                    </div>
                  ))}
                </dl>
                {skills.length > 4 && (
                  <button type="button" className={s.more} onClick={onSquad}>
                    The whole squad
                  </button>
                )}
              </div>
            )}
            {t.strip && (
              <div className={s.word}>
                <h3 className={s.title}>{t.strip.title}</h3>
                <div>
                  <Paras text={t.strip.text} />
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
