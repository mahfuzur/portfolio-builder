import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { Defs } from './art'
import Lobby, { KeyRow, arrows } from './Lobby'
import Trip from './Trip'
import { RegisterText, RoomText, SlipText } from './Texts'
import { colors, model } from './model'
import s from './lobby.module.css'
import r from './room.module.css'

// A page, a slip or the drawer, opened on the counter
function Sheet({ kind, onBack, children, ...rest }) {
  return (
    <div className={r.over} onClick={(e) => e.target === e.currentTarget && onBack()} role="dialog" aria-modal="true" aria-labelledby="hk-sheet" {...rest}>
      <div className={`${r.sheet} ${r[kind]}`}>
        <div className={r.bar}>
          <button type="button" className={r.back} onClick={onBack}>
            <span aria-hidden="true" className={r.arrow} />
            Back to the desk
          </button>
        </div>
        <div className={r.sheetText}>{children}</div>
      </div>
    </div>
  )
}

export default function HotelKeys({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const style = useMemo(() => colors(settings), [settings])
  const [ready, setReady] = useState(false)
  // what is open, which way the visitor came along the corridor, and whether to go without the walk
  const [view, setView] = useState({ id: '', way: 1, still: false })
  const rootRef = useRef(null)
  const headRef = useRef(null)
  const from = useRef('') // the thing on the desk that gets the focus back
  const acted = useRef(false)

  const room = m.building.find((x) => x.id === view.id)
  const open = room || (view.id === 'register' && m.about.length) || (view.id === 'bell' && m.contact.length) || (view.id === 'drawer' && m.drawer.length) ? view.id : ''

  const show = useCallback(
    (id, still) =>
      setView((v) => {
        const a = m.building.findIndex((x) => x.id === v.id)
        const b = m.building.findIndex((x) => x.id === id)
        return { id, still, way: a < 0 || b > a ? 1 : -1 }
      }),
    [m]
  )

  // Every room has its own address, and the browser's back button returns to the desk.
  useEffect(() => {
    const read = () => {
      let id = ''
      try {
        id = decodeURIComponent(window.location.hash.slice(1)).replace(/^read-/, '')
      } catch {}
      show(id, true)
    }
    setReady(true)
    read()
    window.addEventListener('popstate', read)
    window.addEventListener('hashchange', read)
    return () => {
      window.removeEventListener('popstate', read)
      window.removeEventListener('hashchange', read)
    }
  }, [show])

  const go = (id) => {
    acted.current = true
    if (!open || open === 'drawer') from.current = id
    const url = `#${encodeURIComponent(id)}`
    if (open) window.history.replaceState(window.history.state, '', url)
    else window.history.pushState({ hotelKeys: true }, '', url)
    show(id, false)
  }
  const back = useCallback(() => {
    acted.current = true
    if (window.history.state?.hotelKeys) window.history.back()
    else window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
    show('', true)
  }, [show])

  // the focus goes to the heading of what has opened, and afterwards back to the key it was opened with
  const last = useRef('')
  useEffect(() => {
    const was = last.current
    last.current = open
    if (open) {
      if (acted.current || window.self === window.top) headRef.current?.focus({ preventScroll: true })
    } else if (was) {
      const find = (id) => rootRef.current.querySelector(`[data-thing="${CSS.escape(id)}"]`)
      const thing = find(from.current || was) || find(was) || (m.drawer.some((x) => x.id === was || x.id === from.current) && find('drawer'))
      thing?.focus({ preventScroll: true })
      thing?.scrollIntoView({ block: 'nearest' })
      from.current = ''
    }
  }, [open, m])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        back()
        return
      }
      setView((v) => (v.still ? v : { ...v, still: true }))
      if (e.key !== 'Tab') return
      // the rest of the page is inert; keep the round of Tab inside what is open
      const all = [...rootRef.current.querySelectorAll('[role="dialog"] :is(a[href], button)')]
      const edge = e.shiftKey ? all[0] : all.at(-1)
      if (document.activeElement === edge || (e.shiftKey && document.activeElement === headRef.current && !all.some((x) => x.compareDocumentPosition(headRef.current) & 4))) {
        e.preventDefault()
        ;(e.shiftKey ? all.at(-1) : all[0])?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, back])

  // the page behind takes the colour of the wall, and stays put while something is open
  useEffect(() => {
    const { background, overflow } = document.body.style
    document.body.style.background = getComputedStyle(rootRef.current).getPropertyValue('--wall')
    if (open) document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.background = background
      document.body.style.overflow = overflow
    }
  }, [open])

  return (
    <div ref={rootRef} className={`${s.hotel} ${fonts}`} style={style} dir={m.dir}>
      <Defs />
      <Lobby m={m} ready={ready} onTake={go} shut={Boolean(open)} />

      {/* until the script runs, and if it never does, every room is written out here in order */}
      {!ready && (
        <main className={r.list}>
          {m.about.length > 0 && (
            <section id="read-register" className={`${r.flat} ${r.paper}`}>
              <RegisterText m={m} />
            </section>
          )}
          {m.building.map((x) => (
            <section key={x.id} id={`read-${x.id}`} className={r.flat} aria-label={x.name}>
              <RoomText room={x} />
            </section>
          ))}
          {m.contact.length > 0 && (
            <section id="read-bell" className={`${r.flat} ${r.paper}`}>
              <SlipText m={m} />
            </section>
          )}
        </main>
      )}

      {room && open && (
        <Trip
          key={room.id}
          m={m}
          room={room}
          way={view.way}
          still={view.still}
          headRef={headRef}
          onGo={go}
          onBack={back}
          onSkip={() => setView((v) => (v.still ? v : { ...v, still: true }))}
        />
      )}
      {open === 'register' && (
        <Sheet kind="book" onBack={back}>
          <RegisterText m={m} headingId="hk-sheet" headRef={headRef} />
        </Sheet>
      )}
      {open === 'bell' && (
        <Sheet kind="note" onBack={back}>
          <SlipText m={m} headingId="hk-sheet" headRef={headRef} />
        </Sheet>
      )}
      {open === 'drawer' && (
        <Sheet kind="tray" onBack={back}>
          <h2 id="hk-sheet" ref={headRef} tabIndex={-1} className={r.trayHead}>
            {m.drawer.length} older {m.drawer.length === 1 ? 'key' : 'keys'}
          </h2>
          <ul className={r.trayKeys} onKeyDown={arrows}>
            {m.drawer.map((x) => (
              <KeyRow key={x.id} room={x} ready onTake={go} loose />
            ))}
          </ul>
        </Sheet>
      )}
    </div>
  )
}
