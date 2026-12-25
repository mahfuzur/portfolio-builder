import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import Column from './Column'
import { fontVars } from './fonts'
import { LINES, openBook } from './model'
import s from './ledger.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['page', 'feint', 'rule', 'ink', 'cloth', 'ochre']
const WIDEN = 620 // ms a column takes to widen, before its first line is entered

// The month the book is made up to. The built page carries the month it was built in, and while the page
// is being taken over by scripts that same month is read back, so the two agree; then it moves to today.
const never = () => () => {}
const today = () => new Date().toISOString().slice(0, 7)
const built = () => (typeof document !== 'undefined' && document.querySelector('[data-made-up]')?.dataset.madeUp) || today()

// With scripts off, and in print, every column is printed open, one under another, with all its lines.
const slim = `.${s.lines} .${s.remarks}{grid-row:2;grid-column:1/-1;padding-inline:32px 8px;box-shadow:none}
.${s.lines} tr:is(.${s.carry},.${s.total}) .${s.remarks}{display:none}`
const FLAT = `
.${s.columns}{display:block}
.${s.column}{display:block;overflow:visible}
.${s.column}::before{display:none}
.${s.panel}{display:block;min-height:0;overflow:visible}
.${s.lines},.${s.lines} :is(thead,tbody,tfoot,th,td){display:block}
.${s.lines} :is(.${s.entries},thead,.${s.forward},tfoot) tr{display:grid;grid-template-columns:var(--wide);animation:none;visibility:visible;opacity:1}
.${s.lines} tr .${s.amount}{display:grid}
.${s.lines} tfoot{visibility:visible}
.${s.lines} :is(.${s.name},.${s.sub}){display:block;overflow:visible}
.${s.remarks} p{display:block;overflow:visible}
.${s.lines} tr .${s.more}{display:block}
.${s.panel} .${s.lines} tr.${s.carry},.${s.hint},.${s.strip},.${s.further},.${s.leaves},.${s.spine},.${s.see}{display:none}
@media (max-width:1000px){.${s.lines} tr.${s.total},.${s.lines} :is(.${s.entries},thead,.${s.forward}) tr{grid-template-columns:var(--mid)}.${s.lines} .${s.remarksHead}{display:none}${slim}}
@media (max-width:600px){.${s.lines} tr.${s.total},.${s.lines} :is(.${s.entries},thead,.${s.forward}) tr{grid-template-columns:var(--slim)}}
`.replace(/([^\s;{}])(?=[;}])/g, '$1!important')

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const REST = { open: null, leaf: 0, count: null, line: null, rove: 0, told: null, turned: 0 }

const Paras = ({ of }) => of.map((p, i) => <p key={i}>{p}</p>)

const Flourish = () => (
  <svg className={s.flourish} viewBox="0 0 300 20" aria-hidden="true">
    <path d="M4 11C40 2 78 3 122 10c34 6 62 7 92 0 24-6 42-9 58-5-18 0-34 5-54 11-32 8-66 6-100-1C80 7 44 5 4 11Z" />
    <circle cx="5" cy="11" r="2.1" />
    <circle cx="273" cy="5.4" r="2.6" />
  </svg>
)

export default function AccountBook({ resume, settings }) {
  const madeUp = useSyncExternalStore(never, today, built)
  const book = useMemo(() => openBook(resume, settings, madeUp), [resume, settings, madeUp])
  const { columns } = book
  // `count` is the number of lines entered so far while a column is being added up, and null once it is done
  const [at, setAt] = useState(REST)
  const [away, setAway] = useState(false) // the open column's heading has scrolled out of view
  const root = useRef(null)
  const heads = useRef({})
  const timer = useRef(0)
  const latest = useRef(at)
  useEffect(() => {
    latest.current = at
  })

  const col = (id) => columns.find((c) => c.id === id)

  // enters the lines of one leaf, one after another, and the figure steps with them
  const enter = useCallback((from, to, gap, delay) => {
    clearTimeout(timer.current)
    if (calm()) return setAt((a) => ({ ...a, count: null }))
    let n = from
    setAt((a) => ({ ...a, count: n }))
    const step = () => {
      n++
      setAt((a) => ({ ...a, count: n > to ? null : n }))
      if (n <= to) timer.current = setTimeout(step, gap)
    }
    timer.current = setTimeout(step, delay)
  }, [])

  const openColumn = useCallback(
    (id, first) => {
      const c = columns.find((x) => x.id === id)
      if (!c) return
      const lines = Math.min(LINES, c.entries.length)
      setAt({ ...REST, open: id })
      enter(0, lines, first ? Math.max(150, Math.min(560, 2800 / lines)) : 80, WIDEN)
    },
    [columns, enter]
  )

  // brings a heading up when it, or the lines about to be entered under it, would be out of view
  const intoView = (id) =>
    requestAnimationFrame(() => {
      const head = heads.current[id]
      const box = head?.getBoundingClientRect()
      if (box && (box.top < 0 || box.bottom > window.innerHeight * 0.75)) head.scrollIntoView({ block: 'start', behavior: calm() ? 'instant' : 'smooth' })
    })

  const act = {
    toggle(id) {
      if (at.open === id) {
        clearTimeout(timer.current)
        setAt(REST)
      } else openColumn(id)
      intoView(id)
    },
    show(id) {
      openColumn(id)
      intoView(id)
      heads.current[id]?.querySelector('button').focus({ preventScroll: true })
    },
    point(line, byKey) {
      if (byKey && at.count !== null) clearTimeout(timer.current)
      setAt((a) => ({ ...a, line, count: byKey ? null : a.count, rove: byKey ? line : a.rove }))
    },
    tell(e, id, i) {
      if (e.target.closest('a') || String(window.getSelection())) return
      const key = `${id}-${i}`
      setAt((a) => ({ ...a, told: a.told === key ? null : key, line: i, rove: i }))
    },
    turn(leaf) {
      const from = leaf * LINES
      const to = Math.min(col(at.open).entries.length, from + LINES)
      setAt((a) => ({ ...a, leaf, line: null, told: null, rove: from, turned: a.turned + 1 }))
      enter(from, to, 80, 420)
      intoView(at.open)
    },
    headKey(e) {
      if (e.key !== 'ArrowDown' || at.open === null) return
      const id = e.currentTarget.getAttribute('aria-controls')
      if (id !== `ab-${at.open}`) return
      e.preventDefault()
      document.querySelector(`#${id} [data-button="${at.leaf * LINES}"]`)?.focus()
    },
    lineKey(e) {
      if (!e.target.matches('[data-button]') || at.open === null) return
      const i = Number(e.target.dataset.button)
      const first = at.leaf * LINES
      const last = Math.min(col(at.open).entries.length, first + LINES) - 1
      const to = { ArrowDown: Math.min(last, i + 1), ArrowUp: i - 1, Home: first, End: last }[e.key]
      if (to === undefined) return
      e.preventDefault()
      if (to < first) heads.current[at.open].querySelector('button').focus()
      else e.currentTarget.querySelector(`[data-button="${to}"]`).focus()
    },
  }

  // the first column opens by itself, once
  const wish = settings?.opens
  const opens = wish === 'none' ? null : (columns.find((c) => c.id === wish) || columns[0])?.id
  const begun = useRef(false)
  useEffect(() => {
    if (!opens || begun.current) return
    if (calm()) {
      begun.current = true
      setAt({ ...REST, open: opens })
      return
    }
    const t = setTimeout(() => {
      begun.current = true
      if (latest.current.open === null) openColumn(opens, true)
    }, 700)
    return () => clearTimeout(t)
  }, [opens, openColumn])

  useEffect(() => () => clearTimeout(timer.current), [])

  // once the heading of the open column has gone off the top, its figure follows on a strip
  useEffect(() => {
    const head = heads.current[at.open]
    if (!head) return
    const io = new IntersectionObserver(([e]) => setAway(!e.isIntersecting && e.boundingClientRect.top < 0))
    io.observe(head)
    return () => io.disconnect()
  }, [at.open])

  useEffect(() => {
    const onKey = (e) => {
      const { open } = latest.current
      if (e.key !== 'Escape' || open === null || !root.current.contains(document.activeElement)) return
      clearTimeout(timer.current)
      setAt(REST)
      heads.current[open]?.querySelector('button').focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--cloth')
    return () => {
      document.body.style.background = before
    }
  }, [])

  const style = { '--tracks': columns.map((c) => (at.open === null ? '3.4fr' : c.id === at.open ? '13.6fr' : '1fr')).join(' '), '--n': columns.length, '--len': Math.max(10, [...book.name].length) }
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]

  return (
    <main
      ref={root}
      className={`${s.cover} ${fontVars}`} dir={book.rtl ? 'rtl' : 'ltr'} style={style} data-made-up={madeUp}>
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: FLAT }} />
      </noscript>
      <style media="print" dangerouslySetInnerHTML={{ __html: FLAT }} />

      <div className={s.book}>
        <div className={s.facing} aria-hidden="true" />
        <div className={s.ribbon} aria-hidden="true" />
        <div className={s.page}>
          <p className={s.madeUp}>Made up to {book.madeUp}</p>

          <header className={s.top} data-long={book.long || undefined} data-alone={!book.memo.length || undefined}>
            <div className={s.pasted}>
              <div className={s.label}>
                <p className={s.of}>An Account of</p>
                <h1 data-script={book.script || undefined}>{book.name}</h1>
                <Flourish />
                {book.role.length > 0 && (
                  <p className={s.role}>
                    {book.role.map((r) => (
                      <span key={r}>{r}</span>
                    ))}
                  </p>
                )}
                {book.sentence && <p className={s.sentence}>{book.sentence}</p>}
              </div>
            </div>
            {book.memo.length > 0 && (
              <section className={s.memo}>
                <h2>Memorandum</h2>
                <div>
                  <Paras of={book.memo} />
                </div>
              </section>
            )}
          </header>

          {columns.length > 0 && (
            <div className={s.columns} data-words={columns.every((c) => !c.figure) || undefined}>
              {columns.map((c, i) => (
                <Column
                  key={c.id}
                  col={c}
                  state={at.open === null ? 'closed' : at.open === c.id ? 'open' : 'narrow'}
                  order={Math.floor(i / 2) * 2}
                  last={i === columns.length - 1 && i % 2 === 0}
                  book={book}
                  at={at.open === c.id ? { ...at, away } : REST}
                  act={act}
                  refs={{ heads }}
                />
              ))}
            </div>
          )}

          {book.notes.length > 0 && (
            <div className={s.notes}>
              {book.notes.map(([title, text]) => (
                <section key={title}>
                  <h2>{title}</h2>
                  <Paras of={text} />
                </section>
              ))}
            </div>
          )}

          <footer className={s.foot}>
            {book.remit.length > 0 && (
              <section className={s.remit}>
                <h2>Remit to</h2>
                <dl>
                  {book.remit.map(([k, text, href], i) => (
                    <div key={i}>
                      <dt>{k}</dt>
                      <dd>
                        <a href={href}>{text}</a>
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            <div className={s.signed}>
              <p data-script={book.script || undefined}>{book.name}</p>
              <Flourish />
              <span>Signed</span>
            </div>
          </footer>

          {at.turned > 0 && (
            <div className={s.turning} aria-hidden="true">
              <div key={at.turned} className={s.leaf} onAnimationEnd={() => setAt((a) => ({ ...a, turned: 0 }))} />
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
