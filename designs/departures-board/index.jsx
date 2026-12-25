import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Clock from './Clock'
import Panel from './Panel'
import { createBoard } from './flaps'
import { body, flap, kufi } from './fonts'
import { build, spoken } from './model'
import { createRattle } from './sound'
import s from './departures-board.module.css'

const COLORS = { wall: '#17181a', flap: '#0c0c0d', letters: '#f4f1e6', newest: '#f6c744', sign: '#1f4e8c', remark: '#d8442f' }
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const FEW = 12 // skill buttons shown before "more" is offered
const FALL = 460 // ms between rows falling blank and the rest moving up
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The rows on one page of the board. "Enquiries" is pinned to the last row of every page.
function pageOf(m, filter, n, size) {
  const room = size - (m.enquiries ? 1 : 0)
  const rows = m.filters.get(filter)?.rows || []
  const list = rows.slice(n * room, (n + 1) * room)
  while (list.length < room) list.push(null)
  if (m.enquiries) list.push(m.enquiries)
  return { list, pages: Math.max(1, Math.ceil(rows.length / room)) }
}

// What a printed table row says. Nothing is cut here: this is what screen readers are given.
const Cells = ({ row, children }) => (
  <>
    <td role="cell">{row.time}</td>
    <th role="rowheader" scope="row" dir="auto">
      {children || row.dest}
    </th>
    <td role="cell">{row.platform}</td>
    <td role="cell">{row.remark}</td>
  </>
)
const Heads = () => (
  <thead role="rowgroup">
    <tr role="row">
      {['Time', 'Destination', 'Platform', 'Remarks'].map((h) => (
        <th key={h} role="columnheader" scope="col">
          {h}
        </th>
      ))}
    </tr>
  </thead>
)

export default function DeparturesBoard({ resume, settings }) {
  const m = useMemo(() => build(resume, settings), [resume, settings])
  const colors = useMemo(() => {
    const given = settings?.colors || {}
    return Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(given[k] || '') ? given[k] : v]))
  }, [settings])

  const [live, setLive] = useState(false)
  const [size, setSize] = useState(12)
  const [filter, setFilter] = useState(m.sections[0]?.id || 'all')
  const [page, setPage] = useState(0)
  // with no words about the person to show at rest, the notice opens on the newest row
  const rest = m.about ? null : m.all[0]?.id || m.enquiries?.id || null
  const [open, setOpen] = useState(rest)
  const [cursor, setCursor] = useState(0)
  const [more, setMore] = useState(false)
  const [noise, setNoise] = useState(false)
  const [said, setSaid] = useState('')

  const rootRef = useRef(null)
  const boardRef = useRef(null)
  const canvasRef = useRef(null)
  const panelRef = useRef(null)
  const headRef = useRef(null)
  const tableRef = useRef(null)
  const engine = useRef(null)
  const ready = useRef(false)
  const last = useRef(null)
  const later = useRef(0)
  const rattle = useRef(null)
  const on = useRef(false)

  const { list, pages } = useMemo(() => pageOf(m, filter, page, size), [m, filter, page, size])
  const filled = list.filter(Boolean)
  const at = Math.min(cursor, Math.max(0, filled.length - 1))
  const chosen = m.filters.get(filter)
  const count = chosen?.rows.length || 0

  // what the flaps are given: the newest row in yellow, and only on the first page
  const faces = useMemo(
    () => list.map((r, i) => r && { id: r.id, time: r.time, dest: r.dest, platform: r.platform, remark: r.remark, current: r.current, newest: i === 0 && page === 0 && r.kind !== 'skill' && r.kind !== 'contact' }),
    [list, page]
  )

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.wall
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  // ---- the board
  useEffect(() => {
    let gone = false
    setLive(true)
    if (!canvasRef.current) return
    const texts = [...m.rows.values()].flatMap((r) => [r.time, r.dest, r.platform, r.remark])
    const b = createBoard(canvasRef.current, { colors, texts, rtl: m.rtl, onLand: (n) => on.current && rattle.current?.land(n) })
    if (!b) return
    engine.current = b
    ready.current = false
    last.current = null
    const refit = () => {
      const rows = b.fit()
      if (rows) setSize(rows)
    }
    refit()
    const watch = new ResizeObserver(refit)
    watch.observe(canvasRef.current.parentElement)
    // the first fill waits for the letters, but not for ever
    const family = getComputedStyle(canvasRef.current.parentElement).fontFamily
    const fonts = document.fonts.load(`600 24px ${family}`, b.letters).catch(() => {})
    const start = () => {
      if (gone || ready.current) return
      ready.current = true
      b.show(last.current || [], { instant: calm() })
    }
    const patience = setTimeout(start, 2500)
    fonts.then(() => {
      if (gone) return
      if (ready.current) b.redraw()
      else later.current = setTimeout(start, calm() ? 0 : 350)
    })
    return () => {
      gone = true
      clearTimeout(patience)
      clearTimeout(later.current)
      watch.disconnect()
      b.destroy()
      engine.current = null
    }
  }, [m, colors])

  // Each change of rows. When some of the rows showing stay and others go, the ones that go fall blank first, and
  // then the rest move up into the gaps.
  useEffect(() => {
    const before = last.current
    last.current = faces
    const b = engine.current
    if (!b || !ready.current) return
    clearTimeout(later.current)
    if (calm()) return b.show(faces, { instant: true })
    const ids = new Set(faces.filter(Boolean).map((r) => r.id))
    const mine = (before || []).filter((r) => r && r.id !== 'enquiries')
    const stay = mine.filter((r) => ids.has(r.id))
    if (before?.length === faces.length && stay.length && stay.length < mine.length) {
      b.show(before.map((r) => (r && ids.has(r.id) ? r : null)))
      later.current = setTimeout(() => b.show(faces), FALL)
    } else b.show(faces)
  }, [faces])

  useEffect(() => {
    if (page >= pages) setPage(0)
  }, [page, pages])

  // ---- sound
  useEffect(() => () => rattle.current?.close(), [])
  const toggleNoise = () => {
    if (!rattle.current) rattle.current = createRattle()
    on.current = !noise
    if (on.current) rattle.current?.start()
    else rattle.current?.stop()
    setNoise(!noise)
  }

  // ---- moving about
  const glide = (top) => window.scrollBy({ top, behavior: calm() ? 'auto' : 'smooth' })
  const toBoard = useCallback(() => {
    const top = boardRef.current.getBoundingClientRect().top
    if (top < 0) glide(top - 12)
  }, [])

  const choose = (id, away) => {
    const f = m.filters.get(id)
    if (!f) return
    setFilter(id)
    setPage(0)
    setCursor(0)
    setSaid(`${spoken(f.rows.length, f.noun)}`)
    if (open && open !== 'enquiries' && !f.rows.some((r) => r.id === open)) setOpen(rest)
    if (away) {
      toBoard()
      boardRef.current.focus({ preventScroll: true })
    }
  }
  const turnPage = () => {
    const next = (page + 1) % pages
    setPage(next)
    setCursor(0)
    setSaid(`Page ${next + 1} of ${pages}. ${spoken(count, chosen.noun).replace('shown', 'in all')}`)
  }

  const show = (row) => {
    setOpen(row.id)
    requestAnimationFrame(() => {
      headRef.current?.focus({ preventScroll: true })
      const r = panelRef.current?.getBoundingClientRect()
      if (!r) return
      const want = Math.min(r.top - 14, r.bottom - window.innerHeight + 14)
      if (want > 0) glide(want)
    })
  }
  // a row named in the notice may not be on the page of the board that is showing
  const hop = (row) => {
    if (!chosen?.rows.some((r) => r.id === row.id)) {
      setFilter('all')
      setPage(Math.floor(m.all.indexOf(row) / (size - (m.enquiries ? 1 : 0))))
    } else setPage(Math.floor(chosen.rows.indexOf(row) / (size - (m.enquiries ? 1 : 0))))
    show(row)
  }
  const focusRow = (i) => {
    const n = Math.max(0, Math.min(filled.length - 1, i))
    setCursor(n)
    tableRef.current?.querySelectorAll('button')[n]?.focus()
  }
  const back = () => {
    toBoard()
    const i = filled.findIndex((r) => r.id === open)
    focusRow(i < 0 ? 0 : i)
  }
  const onRowKey = (e, i) => {
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: filled.length - 1 }[e.key]
    if (to !== undefined) {
      e.preventDefault()
      focusRow(to)
    } else if (e.key === 'PageDown' && pages > 1) {
      e.preventDefault()
      turnPage()
    }
  }
  // from the buttons, left and right move along them and up goes to the rows
  const onFilterKey = (e) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      return focusRow(at)
    }
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!step) return
    const all = [...e.currentTarget.querySelectorAll('button')].filter((b) => b.offsetParent)
    const i = all.indexOf(document.activeElement)
    if (i < 0) return
    e.preventDefault()
    all[(i + (m.rtl ? -step : step) + all.length) % all.length].focus()
  }

  // ---- words on the rail
  const kinds = [m.all.some((r) => r.kind === 'job') && 'jobs', m.all.some((r) => r.kind === 'project') && 'projects'].filter(Boolean).join(' and ')
  const tally = chosen
    ? chosen.of
      ? `${count} of ${chosen.of} ${kinds} ${count === 1 ? 'names' : 'name'} ${chosen.label}`
      : `${count} ${chosen.noun}${count === 1 ? '' : 's'}`
    : ''

  const pick = (f, late) => (
    <button key={f.id} type="button" className={`${s.pick} ${late ? s.late : ''}`} aria-pressed={filter === f.id} onClick={() => choose(filter === f.id ? 'all' : f.id)}>
      {f.long ? (
        <>
          <span className={s.wideOnly}>{f.long}</span>
          <span className={s.slimOnly}>{f.label}</span>
        </>
      ) : (
        f.label
      )}
    </button>
  )

  const name = m.name.trim()
  const lines = name.length > 22 && /\s/.test(name) ? 2 : 1
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length))
  const style = {
    '--wall': colors.wall,
    '--flap': colors.flap,
    '--letters': colors.letters,
    '--newest': colors.newest,
    '--sign': colors.sign,
    '--remark': colors.remark,
    '--len': Math.max(8, longest, name.length),
    '--len2': Math.max(8, longest, Math.ceil((name.length / lines) * (lines > 1 ? 1.2 : 1))),
  }
  const row = open ? m.rows.get(open) : null
  const anything = m.rows.size > 0
  const hidden = m.skills.length - FEW

  return (
    <div ref={rootRef} className={`${s.hall} ${flap.variable} ${body.variable} ${kufi.variable}`} style={style} dir={m.rtl ? 'rtl' : 'ltr'}>
      <header className={s.top}>
        <div className={`${s.sign} ${anything ? s.straps : ''}`}>
          <h1 dir="auto">{name}</h1>
          {m.strip && (
            <p className={s.strip} dir="auto">
              {m.strip}
            </p>
          )}
        </div>
        <Clock />
      </header>

      <main>
        {anything && <section ref={boardRef} tabIndex={-1} className={`${s.board} ${s.script}`} aria-label="Departures">
          <div className={s.heads} aria-hidden="true">
            <span>Time</span>
            <span>Destination</span>
            <span>
              <bdi dir="ltr">Plat.</bdi>
            </span>
            <span>Remarks</span>
          </div>
          <div className={s.flaps}>
            <canvas ref={canvasRef} aria-hidden="true" />
            {live && (
              <table ref={tableRef} role="table" aria-label="Departures. Choose a row to read its calling points.">
                <Heads />
                <tbody role="rowgroup">
                  {list.map(
                    (r, i) =>
                      r && (
                        <tr key={i} role="row" style={{ '--i': i }} data-open={r.id === open && r.id !== rest ? '' : undefined}>
                          <Cells row={r}>
                            <button type="button" tabIndex={filled.indexOf(r) === at ? 0 : -1} aria-expanded={r.id === open} onClick={() => show(r)} onFocus={() => setCursor(filled.indexOf(r))} onKeyDown={(e) => onRowKey(e, filled.indexOf(r))}>
                              {r.dest}
                            </button>
                          </Cells>
                        </tr>
                      )
                  )}
                </tbody>
              </table>
            )}
          </div>
          <div className={s.rail}>
            <p>
              <bdi dir="ltr">{tally}</bdi>
            </p>
            {settings?.sound !== false && (
              <button type="button" className={s.small} aria-pressed={noise} onClick={toggleNoise}>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M2 6h3l4-3.4v10.8L5 10H2z" />
                  {noise ? <path className={s.stroke} d="M11.4 5.4a3.6 3.6 0 0 1 0 5.2M13 3.6a6.2 6.2 0 0 1 0 8.8" /> : <path className={s.stroke} d="M11.4 6l3.6 4M15 6l-3.6 4" />}
                </svg>
                <span>Sound</span>
              </button>
            )}
            {pages > 1 && (
              <button type="button" className={s.next} onClick={turnPage}>
                Next {chosen?.noun === 'skill' ? 'skills' : 'departures'}
                <span>
                  {page + 1}/{pages}
                </span>
              </button>
            )}
          </div>
        </section>}
        <p className={s.sr} role="status">
          {said}
        </p>

        {(m.sections.length > 1 || m.skills.length > 0) && (
          <div className={`${s.picks} ${s.script}`} onKeyDown={onFilterKey}>
            {m.sections.length > 1 && (
              <div role="group" aria-labelledby="db-show">
                <span id="db-show">Show</span>
                <div className={s.keys}>
                  {m.sections.map((f) => pick(f))}
                </div>
              </div>
            )}
            {m.skills.length > 0 && (
              <div role="group" aria-labelledby="db-skill">
                <span id="db-skill">By skill</span>
                <div className={`${s.keys} ${s.strips} ${more ? s.all : ''}`}>
                  {m.skills.map((f, i) => pick(f, i >= FEW))}
                  {hidden > 0 && (
                    <button type="button" className={`${s.pick} ${s.more}`} aria-expanded={more} onClick={() => setMore(!more)}>
                      {more ? 'Fewer' : `${hidden} more`}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {(row || m.about) && (
          <section ref={panelRef} className={s.panel} aria-label={row ? 'Calling points' : 'About'} key={open || 'rest'}>
            <Panel row={row} model={m} headRef={headRef} onOpen={hop} onFilter={(id) => choose(id, true)} onBack={row && open !== rest ? back : null} />
          </section>
        )}

        {/* the whole career, printed in order: shown when scripts are off, or have not come after a few seconds */}
        {!live && (
          <div className={s.still}>
            <table role="table" aria-label="All departures">
              <Heads />
              <tbody role="rowgroup">
                {[...m.all, ...m.skillRows, ...(m.enquiries ? [m.enquiries] : [])].map((r) => (
                  <tr key={r.id} role="row">
                    <Cells row={r} />
                  </tr>
                ))}
              </tbody>
            </table>
            {[...m.all, ...(m.enquiries ? [m.enquiries] : [])]
              .filter((r) => r.id !== open)
              .map((r) => (
                <section key={r.id} className={s.panel}>
                  <Panel row={r} model={m} />
                </section>
              ))}
          </div>
        )}
        <noscript>
          <style dangerouslySetInnerHTML={{ __html: `.${s.still}{animation:none!important;max-height:none!important;visibility:visible!important}.${s.script}{display:none!important}` }} />
        </noscript>
      </main>
    </div>
  )
}
