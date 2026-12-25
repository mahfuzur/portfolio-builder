import { useEffect, useMemo, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import { Details, Face, Glyph, Symbol } from './Cell'
import { fonts } from './fonts'
import { buildChart, describe, family, legendOf, spoken } from './model'
import s from './table.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['ground', 'line', 'text', 'rose', 'cyan', 'amber']
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
const DOCKED = '(max-width: 1099px)' // where the key panel lies along the bottom: the same line as in the stylesheet

export default function PeriodicTable({ resume, settings }) {
  const m = useMemo(() => buildChart(resume, settings), [resume, settings])
  const [hot, setHot] = useState(null) // under the pointer, or reached with the arrow keys
  const [pinned, setPinned] = useState(null)
  const [settled, setSettled] = useState(false) // the first light has passed
  const [away, setAway] = useState(null) // the notch is out of sight: the panel comes to the 'top' or 'bottom' edge
  const [at, setAt] = useState(null) // the one cell Tab stops at
  const root = useRef(null)
  const chart = useRef(null)
  const panel = useRef(null)
  const intro = useRef(null)

  const first = settings?.firstLight !== false
  const step = Math.min(90, 2600 / Math.max(1, m.total))
  const active = hot || pinned
  // at rest the sample cell stays lit with its bonds, which shows what lighting a cell does
  const near = m.near[active || (settled && m.sample ? m.sample.id : '')]
  const glow = useMemo(() => {
    const g = {}
    near?.faint.forEach((id) => (g[id] = 'faint'))
    near?.full.forEach((id) => (g[id] = 'full'))
    return g
  }, [near])

  const colors = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) colors[`--${k}`] = settings.colors[k]

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--ground')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const t = setTimeout(() => setSettled(true), still || !first ? 0 : 500 + step * m.total + 500)
    return () => {
      clearTimeout(t)
      document.body.style.background = before
    }
  }, [first, step, m.total])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      setPinned(null)
      setHot(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // a new subject starts at the top of the panel; when it runs on past the edge its last lines fade out
  const fade = () => {
    const p = panel.current
    if (p) p.toggleAttribute('data-more', p.scrollTop + p.clientHeight < p.scrollHeight - 4)
  }
  useEffect(() => {
    panel.current?.scrollTo(0, 0)
    fade()
  }, [active])

  const cellNode = (id) => chart.current?.querySelector(`[data-id="${id}"]`)
  // On a wide screen the panel fills the notch. When that has been scrolled out of sight the panel
  // comes to the edge of the window that is farther from the cell, so it never covers what was pointed at.
  const meet = (node) => {
    const r = intro.current?.getBoundingClientRect()
    if (!node || !r) return
    const c = node.getBoundingClientRect()
    const far = c.top + c.height / 2 > window.innerHeight / 2 ? 'top' : 'bottom'
    // in a narrow window it always lies along an edge: the bottom one, unless a mouse is pointing there
    if (window.matchMedia(DOCKED).matches) setAway(far === 'top' && window.matchMedia('(hover: hover)').matches ? 'top' : null)
    else setAway(r.top < -40 || r.bottom > window.innerHeight + 40 ? far : null)
  }
  const reveal = (id) => {
    if (window.matchMedia(DOCKED).matches) {
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      cellNode(id)?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' })
    }
  }
  const press = (id) => {
    setSettled(true)
    meet(cellNode(id))
    setAt(id)
    setPinned(pinned === id ? null : id)
    if (pinned !== id) requestAnimationFrame(() => reveal(id))
  }
  // a name inside the panel: the panel now speaks of that cell instead, and keeps the focus
  const pick = (id) => {
    setHot(null)
    setPinned(id)
    const host = m.near[id].full[0]
    setAt(host)
    panel.current?.focus({ preventScroll: true })
    requestAnimationFrame(() => reveal(host))
  }

  const letGo = () => {
    setPinned(null)
    setHot(null)
    cellNode(m.near[active].full[0])?.focus({ preventScroll: true })
  }

  const over = (id) => (e) => {
    if (e.pointerType !== 'mouse') return
    setSettled(true)
    meet(e.currentTarget)
    setHot(id)
  }
  const onFocus = (id) => (e) => {
    if (!e.currentTarget.matches(':focus-visible')) return
    setSettled(true)
    meet(e.currentTarget)
    setAt(id)
    setHot(id)
  }
  // Tab leads from the cell into the panel, which goes on showing that cell
  const onBlur = (e) => {
    if (!panel.current?.contains(e.relatedTarget)) setHot(null)
  }
  const onArrow = (e) => {
    const dir = ARROWS[e.key]
    const from = e.target.closest?.('[data-id]')
    if (!dir || !from || e.altKey || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    const a = from.getBoundingClientRect()
    let best = null
    let bestCost = Infinity
    for (const node of chart.current.querySelectorAll('[data-id]')) {
      const b = node.getBoundingClientRect()
      const dx = b.left + b.width / 2 - a.left - a.width / 2
      const dy = b.top + b.height / 2 - a.top - a.height / 2
      const ahead = dx * dir[0] + dy * dir[1]
      const aside = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0])
      if (ahead < a.width / 2) continue
      const cost = ahead + aside * 4
      if (cost < bestCost) {
        bestCost = cost
        best = node
      }
    }
    best?.focus()
  }

  const tabStop = at || (m.sample && m.near[m.sample.id].full[0])
  const cell = (c, look, seat) => {
    const sw = seat && m.seats.wide.get(c.id)
    const su = seat && m.seats.upright.get(c.id)
    const style = { '--n': c.number }
    if (sw) Object.assign(style, { '--wc': sw.col + 1, '--wr': sw.row + 2, '--uc': su.col + 1, '--ur': su.row + 2 })
    return (
      <li key={c.id} className={s.cell} data-look={look} data-glow={glow[c.id]} style={style}>
        <button
          type="button"
          className={s.face}
          data-id={c.id}
          aria-label={spoken(c)}
          aria-pressed={pinned === c.id}
          tabIndex={tabStop === c.id ? 0 : -1}
          onClick={() => press(c.id)}
          onPointerEnter={over(c.id)}
          onPointerLeave={() => setHot(null)}
          onFocus={onFocus(c.id)}
          onBlur={onBlur}
        >
          <Face c={c} look={look} />
        </button>
        <div className={s.written}>
          <h3>{describe(c).title}</h3>
          <Details d={describe(c)} />
          {c.src?.url && (
            <a className={s.visit} href={c.src.url}>
              {plainUrl(c.src.url)}
            </a>
          )}
        </div>
      </li>
    )
  }

  /* the detached rows, and whether the key fits beside them */
  const { plans } = m
  const longest = Math.max(0, ...m.rows.map((r) => r.cells.length))
  const across = plans ? plans.wide.cols - 2 : 16
  const lines = m.rows.reduce((n, r) => n + Math.ceil(r.cells.length / across), 0)
  const beside = plans && !plans.wide.hang && lines > 1 && plans.wide.cols - 2 - longest >= (plans.wide.cols > 13 ? 7 : 5)
  const layout = plans && {
    '--w-cols': plans.wide.cols,
    '--w-rows': plans.wide.rows,
    '--w-from': plans.wide.notch.from + 1,
    '--w-to': plans.wide.notch.to + 1,
    '--w-deep': plans.wide.notch.rows + 2,
    '--u-cols': plans.upright.cols,
    '--u-rows': plans.upright.rows,
    '--u-from': plans.upright.notch.from + 1,
    '--u-to': plans.upright.notch.to + 1,
    '--u-deep': plans.upright.notch.rows + 2,
    '--key-from': longest + 3,
  }

  const shown = active && (m.cells[active] ? describe(m.cells[active]) : family(m.groups.find((g) => g.id === active)))
  const shownCell = active && (m.cells[active] || m.groups.find((g) => g.id === active)?.host)
  const shownLook = active && (m.cells[active]?.family || m.groups.find((g) => g.id === active)).look
  const solo = m.total === 1 // one cell is the whole chart: it is drawn large, with everything about it written out
  const alone = solo && describe(m.sample)
  // the large cell already gives the name and one line; write the rest out only when there is more
  const soloText = alone && (alone.link || alone.paras?.length || alone.points?.length || alone.meta.filter(Boolean).length > 1) ? alone : null
  const length = m.name.length > 44 ? 'longest' : m.name.length > 22 ? 'long' : 'short'

  return (
    <div
      ref={root}
      className={`${s.page} ${fonts}`}
      dir={m.rtl ? 'rtl' : undefined}
      data-first={first || undefined}
      data-open={active ? '' : undefined}
      data-away={(active && away) || undefined}
      data-solo={solo || undefined}
      data-wide-hang={plans?.wide.hang || undefined}
      data-up-hang={plans?.upright.hang || undefined}
      data-size={plans?.wide.cols > 14 ? 'full' : undefined}
      style={{ ...colors, ...layout, '--step': `${step}ms` }}
    >
      <main ref={chart} className={s.chart} data-beside={beside || undefined} onKeyDown={onArrow}>
        <header className={s.notch}>
          <h1 data-length={length}>{m.name}</h1>
          {(m.label || m.where) && (
            <p className={s.label}>
              {m.label}
              {m.label && m.where && <i aria-hidden="true"> / </i>}
              {m.where}
            </p>
          )}
          <div ref={intro} className={s.intro}>
            {m.sample && (
              <figure className={s.sample}>
                <div className={s.big} data-look={m.sample.family.look} data-glow="full" aria-hidden="true">
                  <Face c={m.sample} look={m.sample.family.look} />
                </div>
                <figcaption>
                  <span className={s.sr}>How to read a cell. </span>
                  <ul>
                    {legendOf(m.sample).map(([part, text]) => (
                      <li key={part} data-part={part}>
                        <span className={s.sr}>{part === 'prop' ? 'last line' : part}: </span>
                        {text}
                      </li>
                    ))}
                  </ul>
                </figcaption>
              </figure>
            )}
            {(m.about.sentence || m.about.body.length > 0) && (
              <div className={s.about}>
                {m.about.sentence && <p className={s.sentence} dir="auto">{m.about.sentence}</p>}
                {m.about.body.map((p, i) => (
                  <p key={i} dir="auto">{p}</p>
                ))}
              </div>
            )}
            {soloText && (
              <div className={s.told} data-look={m.sample.family.look}>
                <div className={s.title}>
                  <h2 dir="auto">{soloText.title}</h2>
                  {soloText.link && (
                    <a className={s.visit} href={soloText.link}>
                      {plainUrl(soloText.link)}
                    </a>
                  )}
                </div>
                <Details d={soloText} kind={soloText.kind} />
              </div>
            )}
          </div>
        </header>

        {!solo && m.families.map((f) => (
          <section key={f.id} className={s.family} data-look={f.look}>
            <h2 className={s.heading}>
              <Glyph look={f.look} />
              {f.label}
            </h2>
            <ul role="list">{(f.folded ? [f.host] : f.cells).map((c) => cell(c, f.look, true))}</ul>
          </section>
        ))}

        {m.rows.map((r) => (
          <section key={r.id} className={s.row} data-look={r.look}>
            <h2 className={s.heading}>
              <Glyph look={r.look} />
              {r.label}
            </h2>
            <ul role="list">{r.cells.map((c) => cell(c, r.look))}</ul>
          </section>
        ))}

        {!solo && <section
          ref={panel}
          className={s.panel}
          aria-label="Key panel"
          tabIndex={active ? 0 : -1}
          onScroll={fade}
          data-look={active ? shownLook : undefined}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHot(null)}
        >
          {shown ? (
            <>
              <div className={s.held}>
              {shownCell ? (
                <div className={s.big} data-look={shownLook} data-glow="full" aria-hidden="true">
                  <Face c={shownCell} look={shownLook} />
                </div>
              ) : (
                <div className={`${s.big} ${s.bigFamily}`} data-look={shownLook} data-glow="full" aria-hidden="true">
                  <Glyph look={shownLook} />
                </div>
              )}
              {pinned === active ? (
                <button type="button" className={s.release} onClick={letGo}>
                  Unpin
                </button>
              ) : (
                <span className={s.pinHint}>{active === hot && 'Click to pin'}</span>
              )}
              </div>
              <div className={s.told}>
                <div className={s.title}>
                  <h2 dir="auto">{shown.title}</h2>
                  {shown.link && (
                    <a className={s.visit} href={shown.link}>
                      {plainUrl(shown.link)}
                    </a>
                  )}
                </div>
                <Details d={shown} kind={shown.kind} onPick={pick} />
              </div>
            </>
          ) : (
            m.sample && <p className={s.hint}>Tap a cell to see what it goes with.</p>
          )}
        </section>}

        {((m.groups.length > 0 && !solo) || m.contact.length > 0) && (
          <footer className={s.key}>
            {m.groups.length > 0 && !solo && (
              <section className={s.colours}>
                <h2>Key</h2>
                <ul role="list">
                  {m.groups.map((g) => (
                    <li key={g.id} data-look={g.look}>
                      <button
                        type="button"
                        aria-pressed={pinned === g.id}
                        onClick={(e) => {
                          setSettled(true)
                          meet(e.currentTarget)
                          setPinned(pinned === g.id ? null : g.id)
                        }}
                        onPointerEnter={over(g.id)}
                        onPointerLeave={() => setHot(null)}
                        onFocus={(e) => {
                          if (!e.currentTarget.matches(':focus-visible')) return
                          meet(e.currentTarget)
                          setHot(g.id)
                        }}
                        onBlur={onBlur}
                      >
                        <span className={s.bar} />
                        <Glyph look={g.look} />
                        <span className={s.keyName}>{g.label}</span>
                        <span className={s.keyCount}>{g.cells.length}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {m.contact.length > 0 && (
              <section className={s.contact}>
                <h2>Contact</h2>
                <ul role="list">
                  {m.contact.map((x, i) => (
                    <li key={i}>
                      <a href={x.href}>
                        <span>{x.label}</span>
                        <b dir="auto">{x.text}</b>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </footer>
        )}
      </main>

      {m.notes.length > 0 && (
        <aside className={s.notes} aria-label="Notes">
          {m.notes.map(([title, paras]) => (
            <section key={title} data-long={paras.join('').length > 380 || undefined}>
              <h2>{title}</h2>
              {paras.map((p, i) => (
                <p key={i} dir="auto">{p}</p>
              ))}
            </section>
          ))}
        </aside>
      )}
    </div>
  )
}
