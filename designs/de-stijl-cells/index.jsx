import { useEffect, useMemo, useRef, useState } from 'react'
import { Jost, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew, Public_Sans } from 'next/font/google'
import { compose, place, SECTIONS, strokes } from './layout'
import { ems, model } from './model'
import { PARTS } from './parts'
import s from './cells.module.css'

// No stand-in faces: they would catch letters Jost lacks before the Noto faces get a chance.
const jost = Jost({ subsets: ['latin'], weight: 'variable', variable: '--jost', adjustFontFallback: false })
const reading = Public_Sans({ subsets: ['latin'], weight: 'variable', variable: '--public', adjustFontFallback: false })
const noto = Noto_Sans({ subsets: ['latin'], weight: 'variable', variable: '--noto', adjustFontFallback: false, preload: false })
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], weight: 'variable', variable: '--noto-arabic', adjustFontFallback: false, preload: false })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], weight: 'variable', variable: '--noto-hebrew', adjustFontFallback: false, preload: false })
const fonts = [jost, reading, noto, arabic, hebrew].map((f) => f.variable).join(' ')

const TONES = { about: 'field', experience: 'red', projects: 'blue', skills: 'yellow', education: 'rest', contact: 'field', void1: 'field', void2: 'field' }
const FORMATS = ['d', 't', 'p']

export default function DeStijlCells({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  // one resting composition each for desktop, tablet and phone; the stylesheet picks
  const plans = useMemo(() => FORMATS.map((f) => compose(f, m.weights, m.name, m.longName)), [m])
  const lines = useMemo(() => plans.map(strokes), [plans])

  const [open, setOpen] = useState(null)
  const [closed, setClosed] = useState(null) // the cell closed last: on a phone it shrinks on top of the others
  const [nudge, setNudge] = useState(null)
  const [live, setLive] = useState(false)
  const [moved, setMoved] = useState(false) // true once a cell was opened: the first paint is over
  const root = useRef(null)
  const openRef = useRef(null)
  openRef.current = open

  const toggle = (k) => {
    const next = openRef.current === k ? null : k
    setNudge(null)
    setMoved(true)
    setClosed(next ? null : k)
    setOpen(next)
    window.history.replaceState(window.history.state, '', next ? `#${next}` : window.location.pathname + window.location.search)
  }

  useEffect(() => {
    setLive(true)
    const read = () => {
      const k = window.location.hash.slice(1)
      if (!SECTIONS.includes(k) || !m.opens[k]) return
      setMoved(true)
      setOpen(k)
    }
    read()
    const key = (e) => {
      const k = openRef.current
      if (e.key !== 'Escape' || !k) return
      toggle(k)
      root.current?.querySelector(`[data-button="${k}"]`)?.focus()
    }
    window.addEventListener('hashchange', read)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('hashchange', read)
      window.removeEventListener('keydown', key)
    }
  }, [m])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = m.colors.field
    return () => {
      document.body.style.background = before
    }
  }, [m])

  const spots = useMemo(
    () => plans.map((c) => place(c, { open, nudge: open ? null : nudge, has: m.has, len: (k) => ems(m.labels[k]) })),
    [plans, open, nudge, m]
  )

  const cell = (k) => {
    const style = {}
    let gone = false // only on a phone, where a blank cell has no place in the strip
    FORMATS.forEach((f, i) => {
      const { x, y, w, h, edge } = spots[i][k]
      if (spots[i][k].gone) gone = true
      Object.assign(style, { [`--${f}x`]: x, [`--${f}y`]: y, [`--${f}w`]: w, [`--${f}h`]: h })
      ;['l', 'r', 't', 'b'].forEach((side, n) => (style[`--${f}${side}`] = edge[n] ? 1 : 0.5))
    })
    const blank = k.startsWith('void') || !m.has[k]
    const tone = !k.startsWith('void') && blank ? 'rest' : TONES[k]
    const props = {
      className: s.cell,
      'data-cell': k,
      'data-tone': tone,
      'data-state': open === k ? 'open' : open ? 'sliver' : 'rest',
      'data-closing': closed === k ? '' : undefined,
      'data-gone': gone ? '' : undefined,
      style: { ...style, '--tone': `var(--${tone})`, '--ink': `var(--on-${tone})` },
    }
    if (blank) return <div key={k} {...props} aria-hidden="true"><div className={s.fill} /></div>

    const isOpen = open === k
    const opens = m.opens[k]
    const label = <span className={s.label} style={{ '--n': Math.round(ems(m.labels[k]) * 108) / 100 }}>{m.labels[k]}</span>
    const Part = PARTS[k]
    const hover = opens && !open && {
      onPointerEnter: (e) => e.pointerType === 'mouse' && setNudge(k),
      onPointerLeave: () => setNudge(null),
    }
    return (
      <div key={k} {...props} {...hover}>
        <div className={s.fill} />
        {k === 'about' && (
          <div className={s.person}>
            <h1 className={s.name} dir="auto">{m.name}</h1>
            {m.line && <p className={s.line} dir="auto">{m.line}</p>}
          </div>
        )}
        {opens && (
          <h2 className={s.head}>
            {live ? (
              <button type="button" className={s.button} data-button={k} aria-expanded={isOpen} aria-controls={isOpen ? `cell-${k}` : undefined} onClick={() => toggle(k)}>
                {label}
                {isOpen && <span className={s.close}>Close</span>}
              </button>
            ) : (
              <a className={s.button} href={`#${k}`}>{label}</a>
            )}
          </h2>
        )}
        {isOpen && (
          <div className={s.panel} id={`cell-${k}`} role="region" aria-label={m.labels[k]} tabIndex={0}>
            <Part m={m} />
          </div>
        )}
      </div>
    )
  }

  const palette = {}
  for (const k in m.colors) Object.assign(palette, { [`--${k}`]: m.colors[k], [`--on-${k}`]: m.inks[k] })
  m.fit.forEach((w, i) => (palette[`--fit${i + 1}`] = w))

  return (
    <div ref={root} className={`${s.root} ${fonts}`} style={palette} dir={m.rtl ? 'rtl' : undefined}>
      <main className={s.main}>
        <div className={s.field} data-moved={moved ? '' : undefined} data-nudge={!open && nudge ? '' : undefined}>
          {[...SECTIONS, 'void1', 'void2'].map(cell)}
          {lines.map((set, i) => (
            <div key={FORMATS[i]} className={s.strokes} data-format={FORMATS[i]} aria-hidden="true">
              {set.map(([x0, y0, x1, y1], n) => (
                <i key={n} data-axis={x0 === x1 ? 'v' : 'h'} style={{ '--x': x0, '--y': y0, '--len': x0 === x1 ? y1 - y0 : x1 - x0, '--n': n }} />
              ))}
            </div>
          ))}
        </div>
        {/* until scripts run, the same parts as plain blocks below the picture */}
        {!live && (
          <div className={s.plain}>
            {SECTIONS.filter((k) => m.opens[k]).map((k) => {
              const Part = PARTS[k]
              return (
                <section key={k} id={k}>
                  <h2 className={s.plainHead}>{m.labels[k]}</h2>
                  <Part m={m} />
                </section>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
