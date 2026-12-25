import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { FONTS } from './fonts'
import { INKS, PRESS_ORDER, buildModel } from './model'
import { drawPlates } from './picture'
import s from './colour-press.module.css'

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { paper: '#f4ecd8', bench: '#8a8477', blue: '#2238a8', red: '#c8321f', green: '#0b7a55' }
const NAMES = { blue: 'Blue', red: 'Red', green: 'Green' }
const TWICE = 380 // two presses closer than this print the ink alone
const PASS = 760 // one trip of the drum down the window
const APART = 560 // from one ink to the next

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// How far off an ink lands: x and y in pixels, turn as a share of the most this sheet allows.
const START = { blue: { x: -1.5, y: 1, turn: -0.5 }, red: { x: 3, y: -1.5, turn: 0.8 }, green: { x: -2.5, y: 2.5, turn: -0.9 } }
const TRUE = { x: 0, y: 0, turn: 0 }
function miss() {
  const way = Math.random() * Math.PI * 2
  const far = 2 + Math.random() * 3
  return { x: Math.cos(way) * far, y: Math.sin(way) * far, turn: (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.5) }
}

const Title = ({ url, children }) => (url ? <a href={url}>{children}</a> : children)

// One part of the résumé. Every part is as large as the whole sheet and prints on top of the others, so that all the parts
// in one ink move, turn and arrive as a single plate, while the reading order stays the résumé's.
function Part({ id, ink, lifted, row, title, className = '', children }) {
  return (
    <section className={`${s.plate} ${s[id]} ${className}`} data-ink={ink} data-part={id} data-lifted={lifted ? '' : undefined} aria-label={title ? undefined : 'About'}>
      <div className={s.body} style={row ? { '--row': row } : undefined}>
        {title && <h2>{title}</h2>}
        {children}
      </div>
    </section>
  )
}

export default function ColourPress({ resume, settings }) {
  const m = useMemo(() => buildModel(resume, settings), [resume, settings])
  const inks = useMemo(() => m.plates.map((p) => p.ink), [m])
  const colors = useMemo(() => {
    const c = { ...COLORS }
    for (const k of Object.keys(c)) if (HEX.test(settings?.colors?.[k] || '')) c[k] = settings.colors[k]
    return c
  }, [settings])
  const nameOf = (ink) => (typeof settings?.names?.[ink] === 'string' && settings.names[ink].trim()) || NAMES[ink]

  const [sheet, setSheet] = useState(() => {
    const alone = inks.length > 1 && inks.includes(settings?.opening) ? settings.opening : null
    return { laid: alone ? [alone] : inks, off: alone ? { ...START, [alone]: TRUE } : START, arriving: null }
  })
  const [said, setSaid] = useState('')
  const [ready, setReady] = useState(false)
  const { laid, off } = sheet
  const solo = inks.length > 1 && laid.length === 1 ? laid[0] : null

  const gridRef = useRef(null)
  const canvases = useRef({})
  const drums = useRef({})
  const last = useRef({ ink: null, time: 0, was: null })
  const hold = useRef(null)
  const running = useRef([])
  const now = useRef(sheet)
  now.current = sheet

  // ---- the picture --------------------------------------------------------------------------------------------------

  const draw = useCallback(() => {
    const grid = gridRef.current
    if (!grid) return
    const box = grid.getBoundingClientRect()
    const W = grid.clientWidth
    const H = grid.clientHeight
    if (!W || !H) return
    const wide = window.matchMedia('(min-width: 720px)').matches
    // half a degree on a small sheet, less on a long one, so that no corner strays more than a few pixels
    grid.style.setProperty('--most', `${Math.min(0.5, ((wide ? 3.4 : 2.4) / (Math.max(W, H) / 2)) * 57.3).toFixed(3)}deg`)

    const plates = [...grid.querySelectorAll('[data-part]')].filter((p) => p.getBoundingClientRect().width > 4)
    // plates sit a little off, so their words are measured and then moved back to where a true sheet would have them
    const straight = (plate) => {
      const css = getComputedStyle(plate).transform
      const back = css === 'none' ? new DOMMatrix() : new DOMMatrix(css).inverse()
      return (r) => {
        const p = back.transformPoint(new DOMPoint(r.left + r.width / 2 - box.left - W / 2, r.top + r.height / 2 - box.top - H / 2))
        return { x: p.x + W / 2 - r.width / 2, y: p.y + H / 2 - r.height / 2, w: r.width, h: r.height }
      }
    }
    const alone = now.current.laid.length === 1 ? now.current.laid[0] : null
    const voids = []
    const name = []
    const bodies = []
    const range = document.createRange()
    for (const plate of plates) {
      const real = straight(plate)
      const body = real(plate.firstElementChild.getBoundingClientRect())
      bodies.push(body)
      // a plate printed alone has nobody else's words to leave room for
      if (alone && plate.dataset.ink !== alone) continue
      const walk = document.createTreeWalker(plate, NodeFilter.SHOW_TEXT)
      while (walk.nextNode()) {
        const node = walk.currentNode
        if (!node.data.trim() || node.parentElement.offsetWidth === 1) continue
        range.selectNodeContents(node)
        const isName = node.parentElement.closest('h1')
        for (const r of range.getClientRects()) {
          if (r.width < 1 || r.height < 1) continue
          const b = real(r)
          if (isName) name.push({ x: b.x, y: b.y + b.h * 0.2, w: b.w, h: b.h * 0.62 })
          else voids.push(b)
        }
      }
    }
    const spot = (el) => {
      const r = el?.getBoundingClientRect()
      return r?.width ? { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height } : null
    }
    const band = spot(grid.querySelector('[data-band]'))
    const margin = wide ? 46 : 30
    const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(9e6 / ((W + margin * 2) * (H + margin * 2))))
    const contexts = {}
    for (const ink of inks) {
      const c = canvases.current[ink]
      const w = Math.round((W + margin * 2) * scale)
      const h = Math.round((H + margin * 2) * scale)
      if (c.width !== w || c.height !== h) {
        c.width = w
        c.height = h
      }
      Object.assign(c.style, { left: `${-margin}px`, top: `${-margin}px`, width: `${W + margin * 2}px`, height: `${H + margin * 2}px` })
      contexts[ink] = c.getContext('2d')
    }
    drawPlates(
      contexts,
      {
        W,
        H,
        m: margin,
        scale,
        wide,
        headless: plates[0].dataset.part !== 'about', // red or green alone on a phone starts without the name
        inks,
        rtl: m.rtl,
        voids,
        name,
        nameSize: parseFloat(getComputedStyle(grid.querySelector('h1')).fontSize),
        band,
        bar: spot(grid.querySelector('[data-bar]')),
        y1: bodies[0].y + bodies[0].h,
        gaps: bodies.slice(1).map((b, i) => (bodies[i].y + bodies[i].h + b.y) / 2),
        stem: wide ? W / 2 : W - 13,
        pitch: wide ? (W > 900 ? 9.5 : 8) : 6.5,
        cross: wide ? 13 : 8,
        crosses: wide ? [[W / 2, -29], [W + 29, H / 2], [W / 2, H + 29]] : [[W / 2, -17], [W / 2, H + 17]],
      },
      colors,
      m.name
    )
  }, [inks, colors, m])

  // ---- the drum -----------------------------------------------------------------------------------------------------

  const stop = useCallback((ink) => {
    running.current = running.current.filter((r) => {
      if (ink && r.ink !== ink) return true
      r.animation.cancel()
      return false
    })
  }, [])

  // one ink goes down from the top of what can be seen to the bottom of it; the rest of the sheet is printed out of sight
  const press = useCallback(
    (ink, delay = 0) => {
      const grid = gridRef.current
      stop(ink)
      if (!grid || calm()) return
      const box = grid.getBoundingClientRect()
      const from = Math.max(-60, -box.top)
      const to = Math.min(box.height + 60, window.innerHeight - box.top)
      if (to <= from) return
      const timing = { duration: PASS, delay, easing: 'cubic-bezier(.35,.1,.5,1)', fill: 'backwards' }
      const upTo = (y) => ({ clipPath: `inset(-60px -80px ${box.height - y}px -80px)` })
      const add = (animation) => {
        running.current.push({ ink, animation })
        animation.finished.then(() => (running.current = running.current.filter((r) => r.animation !== animation))).catch(() => {})
      }
      for (const el of grid.querySelectorAll(`.${s.plate}[data-ink="${ink}"]`)) add(el.animate([upTo(from), upTo(to)], timing))
      const drum = drums.current[ink]
      if (drum)
        add(
          drum.animate(
            [
              { transform: `translateY(${from}px)`, opacity: 1 },
              { transform: `translateY(${to}px)`, opacity: 1 },
            ],
            { ...timing, fill: 'none' }
          )
        )
    },
    [stop]
  )

  // ---- first load ---------------------------------------------------------------------------------------------------

  useEffect(() => {
    let gone = false
    let frame = 0
    const again = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(draw)
    }
    const fonts = document.fonts?.ready || Promise.resolve()
    Promise.race([fonts, new Promise((r) => setTimeout(r, 1200))]).then(() => {
      if (gone) return
      draw()
      setReady(true)
    })
    const seen = new ResizeObserver(again)
    seen.observe(gridRef.current)
    document.fonts?.addEventListener?.('loadingdone', again)
    return () => {
      gone = true
      cancelAnimationFrame(frame)
      seen.disconnect()
      document.fonts?.removeEventListener?.('loadingdone', again)
    }
  }, [draw])

  useBrowserLayoutEffect(() => {
    if (!ready) return
    PRESS_ORDER.filter((k) => now.current.laid.includes(k)).forEach((ink, i) => press(ink, 120 + i * APART))
    return () => stop()
  }, [ready, press, stop])

  useEffect(() => {
    const before = document.body.style.background
    const wide = window.matchMedia('(min-width: 1000px)')
    const paint = () => (document.body.style.background = wide.matches ? colors.bench : colors.paper)
    paint()
    wide.addEventListener('change', paint)
    return () => {
      wide.removeEventListener('change', paint)
      document.body.style.background = before
    }
  }, [colors])

  // ---- lifting and laying -------------------------------------------------------------------------------------------

  // Remember where the reader is, because a plate printed alone is set in larger type.
  const keepPlace = (ink) => {
    const parts = [...gridRef.current.querySelectorAll(`[data-part][data-ink="${ink}"] > div`)]
    const inView = parts.find((p) => {
      const r = p.getBoundingClientRect()
      return r.width > 4 && r.top < window.innerHeight * 0.75 && r.bottom > 90
    })
    hold.current = inView ? { el: inView, top: inView.getBoundingClientRect().top } : { el: parts[0], top: null }
  }

  const change = (next, arriving, words) => {
    const { laid: was, off: old } = now.current
    const goneAlone = next.length === 1 && was.length !== 1
    const backAgain = next.length > 1 && was.length === 1
    if (goneAlone || (next.length === 1 && next[0] !== was[0])) keepPlace(next[0])
    else if (backAgain) keepPlace(was[0])
    const places = { ...old }
    for (const ink of arriving) places[ink] = miss()
    if (next.length === 1) places[next[0]] = TRUE
    INKS.filter((k) => !next.includes(k)).forEach(stop)
    setSheet({ laid: INKS.filter((k) => next.includes(k)), off: places, arriving })
    setSaid(words)
  }

  const toggle = (ink) => {
    const { laid: was } = now.current
    const time = performance.now()
    const twice = last.current.ink === ink && time - last.current.time < TWICE
    if (twice) {
      const down = last.current.was.includes(ink)
      last.current = { ink: null, time: 0, was: null }
      return change([ink], down || was.includes(ink) ? [] : [ink], `${nameOf(ink)} printed alone.`)
    }
    last.current = { ink, time, was }
    if (was.includes(ink)) change(was.filter((k) => k !== ink), [], `${nameOf(ink)} lifted.`)
    else change([...was, ink], [ink], `${nameOf(ink)} laid.`)
  }
  const layAll = () => {
    last.current = { ink: null, time: 0, was: null }
    const { laid: was } = now.current
    // with everything down already, the sheet goes through the press again
    const missing = was.length === inks.length ? inks : inks.filter((k) => !was.includes(k))
    change(inks, missing, 'All inks laid.')
  }
  // a link on a lifted plate can still be reached with Tab: its ink comes down so that it can be seen
  const onFocus = (e) => {
    const ink = e.target.closest('[data-ink]')?.dataset.ink
    if (!ink || now.current.laid.includes(ink)) return
    change([...now.current.laid, ink], [ink], `${nameOf(ink)} laid.`)
    hold.current = { el: e.target, centre: true }
  }

  useBrowserLayoutEffect(() => {
    if (!sheet.arriving) return
    const kept = hold.current
    hold.current = null
    if (kept) {
      const { top } = kept.el.getBoundingClientRect()
      if (kept.centre) kept.el.scrollIntoView({ block: 'center' })
      else if (kept.top !== null) window.scrollBy(0, top - kept.top)
      else window.scrollTo(0, Math.max(0, top + window.scrollY - 70))
      draw()
    }
    PRESS_ORDER.filter((k) => sheet.arriving.includes(k)).forEach((ink, i) => press(ink, i * APART))
  }, [sheet, draw, press])

  // ---- the sheet ----------------------------------------------------------------------------------------------------

  const style = { '--fit': m.set.wide.toFixed(2) }
  for (const k of Object.keys(COLORS)) style[`--${k}`] = colors[k]
  for (const ink of INKS) Object.assign(style, { [`--${ink}-x`]: `${off[ink].x.toFixed(2)}px`, [`--${ink}-y`]: `${off[ink].y.toFixed(2)}px`, [`--${ink}-turn`]: off[ink].turn.toFixed(2) })
  const part = (id, ink, row) => ({ id, ink, row, lifted: !laid.includes(ink) })
  const h = m.has
  const many = inks.length > 1

  return (
    <div className={`${s.bench} ${FONTS}`} style={style} dir={m.rtl ? 'rtl' : undefined}>
      <div className={s.sheet}>
        {many && (
          <div className={s.margin}>
            <div className={s.swatches} role="group" aria-label="Inks" aria-describedby="cp-how">
              {m.plates.map(({ ink, holds }) => (
                <button key={ink} type="button" aria-pressed={laid.includes(ink)} data-alone={solo === ink ? '' : undefined} onClick={() => toggle(ink)} style={{ '--ink': `var(--${ink})` }}>
                  <span className={s.swatch} aria-hidden="true" />
                  <b>{nameOf(ink)}</b> <small>{holds.join(', ')}</small>
                </button>
              ))}
              <button type="button" className={s.all} onClick={layAll}>
                <span className={s.stack} aria-hidden="true">
                  {inks.map((ink) => (
                    <i key={ink} style={{ '--ink': `var(--${ink})` }} />
                  ))}
                </span>
                <b>All</b> <small>{laid.length === inks.length ? 'print again' : 'lay every ink'}</small>
              </button>
              <p id="cp-how" dir="auto">
                <span>Press to lift or lay.</span> <span>Twice to print it alone.</span>
              </p>
            </div>
          </div>
        )}
        <p className={s.sr} aria-live="polite">
          {said}
        </p>

        <main className={s.trim}>
          {['a', 'b', 'c', 'd'].map((k) => (
            <i key={k} className={`${s.crop} ${s[`crop${k}`]}`} aria-hidden="true" />
          ))}
          <div ref={gridRef} className={s.grid} data-ready={ready ? '' : undefined} data-solo={solo || undefined} onFocus={onFocus}>
            {inks.map((ink, i) => (
              <div key={ink} className={`${s.plate} ${s.shapes}`} data-ink={ink} data-lifted={laid.includes(ink) ? undefined : ''} aria-hidden="true">
                <canvas ref={(el) => void (canvases.current[ink] = el)} />
                <span className={s.slug} style={{ '--i': i }}>
                  {nameOf(ink)}
                </span>
              </div>
            ))}

            <Part {...part('about', 'blue')}>
              {m.about.strip.length > 0 && (
                <p className={s.strip}>
                  {m.about.strip.map((t, i) => (
                    <span key={i}>{t}</span>
                  ))}
                </p>
              )}
              <h1>
                {m.set.lines.map((t, i) => (
                  <span key={i}>
                    {t}
                    {/-$/.test(t) ? '' : ' '}
                  </span>
                ))}
              </h1>
              {m.about.opening && <p className={s.opening}>{m.about.opening}</p>}
              {m.about.text.length > 0 && (
                <div className={s.short}>
                  {m.about.text.map((t, i) => (
                    <p key={i}>{t}</p>
                  ))}
                </div>
              )}
            </Part>

            {h.experience && (
              <Part {...part('experience', 'red', '2 / 3')} title="Experience">
                <ol className={s.jobs}>
                  {m.jobs.map((j, i) => (
                    <li key={i}>
                      {j.when && <p className={s.when}>{j.when}</p>}
                      <h3>
                        <Title url={j.where ? '' : j.url}>{j.title}</Title>
                      </h3>
                      {j.where && (
                        <p className={s.where}>
                          <Title url={j.url}>{j.where}</Title>
                        </p>
                      )}
                      {j.text.map((t, k) => (
                        <p key={k}>{t}</p>
                      ))}
                      {j.points.length > 0 && (
                        <ul>
                          {j.points.map((t, k) => (
                            <li key={k}>{t}</li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ol>
                {m.older.length > 0 && (
                  <>
                    <h3 className={s.before}>Before that</h3>
                    <ol className={s.older}>
                      {m.older.map((j, i) => {
                        const line = (
                          <>
                            {j.when && <span>{j.when}</span>} <b>{j.title}</b>
                            {j.where && `, ${j.where}`}
                          </>
                        )
                        const more = [...j.text, ...j.points]
                        return (
                          <li key={i}>
                            {more.length ? (
                              <details>
                                <summary>{line}</summary>
                                {more.map((t, k) => (
                                  <p key={k}>{t}</p>
                                ))}
                              </details>
                            ) : (
                              line
                            )}
                          </li>
                        )
                      })}
                    </ol>
                  </>
                )}
              </Part>
            )}

            {h.projects && (
              <Part {...part('projects', 'green', h.skills ? '2 / 4' : '2 / 5')} title="Projects">
                <ol className={m.blocks.length > 10 || m.blocks.at(-1).no === '10' ? `${s.blocks} ${s.tens}` : s.blocks}>
                  {m.blocks.map((b, i) => (
                    <li key={i}>
                      <span className={s.no} aria-hidden="true">
                        {b.no}
                      </span>
                      <div>
                        <h3>
                          <Title url={b.url}>{b.title}</Title>
                        </h3>
                        {b.text && <p>{b.text}</p>}
                        {b.points.map((t, k) => (
                          <p key={k}>{t}</p>
                        ))}
                        {b.foot.length > 0 && <p className={s.foot}>{b.foot.join(' / ')}</p>}
                      </div>
                    </li>
                  ))}
                </ol>
              </Part>
            )}

            {h.skills && (
              <Part {...part('skills', 'green', h.projects ? '4 / 5' : '2 / 5')} title="Skills">
                <ul className={s.run}>
                  {m.words.map((g, i) => (
                    <li key={i}>
                      {g.group && <small>{g.group}</small>}{' '}
                      <ul>
                        {g.words.map((w, k) => (
                          <li key={k}>{w} </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              </Part>
            )}

            {h.education && (
              <Part {...part('education', 'red', h.experience ? '3 / 5' : '2 / 5')} title="Education">
                <ul className={s.schools}>
                  {m.schools.map((e, i) => (
                    <li key={i}>
                      <b>
                        <Title url={e.where ? '' : e.url}>{e.title}</Title>
                      </b>
                      {e.where && (
                        <span>
                          <Title url={e.url}>{e.where}</Title>
                        </span>
                      )}
                      {e.when && <span>{e.when}</span>}
                    </li>
                  ))}
                </ul>
              </Part>
            )}

            <div className={s.band} data-band="" aria-hidden="true" />

            {h.notes && (
              <Part {...part('notes', 'blue')} title="Notes" className={s.wide}>
                <div className={s.three}>
                  {m.notes.map(([t, text]) => (
                    <div key={t}>
                      <h3>{t}</h3>
                      {text.map((p, i) => (
                        <p key={i}>{p}</p>
                      ))}
                    </div>
                  ))}
                </div>
              </Part>
            )}

            {h.contact && (
              <Part {...part('contact', 'blue')} title="Contact" className={s.wide}>
                <ul className={s.links}>
                  {m.links.map(([k, text, href], i) => (
                    <li key={i}>
                      <span>{k}</span> <a href={href}>{text}</a>
                    </li>
                  ))}
                </ul>
              </Part>
            )}
            <div className={s.bar} data-bar="" aria-hidden="true" />

            {inks.map((ink) => (
              <i key={ink} ref={(el) => void (drums.current[ink] = el)} className={s.drum} style={{ '--ink': `var(--${ink})` }} aria-hidden="true" />
            ))}
          </div>
          {laid.length === 0 && <p className={s.blank}>Blank paper. Lay an ink to print it.</p>}
        </main>
      </div>
    </div>
  )
}
