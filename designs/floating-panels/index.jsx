import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Albert_Sans, Martian_Mono } from 'next/font/google'
import { plainUrl } from '../../lib/format'
import { buildRoom } from './model'
import { createRoom } from './room'
import s from './panels.module.css'

const sans = Albert_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-panels' })
const mono = Martian_Mono({ subsets: ['latin'], axes: ['wdth'], variable: '--font-panels-mono' })

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = {
  room: ['--room', '#0f1114'],
  glass: ['--glass', '#1c2530'],
  text: ['--text', '#e8edf2'],
  quiet: ['--quiet', '#8a94a3'],
  coolEdge: ['--cool', '#7fb7ff'],
  warmEdge: ['--warm', '#ffb38a'],
}

const Paras = ({ list, className }) => list.map((p, i) => <p key={i} className={className}>{p}</p>)
// a long address may break after its slashes
const Address = ({ text }) => text.split('/').map((part, i, all) => <Fragment key={i}>{part}{i < all.length - 1 && <>/<wbr /></>}</Fragment>)
const When = ({ children }) => (children ? <span className={s.when}>{children}</span> : null)

// The thinner sheet that slides forward with one job or one project on it.
function Detail({ item, open, onClose }) {
  return (
    <article id={item.id} className={s.detail} data-open={open ? '' : undefined} data-scroll="">
      <header>
        <div>
          <h3 tabIndex={-1}>{item.title}</h3>
          {(item.sub || item.when) && (
            <p className={s.detailSub}>
              {item.sub && <span>{item.sub}</span>}
              <When>{item.when}</When>
            </p>
          )}
        </div>
        <button type="button" className={s.close} onClick={onClose} aria-label={`Put ${item.title || 'this sheet'} back`}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
        </button>
      </header>
      <Paras list={item.text} />
      {item.points.length > 0 && (
        <ul className={s.points}>
          {item.points.map((x, i) => <li key={i}>{x}</li>)}
        </ul>
      )}
      {item.words.length > 0 && <p className={s.words}>{item.words.join(', ')}</p>}
      {item.url && <a className={s.link} href={item.url}><Address text={plainUrl(item.url)} /></a>}
    </article>
  )
}

export default function FloatingPanels({ resume, settings }) {
  const m = useMemo(() => buildRoom(resume, settings), [resume, settings])
  const { sheets } = m
  const root = useRef(null)
  const room = useRef(null)
  const opener = useRef(null)
  const [at, setAt] = useState(0) // 0 is the doorway, 1 the first sheet
  const [open, setOpen] = useState('') // the id of the detail that has come forward

  const style = {}
  for (const [key, [name]] of Object.entries(COLORS)) if (HEX.test(settings?.colors?.[key] || '')) style[name] = settings.colors[key]
  const motes = Number.isFinite(settings?.motes) ? Math.max(0, Math.min(120, Math.round(settings.motes))) : 44

  // hang the room. Without 3D transforms the page stays what it is without scripts: the sheets one under another.
  useEffect(() => {
    const el = root.current
    if (!window.CSS?.supports?.('transform-style', 'preserve-3d')) {
      el.dataset.flat = ''
      return
    }
    room.current = createRoom(el, {
      sheets, rtl: m.rtl, motes, text: getComputedStyle(el).getPropertyValue('--text').trim() || '#e8edf2', onAt: setAt,
    })
    return () => {
      room.current.destroy()
      room.current = null
    }
  }, [m, sheets, motes])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--room')
    return () => {
      document.body.style.background = before
    }
  }, [])

  // walking away puts the detail back, and the address says which sheet is being read
  useEffect(() => {
    setOpen('')
    if (!room.current) return
    const { pathname, search, hash } = window.location
    const next = at ? `#${sheets[at - 1].id}` : ''
    if (hash !== next) window.history.replaceState(window.history.state, '', pathname + search + next)
  }, [at, sheets])

  const show = (e, item) => {
    if (!room.current) return // without the room these are ordinary links to the text below
    e.preventDefault()
    opener.current = e.currentTarget
    if (open === item.id) return setOpen('')
    setOpen(item.id)
    const head = document.getElementById(item.id)?.querySelector('h3')
    requestAnimationFrame(() => head?.focus({ preventScroll: true }))
  }
  const close = () => {
    setOpen('')
    opener.current?.focus({ preventScroll: true })
  }

  // keys
  const closeRef = useRef(null)
  useEffect(() => {
    closeRef.current = open ? close : null
  })
  useEffect(() => {
    const onKey = (e) => {
      const r = room.current
      if (!r || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return
      const el = e.target instanceof Element ? e.target : null
      if (el?.closest('input, textarea, select')) return
      // a sheet that scrolls keeps the reading keys until its end
      const box = el?.closest('[data-scroll]')
      const canScroll = (d) =>
        box && getComputedStyle(box).overflowY === 'auto' && (d > 0 ? box.scrollTop + box.clientHeight < box.scrollHeight - 2 : box.scrollTop > 1)
      const move = (d, reading) => {
        if (reading && canScroll(d)) return
        e.preventDefault()
        r.by(d)
      }
      if (e.key === '+' || e.key === '=') move(1)
      else if (e.key === '-' || e.key === '_') move(-1)
      else if (e.key === '0' || e.key === 'Home') {
        e.preventDefault()
        r.go(0)
      } else if (e.key === 'End') {
        e.preventDefault()
        r.go(sheets.length)
      } else if (e.key === 'ArrowDown' || e.key === 'PageDown') move(1, true)
      else if (e.key === 'ArrowUp' || e.key === 'PageUp') move(-1, true)
      else if (e.key === ' ' && !el?.closest('a, button')) move(e.shiftKey ? -1 : 1, true)
      else if (e.key === 'Escape') {
        if (closeRef.current) closeRef.current()
        else r.go(0)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sheets])

  // the camera follows the focus
  const onFocus = (e) => {
    const r = room.current
    const sheet = e.target.closest?.('[data-sheet]')
    if (!r || !sheet) return
    const k = Number(sheet.dataset.sheet) + 1
    if (r.at === k) return
    r.go(k)
    // the browser may have scrolled the page to the focused thing on its own account
    requestAnimationFrame(() => room.current?.at === k && room.current.go(k))
  }
  // pressing any sheet in view flies to it
  const onSheet = (e, i) => {
    const r = room.current
    if (!r || r.at === i + 1) return
    e.preventDefault()
    r.go(i + 1)
  }

  const nameStyle = { '--letters': m.nameWidth, '--word': m.wordWidth }

  const inside = (x) => {
    if (x.kind === 'about')
      return (
        <>
          {x.sentence && <p className={s.sentence}>{x.sentence}</p>}
          {x.rest.length > 0 && <div className={s.rest}><Paras list={x.rest} /></div>}
          {x.notes.length > 0 && (
            <div className={s.notes} data-n={x.columns}>
              {x.notes.map((n) => (
                <div key={n.label}>
                  <h2>{n.label}</h2>
                  <Paras list={n.text} />
                </div>
              ))}
            </div>
          )}
        </>
      )
    if (x.kind === 'experience' || x.kind === 'education')
      return (
        <ol className={s.rows} data-dated={x.items.some((j) => j.when) ? '' : undefined}>
          {x.items.map((j) => {
            const face = (
              <>
                <When>{j.when}</When>
                <span className={s.rowText}>
                  <b>{j.title}</b>
                  {j.sub && <span>{j.sub}</span>}
                </span>
              </>
            )
            return (
              <li key={j.id}>
                {j.more ? (
                  <a className={s.row} href={`#${j.id}`} aria-expanded={open === j.id} onClick={(e) => show(e, j)}>
                    {face}
                    <i className={s.more} aria-hidden="true" />
                  </a>
                ) : j.url ? (
                  <a className={s.row} href={j.url}>{face}</a>
                ) : (
                  <div className={s.row}>{face}</div>
                )}
              </li>
            )
          })}
        </ol>
      )
    if (x.kind === 'projects')
      return (
        <ul className={s.panes} data-n={x.items.length}>
          {x.items.map((p) => {
            const face = (
              <>
                <b>{p.title}</b>
                {p.text[0] && <span className={s.paneText}>{p.text[0]}</span>}
                {(p.when || p.more) && (
                  <span className={s.paneFoot}>
                    <When>{p.when}</When>
                    {p.more && <i className={s.more} aria-hidden="true" />}
                  </span>
                )}
              </>
            )
            return (
              <li key={p.id}>
                {p.more ? (
                  <a className={s.pane} href={`#${p.id}`} aria-expanded={open === p.id} onClick={(e) => show(e, p)}>{face}</a>
                ) : (
                  <div className={s.pane}>{face}</div>
                )}
              </li>
            )
          })}
        </ul>
      )
    if (x.kind === 'skills')
      return (
        <div className={s.skills}>
          {x.groups.map((g, i) => (
            <div key={i}>
              {g.keywords.length > 0 ? (
                <>
                  <h3>{g.name}</h3>
                  <ul>{g.keywords.map((k, n) => <li key={n}>{k}</li>)}</ul>
                </>
              ) : (
                <p>{g.name}</p>
              )}
            </div>
          ))}
        </div>
      )
    return (
      <>
        {x.next.length > 0 && (
          <div className={s.next}>
            <h3>What comes next</h3>
            <Paras list={x.next} />
          </div>
        )}
        <ul className={s.links}>
          {x.links.map((l, i) => (
            <li key={i}>
              {l.href ? (
                <a href={l.href}><span>{l.kind}</span><b><Address text={l.text} /></b></a>
              ) : (
                <div><span>{l.kind}</span><b><Address text={l.text} /></b></div>
              )}
            </li>
          ))}
        </ul>
      </>
    )
  }

  return (
    <div ref={root} className={`${s.root} ${sans.variable} ${mono.variable}`} dir={m.rtl ? 'rtl' : 'ltr'} style={style}>
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: '[data-room]{opacity:1!important;animation:none!important}[data-tools]{display:none!important}' }} />
      </noscript>
      <div className={s.stage}>
        <canvas className={s.dust} aria-hidden="true" />
        <main className={s.room} data-room="" onFocus={onFocus}>
          {sheets.map((x, i) => (
            <section
              key={x.id}
              id={x.id}
              className={s.sheet}
              data-sheet={i}
              data-kind={x.kind}
              data-here={at === i + 1 ? '' : undefined}
              data-side={i % 2 ? 'warm' : 'cool'}
              data-opened={x.items?.some((j) => j.id === open) ? '' : undefined}
              aria-labelledby={`${x.id}-title`}
              onClick={(e) => onSheet(e, i)}
            >
              <div className={s.floor} aria-hidden="true" />
              <div className={s.glass} data-glass="">
                {i > 0 && (
                  <div className={s.title} data-title="">
                    <h2 id={`${x.id}-title`}><a href={`#${x.id}`} onClick={(e) => room.current && e.preventDefault()}>{x.title}</a></h2>
                    {x.count && <span className={s.when}>{x.count}</span>}
                  </div>
                )}
                <div className={s.body} data-body="" data-scroll="">
                  {i === 0 && (
                    <>
                      {x.facts.length > 0 && <p className={s.facts}>{x.facts.map((f, n) => <span key={n}>{f}</span>)}</p>}
                      <h1 id="about-title" style={nameStyle}>
                        <a href="#about" onClick={(e) => room.current && e.preventDefault()}>{m.name}</a>
                      </h1>
                    </>
                  )}
                  {inside(x)}
                </div>
              </div>
              {x.items?.some((j) => j.more) && (
                <div className={s.details}>
                  {x.items.filter((j) => j.more).map((j) => <Detail key={j.id} item={j} open={open === j.id} onClose={close} />)}
                </div>
              )}
            </section>
          ))}
        </main>

        <nav className={s.rail} data-tools="" aria-label="Sheets, nearest first" style={{ '--n': sheets.length }}>
          <span className={s.marker} data-marker="" aria-hidden="true" />
          <ol>
            <li>
              <button type="button" aria-current={at === 0 ? 'true' : undefined} onClick={() => room.current?.go(0)}>
                <span>Doorway</span>
              </button>
            </li>
            {sheets.map((x, i) => (
              <li key={x.id}>
                <button type="button" aria-current={at === i + 1 ? 'true' : undefined} onClick={() => room.current?.go(i + 1)}
                  aria-label={x.count?.includes('of') ? `${x.title}, ${x.count}` : undefined} data-later={x.later ? '' : undefined}>
                  <span>{x.title}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className={s.tools} data-tools="">
          <button type="button" className={s.step} aria-label="Back, one sheet" disabled={at === 0} onClick={() => room.current?.by(-1)}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2.5 8h11" stroke="currentColor" strokeWidth="1.5" /></svg>
          </button>
          <button type="button" className={s.step} aria-label="Forward, one sheet" disabled={at === sheets.length} onClick={() => room.current?.by(1)}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2.5 8h11M8 2.5v11" stroke="currentColor" strokeWidth="1.5" /></svg>
          </button>
          {at === 0 ? (
            <button type="button" className={s.view} onClick={() => room.current?.go(1)}>Walk in</button>
          ) : (
            <button type="button" className={s.view} onClick={() => room.current?.go(0)}>See the whole room</button>
          )}
          <p className={s.hint} data-gone={at > 0 ? '' : undefined}>
            <span className={s.forMouse}>Scroll, or press + and −</span>
            <span className={s.forTouch}>Swipe up, or pinch</span>
          </p>
        </div>
      </div>
    </div>
  )
}
