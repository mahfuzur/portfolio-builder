import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { model } from './model'
import { SHARED } from './scenes'
import { fonts } from './fonts'
import { byPen } from './lettering'
import { useTable } from './useTable'
import Print from './Print'
import { Clip, Envelope, Pencil, Ring, Tape } from './Props'
import s from './table.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['table', 'floor', 'border', 'ink', 'teal', 'orange']
const STEPS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

export default function InstantPhotos({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const { t } = m
  const root = useRef(null)
  const hand = useTable({ prints: m.prints, seed: m.seed, start: settings?.start === 'tidy' ? 'tidy' : 'scatter', deal: settings?.deal !== false })
  const { mode, open, picked } = hand
  const live = mode === 'table'
  const [touch, setTouch] = useState(false)

  useEffect(() => {
    setTouch(window.matchMedia('(pointer: coarse)').matches)
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--floor')
    return () => {
      document.body.style.background = before
    }
  }, [])

  const words = { tidy: `${t.tidy}: ${m.prints.length}`, scatter: `${t.scatter}: ${m.prints.length}` }
  useEffect(() => {
    if (mode === 'still') return
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input,textarea,select,[contenteditable]')) return
      if (e.key === 't' || e.key === 'T') hand.toggle(words)
      else if (e.key === 'Escape') hand.putBack()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const onKey = (e, id) => {
    const by = STEPS[e.key]
    if (!by || e.metaKey || e.ctrlKey || e.altKey) return
    e.preventDefault()
    if (open === id) e.currentTarget.closest('article').querySelector('[data-story]').scrollBy({ top: by[1] * 60 })
    else if (!open) hand.nudge(id, ...by)
  }

  const colors = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k])) colors[`--${k}`] = settings.colors[k]

  return (
    <div ref={root} className={`${s.root} ${fonts}`} data-mode={mode} data-reading={open ? '' : undefined} style={colors} dir={m.rtl ? 'rtl' : undefined}>
      <svg width="0" height="0" className={s.shared} aria-hidden="true" focusable="false">
        <defs dangerouslySetInnerHTML={{ __html: SHARED }} />
      </svg>
      <main ref={hand.refs.table} className={s.table} {...hand.pointer}>
        <div className={s.top} aria-hidden="true">
          <Ring seed={m.seed} className={s.ring} />
        </div>
        {m.sections.map((sec) => (
          <section key={sec.key} className={s.section} data-section={sec.key}>
            <h2 dir="auto" className={byPen(sec.title) ? s.heading : `${s.heading} ${s.round}`}>{sec.title}</h2>
            {sec.key === 'skills' ? (
              <ul className={s.shelf} ref={hand.refs.shelf}>
                {m.tapes.map((tape, i) => (
                  <Tape key={tape.id} tape={tape} i={i} live={live} t={t} />
                ))}
              </ul>
            ) : sec.key === 'contact' ? (
              <Envelope keep={hand.refs.envelope} links={m.links} name={m.name} place={m.place} seed={m.seed} />
            ) : (
              <div className={sec.prints.every((p) => p.bare) ? `${s.row} ${s.many}` : s.row}>
                {sec.prints.map((p) => (
                  <Fragment key={p.id}>
                    <Print p={p} t={t} live={live} open={open === p.id} picked={picked === p.id} keep={hand.keep(p.id)} onTurn={hand.turnOver} onFocus={hand.raise} onKey={onKey} onBack={hand.putBack} />
                    {p.clip && <Clip keep={hand.keepClip(p.id)} />}
                  </Fragment>
                ))}
              </div>
            )}
          </section>
        ))}
        {live && (
          <div ref={hand.refs.hint} className={s.hint} aria-hidden="true">
            <Pencil className={s.pencil} />
            <p dir="auto">{touch ? t.hintTouch : t.hint}</p>
          </div>
        )}
        {live && (
          <p ref={hand.refs.count} dir="auto" className={s.count} hidden={!hand.pack}>
            {hand.pack} {t.more}
          </p>
        )}
        {live && <div className={s.dim} aria-hidden="true" />}
      </main>
      <div ref={hand.refs.controls} className={s.controls} data-controls hidden={mode === 'still'}>
        <button type="button" dir="auto" onClick={() => hand.toggle(words)}>
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            {live ? <path d="M3 4h7v7H3zM14 4h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" /> : <path d="M3.500 6.500l6.800-2.200 2.100 6.700-6.700 2.200zM14.500 3.500l6.500 2.800-2.700 6.500-6.500-2.800zM9.500 14l7 1.200-1.200 6.900-6.900-1.200z" />}
          </svg>
          {live ? t.tidy : t.scatter}
          <kbd>T</kbd>
        </button>
      </div>
      <p className={s.unseen} aria-live="polite">
        {hand.said}
      </p>
    </div>
  )
}
