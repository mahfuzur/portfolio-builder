import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Limelight, Poiret_One, Staatliches } from 'next/font/google'
import { plainUrl } from '../../lib/format'
import Board from './Board'
import Poster from './Poster'
import Sign from './Sign'
import { model } from './model'
import { Arrow, LobbyPanel, PassagePanel, PosterPanel, ProgrammePanel, TicketsPanel } from './panels'
import s from './marquee.module.css'
import p from './panels.module.css'

const poiret = Poiret_One({ subsets: ['latin'], weight: '400', variable: '--f-bulb' })
const staatliches = Staatliches({ subsets: ['latin'], weight: '400', variable: '--f-plain' })
const limelight = Limelight({ subsets: ['latin'], weight: '400', variable: '--f-title' })

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const useBefore = typeof window === 'undefined' ? useEffect : useLayoutEffect
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// the frame by the doors shows the start of each group; opened, it has everything
function short(words) {
  const out = []
  let n = 0
  for (const w of words) {
    if (out.length && n + w.length > 72) break
    out.push(w)
    n += w.length + 2
  }
  return out.join(', ') + (out.length < words.length ? '…' : '')
}

function Case({ film, open, blink, out, uid, dated }) {
  const by = [film.kind === 'work' && film.studio, film.when].filter(Boolean).join(', ')
  return (
    <li className={s.case} data-blink={blink || undefined} data-out={out || undefined}>
      <span className={s.hood} aria-hidden="true" />
      <button type="button" className={s.frame} data-film={film.id} aria-label={[film.title, by].filter(Boolean).join(', ')} onClick={(e) => open(film.id, e.currentTarget)}>
        <span className={s.glass}>
          <Poster film={film} uid={uid} />
        </span>
      </button>
      {/* without dates of its own a case keeps the room, so the row hangs level */}
      {(film.when || dated) && (
        <span className={s.plate} dir="ltr" aria-hidden="true">
          {film.when}
        </span>
      )}
    </li>
  )
}

export default function CinemaMarquee({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const [power, setPower] = useState('off')
  const [view, setView] = useState(null) // { type, film, from }
  const [blink, setBlink] = useState(null)
  const canopy = useRef(null)
  const sign = useRef(null)
  const board = useRef(null)
  const wet = useRef(null)
  const dialog = useRef(null)
  const poster = useRef(null)
  const listing = useRef(null)
  const origin = useRef(null)
  const back = useRef(null)
  const timer = useRef(0)

  const onLit = useCallback((v) => setPower(v), [])
  const failing = Number.isInteger(settings?.deadBulbs) ? Math.min(6, Math.max(0, settings.deadBulbs)) : 2

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = '#0e0910'
    return () => {
      document.body.style.background = before
      clearTimeout(timer.current)
    }
  }, [])

  const openFilm = (id, el) => {
    origin.current = el
    const from = view && view.type !== 'poster' ? view.type : view?.from || null
    back.current = from ? id : null
    if (from || reduced()) return setView({ type: 'poster', film: id, from })
    // the case blinks once, and the poster comes off the wall
    setBlink(id)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setBlink(null)
      setView({ type: 'poster', film: id, from })
    }, 260)
  }
  const go = (d) => {
    origin.current = null
    setView((v) => ({ ...v, film: (v.film + d + m.features.length) % m.features.length }))
  }
  const close = () => {
    if (view?.type === 'poster' && view.from) return setView({ type: view.from, film: null, from: null })
    dialog.current?.close()
  }

  const open = Boolean(view)
  useEffect(() => {
    const d = dialog.current
    if (!open || !d) return
    if (!d.open) d.showModal()
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = before
    }
  }, [open])

  // from its case to the middle of the screen
  useBefore(() => {
    if (view?.type !== 'poster' || !poster.current || !origin.current || reduced()) return
    const d = dialog.current
    if (!d.open) d.showModal()
    const glass = origin.current.querySelector('svg')
    if (!glass) return
    const a = glass.getBoundingClientRect()
    const b = poster.current.getBoundingClientRect()
    origin.current = null
    if (!a.width || !b.width) return
    poster.current.animate(
      [
        { transformOrigin: '0 0', transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})` },
        { transformOrigin: '0 0', transform: 'translate(0, -14px) scale(1.015)', offset: 0.75 },
        { transformOrigin: '0 0', transform: 'none' },
      ],
      { duration: 520, easing: 'cubic-bezier(.3,.7,.2,1)' }
    )
  }, [view])

  // coming back to the passage or the full programme, stand where one left
  useEffect(() => {
    if (!view) return
    const box = dialog.current?.querySelector('[data-scroll]')
    if (view.type === 'poster') {
      if (box) box.scrollTop = 0
      return
    }
    if (back.current !== null) {
      const el = dialog.current.querySelector(`[data-film="${back.current}"]`)
      back.current = null
      el?.focus()
    } else if (view.to === 'listing') {
      listing.current?.focus({ preventScroll: true })
      listing.current?.scrollIntoView({ block: 'start' })
    }
  }, [view])

  const onKey = (e) => {
    if (view?.type !== 'poster' || m.features.length < 2) return
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (d) {
      e.preventDefault()
      go(m.rtl ? -d : d)
    }
  }

  const colors = settings?.colors || {}
  const style = {
    '--cap-w': m.wide.cap.toFixed(1),
    '--rows-w': m.wide.rows.length,
    '--cap-n': m.narrow.cap.toFixed(1),
    '--rows-n': m.narrow.rows.length,
  }
  if (HEX.test(colors.bulb || '')) style['--warm'] = colors.bulb
  if (HEX.test(colors.neon || '')) style['--red'] = colors.neon
  if (HEX.test(colors.trim || '')) style['--teal'] = colors.trim

  const cases = (list, uid) => list.map((f) => <Case key={f.id} dated={(uid === 'way' ? m.passage : [...m.left, ...m.right]).some((g) => g.when)} film={f} open={openFilm} blink={blink === f.id} out={uid !== 'way' && view?.type === 'poster' && !view.from && view.film === f.id} uid={uid} />)
  const hung = [m.left, m.right].filter((l) => l.length).length
  // the posters of the passage hang on the same wall when the front is a narrow one
  const later = (kind) => m.passage.filter((f) => f.kind === kind)
  const side = (list, name, id, area, more) => (
    <section className={`${s.side} ${area}`} data-n={list.length} aria-labelledby={id}>
      <h2 className={s.neon} id={id}>
        {name}
      </h2>
      <div className={s.cases}>
        <ul className={s.row}>{cases(list, id)}</ul>
        {more.length > 0 && <ul className={`${s.row} ${s.around}`}>{cases(more, `${id}m`)}</ul>}
      </div>
    </section>
  )
  const mixed = m.right.every((f) => f.kind === 'work') || m.left.every((f) => f.kind === 'project')
  const stone = m.school.slice(0, 2)
  const door = m.inside && { type: 'button', onClick: () => setView({ type: 'lobby' }) }
  const Leaf = m.inside ? 'button' : 'span'
  const label = view && { poster: view.film !== undefined && view.film !== null && m.features[view.film]?.title, lobby: 'Lobby card', skills: 'Skills', tickets: 'Get in touch', passage: 'Side passage' }[view.type]

  return (
    <div
      className={`${s.root} ${poiret.variable} ${staatliches.variable} ${limelight.variable}`}
      data-power={power}
      data-doors={view?.type === 'lobby' ? 'open' : undefined}
      dir={m.rtl ? 'rtl' : 'ltr'}
      style={style}
    >
      <main className={s.front} data-hung={hung} data-entrance={m.skills.length ? 'full' : m.contact.length ? 'tickets' : 'doors'}>
        <header className={s.canopy} ref={canopy}>
          <div className={s.crest} aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <div className={s.sign}>
            <span className={s.fin} aria-hidden="true" />
            <div className={s.face}>
              <div className={s.field} ref={sign}>
                <h1 className={m.joined ? `${s.name} ${s.tube}` : s.name} dir="auto">
                  {m.letters}
                </h1>
              </div>
            </div>
            <span className={s.fin} aria-hidden="true" />
          </div>
          <div className={s.deck}>
            {m.strip.length > 0 && (
              <p className={s.strip} data-long={m.strip.join('').length > 60 || undefined}>
                {m.strip.map((t, i) => (
                  <span key={i} dir="auto">
                    {t}
                  </span>
                ))}
              </p>
            )}
            <div className={s.box}>
              <Board lines={m.board} rtl={m.rtl} hold={board} />
            </div>
          </div>
          <div className={s.soffit} aria-hidden="true" />
          <Sign m={m} canopy={canopy} sign={sign} board={board} wet={wet} family={poiret.style.fontFamily} out={failing} onLit={onLit} />
        </header>

        <div className={s.light} aria-hidden="true" />

        {m.left.length > 0 && side(m.left, 'Now showing', 'now', s.left, mixed ? [] : later('work'))}
        {m.right.length > 0 && side(m.right, 'Also showing', 'also', s.right, mixed ? m.passage : later('project'))}

        <div className={s.dado} aria-hidden="true" />
        {stone.length > 0 && (
          <section className={s.stone} aria-label="Education">
            {stone.map((e, i) => (
              <p key={i}>
                {e.url ? (
                  <a href={e.url} dir="auto">
                    {e.name}
                  </a>
                ) : (
                  <b dir="auto">{e.name}</b>
                )}
                {(e.what || e.when) && (
                  <span dir="auto">
                    {e.what}
                    {e.what && e.when && ', '}
                    <i dir="ltr">{e.when}</i>
                  </span>
                )}
              </p>
            ))}
          </section>
        )}
        {m.passage.length > 0 && (
          <button type="button" className={s.way} onClick={() => setView({ type: 'passage' })}>
            <span>
              Side passage <b>{m.passage.length} more</b>
            </span>
            <Arrow />
          </button>
        )}
        {m.rest.length > 0 && (
          <button type="button" className={`${s.way} ${s.wayIn}`} onClick={() => setView({ type: 'lobby', to: 'listing' })}>
            <span>
              Full programme <b>{m.rest.length} more</b>
            </span>
            <Arrow />
          </button>
        )}

        <div className={s.entrance}>
          <Leaf className={s.door} {...door} aria-label={m.inside ? `Come in: about ${m.name}` : undefined} aria-hidden={m.inside ? undefined : true}>
            <span className={s.leaf}>
              <span className={s.pane}>{m.inside && <em aria-hidden="true">Come</em>}</span>
            </span>
          </Leaf>
          {(m.skills.length > 0 || m.contact.length > 0) && (
            <div className={s.middle}>
              {m.skills.length > 0 && (
                <button type="button" className={s.programme} onClick={() => setView({ type: 'skills' })} aria-label="Skills: read the whole programme">
                  <span className={s.paper} aria-hidden="true">
                    <strong>Skills</strong>
                    {m.skills.map((k, i) => (
                      <span key={i} dir="auto">
                        {k.keywords.length > 0 && k.name && <b>{k.name}</b>}
                        {k.keywords.length ? short(k.keywords) : k.name}
                      </span>
                    ))}
                  </span>
                </button>
              )}
              {m.contact.length > 0 && (
                <button type="button" className={s.booth} onClick={() => setView({ type: 'tickets' })} aria-label="Ticket window: get in touch">
                  <span className={s.boothSign} aria-hidden="true">
                    Tickets
                  </span>
                  <span className={s.window} aria-hidden="true">
                    <i className={s.grille} />
                    <span className={s.roll}>
                      {m.contact.slice(0, 3).map((c, i) => (
                        <i key={i}>{c.kind}</i>
                      ))}
                    </span>
                  </span>
                  <span className={s.sill} aria-hidden="true" />
                </button>
              )}
            </div>
          )}
          <Leaf className={`${s.door} ${s.doorTwo}`} {...door} tabIndex={m.inside ? -1 : undefined} aria-hidden="true">
            <span className={s.leaf}>
              <span className={s.pane}>{m.inside && <em>in</em>}</span>
            </span>
          </Leaf>
        </div>
      </main>

      <div className={s.pavement} aria-hidden="true">
        <canvas ref={wet} className={s.wet} />
        <i className={s.glowDoor} />
        <i className={s.glowBoard} />
        <i className={s.glowRed} />
        <i className={s.glowRed} />
      </div>

      <dialog
        ref={dialog}
        className={`${p.dialog} ${view ? p[view.type] || '' : ''}`}
        aria-label={label || undefined}
        onKeyDown={onKey}
        onCancel={(e) => {
          e.preventDefault()
          close()
        }}
        onClose={() => setView(null)}
        onClick={(e) => (e.target === e.currentTarget || e.target.hasAttribute?.('data-scroll')) && close()}
      >
        {view && (
          <>
            <button type="button" className={p.close} onClick={close}>
              {view.type === 'poster' ? (view.from ? 'Back' : 'Hang it back') : 'Close'}
            </button>
            <div className={p.scroll} data-scroll="">
              {view.type === 'poster' && <PosterPanel film={m.features[view.film]} place={view.film} count={m.features.length} go={go} poster={poster} />}
              {view.type === 'lobby' && <LobbyPanel m={m} open={openFilm} listing={listing} />}
              {view.type === 'skills' && <ProgrammePanel m={m} />}
              {view.type === 'tickets' && <TicketsPanel m={m} />}
              {view.type === 'passage' && <PassagePanel m={m} cases={<ul className={s.row}>{cases(m.passage, 'way')}</ul>} programme={() => setView({ type: 'lobby', to: 'listing' })} />}
            </div>
          </>
        )}
      </dialog>

      <noscript>
        {/* without scripts the front is a still, lit drawing over a plain list */}
        <style>{`.${s.root}{--on:1!important}.${s.root} .${s.name}{opacity:1!important}.${s.root} .${s.box}::before{display:block}`}</style>
        <Plain m={m} />
      </noscript>
    </div>
  )
}

function Plain({ m }) {
  const block = (name, list) =>
    list.length > 0 && (
      <section>
        <h2>{name}</h2>
        {list}
      </section>
    )
  const film = (f) => (
    <div key={f.id}>
      <h3>{f.title}</h3>
      <p>{[f.kind === 'work' && f.studio, f.when].filter(Boolean).join(', ')}</p>
      {f.text.map((t, i) => (
        <p key={i}>{t}</p>
      ))}
      {f.points.map((t, i) => (
        <p key={`p${i}`}>{t}</p>
      ))}
      {f.url && <a href={f.url}>{plainUrl(f.url)}</a>}
    </div>
  )
  const { about, why, how, outside, next, side } = m.lobby
  return (
    <div className={s.plain}>
      {block('About', [...about, ...why, ...how, ...outside, ...next].map((t, i) => <p key={i}>{t}</p>))}
      {side && block('On the side', [<p key="0">{[side.name, side.description].filter(Boolean).join(': ')}</p>, side.url && <a key="1" href={side.url}>{plainUrl(side.url)}</a>])}
      {block('Experience', m.features.filter((f) => f.kind === 'work').map(film))}
      {block('Projects', m.features.filter((f) => f.kind === 'project').map(film))}
      {block('Skills', m.skills.map((k, i) => <p key={i}>{[k.name, k.keywords.join(', ')].filter(Boolean).join(': ')}</p>))}
      {block('Education', m.school.map((e, i) => <p key={i}>{[e.name, e.what, e.when].filter(Boolean).join(', ')}</p>))}
      {block('Contact', m.contact.map((c, i) => <p key={i}>{c.kind}: <a href={c.href}>{c.text}</a></p>))}
    </div>
  )
}
