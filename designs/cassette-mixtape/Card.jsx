import Hand, { fitTitle } from './Hand'
import { doodle } from './doodle'
import t from './tape.module.css'
import s from './card.module.css'

const FRONT = 46 // letters of a title that stay on the front before the rest runs on to the spine

const weigh = (x) => x.tracks.reduce((n, k) => n + 26 + [...k.hand].length + [...(k.print || '')].length * 0.8, 0)

// The inlay card, unfolded into its three panels: spine, front, and the track list with side A beside side B.
export default function Card({ tape, deck, rtl }) {
  const { state, refs } = deck
  const me = tape.kind === 'me'
  const Title = me ? 'h1' : 'h2'
  const Side = me ? 'h2' : 'h3'
  const words = tape.title.split(/\s+/)
  let front = tape.title
  let rest = ''
  if ([...front].length > FRONT && words.length > 1) {
    let n = words.length - 1
    while (n > 1 && [...words.slice(0, n).join(' ')].length > FRONT) n--
    front = words.slice(0, n).join(' ')
    rest = words.slice(n).join(' ')
  }
  const [a, b] = tape.sides
  const share = b ? Math.min(0.62, Math.max(0.42, weigh(a) / (weigh(a) + weigh(b)))) : 1
  const few = tape.sides.every((x) => (x.tracks.length < 4 && weigh(x) < 190) || (tape.kind === 'blank' && x.tracks.length < 6))
  const turn = state.ended && state.side === 0 && b
  return (
    <section className={s.card} data-pen={tape.pen} data-kind={tape.kind} data-turn={turn || undefined} data-few={few || undefined} dir={rtl ? 'rtl' : 'ltr'} aria-label={`Inlay card: ${tape.title}`}>
      <div className={s.spine} aria-hidden={rest ? undefined : true}>
        <span className={s.no}>{tape.no}</span>
        <span className={s.spineText}>
          <Hand>{rest || tape.role || tape.title}</Hand>
          {!rest && tape.years && (
            <>
              {', '}
              <bdi dir="ltr">{tape.years}</bdi>
            </>
          )}
        </span>
      </div>
      <div className={s.front} dir="auto">
        <Title className={s.title} style={{ '--f': fitTitle(front, { max: 38, width: 84, lines: 4, min: 10 }) }} aria-label={rest ? tape.title : undefined}>
          <Hand>{front}</Hand>
        </Title>
        {tape.role && (
          <p className={s.role} data-long={[...tape.role].length > 44 || undefined}>
            <Hand>{tape.role}</Hand>
          </p>
        )}
        {tape.years && <p className={s.years}><bdi dir="ltr">{tape.years}</bdi></p>}
        <svg className={`${t.doodle} ${s.doodle}`} viewBox="0 0 100 60" aria-hidden="true">
          <path d={doodle(tape.id)} />
        </svg>
      </div>
      <div className={s.lists} style={{ '--share': `${share * 100}%` }}>
        {tape.sides.map((x, i) => (
          <div key={x.letter} className={s.side} data-up={i === state.side || undefined}>
            <Side>
              <b>{x.letter}</b>
              <span>{x.about}</span>
              {i === 1 && turn && <em>turn over!</em>}
            </Side>
            <ol>
              {x.tracks.map((k, n) => {
                const now = i === state.side && n === state.track && !state.ended
                const line = (
                  <span className={s.line} ref={now ? refs.line : null}>
                    <Hand>{k.hand}</Hand>
                  </span>
                )
                return (
                  <li key={n} data-now={now || undefined} onClick={(e) => !e.target.closest('a,button') && !String(window.getSelection()) && deck.jump(i, n)}>
                    <button type="button" className={s.num} onClick={() => deck.jump(i, n)} aria-label={`Play side ${x.letter}, track ${n + 1}`}>
                      {n + 1}
                    </button>
                    <div dir="auto">
                      <p className={s.hand}>
                        {k.tag && <span className={s.tag}>{k.tag}</span>}
                        {k.href ? <a href={k.href}>{line}</a> : line}
                      </p>
                      {k.print && <p className={s.print}>{k.print}</p>}
                      {k.links?.map((l) => (
                        <a key={l.href} className={s.link} href={l.href}>
                          {l.text}
                        </a>
                      ))}
                    </div>
                  </li>
                )
              })}
            </ol>
            <i className={s.rest} aria-hidden="true" />
          </div>
        ))}
      </div>
    </section>
  )
}

// Every card laid flat, in order: what is read when scripts are off.
export function Flat({ tapes, skills }) {
  return (
    <div className={s.flat}>
      {tapes.map((x) => {
        const Title = x.kind === 'me' ? 'h1' : 'h2'
        const Side = x.kind === 'me' ? 'h2' : 'h3'
        return (
          <article key={x.id} data-pen={x.pen} dir="auto">
            <Title>
              <Hand>{x.title}</Hand>
            </Title>
            <p>{[x.role, x.years].filter(Boolean).join(', ')}</p>
            {x.sides.map((side) => (
              <section key={side.letter}>
                <Side>
                  {side.letter}. {side.about}
                </Side>
                <ol>
                  {side.tracks.map((k, n) => (
                    <li key={n}>
                      {k.href ? <a href={k.href}>{k.hand}</a> : k.hand}
                      {k.print && (k.joined ? ` ${k.print}` : k.href ? ` (${k.print})` : `. ${k.print}`)}{' '}
                      {k.links?.map((l) => (
                        <a key={l.href} href={l.href}>
                          {l.text}
                        </a>
                      ))}
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </article>
        )
      })}
      {skills.length > 0 && (
        <article data-pen="ink" dir="auto">
          <h2>What I can do</h2>
          <ul>
            {skills.map((k, i) => (
              <li key={i}>{[k.name, k.items.map((x) => x.name).join(', ')].filter(Boolean).join(': ')}</li>
            ))}
          </ul>
        </article>
      )}
    </div>
  )
}
