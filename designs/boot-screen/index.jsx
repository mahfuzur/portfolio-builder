import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { Arrow, box, DOUBLE, SINGLE, T } from './glyphs'
import { model } from './model'
import Deck from './Deck'
import Help from './Help'
import Post from './Post'
import Sheet from './Sheet'
import s from './boot-screen.module.css'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { screen: '#10309a', panel: '#aeb3bd', text: '#f3f5f9', highlight: '#f2d34b', bezel: '#0b0c10', dim: '#7f95d6' }
const ROWS = 16 // rows of characters in a list on the eighty-column screen
const IGNORED = ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab', 'Fn', 'NumLock', 'ContextMenu', 'AltGraph']

// the picture opening is drawn before the browser paints; the server has no layout to measure
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// "#works-2" -> the second project, opened
function fromHash(hash, menus) {
  const [, id, n] = decodeURIComponent(hash || '').match(/^#([a-z]+)(?:-(\d+))?$/) || []
  const menu = menus.findIndex((m) => m.id === id)
  if (menu < 0) return null
  const row = Number(n) - 1
  return { menu, open: menus[menu].rows[row]?.screen ? row : null }
}

// how the rows of a list share its sixteen lines
function spread(rows) {
  const tall = rows.some((r) => r.sub)
  const lines = tall && rows.length * 2 <= ROWS ? 2 : 1
  const gap = Math.min(1, Math.floor((ROWS - rows.length * lines) / rows.length))
  return { '--lines': lines, '--gap': Math.max(0, gap), '--gap-touch': rows.length * 3 <= ROWS ? 1 : 0 }
}

export default function BootScreen({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const wait = Number.isFinite(settings?.autoStart) ? Math.min(60, Math.max(0, Math.round(settings.autoStart))) : 8
  const selfTest = settings?.selfTest !== false

  const [phase, setPhase] = useState('cold') // cold: as built, before scripts run. Then post, then setup.
  const [power, setPower] = useState(0) // counts the times the screen was switched on
  const [menu, setMenu] = useState(0)
  const [open, setOpen] = useState(null) // the row whose sub-screen is showing
  const [picks, setPicks] = useState({}) // the highlighted row of each menu
  const [sub, setSub] = useState(0) // the highlighted row of the sub-screen
  const [edge, setEdge] = useState({ up: 0, down: 0 })

  const rootRef = useRef(null)
  const frameRef = useRef(null)
  const sweepRef = useRef(null)
  const listRef = useRef(null)
  const helpRef = useRef(null)
  const tabs = useRef([])
  const press = useRef(null) // what a finger or pen came down on
  const focusNext = useRef('') // where the focus goes after the next change

  const current = m.menus[menu]
  const parent = open === null ? null : current.rows[open]
  const rows = parent ? parent.screen.rows : current.rows
  const sel = Math.min(parent ? sub : picks[menu] || 0, rows.length - 1)
  const row = rows[sel]
  const place = `${menu}/${open ?? ''}`

  const pick = useCallback((i) => (open === null ? setPicks((p) => ({ ...p, [menu]: i })) : setSub(i)), [open, menu])
  const goMenu = (i) => {
    setMenu((i + m.menus.length) % m.menus.length)
    setOpen(null)
  }
  const enterSetup = useCallback((focus) => {
    if (focus) focusNext.current = 'row'
    setPhase('setup')
  }, [])
  const restart = () => {
    setOpen(null)
    setMenu(0)
    setPicks({})
    setPhase('post')
    setPower((n) => n + 1)
  }
  const back = () => {
    if (open !== null) setOpen(null)
    else goMenu(m.menus.length - 1)
  }
  const activate = (i) => {
    const r = rows[i]
    if (r.screen) {
      if (open === null) pick(i)
      setSub(0)
      setOpen(i)
    } else if (r.action === 'restart') restart()
  }

  // switch on
  useEffect(() => {
    const to = fromHash(window.location.hash, m.menus)
    if (to) {
      setMenu(to.menu)
      setOpen(to.open)
      if (to.open !== null) setPicks({ [to.menu]: to.open })
    }
    setPhase(to || !selfTest ? 'setup' : 'post')
    const onHash = () => {
      const next = fromHash(window.location.hash, m.menus)
      if (!next) return
      setMenu(next.menu)
      setOpen(next.open)
      if (next.open !== null) setPicks((p) => ({ ...p, [next.menu]: next.open }))
      setSub(0)
      setPhase('setup')
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [m, selfTest])

  // the address names the screen, so it can be shared
  useEffect(() => {
    if (phase !== 'setup') return
    const { pathname, search } = window.location
    const hash = menu === 0 && open === null ? '' : `#${current.id}${open === null ? '' : `-${open + 1}`}`
    if (window.location.hash !== hash) window.history.replaceState(window.history.state, '', pathname + search + hash)
  }, [phase, menu, current, open])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = '#050608'
    return () => {
      document.body.style.background = before
    }
  }, [])

  // stand still while scrolled out of sight
  useEffect(() => {
    const el = rootRef.current
    const io = new IntersectionObserver(([e]) => el.toggleAttribute('data-away', !e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // a new screen paints from the top row down, behind a bright line
  const painted = useRef('')
  useBeforePaint(() => {
    if (phase !== 'setup') {
      painted.current = ''
      return
    }
    if (painted.current === place) return
    painted.current = place
    if (calm() || !frameRef.current?.animate) return
    const timing = { duration: 150, easing: 'steps(21, end)' }
    const paint = frameRef.current.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], timing)
    const line = sweepRef.current.animate([{ top: '0%', opacity: 1 }, { top: '100%', opacity: 1 }], timing)
    return () => {
      paint.cancel()
      line.cancel()
    }
  }, [phase, place])

  const mark = useCallback(() => {
    const el = listRef.current
    if (!el) return
    const items = [...el.querySelectorAll('li')]
    const top = el.scrollTop
    const end = top + el.clientHeight
    const up = items.filter((li) => li.offsetTop + 2 < top).length
    const down = items.filter((li) => li.offsetTop + li.offsetHeight - 2 > end).length
    setEdge((e) => (e.up === up && e.down === down ? e : { up, down }))
  }, [])

  // keep the bar in view, a whole row at a time, and carry the focus with it when keys are used
  useBeforePaint(() => {
    const el = listRef.current
    if (phase !== 'setup' || !el) return
    const li = el.querySelectorAll('li')[sel]
    if (li) {
      if (li.offsetTop < el.scrollTop) el.scrollTop = li.offsetTop
      else if (li.offsetTop + li.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTop = li.offsetTop + li.offsetHeight - el.clientHeight
    }
    mark()
    const to = focusNext.current
    focusNext.current = ''
    if (to === 'row') li?.firstElementChild?.focus({ preventScroll: true })
    if (to === 'tab') tabs.current[menu]?.focus({ preventScroll: true })
  }, [phase, place, sel, menu, mark])

  useEffect(() => {
    if (phase !== 'setup' || !listRef.current) return
    const ro = new ResizeObserver(mark)
    ro.observe(listRef.current)
    return () => ro.disconnect()
  }, [phase, mark])

  // one place decides what a key does; the keys under the screen use it too
  const act = (key) => {
    if (phase !== 'setup') return enterSetup(true)
    const next = m.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
    const last = m.dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
    if (key === 'ArrowDown') pick((sel + 1) % rows.length)
    else if (key === 'ArrowUp') pick((sel - 1 + rows.length) % rows.length)
    else if (key === next) goMenu(menu + 1)
    else if (key === last) goMenu(menu - 1)
    else if (key === 'Home') pick(0)
    else if (key === 'End') pick(rows.length - 1)
    else if (key === 'PageDown') helpRef.current?.turn(1)
    else if (key === 'PageUp') helpRef.current?.turn(-1)
    else if (key === 'Escape') back()
    else if (key === 'Enter') {
      press.current = null
      listRef.current?.querySelectorAll('li')[sel]?.firstElementChild?.click()
    } else return false
    return true
  }

  const actRef = useRef(act)
  useEffect(() => {
    actRef.current = act
  })
  useEffect(() => {
    if (phase === 'cold') return
    const onKey = (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || IGNORED.includes(e.key)) return
      press.current = null
      const control = e.target.closest?.('a, button')
      // a focused control answers Enter and Space itself
      if (control && (e.key === 'Enter' || e.key === ' ')) return
      const onTab = control?.getAttribute('role') === 'tab'
      const sideways = e.key === 'ArrowLeft' || e.key === 'ArrowRight'
      focusNext.current = onTab && sideways ? 'tab' : 'row'
      if (e.key.startsWith('Page')) focusNext.current = ''
      if (actRef.current(e.key) !== false) e.preventDefault()
      else focusNext.current = ''
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase])

  const colors = { ...COLORS }
  for (const k of Object.keys(COLORS)) if (HEX.test(settings?.colors?.[k] || '')) colors[k] = settings.colors[k]
  const style = {
    '--screen': colors.screen,
    '--panel': colors.panel,
    '--text': colors.text,
    '--highlight': colors.highlight,
    '--bezel': colors.bezel,
    '--dim': colors.dim,
    '--box-double': box(DOUBLE, colors.panel),
    '--box-single': box(SINGLE, colors.screen),
  }

  const onRow = (e, i) => {
    const p = press.current
    press.current = null
    // the first tap moves the bar so the help box can answer; the second opens the row
    if (p && p.touch && !p.was) {
      e.preventDefault()
      pick(i)
      return
    }
    focusNext.current = 'row'
    if (rows[i].href) return
    e.preventDefault()
    activate(i)
  }

  const verb = row.verb || (row.screen ? 'Open' : '')
  const Key = ({ name, children, off }) => (
    <span className={off ? s.keyOff : s.key} dir="ltr">
      <b>{name}</b> {children}
    </span>
  )

  return (
    <div
      ref={rootRef}
      className={`${s.root} ${fonts}`}
      style={style}
      data-phase={phase}
      data-face={m.noto ? 'noto' : undefined}
    >
      {/* a flat copy of the outline of the glass: bulging sides, soft corners */}
      <svg className={s.defs} aria-hidden="true">
        <clipPath id="bs-glass" clipPathUnits="objectBoundingBox">
          <path d="M.032 .019Q.5 -.019 .968 .019Q.985 .021 .986 .042Q1.014 .5 .986 .958Q.985 .979 .968 .981Q.5 1.019 .032 .981Q.015 .979 .014 .958Q-.014 .5 .014 .042Q.015 .021 .032 .019Z" />
        </clipPath>
      </svg>
      <div className={s.cabinet}>
        <div className={s.well}>
          <div className={s.glass}>
            <main
              key={power}
              className={s.picture}
              dir={m.dir}
              onClick={phase === 'post' ? () => enterSetup(false) : undefined}
            >
              {phase === 'cold' && <Sheet m={m} />}
              {phase === 'post' && <Post m={m} wait={wait} onStart={enterSetup} />}
              {phase === 'setup' && (
                <div className={s.setup}>
                  <header className={s.title}>
                    <h1>
                      <T>{m.name}</T>
                    </h1>
                    <span>Setup</span>
                  </header>
                  <div className={s.menus} role="tablist" aria-label="Menus" data-two={m.menus.reduce((n, x) => n + x.title.length + 2, 0) > 38 || undefined}>
                    {m.menus.map((x, i) => (
                      <button
                        key={x.id}
                        ref={(el) => {
                          tabs.current[i] = el
                        }}
                        type="button"
                        role="tab"
                        id={`bs-tab-${x.id}`}
                        aria-selected={i === menu}
                        aria-controls="bs-panel"
                        tabIndex={i === menu ? 0 : -1}
                        className={s.tab}
                        onClick={() => goMenu(i)}
                      >
                        {x.title}
                      </button>
                    ))}
                  </div>
                  <div className={s.frameBox}>
                    <div ref={frameRef} className={s.frame} role="tabpanel" id="bs-panel" aria-labelledby={`bs-tab-${current.id}`}>
                      <div className={s.head}>
                        <h2>
                          {parent ? (
                            <button type="button" className={s.crumb} onClick={() => setOpen(null)} aria-label={`Back to ${current.title}`}>
                              <Arrow to="left" flip /> {current.title}
                            </button>
                          ) : (
                            current.title
                          )}
                          {parent && (
                            <span className={s.where}>
                              <T>{parent.screen.title}</T>
                            </span>
                          )}
                        </h2>
                        {!parent && <span className={s.count}>
                            <bdi>{current.count}</bdi></span>}
                      </div>
                      <div className={s.rule} aria-hidden="true" />
                      <ul
                        key={place}
                        ref={listRef}
                        className={s.list}
                        style={spread(rows)}
                        data-lines={spread(rows)['--lines']}
                        data-kind={parent ? 'field' : current.kind}
                        data-plain={rows.every((r) => !r.value && !r.sub) || undefined}
                        onScroll={mark}
                        aria-label={parent ? parent.screen.title : current.title}
                      >
                        {rows.map((r, i) => {
                          const Tag = r.href ? 'a' : 'button'
                          const opens = Boolean(r.href || r.screen || r.action)
                          return (
                            <li key={i}>
                              <Tag
                                {...(r.href ? { href: r.href } : { type: 'button' })}
                                className={s.row}
                                data-on={i === sel || undefined}
                                data-off={r.off || undefined}
                                data-sub={r.sub ? '' : undefined}
                                aria-current={i === sel ? 'true' : undefined}
                                aria-disabled={r.off || undefined}
                                aria-describedby={`bs-d-${i}`}
                                tabIndex={i === sel ? 0 : -1}
                                onFocus={() => {
                                  if (!press.current && i !== sel) pick(i)
                                }}
                                onPointerDown={(e) => {
                                  press.current = { touch: e.pointerType !== 'mouse', was: i === sel }
                                }}
                                onPointerMove={(e) => {
                                  if (e.pointerType === 'mouse' && (e.movementX || e.movementY) && i !== sel) pick(i)
                                }}
                                onPointerCancel={() => {
                                  press.current = null
                                }}
                                onClick={(e) => onRow(e, i)}
                              >
                                <span className={s.mark}>{opens && <Arrow to="right" flip />}</span>
                                <span className={s.label}>
                                  <bdi>
                                    <T>{r.label}</T>
                                  </bdi>
                                </span>
                                {r.sub && (
                                  <span className={s.sub}>
                                    <bdi>
                                      <T>{r.sub}</T>
                                    </bdi>
                                  </span>
                                )}
                                {r.value && (
                                  <span className={s.value}>
                                    <span aria-hidden="true">[</span>
                                    <span className={s.cut} dir="auto">
                                      <T>{r.value}</T>
                                    </span>
                                    <span aria-hidden="true">]</span>
                                  </span>
                                )}
                              </Tag>
                              <span hidden id={`bs-d-${i}`}>
                                {`${parent ? parent.screen.title : current.title}, row ${i + 1} of ${rows.length}. ${r.help.join(' ')}`}
                              </span>
                            </li>
                          )
                        })}
                      </ul>
                      <div className={s.foot} aria-hidden="true">
                        <span>
                          Row {sel + 1} of {rows.length}
                        </span>
                        <span className={s.more}>
                          {edge.up > 0 && (
                            <span>
                              <Arrow to="up" /> {edge.up} above
                            </span>
                          )}
                          {edge.down > 0 && (
                            <span>
                              <Arrow to="down" /> {edge.down} more
                            </span>
                          )}
                        </span>
                      </div>
                      <Help ref={helpRef} row={row} id={`${place}/${sel}`} />
                    </div>
                    <div ref={sweepRef} className={s.sweep} aria-hidden="true" />
                  </div>
                  <footer className={s.legend}>
                    <Key
                      name={
                        <>
                          <Arrow to="up" />
                          <Arrow to="down" />
                        </>
                      }
                    >
                      Row
                    </Key>
                    <Key
                      name={
                        <>
                          <Arrow to="left" />
                          <Arrow to="right" />
                        </>
                      }
                    >
                      Menu
                    </Key>
                    <Key name="Enter" off={!verb}>
                      {verb || 'Open'}
                    </Key>
                    <Key name="Esc">{parent ? 'Back' : 'Exit'}</Key>
                    <span className={s.wideOnly}>
                      <Key name="PgDn">More help</Key>
                    </span>
                    <span className={s.wideOnly}>
                      <Key name="Home End">First, last row</Key>
                    </span>
                  </footer>
                </div>
              )}
            </main>
            <div className={s.beam} key={`beam-${power}`} aria-hidden="true" />
            <div className={s.refresh} aria-hidden="true" />
            <div className={s.lines} aria-hidden="true" />
          </div>
        </div>
        <Deck
          rtl={m.dir === 'rtl'}
          onKey={(key) => {
            focusNext.current = ''
            press.current = null
            act(key)
            focusNext.current = ''
          }}
          onPower={restart}
        />
      </div>
    </div>
  )
}
