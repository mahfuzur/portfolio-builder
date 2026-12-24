import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Dispatch from './Dispatch'
import { fontVars } from './fonts'
import { COLS, inkTile } from './ink'
import { startPrinter } from './printer'
import { direction, makeWire } from './wire'
import { fill } from './words'
import s from './wire.module.css'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { machine: '#1d1f1e', paper: '#eadfc4', ink: '#26221d', faded: '#7a7263', bulletin: '#b3261e', shadow: '#cfc2a3' }
const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const between = (value, low, high, otherwise) => (Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : otherwise)
const isQuiet = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The visitor's own time. Without scripts there is no clock.
function Clock() {
  const [now, setNow] = useState('')
  useEffect(() => {
    const two = (n) => String(n).padStart(2, '0')
    const show = () => {
      const d = new Date()
      // seconds are movement too
      setNow([d.getHours(), d.getMinutes(), ...(isQuiet() ? [] : [d.getSeconds()])].map(two).join(':'))
    }
    show()
    const timer = setInterval(() => document.hidden || show(), 1000)
    return () => clearInterval(timer)
  }, [])
  return <span className={s.clock}>{now}</span>
}

function Contacts({ contact, full }) {
  return (
    <ul className={full ? s.addresses : s.points}>
      {contact.map(([label, text, href], i) => (
        <li key={i}>
          <a href={href}>
            <span className={s.label}>{label}</span>
            {full && <span className={s.address}>{text}</span>}
          </a>
        </li>
      ))}
    </ul>
  )
}

export default function WireTicker({ resume, settings }) {
  const wire = useMemo(() => makeWire(resume, settings), [resume, settings])
  const { w } = wire
  const pace = between(settings?.pace, 8, 120, 30)
  const limit = between(settings?.unfolded, 1, 999, 20)
  const root = useRef(null)
  const service = useRef(null)
  const printer = useRef(null)
  const [state, setState] = useState('ready')
  const [held, setHeld] = useState(false)
  const [away, setAway] = useState(false)
  const [folding, setFolding] = useState(false) // the page is served unfolded, for readers without scripts
  const [open, setOpen] = useState(() => new Set())

  const colors = useMemo(() => {
    const out = {}
    for (const [k, v] of Object.entries(COLORS)) out[k] = HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v
    return out
  }, [settings])
  const style = useMemo(() => {
    const out = { '--cells': inkTile(colors.paper), '--cols': COLS }
    for (const [k, v] of Object.entries(colors)) out[`--${k}`] = v
    return out
  }, [colors])

  useBrowserLayout(() => setFolding(true), [])
  // the roll has to be folded before the machine looks at which slugs are below the window
  useBrowserLayout(() => {
    if (!folding) return
    printer.current = startPrinter(root.current, { pace, onState: setState })
    return () => printer.current.stop()
  }, [folding, wire, pace])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.machine
    return () => {
      document.body.style.background = before
    }
  }, [colors.machine])

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setAway(!e.isIntersecting))
    io.observe(service.current)
    return () => io.disconnect()
  }, [])

  const hold = () => {
    printer.current?.hold(!held)
    setHeld(!held)
  }
  const print = useCallback(() => printer.current?.finish(), [])
  const toggle = useCallback(
    (id) =>
      setOpen((was) => {
        const now = new Set(was)
        if (!now.delete(id)) now.add(id)
        return now
      }),
    []
  )
  const toHead = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    window.scrollTo({ top: 0, behavior: isQuiet() ? 'auto' : 'smooth' })
    service.current.focus({ preventScroll: true })
  }

  const all = wire.groups.flatMap((g) => g.items)
  const older = folding ? all.slice(limit) : []
  const shut = older.filter((d) => !open.has(d.id))
  const position = new Map(all.map((d, i) => [d.id, i]))
  const now = held ? 'held' : state

  return (
    <div ref={root} className={`${s.wire} ${fontVars}`} style={style} dir={wire.rtl ? 'rtl' : undefined} data-state={now}>
      <header className={s.bar}>
        <div className={s.controls}>
          <span className={s.lamp} aria-hidden="true" />
          <span className={s.status}>{w[now]}</span>
          <Clock />
          <a href="#head" className={s.toHead} data-away={away ? '' : undefined} onClick={toHead}>
            {w.toHead}
          </a>
          {wire.total > 0 && (
            <button type="button" className={s.hold} aria-pressed={held} onClick={hold}>
              {w.hold}
            </button>
          )}
        </div>
      </header>

      <main className={s.strip}>
        <div className={s.paper}>
          <section id="head" ref={service} tabIndex={-1} className={s.service} aria-label={w.service}>
            <p className={s.meta}>
              <span>{w.service}</span>
              {wire.role.length > 0 && <span className={s.role}>{wire.role.join(' / ')}</span>}
            </p>
            <h1 dir={direction(wire.name)}>{wire.name}</h1>
            {wire.intro && (
              <p className={s.intro} dir={direction(wire.intro)}>
                {wire.intro}
              </p>
            )}
            {wire.contact.length > 0 && (
              <div className={s.all} role="group" aria-label={w.contact}>
                <span className={s.allLabel}>{w.contact}</span>
                <Contacts contact={wire.contact} />
              </div>
            )}
            {wire.total > 1 && (
              <p className={s.tally}>
                {wire.tally.map(([rank, n]) => (
                  <span key={rank}>
                    {n} <b className={rank === 'routine' ? undefined : s.word}>{w[rank]}</b>
                  </span>
                ))}
              </p>
            )}
          </section>

          {wire.groups.map((g) => (
            <div key={g.items[0].id} className={s.group}>
              {g.year && (
                <span className={s.year} aria-hidden="true">
                  <span>{g.year}</span>
                </span>
              )}
              {g.items.map((d) => {
                const i = position.get(d.id)
                return (
                  <div key={d.id} className={s.slot}>
                    {folding && i === limit && shut.length > 1 && (
                      <p className={s.openAll}>
                        <button type="button" onClick={() => setOpen(new Set(older.map((x) => x.id)))}>
                          {fill(w.openAll, { n: shut.length })}
                        </button>
                      </p>
                    )}
                    <Dispatch d={d} w={w} latest={i === 0} printing={i === 0 && folding && state !== 'clear'} foldable={folding && i >= limit} open={open.has(d.id)} onToggle={toggle} onPrint={print} />
                  </div>
                )
              })}
            </div>
          ))}

          {wire.contact.length > 0 && (
            <section className={s.last} aria-labelledby="all-points">
              <h2 id="all-points">{w.contact}</h2>
              <Contacts contact={wire.contact} full />
            </section>
          )}
        </div>
        <div className={s.tear} aria-hidden="true" />
      </main>
      <footer className={s.under}>
        {wire.total > 3 && (
          <a href="#head" onClick={toHead}>
            {w.toHead}
          </a>
        )}
      </footer>
    </div>
  )
}
