// What lies on top of the sheet or stands in for it: the title block, the key, the line view and the plain list.
import { Story } from './Card'
import { Hint, Symbol, Tab, lineStyle } from './Marks'
import s from './transit.module.css'

export function Title({ model }) {
  return (
    <header className={s.title}>
      <h1 dir="auto">{model.name}</h1>
      {model.label && <p className={s.label} dir="auto">{model.label}</p>}
      {model.line && <p className={s.line} dir="auto">{model.line}</p>}
      {model.lines.length > 0 && (
        <span className={s.stripes} aria-hidden="true">
          {model.lines.map((l) => (
            <i key={l.i} style={lineStyle(l)} />
          ))}
        </span>
      )}
    </header>
  )
}

const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

export function Key({ model, picked, pick, showLine, close, crossed }) {
  const symbols = model.groups.filter((g) => g.symbol >= 0)
  const rest = model.groups.filter((g) => g.symbol < 0)
  const rings = model.stops.some((x) => x.ring && x.kind !== 'here' && x.kind !== 'contact' && x.kind !== 'next')
  const [a, b] = [model.lines[0]?.color || 'var(--ink)', model.lines[1]?.color || 'var(--ink)']
  return (
    <section className={s.key} aria-label="Key to the map">
      <div className={s.keyTop}>
        <h2>Key</h2>
        <button type="button" className={s.close} onClick={close} aria-label="Close the key">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M2 2l12 12M14 2L2 14" />
          </svg>
        </button>
      </div>
      {model.lines.length > 0 && (
        <ul className={s.keyLines}>
          {model.lines.map((l) => (
            <li key={l.i}>
              <button type="button" onClick={() => showLine(l.i)} style={lineStyle(l)} data-dashed={l.dashed || undefined}>
                <i aria-hidden="true" />
                <span dir="auto">{l.name}</span>
                <small dir="ltr">{count(l.own.length, 'stop')}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
      {symbols.length > 0 && (
        <div className={s.keySymbols}>
          <h3>Skills named at a stop</h3>
          <ul>
            {symbols.map((g) => (
              <li key={g.symbol}>
                <button type="button" aria-pressed={picked === g.symbol} onClick={() => pick(g.symbol)}>
                  <Symbol n={g.symbol} />
                  <span dir="auto">{g.name}</span>
                  <small>{Object.keys(g.at).length}</small>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <ul className={s.keyMarks}>
        {model.lines.length > 0 && (
          <li>
            <Hint kind="tick" a={a} /> A stop on one line
          </li>
        )}
        {rings && (
          <li>
            <Hint kind="ring" a={a} b={b} /> Lines share a stop
          </li>
        )}
        {crossed && (
          <li>
            <Hint kind="pass" a={a} b={b} /> Lines pass, and do not meet
          </li>
        )}
        {model.lines.length > 0 && (
          <li>
            <Hint kind="pale" a={a} /> Inked as far as you have been
          </li>
        )}
        <li>
          <Hint kind="plan" /> Not built yet
        </li>
      </ul>
      {rest.length > 0 && symbols.length > 0 && (
        <p className={s.keyNote} dir="auto">
          Named at no stop: {rest.map((g) => g.name).join(', ')}
        </p>
      )}
      <p className={s.keyNote} dir="auto">Stops are evenly spaced, whatever the years between them.</p>
    </section>
  )
}

// One line at a time, straightened out.
export function LineView({ model, line, show, travel, close, here }) {
  const l = model.lines[line]
  return (
    <section className={s.lineView} aria-label="Line view" style={lineStyle(l)}>
      <div className={s.keyTop}>
        <h2 tabIndex={-1}>Line view</h2>
        <button type="button" className={s.close} onClick={close} aria-label="Close the line view">
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M2 2l12 12M14 2L2 14" />
          </svg>
        </button>
      </div>
      {model.lines.length > 1 && (
        <div className={s.pickLine} role="group" aria-label="Choose a line">
          {model.lines.map((x) => (
            <button key={x.i} type="button" aria-pressed={x.i === line} onClick={() => show(x.i)} style={lineStyle(x)} dir="auto">
              {x.name}
            </button>
          ))}
        </div>
      )}
      <ol className={s.stopsOf} data-dashed={l.dashed || undefined}>
        {l.stops.map((id) => {
          const x = model.byId[id]
          const others = x.lines.filter((i) => i !== line)
          return (
            <li key={id} data-ring={x.lines.length > 1 || x.kind === 'here' || undefined} data-plan={x.kind === 'next' || undefined}>
              <button type="button" onClick={(e) => travel(id, line, e)} aria-current={here === id || undefined}>
                <i aria-hidden="true" />
                <span>
                  <b dir="auto">{x.name}</b>
                  {x.kind === 'here' ? <small>You are here</small> : (x.when || x.role) && <small dir="auto">{[x.when, x.role].filter(Boolean).join(' · ')}</small>}
                </span>
                {others.length > 0 && x.meets.length > 0 && (
                  <em>
                    {others.map((i) => (
                      <Tab key={i} line={model.lines[i]} />
                    ))}
                  </em>
                )}
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

// Every line and every stop as plain nested lists. Screen readers always have this. It is the whole page when
// scripts are off or the page is printed, and anybody can open it in place of the map. While the map is showing
// the list is out of sight, so its links are kept out of the Tab order (`quiet`).
export function Lists({ model, back, quiet }) {
  const [here, ...ends] = model.stops.filter((x) => ['here', 'contact', 'next'].includes(x.kind))
  const said = Boolean(here.role || here.where || here.summary || here.why || here.how || model.groups.length)
  return (
    <section className={s.lists} aria-label="Every line and stop">
      {back}
      {said && (
        <section>
          <h2>You are here</h2>
          <Story stop={here} model={model} quiet={quiet} />
        </section>
      )}
      {model.lines.map((l) => (
        <section key={l.i} style={lineStyle(l)}>
          <h2>
            <Tab line={l} /> <span dir="ltr">{count(l.own.length, 'stop')}, the first one first</span>
          </h2>
          <ol className={s.listStops} data-dashed={l.dashed || undefined}>
            {l.stops.map((id) => {
              const x = model.byId[id]
              const mine = l.own.includes(id)
              const first = model.lines.find((k) => k.own.includes(id))
              const why = x.meets.find((m) => m.line === l.i)
              return (
                <li key={id} data-ring={x.lines.length > 1 || undefined}>
                  <h3 dir="auto">{x.kind === 'here' ? `You are here: ${x.name}` : x.name}</h3>
                  {mine && first === l && <Story stop={x} model={model} Head="h4" quiet={quiet} />}
                  {mine && first !== l && <p>Shared with {first.name}, where it is told in full.</p>}
                  {!mine && first && (
                    <p>
                      Shared with {first.name}. {why?.with.map((w) => `${model.byId[w.id].name}: ${w.why || 'it belongs with this stop.'}`).join(' ')}
                    </p>
                  )}
                  {x.kind === 'here' && model.lines.length > 1 && <p>All lines meet here.</p>}
                </li>
              )
            })}
          </ol>
        </section>
      ))}
      {ends.map((x) => (
        <section key={x.id}>
          <h2>{x.name}</h2>
          <Story stop={x} model={model} quiet={quiet} />
        </section>
      ))}
    </section>
  )
}
