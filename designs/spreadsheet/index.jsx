import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { slugify } from '../../lib/format'
import { fontVars } from './fonts'
import Menu, { sortWords } from './Menu'
import { arrange, column, evaluate, files, isFiltered, isRtl, letter, openWorkbook, readMe, target } from './model'
import Sheet from './Sheet'
import { zip } from './zip'
import s from './sheet.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['sheet', 'gridline', 'band', 'ink', 'accent', 'chrome']
const useLayout = typeof window === 'undefined' ? () => {} : useLayoutEffect

// The month a current job is counted up to. The built page carries the month it was built in; that same
// month is read back while scripts take the page over, so the two agree, and then it moves to today.
const never = () => () => {}
const today = () => new Date().toISOString().slice(0, 7)
const built = () => (typeof document !== 'undefined' && document.querySelector('[data-counted-to]')?.dataset.countedTo) || today()

// p, t or d: phone, tablet, desktop. Null in the built page, where the stylesheet decides alone.
const PHONE = '(max-width: 640px)'
const TABLET = '(max-width: 1023px)'
const watch = (fn) => {
  const queries = [PHONE, TABLET].map((q) => window.matchMedia(q))
  queries.forEach((q) => q.addEventListener('change', fn))
  return () => queries.forEach((q) => q.removeEventListener('change', fn))
}
const sized = () => (window.matchMedia(PHONE).matches ? 'p' : window.matchMedia(TABLET).matches ? 't' : 'd')

// With scripts off, and in print, every sheet is laid out in order as an ordinary table with nothing cut.
const important = (css) => css.replace(/([^\s;{}])(?=[;}])/g, '$1!important')
const FLAT = important(`
.${s.book}{display:block;height:auto;overflow:visible;background:none}
.${s.bar},.${s.panel},.${s.foot},.${s.letters},.${s.num},.${s.numCol},.${s.filler},.${s.fill},.${s.fillCol},.${s.arrow},.${s.menu}{display:none}
.${s.sheets}{display:block}
.${s.frame}{overflow:visible;height:auto;padding:12px 0 24px}
.${s.frame}.${s.off}{display:block}
.${s.table}{inline-size:100%}
.${s.table} caption{position:static;inline-size:auto;block-size:auto;clip-path:none;overflow:visible}
.${s.readme} caption{display:none}
.${s.table} :is(td,th){position:static;block-size:auto;padding-block:5px}
.${s.table} .${s.t},.${s.table} .${s.line} .${s.t}{display:block;white-space:pre-line;overflow:visible;-webkit-line-clamp:none;overflow-wrap:anywhere}
.${s.table} .${s.t}[data-full]{font-size:0}
.${s.table} .${s.t}[data-full]::after{content:attr(data-full);font-size:16px}
.${s.table} .${s.line} .${s.t}[data-full]::after{font-size:20px}
.${s.table} .${s.t} a{line-height:inherit;overflow:visible}
.${s.table} .${s.on}::after,.${s.table} .${s.on}::before{display:none}
`)
// on paper the columns share the width; on a screen a wide table scrolls in its own frame
const PAPER = important(`
.${s.table}{table-layout:auto}
.${s.table} col{inline-size:auto}
.${s.table}:not(.${s.readme}) :is(td,th){min-inline-size:84px}
.${s.readme} :is(.${s.key},.${s.band},.${s.right}) .${s.t},.${s.readme} a[href^="#"]{white-space:nowrap}
`)
const SCREEN = important(`.${s.frame}{overflow-x:auto}`)

// What a cell holds, in full: the words, the formula with its result, and the address of a link.
function Contents({ cell, result, onRef }) {
  if (cell.formula) {
    const [, before, ref, after] = cell.formula.match(/^(=\w+\((?:\d+, )?)(.+)(\))$/)
    return (
      <span className={s.formula}>
        <span>
          {before}
          <button type="button" onClick={() => onRef(cell.formula)}>
            {ref}
          </button>
          {after}
        </span>
        <output>{result(cell.formula)}</output>
      </span>
    )
  }
  const full = cell.full || cell.text || ''
  const address = cell.href?.replace(/^mailto:/, '')
  const same = address && (address === full || address.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '') === full)
  return (
    <>
      {!same && full}
      {address && (
        <>
          {!same && '\n'}
          <a href={cell.href}>{address}</a>
        </>
      )}
    </>
  )
}

export default function Spreadsheet({ resume, settings }) {
  const now = useSyncExternalStore(never, today, built)
  const size = useSyncExternalStore(watch, sized, () => null)
  const live = size !== null
  const phone = size === 'p'
  const book = useMemo(() => openWorkbook(resume, settings, now, phone), [resume, settings, now, phone])
  const wide = useMemo(() => readMe(book, false), [book])
  const narrow = useMemo(() => readMe(book, true), [book])
  const readme = phone ? narrow : wide

  const opens = book.sheets.some((x) => x.id === settings?.opens) ? settings.opens : 'readme'
  const [tab, setTab] = useState(opens)
  const [places, setPlaces] = useState({}) // the active cell of each sheet, kept apart for phone and wide layouts
  const [views, setViews] = useState({}) // each sheet's sort and filters
  const [menu, setMenu] = useState(null)
  const [panel, setPanel] = useState(true) // the phone's bottom sheet
  const [draft, setDraft] = useState(null) // what is being typed into the reference box
  const root = useRef(null)
  const frame = useRef(null)
  const bar = useRef(null)
  const spare = useRef({})
  const wantFocus = useRef(false)
  const moved = useRef(false)

  const sheet = tab === 'readme' ? readme : book.sheets.find((x) => x.id === tab)
  const rowsBy = useMemo(() => Object.fromEntries(book.sheets.map((x) => [x.id, arrange(x, views[x.id])])), [book, views])
  const rows = tab === 'readme' ? readme.rows : rowsBy[tab]
  const result = useCallback((formula) => evaluate(formula, book, views), [book, views])
  const slot = `${tab}/${phone}`

  // the cell that covers a place: merged blocks answer for everything under them
  const cellAt = (r, c) => {
    if (tab === 'readme') {
      for (const row of rows)
        for (const cell of row.cells) if (row.n <= r && r < row.n + cell.down && cell.c <= c && (c < cell.c + cell.span || cell.span === sheet.cols.length)) return { ...cell, r: row.n }
      return { r, c, text: '' }
    }
    const col = sheet.cols[c]
    if (r === 1) return { r, c, text: col?.name || '', head: col, label: 'Column' }
    const row = rows.find((x) => x.n === r)
    if (row?.hidden) return null
    return { ...(row && col ? row.it[col.id] : { text: '' }), r, c, label: col?.name, row: row && col ? row : null }
  }
  const firstCell = () => {
    if (tab === 'readme') return cellAt(sheet.first.r, sheet.first.c)
    const top = rows.find((x) => !x.hidden)
    const long = sheet.cols.findIndex((c) => c.id === 'summary')
    return cellAt(top ? top.n : 1, long > 0 && !phone && top?.it.summary.text ? long : 0)
  }
  const place = places[slot]
  const active = (place && cellAt(place.r, place.c)) || firstCell()

  const select = (r, c, focus = true) => {
    wantFocus.current = focus
    moved.current = true
    setDraft(null)
    setPlaces((p) => ({ ...p, [slot]: { r, c } }))
  }

  const openSheet = useCallback(
    (id) => {
      setTab(id)
      setMenu(null)
      setDraft(null)
      moved.current = true
    },
    []
  )

  // after a move, bring the active cell out from under the frozen headings and give it the keyboard
  useLayout(() => {
    if (!moved.current) return
    moved.current = false
    const f = frame.current
    const cell = f?.querySelector(`[data-r="${active.r}"][data-c="${active.c}"]:not([data-num])`)
    if (!cell) return
    const box = f.getBoundingClientRect()
    const it = cell.getBoundingClientRect()
    const heads = [...f.querySelectorAll('thead tr')].reduce((h, tr) => h + tr.offsetHeight, 0)
    const inHead = cell.closest('thead')
    if (!inHead) {
      const top = box.top + heads
      const bottom = box.top + f.clientHeight
      if (it.top < top) f.scrollTop -= top - it.top
      else if (it.bottom > bottom) f.scrollTop += Math.min(it.bottom - bottom, it.top - top)
      if (active.r === 1 && tab === 'readme') f.scrollTop = 0
    }
    const frozen = getComputedStyle(cell).position === 'sticky' && cell.matches(`.${s.lead}`)
    if (!frozen) {
      const lead = tab !== 'readme' && phone ? f.querySelector(`tbody .${s.lead}`)?.offsetWidth || 0 : 0
      const side = (f.querySelector(`.${s.corner}`)?.offsetWidth || 0) + lead
      const rtl = getComputedStyle(f).direction === 'rtl'
      const left = box.left + (rtl ? 0 : side)
      const right = box.left + f.clientWidth - (rtl ? side : 0)
      if (it.width > right - left) f.scrollLeft += rtl ? it.right - right : it.left - left
      else if (it.left < left) f.scrollLeft -= left - it.left
      else if (it.right > right) f.scrollLeft += it.right - right
    }
    if (wantFocus.current) cell.focus({ preventScroll: true })
    wantFocus.current = false
  })

  // a new cell starts at the top of its contents
  useEffect(() => {
    if (bar.current) bar.current.scrollTop = 0
  }, [slot, active.r, active.c])

  // the page behind takes the workbook's grey, so nothing else shows when it is pulled past its end
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--chrome')
    return () => {
      document.body.style.background = before
    }
  }, [])

  const openMenu = (id, c) => {
    if (menu === id) return closeMenu(true)
    select(1, c, false)
    setMenu(id)
  }
  const closeMenu = useCallback((focus) => {
    setMenu(null)
    if (focus) {
      moved.current = true
      wantFocus.current = true
    }
  }, [])

  // the menu hangs from its column's heading and stays inside the workbook
  const [hang, setHang] = useState(null)
  useLayout(() => {
    if (!menu || phone) return setHang(null)
    const f = frame.current
    const hangIt = () => {
      const th = f.querySelector('thead [aria-expanded="true"]')?.closest('th')
      if (!th) return
      const at = th.getBoundingClientRect()
      const box = root.current.getBoundingClientRect()
      const rtl = getComputedStyle(root.current).direction === 'rtl'
      const w = 264
      const left = rtl ? at.left - box.left : at.right - box.left - w
      setHang({ top: at.bottom - box.top, left: Math.max(8, Math.min(left, box.width - w - 8)), maxHeight: box.bottom - at.bottom - 12 })
    }
    hangIt()
    f.addEventListener('scroll', hangIt)
    return () => f.removeEventListener('scroll', hangIt)
  }, [menu, phone, tab])

  const change = (part) => setViews((v) => ({ ...v, [tab]: { ...v[tab], ...part } }))
  const keepOnly = (id, set) => {
    const keep = { ...views[tab]?.keep }
    if (set) keep[id] = set
    else delete keep[id]
    change({ keep })
  }

  const step = (dr, dc) => {
    const room = spare.current[sheet.id] || { cols: sheet.cols.length, last: rows.length, more: 0 }
    const wideCell = active.span === sheet.cols.length && tab === 'readme'
    if (dc) {
      const c = dc > 0 ? active.c + (wideCell ? room.cols : active.span || 1) : active.c - 1
      if (c < 0 || c >= room.cols) return
      return select(active.r, c)
    }
    const all = [...(tab === 'readme' ? [] : [1]), ...rows.filter((x) => !x.hidden).map((x) => x.n), ...Array.from({ length: room.more }, (_, i) => room.last + 1 + i)]
    const at = all.indexOf(active.r)
    const next = Math.max(0, Math.min(all.length - 1, dr > 0 ? at + (active.down || 1) + dr - 1 : at + dr))
    const c = cellAt(all[next], active.c)
    select(c.r, c.c)
  }

  const onKey = (e) => {
    if (e.target.closest('button') || e.altKey !== (e.altKey && e.key === 'ArrowDown')) return
    const ahead = getComputedStyle(root.current).direction === 'rtl' ? -1 : 1
    const far = e.ctrlKey || e.metaKey
    const seen = rows.filter((x) => !x.hidden)
    const end = seen.length ? seen[seen.length - 1].n : 1
    const keys = {
      ArrowRight: () => step(0, ahead),
      ArrowLeft: () => step(0, -ahead),
      ArrowDown: () => (e.altKey && active.head ? openMenu(active.head.id, active.c) : step(1, 0)),
      ArrowUp: () => step(-1, 0),
      PageDown: () => step(10, 0),
      PageUp: () => step(-10, 0),
      Home: () => select(far ? 1 : active.r, 0),
      End: () => {
        const c = cellAt(far ? end : active.r, sheet.cols.length - 1)
        select(c.r, c.c)
      },
      Enter: () => {
        if (active.head) return openMenu(active.head.id, active.c)
        if (active.go) return openSheet(active.go)
        const link = e.target.closest('td')?.querySelector('a')
        if (link) link.click()
        else step(1, 0)
      },
    }
    if (!keys[e.key]) return
    e.preventDefault()
    keys[e.key]()
  }

  const onSelect = (e) => {
    const el = e.target.closest('[data-r]')
    if (!el) return
    const cell = cellAt(+el.dataset.r, +el.dataset.c)
    select(cell.r, cell.c, !e.target.closest('a'))
    if (phone) setPanel(true)
  }

  const goTo = (typed) => {
    const [, name, col, row] = typed.trim().match(/^(?:(.+)!)?([a-z]{1,2})(\d{1,3})$/i) || []
    const to = name ? [readme, ...book.sheets].find((x) => x.name.toLowerCase() === name.toLowerCase()) : sheet
    setDraft(null)
    if (!to || !col || +row < 1) return
    const room = spare.current[to.id]
    const r = Math.min(+row, (room?.last || 1) + (room?.more || 0))
    const c = Math.min(column(col), (room?.cols || to.cols.length) - 1)
    setTab(to.id)
    setPlaces((p) => ({ ...p, [`${to.id}/${phone}`]: { r, c } }))
    moved.current = true
    wantFocus.current = true
  }
  const onRef = (formula) => {
    const at = target(formula)
    const to = book.sheets.find((x) => x.name === at.sheet)
    setPlaces((p) => ({ ...p, [`${to.id}/${phone}`]: { r: at.r, c: at.c } }))
    openSheet(to.id)
    wantFocus.current = true
  }

  const download = () => {
    const url = URL.createObjectURL(zip(files(book, readme)))
    const a = document.createElement('a')
    a.href = url
    a.download = `${slugify(resume.basics.name) || 'workbook'}-csv.zip`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }

  /* what the lines around the grid say */

  const ref = `${letter(active.c)}${active.r}`
  const view = views[tab]
  const filtered = isFiltered(view)
  const showing = tab === 'readme' ? 0 : rows.filter((x) => !x.hidden).length
  const count = (n) => `${n} ${n === 1 ? 'row' : 'rows'}`
  const items = book.sheets.reduce((n, x) => n + x.items.length, 0)
  const status = tab === 'readme' ? (book.sheets.length ? `${count(items)} on ${book.sheets.length} ${book.sheets.length === 1 ? 'sheet' : 'sheets'}` : '') : filtered ? `${showing} of ${rows.length}` : count(rows.length)
  const sortCol = view?.sort && sheet.cols.find((c) => c.id === view.sort.col)
  const hint = active.head ? 'Enter: sort and filter' : active.go ? 'Enter: open this sheet' : active.href ? 'Enter: follow the link' : 'Arrow keys: move'

  // the phone's bottom sheet: the whole selected row as labels and values
  const fields = active.row ? sheet.cols.map((c, i) => ({ name: c.name, cell: active.row.it[c.id], c: i })).filter((f) => f.cell.text) : [{ name: active.label, cell: active, c: active.c }]
  const stops = rows.filter((x) => !x.hidden && (tab !== 'readme' || x.cells.some((c) => c.text || c.formula))).map((x) => x.n)
  const nextRow = (way) => {
    const n = way > 0 ? stops.find((x) => x > active.r) : stops.findLast((x) => x < active.r)
    if (!n) return
    // on Read Me the value is what is wanted, not its label
    const row = tab === 'readme' && rows.find((x) => x.n === n)
    const cell = row && (row.cells.find((c) => c.look !== 'key' && (c.text || c.formula)) || row.cells[0])
    select(n, cell ? cell.c : active.c, false)
  }

  // the name shrinks until its longest unbreakable part fits the width and all of it fits two lines
  const chunk = Math.max(...resume.basics.name.split(/[\s-]+/).map((w) => [...w].length)) + (resume.basics.name.includes('-') ? 1 : 0)
  const palette = Object.fromEntries(COLORS.filter((k) => HEX.test(settings?.colors?.[k] || '')).map((k) => [`--${k}`, settings.colors[k]]))
  const shared = { live, size, result, onSelect, onKey, onMenu: openMenu, onSheet: openSheet, frameRef: frame, spare }
  const menuCol = menu && sheet.cols.find((c) => c.id === menu)

  return (
    <div ref={root} className={`${s.book} ${fontVars}`} style={{ ...palette, '--chunk': chunk, '--count': [...resume.basics.name].length }} dir={isRtl(resume.basics) ? 'rtl' : 'ltr'} data-counted-to={now}>
      {!phone && (
        <div className={s.bar}>
          <div className={s.ref}>
            <input
              aria-label="Go to cell"
              value={draft ?? ref}
              readOnly={!live}
              spellCheck={false}
              autoComplete="off"
              onFocus={(e) => e.target.select()}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={() => setDraft(null)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') goTo(draft ?? ref)
                if (e.key === 'Escape') setDraft(null)
              }}
            />
          </div>
          {/* tabIndex lets the keyboard scroll contents longer than six lines */}
          <div ref={bar} className={s.contents} role="region" aria-label="Cell contents" aria-live="polite" tabIndex={0}>
            <Contents cell={active} result={result} onRef={onRef} />
          </div>
        </div>
      )}

      <main className={s.sheets}>
        {(!live || !phone) && <Sheet {...shared} sheet={wide} rows={wide.rows} active={tab === 'readme' ? active : null} off={tab !== 'readme'} only={live ? undefined : 'wide'} />}
        {(!live || phone) && <Sheet {...shared} sheet={narrow} rows={narrow.rows} active={tab === 'readme' ? active : null} off={tab !== 'readme'} only={live ? undefined : 'narrow'} />}
        {book.sheets.map((x) => (
          <Sheet key={x.id} {...shared} sheet={x} rows={rowsBy[x.id]} view={views[x.id]} active={tab === x.id ? active : null} off={tab !== x.id} menuCol={tab === x.id ? menu : null} />
        ))}
      </main>

      {(!live || phone) && (
        <section className={s.panel} aria-label="Selected row">
          <div className={s.grip}>
            <button type="button" className={s.pull} aria-expanded={panel} onClick={() => setPanel((p) => !p)}>
              <b>{ref}</b>
              <span>{panel ? (active.row ? `Row ${active.r}` : active.label || 'Blank cell') : active.formula ? result(active.formula) : active.text || 'Blank cell'}</span>
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d={panel ? 'M2.5 4.25 6 7.75l3.5-3.5' : 'M2.5 7.75 6 4.25l3.5 3.5'} />
              </svg>
            </button>
            <button type="button" className={s.turn} aria-label="Row above" disabled={!stops.some((n) => n < active.r)} onClick={() => nextRow(-1)}>
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M6 10V2M3 5l3-3 3 3" />
              </svg>
            </button>
            <button type="button" className={s.turn} aria-label="Row below" disabled={!stops.some((n) => n > active.r)} onClick={() => nextRow(1)}>
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M6 2v8M3 7l3 3 3-3" />
              </svg>
            </button>
          </div>
          {panel && (
            <dl ref={bar} className={s.fields} aria-live="polite" tabIndex={0}>
              {fields.map((f) => (
                <div key={f.c} className={f.c === active.c && fields.length > 1 ? s.here : undefined}>
                  {fields.length > 1 && <dt>{f.name}</dt>}
                  <dd>{f.cell.text || f.cell.formula ? <Contents cell={f.cell} result={result} onRef={onRef} /> : <span className={s.dim}>Nothing in this cell.</span>}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      )}

      <footer className={s.foot}>
        <div
          className={s.tabs}
          role="tablist"
          aria-label="Sheets"
          onKeyDown={(e) => {
            const ids = ['readme', ...book.sheets.map((x) => x.id)]
            const ahead = getComputedStyle(root.current).direction === 'rtl' ? -1 : 1
            const at = ids.indexOf(tab)
            const to = { ArrowRight: at + ahead, ArrowLeft: at - ahead, Home: 0, End: ids.length - 1 }[e.key]
            if (to === undefined) return
            e.preventDefault()
            const id = ids[(to + ids.length) % ids.length]
            openSheet(id)
            document.getElementById(`tab-${id}`)?.focus()
          }}
        >
          {[{ id: 'readme', name: 'Read Me' }, ...book.sheets].map((x) => (
            <button key={x.id} id={`tab-${x.id}`} type="button" role="tab" aria-selected={tab === x.id} aria-controls={`sheet-${x.id}`} tabIndex={tab === x.id ? 0 : -1} onClick={() => openSheet(x.id)}>
              {x.name}
              {isFiltered(views[x.id]) && (
                <svg viewBox="0 0 12 12" role="img" aria-label="filtered">
                  <path d="M1.5 3h9M3.5 6h5M5 9h2" />
                </svg>
              )}
            </button>
          ))}
        </div>
        <div className={s.status}>
          <span role="status" className={filtered ? s.some : undefined}>
            {status}
          </span>
          {filtered && (
            <button type="button" onClick={() => change({ keep: {} })}>
              Show all rows
            </button>
          )}
          {sortCol && <span className={s.sortNote}>{`Sorted by ${sortCol.name}, ${sortWords(sortCol, view.sort.dir).toLowerCase().replace(/\b[az]\b/g, (x) => x.toUpperCase())}`}</span>}
          <span className={s.hint}>{hint}</span>
          <button type="button" className={s.download} onClick={download}>
            Download as CSV
          </button>
        </div>
      </footer>

      {menuCol && (phone || hang) && (
        <Menu
          key={menu}
          sheet={sheet}
          col={menuCol}
          view={view}
          at={phone ? undefined : hang}
          onSort={(sort) => change({ sort })}
          onKeep={(set) => keepOnly(menu, set)}
          onClose={closeMenu}
        />
      )}

      <style media="print" dangerouslySetInnerHTML={{ __html: FLAT + PAPER }} />
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: FLAT + SCREEN }} />
      </noscript>
    </div>
  )
}
