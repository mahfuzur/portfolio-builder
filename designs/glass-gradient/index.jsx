import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { CONTENTS } from './Contents'
import Eye from './Eye'
import Forms from './Forms'
import { fonts } from './fonts'
import { drift, model, palette, readCut, writeCut } from './model'
import s from './glass.module.css'

const SHRINK = 0.04 // each sheet is this much smaller than the one in front
const TALLEST = 0.8 // of the screen's height

// The page is sent with its sheets lying flat, one under another, so it reads without scripts. This runs before the
// first paint and hangs them up; if the rest of the scripts never arrive to work the switches, it lays them flat again.
const HANG = `(function(r){r.removeAttribute('data-flat');setTimeout(function(){r.hasAttribute('data-live')||r.setAttribute('data-flat','')},9000)})(document.currentScript.parentNode)`

export default function GlassGradient({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const ids = useMemo(() => m.sheets.map((x) => x.id), [m])
  const [on, setOn] = useState(ids)
  const [box, setBox] = useState(null) // the measured stage, and how tall each sheet's content is
  const [ready, setReady] = useState(false)
  const [open, setOpen] = useState(false) // the drawer on a phone
  const [hint, setHint] = useState('')
  const [said, setSaid] = useState('')
  const [copied, setCopied] = useState('')
  const rootRef = useRef(null)
  const stageRef = useRef(null)
  const bodies = useRef({})
  const scrollers = useRef({})
  const eyes = useRef({})
  const copyTimer = useRef(0)

  const front = on[0]
  const title = (id) => m.sheets.find((x) => x.id === id)?.title
  // Contact cannot be switched off, and neither can the last sheet left
  const fixed = (id) => id === 'contact' || (on.length === 1 && on[0] === id)

  const cut = useCallback(
    (next) => {
      setOn(next)
      const { pathname, search } = window.location
      window.history.replaceState(window.history.state, '', pathname + search + writeCut(next, ids))
      const name = m.sheets.find((x) => x.id === next[0]).title
      setSaid(`${name} is in front. ${next.length} of ${ids.length} sheets on.`)
    },
    [ids, m]
  )
  const toggle = (id) => {
    if (on.includes(id)) {
      if (!fixed(id)) cut(on.filter((x) => x !== id))
    } else cut(ids.filter((x) => x === id || on.includes(x)))
  }
  const solo = (id) => {
    cut(ids.filter((x) => x === id || x === 'contact'))
    setOpen(false)
  }
  // lifts away whatever lies in front of a sheet
  const bring = (id) => id !== front && cut(ids.filter((x) => x === id || (on.includes(x) && ids.indexOf(x) > ids.indexOf(id))))
  // the eye on the front sheet itself: the keyboard then moves on to the next sheet
  const putAway = (id) => {
    const next = on.find((x) => x !== id)
    toggle(id)
    requestAnimationFrame(() => (eyes.current[next] || scrollers.current[next])?.focus({ preventScroll: true }))
  }

  useLayoutEffect(() => {
    const root = rootRef.current
    const hang = () => root.removeAttribute('data-flat')
    const lay = () => root.setAttribute('data-flat', '')
    root.setAttribute('data-live', '')
    hang()
    // on paper the sheets that are on follow one another
    window.addEventListener('beforeprint', lay)
    window.addEventListener('afterprint', hang)
    return () => {
      window.removeEventListener('beforeprint', lay)
      window.removeEventListener('afterprint', hang)
    }
  }, [])

  // the address says which sheets are on, so a cut can be shared
  useEffect(() => {
    const read = () => setOn(readCut(window.location.hash, ids))
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [ids])

  useLayoutEffect(() => {
    const measure = () => {
      const stage = stageRef.current
      if (!stage) return
      const css = getComputedStyle(stage)
      const next = {
        w: stage.clientWidth,
        h: stage.clientHeight,
        screen: rootRef.current.clientHeight,
        step: parseFloat(css.getPropertyValue('--step')) || 28,
        up: css.getPropertyValue('--up').trim() === '1',
        tall: Object.fromEntries(ids.map((id) => [id, bodies.current[id]?.offsetHeight || 0])),
      }
      setBox((b) => (JSON.stringify(b) === JSON.stringify(next) ? b : next))
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(stageRef.current)
    ids.forEach((id) => bodies.current[id] && watch.observe(bodies.current[id]))
    // sheets ease from place to place, but not into their first one
    const t = setTimeout(() => setReady(true), 60)
    return () => {
      watch.disconnect()
      clearTimeout(t)
    }
  }, [ids])

  // a sheet with more text below its lower edge fades out there
  const fade = useCallback((el) => {
    if (el) el.dataset.more = String(el.scrollHeight - el.clientHeight - el.scrollTop > 6)
  }, [])
  useEffect(() => {
    const all = () => ids.forEach((id) => fade(scrollers.current[id]))
    all()
    const t = setTimeout(all, 900) // once the heights have eased
    return () => clearTimeout(t)
  }, [box, on, ids, fade])

  useEffect(() => {
    const before = document.body.style.background
    const lilac = getComputedStyle(rootRef.current).getPropertyValue('--lilac')
    const paint = () => (document.body.style.background = lilac)
    const bare = () => (document.body.style.background = 'none')
    paint()
    window.addEventListener('beforeprint', bare)
    window.addEventListener('afterprint', paint)
    return () => {
      window.removeEventListener('beforeprint', bare)
      window.removeEventListener('afterprint', paint)
      document.body.style.background = before
      clearTimeout(copyTimer.current)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const copy = async () => {
    let ok = true
    try {
      await navigator.clipboard.writeText(window.location.href)
    } catch {
      ok = false
    }
    setCopied(ok ? 'Link copied' : 'Copy the address')
    clearTimeout(copyTimer.current)
    copyTimer.current = setTimeout(() => setCopied(''), 2400)
  }

  // where each sheet hangs
  const n = on.length
  const tallest = box ? Math.min(box.screen * TALLEST, box.h - box.step * (n - 1)) : 0
  const height = (id) => Math.min(box.tall[id], tallest)
  const place = (id) => {
    const i = ids.indexOf(id)
    const depth = ids.slice(0, i).filter((x) => on.includes(x)).length
    const vars = { '--i': i, '--late': ids.length - 1 - i, '--depth': depth, '--scale': 1 - SHRINK * depth, zIndex: ids.length - i }
    if (!box) return vars
    // a sheet behind is never taller than the one in front, so its edges always show as steps
    const H = height(front)
    const h = id === front || !on.includes(id) ? height(id) : Math.min(height(id), H)
    const top = (box.h - H - box.step * (n - 1)) / 2
    vars['--cap'] = 'none'
    vars['--h'] = `${h}px`
    vars['--x'] = `${box.up ? 0 : depth * box.step}px`
    vars['--y'] = `${box.up ? top + (n - 1 - depth) * box.step : top + depth * box.step + (H - h)}px`
    return vars
  }

  const amount = drift(settings)
  const style = { ...palette(settings), '--drift': amount, '--count': ids.length, '--size': m.size, '--size-phone': m.sizePhone }
  const whole = n === ids.length

  return (
    <div ref={rootRef} className={`${s.root} ${fonts}`} style={style} dir={m.rtl ? 'rtl' : 'ltr'} data-still={amount === 0 || undefined} data-flat="" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: HANG }} />
      <Forms />

      <nav className={s.layers} aria-label="Layers" data-open={open} data-cut={!whole}>
        <button type="button" className={s.handle} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <span className={s.layersTitle}>Layers</span>
          <span className={s.count}>
            {n} of {ids.length} on
          </span>
        </button>
        <p className={s.panelHead} aria-hidden="true">
          <span className={s.layersTitle}>Layers</span>
          <span className={s.count}>
            {n} of {ids.length} on
          </span>
        </p>
        <ul className={s.list}>
          {m.sheets.map(({ id, title }) => {
            const lit = on.includes(id)
            return (
              <li key={id} data-on={lit} data-front={id === front} onPointerEnter={(e) => e.pointerType === 'mouse' && setHint(id)} onPointerLeave={() => setHint('')}>
                <button type="button" className={s.solo} aria-label={`${title}: show only this sheet`} aria-current={id === front || undefined} onClick={() => solo(id)}>
                  {title}
                </button>
                <button
                  type="button"
                  role="switch"
                  className={s.switch}
                  aria-checked={lit}
                  aria-label={`Show ${title}`}
                  aria-disabled={fixed(id) || undefined}
                  title={fixed(id) ? 'This sheet stays on' : undefined}
                  onClick={() => toggle(id)}
                >
                  <Eye />
                </button>
              </li>
            )
          })}
        </ul>
        <div className={s.foot}>
          <button type="button" className={s.button} aria-disabled={whole || undefined} onClick={() => !whole && cut(ids)}>
            Show all
          </button>
          <button type="button" className={`${s.button} ${s.copy}`} onClick={copy}>
            {copied || 'Copy link'}
          </button>
        </div>
      </nav>

      <main ref={stageRef} className={s.stage} data-ready={ready} onClick={() => open && setOpen(false)}>
        {m.sheets.map((sheet) => {
          const { id } = sheet
          const Content = CONTENTS[id]
          const isFront = id === front
          const lit = on.includes(id)
          const scrolls = box && isFront && box.tall[id] > tallest + 1
          return (
            <section
              key={id}
              className={s.sheet}
              style={place(id)}
              aria-labelledby={`gg-${id}`}
              data-id={id}
              data-state={isFront ? 'front' : lit ? 'behind' : 'off'}
              data-hint={(hint === id && !isFront) || undefined}
              onClick={(e) => {
                if (!isFront && lit) {
                  e.stopPropagation()
                  if (!open) bring(id)
                }
              }}
              onFocus={() => !isFront && bring(id)}
            >
              <span className={s.edge} aria-hidden="true">
                {sheet.title}
              </span>
              <div ref={(el) => void (scrollers.current[id] = el)} className={s.scroll} tabIndex={scrolls ? 0 : -1} onScroll={(e) => fade(e.currentTarget)}>
                <div ref={(el) => void (bodies.current[id] = el)} className={s.body}>
                  <header className={s.head} data-bare={(id === 'about' && !sheet.kicker.length) || undefined}>
                    {id === 'about' ? (
                      sheet.kicker.length > 0 && (
                        <p className={s.kicker}>
                          {sheet.kicker.map((k, i) => (
                            <span key={i}>{k}</span>
                          ))}
                        </p>
                      )
                    ) : (
                      <h2 id={`gg-${id}`}>{sheet.title}</h2>
                    )}
                    {id !== 'contact' && ids.length > 1 && (
                      <button
                        ref={(el) => void (eyes.current[id] = el)}
                        type="button"
                        className={s.away}
                        tabIndex={isFront ? 0 : -1}
                        aria-disabled={fixed(id) || undefined}
                        aria-label={`Lift ${sheet.title} away`}
                        onClick={() => isFront && !fixed(id) && putAway(id)}
                      >
                        <Eye />
                      </button>
                    )}
                  </header>
                  <Content sheet={sheet} name={m.name} tab={isFront ? undefined : -1} />
                </div>
              </div>
            </section>
          )
        })}
      </main>

      <p className={s.sr} role="status">
        {said}
      </p>
    </div>
  )
}
