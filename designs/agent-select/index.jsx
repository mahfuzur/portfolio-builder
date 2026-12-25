import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Rajdhani, Titillium_Web } from 'next/font/google'
import Crest from './Crest'
import { buildModel } from './model'
import { caps, Contact, Role, Sealed } from './Profile'
import { BLADES, useShutter } from './shutter'
import s from './select.module.css'

const rajdhani = Rajdhani({ subsets: ['latin', 'latin-ext'], weight: ['600', '700'], variable: '--font-title' })
const titillium = Titillium_Web({ subsets: ['latin', 'latin-ext'], weight: ['400', '600'], variable: '--font-text' })

const HEX = /^#[0-9a-f]{6}$/i
const COLORS = ['ground', 'panel', 'text', 'red', 'slate', 'teal']
const GROUPS = [
  ['profile', ''],
  ['work', ''],
  ['project', 'Side operations'],
  ['training', ''],
]
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const wrap = (i, n) => (i + n) % n

export default function AgentSelect({ resume, settings }) {
  const m = useMemo(() => buildModel(resume, settings), [resume, settings])
  const { roles, contact } = m
  // until scripts run, and on paper, every role is printed in full
  const [live, setLive] = useState(false)
  const [printing, setPrinting] = useState(false)
  const [opening, setOpening] = useState(settings?.opening !== false)
  // what is chosen changes at once; what is shown follows behind the blades
  const [chosen, setChosen] = useState({ i: 0, sealed: false })
  const [shown, setShown] = useState(chosen)
  const [slot, setSlot] = useState(-1)
  const want = useRef(chosen)
  const rootRef = useRef(null)
  const listRef = useRef(null)
  const railRef = useRef(null)
  const panelRef = useRef(null)
  const scrollRef = useRef(null)
  const confirmRef = useRef(null)
  const linkRef = useRef(null)
  const swipe = useRef(null)

  const [blades, runShutter] = useShutter(() => {
    // if what had the focus is about to go, the roster takes it, so Tab does not start over
    const lost = scrollRef.current?.contains(document.activeElement)
    const sealing = want.current.sealed
    flushSync(() => {
      setShown(want.current)
      setSlot(-1)
    })
    if (scrollRef.current) scrollRef.current.scrollTop = 0
    if (sealing) linkRef.current?.focus({ preventScroll: true })
    else if (lost) listRef.current?.focus({ preventScroll: true })
  })

  const go = (i, sealed = false) => {
    const next = { i, sealed: sealed && contact.length > 0 }
    if (next.i === want.current.i && next.sealed === want.current.sealed) return
    want.current = next
    setChosen(next)
    runShutter()
  }
  const step = (by) => roles.length > 1 && go(wrap(want.current.i + by, roles.length))
  const release = () => {
    go(want.current.i, false)
    confirmRef.current?.focus({ preventScroll: true })
  }

  useBrowserLayoutEffect(() => setLive(true), [])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(rootRef.current).getPropertyValue('--ground')
    const print = (on) => () => flushSync(() => setPrinting(on))
    const start = print(true)
    const end = print(false)
    window.addEventListener('beforeprint', start)
    window.addEventListener('afterprint', end)
    return () => {
      document.body.style.background = before
      window.removeEventListener('beforeprint', start)
      window.removeEventListener('afterprint', end)
    }
  }, [])

  // the opening gives way to the first key, click or touch
  useEffect(() => {
    if (!opening) return
    const done = () => setOpening(false)
    const timer = setTimeout(done, 2300)
    window.addEventListener('keydown', done)
    window.addEventListener('pointerdown', done)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', done)
      window.removeEventListener('pointerdown', done)
    }
  }, [opening])

  // The arrow keys work from anywhere on the page.
  const shownRole = roles[shown.i]
  const onKey = useRef(null)
  useEffect(() => {
    onKey.current = (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !roles.length) return
      const on = e.target instanceof Element ? e.target.closest('a, button') : null
      const side = m.dir === 'rtl' ? { ArrowLeft: 1, ArrowRight: -1 }[e.key] : { ArrowLeft: -1, ArrowRight: 1 }[e.key]
      if (e.key === 'ArrowDown') step(1)
      else if (e.key === 'ArrowUp') step(-1)
      else if (e.key === 'Home') go(0)
      else if (e.key === 'End') go(roles.length - 1)
      else if (side) {
        const n = shown.sealed ? 0 : shownRole.slots.length
        if (!n) return
        const next = slot < 0 ? (side > 0 ? 0 : n - 1) : wrap(slot + side, n)
        setSlot(next)
        const button = scrollRef.current?.querySelector(`[data-slot="${next}"]`)
        if (on?.dataset.slot) button?.focus({ preventScroll: true })
        reveal(scrollRef.current, button)
      } else if (e.key === 'Enter' && !on) go(want.current.i, true)
      else if (e.key === 'Escape' && want.current.sealed) release()
      else if (e.key === 'Escape' && slot >= 0) setSlot(-1)
      else return
      e.preventDefault()
    }
  })
  useEffect(() => {
    const listen = (e) => onKey.current(e)
    window.addEventListener('keydown', listen)
    return () => window.removeEventListener('keydown', listen)
  }, [])

  // keep the chosen tile in view, by moving the roster only and never the page around it
  useEffect(() => {
    const list = listRef.current
    if (live) reveal(list, list?.querySelector('[aria-selected="true"]'))
  }, [chosen.i, live])

  // the thin rail that shows how far down the roster is
  useEffect(() => {
    const list = listRef.current
    const rail = railRef.current
    if (!list || !rail) return
    const draw = () => {
      const more = list.scrollHeight - list.clientHeight
      rail.hidden = more < 4
      rail.style.setProperty('--seen', list.clientHeight / list.scrollHeight)
      rail.style.setProperty('--from', list.scrollTop / list.scrollHeight)
    }
    draw()
    const watch = new ResizeObserver(draw)
    watch.observe(list)
    list.addEventListener('scroll', draw, { passive: true })
    return () => {
      watch.disconnect()
      list.removeEventListener('scroll', draw)
    }
  }, [live, roles])

  const onTouchStart = (e) => {
    const t = e.touches[0]
    swipe.current = e.touches.length === 1 ? [t.clientX, t.clientY] : null
  }
  const onTouchEnd = (e) => {
    if (!swipe.current || chosen.sealed) return
    const dx = e.changedTouches[0].clientX - swipe.current[0]
    const dy = e.changedTouches[0].clientY - swipe.current[1]
    swipe.current = null
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.8) step((dx < 0 ? 1 : -1) * (m.dir === 'rtl' ? -1 : 1))
  }

  const style = {}
  for (const c of COLORS) if (HEX.test(settings?.colors?.[c] || '')) style[`--${c}`] = settings.colors[c]

  const all = !live || printing
  const lit = !shown.sealed && slot >= 0 ? shownRole?.slots[slot]?.also || [] : []
  const nameSize = m.name.length > 27 ? 'small' : m.name.length > 16 ? 'medium' : 'large'

  return (
    <div
      ref={rootRef}
      dir={m.dir}
      className={`${s.root} ${rajdhani.variable} ${titillium.variable}`}
      style={style}
      data-live={!all || undefined}
      data-sealed={chosen.sealed || undefined}
      data-few={roles.length <= 3 || undefined}
      data-solo={roles.length < 1 || undefined}
    >
      <div className={s.left}>
        <header className={s.banner}>
          <h1 className={caps(m.name)} data-size={nameSize} dir="auto">
            {m.name}
          </h1>
          {m.line && <p dir="auto">{m.line}</p>}
        </header>

        <div className={s.rosterBox}>
          {roles.length > 0 && (
            <div className={s.listWrap}>
              <div
                ref={listRef}
                className={s.list}
                role="listbox"
                aria-label="Roles"
                tabIndex={0}
                aria-activedescendant={live ? `tile-${roles[chosen.i].id}` : undefined}
              >
                {GROUPS.map(([kind, label]) => {
                  const tiles = roles.map((r, i) => [r, i]).filter(([r]) => r.kind === kind)
                  if (!tiles.length) return null
                  return (
                    <div key={kind} role="group" aria-label={label || { profile: 'Profile', work: 'Jobs', training: 'Education' }[kind]} className={s.group}>
                      {label && (
                        <p className={`${s.divider} ${s.caps}`} aria-hidden="true">
                          {label}
                        </p>
                      )}
                      {tiles.map(([r, i]) => (
                        <div
                          key={r.id}
                          id={`tile-${r.id}`}
                          role="option"
                          aria-selected={live && i === chosen.i}
                          className={`${s.tile} ${s.cut}`}
                          data-lit={lit.includes(r.id) || undefined}
                          onClick={() => go(i)}
                        >
                          <Crest letters={r.letters} frame={r.frame} className={s.mini} />
                          <span className={s.tileText}>
                            <span className={`${s.tileName} ${caps(r.tile)}`} dir="auto">
                              {r.tile}
                            </span>
                            {r.tileSub.length > 0 && (
                              <span className={s.tileSub}>
                                {[].concat(r.tileSub).map((t, k) => (
                                  <span key={k} dir="auto">
                                    {t}
                                  </span>
                                ))}
                              </span>
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  )
                })}
              </div>
              <span ref={railRef} className={s.rail} aria-hidden="true" hidden />
            </div>
          )}
          <span className={s.band} aria-hidden="true" />
        </div>

        {roles.length > 0 && (
          <p className={s.keys}>
            {roles.length > 1 && (
              <span>
                <kbd>↑</kbd> <kbd>↓</kbd> role
              </span>
            )}
            {roles.some((r) => r.slots.length) && (
              <span>
                <kbd>←</kbd> <kbd>→</kbd> slot
              </span>
            )}
            {contact.length > 0 && (
              <>
                <span>
                  <kbd>Enter</kbd> confirm
                </span>
                <span>
                  <kbd>Esc</kbd> release
                </span>
              </>
            )}
          </p>
        )}
      </div>

      <main ref={panelRef} className={s.panel} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div ref={scrollRef} className={s.scroll} aria-live="polite">
          {all ? (
            <>
              {roles.map((r) => (
                <Role key={r.id} role={r} roles={roles} slot={-1} onSlot={() => {}} onRole={() => {}} />
              ))}
              {contact.length > 0 && (
                <section className={s.printed}>
                  <h2 className={s.caps}>Contact</h2>
                  <Contact contact={contact} />
                </section>
              )}
            </>
          ) : shown.sealed && shownRole ? (
            <Sealed key={`sealed-${shownRole.id}`} role={shownRole} contact={contact} firstLink={linkRef} />
          ) : !shownRole ? (
            <section className={s.printed}>
              <Contact contact={contact} />
            </section>
          ) : (
            <Role key={shownRole.id} role={shownRole} roles={roles} slot={slot} onSlot={setSlot} onRole={(id) => go(roles.findIndex((r) => r.id === id))} />
          )}
        </div>

        {live && roles.length > 0 && (contact.length > 0 || roles.length > 1) && (
          <div className={s.foot} data-steps={roles.length > 1 || undefined}>
            {contact.length > 0 && (
              <p>
                <bdi>{chosen.sealed ? 'Release it to look at the other roles.' : 'Confirm this role to get in touch.'}</bdi>
              </p>
            )}
            {roles.length > 1 && (
              <button type="button" className={`${s.chevron} ${s.cut}`} aria-label="Previous role" onClick={() => step(-1)}>
                <Chevron />
              </button>
            )}
            {contact.length > 0 && (
              <button ref={confirmRef} type="button" className={`${s.confirm} ${s.cut} ${s.caps}`} onClick={() => (chosen.sealed ? release() : go(want.current.i, true))}>
                <span>{chosen.sealed ? 'Release' : 'Confirm'}</span>
              </button>
            )}
            {roles.length > 1 && (
              <button type="button" className={`${s.chevron} ${s.next} ${s.cut}`} aria-label="Next role" onClick={() => step(1)}>
                <Chevron />
              </button>
            )}
          </div>
        )}
        <div ref={blades} className={s.blades} aria-hidden="true">
          {Array.from({ length: BLADES }, (_, i) => (
            <i key={i} style={{ '--i': i }} />
          ))}
        </div>
      </main>

      {opening && (
        <div className={s.opening} aria-hidden="true">
          <div className={s.card}>
            <p className={caps(m.name)} data-size={nameSize} dir="auto">
              {m.name}
            </p>
          </div>
          {Array.from({ length: BLADES }, (_, i) => (
            <i key={i} style={{ '--i': i, '--late': Math.abs(i - (BLADES - 1) / 2), '--from': i < 3 ? 'top' : i > 3 ? 'bottom' : 'center' }} />
          ))}
        </div>
      )}
    </div>
  )
}

const Chevron = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M15 4 L7 12 L15 20" />
  </svg>
)

// Scrolls `box` just enough, on either axis, to show `el`.
function reveal(box, el) {
  if (!box || !el) return
  const b = box.getBoundingClientRect()
  const e = el.getBoundingClientRect()
  const gap = 12
  if (e.top < b.top + gap) box.scrollTop -= b.top + gap - e.top
  else if (e.bottom > b.bottom - gap) box.scrollTop += e.bottom - b.bottom + gap
  if (box.scrollWidth > box.clientWidth + 1) box.scrollLeft += e.left + e.width / 2 - (b.left + b.width / 2)
}
