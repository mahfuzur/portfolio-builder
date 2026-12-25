import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Inter_Tight, Martian_Mono } from 'next/font/google'
import { plainUrl } from '../../lib/format'
import { build } from './model'
import s from './monoline-dark.module.css'

const sans = Inter_Tight({ subsets: ['latin'], variable: '--font-line' })
const mono = Martian_Mono({ subsets: ['latin'], axes: ['wdth'], variable: '--font-meta' })

const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect
const cx = (...names) => names.filter(Boolean).join(' ')
const two = (n) => String(n).padStart(2, '0')

const MARKS = { now: 'current', past: 'finished', side: 'on the side', study: 'study', studying: 'study, current' }
const STEP = 20 // ms between two rows while the table fills
const FADE = 180

// The accent is only ever seen on black, so a colour too dark to read there is ignored.
function accentOf(value) {
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value || '')) return undefined
  const hex = value.length === 4 ? value.replace(/[0-9a-f]/gi, '$&$&') : value
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.19 ? { '--accent': value } : undefined
}

export default function MonolineDark({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const rows = useMemo(() => m.sections.flatMap((x) => x.rows), [m])
  const [sel, setSel] = useState(rows[0]?.id)
  const [open, setOpen] = useState({})
  const [unfolded, setUnfolded] = useState({})
  const [live, setLive] = useState(false) // scripts have arrived
  const [filled, setFilled] = useState(false) // the opening is over
  const [lit, setLit] = useState('') // the key just pressed
  const [said, setSaid] = useState('') // for screen readers, when the bar moves the selection
  const [nudge, setNudge] = useState(0)

  const root = useRef(null)
  const dock = useRef(null)
  const after = useRef(null) // what to do once the new selection is on the page
  const pointer = useRef('')
  const hold = useRef({ timer: 0, down: false })
  const litTimer = useRef(0)

  const shown = rows.filter((r) => !r.late || unfolded[r.group])
  const at = Math.max(0, shown.findIndex((r) => r.id === sel))
  const row = shown[at]

  const main = (id) => root.current?.querySelector(`[data-main="${id}"]`)
  const isOpen = (r) => (r.fold ? Boolean(unfolded[r.group]) : Boolean(open[r.id]))
  const opens = (r) => Boolean(r.fold || r.detail.length)

  // ---- moving -------------------------------------------------------------

  const select = (id, then = {}) => {
    setFilled(true)
    setSel(id)
    after.current = { scroll: true, ...then }
    setNudge((n) => n + 1)
  }

  const floor = () => window.innerHeight - (dock.current?.offsetHeight || 0)

  // A detail taller than the window is read through before the selection leaves it.
  const readOn = (d) => {
    if (!row || row.fold || !open[row.id]) return false
    const text = document.getElementById(`${row.id}-detail`)?.getBoundingClientRect()
    const line = main(row.id)?.closest('[role=row]').getBoundingClientRect()
    if (!text || !line) return false
    const end = floor()
    const page = end * 0.6
    if (d > 0 && text.bottom > end + 1 && line.top < end) window.scrollBy(0, Math.min(page, text.bottom - end + 24))
    else if (d < 0 && line.top < 0 && text.bottom > 0) window.scrollBy(0, -Math.min(page, 24 - line.top))
    else return false
    return true
  }

  const move = (d, focus) => {
    if (readOn(d)) return
    const next = shown[Math.min(shown.length - 1, Math.max(0, at + d))]
    if (next) select(next.id, { focus, say: !focus })
  }

  const jump = (i, focus) => {
    const first = m.sections[i]?.rows[0]
    if (first) select(first.id, { focus, say: !focus, group: true })
  }

  // to a row named inside a detail, which may still be under a fold
  const goTo = (id) => {
    const r = rows.find((x) => x.id === id)
    if (r.late) setUnfolded((u) => ({ ...u, [r.group]: true }))
    select(id, { focus: true })
  }

  const setRow = (r, value) => {
    if (!opens(r)) return
    if (r.fold) setUnfolded((u) => ({ ...u, [r.group]: value }))
    else setOpen((o) => ({ ...o, [r.id]: value }))
    select(r.id, { detail: value })
  }

  const act = () => {
    if (!row) return
    if (row.href) main(row.id)?.click()
    else setRow(row, !isOpen(row))
  }

  const back = (focus) => {
    if (row && isOpen(row)) setRow(row, false)
    else {
      setOpen({})
      select(sel)
    }
    if (focus) after.current.focus = true
  }

  const light = (key) => {
    clearTimeout(litTimer.current)
    setLit(key)
    litTimer.current = setTimeout(() => setLit(''), 220)
  }

  // ---- after a change: focus, then bring the row into view ----------------

  useBeforePaint(() => {
    const todo = after.current
    after.current = null
    const el = main(sel)
    if (!todo || !el) return
    const held = document.activeElement?.matches?.('[data-main]') && root.current.contains(document.activeElement)
    if (todo.focus || held) el.focus({ preventScroll: true })
    if (todo.say) setSaid(`${row.fold ? 'earlier rows' : row.title}, ${at + 1} of ${shown.length}`)
    if (!todo.scroll) return
    if (at === 0 && !todo.detail) {
      window.scrollTo(0, 0) // not returned: in newer browsers it is a promise, not a clean-up
      return
    }
    const line = el.closest('[role=row]')
    const box = line.getBoundingClientRect()
    const first = rows.find((r) => r.group === row.group).id === sel
    const top = box.top - (first ? 64 : 16)
    const detail = todo.detail && document.getElementById(`${sel}-detail`)?.getBoundingClientRect()
    const bottom = (detail ? detail.bottom : box.bottom) + 20
    if (top < 0) window.scrollBy(0, top)
    else if (bottom > floor()) window.scrollBy(0, Math.min(bottom - floor(), top))
  }, [nudge])

  // ---- keys ---------------------------------------------------------------

  const onKey = useRef(null)
  onKey.current = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || !row) return
    const t = e.target
    const inside = t === document.body || t === document.documentElement || root.current?.contains(t)
    if (!inside) return
    const control = t.closest?.('a, button')
    const inGrid = Boolean(t.closest?.('[role=treegrid]'))
    const [fwd, bwd] = m.rtl ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft']
    const done = (key) => {
      e.preventDefault()
      light(key)
    }
    if (e.key === 'ArrowDown') {
      done('down')
      move(1, true)
    } else if (e.key === 'ArrowUp') {
      done('up')
      move(-1, true)
    } else if (e.key === fwd) {
      done('enter')
      if (!row.href && !isOpen(row)) setRow(row, true)
    } else if (e.key === bwd || e.key === 'Escape') {
      done('esc')
      back(true)
    } else if (e.key === 'Enter') {
      light('enter')
      // a focused button or link already does its own work
      if (!control) {
        e.preventDefault()
        if (!e.repeat) act()
      }
    } else if ((e.key === 'Home' || e.key === 'End') && (inGrid || !control)) {
      e.preventDefault()
      select(shown[e.key === 'Home' ? 0 : shown.length - 1].id, { focus: true })
    } else if (/^[1-6]$/.test(e.key) && m.sections[e.key - 1]) {
      done(e.key)
      jump(e.key - 1, true)
    }
  }

  useEffect(() => {
    setLive(true)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const lines = Math.min(40, rows.length + m.sections.length)
    const t = setTimeout(() => setFilled(true), still ? 0 : lines * STEP + FADE)
    const key = (e) => onKey.current(e)
    window.addEventListener('keydown', key)
    const before = document.body.style.background
    document.body.style.background = '#0a0a0a'
    const held = hold.current
    return () => {
      clearTimeout(t)
      clearTimeout(litTimer.current)
      clearTimeout(held.timer)
      window.removeEventListener('keydown', key)
      document.body.style.background = before
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // The mouse is a finger on the ledger: the row under it is the selected one.
  // Only a mouse that really moved counts, not the page scrolling beneath it.
  const onPointerMove = (e) => {
    if (e.pointerType !== 'mouse') return
    const spot = `${e.clientX},${e.clientY}`
    if (pointer.current === spot) return
    pointer.current = spot
    const id = e.target.closest('[data-id]')?.dataset.id
    if (id && id !== sel) select(id, { scroll: false })
  }

  // The bar's arrows repeat while they are held, as the keys do.
  const step = useRef(null)
  step.current = (d) => {
    light(d > 0 ? 'down' : 'up')
    move(d, false)
  }
  const release = () => clearTimeout(hold.current.timer)
  const press = (d) => (e) => {
    if (e.button) return
    release()
    hold.current.down = true
    step.current(d)
    const again = () => {
      step.current(d)
      hold.current.timer = setTimeout(again, 110)
    }
    hold.current.timer = setTimeout(again, 380)
  }
  const arrow = (d) => ({
    type: 'button',
    onPointerDown: press(d),
    onPointerUp: release,
    onPointerCancel: release,
    onPointerLeave: release,
    onContextMenu: (e) => e.preventDefault(),
    // a click with no press before it comes from the keyboard or a screen reader
    onClick: () => {
      if (!hold.current.down) step.current(d)
      hold.current.down = false
    },
  })

  if (!rows.length) {
    return (
      <div ref={root} className={cx(sans.variable, mono.variable, s.root)} dir={m.rtl ? 'rtl' : 'ltr'}>
        <header className={s.head}>
          <h1 dir="auto">{m.name}</h1>
          {m.line && <p className={s.lead}>{m.line}</p>}
        </header>
      </div>
    )
  }

  const enterDoes = row.href ? (row.href.startsWith('mailto:') ? 'write' : 'visit') : isOpen(row) ? 'close' : 'open'
  const canEnter = Boolean(row.href) || opens(row)
  const position = `${two(at + 1)} of ${two(shown.length)}`
  let line = 0 // counts every line of the table, for the filling

  const value = (d) => {
    if (d.type === 'text') return d.value.map((p, i) => <p key={i} dir="auto">{p}</p>)
    if (d.type === 'mono') return <p className={s.meta}><bdi dir="ltr">{d.value}</bdi></p>
    if (d.type === 'link')
      return (
        <p>
          <a className={s.link} href={d.value}>
            <bdi>{plainUrl(d.value)}</bdi>
          </a>
        </p>
      )
    if (d.type === 'list')
      return (
        <ul>
          {d.value.map((t, i) => (
            <li key={i} dir="auto">{t}</li>
          ))}
        </ul>
      )
    // skills, each with the rows that name it
    return (
      <ul className={s.seen}>
        {d.value.map((k, i) => (
          <li key={i}>
            <bdi>{k.name}</bdi>
            {k.seen.length > 0 && (
              <span>
                <small>used in</small>
                {k.seen.map((x) => (
                  <button key={x.id} type="button" className={s.link} onClick={() => goTo(x.id)}>
                    <bdi>{x.name}</bdi>
                  </button>
                ))}
              </span>
            )}
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div
      ref={root}
      className={cx(sans.variable, mono.variable, s.root)}
      dir={m.rtl ? 'rtl' : 'ltr'}
      style={accentOf(settings?.accent)}
      data-live={live || undefined}
      data-filled={filled || undefined}
      data-sans={m.sans || undefined}
    >
      <noscript>
        <style
          dangerouslySetInnerHTML={{
            __html: `.${s.root} .${s.detail}{height:auto;visibility:visible;animation:none}.${s.root}:not([data-live]) .${s.folded}{height:auto;min-height:var(--row);padding-block:var(--pad);animation:none;visibility:visible;border-bottom-width:1px}.${s.root} .${s.line}{opacity:1}.${s.root} .${s.keys},.${s.root} .${s.foldRow},.${s.root} .${s.dock}{display:none}`,
          }}
        />
      </noscript>

      <header className={s.head}>
        <h1 dir="auto">{m.name}</h1>
        {m.line && (
          <p className={s.lead} dir="auto">
            {m.line}
          </p>
        )}
        {(rows.length > 1 || canEnter) && (
          <p className={cx(s.keys, s.withKeys)}>
            <b>up</b> and <b>down</b> to move, <b>enter</b> to open
            {m.sections.length > 1 && (
              <>
                , <b>1</b> to <b>{m.sections.length}</b> to jump
              </>
            )}
          </p>
        )}
        {(rows.length > 1 || canEnter) && <p className={cx(s.keys, s.withTouch)}>tap a row, or hold the arrows below to skim</p>}
      </header>

      <main>
        <div
          role="treegrid"
          aria-label={`${m.name}, in rows`}
          className={cx(s.grid, !m.has.years && s.noYears, !m.has.org && s.noOrg)}
          onPointerMove={onPointerMove}
        >
          <div role="row" className={s.columns}>
            <span role="columnheader" className={s.mark}><span className={s.sr}>status</span></span>
            {m.has.years && <span role="columnheader" className={s.years}>years</span>}
            <span role="columnheader" className={s.title}>title</span>
            {m.has.org && <span role="columnheader" className={s.org}>place</span>}
            <span role="columnheader" className={s.kind}>kind</span>
            <span role="columnheader" className={s.line}>{m.has.line && 'in short'}</span>
          </div>

          {m.sections.map((group, g) => {
            const visible = shown.filter((r) => r.group === group.name)
            return (
              <div key={group.name} role="rowgroup" aria-labelledby={`group-${group.name}`} className={s.group}>
                <div role="row" aria-level={1} className={s.section} style={{ '--i': Math.min(40, line++) }}>
                  <span role="gridcell" className={s.digit}>{g + 1}</span>
                  <div role="gridcell" className={s.name}>
                    <h2 id={`group-${group.name}`}>{group.name}</h2>
                  </div>
                  <span role="gridcell" className={s.size}>{two(group.size)}</span>
                </div>

                {group.rows.map((r) => {
                  const on = r.id === row.id
                  const folded = r.late && !unfolded[r.group]
                  const wide = Boolean(r.more || r.fold)
                  const about = { id: `${r.id}-main`, 'data-main': r.id, tabIndex: live ? (on ? 0 : -1) : undefined, 'aria-describedby': `${r.id}-spot`, onFocus: () => r.id !== sel && select(r.id, { scroll: false }) }
                  const title = r.fold ? `${unfolded[r.group] ? 'hide' : 'show'} ${r.fold} earlier` : <bdi>{r.title}</bdi>
                  return (
                    <Fragment key={r.id}>
                      <div
                        role="row"
                        aria-level={2}
                        aria-posinset={folded ? undefined : visible.indexOf(r) + 1}
                        aria-setsize={visible.length}
                        aria-selected={live ? on : undefined}
                        aria-expanded={opens(r) ? !live || isOpen(r) : undefined}
                        data-id={r.id}
                        className={cx(s.row, on && s.on, folded && s.folded, r.late && !folded && live && s.revealed, r.fold && s.foldRow, wide && s.wide, r.org && !wide && s.double)}
                        style={{ '--i': Math.min(40, line++) }}
                      >
                        <span role="gridcell" className={s.mark}>
                          {r.mark && <i className={s[r.mark]} />}
                          <span className={s.sr} id={`${r.id}-spot`}>
                            {[MARKS[r.mark], `${group.name}, row ${visible.indexOf(r) + 1} of ${visible.length}`].filter(Boolean).join(', ')}
                          </span>
                        </span>
                        {m.has.years && <span role="gridcell" className={s.years} dir="ltr">{r.years}</span>}
                        <div role="gridcell" className={s.title}>
                          <h3>
                            {r.href ? (
                              <a {...about} href={r.href}>{title}</a>
                            ) : opens(r) ? (
                              <button {...about} type="button" aria-expanded={!live || isOpen(r)} aria-controls={r.fold ? undefined : `${r.id}-detail`} onClick={() => setRow(r, !isOpen(r))}>
                                {title}
                              </button>
                            ) : (
                              <span {...about} onClick={() => select(r.id, { focus: true })}>{title}</span>
                            )}
                          </h3>
                          {r.more.trim() && <bdi className={s.more}>{r.more}</bdi>}
                        </div>
                        {m.has.org && !wide && <span role="gridcell" className={s.org}><bdi>{r.org}</bdi></span>}
                        <span role="gridcell" className={s.kind}><bdi>{r.kind}</bdi></span>
                        <span role="gridcell" className={s.line}><span><bdi>{r.line}</bdi></span></span>
                      </div>

                      {r.detail.length > 0 && (
                        <div role="row" aria-level={3} data-id={r.id} id={`${r.id}-detail`} className={cx(s.detail, !folded && open[r.id] && s.open)}>
                          <div role="gridcell" className={s.sheet}>
                            <dl>
                              {r.detail.map((d) => (
                                <div key={d.label}>
                                  <dt>{d.label}</dt>
                                  <dd>{value(d)}</dd>
                                </div>
                              ))}
                            </dl>
                          </div>
                        </div>
                      )}
                    </Fragment>
                  )
                })}
              </div>
            )
          })}
        </div>

        {m.marks.length > 0 && (
          <ul className={s.legend} aria-label="Status marks">
            {m.marks.map((k) => (
              <li key={k}>
                <i className={s[k]} />
                {MARKS[k]}
              </li>
            ))}
          </ul>
        )}
      </main>

      <footer ref={dock} className={s.dock} aria-label="Keys">
        <div>
          <p className={s.spot}><bdi dir="ltr">{position}</bdi></p>
          <p className={s.brief} aria-hidden="true">{filled && <bdi key={row.id}>{row.line}</bdi>}</p>
          <p className={s.sr} role="status">{said}</p>
          <div className={s.pad}>
            <button {...arrow(-1)} aria-label="Up" className={cx(s.key, lit === 'up' && s.lit)}><span>↑</span></button>
            <button {...arrow(1)} aria-label="Down" className={cx(s.key, lit === 'down' && s.lit)}><span>↓</span></button>
            <button
              type="button"
              className={cx(s.key, s.enter, lit === 'enter' && s.lit)}
              aria-disabled={!canEnter}
              onClick={() => {
                light('enter')
                act()
              }}
            >
              <span>enter</span>
              <em>{enterDoes}</em>
            </button>
            <button
              type="button"
              className={cx(s.key, s.esc, lit === 'esc' && s.lit)}
              aria-disabled={!Object.values(open).some(Boolean) && !isOpen(row)}
              onClick={() => {
                light('esc')
                back(false)
              }}
            >
              <span>esc</span>
              <em>close</em>
            </button>
          </div>
          {m.sections.length > 1 && (
            <nav className={s.jumps} aria-label="Groups">
              {m.sections.map((x, i) => (
                <button
                  key={x.name}
                  type="button"
                  aria-current={x.name === row.group ? 'true' : undefined}
                  className={cx(s.key, lit === String(i + 1) && s.lit)}
                  onClick={() => {
                    light(String(i + 1))
                    jump(i, false)
                  }}
                >
                  <span>{i + 1}</span>
                  <em>{x.name}</em>
                </button>
              ))}
            </nav>
          )}
        </div>
      </footer>
    </div>
  )
}
