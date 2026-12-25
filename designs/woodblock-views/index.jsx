import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { columns, model, run, spoken } from './model'
import { Arrow, FRAME, Inks, Print, Seal, Thumb, stand, walkAt } from './Print'
import s from './woodblock-views.module.css'

const PAPER = '#efe3c7'
const COLORS = { blue: '#2e5e8e', persimmon: '#d85f3a', green: '#6e894d', seal: '#b2251d' }
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
// An ink darkens the paper it lies on, so what goes on the block is the wanted colour with the paper taken out of it.
const ink = (hex) => `rgb(${rgb(hex).map((v, i) => Math.min(255, Math.round((v / rgb(PAPER)[i]) * 255))).join(' ')})`

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// ---- the text panel

// an address may break after its slashes, dots and at sign, and only then in the middle of a word
const Address = ({ text }) => text.split(/(?<=[/@.])/).map((t, i) => (i ? [<wbr key={i} />, t] : t))

const Link = ({ link, children }) => (link ? <a href={link.href}>{children || <Address text={link.text} />}</a> : children)

// a name and a place are enough for a small box
const bare = ({ body = [], tail, rows, columns: cols, years, links }) => !(body.length || tail || rows || cols || years || links)

function Item({ step }) {
  const { title, meta, when, more, lead, body = [], tail, link, rows, columns: cols, years, links } = step
  const plain = body.filter((b) => !b.point)
  const points = body.filter((b) => b.point)
  return (
    <>
      {(title || meta || when) && (
        <div className={s.head}>
          {title && (
            <h3>
              {title}
              {more && <span className={s.more}> (continued)</span>}
            </h3>
          )}
          {(meta || when) && (
            <p className={s.meta}>
              {meta}
              {meta && when && ', '}
              {when && <bdi dir="ltr">{when}</bdi>}
            </p>
          )}
          {link && (
            <p className={s.link}>
              <Link link={link} />
            </p>
          )}
        </div>
      )}
      {!bare(step) && (
        <div className={s.body} data-lead={lead || undefined}>
          {plain.map((b, i) => (
            <p key={i}>{b.t}</p>
          ))}
          {points.length > 0 && (
            <ul className={s.points}>
              {points.map((b, i) => (
                <li key={i}>{b.t}</li>
              ))}
            </ul>
          )}
          {tail && <p className={s.tail}>{tail}</p>}
          {rows && (
            <ul className={s.rows}>
              {rows.map((r, i) => (
                <li key={i}>
                  <b>
                    <Link link={r.link}>{r.name}</Link>
                  </b>{' '}
                  {r.note}
                </li>
              ))}
            </ul>
          )}
          {cols && (
            <div className={s.columns}>
              {cols.map((g, i) => (
                <div key={i} style={{ '--wide': g.wide }}>
                  {g.name && (
                    <h3>
                      {g.name}
                      {g.more && <span className={s.more}> (continued)</span>}
                    </h3>
                  )}
                  <ul>
                    {g.keywords.map((k, j) => (
                      <li key={j}>{k}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
          {years && (
            <ul className={s.years} data-dated={years.some((y) => y.year) || undefined}>
              {years.map((y, i) => (
                <li key={i}>
                  {years.some((v) => v.year) && <bdi dir="ltr" className={s.year}>{y.year}</bdi>}
                  <div>
                    <h3>
                      <Link link={y.link}>{y.name}</Link>
                    </h3>
                    {y.note && <p>{y.note}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {links && (
            <ul className={s.links}>
              {links.map((l, i) => (
                <li key={i}>
                  <a href={l.href}>
                    <span>{l.kind}</span>
                    <b>
                      <Address text={l.text} />
                    </b>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  )
}

// set sideways, a script that runs right to left has to be turned the other way to start at the top
const rightward = (t) => /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u.test(t)

// ---- one print with its text

function View({ view, first, seal, name, step, live, shown, state, again, onStep }) {
  const total = view.steps.length
  const now = view.steps[step] || view.steps[0]
  const rest = live ? [] : view.steps.slice(1)
  const halves = first ? columns(name) : []
  const sealed = <Seal letters={seal.letters} rtl={seal.rtl} />
  return (
    <section className={s.view} id={view.key} aria-label={`${view.number}, ${view.section.toLowerCase()}`} hidden={live && !shown} data-view={view.key} data-state={state} data-again={again || undefined}>
      <div className={s.sheet}>
        <div className={s.print}>
          <Print name={view.key} count={view.count} spot={now?.item || 0} />
          <div className={s.press} aria-hidden="true" />
          <div className={s.corner}>
            <p className={s.title} dir="auto" data-turned={rightward(view.title) || undefined}>
              <span className={s.titleName}>{view.title}</span> <span className={s.titleNumber}>{view.number}</span>
            </p>
            {view.key !== 'contact' && sealed}
          </div>
          {first && (
            <div className={s.name}>
              <h1 dir="auto" data-turned={rightward(name) || undefined} style={{ '--run': Math.max(...halves.map(run)).toFixed(2), '--cols': halves.length }}>
                {halves.map((h, i) => (
                  <span key={i}>
                    {h}
                    {i < halves.length - 1 && !h.endsWith('-') ? ' ' : ''}
                  </span>
                ))}
              </h1>
            </div>
          )}
        </div>
        {now && (
          <div className={s.panel} data-kind={now.columns ? 'columns' : now.years ? 'years' : now.links ? 'links' : bare(now) ? 'bare' : 'item'}>
            <h2 className={s.section}>{view.section}</h2>
            <div className={s.text} key={step}>
              <Item step={now} />
            </div>
            {view.key === 'contact' && <div className={s.stamp}>{sealed}</div>}
            {total > 1 && (
              <div className={s.steps} data-wb-js="">
                <button type="button" onClick={() => onStep(-1)} aria-disabled={step === 0} aria-label="Previous note in this view">
                  <Arrow turn="up" />
                </button>
                <span>
                  {step + 1}
                  <i>of</i>
                  {total}
                </span>
                <button type="button" onClick={() => onStep(1)} aria-disabled={step === total - 1} aria-label="Next note in this view">
                  <Arrow turn="down" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {/* before the scripts are here, and for a page that never gets them, everything else the view has to say */}
      {rest.length > 0 && (
        <div className={s.rest}>
          {rest.map((r, i) => (
            <div key={i} className={s.text}>
              <Item step={r} />
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default function WoodblockViews({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const { views } = m
  const [live, setLive] = useState(false)
  const [at, setAt] = useState(0)
  const [prev, setPrev] = useState(null) // the print the new sheet is being laid over
  const [way, setWay] = useState(1)
  const [step, setStep] = useState(() => views.map(() => 0))
  const [seen, setSeen] = useState([0])
  const [quick, setQuick] = useState(false) // a print seen before goes faster
  const [said, setSaid] = useState('')
  const root = useRef(null)
  const walked = useRef(null)
  const seal = useMemo(() => ({ letters: m.seal, rtl: m.rtl }), [m])

  const tell = useCallback((i, k, whole) => setSaid(`${whole ? `${views[i].number}, ${views[i].section.toLowerCase()}. ` : `${k + 1} of ${views[i].steps.length}. `}${spoken(views[i].steps[k])}`), [views])

  const go = useCallback(
    (i) => {
      if (i === at || i < 0 || i >= views.length) return
      setWay(i > at ? 1 : -1)
      setPrev(still() ? null : at)
      setAt(i)
      setQuick(seen.includes(i))
      tell(i, step[i], true)
      try {
        window.history.replaceState(window.history.state, '', i ? `#${views[i].key}` : window.location.pathname + window.location.search)
      } catch {}
      if (window.scrollY > 0) window.scrollTo(0, 0)
    },
    [at, seen, step, tell, views]
  )
  const turn = useCallback(
    (by) => {
      const k = step[at] + by
      if (k < 0 || k >= views[at].steps.length) return false
      setStep((all) => all.map((v, i) => (i === at ? k : v)))
      tell(at, k, false)
      return true
    },
    [at, step, tell, views]
  )

  // take over from the page as it was sent: one view at a time from here on
  useEffect(() => {
    const i = views.findIndex((v) => `#${v.key}` === window.location.hash)
    if (i > 0) setAt(i)
    setLive(true)
    // an address with a view in it sent the browser down the stack; there is no stack any more
    const rise = i >= 0 ? requestAnimationFrame(() => window.scrollTo(0, 0)) : 0
    const before = document.body.style.background
    document.body.style.background = PAPER
    return () => {
      cancelAnimationFrame(rise)
      document.body.style.background = before
    }
  }, [views])
  useEffect(() => {
    const onHash = () => {
      const i = views.findIndex((v) => `#${v.key}` === window.location.hash)
      if (i >= 0) go(i)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [go, views])

  // once a print is finished it counts as seen: it keeps its colours in the margin and prints quicker next time
  useEffect(() => {
    if (!live) return
    const lift = setTimeout(() => setPrev(null), 320)
    const dry = setTimeout(() => setSeen((all) => (all.includes(at) ? all : [...all, at])), 1500)
    return () => {
      clearTimeout(lift)
      clearTimeout(dry)
      setSeen((all) => (all.includes(at) ? all : [...all, at]))
    }
  }, [at, live])

  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (/^(input|textarea|select)$/i.test(e.target?.tagName)) return
      const on = m.rtl ? 'ArrowLeft' : 'ArrowRight'
      const back = m.rtl ? 'ArrowRight' : 'ArrowLeft'
      let used = true
      if (e.key === on) go(at + 1)
      else if (e.key === back) go(at - 1)
      else if (e.key === 'ArrowDown') used = turn(1)
      else if (e.key === 'ArrowUp') used = turn(-1)
      else if (e.key === 'Home') go(0)
      else if (e.key === 'End') go(views.length - 1)
      else used = false
      if (used) e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [at, go, turn, m.rtl, views])

  // a sideways swipe stands in for the arrows
  useEffect(() => {
    const el = root.current
    let from = null
    const down = (e) => {
      from = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null
    }
    const lift = (e) => {
      if (!from) return
      const dx = e.changedTouches[0].clientX - from[0]
      const dy = e.changedTouches[0].clientY - from[1]
      from = null
      if (Math.abs(dx) > 48 && Math.abs(dx) > 1.6 * Math.abs(dy)) go(at + (dx < 0 ? 1 : -1) * (m.rtl ? -1 : 1))
    }
    el.addEventListener('touchstart', down, { passive: true })
    el.addEventListener('touchend', lift, { passive: true })
    return () => {
      el.removeEventListener('touchstart', down)
      el.removeEventListener('touchend', lift)
    }
  }, [at, go, m.rtl])

  // the traveller goes a little farther with every job, in short steps like the pictures of a flick book
  const jobs = views.findIndex((v) => v.key === 'experience')
  const job = jobs >= 0 ? step[jobs] : 0
  useEffect(() => {
    if (jobs < 0) return
    const people = root.current.querySelectorAll('[data-walker]')
    const n = views[jobs].steps.length
    const to = walkAt(n > 1 ? job / (n - 1) : 0.15)
    const put = (x, lift) => people.forEach((g) => g.setAttribute('transform', stand(x, lift)))
    const from = walked.current ?? to
    walked.current = to
    if (from === to || still()) return put(to, 0)
    let i = 0
    const tick = setInterval(() => {
      i++
      put(from + ((to - from) * i) / 8, i % 2 && i < 8 ? 4 : 0)
      if (i >= 8) clearInterval(tick)
    }, 75)
    return () => clearInterval(tick)
  }, [job, jobs, views])

  const style = { '--frame': FRAME }
  const picked = settings?.colors || {}
  for (const k of Object.keys(COLORS)) {
    const c = /^#[0-9a-f]{6}$/i.test(picked[k] || '') ? picked[k] : COLORS[k]
    const v = k === 'persimmon' ? 'warm' : k
    style[`--${v}`] = c
    if (k !== 'seal') style[`--ink-${v}`] = ink(c)
  }

  return (
    <div ref={root} className={`${s.root} ${fonts}`} dir={m.rtl ? 'rtl' : 'ltr'} data-live={live || undefined} data-rtl={m.rtl || undefined} data-brief={m.brief || undefined} data-way={way * (m.rtl ? -1 : 1)} data-printing={settings?.printing === 'none' ? 'none' : undefined} style={style}>
      <Inks />
      <noscript>
        <style>{'[data-wb-js]{display:none!important}'}</style>
      </noscript>
      <main className={s.stage}>
        {views.map((v, i) => (
          <View key={v.key} view={v} first={i === 0} name={m.name} seal={seal} step={step[i]} live={live} shown={i === at || i === prev} state={live ? (i === at ? (prev === null ? 'here' : 'laid') : 'under') : undefined} again={quick && i === at} onStep={turn} />
        ))}
      </main>
      {views.length > 1 && (
        <nav className={s.margin} aria-label="The series">
          <button type="button" className={s.back} data-wb-js="" onClick={() => go(at - 1)} aria-disabled={at === 0} aria-label="Previous view">
            <Arrow turn={m.rtl ? 'right' : 'left'} />
          </button>
          <ol className={s.series}>
            {views.map((v, i) => (
              <li key={v.key}>
                <a
                  href={`#${v.key}`}
                  aria-label={`${v.number}, ${v.section.toLowerCase()}`}
                  aria-current={i === at ? 'true' : undefined}
                  data-printed={seen.includes(i) || i === at || undefined}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return
                    e.preventDefault()
                    go(i)
                  }}
                >
                  <Thumb name={v.key} />
                  <span>{v.section}</span>
                </a>
              </li>
            ))}
          </ol>
          <button type="button" className={s.on} data-wb-js="" onClick={() => go(at + 1)} aria-disabled={at === views.length - 1} aria-label="Next view">
            <Arrow turn={m.rtl ? 'left' : 'right'} />
          </button>
          <p className={s.owner} aria-hidden="true">
            {m.name}
          </p>
          <p className={s.hint} data-wb-js="">
            Left and right arrows change the view{views.some((v) => v.steps.length > 1) && ', up and down go through its notes'}
          </p>
        </nav>
      )}
      <p className={s.sr} aria-live="polite">
        {said}
      </p>
    </div>
  )
}
