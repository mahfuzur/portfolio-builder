import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { css, tint } from './glass.js'
import { model, nameSize } from './model'
import { createTurning } from './turning.js'
import Collar from './Collar'
import Plain from './Plain'
import Round from './Round'
import { Loose, Star } from './Still'
import Words from './Words'
import s from './kaleidoscope.module.css'
import plain from './plain.module.css'

const useBefore = typeof window === 'undefined' ? useEffect : useLayoutEffect
const SWIPE = 900 // pixels of the strip to a whole turn: 150 for a sixth

// with scripts off the collar could not be turned, so the plain page stands in its place
const unscripted =
  `.${s.stage}{display:none!important}.${plain.back}{display:none!important}` +
  `.${plain.tucked}{position:relative!important;width:auto!important;height:auto!important;min-height:100vh!important;overflow:visible!important;clip-path:none!important}`

const Arrow = ({ back }) => (
  <svg viewBox="0 0 20 20" className={s.arrow} aria-hidden="true">
    <path d={back ? 'M12.5 4L6.5 10L12.5 16' : 'M7.5 4L13.5 10L7.5 16'} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export default function Kaleidoscope({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const id = useId().replace(/[^\w-]/g, '')
  const dir = m.rtl ? -1 : 1
  const { stops, sections } = m

  const [no, setNo] = useState(0)
  const [asPage, setAsPage] = useState(false) // the plain page instead of the glass
  const [noGlass, setNoGlass] = useState(false) // no canvas to draw on
  const [used, setUsed] = useState(false)
  const [spoken, setSpoken] = useState('')
  const stop = stops[Math.min(no, stops.length - 1)]
  const sec = stop.section
  const at = sections.indexOf(sec)
  const before = sections[(at + sections.length - 1) % sections.length]
  const after = sections[(at + 1) % sections.length]
  const page = asPage || noGlass

  const root = useRef(null)
  const knob = useRef(null)
  const view = useRef(null)
  const front = useRef(null)
  const back = useRef(null)
  const engine = useRef(null)
  const toPage = useRef(null)
  const fromPage = useRef(null)

  // ---- moving about
  const go = useCallback((i, opt) => {
    const e = engine.current
    if (!e || i === e.shown) return
    setUsed(true)
    e.go(i, opt)
  }, [])
  const step = useCallback((way) => go((engine.current.shown + way + stops.length) % stops.length, { way }), [go, stops])
  const leap = useCallback(
    (way) => {
      if (sections.length < 2) return
      const here = sections.indexOf(stops[engine.current.shown].section)
      go(sections[(here + way + sections.length) % sections.length].first, { way })
    },
    [go, sections, stops],
  )
  // a button is not the slider, so what it brought is said aloud
  const press = (fn, way) => () => {
    fn(way)
    setSpoken(stops[engine.current.shown].say)
  }

  useBefore(() => {
    const e = createTurning({ glass: m.glass, dir, front: front.current, back: back.current, root: root.current, onStop: setNo })
    if (!e) {
      setNoGlass(true)
      return
    }
    engine.current = e
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const quiet = () => e.quiet(calm.matches)
    quiet()
    calm.addEventListener('change', quiet)
    const measure = () => view.current.clientWidth && e.size(view.current.clientWidth)
    measure()
    const sized = new ResizeObserver(measure)
    sized.observe(view.current)

    // nothing is drawn while the page is hidden or the circle is out of sight
    let seen = true
    const rest = () => e.away(document.hidden || !seen)
    const watch = new IntersectionObserver(([x]) => {
      seen = x.isIntersecting
      rest()
    })
    watch.observe(view.current)
    document.addEventListener('visibilitychange', rest)

    const named = () => {
      let name = ''
      try {
        name = decodeURIComponent(window.location.hash.slice(1))
      } catch {}
      return stops.findIndex((x) => x.id === name)
    }
    if (named() > 0) e.go(named(), { now: true })
    else e.unfold()
    const onHash = () => named() >= 0 && named() !== e.shown && e.go(named())
    window.addEventListener('hashchange', onHash)
    return () => {
      e.end()
      engine.current = null
      calm.removeEventListener('change', quiet)
      sized.disconnect()
      watch.disconnect()
      document.removeEventListener('visibilitychange', rest)
      window.removeEventListener('hashchange', onHash)
    }
  }, [m, dir, stops])

  // the name and the notch under the mark light up, and the address follows
  useBefore(() => {
    for (const el of root.current.querySelectorAll('[data-name], [data-tick]')) el.toggleAttribute('data-now', el.dataset.name === sec.id || el.dataset.tick === stop.id)
  }, [sec, stop])
  useEffect(() => {
    if (!used) return
    const t = setTimeout(() => window.history.replaceState(window.history.state, '', `#${stop.id}`), 300)
    return () => clearTimeout(t)
  }, [used, stop])

  // the inside of the tube, for when the page is pulled past its end
  useEffect(() => {
    const was = document.body.style.background
    document.body.style.background = page ? '#f6f2ea' : '#121016'
    return () => {
      document.body.style.background = was
    }
  }, [page])

  // ---- keys: the slider has them all; elsewhere only those the page does not need for itself
  const onKey = useCallback(
    (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || !engine.current) return
      const own = e.currentTarget === knob.current
      const fixed = document.documentElement.scrollHeight <= window.innerHeight + 1
      if (!own && e.target.closest?.('input, textarea, select, [tabindex="0"]:not([role])')) return
      const k = e.key
      const act =
        k === 'ArrowRight' ? () => step(dir)
        : k === 'ArrowLeft' ? () => step(-dir)
        : !own && !fixed ? null
        : k === 'ArrowUp' ? () => step(1)
        : k === 'ArrowDown' ? () => step(-1)
        : k === 'PageDown' ? () => leap(1)
        : k === 'PageUp' ? () => leap(-1)
        : !own ? null
        : k === 'Home' ? () => go(0)
        : k === 'End' ? () => go(stops.length - 1)
        : null
      if (!act) return
      e.preventDefault()
      act()
    },
    [dir, go, leap, step, stops],
  )
  useEffect(() => {
    if (page) return
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onKey, page])

  // ---- the wheel over the circle: a notch is a stop
  useEffect(() => {
    const el = knob.current
    let sum = 0
    let last = 0
    const onWheel = (e) => {
      if (e.ctrlKey) return
      e.preventDefault()
      const now = performance.now()
      if (now - last > 260) sum = 0
      sum += (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode ? 30 : 1)
      if (Math.abs(sum) < 40 || now - last < 190) return
      last = now
      step(Math.sign(sum))
      sum = 0
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [step])

  // ---- hands: round the circle, or along the strip
  const grip = useRef(null)
  const angle = (e, g) => Math.atan2(e.clientY - g.y, e.clientX - g.x)
  const onDown = (e, strip) => {
    if (e.button || !engine.current) return
    const b = e.currentTarget.getBoundingClientRect()
    const g = { strip, x: b.left + b.width / 2, y: b.top + b.height / 2, px: e.clientX, py: e.clientY, on: false }
    g.a = angle(e, g)
    grip.current = g
  }
  const onMove = (e) => {
    const g = grip.current
    if (!g || !engine.current) return
    if (!g.on) {
      if (Math.hypot(e.clientX - g.px, e.clientY - g.py) < 5) return
      g.on = true
      e.currentTarget.setPointerCapture(e.pointerId)
      engine.current.hold()
      setUsed(true)
      g.a = angle(e, g)
      g.px = e.clientX
      return
    }
    if (g.strip) {
      engine.current.by((-(e.clientX - g.px) / SWIPE) * dir)
      g.px = e.clientX
      return
    }
    const a = angle(e, g)
    let d = a - g.a
    if (d > Math.PI) d -= Math.PI * 2
    if (d < -Math.PI) d += Math.PI * 2
    g.a = a
    engine.current.by((-d / (Math.PI * 2)) * dir)
  }
  const onUp = (e) => {
    const g = grip.current
    grip.current = null
    if (!g || !engine.current) return
    if (g.on) return engine.current.release()
    if (g.strip || e.type !== 'pointerup') return
    // a press without a turn: on the collar it is the section engraved there
    const half = e.currentTarget.clientWidth / 2
    const far = Math.hypot(e.clientX - g.x, e.clientY - g.y) / half
    if (far < 0.79 || far > 1) return
    const here = stops[engine.current.shown].turn + ((g.a + Math.PI / 2) / (Math.PI * 2)) * dir
    const t = here - Math.floor(here)
    const hit = sections.find((x) => t >= x.from && t < x.to)
    if (hit && hit !== stops[engine.current.shown].section) go(hit.first)
  }
  const hands = (strip) => ({ onPointerDown: (e) => onDown(e, strip), onPointerMove: onMove, onPointerUp: onUp, onPointerCancel: onUp })

  const open = () => {
    setAsPage(true)
    window.scrollTo(0, 0)
    requestAnimationFrame(() => fromPage.current?.focus())
  }
  const close = () => {
    setAsPage(false)
    window.scrollTo(0, 0)
    requestAnimationFrame(() => toPage.current?.focus())
  }

  const palette = m.glass.colours[sec.id]
  const colours = m.glass.colours.about.cast
  const vars = {
    '--ruby': css(colours[0]),
    '--amber': css(tint(m.glass.colours.projects.cast[2], 0, 0.04)),
    '--glow': css(palette.cast[sec.id === 'projects' ? 0 : 1], 0.2),
  }
  const letter = stop.piece === null ? -1 : stop.piece % m.letters.length
  const text = m.rtl ? 'rtl' : undefined
  const pager = (
    <div className={s.pager} dir={text}>
      <button type="button" aria-label="Previous entry" onClick={press(step, -1)}>
        <Arrow back />
      </button>
      <span dir="ltr">{sec.count > 1 ? `${stop.no} of ${sec.count}` : sec.name}</span>
      <button type="button" aria-label="Next entry" onClick={press(step, 1)}>
        <Arrow />
      </button>
    </div>
  )

  return (
    <main ref={root} className={`${fonts} ${s.root}`} style={vars}>
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: unscripted }} />
      </noscript>

      <div className={s.stage} hidden={page}>
        <div className={s.dial}>
          <div
            ref={knob}
            className={s.knob}
            role="slider"
            tabIndex={0}
            aria-label="Collar of the kaleidoscope"
            aria-valuemin={1}
            aria-valuemax={stops.length}
            aria-valuenow={stops.indexOf(stop) + 1}
            aria-valuetext={stop.say}
            onKeyDown={onKey}
            {...hands(false)}
          >
            <div ref={view} className={s.view}>
              <canvas ref={front} />
              <canvas ref={back} className={s.over} style={{ opacity: 0 }} />
            </div>
            <Collar sections={sections} stops={stops} dir={dir} id={id} />
          </div>

          <div className={s.window}>
            <div className={s.full}>
              <Round stamp={stop.id} foot={stops.length > 1 ? 54 : 16} dir={text}>
                <Words stop={stop} nameEm={nameSize(m.name, 16)} />
              </Round>
              {stops.length > 1 && pager}
            </div>
            <div className={s.brief} dir={text} key={sec.id}>
              {stop.hello ? (
                <p className={s.name} style={{ fontSize: `${nameSize(m.name, 8.4, 2, 0.72)}em` }}>
                  {m.name}
                </p>
              ) : (
                <>
                  <Star mirrors={sec.mirrors} className={s.star} />
                  <p className={s.where}>{sec.name}</p>
                </>
              )}
            </div>
          </div>
        </div>

        {sections.length > 1 && (
          <div className={s.steps} dir={text} data-two={sections.length === 2 ? '' : undefined}>
            <button type="button" onClick={press(leap, -1)} aria-label={`Back to ${before.name}`}>
              <Arrow back />
              <Star mirrors={before.mirrors} className={s.star} />
              <span>{before.name}</span>
            </button>
            <div className={s.strip} {...hands(true)} aria-hidden="true">
              <i />
            </div>
            <button type="button" onClick={press(leap, 1)} aria-label={`On to ${after.name}`}>
              <span>{after.name}</span>
              <Star mirrors={after.mirrors} className={s.star} />
              <Arrow />
            </button>
          </div>
        )}

        {(stops.length > 1 || stop.label || stop.place || stop.line) && (
          <div className={s.sheet} dir={text}>
            <div className={s.sheetText} key={stop.id}>
              <Words stop={stop} nameEm={1} bare />
            </div>
            {stops.length > 1 && pager}
          </div>
        )}

        {settings?.letters !== false && (
          <figure className={s.letters}>
            <ul aria-hidden="true" data-one={letter >= 0 ? '' : undefined} data-many={m.letters.length > 16 ? '' : undefined} dir={text}>
              {m.words.map((word, w) => (
                <li key={w}>
                  {word.map((l) => (
                    <span key={l.i} className={s.letter} data-on={l.i === letter ? '' : undefined}>
                      <Loose code={l.code} palette={palette} />
                      {l.text}
                    </span>
                  ))}
                </li>
              ))}
            </ul>
            <figcaption>{letter < 0 ? 'The pattern is cut from the letters of the name.' : `Outlined in the glass: the piece cut from “${m.letters[letter].text}”.`}</figcaption>
          </figure>
        )}

        <div className={s.notes}>
          {stops.length > 1 && <p className={s.hint}>Turn the collar: drag it, roll the wheel over it, or use the arrow keys.</p>}
          {stops.length > 1 && <p className={s.touchHint}>Turn the collar, or swipe the milled strip.</p>}
          <button type="button" ref={toPage} className={s.toPage} onClick={open}>
            Read as a plain page
          </button>
        </div>
        <p className={s.said} role="status">
          {spoken}
        </p>
      </div>

      <Plain resume={resume} m={m} shown={page} id={id} onBack={noGlass ? null : close} backRef={fromPage} />
    </main>
  )
}
