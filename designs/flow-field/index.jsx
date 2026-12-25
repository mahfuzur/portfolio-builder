import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { idAt, plan as chart } from './currents'
import { createDust } from './dust'
import { fonts } from './fonts'
import { build, readSettings, seats } from './model'
import Prints from './Prints'
import { createStill } from './still'
import Words from './Words'
import s from './flow-field.module.css'

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const HOME = { id: 'home', pattern: 'swirl', streams: [] }
const NONE = { i: -1, seen: {} }

// all the points on a wide screen, a quarter of them on a phone
const share = (w) => Math.min(1.25, 0.25 + 0.75 * Math.max(0, (w - 390) / 890))

const boxIn = (el, frame) => {
  const [a, b] = [el.getBoundingClientRect(), frame.getBoundingClientRect()]
  return { l: a.left - b.left, t: a.top - b.top, r: a.right - b.left, b: a.bottom - b.top }
}

// a stream has been lit: print it where the light met it, and leave what is already printed alone
const light = (i, along) => (was) => {
  if (i < 0) return { ...was, i }
  const old = was.seen[i]
  const place = old && Math.abs(old.s - along) < 260 ? old : { s: along, n: (old?.n ?? -1) + 1 }
  return { i, seen: { ...was.seen, [i]: place } }
}

const seat = ({ side, ...style }) => ({ 'data-side': side, style })

/* ---------- one still drawing with its words, for a page that must not move ---------- */

function StillScene({ section, model, colors }) {
  const layer = useRef(null)
  const holder = useRef(null)
  const glow = useRef(null)
  const [plan, setPlan] = useState(null)
  const [face, setFace] = useState('sans-serif')
  const [lit, setLit] = useState(-1)

  useEffect(() => {
    const scene = layer.current.parentElement
    const field = createStill(holder.current, glow.current, { colors, seed: model.name, onLit: setLit })
    let wait = 0
    let size = ''
    const draw = () => {
      const [w, h] = [scene.clientWidth, scene.clientHeight]
      if (size === `${w} ${h}` || !w) return
      size = `${w} ${h}`
      const next = chart({ pattern: section.pattern, count: section.streams.length, w, h, box: boxIn(scene.querySelector('[data-words]'), scene), names: [...scene.querySelectorAll('[data-name]')].map((el) => boxIn(el, scene)), rtl: model.rtl, seed: model.name })
      setFace(getComputedStyle(scene).fontFamily)
      setPlan(next)
      field.wake(next)
    }
    const grown = new ResizeObserver(() => {
      clearTimeout(wait)
      wait = setTimeout(draw, 120)
    })
    grown.observe(scene)
    const move = (e) => {
      const r = scene.getBoundingClientRect()
      field.hold(e.clientX - r.left, e.clientY - r.top)
    }
    scene.addEventListener('pointermove', move)
    scene.addEventListener('pointerdown', move)
    return () => {
      clearTimeout(wait)
      grown.disconnect()
      scene.removeEventListener('pointermove', move)
      scene.removeEventListener('pointerdown', move)
      field.stop()
    }
  }, [section, model, colors])

  return (
    <div ref={layer} className={s.layer} aria-hidden="true">
      <div ref={glow} className={s.glow} />
      <div ref={holder} className={s.field} data-still />
      {plan && <Prints plan={plan} streams={section.streams} seen={NONE.seen} lit={lit} all face={face} />}
    </div>
  )
}

/* ---------- the page ---------- */

export default function FlowField({ resume, settings }) {
  const model = useMemo(() => build(resume, settings), [resume, settings])
  const { colors, particles, dwell } = useMemo(() => readSettings(settings), [settings])
  const { sections, rtl } = model
  const places = useMemo(() => seats(sections.length), [sections])

  // plain: as it comes from the server, one section under another. live: one screen, scripts running.
  // stacked: the plain page with a still drawing behind each section, for visitors who asked for less motion.
  const [mode, setMode] = useState('plain')
  const [at, setAt] = useState(null) // the section that is awake; null is the opening
  const [still, setStill] = useState(false)
  const [broken, setBroken] = useState(false) // no WebGL here
  const [size, setSize] = useState(null)
  const [plan, setPlan] = useState(null)
  const [face, setFace] = useState('sans-serif')
  const [lit, setLit] = useState(NONE)
  const [warming, setWarming] = useState(null)

  const stage = useRef(null)
  const block = useRef(null)
  const holder = useRef(null)
  const glow = useRef(null)
  const field = useRef(null)
  const chartNow = useRef(null)
  const timer = useRef(0)
  const touch = useRef(false) // the last thing used was a finger or the keyboard, not a mouse
  const carried = useRef(0) // until when scrolling is the page's own doing

  const live = mode === 'live'
  const here = sections.find((x) => x.id === at) || HOME

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.ground
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const follow = () => setMode(calm.matches ? 'stacked' : 'live')
    follow()
    calm.addEventListener('change', follow)
    return () => calm.removeEventListener('change', follow)
  }, [])

  /* ---------- the field ---------- */

  const onLit = useCallback((i, along) => setLit(light(i, along)), [])
  const count = useCallback((w) => Math.round(particles * share(w)), [particles])

  useEffect(() => {
    if (!live) return
    const el = stage.current
    let gone = false
    let wait = 0
    const measure = () => !gone && setSize((was) => (was && was.w === el.clientWidth && was.h === el.clientHeight ? was : { w: el.clientWidth, h: el.clientHeight }))
    const grown = new ResizeObserver(() => {
      clearTimeout(wait)
      wait = setTimeout(measure, 100)
    })
    // the clearing is measured from the words, so their letters have to be there first
    Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 1200))]).then(() => {
      if (gone) return
      measure()
      grown.observe(el)
    })
    return () => {
      gone = true
      clearTimeout(wait)
      clearTimeout(timer.current)
      grown.disconnect()
      setSize(null)
    }
  }, [live])

  useEffect(() => {
    if (!live) return
    let made = null
    if (!still && !broken) {
      made = createDust(holder.current, glow.current, { colors, most: count(4000), onLit, onFail: () => setBroken(true) })
      if (!made) return setBroken(true)
    } else made = createStill(holder.current, glow.current, { colors, seed: model.name, onLit })
    field.current = made
    if (chartNow.current) made.wake(chartNow.current, count(chartNow.current.w), false)

    // nothing is drawn while nobody can see it
    let seen = true
    const pause = () => made.pause(document.hidden || !seen)
    const eye = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      pause()
    })
    eye.observe(stage.current)
    document.addEventListener('visibilitychange', pause)
    pause()
    return () => {
      eye.disconnect()
      document.removeEventListener('visibilitychange', pause)
      made.stop()
      field.current = null
    }
  }, [live, still, broken, colors, count, model, onLit])

  // a section wakes, or the screen changes: measure the words, chart the current, hand it over
  useLayout(() => {
    if (!live || !size) {
      chartNow.current = null
      return
    }
    const el = stage.current
    for (const body of el.querySelectorAll('[data-body]')) {
      const awake = body.dataset.body === at
      const long = awake && body.scrollHeight - body.clientHeight > 2
      body.toggleAttribute('data-long', long)
      if (long) body.tabIndex = 0
      else body.removeAttribute('tabindex')
      if (!awake) body.scrollTop = 0
    }
    const next = chart({
      pattern: here.pattern,
      count: here.streams.length,
      w: size.w,
      h: size.h,
      box: boxIn(block.current, el),
      names: [...el.querySelectorAll('[data-name]')].map((x) => boxIn(x, el)),
      rtl,
      seed: model.name,
    })
    const opening = !chartNow.current && at === null
    chartNow.current = next
    setLit(NONE)
    setPlan(next)
    setFace(getComputedStyle(el).fontFamily)
    field.current?.wake(next, count(size.w), opening)
  }, [live, size, at, here, model, rtl, count])

  /* ---------- waking a section ---------- */

  const wake = useCallback((id) => {
    clearTimeout(timer.current)
    setWarming(null)
    setAt(id)
  }, [])
  const warm = (id) => {
    clearTimeout(timer.current)
    if (id === at) return
    setWarming(id)
    timer.current = setTimeout(() => {
      wake(id)
      if (touch.current) field.current?.release()
    }, dwell)
  }
  const cool = () => {
    clearTimeout(timer.current)
    setWarming(null)
  }

  const point = (e) => {
    const r = stage.current.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const shine = (e) => {
    touch.current = e.pointerType === 'touch'
    if (touch.current && e.type === 'pointermove' && !e.isPrimary) return
    // over the words the light would show nothing, so there it goes where the words send it
    if (block.current.contains(e.target) && !e.target.closest('[data-name]')) field.current?.release()
    else field.current?.hold(...point(e))
  }
  const over = (e) => {
    if (e.pointerType === 'touch') return
    const li = e.target.closest?.('[data-stream]')
    field.current?.aim(li ? Number(li.dataset.stream) : null)
  }
  // pressing a stream turns the text to its entry
  const press = (e) => {
    if (!plan || e.target.closest('button, a, [data-words]')) return
    const i = idAt(plan, ...point(e))
    const body = i >= 0 && stage.current.querySelector(`[data-body="${at}"]`)
    const li = body && body.querySelector(`[data-stream="${i}"]`)
    if (!li) return
    carried.current = performance.now() + 900
    body.scrollTo({ top: li.offsetTop - body.offsetTop - 14, behavior: still ? 'auto' : 'smooth' })
  }
  // on a phone, reading down the list carries the light from stream to stream
  const scrolled = (e) => {
    if (!touch.current || performance.now() < carried.current) return
    const body = e.currentTarget
    const line = body.getBoundingClientRect().top + body.clientHeight * 0.3
    const li = [...body.querySelectorAll('[data-stream]')].find((x) => x.getBoundingClientRect().bottom > line)
    if (li) field.current?.aim(Number(li.dataset.stream))
  }

  const step = useRef(0)
  const nameKeys = (e, k) => {
    const many = here.streams.length
    const side = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key]
    const line = { ArrowDown: 1, ArrowUp: -1 }[e.key]
    if (e.ctrlKey || e.metaKey || e.altKey || !(side || line)) return
    e.preventDefault()
    if (line && many && sections[k].id === at) {
      step.current = (step.current + line + many) % many
      field.current?.aim(step.current)
      return
    }
    const all = [...stage.current.querySelectorAll('[data-name] button')]
    all[(k + (side || line) + all.length) % all.length]?.focus()
  }
  const nameFocus = (e, id) => {
    if (!e.currentTarget.matches(':focus-visible')) return
    touch.current = true
    step.current = -1
    const r = boxIn(e.currentTarget, stage.current)
    field.current?.hold((r.l + r.r) / 2, (r.t + r.b) / 2)
    warm(id)
  }

  useEffect(() => {
    if (!live || !at) return
    const back = (e) => e.key === 'Escape' && wake(null)
    window.addEventListener('keydown', back)
    return () => window.removeEventListener('keydown', back)
  }, [live, at, wake])

  /* ---------- the page itself ---------- */

  const vars = { ...Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v])), '--dwell': `${dwell}ms` }
  const longest = Math.max(...model.name.split(/\s+|(?<=-)/).map((x) => [...x].length))
  const head = {
    '--letters': Math.max(6, longest),
    '--size': [...model.name].length > 34 ? 0.66 : [...model.name].length > 22 ? 0.8 : 1,
  }

  return (
    <div className={`${s.root} ${fonts}`} style={vars}>
      <main
        ref={stage}
        className={s.stage}
        dir={rtl ? 'rtl' : 'ltr'}
        data-mode={mode}
        data-at={here.id}
        data-pattern={here.pattern}
        onPointerMove={live ? shine : undefined}
        onPointerDown={live ? shine : undefined}
        onPointerUp={live ? (e) => e.pointerType === 'touch' && field.current?.release() : undefined}
        onPointerCancel={live ? () => field.current?.release() : undefined}
        onPointerLeave={live ? () => field.current?.release() : undefined}
        onClick={live ? press : undefined}
      >
        {live && (
          <div className={s.layer} aria-hidden="true">
            <div ref={glow} className={s.glow} />
            <div ref={holder} className={s.field} data-still={still || broken || undefined} />
            {plan && here.streams.length > 0 && plan.streams.length === here.streams.length && (
              <Prints key={here.id} plan={plan} streams={here.streams} seen={lit.seen} lit={lit.i} all={still || broken} face={face} />
            )}
          </div>
        )}

        <div ref={block} className={s.block} onPointerOver={live ? over : undefined} onPointerLeave={live ? () => field.current?.aim(null) : undefined}>
          <header className={s.head} style={head}>
            {mode === 'stacked' && <StillScene section={HOME} model={model} colors={colors} />}
            <div className={s.words} data-words>
              <h1 dir="auto">
                {live && at ? (
                  <button type="button" onClick={() => wake(null)} aria-label={`${model.name}, back to the opening`}>
                    {model.name}
                  </button>
                ) : (
                  model.name
                )}
              </h1>
              {model.line && (
                <p className={s.line} dir="auto">
                  {model.line}
                </p>
              )}
            </div>
            {!live && sections.length > 0 && (
              <nav aria-label="Sections">
                {sections.map((x, k) => (
                  <a key={x.id} href={`#ff-${x.id}`} className={s.name} data-name={x.id} {...seat(places[k])}>
                    {x.name}
                  </a>
                ))}
              </nav>
            )}
          </header>

          {sections.map((x, k) => {
            const awake = x.id === at
            return (
              <section key={x.id} id={`ff-${x.id}`} className={s.section} data-awake={awake || undefined} data-pattern={x.pattern} style={{ '--n': x.streams.length }} aria-labelledby={`ff-${x.id}-name`} onFocus={live ? (e) => !awake && !e.target.closest('[data-name]') && wake(x.id) : undefined}>
                {mode === 'stacked' && <StillScene section={x} model={model} colors={colors} />}
                {live && (
                  <h2 id={`ff-${x.id}-name`} className={s.name} data-name={x.id} data-awake={awake || undefined} data-warming={warming === x.id || undefined} {...seat(places[k])}>
                    <button
                      type="button"
                      aria-current={awake || undefined}
                      onClick={() => {
                        wake(x.id)
                        if (touch.current) field.current?.release()
                      }}
                      onPointerEnter={(e) => e.pointerType !== 'touch' && warm(x.id)}
                      onPointerLeave={cool}
                      onFocus={(e) => nameFocus(e, x.id)}
                      onBlur={cool}
                      onKeyDown={(e) => nameKeys(e, k)}
                    >
                      <span>{x.name}</span>
                    </button>
                  </h2>
                )}
                <div className={s.words} data-words>
                  {live ? (
                    <p className={s.title} dir="auto" aria-hidden={x.title === x.name || undefined}>
                      {x.title}
                    </p>
                  ) : (
                    <h2 id={`ff-${x.id}-name`} className={s.title} dir="auto">
                      {x.title}
                    </h2>
                  )}
                  {x.sub && (
                    <p className={s.where} dir="auto">
                      {x.sub}
                    </p>
                  )}
                  <div className={s.body} data-body={x.id} onScroll={live ? scrolled : undefined}>
                    <Words section={x} lit={awake && live ? lit.i : -1} />
                  </div>
                </div>
              </section>
            )
          })}
        </div>

        {live && sections.length > 0 && (
          <p className={s.hint} data-gone={at !== null || undefined}>
            <span>Rest the light on a word at the edge</span>
            <span>Tap a word, or draw a finger across the dark</span>
          </p>
        )}
        {live && !broken && (
          <button type="button" className={s.calm} onClick={() => setStill((v) => !v)}>
            {still ? 'Let it run' : 'Hold still'}
          </button>
        )}
      </main>
    </div>
  )
}
