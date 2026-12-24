// One memo: the sheets it takes, front one first. In the page source it is an article like any other.
import Stamp from './Stamp'
import { Clip } from './Tools'
import s from './letterhead.module.css'

// tracking tightens as a name grows; past that it breaks into two centred lines
const tracking = (name) => {
  const n = [...name].length
  return n <= 16 ? '0.34em' : n <= 22 ? '0.22em' : n <= 30 ? '0.14em' : '0.09em'
}

function Letterhead({ head, first }) {
  const { name, label, where, initials } = head
  const Name = first ? 'h1' : 'p'
  return (
    <header className={s.head} aria-hidden={first ? undefined : true}>
      {initials && (
        <div className={s.ring} aria-hidden="true">
          <span>{initials}</span>
        </div>
      )}
      <Name className={s.name} style={{ '--track': tracking(name) }} dir="auto">
        {name}
      </Name>
      {(label || where) && (
        <p className={s.trade}>
          {label && <span dir="auto">{label}</span>}
          {where && <span dir="auto">{where}</span>}
        </p>
      )}
    </header>
  )
}

function Lines({ memo, head, id }) {
  const rows = [
    ['To', memo.toUrl ? <a href={memo.toUrl}>{memo.to}</a> : memo.to],
    [
      'From',
      <>
        {memo.from}
        {head.initials && (
          <span className={s.initials} aria-hidden="true">
            {head.initials}
          </span>
        )}
      </>,
    ],
    memo.of && ['Of', memo.of],
    memo.date && ['Date', memo.date],
    ['Re', <h2 id={id}>{memo.re}</h2>],
  ].filter(Boolean)
  return (
    <dl className={s.lines}>
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt dir="ltr">{k}:</dt>
          <dd dir="auto">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

const Tick = () => (
  <svg className={s.tick} viewBox="0 0 22 22" width="22" height="22" aria-hidden="true">
    <rect x="3" y="5" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.3" />
    <path d="M5 11l4.5 5.5L20 2.5" fill="none" stroke="var(--pencil)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

function Blocks({ blocks }) {
  // neighbours of one kind make one list
  const runs = []
  blocks.forEach((b) => {
    const last = runs[runs.length - 1]
    if (last && ['point', 'tick', 'link', 'award'].includes(b.t) && last.t === b.t) last.items.push(b)
    else runs.push({ t: b.t, items: [b] })
  })
  return runs.map(({ t, items }, i) => {
    const b = items[0]
    if (t === 'lead') return <p key={i} className={b.carried ? undefined : s.lead} dir="auto">{b.text}</p>
    if (t === 'note') return <p key={i} className={s.under} dir="ltr">{b.text}</p>
    if (t === 'group') return <h3 key={i} className={s.group} dir="auto">{b.text}</h3>
    if (t === 'filed') return <p key={i} className={s.filed} dir={/^[\u0590-\u08ff]/.test(b.text) ? 'rtl' : 'ltr'}>Filed under: {b.text}</p>
    if (t === 'encl') return <p key={i} className={s.encl} dir="ltr">Encl.: <a href={b.href}>{b.text}</a></p>
    if (t === 'slip')
      return (
        <aside key={i} className={s.slip}>
          <Clip className={s.slipClip} />
          <h3>Attachment</h3>
          <p dir="auto">{b.text}</p>
        </aside>
      )
    if (t === 'point')
      return (
        <ol key={i} className={s.points}>
          {items.map((x, n) => (
            <li key={n} value={x.n} className={x.carried ? s.carried : undefined} dir="auto">
              {!x.carried && <span aria-hidden="true">{x.n}.</span>}
              {x.text}
            </li>
          ))}
        </ol>
      )
    if (t === 'tick')
      return (
        <ul key={i} className={s.ticks}>
          {items.map((x, n) => (
            <li key={n}>
              <Tick />
              <span dir="auto">{x.text}</span>
            </li>
          ))}
        </ul>
      )
    if (t === 'award')
      return (
        <ul key={i} className={s.awards}>
          {items.map((x, n) => (
            <li key={n} dir="auto">
              <b>{x.title}</b>
              {x.text && <span>{x.href ? <a href={x.href}>{x.text}</a> : x.text}</span>}
              {x.when && <span>{x.when}</span>}
            </li>
          ))}
        </ul>
      )
    if (t === 'link')
      return (
        <ul key={i} className={s.links}>
          {items.map((x, n) => (
            <li key={n}>
              <span>{x.k}</span>
              <a href={x.href} dir="ltr">{x.text}</a>
            </li>
          ))}
        </ul>
      )
    return <p key={i} dir="auto">{b.text}</p>
  })
}

const CALLS = [
  ['Telephoned'],
  ['Please call back', true],
  ['Came to see you'],
  ['Will call again'],
]

export default function Memo({ memo, index, head, pages, page, live, buried, stamps, today, hint, short, onTurn, refTo }) {
  const id = `lo-${memo.id}`
  const n = pages.length
  const front = Math.min(page, n - 1)
  return (
    <article
      ref={refTo}
      className={`${s.sheet} ${s[memo.kind] || ''} ${short ? s.half : ''}`}
      data-sheet={index}
      aria-labelledby={id}
      tabIndex={live && !buried ? 0 : undefined}
      inert={live && buried}
    >
      {pages.map((blocks, k) => (
        <div key={k} className={s.page} data-front={k === front ? '' : undefined} inert={live && k !== front}>
          {k === 0 ? (
            <>
              {memo.kind === 'phone' ? (
                <p className={s.formHead}>Telephone message</p>
              ) : memo.kind === 'routing' ? (
                <p className={s.formHead}>Routing slip</p>
              ) : (
                <Letterhead head={head} first={index === 0} />
              )}
              {memo.kind === 'carbon' && <p className={s.copy}>Carbon copy</p>}
              <Lines memo={memo} head={head} id={id} />
              {memo.kind === 'phone' && (
                <ul className={s.calls}>
                  {CALLS.map(([text, ticked]) => (
                    <li key={text} aria-hidden={ticked ? undefined : true} data-ticked={ticked ? '' : undefined}>
                      <svg viewBox="0 0 22 22" width="22" height="22" aria-hidden="true">
                        <rect x="3" y="5" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.4" />
                        {ticked && <path d="M5 11l4.5 5.5L20 2.5" fill="none" stroke="var(--pencil)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
                      </svg>
                      {text}
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className={s.running}>
              <span dir="auto">{memo.re}</span>
              <span>Sheet {k + 1}</span>
            </p>
          )}
          <div className={s.body}>
            <Blocks blocks={blocks} />
          </div>
          {k === 0 && stamps && memo.stamp && <Stamp stamp={memo.stamp} today={today} seed={index} />}
          {k === 0 && hint && n === 1 && <p className={s.hint} dir="ltr">{hint}</p>}
        </div>
      ))}
      {n > 1 && <span className={s.staple} aria-hidden="true" />}
      {n > 1 && (
        <button type="button" className={s.turn} onClick={onTurn}>
          {front + 1 < n ? 'Turn over' : 'Back to sheet 1'}
        </button>
      )}
    </article>
  )
}
