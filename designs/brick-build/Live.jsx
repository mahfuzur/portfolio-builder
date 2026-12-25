// The building table and the leaflet beside it. The leaflet is ordinary HTML and can do
// everything on its own: the scene only answers it.
import { useCallback, useEffect, useRef, useState } from 'react'
import Drawing from './Drawing'
import { Bands, Part, Stud } from './Lines'
import { inkOn } from './colors'
import { PRINT } from './fonts'
import { createScene } from './scene'
import s from './brick.module.css'

const PACE = 500 // "build it for me": two bricks a second

export default function Live({ model, onPlain, onLost }) {
  const { colors, sections } = model
  const none = () => Object.fromEntries(sections.map((x) => [x.key, 0]))
  const [page, setPage] = useState(null) // null is the cover
  const [count, setCount] = useState(() => (model.start === 'built' ? Object.fromEntries(sections.map((x) => [x.key, x.parts.length])) : none()))
  const [auto, setAuto] = useState(null) // the section that builds itself, or 'all'
  const [bare, setBare] = useState({}) // sections whose text is shown without building
  const [fresh, setFresh] = useState(null)
  const [said, setSaid] = useState('')
  const [turned, setTurned] = useState(0)
  const holder = useRef(null)
  const sheet = useRef(null)
  const scroller = useRef(null)
  const heading = useRef(null)
  const world = useRef(null)
  const finishedAt = useRef(0)
  const focusNext = useRef(false)
  const now = useRef({})
  now.current = { page, count, onLost, sections }

  const sec = sections.find((x) => x.key === page)
  const total = sections.reduce((n, x) => n + x.parts.length, 0)
  const placed = sections.reduce((n, x) => n + count[x.key], 0)

  const open = useCallback((key, focus = true) => {
    focusNext.current = focus
    setAuto((a) => (a === 'all' ? a : null))
    setFresh(null)
    setPage(key)
  }, [])

  /* the scene is made once the lettering has arrived, since names are painted on bricks */
  useEffect(() => {
    let gone = false
    let scene = null
    let canvas = null
    const place = () => {
      if (!scene || !holder.current || !sheet.current) return
      const a = holder.current.getBoundingClientRect()
      const b = sheet.current.getBoundingClientRect()
      const free = { x: 0, y: 0, w: a.width, h: a.height }
      const across = Math.min(a.right, b.right) - Math.max(a.left, b.left)
      const down = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
      if (across > 0 && down > 0) {
        if (across < a.width * 0.75) {
          free.w -= across + 20
          if (b.left - a.left < a.right - b.right) free.x = across + 20
        } else free.h -= down
      }
      scene.resize(a.width, a.height, free)
    }
    const seen = new ResizeObserver(place)
    const letters = [model.name, ...sections.flatMap((x) => [x.title, ...x.parts.map((p) => p.mark)])].join(' ')
    const wait = new Promise((r) => setTimeout(r, 2500))
    Promise.race([document.fonts.load(`600 40px ${PRINT}`, letters).catch(() => {}), wait]).then(() => {
      if (gone) return
      // a canvas of its own each time: a context that was given back cannot be used again
      canvas = document.createElement('canvas')
      canvas.setAttribute('aria-hidden', 'true')
      holder.current.append(canvas)
      try {
        scene = createScene(canvas, {
          model,
          font: PRINT,
          calm: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          on: {
            count(key, n) {
              setCount((c) => ({ ...c, [key]: n }))
              const at = now.current.sections.find((x) => x.key === key)
              if (now.current.page !== key) return
              setFresh(n || null)
              if (n === at.parts.length) finishedAt.current = performance.now()
              const p = at.parts[n - 1]
              if (p) setSaid(`Brick ${n} of ${at.parts.length} is in place. ${p.heading || [p.entries[0].title, p.entries[0].sub].filter(Boolean).join(', ')}`)
            },
            pick(key, i) {
              if (now.current.page !== key) open(key)
              if (i !== null && i !== undefined) setFresh(i + 1)
            },
            wrong: (key, n) => setSaid(`Brick ${n} goes in first.`),
            turn: setTurned,
            lost: () => now.current.onLost(),
          },
        })
      } catch {
        canvas.remove()
        return now.current.onLost()
      }
      world.current = scene
      seen.observe(holder.current)
      seen.observe(sheet.current)
      place()
      if (now.current.page) scene.select(now.current.page)
      holder.current.dataset.ready = ''
    })
    return () => {
      gone = true
      seen.disconnect()
      scene?.dispose()
      canvas?.remove()
      world.current = null
    }
  }, [model, sections, open])

  useEffect(() => {
    world.current?.select(page)
    if (scroller.current) scroller.current.scrollTop = 0
    if (focusNext.current) heading.current?.focus({ preventScroll: true })
    focusNext.current = false
  }, [page])

  /* the newest line is brought into view */
  useEffect(() => {
    if (!fresh) return
    const box = scroller.current
    const line = box?.querySelector(`[data-line="${fresh}"]`)
    if (!line) return
    const [a, b] = [box.getBoundingClientRect(), line.getBoundingClientRect()]
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // the buttons stay at the top of the leaflet, except on a tablet, where they have a column of their own
    const bar = box.querySelector('[data-bar]')
    const top = a.top + (getComputedStyle(bar).position === 'sticky' ? bar.offsetHeight : 8)
    const over = b.bottom + 14 - a.bottom
    const by = b.top < top || b.height > a.bottom - top ? b.top - top : over > 0 ? over : 0
    if (by) box.scrollBy({ top: by, behavior: calm ? 'auto' : 'smooth' })
  }, [fresh, page])

  /* build it for me */
  useEffect(() => {
    if (!auto) return
    const step = () => {
      if (document.hidden) return
      const keys = auto === 'all' ? now.current.sections.map((x) => x.key) : [auto]
      const any = keys.map((k) => world.current?.press(k)).some(Boolean)
      if (!any) setAuto(null)
    }
    step()
    const t = setInterval(step, PACE)
    return () => clearInterval(t)
  }, [auto])

  const press = () => {
    if (!world.current) return
    if (world.current.placed(page) < sec.parts.length) return void world.current.press(page)
    // the button changes its meaning when a model is done: a fast finger must not run on
    if (performance.now() - finishedAt.current < 650 || count[page] < sec.parts.length) return
    const at = sections.indexOf(sec)
    const next = [...sections.slice(at + 1), ...sections.slice(0, at)].find((x) => count[x.key] < x.parts.length)
    setSaid(next ? `${next.title}. ${next.blurb}.` : model.name)
    open(next ? next.key : null, !next)
  }

  const reading = sec && bare[page]
  const n = sec ? count[page] : 0
  const whole = sec && n === sec.parts.length
  const nextUp = (() => {
    if (!whole) return null
    const at = sections.indexOf(sec)
    return [...sections.slice(at + 1), ...sections.slice(0, at)].find((x) => count[x.key] < x.parts.length)
  })()
  const paint = (p) => ({ '--bg': colors[p.color], '--on': inkOn(colors[p.color]) })

  return (
    <div className={s.live} data-page={page || 'cover'}>
      <div className={s.scene} ref={holder}>
        {sections.length > 0 && (
          <div className={s.turns}>
            <button type="button" onClick={() => world.current?.turn(-1)} disabled={turned === -1} aria-label="Turn the table to the left">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 9a8 8 0 1 1-.6 6M5 3.500V9h5.500" />
              </svg>
            </button>
            <button type="button" onClick={() => world.current?.turn(1)} disabled={turned === 1} aria-label="Turn the table to the right">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 9a8 8 0 1 0 .6 6M19 3.500V9h-5.500" />
              </svg>
            </button>
          </div>
        )}
      </div>

      <main className={s.sheet} ref={sheet}>
        {sec && (
          <nav className={s.index} aria-label="Models">
            <button type="button" className={s.back} onClick={() => open(null)} aria-label={`Cover: ${model.name}`}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 11.500 12 5l8 6.500M6.500 10v9h11v-9" />
              </svg>
            </button>
            {sections.map((x) => (
              <button key={x.key} type="button" className={s.tab} aria-current={x.key === page ? 'page' : undefined} aria-label={`${x.title}, ${count[x.key]} of ${x.parts.length} built`} data-done={count[x.key] === x.parts.length || undefined} onClick={() => open(x.key)}>
                <span>{x.number}</span>
              </button>
            ))}
          </nav>
        )}

        <div className={s.page} ref={scroller} key={page ? 'guide' : 'cover'}>
          {!sec && (
            <div className={s.cover}>
              <div className={s.who}>
                {(model.label || model.place) && <p className={s.label}>{[model.label, model.place].filter(Boolean).join(' · ')}</p>}
                <h1 ref={heading} tabIndex={-1} dir="auto">
                  {model.name}
                </h1>
                {model.line && (
                  <p className={s.lead} dir="auto">
                    {model.line}
                  </p>
                )}
                {total > 0 && (
                  <div className={s.actions}>
                    {placed < total ? (
                      <button type="button" className={s.brick} onClick={() => setAuto(auto ? null : 'all')}>
                        {auto ? 'Stop' : 'Build everything'}
                      </button>
                    ) : (
                      <button type="button" className={s.brick} onClick={() => sections.forEach((x) => world.current?.takeApart(x.key))}>
                        Take it all apart
                      </button>
                    )}
                    <button type="button" className={s.quiet} onClick={onPlain}>
                      Read it as a page
                    </button>
                  </div>
                )}
                {model.email && (
                  <p className={s.mail}>
                    <a href={`mailto:${model.email}`}>{model.email}</a>
                  </p>
                )}
              </div>
              {total > 0 && (
                <ol className={s.contents} aria-label="Models to build">
                  {sections.map((x) => (
                    <li key={x.key}>
                      <button type="button" onClick={() => open(x.key)}>
                        <span className={s.thumb}>
                          <Drawing parts={x.parts} all={count[x.key] === x.parts.length ? 'lit' : 'grey'} small colors={colors} />
                        </span>
                        <span>
                          <strong>{x.title}</strong>
                          <small>{x.blurb}</small>
                        </span>
                        <span className={s.tally} data-done={count[x.key] === x.parts.length || undefined}>
                          <i className={s.unseen}>, built: </i>
                          {count[x.key]}/{x.parts.length}
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}

          {sec && (
            <div className={s.guide}>
              <div className={s.step}>
                <h1 className={s.running} dir="auto">
                  {model.name}
                </h1>
                <h2 ref={heading} tabIndex={-1} className={s.title}>
                  {sec.title}
                </h2>
                <p className={s.blurb}>{sec.blurb}</p>
                <div className={s.art}>
                  <Drawing parts={sec.parts} step={n} all={whole ? 'lit' : ''} colors={colors} />
                  {!whole && (
                    <span className={s.which} aria-hidden="true">
                      {n + 1}
                    </span>
                  )}
                </div>
                <div className={`${s.actions} ${s.bar}`} data-bar="">
                  <button type="button" className={s.brick} onClick={press} style={whole ? undefined : paint(sec.parts[n])} data-next={whole ? undefined : ''}>
                    {!whole ? `Press in brick ${n + 1} of ${sec.parts.length}` : nextUp ? `Next: ${nextUp.title}` : 'Back to the cover'}
                  </button>
                  {whole ? (
                    <button type="button" className={s.quiet} onClick={() => world.current?.takeApart(page)}>
                      Take it apart
                    </button>
                  ) : sec.parts.length - n > 1 || auto ? (
                    <button type="button" className={s.quiet} onClick={() => setAuto(auto ? null : page)}>
                      {auto ? 'Stop' : 'Build it for me'}
                    </button>
                  ) : null}
                </div>
              </div>

              <div className={s.printed}>
                {sec.key === 'skills' ? (
                  <Bands parts={sec.parts} colors={colors} shown={reading ? Infinity : n} fresh={fresh} />
                ) : (
                  <ol className={s.lines} reversed={sec.newestOnTop || undefined}>
                    {(sec.newestOnTop ? [...sec.parts].reverse() : sec.parts).map((p) => {
                      const seen = reading || p.number <= n
                      return (
                        <li key={p.number} data-line={p.number} className={seen ? undefined : s.unseen} data-fresh={p.number === fresh || undefined} style={paint(p)}>
                          <Stud n={p.number} bg={colors[p.color]} ink={inkOn(colors[p.color])} />
                          <div>
                            <Part part={p} dead={!seen} />
                          </div>
                        </li>
                      )
                    })}
                  </ol>
                )}
                {!whole && (
                  <p className={s.wait}>
                    {!reading && <span aria-hidden="true">{n ? `${sec.parts.length - n} more to print.` : 'Each brick prints its line here.'}</span>}
                    <button type="button" aria-pressed={Boolean(reading)} onClick={() => setBare((b) => ({ ...b, [page]: !b[page] }))}>
                      {reading ? 'Only what is built' : 'Show the text now'}
                    </button>
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
      <p className={s.unseen} role="status">
        {said}
      </p>
    </div>
  )
}
