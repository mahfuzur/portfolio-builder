// The printed page beside the set. Its front is the index: one line for each channel. Its back holds whatever
// the twelve stops had no room for. Before the scripts arrive, or without them, it carries every caption too.
import { useState } from 'react'
import { inWords, mend } from './model'
import s from './tv.module.css'
import { unbroken } from './Words'

const label = (c) => `Channel ${c.n}, ${c.title}${c.part ? `, ${c.part.toLowerCase()}` : ''}`

// one item in print: its cards joined up again
function Entry({ cards }) {
  const [c] = cards
  // a job is known by its title and employer, everything else by its name or its question
  const head = c.ask || (['stand', 'diagram'].includes(c.type) ? c.name : [c.title, c.by].filter(Boolean).join(', '))
  const notes = c.type === 'station' && c.item === 1 ? c.label : cards.flatMap((x) => x.labels || []).concat(c.tags || [])
  const links = cards.flatMap((x) => x.links || [])
  return (
    <>
      {head && (
        <h4 dir="auto">
          {c.url ? <a href={c.url}>{head}</a> : head}
          {c.when && <span className={s.when}>{c.when}</span>}
        </h4>
      )}
      {c.line && <p dir="auto">{c.line}</p>}
      {notes.length > 0 && <p dir="auto">{notes.join(', ')}</p>}
      {mend(cards.flatMap((x) => x.text || [])).map((t, i) => (
        <p key={i} dir="auto">
          {t}
        </p>
      ))}
      {c.where && <p>{c.where}</p>}
      {links.length > 0 && (
        <ul>
          {links.map(([k, text, href], i) => (
            <li key={i}>
              {k}: <a href={href}>{text}</a>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
function Cards({ cards }) {
  const items = []
  for (const c of cards) {
    if (c.type === 'title') continue
    const last = items[items.length - 1]
    // an address runs over several cards but is one address
    if (last && (last[0].item === c.item || c.type === 'address')) last.push(c)
    else items.push([c])
  }
  return items.map((group, i) => <Entry key={i} cards={group} />)
}

export default function Listings({ m, at, tune, live, open, setOpen, handle, first }) {
  const [over, setOver] = useState(false)
  const n = m.channels.length
  const printed = m.printed.reduce((t, p) => t + p.count, 0)
  return (
    <aside className={s.listings} aria-label="Printed listings">
      <header>
        <h1 dir="auto" data-long={m.name.length > 24 ? '' : undefined}>
          {unbroken(m.name, 20)}
        </h1>
        <p className={s.today}>{n === 1 ? 'One channel, day and night' : `On ${inWords(n)} channels, day and night`}</p>
        <button ref={handle} type="button" className={s.handle} aria-expanded={open} aria-controls="tv-listings" onClick={() => setOpen(!open)}>
          {open ? 'Close' : 'Listings'}
        </button>
      </header>
      <div id="tv-listings" className={s.page}>
        {over && live ? (
          <div className={s.back} tabIndex={0} role="region" aria-label="More, in print only">
            {m.printed.map((p) => (
              <section key={p.plain}>
                <h3>{p.plain}, in print only</h3>
                <Cards cards={p.cards} />
              </section>
            ))}
          </div>
        ) : (
          <nav aria-label="Channels">
            <ol data-many={n > 8 ? '' : undefined} style={{ '--rows': Math.ceil(n / 2) }}>
              {m.channels.map((c, i) => (
                <li key={c.n}>
                  <a
                    ref={i === at ? first : undefined}
                    href={`#channel-${c.n}`}
                    aria-current={i === at ? 'true' : undefined}
                    aria-label={`${label(c)}: ${c.plain}. ${c.billing}`}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey) return
                      e.preventDefault()
                      tune(i)
                      if (open) setOpen(false)
                    }}
                  >
                    <span className={s.num}>{c.n}</span>
                    <span className={s.what}>
                      <b>
                        {c.title}
                        {c.part && <i>, {c.part.toLowerCase()}</i>}
                      </b>
                      <small dir="auto">{c.kind === 'about' || c.kind === 'contact' || c.kind === 'talk' ? [c.plain, c.billing].filter(Boolean).join('. ') : `${c.plain}. ${c.billing}`}</small>
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}
        {printed > 0 && live && (
          <button type="button" className={s.turn} onClick={() => setOver(!over)}>
            {over ? 'Back to the channels' : `Over the page: ${printed} more`}
          </button>
        )}
        <p className={s.tips}>
          <span>Turn the knob, or press Up, Down or a number.</span> <span>Space, or a press on the glass, brings the next card.</span>
        </p>
        {!live && (
          <div className={s.printout}>
            {m.channels.map((c) => (
              <section key={c.n} id={`channel-${c.n}`}>
                <h3>{`${c.n}. ${c.title}${c.part ? `, ${c.part.toLowerCase()}` : ''}`}</h3>
                <Cards cards={c.cards} />
              </section>
            ))}
            {m.printed.map((p) => (
              <section key={p.plain}>
                <h3>{p.plain}, in print only</h3>
                <Cards cards={p.cards} />
              </section>
            ))}
          </div>
        )}
      </div>
    </aside>
  )
}
