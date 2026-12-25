import { Fragment, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createEngine } from './engine'
import { PAD } from './cut'
import { tableFor } from './plan'
import { Band, Print, Strip } from './Print'
import { SceneStore } from './Scenes'
import { wood } from './wood'
import Lid from './Lid'
import Leaflet from './Leaflet'
import s from './table.module.css'

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// what a loose piece shows, in words, for a screen reader
function spoken(q, c) {
  const parts = q.about.map(({ type, data }) => {
    if (type === 'skill') return data.name
    if (type === 'role') return [data.title, data.org].filter(Boolean).join(', ')
    if (type === 'done') return `what was done as ${data.title}`
    if (type === 'where') return [data.org, data.when].filter(Boolean).join(', ')
    if (type === 'project') return 'words'
    if (type === 'subject') return data.what
    if (type === 'school') return data.at || data.what
    if (type === 'years') return data.when
    if (type === 'note') return data.title
    if (type === 'about') return 'words'
    return ''
  })
  return parts.filter(Boolean).join(', ') || 'picture'
}

const Copy = memo(function Copy({ q, c, part, px }) {
  const near = { x: q.x - part.x, y: q.y - part.y, w: q.w, h: q.h }
  return (
    <div className={s.cut} style={{ clipPath: `path("${q.local}")` }} aria-hidden="true">
      <div className={s.copy} style={{ left: PAD - near.x, top: PAD - near.y, width: part.w, height: part.h }}>
        {part.items ? (
          <>
            <Band part={part} />
            <Strip part={part} />
          </>
        ) : (
          <Print c={c} px={px} near={near} />
        )}
      </div>
    </div>
  )
})

// All the loose pieces of one cluster. They never re-render: the engine moves them.
const Pieces = memo(function Pieces({ c, plan, engine, px, onKey }) {
  const own = c.parts.flatMap((p, pi) => p.pieces.map((id) => [plan.byId.get(id), c.parts[pi]]))
  const live = c.id !== 'starter'
  return (
    <div role={live ? 'group' : undefined} aria-label={live ? `Loose pieces: ${c.title}` : undefined} aria-hidden={live ? undefined : 'true'} style={{ '--tint': `var(--${c.tint})` }}>
      {own.map(([q, part], i) => (
        <div
          key={q.id}
          ref={engine.ref(q.id)}
          className={s.piece}
          style={{ width: q.w + 2 * PAD, height: q.h + 2 * PAD }}
          data-piece={q.id}
          role={live ? 'button' : undefined}
          tabIndex={live ? 0 : undefined}
          aria-label={live ? `Piece ${i + 1}: ${spoken(q, c)}. Press Enter to fit it.` : undefined}
          onKeyDown={live ? (e) => onKey(e, q.id) : undefined}
          onFocus={live ? (e) => e.currentTarget.matches(':focus-visible') && engine.reveal(q.id) : undefined}
        >
          <svg className={s.under} aria-hidden="true" focusable="false">
            <path className={s.shade} d={q.local} />
            <path className={s.board} d={q.local} />
          </svg>
          <Copy q={q} c={c} part={part} px={px} />
          <svg className={s.edge} aria-hidden="true" focusable="false">
            <path d={q.local} />
          </svg>
        </div>
      ))}
    </div>
  )
})

// The real section. It is in the page from the start and shows itself once its pieces are together.
const Panel = memo(function Panel({ c, off, spots, px, closed, onRead, first }) {
  const root = useRef(null)
  const done = Boolean(off)
  useEffect(() => {
    root.current.querySelectorAll('a, button').forEach((el) => (el.tabIndex = done ? 0 : -1))
  }, [done])
  return (
    <section ref={root} id={`jg-sec-${c.id}`} tabIndex={-1} className={s.section} aria-label={c.id === 'starter' ? undefined : c.title} data-panel={c.id}>
      {first && <h2 className={s.unseen}>{c.sec === 'skills' ? 'Skills' : 'Projects'}</h2>}
      {c.parts.map((p, i) => {
        const o = (off || spots)[i]
        return (
          <div key={i} className={s.panel} data-done={done || undefined} data-closed={closed || undefined} style={{ width: p.w, height: p.h, transform: `translate(${p.x + o.x}px, ${p.y + o.y}px)`, '--tint': `var(--${c.tint})` }}>
            {done && (
              <svg className={s.under} aria-hidden="true" focusable="false">
                <path className={s.shade} d={p.d} />
                <path className={s.board} d={p.d} />
              </svg>
            )}
            <div className={s.sheet} style={{ clipPath: `path("${p.d}")` }}>
              {p.items ? (
                <>
                  <Band part={p} />
                  <Strip part={p} live />
                </>
              ) : (
                <Print c={c} live px={px} onRead={onRead} />
              )}
            </div>
            {done && (
              <svg className={s.seams} aria-hidden="true" focusable="false">
                <path className={s.light} d={p.seams} />
                <path d={p.seams} />
                <path d={p.d} />
              </svg>
            )}
          </div>
        )
      })}
    </section>
  )
})

export default function Table({ m, plan, px, kept, onKeep }) {
  const [engine] = useState(() => {
    const all = m.finished ? plan.all.map((c) => c.id) : kept
    return createEngine(plan, { still, done: all, intro: !still() && !kept.length && !m.finished })
  })
  const [st, setSt] = useState(() => engine.snap())
  const [note, setNote] = useState('')
  const [hint, setHint] = useState(false)
  const [sheet, setSheet] = useState(null)
  const [table, setTable] = useState(() => tableFor(plan, window.innerWidth, window.innerHeight))
  plan.table = table
  const view = useRef(null)
  const plane = useRef(null)
  const dock = useRef(null)

  // the wood is drawn once
  useEffect(() => {
    const src = wood(m.colors.oak)
    if (src && plane.current) plane.current.style.setProperty('--wood', `url("${src}")`)
  }, [m.colors.oak])

  useLayoutEffect(() => {
    const stop = engine.start(view.current, plane.current, (now) => {
      setSt(now)
      setHint(Boolean(now.hint))
      if (now.message) setNote(now.message)
      onKeep([...now.done.keys()].filter((id) => id !== 'starter'))
      // the keyboard goes on to what has just been completed
      if (now.fresh && (now.by === 'key' || now.by === 'button')) view.current?.querySelector(`[data-panel="${now.fresh}"]`)?.focus({ preventScroll: true })
    })
    return stop
  }, [engine, onKeep])

  // the part of the window the lid leaves free
  useLayoutEffect(() => {
    const see = () => {
      setTable(tableFor(plan, window.innerWidth, window.innerHeight))
      const r = dock.current?.getBoundingClientRect()
      if (!r) return
      const side = plan.mode === 'desktop'
      engine.setSafe(side ? { l: 0, t: 0, r: window.innerWidth - r.left + 6, b: 0 } : { l: 0, t: 0, r: 0, b: window.innerHeight - r.top })
    }
    see()
    engine.home(true)
    window.addEventListener('resize', see)
    return () => window.removeEventListener('resize', see)
  }, [engine, plan])

  const onKey = useCallback(
    (e, id) => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      e.preventDefault()
      engine.seat(id, 'key')
      const to = engine.after(id)
      if (to) view.current.querySelector(`[data-piece="${to}"]`)?.focus({ preventScroll: true })
    },
    [engine],
  )
  const onRead = useCallback((what) => setSheet(what), [])

  const open = plan.all.filter((c) => !st.done.has(c.id))
  useEffect(() => {
    for (const el of view.current.querySelectorAll('[data-held]')) delete el.dataset.held
    if (st.held) {
      const el = view.current.querySelector(`[data-piece="${st.held}"]`)
      if (el) el.dataset.held = ''
    }
  }, [st.held])

  const gaps = useMemo(() => {
    if (plan.phone)
      return open
        .filter((c) => c.id !== 'starter')
        .flatMap((c) => c.parts.flatMap((p, pi) => p.pieces.filter((id) => !st.seated.has(id)).map((id) => ({ id, o: plan.spots.get(c.id)[pi], tint: c.tint }))))
    return st.held && st.ghost ? [{ id: st.held, o: st.ghost, tint: plan.all[plan.byId.get(st.held).c].tint }] : []
  }, [plan, st, open])

  let projects = 0
  return (
    <div className={s.table} data-mode={plan.mode}>
      <SceneStore scenes={plan.scenes} className={s.store} />
      <Lid m={m} plan={plan} st={st} engine={engine} px={px} dock={dock} onSheet={setSheet} />
      <main ref={view} className={s.view} data-held={st.held ? '' : undefined}>
        <div ref={plane} className={s.plane}>
          <div className={s.wood} style={{ left: table.x - 60, top: table.y - 60, width: table.w + 120, height: table.h + 120 }} />
          {plan.phone &&
            open
              .filter((c) => c.id !== 'starter')
              .map((c) =>
                c.parts.map((p, i) => {
                  const o = plan.spots.get(c.id)[i]
                  return (
                    <svg key={`${c.id}-${i}`} className={s.tray} style={{ transform: `translate(${p.x + o.x}px, ${p.y + o.y}px)` }} aria-hidden="true" focusable="false">
                      <path d={p.d} />
                    </svg>
                  )
                }),
              )}
          {plan.all.map((c) => (
            <Panel
              key={c.id}
              c={c}
              off={st.done.get(c.id)}
              spots={plan.spots.get(c.id)}
              px={px}
              closed={st.closed}
              onRead={onRead}
              first={c.sec === 'skills' || (c.sec === 'projects' && !projects++)}
            />
          ))}
          <svg className={s.gaps} data-hint={hint || undefined} data-tray={plan.phone || undefined} data-over={(!plan.phone && gaps.length > 0) || undefined} aria-hidden="true" focusable="false">
            {gaps.map((g) => (
              <path key={g.id} d={plan.byId.get(g.id).d} data-gap={g.id} data-mine={g.id === st.held || undefined} transform={`translate(${g.o.x} ${g.o.y})`} style={{ '--tint': `var(--${g.tint})` }} />
            ))}
          </svg>
          {open.map((c) => (
            <Fragment key={c.id}>
              {c.id !== 'starter' && <Tag c={c} plan={plan} onFinish={() => engine.finish(c.id)} />}
              <Pieces c={c} plan={plan} engine={engine} px={px} onKey={onKey} />
            </Fragment>
          ))}
        </div>
      </main>
      <p className={s.unseen} aria-live="polite">
        {note}
      </p>
      <Leaflet sheet={sheet} onClose={() => setSheet(null)} />
    </div>
  )
}

// A paper slip by each cluster: what it is, and the way out for anyone who would rather read.
function Tag({ c, plan, onFinish }) {
  const slip = plan.slips.get(c.id)
  const style = { left: slip.mid ? (slip.x + slip.right) / 2 : plan.rtl ? slip.right : slip.x, top: slip.y, '--tint': `var(--${c.tint})` }
  return (
    <div className={s.tag} style={style} data-ui="" data-side={slip.mid ? 'mid' : plan.rtl ? 'right' : undefined}>
      <div className={s.slip}>
        <span className={s.tagName} dir="auto" style={{ maxWidth: plan.phone ? 168 : Math.max(120, slip.right - slip.x - 150) }}>
          {c.title}
        </span>
        <button type="button" onClick={onFinish} aria-label={`Finish this: ${c.title}`}>
          Finish this
        </button>
      </div>
    </div>
  )
}
