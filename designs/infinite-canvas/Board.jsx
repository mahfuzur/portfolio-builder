// What is written on the board, in reading order. The same markup is the plain page: only the stylesheet differs.
import { Fragment, memo } from 'react'
import { plainUrl } from '../../lib/format'
import s from './canvas.module.css'

const cx = (...a) => a.filter(Boolean).join(' ')

// Marker lines, drawn from the plan. Nothing in them is needed to follow the text: the notes say the same in words.
function Ink({ paths, labels = [] }) {
  const draw = (p, i) => <path key={i} d={p.d} className={s[p.kind]} data-tone={p.tone} strokeWidth={p.w.toFixed(1)} />
  return (
    <svg className={s.ink} width="1" height="1" aria-hidden="true" focusable="false">
      {paths.filter((p) => p.kind !== 'ring' && p.kind !== 'sketch').map(draw)}
      <g data-fade="near">{paths.filter((p) => p.kind === 'sketch').map(draw)}</g>
      <g data-fade="ring">{paths.filter((p) => p.kind === 'ring').map(draw)}</g>
      <g data-fade="label">
        {labels.map((l, i) => (
          <text key={i} x={l.x} y={l.y} fontSize={l.size} className={s.label} data-tone={l.tone}>
            {l.rows.map((t, n) => (
              <tspan key={n} x={l.x} dy={n ? '0.92em' : '0.74em'}>
                {t}
              </tspan>
            ))}
          </text>
        ))}
      </g>
    </svg>
  )
}

function Notes({ id, of, notes, live, onNote }) {
  if (!notes.length) return null
  const count = notes.length === 1 ? '1 note' : `${notes.length} notes`
  return (
    <div className={s.margin}>
      {live && (
        <button type="button" className={s.closer} data-goto={`note:${id}`} data-fade="hint" data-of={id} onClick={() => onNote(id)} aria-label={`Go closer: ${count} on ${of}`}>
          {count}
        </button>
      )}
      <ul className={s.notes} data-notes={id} data-fade="note" data-of={id}>
        {notes.map((n, i) => (
          <li key={i}>
            {n.lead && <b>{n.lead}: </b>}
            {n.text}
          </li>
        ))}
      </ul>
    </div>
  )
}

// From far off a card is only its name, lettered as large as the card allows. It gives way to the card itself.
const Headline = ({ text, kind }) => (
  <span className={s.headline} data-headline="" data-fade={kind} aria-hidden="true">
    <span>
      <span>{text}</span>
    </span>
  </span>
)

const Paras = ({ list }) => list.map((t, i) => <p key={i}>{t}</p>)

function Card({ c, live, onNote }) {
  const id = `ic-${c.id}`
  const small = c.role || c.when || c.text.length > 0
  return (
    <article className={cx(s.card, !c.notes.length && s.bare)} data-card={c.id} data-goto={`card:${c.id}`} tabIndex={live ? 0 : undefined} aria-labelledby={id}>
      {live && <Headline text={c.name} kind="far" />}
      {c.parts?.length > 0 && (
        <ul className={s.sketch} data-sketch={c.id} data-fade="near" data-of={c.id} aria-label="Made of">
          {c.parts.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      )}
      <h3 id={id} data-fade="near" data-of={c.id}>
        {c.name}
      </h3>
      {small && (
        <div className={s.main} data-fade="card" data-of={c.id}>
          <div className={s.fine} data-fade="fine">
            {(c.role || c.when) && (
              <p className={s.meta}>
                {c.role && <strong>{c.role}</strong>} {c.when && <span className={cx(s.when, c.now && s.now)}>{c.when}</span>}
              </p>
            )}
            <Paras list={c.text} />
          </div>
        </div>
      )}
      {c.url && (
        <p className={s.address} data-fade="near" data-of={c.id}>
          <a href={c.url} aria-label={`${c.name}: ${plainUrl(c.url)}`}>
            {plainUrl(c.url)}
          </a>
        </p>
      )}
      <Notes id={c.id} of={c.name} notes={c.notes} live={live} onNote={onNote} />
    </article>
  )
}

function Loop({ c, live, onNote }) {
  const id = `ic-${c.id}`
  return (
    <article className={s.loopBox} data-card={c.id} data-goto={`card:${c.id}`} tabIndex={live ? 0 : undefined} aria-labelledby={c.name ? id : undefined} aria-label={c.name ? undefined : 'Skills'}>
      {live && c.name && <Headline text={c.name} kind="farloop" />}
      {c.name && (
        <h3 id={id} data-fade="words" data-of={c.id}>
          {c.name}
        </h3>
      )}
      <ul className={s.words} data-fade="words" data-of={c.id}>
        {c.words.map((w, i) => (
          <li key={i} className={w.linked ? s.linked : undefined}>
            <span>{w.text}</span>
          </li>
        ))}
      </ul>
      <Notes id={c.id} of={c.name || 'these skills'} notes={c.notes} live={live} onNote={onNote} />
    </article>
  )
}

function Board({ model, plan, live, cols, onZone, onNote }) {
  const { me, clusters } = model
  return (
    <>
      {live && plan && <Ink paths={plan.under} />}
      <header className={s.me} data-zone="me">
        <h1 data-fade="title" data-of="me">
          {me.name}
        </h1>
        {(me.role || me.where) && (
          <p className={s.role} data-fade="line">
            {me.role && <span>{me.role}</span>}
            {me.where && <span className={s.where}>{me.where}</span>}
          </p>
        )}
        {me.sentence && (
          <p className={s.sentence} data-sentence="" data-size={me.sentence.length > 300 ? 'long' : me.sentence.length > 150 ? 'mid' : undefined} data-fade="line" data-of="me">
            {me.sentence}
          </p>
        )}
        {(me.paras.length > 0 || me.notes.length > 0) && (
          <div className={s.closerIn} data-paras="">
            {me.paras.length > 0 && (
              <div className={s.main} data-fade="card" data-of="me">
                <div className={s.fine} data-fade="fine">
                  <Paras list={me.paras} />
                </div>
              </div>
            )}
            <Notes id="me" of={me.name} notes={me.notes} live={live} onNote={onNote} />
          </div>
        )}
      </header>

      {clusters.map((c) => (
        <section key={c.id} className={cx(s.zone, s[c.id])} data-zone={c.id} data-tone={c.id} aria-labelledby={`ic-${c.id}`} style={live ? { '--cols': cols(c.id, c.items.length) } : undefined}>
          <h2 id={`ic-${c.id}`} data-fade="title" data-of={c.id}>
            {live ? (
              <button type="button" data-goto={`zone:${c.id}`} onClick={() => onZone(c.id)}>
                {c.title}
              </button>
            ) : (
              c.title
            )}
          </h2>
          {c.id === 'contact' ? (
            <ul className={s.items} data-items="" data-goto="zone:contact" data-fade="line">
              {c.items.map((x) => (
                <li key={x.id} data-card={x.id}>
                  <a href={x.href}>
                    <b>{x.name}</b> <span>{x.text}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <div className={s.items} data-items="" data-pair={live && cols(c.id, c.items.length) > 1 ? '' : undefined}>
              {c.items.map((x) => (
                <Fragment key={x.id}>{c.id === 'skills' ? <Loop c={x} live={live} onNote={onNote} /> : <Card c={x} live={live} onNote={onNote} />}</Fragment>
              ))}
            </div>
          )}
        </section>
      ))}
      {live && plan && <Ink paths={plan.over} labels={plan.labels} />}
    </>
  )
}

// moving about must never draw the board again
export default memo(Board)
