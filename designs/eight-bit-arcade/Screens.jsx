// The screens that lie over the playfield: level list, story, pause, inventory, table and contact.
import { useEffect, useRef } from 'react'
import { plainUrl } from '../../lib/format'
import { PIP, SIGN } from './art'
import Sprite from './Sprite'
import s from './game.module.css'

// Moves the cursor through a screen's buttons and links, scrolling any long text on the way.
export function steer(box, dir) {
  if (!box) return
  const now = document.activeElement
  const back = dir === 'up' || dir === 'left'
  if (now?.hasAttribute('data-scroll') && (dir === 'up' || dir === 'down')) {
    const room = back ? now.scrollTop : now.scrollHeight - now.clientHeight - now.scrollTop
    if (room > 2) return now.scrollBy(0, (back ? -1 : 1) * Math.min(room, now.clientHeight * 0.4))
  }
  const stops = [...box.querySelectorAll('button, a, [data-scroll]')].filter((e) => !e.hasAttribute('data-scroll') || e.scrollHeight > e.clientHeight + 2)
  const at = stops.indexOf(now)
  const next = at < 0 ? stops.find((e) => e.hasAttribute('data-first')) || stops[0] : stops[Math.max(0, Math.min(stops.length - 1, at + (back ? -1 : 1)))]
  next?.focus()
}

function Screen({ title, note, children, foot, focus, tone, sign, palette }) {
  const ref = useRef(null)
  useEffect(() => {
    if (focus) (ref.current.querySelector('[data-first]') || ref.current.querySelector('button, a'))?.focus()
  }, [focus])
  return (
    <section className={s.screen} data-tone={tone} ref={ref} data-screen="">
      <header>
        <h2 dir="auto">{title}</h2>
        {note && <p dir="auto">{note}</p>}
        {sign && <Sprite rows={SIGN[sign]} palette={palette} scale={note ? 2 : 1} />}
      </header>
      {children}
      {foot && <footer>{foot}</footer>}
    </section>
  )
}

function Row({ first, palette, sign, no, title, sub, on, go }) {
  return (
    <li>
      <button type="button" className={s.row} onClick={go} data-first={first ? '' : undefined}>
        <Sprite rows={SIGN[sign]} palette={palette} />
        <span className={s.rowText}>
          <b dir="auto">
            {no && <i>{no}</i>}
            {title}
          </b>
          {sub && <span dir="auto">{sub}</span>}
        </span>
        {on !== undefined && (
          <>
            <Sprite rows={on ? PIP.on : PIP.off} palette={palette} />
            <span className={s.sr}>{on ? 'cleared' : 'not cleared yet'}</span>
          </>
        )}
      </button>
    </li>
  )
}

export function Select({ m, cleared, at, focus, palette, onLevel, onOpen, onBack }) {
  const level = (l) => <Row key={l.id} first={l.id === at} palette={palette} sign={l.kind} no={l.no} title={l.title} sub={l.sub} on={cleared.has(l.id)} go={() => onLevel(l)} />
  const rest = m.items.length > 0 || m.table.length > 0 || m.links.length > 0
  return (
    <Screen title="Select a level" focus={focus} foot={<button type="button" onClick={onBack}>Title screen</button>}>
      <div className={s.list}>
        {m.main.length > 0 && <ol>{m.main.map(level)}</ol>}
        {m.bonus.length > 0 && (
          <>
            <h3>Bonus levels</h3>
            <ol>{m.bonus.map(level)}</ol>
          </>
        )}
        {rest && (
          <>
            {m.levels.length > 0 && <h3>And</h3>}
            <ul>
              {m.items.length > 0 && <Row first={at === 'items'} palette={palette} sign="items" title="Inventory" sub="Every skill, by area" go={() => onOpen('items')} />}
              {m.table.length > 0 && <Row first={at === 'table'} palette={palette} sign="table" title="Achievements" sub="By year" go={() => onOpen('table')} />}
              {m.links.length > 0 && <Row first={at === 'contact'} palette={palette} sign="contact" title="Contact" sub={m.links.map((l) => l.kind).join(', ')} go={() => onOpen('contact')} />}
            </ul>
          </>
        )}
      </div>
    </Screen>
  )
}

const Lines = ({ lines }) => {
  if (!lines.length) return null
  if (!lines.some((l) => l.tag)) return <p dir="auto">{lines.map((l) => l.text).join(' ')}</p>
  // a tag that says the same as the one before it is not repeated
  return lines.map((l, i) => (
    <p key={i} dir="auto">
      {l.tag && l.tag !== lines[i - 1]?.tag && <b>{l.tag}</b>}
      {l.text}
    </p>
  ))
}

function Story({ level, got = level.lines.length }) {
  const whole = got >= level.lines.length
  return (
    <>
      <Lines lines={level.lines.slice(0, got)} />
      {whole && <Lines lines={level.extra} />}
      {whole && level.keywords?.length > 0 && <p className={s.dim} dir="auto">{level.keywords.join(', ')}</p>}
      {whole && level.url && (
        <p>
          <a href={level.url}>{plainUrl(level.url)}</a>
        </p>
      )}
    </>
  )
}

const Scroll = ({ children, label }) => (
  <div className={s.scroll} data-scroll="" tabIndex={0} role="region" aria-label={label}>
    {children}
  </div>
)

export function Clear({ level, palette, next, focus, onNext, onSelect, onAgain }) {
  return (
    <Screen
      title={level.title}
      note={['Level clear', level.sub].filter(Boolean).join('. ')}
      tone="g"
      sign={level.kind}
      palette={palette}
      focus={focus}
      foot={
        <>
          <button type="button" onClick={onNext} data-first="">
            {next}
          </button>
          <button type="button" onClick={onSelect}>
            Levels
          </button>
          <button type="button" onClick={onAgain}>
            Again
          </button>
        </>
      }
    >
      <Scroll label={`${level.title}, the full story`}>
        <Story level={level} />
      </Scroll>
    </Screen>
  )
}

export function Pause({ m, palette, level, got, cleared, focus, onResume, onSelect, onRead, onContact }) {
  const others = m.levels.filter((l) => l !== level && cleared.has(l.id))
  const seen = got > 0 || cleared.has(level.id)
  return (
    <Screen
      title="Paused"
      note={seen || others.length ? 'Collected so far' : 'Nothing collected yet'}
      tone="c"
      sign={level.kind}
      palette={palette}
      focus={focus}
      foot={
        <>
          <button type="button" onClick={onResume} data-first="">
            Resume
          </button>
          <button type="button" onClick={onSelect}>
            Levels
          </button>
          <button type="button" onClick={onRead}>
            Read
          </button>
          {m.links.length > 0 && (
            <button type="button" onClick={onContact}>
              Contact
            </button>
          )}
        </>
      }
    >
      <Scroll label="Collected so far">
        {!seen && !others.length && <p>Each token holds one line. Collect a level&rsquo;s set and its full story stays here. &ldquo;Read&rdquo; shows everything at once as plain text.</p>}
        {seen && (
          <div className={s.told}>
            <h3 dir="auto">{level.title}</h3>
            <Story level={level} got={cleared.has(level.id) ? undefined : got} />
          </div>
        )}
        {others.map((l) => (
          <div key={l.id} className={s.told}>
            <h3 dir="auto">{l.title}</h3>
            {l.sub && <p className={s.dim} dir="auto">{l.sub}</p>}
            <Story level={l} />
          </div>
        ))}
      </Scroll>
    </Screen>
  )
}

export function Items({ m, cleared, palette, focus, onBack }) {
  const all = m.items.reduce((n, g) => n + g.items.length, 0)
  const won = m.main.filter((l) => cleared.has(l.id)).length
  const lit = m.main.length ? Math.floor((all * won) / m.main.length) : all
  let n = 0
  return (
    <Screen
      title="Inventory"
      note={lit === all ? `All ${all} lit` : `${lit} of ${all} lit. Each level cleared lights more.`}
      tone="r"
      sign="items"
      palette={palette}
      focus={focus}
      foot={
        <button type="button" onClick={onBack} data-first="">
          Back
        </button>
      }
    >
      <Scroll label="Skills by area">
        {m.items.map((g, i) => (
          <div key={i} className={s.shelf}>
            {g.name && <h3 dir="auto">{g.name}</h3>}
            <ul>
              {g.items.map((t, j) => {
                const on = n++ < lit
                return (
                  <li key={j} data-on={on ? '' : undefined}>
                    <Sprite rows={on ? PIP.on : PIP.off} palette={palette} />
                    <span dir="auto">{t}</span>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </Scroll>
    </Screen>
  )
}

export function Rows({ rows }) {
  return (
    <table className={s.table}>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} data-n={i % 4}>
            {rows.some((x) => x.when) && <th scope="row">{r.when}</th>}
            <td dir="auto">{r.text}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function Table({ m, palette, focus, onBack }) {
  return (
    <Screen
      title="Achievements"
      sign="table"
      palette={palette}
      focus={focus}
      foot={
        <button type="button" onClick={onBack} data-first="">
          Back
        </button>
      }
    >
      <Scroll label="Achievements by year">
        <Rows rows={m.table} />
      </Scroll>
    </Screen>
  )
}

export function Continue({ m, palette, open, focus, onYes, onNo, onSelect }) {
  // with no links to show, the last level simply ends the game
  if (!m.links.length)
    return (
      <section className={`${s.screen} ${s.continue}`} data-screen="">
        <Ask focus={focus} title="All clear" text="That was the last level." yes="Play again" no="Levels" onYes={onNo} onNo={onSelect} />
      </section>
    )
  if (!open)
    return (
      <section className={`${s.screen} ${s.continue}`} data-screen="">
        <Ask focus={focus} title="Continue?" text="That was the last level. Yes shows where to write." yes="Yes" no="No" onYes={onYes} onNo={onNo} />
      </section>
    )
  return (
    <Screen
      title="Contact"
      tone="g"
      sign="contact"
      palette={palette}
      focus={focus}
      foot={
        <>
          <button type="button" onClick={onSelect}>
            Levels
          </button>
          <button type="button" onClick={onNo}>
            Title
          </button>
        </>
      }
    >
      <ul className={s.links}>
        {m.links.map((l, i) => (
          <li key={i}>
            <a href={l.href} data-first={i ? undefined : ''}>
              <b dir="auto">{l.kind}</b>
              <span dir="ltr">{l.text}</span>
            </a>
          </li>
        ))}
      </ul>
    </Screen>
  )
}

function Ask({ focus, title, text, yes, no, onYes, onNo }) {
  const first = useRef(null)
  useEffect(() => {
    if (focus) first.current.focus()
  }, [focus])
  return (
    <>
      <h2>{title}</h2>
      <p>{text}</p>
      <div className={s.ask}>
        <button type="button" ref={first} onClick={onYes} data-first="">
          {yes}
        </button>
        <button type="button" onClick={onNo}>
          {no}
        </button>
      </div>
    </>
  )
}
