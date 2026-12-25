import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fontVars } from './fonts'
import { write } from './paper'
import { LastSquare, Square, Tick, underline } from './Pen'
import s from './proof.module.css'
import { count, numeral, runs, slants } from './words'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { paper: '#fbfaf5', ink: '#1b1b1b', pen: '#1f3fa6', margin: '#8a8780', citation: '#7a1f2b', highlight: '#fff3b8' }
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1)

export default function Proof({ resume, settings }) {
  const m = useMemo(() => write(resume, settings), [resume, settings])
  const colors = useMemo(() => Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v])), [settings])
  const { basics, work, projects } = resume
  const sample = [basics.name, basics.label, basics.summary, ...work.flatMap((w) => [w.name, w.position, w.summary]), ...projects.flatMap((p) => [p.name, p.description])].join(' ')
  const dir = ['ltr', 'rtl'].includes(settings?.direction) ? settings.direction : runs(sample)

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.paper
    return () => {
      document.body.style.background = before
    }
  }, [colors.paper])

  // --- which proofs the visitor has opened ---
  const root = useRef(null)
  const printing = useRef(false)
  const [opened, setOpened] = useState(() => new Set())
  const [latest, setLatest] = useState(null)
  const checked = m.needs.map((n) => n.ids.every((id) => opened.has(id)))
  const left = checked.filter((c) => !c).length
  const done = m.needs.length > 0 && left === 0
  const kind = m.kind

  const onToggle = useCallback((id, el) => {
    if (!el.open || printing.current) return
    setOpened((was) => (was.has(id) ? was : new Set(was).add(id)))
    setLatest(id)
  }, [])

  // Opens whatever hides an element, and its own proof when it has one.
  const reveal = useCallback((id) => {
    const el = document.getElementById(id)
    if (!el || !root.current?.contains(el)) return null
    for (let d = el.parentElement?.closest('details'); d; d = d.parentElement?.closest('details')) d.open = true
    const own = el.querySelector(':scope > details')
    if (own) own.open = true
    return el
  }, [])

  // Following a citation is an ordinary link to an address on this page. What is added:
  // the proof it leads to is opened first, and Back returns to the citation, not to a
  // height on the page that the opened proof has since pushed away.
  const trail = useRef([])
  const follow = (id, group) => (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    group?.forEach(reveal)
    const el = reveal(id)
    if (location.hash !== `#${id}`) trail.current.push({ hash: location.hash, link: e.currentTarget })
    requestAnimationFrame(() => el?.querySelector(':scope > details > summary')?.focus({ preventScroll: true }))
  }

  useEffect(() => {
    // proofs opened before the scripts were ready, or by the address
    if (location.hash) reveal(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView()
    const already = [...root.current.querySelectorAll('details[data-id]')].filter((d) => d.open).map((d) => d.dataset.id)
    if (already.length) setOpened((was) => new Set([...was, ...already]))

    const back = () => {
      const last = trail.current.at(-1)
      if (!last || last.hash !== location.hash) return
      trail.current.pop()
      requestAnimationFrame(() => {
        last.link.scrollIntoView({ block: 'center' })
        last.link.focus({ preventScroll: true })
      })
    }
    // paper has nothing to open, so every proof is printed open
    let shut = []
    const before = () => {
      printing.current = true
      shut = [...root.current.querySelectorAll('details:not([open])')]
      shut.forEach((d) => (d.open = true))
    }
    const after = () => {
      shut.forEach((d) => (d.open = false))
      // the toggle events of the closing arrive a moment later
      setTimeout(() => (printing.current = false), 50)
    }
    window.addEventListener('popstate', back)
    window.addEventListener('beforeprint', before)
    window.addEventListener('afterprint', after)
    return () => {
      window.removeEventListener('popstate', back)
      window.removeEventListener('beforeprint', before)
      window.removeEventListener('afterprint', after)
    }
  }, [reveal])

  // --- setting a sentence ---
  // The paper's own sentences are English, and keep their order inside a mirrored column.
  const en = (x) => (dir === 'rtl' ? <span dir="ltr">{x}</span> : x)
  const cite = (piece, key) => {
    const need = piece.tick === undefined ? null : m.needs[piece.tick]
    return (
      <Fragment key={key}>
        {need && checked[piece.tick] && (
          <span className={s.slot}>
            <Tick seed={`${key}${need.id}`} label={`${cap(need.text)} checked`} />
          </span>
        )}
        <a className={s.cite} href={`#${piece.cite}`} onClick={follow(piece.cite, need?.ids)}>
          {piece.text}
        </a>
      </Fragment>
    )
  }
  const words = (piece, inProof) => {
    const parts = inProof ? m.split(piece.own) : [{ text: piece.own }]
    const text = parts.map((x, i) =>
      x.skill === undefined ? (
        x.text
      ) : (
        <i key={i} className={slants(x.text) ? s.term : s.upright}>
          {x.text}
        </i>
      )
    )
    return (
      <bdi className={piece.marked ? s.marked : undefined}>
        {piece.quote && '“'}
        {text}
        {piece.quote && '”'}
      </bdi>
    )
  }
  const set = (pieces, inProof) => {
    const line = pieces.map((x, i) => {
      if (typeof x === 'string') return x
      if (x.cite) return cite(x, i)
      if (x.href)
        return (
          <a key={i} className={`${s.out} ${/\s/.test(x.text) ? '' : s.url}`} href={x.href}>
            <bdi>{x.text}</bdi>
          </a>
        )
      if (x.term) return <dfn key={i}>{x.term}</dfn>
      return <Fragment key={i}>{words(x, inProof)}</Fragment>
    })
    return pieces.some((x) => typeof x === 'string' && /[a-z]/i.test(x)) ? en(line) : line
  }

  const progress = left === m.needs.length ? 'Not yet checked.' : left ? `${cap(numeral(m.needs.length - left))} of ${numeral(m.needs.length)} checked.` : 'Checked by the reader.'

  const proof = (st) => {
    const main = st === m.theorem
    const head = main ? st.steps : st.steps.slice(0, m.first)
    const more = main ? [] : st.steps.slice(m.first)
    const square = main ? (
      <LastSquare seed="main" done={done} label={done ? 'End of proof. The Main Theorem is checked.' : `End of proof, not yet checked: ${count(left, kind)} left to open.`} />
    ) : (
      <Square seed={st.id} />
    )
    const step = (x, i, last) => (
      <li key={i} id={main ? `${st.id}-step-${i + 1}` : undefined} className={s.step}>
        <span className={s.no}>({i + 1})</span>
        <span className={s.words}>{set(x, true)}</span>
        {last && square}
      </li>
    )
    return (
      <details data-id={st.id} onToggle={(e) => e.target === e.currentTarget && onToggle(st.id, e.currentTarget)}>
        <summary className={s.proof}>
          <span className={s.mark} aria-hidden="true" />
          <span dir="ltr">
            <i>Proof</i>
            <span className={s.hidden}> of {main ? 'the Main Theorem' : st.label}</span>.
          </span>
          <span className={s.size}>{count(st.steps.length, 'step')}</span>
        </summary>
        <div className={s.steps}>
          {st.lead && <p className={s.lead}>{en(st.lead)}</p>}
          <ol className={st.steps.length > 9 ? s.many : undefined}>{head.map((x, i) => step(x, i, !more.length && i === head.length - 1))}</ol>
          {more.length > 0 && (
            <>
              <details>
                <summary className={`${s.proof} ${s.further}`}>
                  <span className={s.mark} aria-hidden="true" />
                  <span>{cap(count(more.length, 'further step'))}</span>
                </summary>
                <ol className={st.steps.length > 9 ? s.many : undefined}>{more.map((x, i) => step(x, i + m.first, false))}</ol>
              </details>
              <p className={s.end}>{square}</p>
            </>
          )}
        </div>
      </details>
    )
  }

  const statement = (st, key) => {
    const cited = m.citedBy[st.id]
    const need = m.needs.findIndex((n) => n.ids.includes(st.id))
    const slanted = key === 'axioms' || Boolean(st.steps)
    const finish = done && latest === st.id && need >= 0
    return (
      <article key={st.id} id={st.id} className={`${s.statement} ${st === m.theorem ? s.main : ''}`}>
        <div className={s.said}>
          {need >= 0 && opened.has(st.id) && (
            <span className={s.own}>
              <Tick seed={st.id} />
            </span>
          )}
          <h3>
            {en(
              <>
                {st.label}
                {st.title && (
                  <span className={s.title}>
                    {' ('}
                    <bdi>{st.title}</bdi>)
                  </span>
                )}
                .
              </>
            )}
          </h3>{' '}
          <p className={slanted ? s.slanted : undefined}>{set(st.said)}</p>
        </div>
        {st.steps && proof(st)}
        {(cited || finish) && (
          <p className={s.used}>
            {en(
              finish ? (
                <>
                  That was the last {kind}. The {cite({ cite: m.theorem.id, text: 'Main Theorem' }, 'end')} is checked.
                </>
              ) : (
                <>
                  Used in{' '}
                  {cited.map((c, i) => (
                    <Fragment key={c.cite}>
                      {i > 0 && (i === cited.length - 1 ? ' and ' : ', ')}
                      {c.text === 'Main Theorem' && 'the '}
                      {cite(c, i)}
                    </Fragment>
                  ))}
                  .
                </>
              )
            )}
          </p>
        )}
        {st === m.theorem && (
          <p className={`${s.used} ${s.progress}`} aria-hidden="true">
            {en(progress)}
          </p>
        )}
      </article>
    )
  }

  const wide = basics.name.length > 26 ? s.longname : ''
  return (
    <div
      ref={root}
      dir={dir}
      lang={slants(sample) ? 'en' : undefined}
      className={`${s.root} ${fontVars}`}
      style={{ ...Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v])), '--underline': underline(colors.pen) }}
    >
      <main className={s.paper}>
        <header className={s.head}>
          <h1 className={wide}>
            <bdi>{m.name}</bdi>
          </h1>
          {m.label && (
            <p className={s.byline}>
              <bdi>{m.label}</bdi>
            </p>
          )}
          {m.where && (
            <p className={s.where}>
              <bdi>{m.where}</bdi>
            </p>
          )}
          {m.abstract && (
            <div className={s.abstract}>
              <h2>{en('Abstract.')}</h2> <p>{set(m.abstract)}</p>
            </div>
          )}
          {m.theorem && (
            <div className={s.reader}>
              <p>
                {en(
                  <>
                    <b>To the reader.</b> Open a proof to see its steps.{' '}
                    <span className={s.scripted}>
                      The {cite({ cite: m.theorem.id, text: 'Main Theorem' }, 'reader')} rests on the {m.needs.length === 1 ? kind : `${kind}s`} below. {m.needs.length === 1 ? 'It is ticked once you have opened it, and then' : 'Each is ticked once you have opened it, and when all are ticked'} the theorem’s square is inked in.
                    </span>
                  </>
                )}
              </p>
              <ul className={s.scripted} aria-label="What the Main Theorem rests on">
                {m.needs.map((n, i) => (
                  <li key={n.id}>{cite({ cite: n.id, text: cap(n.text), tick: i }, `top${i}`)}</li>
                ))}
                <li className={s.goal}>
                  <LastSquare seed="top" done={done} label={done ? 'Main Theorem checked' : 'Main Theorem not yet checked'} />
                </li>
              </ul>
            </div>
          )}
        </header>

        {m.sections.map((sec) => (
          <section key={sec.key} aria-labelledby={`s-${sec.key}`}>
            <h2 id={`s-${sec.key}`} className={s.heading}>
              {en(`${sec.number}. ${sec.title}`)}
            </h2>
            {sec.intro && <p className={s.intro}>{en(sec.intro)}</p>}
            {sec.statements?.map((st) => statement(st, sec.key))}
            {sec.notation && (
              <dl className={s.notation}>
                {sec.notation.map((n, i) => (
                  <div key={i}>
                    <dt>
                      <bdi>{n.name}</bdi>
                    </dt>
                    <dd>
                      {en(
                        <>
                          {n.keywords.map((k, j) => (
                            <Fragment key={j}>
                              {j > 0 && ', '}
                              <i className={slants(k) ? s.term : s.upright}>
                                <bdi>{k}</bdi>
                              </i>
                            </Fragment>
                          ))}
                          {n.used.length > 0 && (
                            <span className={s.where2}>
                              {n.keywords.length > 0 ? '; used in ' : 'Used in '}
                              {n.used.map((c, j) => (
                                <Fragment key={c.cite}>
                                  {j > 0 && (j === n.used.length - 1 && !n.more ? ' and ' : ', ')}
                                  {cite(c, j)}
                                </Fragment>
                              ))}
                              {n.more > 0 && ` and ${numeral(n.more)} more`}
                            </span>
                          )}
                          {(n.keywords.length > 0 || n.used.length > 0) && '.'}
                        </>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        ))}

        {m.contact.length > 0 && (
          <footer className={s.foot}>
            <h2>Correspondence</h2>
            <p className={s.address}>
              <bdi>{m.name}</bdi>
              {m.where && (
                <>
                  , <bdi>{m.where}</bdi>
                </>
              )}
            </p>
            <ul>
              {m.contact.map(([k, text, href]) => (
                <li key={href}>
                  <i dir="auto">{k}:</i>{' '}
                  <a className={s.out} href={href}>
                    <bdi>{text}</bdi>
                  </a>
                </li>
              ))}
            </ul>
          </footer>
        )}
        <p className={s.hidden} role="status">
          {latest && m.needs.some((n) => n.ids.includes(latest)) ? `${cap(latest.replace('-', ' '))} checked. ${done ? 'The Main Theorem is checked.' : `${cap(count(left, 'citation'))} left.`}` : ''}
        </p>
      </main>
    </div>
  )
}
