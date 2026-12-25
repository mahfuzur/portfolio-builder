import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { plainUrl } from '../../lib/format'
import { fontVars } from './fonts'
import { Conclusion, Drawing, Loop, Ruled, Tally, Underline, useBrowserLayoutEffect } from './Ink'
import { inHand, notebook } from './model'
import { hash, pad } from './pen'
import { apparatus, draw } from './sketches'
import s from './notebook.module.css'

const HEX = /^#[0-9a-f]{3,8}$/i
const COLORS = { cover: '--cover', page: '--page', grid: '--grid', ink: '--ink', red: '--red', pencil: '--pencil' }

// the pen where it has the letters, the script's own face where it has not
const hand = (text) => (inHand(text) ? s.hand : s.own)
const addressed = () => {
  try {
    return decodeURIComponent(window.location.hash.slice(1))
  } catch {
    return ''
  }
}

// Pieces of one paragraph that ended up on one page are one paragraph again
function blocks(pieces) {
  const out = []
  for (const p of pieces) {
    const last = out[out.length - 1]
    const bits = p.bits || [p.text]
    if (p.joins && last?.tag === p.tag) last.items[last.items.length - 1].push(' ', ...bits)
    else if (p.tag === 'li' && last?.tag === 'li') last.items.push([...bits])
    else out.push({ tag: p.tag, items: [[...bits]] })
  }
  return out
}

function Writing({ pieces, book }) {
  const bit = (b, i, all) =>
    typeof b === 'string' ? (
      <Fragment key={i}>{b}</Fragment>
    ) : (
      <Fragment key={i}>
        <span className={s.named}>{b.text}</span>{' '}
        <a className={s.see} id={b.id} href={`#method-${b.method.id}`} data-gap={/^\s/.test(all[i + 1] ?? '') ? '' : undefined}>
          see p. {b.method.page}
          <span className={s.sr}>, {b.method.name}</span>
          {book.ring(b.id)}
        </a>
      </Fragment>
    )
  return blocks(pieces).map((b, i) =>
    b.tag === 'li' ? (
      <ul key={i} className={s.points}>
        {b.items.map((x, k) => (
          <li key={k} dir="auto">
            {x.map(bit)}
          </li>
        ))}
      </ul>
    ) : (
      <p key={i} dir="auto">
        {b.items[0].map(bit)}
      </p>
    )
  )
}

// One line of the page: what stands in the margin, and what stands beside it
const Row = ({ margin, className = '', children }) => (
  <div className={`${s.row} ${className}`}>
    <div className={s.margin}>{margin}</div>
    <div className={s.body}>{children}</div>
  </div>
)

function Owner({ page, book }) {
  const { funnels, strokes, at } = book.bench
  const names = page && book.feeds
  return (
    <>
      <Row margin={<span className={s.printed}>This notebook belongs to</span>} className={s.whose}>
        <h1 className={`${s.name} ${hand(book.name)}`} data-size={book.nameSize} dir="auto">
          <span>{book.name}</span>
        </h1>
        <Underline wide={16} seed={hash(book.name)} draws={book.fresh('owner')} tail />
        {(book.role || book.place) && (
          <p className={s.role} dir="auto">
            {book.role && <span className={hand(book.role)}>{book.role}</span>}
            {book.place && <span className={hand(book.place)}>{book.place}</span>}
          </p>
        )}
      </Row>
      {(page.lead || page.note.length > 0) && (
        <Row>
          {page.lead && (
            <p className={s.lead} dir="auto">
              {page.lead}
            </p>
          )}
          <Writing pieces={page.note} book={book} />
        </Row>
      )}
      <Row>
        <figure className={s.bench}>
          <div className={s.apparatus}>
            {names.map((name, i) => (
              <span key={i} className={`${s.label} ${hand(name)}`} style={{ '--x': at[i], '--room': funnels === 3 ? 7.4 : 11 }} dir="auto">
                <span>{name}</span>
              </span>
            ))}
            <Drawing strokes={strokes} wide={24} high={14} draws={book.fresh('owner')} />
          </div>
          {(names.length > 0 || book.made > 0) && (
            <figcaption className={s.caption}>
              {names.length > 0 && <a href="#methods">What goes in: methods, p. {book.pageAt.methods}</a>}
              {book.made > 0 && (
                <a href="#experiments">
                  What came out: {book.made === 1 ? 'one experiment' : `${book.made} experiments`}, p. {book.pageAt.experiments}
                </a>
              )}
            </figcaption>
          )}
        </figure>
      </Row>
    </>
  )
}

const Asides = ({ page, book }) =>
  page.entries.map((e, i) => (
    <Row key={i} margin={<h2 className={s.marginHead}>{e.title}{e.from && <small> continued</small>}</h2>}>
      {e.name && (
        <h3 className={`${s.sideName} ${hand(e.name)}`} dir="auto">
          {e.url ? <a href={e.url}>{e.name}</a> : e.name}
        </h3>
      )}
      <Writing pieces={e.pieces} book={book} />
    </Row>
  ))

function Contents({ page, book, first }) {
  return (
    <>
      <Row>
        <h2 className={first ? `${s.title} ${s.hand}` : s.sr}>Experiments</h2>
        {first && <Underline seed={21} draws={book.fresh('experiments')} />}
      </Row>
      <ol className={s.contents}>
        {page.list.map((e) => (
          <li key={e.id}>
            <a href={`#${e.id}`}>
              <span className={s.contentsNo}>{e.no}</span>
              <span className={`${s.contentsName} ${hand(e.name)}`} dir="auto">{e.name}</span>
              {e.date && <bdi className={`${s.contentsDate} ${s.date}`}>{e.date}</bdi>}
              <span className={s.contentsPage}>p. {book.pageOf[e.id]}</span>
            </a>
          </li>
        ))}
      </ol>
    </>
  )
}

function Experiment({ page, book, draws }) {
  const e = page.entries[0]
  const strokes = useMemo(() => (e.sketch && !e.from ? draw(e.sketch) : null), [e])
  const sections = []
  for (const p of e.pieces) {
    const last = sections[sections.length - 1]
    if (last?.name === p.section) last.pieces.push(p)
    else sections.push({ name: p.section, pieces: [p] })
  }
  const sketch = strokes && (
    <Row key="sketch">
      <figure className={s.sketch}>
        <Drawing strokes={strokes} wide={24} high={10} draws={draws} />
        <figcaption dir="ltr">{e.sketch.kind === 'curve' ? 'Sketch only. Nothing was plotted.' : 'Sketch, not to scale.'}</figcaption>
      </figure>
    </Row>
  )
  const afterAim = sections[0]?.name === 'Aim'
  return (
    <article aria-labelledby={e.from ? undefined : e.id} aria-label={e.from ? `${e.name}, continued` : undefined}>
      {!e.from && (
        <Row margin={<span className={s.number}>Exp. {e.no}</span>}>
          <h3 id={e.id} className={`${s.title} ${hand(e.name)}`} dir="auto" tabIndex={-1}>
            {e.name}
          </h3>
          <Underline seed={hash(e.name)} draws={draws} />
        </Row>
      )}
      {!afterAim && sketch}
      {sections.map((x, i) => (
        <Fragment key={x.name}>
          <Row margin={<h4 className={`${s.marginHead} ${x.name === 'Conclusion' ? s.redHead : ''}`}>{x.name}{e.same && i === 0 && <small> continued</small>}</h4>}>
            {x.name === 'Conclusion' ? (
              <Conclusion live={book.live} seed={hash(e.name)}>
                <Writing pieces={x.pieces} book={book} />
              </Conclusion>
            ) : (
              <Writing pieces={x.pieces} book={book} />
            )}
          </Row>
          {i === 0 && afterAim && sketch}
        </Fragment>
      ))}
      {e.url && !page.more && (
        <Row>
          <p className={s.record}>
            <a href={e.url}>{plainUrl(e.url)}</a>
          </p>
        </Row>
      )}
    </article>
  )
}

// Time in the log, ruled on the squares: a bar for each dated job
function Chart({ chart, draws }) {
  const { rows, wide, ticks, scale } = chart
  const strokes = useMemo(() => {
    const p = bars(wide, rows)
    return p.strokes
  }, [wide, rows])
  const high = rows.length * 2 + 2
  return (
    <figure className={s.chart} aria-hidden="true">
      <div className={s.plot} style={{ '--wide': 24, '--high': high }}>
        <Drawing strokes={strokes} wide={24} high={high} draws={draws} />
        {rows.map((r, i) => {
          const before = r.side === 'before'
          return (
            <span
              key={i}
              className={`${s.barName} ${hand(r.name)}`}
              style={{ '--row': i, ...(before ? { '--from': 0, '--room': Math.max(0, r.a + 1) } : { '--from': 1 + r.b + (r.open ? 1 : 0), '--room': Math.max(0, 23 - r.b) }) }}
              data-side={before ? 'before' : 'after'}
            >
              {r.name}
            </span>
          )
        })}
        {ticks.map((t) => (
          <span key={t.x} className={s.tick} style={{ '--x': t.x + 1 }}>
            {t.text}
          </span>
        ))}
      </div>
      <figcaption>
        <bdi>{scale}.</bdi>
      </figcaption>
    </figure>
  )
}
function bars(wide, rows) {
  const p = pad(41)
  const foot = rows.length * 2 + 0.5
  p.line(1, 0, 1, foot, { by: 0.03 }).line(1, foot, Math.min(23.8, wide + 1.6), foot, { by: 0.03 })
  rows.forEach((r, i) => {
    const y = i * 2 + 0.5
    const [a, b] = [1 + r.a, 1 + r.b]
    if (r.open) p.path([[b, y + 1.2], [a, y + 1.2], [a, y], [b, y]], { by: 0.03, rest: false }).arrow(b + 0.1, y + 0.6, b + 1, y + 0.6)
    else p.path([[a, y], [b, y], [b, y + 1.2], [a, y + 1.2], [a, y]], { by: 0.03 })
    p.hatch(a, y, b - a, 1.2, 0.45)
  })
  return p
}

const Log = ({ page, book, first }) => (
  <>
    <Row className={first ? '' : s.none}>
      <h2 className={first ? `${s.title} ${s.hand}` : s.sr}>Log</h2>
      {first && <Underline wide={7} seed={33} draws={book.fresh('log')} />}
    </Row>
    {page.chart && (
      <Row>
        <Chart chart={page.chart} draws={book.fresh('log')} />
      </Row>
    )}
    {page.entries.map((e) => (
      <article key={e.id}>
        <Row margin={!e.from && e.date ? <span className={s.when}><bdi className={s.date}>{e.date}</bdi></span> : null} className={s.entry}>
          {!e.from && (
            <>
              <h3 id={e.id} className={`${s.post} ${hand(e.title)}`} dir="auto" tabIndex={-1}>
                {e.title}
              </h3>
              {(e.at || e.url) && (
                <p className={`${s.at} ${inHand(e.at) ? '' : s.upright}`} dir="auto">
                  {e.url ? <a href={e.url}>{e.at || plainUrl(e.url)}</a> : e.at}
                </p>
              )}
            </>
          )}
          <Writing pieces={e.pieces} book={book} />
        </Row>
      </article>
    ))}
  </>
)

function Methods({ page, book, first }) {
  return (
    <>
      <Row className={first ? '' : s.none}>
        <h2 className={first ? `${s.title} ${s.hand}` : s.sr}>{book.hasMethods ? 'Methods and materials' : 'Methods'}</h2>
        {first && <Underline wide={18} seed={44} draws={book.fresh('methods')} />}
      </Row>
      {page.how.length > 0 && (
        <Row margin={<h3 className={s.marginHead}>Usual way</h3>}>
          <Writing pieces={page.how} book={book} />
        </Row>
      )}
      {page.groups.length > 0 && (
        <div className={s.table} role="table" aria-label="Methods, and the pages where each was used">
          <div role="rowgroup">
            <div role="row" className={`${s.line} ${s.headLine}`}>
              <span role="columnheader">Method</span>
              <span role="columnheader">Times</span>
              <span role="columnheader">Used on</span>
              <Ruled seed={1} />
            </div>
          </div>
          {page.groups.map((g, i) => (
            <div role="rowgroup" key={i}>
              {g.name && (
                <div role="row" className={s.groupLine}>
                  <span role="rowheader" className={hand(g.name)} dir="auto">
                    {g.name}
                    {g.from && <small> continued</small>}
                  </span>
                  <Ruled seed={i + 200} />
                </div>
              )}
              {g.rows.map((row) => (
                <div role="row" key={row.id} id={`method-${row.id}`} className={s.line} tabIndex={-1}>
                  <span role="rowheader" dir="auto">{row.name}</span>
                  <span role="cell">
                    <Tally n={Math.min(row.refs.length, 15)} seed={hash(row.id)} />
                    <span className={s.sr}>{row.refs.length}</span>
                  </span>
                  <span role="cell" className={s.refs}>
                    {row.refs.map((r) => (
                      <a key={r.id} href={`#${r.id}`}>
                        p. {r.page}
                        <span className={s.sr}>, {r.name}</span>
                      </a>
                    ))}
                  </span>
                  <Ruled seed={hash(row.id) % 997} />
                  {book.ring(`method-${row.id}`)}
                </div>
              ))}
            </div>
          ))}
          <span className={s.uprights} aria-hidden="true">
            <i><Ruled seed={5} upright /></i>
            <i><Ruled seed={6} upright /></i>
          </span>
        </div>
      )}
    </>
  )
}

const Training = ({ page, book, first }) => (
  <>
    <Row className={first ? '' : s.none}>
      <h2 className={first ? `${s.title} ${s.hand}` : s.sr}>Training record</h2>
      {first && <Underline wide={14} seed={55} draws={book.fresh('training')} />}
    </Row>
    <div className={s.slips}>
      {page.slips.map((e, i) => (
        <article key={i} className={s.slip}>
          <h3 dir="auto">{e.url ? <a href={e.url}>{e.institution}</a> : e.institution}</h3>
          {(e.degree || e.date) && (
            <dl>
              {e.degree && (
                <div>
                  <dt>Award</dt>
                  <dd dir="auto">{e.degree}</dd>
                </div>
              )}
              {e.date && (
                <div>
                  <dt>Dates</dt>
                  <dd><bdi className={s.date}>{e.date}</bdi></dd>
                </div>
              )}
            </dl>
          )}
          <i className={s.tape} />
          <i className={s.tape} />
        </article>
      ))}
    </div>
  </>
)

const Contacts = ({ page, book }) => (
  <div className={s.pasted}>
    <h2>If found, please return to</h2>
    <p className={hand(book.name)} dir="auto">{book.name}</p>
    <dl>
      {page.links.map((l, i) => (
        <div key={i}>
          <dt>{l.label}</dt>
          <dd>
            <a href={l.href}>{l.text}</a>
          </dd>
        </div>
      ))}
    </dl>
  </div>
)

const KIND = { title: Owner, asides: Asides, contents: Contents, experiment: Experiment, log: Log, methods: Methods, training: Training }

function Page({ page, part, book, first, last }) {
  const Body = KIND[page.kind]
  const prev = page.no - 1
  return (
    <section className={`${s.page} ${page.kind === 'title' ? s.first : ''}`} id={page.id} aria-label={`Page ${page.no}`}>
      <header className={s.head}>
        <dl className={s.box}>
          <div>
            <dt>Subject</dt>
            <dd className={s.hand}>{page.subject}</dd>
          </div>
          {page.date && (
            <div>
              <dt>Date</dt>
              <dd className={`${s.hand} ${s.date}`}>{page.date}</dd>
            </div>
          )}
        </dl>
        <p className={s.no}>
          <span className={s.sr}>Page </span>
          {page.no}
        </p>
      </header>
      {page.from && <p className={s.carried}>continued from p. {prev}</p>}
      <Body page={page} book={book} first={first} draws={first && book.fresh(part.id)} />
      <footer className={s.foot}>
        <p className={s.on}>
          {page.more ? (
            <span>continued overleaf</span>
          ) : last && part.next ? (
            <a href={`#${part.next.id}`}>
              {part.next.id === 'contacts' ? 'on to the back cover' : `on to ${part.next.label}, p. ${part.next.pages[0].no}`}
            </a>
          ) : null}
        </p>
        <p className={s.signed}>
          <span className={s.printed}>Signed</span>
          <span className={hand(book.name)}>{book.name}</span>
        </p>
      </footer>
    </section>
  )
}

export default function LabNotebook({ resume, settings }) {
  const router = useRouter()
  const [today, setToday] = useState(0)
  const m = useMemo(() => notebook(resume, settings, today), [resume, settings, today])
  const [live, setLive] = useState(false) // scripts have taken over: one part at a time
  const [open, setOpen] = useState('owner')
  const [read, setRead] = useState([]) // parts left at least once: their ink is dry
  const [rings, setRings] = useState([]) // everything ringed so far, the last one still wet
  const [wet, setWet] = useState('')
  const [picked, setPicked] = useState(null) // the flag the arrow keys are on
  const root = useRef(null)
  const goal = useRef(null) // where to scroll once the right part is showing
  const now = useRef('owner')

  const longest = Math.max(...m.name.split(/[\s-]+/).map((w) => [...w].length))
  const funnels = Math.max(1, m.feeds.length)
  const bench = useMemo(() => ({ funnels, ...apparatus(funnels) }), [funnels])

  // opens the part that holds `id`, and goes to it
  const show = useCallback(
    (id, y) => {
      const part = m.where[id]
      if (!part) return false
      const leaving = now.current
      now.current = part
      goal.current = { id: id === part ? '' : id, y }
      setPicked(null)
      if (leaving !== part) setRead((r) => (r.includes(leaving) ? r : [...r, leaving]))
      setOpen(part)
      const rung = /^(method|use)-/.test(id) && y === undefined ? id : ''
      setWet(rung)
      if (rung) setRings((r) => (r.includes(rung) ? r : [...r, rung]))
      return true
    },
    [m]
  )

  useBrowserLayoutEffect(() => {
    const d = new Date()
    setToday(d.getFullYear() + d.getMonth() / 12)
  }, [])

  useBrowserLayoutEffect(() => {
    setLive(true)
    const id = addressed()
    if (id) show(id)
  }, [show])

  // runs after every render, but only a visit that has somewhere to go does anything
  useBrowserLayoutEffect(() => {
    const to = goal.current
    if (!to || !live) return
    goal.current = null
    const el = to.id && to.y === undefined && document.getElementById(to.id)
    if (!el) {
      // not returned: newer browsers answer with a promise, which React would take for a clean-up
      window.scrollTo({ top: to.y || 0, behavior: 'instant' })
      return
    }
    const whole = to.id.startsWith('p-') || to.id.startsWith('experiment-')
    ;(whole ? el.closest('section') : el).scrollIntoView({ block: whole ? 'start' : 'center', behavior: 'instant' })
    if (window.self === window.top || document.hasFocus()) el.focus({ preventScroll: true })
  })

  useEffect(() => {
    const here = window.location.pathname
    const onPop = () => window.location.pathname === here && show(addressed() || 'owner', window.history.state?.notebookY ?? 0)
    // a part is put back where it was left; a reload is left to the browser
    const manual = () => (window.history.scrollRestoration = 'manual')
    const auto = () => (window.history.scrollRestoration = 'auto')
    manual()
    window.addEventListener('popstate', onPop)
    window.addEventListener('pagehide', auto)
    window.addEventListener('pageshow', manual)
    router.beforePopState(() => window.location.pathname !== here)
    return () => {
      auto()
      window.removeEventListener('popstate', onPop)
      window.removeEventListener('pagehide', auto)
      window.removeEventListener('pageshow', manual)
      router.beforePopState(() => true)
    }
  }, [show, router])

  // the page behind the book takes the colour of the cover
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--cover')
    return () => {
      document.body.style.background = before
    }
  }, [settings])

  const onClick = (e) => {
    const a = e.target.closest?.('a[href^="#"]')
    if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const id = a.getAttribute('href').slice(1)
    if (!m.where[id]) return
    e.preventDefault()
    const { history, location, scrollY } = window
    const path = `${location.pathname}${location.search}#${encodeURIComponent(id)}`
    history.replaceState({ ...history.state, notebookY: scrollY }, '')
    if (addressed() !== id) history.pushState({ ...history.state, as: path, notebookY: undefined }, '', path)
    show(id)
  }

  const onFlagKey = (e) => {
    const ids = m.parts.map((p) => p.id)
    const at = ids.indexOf(e.target.dataset.flag)
    const rtl = m.rtl ? -1 : 1
    const step = { ArrowDown: 1, ArrowUp: -1, ArrowRight: rtl, ArrowLeft: -rtl }[e.key]
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? ids.length - 1 : step ? (at + step + ids.length) % ids.length : -1
    if (next >= 0) {
      e.preventDefault()
      setPicked(ids[next])
      e.currentTarget.querySelector(`[data-flag="${ids[next]}"]`)?.focus()
    } else if (e.key === ' ') {
      e.preventDefault()
      e.target.click()
    }
  }

  const book = {
    ...m,
    live,
    bench,
    nameSize: longest > 17 ? 's' : longest > 11 ? 'm' : 'l',
    pageAt: Object.fromEntries(m.parts.map((p) => [p.id, p.pages[0].no])),
    hasMethods: resume.skills.length > 0,
    fresh: (part) => !read.includes(part),
    ring: (id) => rings.includes(id) && <Loop kind="ring" seed={hash(id)} state={id === wet ? 'go' : 'still'} />,
  }

  const style = {}
  for (const [k, name] of Object.entries(COLORS)) if (HEX.test(settings?.colors?.[k] || '')) style[name] = settings.colors[k]
  const stop = picked || open

  return (
    <div ref={root} className={`${s.book} ${fontVars}`} style={style} dir={m.rtl ? 'rtl' : 'ltr'} data-live={live || undefined} onClick={onClick}>
      <p className={s.stamp} aria-hidden="true">
        Laboratory notebook
      </p>
      <nav className={s.flags} aria-label="Parts of the notebook">
        <div role={live ? 'tablist' : undefined} aria-label={live ? 'Parts of the notebook' : undefined} onKeyDown={live ? onFlagKey : undefined}>
          {m.parts.map((p) => (
            <a
              key={p.id}
              id={`flag-${p.id}`}
              data-flag={p.id}
              data-open={live && open === p.id ? '' : undefined}
              href={`#${p.id}`}
              className={s.flag}
              aria-label={p.label}
              {...(live && { role: 'tab', 'aria-selected': open === p.id, 'aria-controls': p.id, tabIndex: stop === p.id ? 0 : -1 })}
            >
              <span className={s.long}>{p.label}</span>
              <span className={s.short}>{p.short}</span>
            </a>
          ))}
        </div>
      </nav>
      <main className={s.leaves}>
        {m.parts.map((p) => (
          <div
            key={p.id}
            id={p.id}
            className={`${s.part} ${live && open !== p.id ? s.shut : ''} ${p.id === 'contacts' ? s.backCover : ''}`}
            {...(live && { role: 'tabpanel', 'aria-labelledby': `flag-${p.id}` })}
          >
            {p.id === 'contacts' ? (
              <section id="back-cover" aria-label="Inside the back cover">
                <Contacts page={p.pages[0]} book={book} />
              </section>
            ) : (
              <>
                {p.id === 'experiments' && p.pages[0].kind !== 'contents' && <h2 className={s.sr}>Experiments</h2>}
                {p.pages.map((page, i) => (
                  <Page key={page.id} page={page} part={p} book={book} first={i === 0} last={i === p.pages.length - 1} />
                ))}
              </>
            )}
          </div>
        ))}
      </main>
    </div>
  )
}
