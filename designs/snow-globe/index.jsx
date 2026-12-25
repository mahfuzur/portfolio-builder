import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { model } from './model'
import { buildScene } from './scenes'
import { project, svg } from './solids'
import { createGlobe } from './snow'
import { Base, Glass, Mark } from './Parts'
import { Words } from './Tag'
import { fonts } from './fonts'
import s from './snow-globe.module.css'

const useEarly = typeof window === 'undefined' ? useEffect : useLayoutEffect
const first = (stop) => stop.entries[0]?.n ?? -1

export default function SnowGlobe({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  // the opening miniature as a drawing, for the moment before the script runs and for when it never does
  const picture = useMemo(() => svg(project(buildScene(m.stops[0], first(m.stops[0]), 1, m.colors, m.rtl), 0, 200, m.colors)), [m])
  const [at, setAt] = useState(0)
  const [open, setOpen] = useState(() => first(m.stops[0]))
  const [live, setLive] = useState(false)
  const [state, setState] = useState('fresh')
  const [list, setList] = useState(false)
  const [more, setMore] = useState(false) // is there text below the edge of the tag?

  const root = useRef(null)
  const globe = useRef(null)
  const glass = useRef(null)
  const canvas = useRef(null)
  const shadow = useRef(null)
  const string = useRef(null)
  const knot = useRef(null)
  const tag = useRef(null)
  const words = useRef(null)
  const engine = useRef(null)
  const ends = useRef(null)
  const pointer = useRef(null)
  const keyed = useRef(false)
  const listHead = useRef(null)
  const listLink = useRef(null)

  const stop = m.stops[at]
  const count = m.stops.length
  const where = useRef(0)

  const show = useCallback((i) => {
    if (where.current === i) return
    where.current = i
    setAt(i)
    setOpen(first(m.stops[i]))
    if (words.current) words.current.scrollTop = 0
  }, [m])
  // to a stop at once: the words change straight away, and the snow covers the change in the glass
  const go = useCallback((i) => {
    const next = (i + count) % count
    show(next)
    engine.current?.go(next)
  }, [count, show])
  const pick = (n) => {
    setOpen(n)
    engine.current?.light(n)
  }

  // the string between the ring on the base and the hole in the tag
  const tie = useCallback((lift = 0, lean = 0) => {
    const e = ends.current
    if (!e || !string.current) return
    const x0 = e.x0 + lean, y0 = e.y0 - lift
    const far = Math.hypot(e.x1 - x0, e.y1 - y0)
    const sag = Math.max(6, far * 0.2 - lift * 0.3)
    const mx = (x0 + e.x1) / 2, my = Math.max(y0, e.y1) * 0.6 + Math.min(y0, e.y1) * 0.4 + sag
    string.current.setAttribute('d', `M${x0} ${y0}Q${mx} ${my} ${e.x1} ${e.y1}M${x0} ${y0}Q${mx + 5} ${my + 9} ${e.x1} ${e.y1}`)
  }, [])

  useEarly(() => {
    const e = createGlobe(canvas.current, m, {
      onSwap: show,
      onState: setState,
      onMove: (p, energy) => {
        const r = e?.r || 0
        const lift = p.lift * r * 0.075
        globe.current.style.transform = `translate(${((p.jx || 0) * r * 0.009).toFixed(2)}px, ${(-lift).toFixed(2)}px) rotate(${(p.tilt * 7 + (p.jr || 0) * 0.7).toFixed(3)}deg)`
        shadow.current.style.transform = `scale(${(1 - p.lift * 0.07).toFixed(3)}, ${(1 - p.lift * 0.16).toFixed(3)})`
        shadow.current.style.opacity = (1 - Math.min(0.5, Math.max(0, p.lift * 0.35))).toFixed(3)
        tie(lift - p.tilt * r * 0.14, energy ? (p.jx || 0) * 2 : 0)
      },
    })
    if (!e) return
    engine.current = e
    where.current = 0
    setAt(0)
    setOpen(first(m.stops[0]))
    setState('fresh')
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
    const calm = () => e.still(quiet.matches)
    const measure = () => {
      const box = root.current.getBoundingClientRect()
      const spot = (el) => {
        // the globe may be in the air while this is read, so its own movement is left out
        let x = 0, y = 0
        for (let n = el; n && n !== root.current; n = n.offsetParent) {
          x += n.offsetLeft
          y += n.offsetTop
        }
        return [x + el.offsetWidth / 2, y + el.offsetHeight / 2]
      }
      const [x0, y0] = spot(knot.current)
      const hole = tag.current.querySelector('[data-hole]').getBoundingClientRect()
      ends.current = { x0, y0, x1: hole.left - box.left + hole.width / 2, y1: hole.top - box.top + hole.height / 2 + root.current.scrollTop }
      const r = glass.current.offsetWidth / 2
      if (r && Math.abs((e.r || 0) - r) > 0.4) {
        e.r = r
        e.resize(r)
      } else tie()
    }
    const watch = new ResizeObserver(measure)
    watch.observe(glass.current)
    watch.observe(tag.current)
    watch.observe(root.current)
    calm()
    measure()
    quiet.addEventListener('change', calm)
    let seen = true
    const rouse = () => e.awake(seen && !document.hidden)
    const view = new IntersectionObserver(([x]) => {
      seen = x.isIntersecting
      rouse()
    })
    view.observe(glass.current)
    document.addEventListener('visibilitychange', rouse)
    const drop = () => {
      pointer.current = null
      keyed.current = false
      e.letGo()
    }
    window.addEventListener('blur', drop)
    setLive(true)
    if (window.location.hash === '#everything') setList(true)
    return () => {
      watch.disconnect()
      view.disconnect()
      quiet.removeEventListener('change', calm)
      document.removeEventListener('visibilitychange', rouse)
      window.removeEventListener('blur', drop)
      e.destroy()
      engine.current = null
    }
  }, [m, show, tie])

  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = m.vars['--wall']
    return () => {
      document.body.style.background = was
    }
  }, [m])

  // does the tag scroll?
  const edge = useCallback(() => {
    const w = words.current
    if (w) setMore(w.scrollHeight - w.clientHeight - w.scrollTop > 6)
  }, [])
  useEffect(() => {
    edge()
    const watch = new ResizeObserver(edge)
    watch.observe(words.current)
    return () => watch.disconnect()
  }, [edge, at, open])

  // the arrow keys work anywhere on the page
  useEffect(() => {
    const key = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (list) {
        if (e.key === 'Escape') {
          if (window.location.hash === '#everything') window.location.hash = 'globe'
          setList(false)
        }
        return
      }
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
      if (!step || count < 2) return
      e.preventDefault()
      if (!e.repeat) go(where.current + (m.rtl ? -step : step))
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [list, go, count, m])
  // the focus goes into the list, and back to its link once the page behind it can be used again
  const opened = useRef(false)
  useEffect(() => {
    if (list) listHead.current?.focus()
    else if (opened.current) listLink.current?.focus()
    opened.current = list
  }, [list])

  // ---------------------------------------------------------------- holding the glass
  const next = () => (where.current + 1) % count
  const lean = (e) => {
    const b = glass.current.getBoundingClientRect()
    return [(e.clientX - b.left) / b.width * 2 - 1, (e.clientY - b.top) / b.height * 2 - 1]
  }
  const hand = {
    onPointerDown: (e) => {
      if (e.button || pointer.current !== null) return
      pointer.current = e.pointerId
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {}
      engine.current?.move(...lean(e))
      engine.current?.press(next())
    },
    onPointerMove: (e) => {
      if (pointer.current === e.pointerId) engine.current?.move(...lean(e))
      else if (e.pointerType === 'mouse') engine.current?.hover(lean(e)[0])
    },
    onPointerLeave: () => engine.current?.hover(0),
    onPointerUp: (e) => release(e),
    onPointerCancel: (e) => release(e),
    onLostPointerCapture: (e) => release(e),
    onContextMenu: (e) => e.preventDefault(),
    onKeyDown: (e) => {
      if (e.key !== ' ' && e.key !== 'Enter') return
      e.preventDefault()
      if (e.repeat || keyed.current) return
      keyed.current = performance.now()
      engine.current?.press(next())
    },
    onKeyUp: (e) => {
      if ((e.key !== ' ' && e.key !== 'Enter') || !keyed.current) return
      e.preventDefault()
      const short = performance.now() - keyed.current < m.hold
      keyed.current = false
      // a key that is only tapped does the whole shake by itself
      if (short) shake()
      else engine.current?.letGo()
    },
    onBlur: () => {
      if (!keyed.current) return
      keyed.current = false
      engine.current?.letGo()
    },
    // screen readers and switches send a click with no press before it
    onClick: (e) => {
      if (e.detail === 0) shake()
    },
  }
  const release = (e) => {
    if (pointer.current !== e.pointerId) return
    pointer.current = null
    engine.current?.letGo()
  }
  // opened through its address, the list closes the same way
  const leave = (e) => {
    if (window.location.hash !== '#everything') e.preventDefault()
    setList(false)
  }
  const shake = () => go(where.current + 1)

  const several = count > 1
  const hint = {
    fresh: 'Hold the globe until it turns white, then let go.',
    hold: 'Keep holding…',
    white: 'Now let go.',
    soon: several ? 'A little longer. Or press “Shake it for me”.' : 'A little longer, until it turns white.',
    auto: '',
    clear: 'Tap the glass to drop the snow at once.',
    rest: several ? `${at + 1} of ${count}. Hold the globe for the next one.` : 'Hold the globe to shake it again.',
  }[state]

  return (
    <main ref={root} id="globe" className={`${s.root} ${fonts}`} style={m.vars} data-live={live || undefined} data-rtl={m.rtl || undefined} data-lone={!several || undefined} data-sg="">
      <noscript>
        <style>{`[data-sg]{height:auto!important;overflow:visible!important;background:var(--desk-lo)}[data-sg]>noscript{display:none}[data-sg] [data-script]{display:none!important}
[data-sg] [data-list]{display:block!important;position:static!important;grid-column:1/-1}
[data-sg] [data-room]{position:absolute!important;height:100vh!important;inset:0 0 auto!important}`}</style>
      </noscript>

      <div className={s.room} data-room="" aria-hidden="true">
        <i className={s.light} />
        <i className={s.table} />
      </div>

      <div className={s.place} inert={list}>
        <div ref={shadow} className={s.shadow} aria-hidden="true" />
        <div ref={globe} className={s.globe}>
          <div className={s.sphere}>
            <svg className={s.still} viewBox="-200 -200 400 400" aria-hidden="true" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: picture }} />
            <canvas ref={canvas} className={s.inside} aria-hidden="true" />
            <Glass className={s.shine} snow={m.colors.snow} night={m.vars['--night']} />
          </div>
          <Base className={s.wood} wood={m.colors.wood} brass={m.colors.brass} night={m.vars['--night']} />
          <button
            ref={glass}
            type="button"
            className={s.glass}
            data-script=""
            aria-label={`Snow globe with ${stop.alt} inside. ${several ? 'Shake it for the next one.' : 'Shake it.'}`}
            {...hand}
          />
          <div className={s.front} data-size={m.size}>
            <h1 className={s.plaque} dir="auto"><span>{m.name}</span></h1>
            {m.chapters.length > 1 && (
              <nav className={s.studs} aria-label="Chapters" data-script="" dir={m.rtl ? 'rtl' : 'ltr'}>
                {m.chapters.map((c) => (
                  <button key={c.id} type="button" className={s.stud} aria-current={stop.chapter === c.id || undefined} onClick={() => go(c.first)}>
                    <i><Mark kind={c.id} /></i>
                    <span>{c.word}</span>
                  </button>
                ))}
              </nav>
            )}
          </div>
          <i ref={knot} className={s.ring} aria-hidden="true" />
        </div>
      </div>

      <svg className={s.string} aria-hidden="true" data-script=""><path ref={string} /></svg>

      <div className={s.side} inert={list}>
        <section ref={tag} className={s.tag} aria-label="Tag" data-state={state} data-more={more || undefined}>
          <i className={s.hole} data-hole="" aria-hidden="true" />
          {/* the text can be scrolled with the keyboard once it is longer than the tag */}
          <div ref={words} className={s.words} dir={m.rtl ? 'rtl' : 'ltr'} aria-live="polite" onScroll={edge} tabIndex={more ? 0 : undefined}>
            <Words key={at} stop={stop} open={open} onOpen={pick} />
          </div>
        </section>
        <div className={s.rail}>
          <p className={s.hint} data-script="" data-now={state === 'white' || undefined}>{hint}</p>
          <div className={s.keys}>
            <button type="button" className={s.shake} data-script="" onClick={shake}>Shake it for me</button>
            <a ref={listLink} href="#everything" data-script="" onClick={(e) => { e.preventDefault(); setList(true) }}>Read as a list</a>
          </div>
        </div>
      </div>

      <div className={s.list} id="everything" data-list="" data-open={list || undefined} role={list ? 'dialog' : undefined} aria-modal={list || undefined} aria-labelledby="sg-all">
        <div className={s.sheet} dir={m.rtl ? 'rtl' : 'ltr'}>
          <a href="#globe" className={s.back} data-script="" onClick={leave}>Back to the globe</a>
          <h2 ref={listHead} id="sg-all" tabIndex={-1} dir="auto">{m.name}</h2>
          {m.chapters.map((c) => (
            <section key={c.id}>
              <Words stop={{ ...c.stops[0], range: '', entries: c.stops.flatMap((x) => x.entries) }} H="h3" full />
              {c.id === 'about' && c.stops.slice(1).map((x) => <Words key={x.kind} stop={x} H="h3" full />)}
            </section>
          ))}
        </div>
      </div>
    </main>
  )
}
