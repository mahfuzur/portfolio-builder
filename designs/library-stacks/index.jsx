import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import Pages from './Pages'
import Rosette from './Rosette'
import { useShelf } from './useShelf'
import { buildShelf } from './volumes'
import s from './stacks.module.css'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['wall', 'wood', 'oxblood', 'green', 'gilt', 'page']
const STEP = 120 // one of the two steps in which a book leaves the shelf
const SHEET = '(max-width: 699px), (max-height: 520px)'

// The printed HTML is a column of headed sections. This line, run as the page is read, stands
// the books up; if the rest of the scripts have not come after six seconds it lays them down again.
const STAND = `(function(r){r.dataset.mode='shelf';setTimeout(function(){if(!('live' in r.dataset))r.removeAttribute('data-mode')},6000)})(document.currentScript.parentElement)`

export default function LibraryStacks({ resume, settings }) {
  const m = useMemo(() => buildShelf(resume, settings), [resume, settings])
  const [open, setOpen] = useState([])
  const [tip, setTip] = useState(null)
  const [section, setSection] = useState(null)
  const [stop, setStop] = useState(null) // the one spine the Tab key goes to
  const root = useRef(null)
  const scroller = useRef(null)
  const track = useRef(null)
  const nav = useRef(null)
  const timer = useRef(0)
  const fresh = useRef(null)
  const shelf = useShelf({ scroller, track, nav, open, rtl: m.dir === 'rtl', onSection: setSection })
  const { reveal, settle, glide, startOf } = shelf

  useLayoutEffect(() => {
    root.current.dataset.mode = 'shelf'
    root.current.dataset.live = ''
  }, [])

  // the wall goes on behind the page
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--wall')
    return () => {
      document.body.style.background = before
      clearTimeout(timer.current)
    }
  }, [])

  const spines = () => [...track.current.querySelectorAll('[data-spine]')]
  const spineOf = (id) => track.current.querySelector(`[data-spine="${id}"]`)
  const focusSpine = useCallback(
    (el) => {
      if (!el) return
      setStop(el.dataset.spine)
      el.focus({ preventScroll: true })
      reveal(el.closest('[data-book]'))
    },
    [reveal]
  )

  const pull = (id) => {
    clearTimeout(timer.current)
    setStop(id)
    const out = () => {
      fresh.current = id
      setTip(null)
      // where a book fills the screen under the shelf there is room for one
      setOpen((o) => (window.matchMedia(SHEET).matches ? [id] : [...o.filter((x) => x !== id), id]))
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return out()
    setTip(id)
    timer.current = setTimeout(out, STEP)
  }
  const putBack = (id) => {
    const inside = document.activeElement?.closest('[data-panel]')
    setOpen((o) => o.filter((x) => x !== id))
    if (inside) requestAnimationFrame(() => focusSpine(spineOf(id)))
  }
  const toggle = (id) => (open.includes(id) ? putBack(id) : pull(id))

  // the neighbours jump aside in the same step in which the book comes out
  useLayoutEffect(() => {
    const id = fresh.current
    fresh.current = null
    if (id) reveal(spineOf(id).closest('[data-book]'), true)
    else settle()
  }, [open, reveal, settle])

  const onRef = (e, id) => {
    e.preventDefault()
    if (!open.includes(id)) pull(id)
    requestAnimationFrame(() => focusSpine(spineOf(id)))
  }

  // arrow keys work anywhere on the page
  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return
      const book = document.activeElement?.closest?.('[data-book]')
      const list = spines()
      if (!list.length) return
      const at = list.findIndex((x) => x.closest('[data-book]') === book)
      const go = (i) => {
        e.preventDefault()
        focusSpine(list[Math.max(0, Math.min(list.length - 1, i))])
      }
      const ahead = m.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
      const back = m.dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
      const home = list.findIndex((x) => x.dataset.spine === stop)
      if (e.key === ahead) go(at < 0 ? home + (home < 0 ? 1 : 0) : at + 1)
      else if (e.key === back) go(at < 0 ? home : at - 1)
      else if (e.key === 'Home') go(0)
      else if (e.key === 'End') go(list.length - 1)
      else if (e.key === 'Escape' && open.length) {
        const id = book && open.includes(book.dataset.book) ? book.dataset.book : open[open.length - 1]
        setOpen((o) => o.filter((x) => x !== id))
        requestAnimationFrame(() => focusSpine(spineOf(id)))
      } else if ((e.key === 'PageDown' || e.key === 'PageUp') && open.length) {
        const el = book && open.includes(book.dataset.book) ? book : spineOf(open[open.length - 1]).closest('[data-book]')
        e.preventDefault()
        el.dispatchEvent(new CustomEvent('turnpage', { detail: e.key === 'PageDown' ? 1 : -1 }))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, stop, m, focusSpine])

  const jump = (e, id) => {
    e.preventDefault()
    const part = document.getElementById(id)
    const first = part.querySelector('[data-book], [data-end]')
    glide(id === 'about' ? 0 : startOf(first), 160)
    const target = first.querySelector('[data-spine]') || first.querySelector('a')
    if (target) {
      if (target.dataset.spine) setStop(target.dataset.spine)
      target.focus({ preventScroll: true })
    }
  }

  const style = { '--petal': m.cover.petals }
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]

  const { cover } = m
  const opens = cover.chapters.length > 0
  const coverOpen = open.includes(cover.id)
  const first = opens ? cover.id : m.runs[0]?.books[0].id
  const tabStop = stop || first
  const plates = [{ id: 'about', label: m.aboutLabel }, ...m.runs, ...(m.slip.length ? [{ id: 'contact', label: m.contactLabel }] : [])]
  const shared = { petals: cover.petals, find: m.find, onRef }

  return (
    <div
      ref={root}
      data-root=""
      dir={m.dir}
      className={`${fonts} ${s.root}`}
      style={style}
      data-sheet={open.length > 0 || undefined}
      suppressHydrationWarning
    >
      <script dangerouslySetInnerHTML={{ __html: STAND }} />
      <main className={s.scroller} ref={scroller}>
        <div className={s.track} ref={track}>
          <nav className={s.nav} ref={nav} aria-label="Sections" data-count={plates.length}>
            {plates.length > 1 &&
              plates.map((p) => (
                <Fragment key={p.id}>
                  <i />
                  <a href={`#${p.id}`} aria-current={section === p.id || undefined} onClick={(e) => jump(e, p.id)}>
                    {p.label}
                  </a>
                </Fragment>
              ))}
          </nav>

          <section className={s.near} id="about" data-section="">
            <div
              className={s.display}
              data-book={cover.id}
              data-near=""
              data-open={coverOpen || undefined}
              data-tip={tip === cover.id || undefined}
              data-cloth={cover.cloth}
            >
              <div className={s.cover}>
                <div className={s.stamp} data-bare={(!cover.sentence && !cover.label && !cover.where) || undefined}>
                  <Corners />
                  <h1 className={s.name} style={{ '--em': cover.name.width.toFixed(2), '--n': cover.name.all.length, '--run': cover.em.toFixed(2) }} data-upright={cover.upright || undefined}>
                    {cover.name.all.map((l, i) => (
                      <span key={i}>{l}{i < cover.name.all.length - 1 && !l.endsWith('-') ? ' ' : ''}</span>
                    ))}
                  </h1>
                  <Rosette petals={cover.petals} className={s.device} />
                  {cover.sentence && <p className={s.sentence} data-long={cover.sentence.length > 110 || undefined}>{cover.sentence}</p>}
                  {(cover.label || cover.where) && (
                    <p className={s.label}>
                      {cover.label && <span>{cover.label}</span>}
                      {cover.where && <span>{cover.where}</span>}
                    </p>
                  )}
                </div>
                {opens && (
                  <button
                    type="button"
                    className={s.lift}
                    data-spine={cover.id}
                    tabIndex={tabStop === cover.id ? 0 : -1}
                    aria-expanded={coverOpen}
                    aria-label={`${m.aboutLabel}: ${cover.title}`}
                    onClick={() => toggle(cover.id)}
                  />
                )}
                <Mark of={cover.mark} />
              </div>
              <Stand />
              {opens && (
                <div className={s.panel} data-panel="">
                  <Pages v={cover} isOpen={coverOpen} onClose={() => putBack(cover.id)} {...shared} />
                </div>
              )}
            </div>
          </section>

          {m.runs.map((r) => (
            <section key={r.id} id={r.id} className={s.run} data-section="" aria-labelledby={`${r.id}-h`}>
              <h2 id={`${r.id}-h`} className={s.plate}>
                {r.label}
              </h2>
              <ol className={s.books}>
                {r.books.map((v) => {
                  const isOpen = open.includes(v.id)
                  return (
                    <li
                      key={v.id}
                      id={v.id}
                      className={s.book}
                      data-book={v.id}
                      data-cloth={v.cloth}
                      data-open={isOpen || undefined}
                      data-tip={tip === v.id || undefined}
                      style={{ '--w': `${v.width}px`, '--tall': v.tall.toFixed(3), '--shade': `${Math.abs(v.shade)}%`, '--toward': v.shade < 0 ? '#000' : '#fff' }}
                    >
                      <button
                        type="button"
                        className={s.spine}
                        data-spine={v.id}
                        data-bands={v.bands}
                        data-box={v.kind === 'box' || undefined}
                        tabIndex={tabStop === v.id ? 0 : -1}
                        aria-expanded={isOpen}
                        aria-label={[v.title, v.by, v.years].filter(Boolean).join(', ')}
                        onFocus={() => setStop(v.id)}
                        onClick={() => toggle(v.id)}
                      >
                        <span className={s.dates}>
                          {v.span.map((y) => (
                            <span key={y}>{y}</span>
                          ))}
                        </span>
                        <span className={s.bandTop} />
                        <span className={s.titles} data-upright={v.upright || undefined}>
                          <span className={s.titleRun} style={{ '--size': `${v.size.toFixed(1)}px`, '--em': Math.max(3, v.em).toFixed(2) }}>
                            {v.lines.map((l, i) => (
                              <span key={i}>{l}</span>
                            ))}
                          </span>
                          {v.second && (
                            <span className={s.role} style={{ '--em': v.secondEm.toFixed(2) }}>
                              {v.second}
                            </span>
                          )}
                        </span>
                        <span className={s.bandFoot} />
                        <Mark of={v.mark} />
                      </button>
                      <div className={s.panel} data-panel="">
                        <Pages v={v} isOpen={isOpen} onClose={() => putBack(v.id)} {...shared} />
                      </div>
                    </li>
                  )
                })}
              </ol>
            </section>
          ))}

          {m.slip.length > 0 && (
            <section id="contact" className={s.end} data-section="" aria-labelledby="contact-h">
              <h2 id="contact-h" className={s.plate}>
                {m.contactLabel}
              </h2>
              <div className={s.board} data-end="">
                <div className={s.pocket}>
                  <div className={s.slip} data-slip="">
                    <p className={s.slipHead}>Request slip</p>
                    <dl>
                      {m.slip.map((x, i) => (
                        <div key={i}>
                          <dt>{x.k}</dt>
                          <dd>
                            <a href={x.url} dir="ltr">
                              {x.text.split(/(?<=[@./])/).map((bit, k) => (
                                <Fragment key={k}>
                                  {bit}
                                  <wbr />
                                </Fragment>
                              ))}
                            </a>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                  <div className={s.sleeve} aria-hidden="true">
                    <span>{cover.title}</span>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>

      {m.count > 0 && (
        <p className={s.hint}>
          <span dir="ltr">
            Choose a spine to open the book.{m.count > 1 && <span className={s.wide}> Two can stand open side by side.</span>}
          </span>
          {open.length > 1 && (
            <button
              type="button"
              onClick={() => {
                setOpen([])
                requestAnimationFrame(() => focusSpine(spineOf(tabStop)))
              }}
            >
              Put every book back
            </button>
          )}
        </p>
      )}
    </div>
  )
}

// The small paper label at the foot of a volume. The scheme is this shelf's own: a letter for the
// section and a running number, and for a project the mark of the job it is shelved with.
function Mark({ of }) {
  return (
    <span className={s.mark} aria-hidden="true">
      {of.map((x, i) => (
        <span key={i}>{x}</span>
      ))}
    </span>
  )
}

function Corners() {
  return ['a', 'b', 'c', 'd'].map((k) => (
    <svg key={k} className={s.corner} data-at={k} viewBox="0 0 60 60" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
      <path d="M4 56V22C4 12 12 4 22 4H56" />
      <path d="M4 40C20 40 24 34 24 24C34 24 40 20 40 4" />
      <path d="M12 30C18 30 20 26 16 23C13 21 10 24 12 27M30 12C30 18 26 20 23 16C21 13 24 10 27 12" />
      <circle cx="29" cy="29" r="2.4" fill="currentColor" stroke="none" />
    </svg>
  ))
}

function Stand() {
  return (
    <span className={s.stand} aria-hidden="true">
      <i />
      <i />
    </span>
  )
}
