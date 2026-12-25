import { useEffect, useMemo, useRef, useState } from 'react'
import { Jost, Londrina_Solid } from 'next/font/google'
import { arrange, COLORS, CROPS, pathOf, PILE } from './papers'
import { caps, isLatin, pieces } from './fit'
import { build } from './model'
import { startSequence } from './sequence'
import s from './title-sequence.module.css'

// The plain fallback faces are left out: a letter Londrina lacks should come from Jost, not from a system face.
const londrina = Londrina_Solid({ subsets: ['latin'], weight: '900', variable: '--font-londrina', adjustFontFallback: false })
const jost = Jost({ subsets: ['latin', 'latin-ext', 'cyrillic'], weight: 'variable', variable: '--font-jost', adjustFontFallback: false })

const hash = (n) => {
  const x = Math.sin(n * 91.7 + 13.1) * 43758.5453
  return x - Math.floor(x)
}
// how tall each letter is cut: uneven, and never the same as its neighbour
const height = (n, from, to) => (from + (((n * 0.618 + hash(n) * 0.35) % 1) * (to - from))).toFixed(3)

// Lettering cut by hand, one letter at a time. Screen readers get the words whole.
function Cut({ text, from = 0.96, to = 1.14, seed = 0, stop, children }) {
  const latin = isLatin(text)
  const shown = latin ? caps(text) : text
  const parts = pieces(shown)
  let n = seed
  return (
    <>
      <span className={s.sr}>{text}</span>
      <span aria-hidden="true" className={latin ? undefined : s.heavy}>
        {parts.map((p, i) => (
          <span key={i}>
            {p.space && ' '}
            <span className={s.piece}>
              {latin
                ? [...p.t].map((c, j) => (
                    <span key={j} className={s.letter} style={{ '--tall': height(n++, from, to), '--i': n }}>
                      {c}
                    </span>
                  ))
                : p.t}
              {stop && i === parts.length - 1 && <i className={s.stop} data-stop />}
            </span>
          </span>
        ))}
        {children}
      </span>
    </>
  )
}

// An arrangement as a plain picture, for the first paint and for a page without scripts.
function Still({ card, mirror }) {
  return Object.entries(CROPS).map(([crop, W]) => {
    const { shapes } = arrange(card.arr, crop, card.opts ? card.opts[crop] : card.opt)
    const pile = card.arr === 'bar' ? PILE.shut : PILE.open
    return (
      <svg key={crop} className={`${s.still} ${s[`only_${crop}`]}`} viewBox={`0 0 ${W} 100`} preserveAspectRatio="none" aria-hidden="true">
        {pile.map((p) => (
          <path key={p} d={pathOf(shapes[p], p, W, mirror)} style={{ fill: `var(--${COLORS[p]})` }} />
        ))}
      </svg>
    )
  })
}

const Sub = ({ items }) => (
  <p className={s.sub} data-line>
    {items.map((x, i) => (
      <span key={i}>
        {i > 0 && ', '}
        {x.text && (x.url ? <a href={x.url} className={x.raw ? s.raw : undefined}><bdi>{x.text}</bdi></a> : <bdi>{x.text}</bdi>)}
        {x.text && x.when && ', '}
        {x.when && <bdi className={s.when}>{x.when}</bdi>}
      </span>
    ))}
  </p>
)

function Credit({ card, block, at, id }) {
  return (
    <div className={`${s.block} ${block.centred ? s.centred : ''}`} data-ride={at} style={block.style}>
      {/* the heading of a card is its large line; the small line above it is part of the same heading */}
      <h2 id={id} className={s.head}>
        <span className={s.kick} data-line>
          {card.kick}
        </span>
        {block.title && (
          <span className={s.title} data-line dir="auto">
            <Cut text={block.title} seed={block.title.length} />
          </span>
        )}
      </h2>
      {block.subs.length > 0 && <Sub items={block.subs} />}
      {block.body.map((t, i) => (
        <p key={i} className={s.body} data-line dir="auto">
          {t}
        </p>
      ))}
    </div>
  )
}

function Department({ block, at }) {
  return (
    <div className={`${s.block} ${s.dept}`} data-ride={at} style={block.style}>
      {block.name && (
        <h3 className={s.kick} data-line dir="auto">
          {block.name}
        </h3>
      )}
      <ul className={s.names} data-line>
        {block.names.map((t, i) => (
          <li key={i} dir="auto" className={['w', 's', 't'].map((c) => (i >= block.show[c] ? s[`not_${c}`] : i === block.show[c] - 1 ? s[`end_${c}`] : '')).join(' ')}>
            <Cut text={t} from={0.95} to={1.08} seed={i * 7 + at} />
          </li>
        ))}
      </ul>
    </div>
  )
}

const Rows = ({ title, rows }) => (
  <div className={s.rollPart}>
    <h3>{title}</h3>
    <ul>
      {rows.map(([a, b, when, url], i) => (
        <li key={i}>
          <b dir="auto" className={isLatin(a) ? undefined : s.heavy}>
            {url ? <a href={url}>{a}</a> : a}
          </b>
          <span dir="auto">
            {b}
            {b && when && ', '}
            {when && <bdi className={s.when}>{when}</bdi>}
          </span>
        </li>
      ))}
    </ul>
  </div>
)

const Links = ({ links }) => (
  <ul className={s.links}>
    {links.map((l, i) => (
      <li key={i}>
        <a href={l.url}>
          <span>{l.label}</span>
          <b>{l.text}</b>
        </a>
      </li>
    ))}
  </ul>
)

function Card({ card, id }) {
  if (card.id === 'opening')
    return (
      <>
        <div className={s.name} data-ride={0} data-carry="name">
          <h1 id={id}>
            <span className={s.sr}>{card.name}</span>
            {card.parts.map((t, i) => (
              <span key={i} aria-hidden="true" className={`${i ? s.lineB : s.lineA} ${card.latin ? '' : s.heavy}`} data-line>
                {card.latin
                  ? [...t].map((c, j) => (
                      <span key={j} className={s.letter} style={{ '--tall': height(j + i * 11 + t.length, 1, 1.3), '--i': j + i * card.parts[0].length }}>
                        {c}
                      </span>
                    ))
                  : t}
              </span>
            ))}
          </h1>
        </div>
        {(card.line || card.under) && (
          <div className={s.star} data-ride={1}>
            {card.line && (
              <p data-line dir="auto">
                {card.line}
              </p>
            )}
            {card.under && (
              <p data-line dir="auto" className={s.under}>
                {card.under}
              </p>
            )}
          </div>
        )}
      </>
    )
  if (card.id === 'end')
    return (
      <>
        <div className={`${s.block} ${s.closing}`} data-ride={0}>
          <h2 id={id} className={s.head}>
            <span className={s.kick} data-line>
              {card.kick}
            </span>
            <span className={s.title} data-line dir="auto">
              <Cut text={card.name} to={1.2} seed={3} stop />
            </span>
          </h2>
        </div>
        {card.links.length > 0 && (
          <div className={s.distributed} data-ride={1}>
            <h3 className={s.kick} data-line>
              {card.distributed}
            </h3>
            <div data-line>
              <Links links={card.links} />
            </div>
          </div>
        )}
      </>
    )
  if (card.id === 'roll')
    return (
      <div className={s.rollWindow}>
        <div className={s.roll} data-roll>
          <h2 id={id}>{card.label}</h2>
          {card.rows.map(([title, rows]) => (
            <Rows key={title} title={title} rows={rows} />
          ))}
          {card.notes.length > 0 && (
            <div className={`${s.rollPart} ${s.notes}`}>
              <h3>production notes</h3>
              {card.notes.map((x, i) => (
                <div key={i}>
                  <h4 dir="auto" className={isLatin(x.head) ? undefined : s.heavy}>
                    {x.head}
                  </h4>
                  {x.texts.map((t, k) => (
                    <p key={k} dir="auto">
                      {t}
                    </p>
                  ))}
                </div>
              ))}
            </div>
          )}
          {card.links.length > 0 && (
            <div className={s.rollPart}>
              <h3>also distributed by</h3>
              <Links links={card.links} />
            </div>
          )}
        </div>
      </div>
    )
  return card.blocks.map((b, i) => (b.kind === 'dept' ? <Department key={i} block={b} at={i} /> : <Credit key={i} card={card} block={b} at={i} id={id} />))
}

export default function TitleSequence({ resume, settings }) {
  const film = useMemo(() => build(resume, settings), [resume, settings])
  const { cards, runs, colors, rtl } = film
  const [live, setLive] = useState(false)
  const [current, setCurrent] = useState(0)
  const rootRef = useRef(null)
  const trackRef = useRef(null)
  const stageRef = useRef(null)
  const frameRef = useRef(null)
  const canvasRef = useRef(null)
  const engine = useRef(null)

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.black
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  useEffect(() => setLive(true), [])

  useEffect(() => {
    if (!live) return
    const run = startSequence({
      root: rootRef.current,
      track: trackRef.current,
      stage: stageRef.current,
      frame: frameRef.current,
      canvas: canvasRef.current,
      cards,
      els: [...frameRef.current.querySelectorAll('[data-card]')],
      colors,
      mirror: rtl,
      onCard: setCurrent,
    })
    engine.current = run
    const asked = cards.findIndex((x) => `#${x.id}` === decodeURIComponent(window.location.hash))
    if (asked > 0) run.jump(asked)

    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return
      const [back, fore] = rtl ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight']
      let d = 0
      if (['ArrowDown', 'PageDown', fore].includes(e.key) || (e.key === ' ' && !e.shiftKey)) d = 1
      else if (['ArrowUp', 'PageUp', back].includes(e.key) || e.key === ' ') d = -1
      if (d) run.step(d)
      else if (e.key === 'Home') run.jump(0)
      else if (e.key === 'End') run.jump(cards.length - 1)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      run.stop()
      engine.current = null
    }
  }, [live, cards, colors, rtl])

  const go = (e, i) => {
    if (!engine.current || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    engine.current.jump(i)
    window.history.replaceState(window.history.state, '', i ? `#${cards[i].id}` : window.location.pathname + window.location.search)
  }
  // tabbing to a link on a card that is not on brings the sequence to it
  const onFocus = (e) => {
    const el = e.target.closest('[data-card]')
    if (el?.hasAttribute('data-off')) engine.current?.jump(Number(el.dataset.card))
  }

  const now = cards[current] || cards[0]
  const vars = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]))

  return (
    <div ref={rootRef} className={`${s.root} ${londrina.variable} ${jost.variable}`} style={vars} dir={rtl ? 'rtl' : undefined} data-live={live || undefined}>
      <main ref={trackRef} className={s.track}>
        <div ref={stageRef} className={s.stage}>
          <div className={s.top}>
            <span>
              {now.label}
              {now.nth && (
                <>
                  {' '}
                  <bdi className={s.nth}>{`${now.nth[0]} of ${now.nth[1]}`}</bdi>
                </>
              )}
            </span>
          </div>

          <div ref={frameRef} className={s.frame} onFocus={onFocus}>
            <canvas ref={canvasRef} className={s.canvas} aria-hidden="true" />
            {cards.map((x, i) => (
              <section key={x.id} id={x.id} data-card={i} className={`${s.card} ${s[`is_${x.id.replace(/-.*/, '')}`] || ''}`} aria-labelledby={`${x.id}-head`} style={x.style}>
                {(!live || i === 0) && x.arr !== 'stop' && <Still card={x} mirror={rtl} />}
                <Card card={x} id={`${x.id}-head`} />
              </section>
            ))}
            <div className={s.grain} aria-hidden="true" />
          </div>

          <div className={s.low}>
            <nav aria-label="Cards" className={s.ticks}>
              {runs.map((r) => (
                <ol key={r.cards[0]} style={{ '--n': r.cards.length }} data-on={r.cards.includes(current) || undefined}>
                  {r.cards.map((i) => (
                    <li key={i}>
                      <a
                        href={`#${cards[i].id}`}
                        data-tick={i}
                        aria-current={i === current ? 'step' : undefined}
                        aria-label={cards[i].tick === cards[i].label ? cards[i].label : `${cards[i].label} ${cards[i].tick}`}
                        onClick={(e) => go(e, i)}
                      />
                    </li>
                  ))}
                </ol>
              ))}
            </nav>
            <p className={s.hint} data-gone={current > 0 || undefined}>
              scroll to move the paper
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
