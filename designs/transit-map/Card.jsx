// What happened at a stop, told the same way on its card and in the plain list.
import { forwardRef } from 'react'
import { paragraphs, plainUrl } from '../../lib/format'
import { Symbol, Tab, lineStyle } from './Marks'
import { firstSentence } from './text'
import s from './transit.module.css'

const Texts = ({ text }) => paragraphs(text).map((p, i) => <p key={i} dir="auto">{p}</p>)
const Points = ({ items }) =>
  items?.length > 0 && (
    <ul className={s.points}>
      {items.map((t, i) => (
        <li key={i} dir="auto">{t}</li>
      ))}
    </ul>
  )

function Skills({ list }) {
  if (!list?.length) return null
  return (
    <ul className={s.used} aria-label="Skills this entry names">
      {list.map((k) => (
        <li key={k.name} dir="auto">
          {k.symbol >= 0 && <Symbol n={k.symbol} />}
          {k.name}
        </li>
      ))}
    </ul>
  )
}

// `go` is given on the card only: there a name is a button that travels to its stop.
export function Story({ stop, model, go, Head = 'h3', quiet }) {
  const skip = quiet ? -1 : undefined
  const Name = ({ id }) => {
    const e = model.byId[id]
    if (!go) return <b dir="auto">{e.name}</b>
    return (
      <button type="button" className={s.goto} onClick={() => go(id)} dir="auto">
        {e.name}
      </button>
    )
  }

  if (stop.kind === 'here')
    return (
      <>
        {[stop.role, stop.where].filter(Boolean).map((t, i) => (
          <p key={i} className={s.sub} dir="auto">{t}</p>
        ))}
        <Texts text={stop.summary} />
        {stop.why && (
          <>
            <Head className={s.head}>Why I do this</Head>
            <Texts text={stop.why} />
          </>
        )}
        {stop.how && (
          <>
            <Head className={s.head}>How I work</Head>
            <Texts text={stop.how} />
          </>
        )}
        {model.groups.length > 0 && (
          <>
            <Head className={s.head}>Skills</Head>
            <ul className={s.groups}>
              {model.groups.map((g, i) => (
                <li key={i} dir="auto">
                  <b>
                    {g.symbol >= 0 && <Symbol n={g.symbol} />}
                    {g.name}
                  </b>
                  {g.keywords.length > 0 && <span>{g.keywords.join(', ')}</span>}
                </li>
              ))}
            </ul>
          </>
        )}
        {go && model.lines.length > 0 && (
          <>
            <Head className={s.head}>{model.lines.length > 1 ? 'The lines that meet here' : 'The line so far'}</Head>
            <ul className={s.branches}>
              {model.lines.map((l) => (
                <li key={l.i}>
                  <Tab line={l} />
                  <span dir="ltr">
                    {l.own.length} {l.own.length === 1 ? 'stop' : 'stops'}, from <Name id={l.stops[0]} />
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </>
    )

  if (stop.kind === 'contact')
    return (
      <ul className={s.links}>
        {stop.links.map((l, i) => (
          <li key={i}>
            <a href={l.href} tabIndex={skip}>
              <span dir="auto">{l.name}</span>
              <b dir="ltr">{l.text}</b>
            </a>
          </li>
        ))}
      </ul>
    )

  if (stop.kind === 'next') return <Texts text={stop.summary} />

  const visitors = stop.meets.filter((m) => !m.own)
  const sides = stop.meets.filter((m) => m.own)
  return (
    <>
      {(stop.role || stop.when) && (
        <p className={s.sub}>
          {stop.role && <span dir="auto">{stop.role}</span>}
          {stop.when && <i dir="ltr">{stop.when}</i>}
        </p>
      )}
      {sides.length > 1 && <p className={s.why}>This entry belongs to {sides.map((m) => model.lines[m.line].name).join(' and ')}.</p>}
      <Texts text={stop.summary} />
      <Points items={stop.points} />
      {stop.tags.length > 0 && <p className={s.tags} dir="auto">{stop.tags.join(', ')}</p>}
      {stop.url && (
        <p>
          <a className={s.out} href={stop.url} dir="ltr" tabIndex={skip}>
            {plainUrl(stop.url)}
          </a>
        </p>
      )}
      <Skills list={stop.skills} />
      {stop.from && (
        <div className={s.origin}>
          {stop.kind === 'study' ? 'Meets' : 'Came from'} <Name id={stop.from.id} />
          {stop.from.why && <p className={s.why} dir="auto">{stop.from.why}</p>}
        </div>
      )}
      {visitors.map((m) => (
        <section key={m.line} className={s.side} style={lineStyle(model.lines[m.line])}>
          <Head className={s.sideHead}>
            <Tab line={model.lines[m.line]} /> <span>{m.with.some((w) => model.byId[w.id].kind === 'study') ? 'at the same time' : 'came from here'}</span>
          </Head>
          <ul>
            {m.with.map((w) => {
              const e = model.byId[w.id]
              return (
                <li key={w.id}>
                  <Name id={w.id} /> {e.when && <i dir="ltr">{e.when}</i>}
                  {(e.summary || e.role) && <p dir="auto">{firstSentence(e.summary) || e.role}</p>}
                  {w.why && <p className={s.why} dir="auto">{w.why}</p>}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}

// The head of a card is a short piece of the line it lies on: the stop before, this one, and the next.
function Strip({ model, stop, line, travel }) {
  const list = line ? line.stops : model.stops.map((x) => x.id)
  const k = list.indexOf(stop.id)
  const [back, on] = [list[k - 1], list[k + 1]].map((id) => id && model.byId[id])
  return (
    <div className={s.strip} data-first={!back || undefined} data-last={!on || undefined} data-ring={(stop.ring && stop.kind !== 'next') || stop.kind === 'here' || undefined} data-plan={stop.kind === 'next' || undefined}>
      <span className={s.stripLine} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <button type="button" onClick={() => back && travel(back.id)} aria-disabled={!back || undefined} data-to="back">
        <small>{back ? 'Previous' : 'First stop'}</small>
        <span dir="auto">{back ? back.name : ''}</span>
      </button>
      <button type="button" onClick={() => on && travel(on.id)} aria-disabled={!on || undefined} data-to="on">
        <small>{on ? 'Next' : 'Last stop'}</small>
        <span dir="auto">{on ? on.name : ''}</span>
      </button>
    </div>
  )
}

export const Card = forwardRef(function Card({ stop, line, model, travel, change, close, style, away }, ref) {
  // past the last stop there is only one way on, so there is nothing to change to
  const others = stop.kind === 'next' ? [] : stop.lines.filter((i) => i !== line?.i)
  return (
    <section ref={ref} className={s.card} style={{ ...lineStyle(line), ...style }} aria-label={stop.name} data-away={away || undefined}>
      <div className={s.cardTop}>
        {line ? <Tab line={line} /> : <span />}
        <button type="button" className={s.close} onClick={close} aria-label="Close this card">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M2 2l12 12M14 2L2 14" />
          </svg>
        </button>
      </div>
      <Strip model={model} stop={stop} line={line} travel={travel} />
      <div className={s.story} tabIndex={-1}>
        <h2 tabIndex={-1} dir="auto">{stop.name}</h2>
        <Story stop={stop} model={model} go={travel} />
      </div>
      {others.length > 0 && (
        <div className={s.change}>
          <span>Change to</span>
          {others.map((i) => (
            <button key={i} type="button" onClick={() => change(i)} style={lineStyle(model.lines[i])} dir="auto">
              {model.lines[i].name}
            </button>
          ))}
        </div>
      )}
    </section>
  )
})
