import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { place } from '../../lib/format'
import { catalogue, columns, firstSentence, isRtl, rows } from './catalogue'
import { CardFace, Typed } from './Card'
import { Box, Front } from './Drawer'
import { fonts } from './fonts'
import s from './card-catalogue.module.css'

const RUN = 350 // a drawer's travel, at one steady rate
const STEP = 1000 / 12 // twelve cards a second
const LIFT = 300
const HEX = /^#[0-9a-f]{3,8}$/i
const COLORS = ['oak', 'shadow', 'brass', 'stock', 'ink', 'red', 'wall']

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// The plate's lettering is sized from the name itself: one line if that stays large, two if not. In % of the plate.
function engraving(name) {
  const size = (t) => Array.from(t).reduce((n, ch) => n + (/[\u1100-\ud7af\uf900-\ufaff]/.test(ch) ? 1 : 0.5), 0)
  const one = 84 / size(name)
  const longest = Math.max(...name.split(/\s+/).map(size))
  const two = Math.min(84 / (size(name) * 0.66), 84 / longest)
  return Math.min(13, one > 6.6 ? one : Math.max(one, two))
}

export default function CardCatalogue({ resume, settings }) {
  const { basics } = resume
  const { drawers, where } = useMemo(() => catalogue(resume, settings), [resume, settings])
  const sentence = useMemo(() => firstSentence(resume), [resume])
  const under = [basics.label, place(basics.location)].filter(Boolean)

  const [live, setLive] = useState(false)
  const [ajar, setAjar] = useState(false)
  const [open, setOpen] = useState(null) // which drawer is out
  const [active, setActive] = useState(0) // which of its cards stands clear
  const [lifted, setLifted] = useState(false) // whether that card is out of the drawer
  const [aside, setAside] = useState(false) // whether the drawer stands to one side, to leave room for a lifted card
  const [said, setSaid] = useState('')

  const root = useRef(null)
  const buttons = useRef([])
  const slots = useRef([])
  const panel = useRef(null)
  const mover = useRef(null)
  const box = useRef(null)
  const card = useRef(null)
  const job = useRef(0) // the newest thing asked for; older ones stop when they see it change
  const now = useRef({})
  now.current = { open, active, lifted }

  useEffect(() => {
    setLive(true)
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--wall')
    return () => {
      document.body.style.background = before
      job.current++
    }
  }, [])

  // The one thing that moves unasked: the first drawer runs out a hand's width and stops.
  const invite = settings?.ajar !== false && drawers.length > 0
  useEffect(() => {
    if (!invite) return
    const t = setTimeout(() => now.current.open === null && setAjar(true), still() ? 0 : 700)
    return () => clearTimeout(t)
  }, [invite])

  // ---- the machinery ----

  const slide = useCallback(async (way, from) => {
    const m = mover.current
    const b = box.current
    if (!m || !b || still()) return
    ;[m, b].forEach((el) => el.getAnimations().forEach((a) => a.cancel()))
    m.parentElement.getAnimations().forEach((a) => a.finish())
    const a = buttons.current[from]?.getBoundingClientRect()
    const z = m.getBoundingClientRect()
    if (!a || !z.width) return
    const view = getComputedStyle(b).getPropertyValue('--view').trim() || '36deg'
    const home = `translate(${a.left + a.width / 2 - z.left - z.width / 2}px, ${a.top + a.height / 2 - z.top - z.height / 2}px) scale(${a.width / z.width})`
    const time = { duration: RUN, easing: 'linear', fill: 'both', direction: way === 'out' ? 'normal' : 'reverse' }
    const run = [
      m.animate([{ transform: home }, { transform: 'translate(0,0) scale(1)' }], time),
      b.animate([{ transform: 'rotateX(0deg)' }, { transform: `rotateX(-${view})` }], time),
    ]
    await Promise.all(run.map((r) => r.finished)).catch(() => {})
    if (way === 'out') {
      run.forEach((r) => r.cancel())
      // dead against the catch, and three pixels back
      await m.animate([{ transform: 'none' }, { transform: 'translateY(-3px)' }, { transform: 'none' }], { duration: 110, easing: 'linear' }).finished.catch(() => {})
    }
  }, [])

  const rise = (el) => {
    const slot = slots.current[now.current.active]
    if (!el || !slot || still()) return null
    const a = slot.getBoundingClientRect()
    const z = el.getBoundingClientRect()
    if (!a.width || !z.width) return null
    const k = a.width / z.width
    const x = a.left + a.width / 2 - z.left - z.width / 2
    const y = a.top - z.top
    return el.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(${k})`, clipPath: 'inset(-30px -30px 62% -30px)' },
        { transform: `translate(${x}px, ${y - 90}px) scale(${k})`, clipPath: 'inset(-30px -30px 0% -30px)', offset: 0.45 },
        { transform: 'translate(0,0) scale(1)', clipPath: 'inset(-30px -30px -60px -30px)' },
      ],
      { duration: LIFT, easing: 'linear' }
    )
  }

  // each card that is taken out rises from its own place in the row
  useEffect(() => {
    if (!lifted) return
    const el = card.current
    const a = rise(el)
    if (el) {
      // a finger scrolls a card that is longer than the screen, and flicks through the ones that are not
      el.style.touchAction = el.scrollHeight > el.clientHeight + 2 ? 'pan-y' : 'none'
      el.focus({ preventScroll: true })
    }
    return () => a?.cancel()
  }, [lifted, active, open])

  const putBack = useCallback(async () => {
    if (!now.current.lifted) return
    const a = rise(card.current)
    if (a) {
      a.reverse()
      a.updatePlaybackRate(-1.6)
      await a.finished.catch(() => {})
    }
    flushSync(() => setLifted(false))
  }, [])

  const riffle = useCallback(async (to, my) => {
    let at = now.current.active
    while (at !== to && job.current === my) {
      at = still() ? to : at + Math.sign(to - at)
      setActive(at)
      if (!still()) await wait(STEP)
    }
  }, [])

  const shut = useCallback(
    async (focus = true) => {
      const d = now.current.open
      if (d === null) return
      const my = ++job.current
      await putBack()
      if (job.current !== my) return
      await slide('in', d)
      flushSync(() => setOpen(null))
      if (focus) {
        buttons.current[d]?.focus({ preventScroll: true })
        setSaid(`${drawers[d].title} drawer shut`)
      }
    },
    [drawers, putBack, slide]
  )

  // Runs a drawer out and, when following a tracing, thumbs forward to one card and takes it out.
  const pull = useCallback(
    async (d, to = 0, take = false) => {
      if (now.current.open !== d) {
        await shut(false)
        const my = ++job.current
        flushSync(() => {
          setAjar(false)
          setOpen(d)
          setActive(0)
          setLifted(false)
          setAside(false)
        })
        const n = drawers[d].cards.length
        setSaid(`${drawers[d].title}, ${drawers[d].note}: drawer open, ${n} ${n === 1 ? 'card' : 'cards'}`)
        if (!take) slots.current[0]?.focus({ preventScroll: true })
        await slide('out', d)
        if (job.current !== my) return
      } else await putBack()
      const my = ++job.current
      if (take) await wait(still() ? 0 : 120)
      await riffle(to, my)
      if (job.current !== my) return
      if (take) {
        if (!still()) await wait(120)
        if (job.current !== my) return
        setLifted(true)
        setAside(true)
      }
    },
    [drawers, putBack, riffle, shut, slide]
  )

  const follow = (id) => {
    const at = where.get(id)
    if (at) pull(at.d, at.c, true)
  }

  // one card on, or one back. With a card out, the next one is taken out in its place.
  const step = useCallback(
    (by) => {
      const { open: d, active: i, lifted: out } = now.current
      if (d === null) return
      const to = Math.min(drawers[d].cards.length - 1, Math.max(0, i + by))
      if (to === i) return
      job.current++
      setActive(to)
      if (!out) slots.current[to]?.focus({ preventScroll: true })
    },
    [drawers]
  )

  const take = (i) => {
    job.current++
    setActive(i)
    setLifted(true)
    setAside(true)
  }
  const hover = (i) => {
    if (now.current.lifted || i === now.current.active) return
    job.current++
    setActive(i)
  }
  const back = async () => {
    await putBack()
    setAside(false)
    slots.current[now.current.active]?.focus({ preventScroll: true })
  }

  // further back in the drawer is further up the screen
  const onKeys = (e) => {
    const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5, Home: -1e4, End: 1e4 }[e.key]
    if (!by || e.altKey || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    step(by)
  }

  // Escape puts a lifted card back, and with none out shuts the drawer
  useEffect(() => {
    if (open === null) return
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      if (now.current.lifted) back()
      else shut()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, shut])

  // The wheel and a vertical flick both thumb through the cards. A long card scrolls first.
  useEffect(() => {
    const el = panel.current
    if (open === null || !el) return
    const long = (t) => {
      const c = t.closest?.('[data-lifted]')
      return c && c.scrollHeight > c.clientHeight + 2
    }
    let sum = 0
    let last = 0
    const onWheel = (e) => {
      if (long(e.target) || e.ctrlKey) return
      e.preventDefault()
      const t = performance.now()
      if (t - last > 250) sum = 0
      sum += e.deltaY
      if (Math.abs(sum) > 36 && t - last > STEP) {
        step(Math.sign(sum))
        sum = 0
      }
      last = t
    }
    let from = null
    const down = (e) => {
      from = e.pointerType !== 'mouse' && !long(e.target) ? e.clientY : null
    }
    const up = (e) => {
      if (from === null) return
      const by = from - e.clientY
      from = null
      if (Math.abs(by) > 28) step(Math.sign(by))
    }
    const drop = () => {
      from = null
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', drop)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', drop)
    }
  }, [open, step])

  // a click on the cabinet round the open drawer shuts it
  const onRoot = (e) => {
    // (a button that its own click has already taken away is not the cabinet)
    if (open !== null && e.target.isConnected && !e.target.closest('[data-panel] [data-hit], [data-drawer]')) shut(false)
  }

  // ---- drawing ----

  const style = { '--name': engraving(basics.name) }
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) style[`--${k}`] = settings.colors[k]
  const n = drawers.length
  const wide = columns(n)
  const mid = n <= 2 ? n : n === 4 || n <= 6 ? 2 : 3
  const spans = [rows(n, wide), rows(n, mid), rows(n, 2)]
  const lines = (c) => Math.ceil(n / Math.min(n, c))

  const out = open === null ? null : drawers[open]
  const shown = out?.cards[active]

  const cell = (d, i) => {
    const text = `${d.title}, ${d.note}`
    const inside = (
      <span className={s.unit}>
        <span className={s.cavity} />
        {i === 0 && invite && open !== i ? (
          <span className={s.ajar} data-ajar={ajar || undefined} aria-hidden="true">
            <Box drawer={d} seed={i} cards={d.cards.slice(0, 4)} />
          </span>
        ) : (
          open !== i && <Front drawer={d} seed={i} />
        )}
      </span>
    )
    const props = { className: s.drawer, 'data-drawer': true, 'aria-label': text }
    // before scripts run, and if they never do, a drawer is a link to its cards further down
    if (!live) return <a {...props} href={`#drawer-${d.id}`}>{inside}</a>
    return (
      <button
        {...props}
        type="button"
        ref={(el) => {
          buttons.current[i] = el
        }}
        aria-expanded={open === i}
        aria-controls={open === i ? `drawer-${d.id}` : undefined}
        tabIndex={open !== null && open !== i ? -1 : undefined}
        onClick={() => (open === i ? shut() : pull(i))}
      >
        {inside}
      </button>
    )
  }

  return (
    <div ref={root} className={`${s.root} ${fonts}`} style={style} data-open={open !== null || undefined} data-aside={aside || undefined} onClick={onRoot}>
      <main className={s.cabinet} data-small={n < 3 || undefined} style={{ '--cols': wide, '--rows': lines(wide), '--cols-t': Math.max(1, mid), '--rows-t': lines(mid || 1) }}>
        <header className={s.cornice}>
          <span className={s.crown} />
          <div className={s.frieze} data-card={sentence ? '' : undefined}>
            <div className={s.plate} dir={isRtl(basics.name) ? 'rtl' : 'ltr'}>
              <h1>{basics.name}</h1>
              {under.length > 0 && (
                <p>
                  {under.map((t, i) => (
                    <span key={i}>{t}</span>
                  ))}
                </p>
              )}
            </div>
            {sentence && (
              <div className={s.propped} dir={isRtl(sentence) ? 'rtl' : 'ltr'}>
                <p>
                  <Typed>{sentence}</Typed>
                </p>
              </div>
            )}
          </div>
          <span className={s.ledge} />
        </header>

        {n > 0 && (
          <ul className={s.field} role="list" aria-label="Drawers">
            {drawers.map((d, i) => (
              <li key={d.id} style={{ '--d': spans[0][i], '--t': spans[1][i], '--p': spans[2][i] }}>
                <h2>{cell(d, i)}</h2>
                {open === i && (
                  <div ref={panel} id={`drawer-${d.id}`} className={s.panel} data-panel role="group" aria-label={`${d.title}, ${d.note}`}>
                    <div className={s.stage}>
                      <div className={s.unit} ref={mover} data-hit>
                        <div className={s.scene}>
                          <Box drawer={d} seed={i} active={active} lifted={lifted} slots={slots} boxRef={box} onPick={take} onHover={hover} onKeyDown={onKeys} />
                          <button type="button" className={s.pullHit} aria-label={`Shut the ${d.title} drawer`} onClick={() => shut()} />
                        </div>
                      </div>
                    </div>
                    {lifted && shown && (
                      <article key={shown.id} ref={card} className={s.lifted} data-lifted data-hit tabIndex={-1} aria-labelledby="lifted-heading" onKeyDown={onKeys}>
                        <CardFace card={shown} go={follow} person={basics.name} headingId="lifted-heading">
                          <button type="button" className={s.putBack} onClick={back}>
                            Put back
                          </button>
                        </CardFace>
                      </article>
                    )}
                    <div className={s.bar} data-hit>
                      <button type="button" aria-label="Card in front" disabled={active === 0} onClick={() => step(-1)}>
                        <Arrow />
                      </button>
                      <span>
                        {active + 1} of {d.cards.length}
                      </span>
                      <button type="button" aria-label="Card behind" disabled={active === d.cards.length - 1} onClick={() => step(1)}>
                        <Arrow on />
                      </button>
                      <button type="button" className={s.shutBtn} onClick={() => shut()}>
                        Shut drawer
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className={s.plinth} />
      </main>
      <div className={s.scrim} />

      {!live && (
        <div className={s.plain}>
          {drawers.map((d) => (
            <section key={d.id} id={`drawer-${d.id}`}>
              <h2>
                {d.title} <span>{d.note}</span>
              </h2>
              <ul role="list">
                {d.cards.map((c) => (
                  <li key={c.id} id={`card-${c.id}`}>
                    <CardFace card={c} person={basics.name} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      <p className={s.sr} role="status">
        {said}
      </p>
    </div>
  )
}

const Arrow = ({ on }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    <path d={on ? 'M12 20V5M5.5 11.5 12 5l6.5 6.5' : 'M12 4v15M5.5 12.5 12 19l6.5-6.5'} fill="none" stroke="currentColor" strokeWidth="1.8" />
  </svg>
)
