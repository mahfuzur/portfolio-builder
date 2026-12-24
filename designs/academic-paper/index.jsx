import { useEffect, useMemo, useRef, useState } from 'react'
import { captionOf, described, Drawing } from './Figures'
import { fontVars } from './fonts'
import { Address, blockDir, Hosted, Mark, Paper, Pieces, Reference, useMarks } from './Mark'
import { buildPaper } from './paper'
import s from './paper.module.css'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['page', 'ink', 'link', 'rule', 'tint', 'caption']
const MARGIN = '(min-width: 740px)' // the page is wide enough for a margin of notes
const RAIL = '(min-width: 1200px)' // and for a contents rail
const FOLD = 8 // more subsections than this, and the rail shows only those of the section in view
const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/

export default function AcademicPaper({ resume, settings }) {
  const m = useMemo(() => buildPaper(resume, settings), [resume, settings])
  const rtl = RTL.test(m.name)
  const article = useRef(null)
  const [open, setOpen] = useState(null)
  const isMargin = () => window.matchMedia(MARGIN).matches
  const marks = useMarks({ open, setOpen, isMargin })
  const here = useHere(m)

  // The author's own mark is open when the page arrives, where there is a margin to hold it.
  useEffect(() => {
    if (m.star && isMargin()) setOpen({ mark: m.star, host: 'author', by: 'start', margin: true })
    const wide = window.matchMedia(MARGIN)
    const shut = () => setOpen(null)
    wide.addEventListener('change', shut)
    return () => wide.removeEventListener('change', shut)
  }, [m])

  const isOpen = Boolean(open)
  const close = useRef(null)
  useEffect(() => {
    close.current = marks.close
  })
  useEffect(() => {
    if (!isOpen) return
    const key = (e) => {
      if (e.key !== 'Escape') return
      close.current(Boolean(document.activeElement?.closest('[role="note"]')))
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [isOpen])

  const style = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]
  const page = style['--page'] || '#fdfdfb'
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = page
    return () => {
      document.body.style.background = before
    }
  }, [page])

  const { front } = m
  return (
    <Paper.Provider value={{ m, open, article, rtl, ...marks }}>
      <div className={`${fontVars} ${s.root}`} style={style} dir={rtl ? 'rtl' : undefined}>
        <ContentsBar m={m} here={here} />
        <div className={s.sheet}>
          <nav className={s.rail} aria-label="Contents">
            <RunningTitle m={m} />
            <Contents m={m} here={here} fold />
            <p className={s.railFoot} dir={rtl ? 'ltr' : undefined}>
              {m.marked && 'Rest on a number, a citation or a figure mention and it opens in the margin.'}
              <button type="button" onClick={() => window.print()}>Print a copy</button>
            </p>
          </nav>

          <main className={s.article} ref={article}>
            <header className={s.front} id="ap-top">
              <p className={s.strap}>
                <span>Article</span>
                <span dir="ltr">{front.tally.join(' · ')}</span>
              </p>
              <h1 className={s.title} dir={rtl ? 'ltr' : undefined}>{front.title}</h1>
              <Hosted id="author" className={s.author} text={[m.name]}>
                <span>{m.name}</span>
                {m.star && <Mark mark={m.star} />}
              </Hosted>
              {front.affiliation && <p className={s.affiliation}>{front.affiliation}</p>}
              {front.dates && (
                <Hosted id="dates" className={s.dates} text={front.dates}>
                  <Pieces of={front.dates} />
                </Hosted>
              )}
              <section className={s.abstract} aria-labelledby="ap-abstract">
                <h2 id="ap-abstract">Abstract</h2>
                <p dir={blockDir(rtl, [front.abstract])}>
                  {front.abstract} {front.closing && <bdi>{front.closing}</bdi>}
                </p>
                {front.keywords.length > 0 && (
                  <p className={s.keywords}>
                    <b>Keywords</b> {front.keywords.join('; ')}
                  </p>
                )}
              </section>
              {front.authorNote && (
                <Hosted id="authornote" className={s.authorNote} text={front.authorNote}>
                  <b>Author note.</b> <Pieces of={front.authorNote} />
                </Hosted>
              )}
              {m.star && (
                <>
                  <noscript>
                    <style>{'[data-first-foot]{display:block!important}'}</style>
                  </noscript>
                  <div className={s.firstFoot} data-first-foot="" dir={rtl ? 'ltr' : undefined}>
                    <span aria-hidden="true">* </span>Corresponding author:{' '}
                    {m.contact.map((c, i) => (
                      <span key={i}>
                        <a href={c.url}>{c.url.startsWith('mailto:') ? c.text : c.label}</a>
                      </span>
                    ))}
                  </div>
                </>
              )}
            </header>

            {m.sections.map((sec) => (
              <section key={sec.id} className={s.section} aria-labelledby={sec.id}>
                <h2 id={sec.id} className={s.h2}>
                  {sec.no && <span className={s.no}>{sec.no}</span>}
                  {sec.title}
                </h2>
                <Blocks of={sec.blocks} id={sec.id} m={m} rtl={rtl} />
                {sec.subs.map((sub) => (
                  <section key={sub.id} aria-labelledby={sub.id} className={`${s.sub} ${sub.blocks.length < 2 ? s.short : ''}`}>
                    <h3 id={sub.id} className={s.h3}>
                      <span className={s.no}>{sub.no}</span>
                      <span dir={rtl ? 'auto' : undefined}>{sub.title}</span>
                    </h3>
                    <Blocks of={sub.blocks} id={sub.id} m={m} rtl={rtl} />
                  </section>
                ))}
              </section>
            ))}
          </main>
        </div>
      </div>
    </Paper.Provider>
  )
}

function Blocks({ of, id, m, rtl }) {
  return of.map((b, i) => {
    const key = `${id}-${i}`
    if (b.type === 'p')
      return (
        <Hosted key={key} id={key} text={b.pieces} className={`${s.p} ${b.pieces.some((t) => /\S{30,}/.test(t)) ? s.ragged : ''} ${b.lead ? s.led : ''} ${b.line ? s.jobLine : ''}`}>
          {b.lead && <><b className={s.lead}>{b.lead}</b> </>}
          <Pieces of={b.pieces} />
        </Hosted>
      )
    if (b.type === 'list')
      return (
        <ol key={key} className={s.list}>
          {b.items.map((t, k) => (
            <Hosted key={k} as="li" id={`${key}-${k}`} text={t} inside>
              <Pieces of={t} />
            </Hosted>
          ))}
        </ol>
      )
    if (b.type === 'fig') return <Figure key={key} n={b.n} m={m} rtl={rtl} />
    if (b.type === 'table') return <SkillTable key={key} m={m} rtl={rtl} />
    if (b.type === 'refs')
      return (
        <ol key={key} className={s.refs}>
          {m.refs.map((r) => (
            <li key={r.n} id={`ap-ref-${r.n}`}>
              <span className={s.refNo}>[{r.n}]</span>
              <span dir={rtl ? 'ltr' : undefined}>
                <Reference r={r} /><span className={s.gap}>{'\u2002'}</span>
                <span className={s.back}>
                  Cited in{' '}
                  {r.cited.map((c, k) => (
                    <span key={c.id}>
                      {k > 0 && ', '}
                      <a href={`#${c.id}`}>{c.at}</a>
                    </span>
                  ))}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )
    if (b.type === 'notes')
      return (
        <ol key={key} className={s.refs}>
          {m.notes.map((n) => (
            <li key={n.n} id={`ap-note-${n.n}`}>
              <span className={s.refNo}>{n.n}</span>
              <span dir={blockDir(rtl, n.pieces)}>
                <Pieces of={n.pieces} /><span className={s.gap}>{'\u2002'}</span>
                <span className={s.back}>
                  Noted in <a href={`#${n.back}`}>{n.at}</a>
                </span>
              </span>
            </li>
          ))}
        </ol>
      )
    return (
      <div key={key} className={s.contact}>
        <p>
          <span aria-hidden="true">* </span>
          {[m.name, m.where].filter(Boolean).join(', ')}
        </p>
        <dl>
          {m.contact.map((c, k) => (
            <div key={k}>
              <dt>{c.label}</dt>
              <dd><a className={s.link} href={c.url}><Address text={c.text} /></a></dd>
            </div>
          ))}
        </dl>
      </div>
    )
  })
}

function Figure({ n, m, rtl }) {
  const kind = m.figures[n - 1]
  const { title, text } = captionOf(kind, m)
  return (
    <figure className={s.figure} id={`ap-fig-${n}`}>
      <Drawing kind={kind} m={m} />
      <figcaption dir={rtl ? 'ltr' : undefined}>
        <b>Fig. {n}.</b> <b>{title}</b> {text}
        <span className={s.hidden}> In words: {described(kind, m)}.</span>
      </figcaption>
    </figure>
  )
}

function SkillTable({ m, rtl }) {
  const rows = m.families
  const covers = rows.some((f) => f.keywords.length)
  const where = rows.some((f) => f.where.length)
  return (
    <div className={s.tableBox} id="ap-table-1">
      <table role="table">
        <caption dir={rtl ? 'ltr' : undefined}>
          <b>Table 1.</b> <b>Skills by family.</b>
          {where && ' The last column gives every entry whose own text names one of the skills.'}
        </caption>
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">Family</th>
            {covers && <th role="columnheader" scope="col">Skills</th>}
            {where && <th role="columnheader" scope="col">Where used</th>}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((f, i) => (
            <tr key={i} role="row">
              <th role="rowheader" scope="row">{f.name}</th>
              {covers && <td role="cell">{f.keywords.join(', ')}</td>}
              {where && (
                <td role="cell" className={f.where.length ? '' : s.none}>
                  {f.where.length ? (
                    f.where.map((w, k) => (
                      <span key={w.sec} className={s.where}>
                        <a className={s.link} href={`#${w.sec}`}>{w.name}</a> ({w.no})
                        {k < f.where.length - 1 && <span className={s.comma}>, </span>}
                      </span>
                    ))
                  ) : (
                    <span aria-label="no entry names it">–</span>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const RunningTitle = ({ m }) => (
  <p className={s.running}>
    <a href="#ap-top">
      <span>{m.name}</span>
      {m.label && <i>{m.label}</i>}
    </a>
  </p>
)

function Contents({ m, here, fold, onPick }) {
  const many = m.sections.reduce((n, x) => n + x.subs.length, 0) > FOLD
  const list = useRef(null)
  // Keep the current line of a long rail in sight.
  useEffect(() => {
    const box = list.current
    const line = box?.querySelector('[aria-current]')
    if (!fold || !line || box.scrollHeight <= box.clientHeight) return
    const a = box.getBoundingClientRect()
    const b = line.getBoundingClientRect()
    if (b.top < a.top + 20 || b.bottom > a.bottom - 20) box.scrollTop += b.top - a.top - a.height / 2
  }, [here, fold])
  const item = (x, sub) => (
    <a href={`#${x.id}`} aria-current={here.id === x.id ? 'location' : undefined} onClick={() => { here.pick(x.id); onPick?.() }}>
      <span className={s.tocNo}>{x.no}</span>
      <span>{x.title}</span>
    </a>
  )
  return (
    <ol className={`${s.toc} ${many ? s.dense : ''}`} ref={list}>
      <li>{item({ id: 'ap-abstract', no: '', title: 'Abstract' })}</li>
      {m.sections.map((sec) => (
        <li key={sec.id}>
          {item(sec)}
          {sec.subs.length > 0 && !(fold && many && here.id && here.section !== sec.id) && (
            <ol>
              {sec.subs.map((sub) => (
                <li key={sub.id}>{item(sub)}</li>
              ))}
            </ol>
          )}
        </li>
      ))}
    </ol>
  )
}

// On a tablet or phone the rail folds into this bar above the title.
function ContentsBar({ m, here }) {
  const box = useRef(null)
  useEffect(() => {
    const shut = (e) => {
      const d = box.current
      if (!d?.open) return
      if (e.type === 'keydown' ? e.key !== 'Escape' : d.contains(e.target)) return
      d.open = false
      if (e.type === 'keydown') d.querySelector('summary').focus()
    }
    window.addEventListener('keydown', shut)
    window.addEventListener('pointerdown', shut)
    return () => {
      window.removeEventListener('keydown', shut)
      window.removeEventListener('pointerdown', shut)
    }
  }, [])
  return (
    <nav className={s.bar} aria-label="Contents">
      <details ref={box}>
        <summary>
          <span className={s.barLabel}>
            <svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M2 1l5 4-5 4" /></svg>
            Contents
          </span>
          <span className={s.barHere}>{here.label}</span>
        </summary>
        <div className={s.barPanel}>
          <Contents m={m} here={here} onPick={() => (box.current.open = false)} />
        </div>
      </details>
    </nav>
  )
}

// Which heading the reader is under.
function useHere(m) {
  const flat = useMemo(
    () => [{ id: 'ap-abstract', section: 'ap-abstract', label: 'Abstract' }, ...m.sections.flatMap((x) => [{ id: x.id, section: x.id, label: `${x.no} ${x.title}`.trim() }, ...x.subs.map((y) => ({ id: y.id, section: x.id, label: `${y.no} ${y.title}` }))])],
    [m]
  )
  const [id, setId] = useState('')
  const held = useRef(null) // a heading picked in the contents stays current until the page moves again
  useEffect(() => {
    let frame = 0
    const look = () => {
      frame = 0
      if (held.current) {
        if (held.current.y === undefined) held.current.y = window.scrollY
        if (Math.abs(window.scrollY - held.current.y) < 3) return setId(held.current.id)
        held.current = null
      }
      const line = window.matchMedia(RAIL).matches ? 140 : 180
      let now = flat[0].id
      for (const x of flat) {
        const el = document.getElementById(x.id)
        if (el && el.getBoundingClientRect().top <= line) now = x.id
      }
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) now = flat[flat.length - 1].id
      setId(now)
    }
    const move = () => (frame ||= requestAnimationFrame(look))
    look()
    window.addEventListener('scroll', move, { passive: true })
    window.addEventListener('resize', move)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', move)
      window.removeEventListener('resize', move)
    }
  }, [flat])
  const now = flat.find((x) => x.id === id)
  const pick = (x) => {
    held.current = { id: x }
    setId(x)
  }
  return { id, section: now?.section, label: now?.label || '', pick }
}
