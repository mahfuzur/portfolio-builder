import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { createDig } from './ground'
import { Brush, Picture, Strings } from './icons'
import { plan as makePlan } from './layout'
import { inRockSalt, model } from './model'
import { Entry, Index } from './Register'
import Report from './Report'
import s from './dig.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { sand: '#d9c29a', earth: '#9a7b55', bone: '#f1e8d5', string: '#c9402f', ink: '#2a2420', slate: '#5b6b73' }
const LINKS = 4 // on the label; the rest are one press away
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Where things are on the ground, for a screen of this size. `mode` comes from the stylesheet.
function arrange(m, el) {
  const { width: w, height: h } = el.getBoundingClientRect()
  const mode = getComputedStyle(el).getPropertyValue('--mode').trim() || 'wide'
  if (mode === 'phone') {
    const slate = { x: 8, y: 8, w: w - 16, h: 96 }
    const box = { x: 12, y: 100, w: w - 24, h: h - 100 - 58 }
    return { mode, w, h, slate, plan: makePlan(m, box, null), brush: 27, rest: [w - 34, h - 22, -74] }
  }
  const box = { x: 42, y: 40, w: w - 72, h: h - 40 - 90 }
  // the slate lies over the corner of the square, on the first two cells
  const first = makePlan(m, box, { r: 0, b: 0 })
  const r = box.x + Math.min(1.76 * first.cw, Math.max(410, w * 0.36))
  const b = box.y + Math.min((first.rows > 3 ? 0.95 : 0.88) * first.ch, Math.max(196, h * 0.2))
  const slate = { x: 16, y: 14, w: r - 16, h: b - 14 }
  return { mode, w, h, slate, plan: makePlan(m, box, { r, b }), brush: 42, rest: [m.rtl ? 48 : w - 186, h - 56, -7] }
}

// The largest writing that fits the slate: one, two or three lines for the name, then the sentence under it.
function fit(m, slate, el) {
  const [padX, padY] = slate.h < 110 ? [36, 26] : [58, 50]
  const [w, h] = [slate.w - padX, slate.h - padY]
  const family = getComputedStyle(el).fontFamily
  const ctx = document.createElement('canvas').getContext('2d')
  const wide = (text) => {
    if (!ctx) return 0
    ctx.font = `100px ${family}`
    return ctx.measureText(text).width / 100
  }
  const lineHeight = m.chalk.salt ? 1.42 : 1.08
  const small = slate.h < 110 ? 10.5 : slate.w > 330 ? 13 : 12
  // how many lines the sentence takes, word by word
  const size = small * (inRockSalt(m.line) ? 1 : 1.45)
  let run = 0
  let count = m.line ? 1 : 0
  for (const word of m.line.split(' ')) {
    const long = wide(`${word} `) * size
    if (run && run + long > w * 0.97) [count, run] = [count + 1, 0]
    run += long
    while (run > w) [count, run] = [count + 1, run - w]
  }
  // the name comes first: a long sentence gives up lines until the name is clearly the larger writing
  let best = { size: 0 }
  let words = Math.min(slate.h < 110 ? 2 : 4, count)
  for (; ; words--) {
    const room = h - words * small * 1.62
    best = { size: 0 }
    for (const { lines, width } of m.chalk.options) {
      const fits = Math.min((w * 0.98) / Math.max(...lines.map(wide), width * 0.5), room / (lines.length * lineHeight), Math.max(58, slate.h * 0.27))
      if (fits > best.size * 1.04) best = { size: fits, lines }
    }
    if (words <= 1 || best.size >= small * 1.75) break
  }
  return { ...best, small, words }
}

export default function FossilDig({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const colors = useMemo(() => Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v])), [settings])
  const cleared = settings?.start === 'cleared'
  const given = useMemo(() => new Set(m.finds.filter((f) => f.clean || f.tray).map((f) => f.id)), [m])
  const buried = useMemo(() => m.finds.filter((f) => !given.has(f.id)), [m, given])

  const [live, setLive] = useState(false)
  const [plain, setPlain] = useState(false) // no canvas: the report is the page
  const [ground, setGround] = useState(null)
  const [chalk, setChalk] = useState({ size: 34, lines: m.chalk.options[Math.min(1, m.chalk.options.length - 1)].lines, small: 13, words: 3 })
  const [found, setFound] = useState(() => (cleared ? new Set(m.finds.map((f) => f.id)) : given))
  const [open, setOpen] = useState(m.finds[0]?.id ?? null)
  const [report, setReport] = useState(false)
  const [said, setSaid] = useState('')
  const [cell, setCell] = useState(null)
  const [onCell, setOnCell] = useState(false)
  const [busy, setBusy] = useState(false)

  const siteRef = useRef(null)
  const sandRef = useRef(null)
  const dustRef = useRef(null)
  const brushRef = useRef(null)
  const squareRef = useRef(null)
  const nameRef = useRef(null)
  const paneRef = useRef(null)
  const reportHead = useRef(null)
  const reportButton = useRef(null)
  const dig = useRef(null)
  const groundRef = useRef(null)
  const sweeping = useRef(false) // the whole square is being cleared: the entries wait until it is done
  const holding = useRef(null)
  const hover = useRef(null)

  const lay = useCallback((x, y, turn, held) => {
    const el = brushRef.current
    if (!el) return
    el.style.transform = `translate(${x}px, ${y}px) rotate(${turn}deg)`
    if (held) el.dataset.held = ''
    else delete el.dataset.held
  }, [])
  const rest = useCallback(() => {
    const g = groundRef.current
    if (g) lay(...g.rest, false)
  }, [lay])

  const show = useCallback((id) => {
    setOpen(id)
    if (paneRef.current) paneRef.current.scrollTop = 0
  }, [])

  // The ground is made after the page can be read, and again when the screen changes its shape.
  useBeforePaint(() => {
    const site = siteRef.current
    let timer
    let first = true
    let gone = false
    let size = ''
    let heard = { at: -1e4, text: '' }
    const tell = (id) => {
      const f = m.finds[id]
      setFound((was) => new Set(was).add(id))
      if (sweeping.current) return
      show(id)
      const line = `Find ${f.n}, ${f.remains}, uncovered in ${groundRef.current.plan.places.get(id).cell}: ${[f.title, f.sub].filter(Boolean).join(', ')}.`
      // finds that come up together are read out together
      const now = performance.now()
      heard = now - heard.at < 900 ? { at: now, text: `${heard.text} ${line}` } : { at: now, text: line }
      setSaid(heard.text)
    }
    const make = () => {
      if (gone) return
      const g = arrange(m, site)
      if (g.w < 50 || `${g.w} ${g.h}` === size) return
      size = `${g.w} ${g.h}`
      groundRef.current = g
      setGround(g)
      setCell((c) => (g.plan.cells[c] && !g.plan.cells[c].covered ? c : (g.plan.cells.find((x) => !x.covered)?.i ?? null)))
      setChalk(fit(m, g.slate, nameRef.current))
      try {
        dig.current ??= createDig({ canvas: sandRef.current, dustCanvas: dustRef.current, colors, still: reduced, onFound: tell, onBrush: (x, y) => lay(x, y, -10, true) })
        if (!dig.current) throw new Error('no canvas')
        dig.current.build({ w: g.w, h: g.h, dpr: window.devicePixelRatio || 1, plan: g.plan, finds: m.finds, seed: m.seed, brush: g.brush, cleared: cleared && first })
      } catch {
        setPlain(true)
        return
      }
      rest()
      if (first && !cleared && buried.length) {
        const begin = m.finds.find((f) => f.section === 'experience' && !f.tray) || buried[0]
        timer = setTimeout(() => dig.current?.open(begin.id, rest), reduced() ? 0 : 700)
      }
      first = false
    }
    setLive(true)
    if (window.location.hash === '#report') setReport(true)
    make()
    document.fonts?.ready.then(() => !gone && groundRef.current && setChalk(fit(m, groundRef.current.slate, nameRef.current)))
    let wait
    const watch = new ResizeObserver(() => {
      clearTimeout(wait)
      wait = setTimeout(make, 160)
    })
    watch.observe(site)
    return () => {
      gone = true
      watch.disconnect()
      clearTimeout(timer)
      clearTimeout(wait)
      dig.current?.end()
      dig.current = null
    }
  }, [m, colors, cleared, buried, lay, rest, show])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.earth
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  // ---- the brush in the visitor's hand
  const at = (e) => {
    const r = siteRef.current.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const down = (e) => {
    if (e.button || !dig.current) return
    const [x, y] = at(e)
    e.currentTarget.setPointerCapture?.(e.pointerId)
    holding.current = { x, y, t: e.timeStamp, id: e.pointerId }
    if (sweeping.current) return
    dig.current.stroke(x, y, x + 0.1, y, true, 0.3)
    lay(x, y, -10, true)
  }
  const move = (e) => {
    if (!dig.current || sweeping.current) return
    const was = holding.current
    if (e.pointerType !== 'mouse' && (!was || was.id !== e.pointerId)) return
    const list = e.nativeEvent.getCoalescedEvents?.() || []
    for (const p of list.length ? list : [e]) {
      const [x, y] = at(p)
      const from = holding.current || hover.current
      if (from) {
        const d = Math.hypot(x - from.x, y - from.y)
        if (d > 0.5) dig.current.stroke(from.x, from.y, x, y, Boolean(holding.current), Math.min(3, d / Math.max(4, p.timeStamp - from.t)))
      }
      const next = { x, y, t: p.timeStamp, id: e.pointerId }
      if (holding.current) holding.current = next
      hover.current = next
    }
    const [x, y] = at(e)
    lay(x, y, was ? -10 + Math.max(-14, Math.min(14, (x - was.x) * 0.5)) : -16, true)
  }
  const up = (e) => {
    holding.current = null
    if (e.pointerType !== 'mouse') {
      hover.current = null
      rest()
    }
  }
  const leave = () => {
    hover.current = null
    if (!holding.current && !sweeping.current) rest()
  }

  // ---- by keyboard, and from the register
  const clearCell = (c) => {
    if (sweeping.current) return
    const before = said
    dig.current?.clearCell(c, () => {
      rest()
      const part = m.finds.filter((f) => !f.clean && places.get(f.id)?.cells.includes(c.name) && !dig.current?.has(f.id))
      const more = part.map((f) => `find ${f.n} runs on into ${places.get(f.id).cells.filter((x) => x !== c.name).join(' and ')}`)
      if (more.length) setSaid((was) => `${dig.current && was.includes(' uncovered in ') && was !== before ? `${was} ` : ''}Cell ${c.name} is clear: ${more.join(', ')}.`)
    })
  }
  const cellKey = (e, c) => {
    const { plan } = ground
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (!step) return
    e.preventDefault()
    const to = plan.cells.find((x) => x.col === c.col + step[0] && x.row === c.row + step[1] && !x.covered)
    if (!to) return
    setCell(to.i)
    squareRef.current.querySelector(`[data-cell="${to.i}"]`)?.focus()
  }
  const uncover = (ids) => {
    if (!dig.current || sweeping.current) return
    if (ids.length === 1) return dig.current.clearFind(ids[0], rest)
    const name = ground.plan.places.get(ids[0])?.cell
    const c = ground.plan.cells.find((x) => x.name === name)
    dig.current.clearCell(c, () => {
      ids.forEach((id) => dig.current?.force(id))
      rest()
    })
  }
  const all = buried.every((f) => found.has(f.id))
  const clearAll = () => {
    if (!dig.current || sweeping.current) return
    if (all) {
      dig.current.bury()
      setFound(given)
      show(m.finds[0].id)
      setSaid('The finds are under the sand again.')
      return rest()
    }
    sweeping.current = true
    setBusy(true)
    dig.current.clearAll(() => {
      buried.forEach((f) => dig.current?.force(f.id))
      sweeping.current = false
      setBusy(false)
      show((m.finds.find((f) => f.section === 'experience') || m.finds[0]).id)
      setSaid(`The square is clear. ${m.finds.length} finds are in the register.`)
      rest()
    })
  }

  // ---- the site report
  const openReport = (e) => {
    e.preventDefault()
    setReport(true)
  }
  const closeReport = (e) => {
    e?.preventDefault()
    if (window.location.hash === '#report') window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
    setReport(false)
    requestAnimationFrame(() => reportButton.current?.focus())
  }
  useEffect(() => {
    if (!report) return
    if (window.self === window.top || document.hasFocus()) reportHead.current?.focus()
    const key = (e) => e.key === 'Escape' && closeReport()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [report])

  // ---- previous and next: the scatter of small shells is one stop
  const stops = m.finds.filter((f, i) => f.section !== 'skills' || m.finds[i - 1]?.section !== 'skills').map((f) => f.id)
  const here = open === 'contact' ? null : m.finds[open]
  const stop = here ? stops.findLastIndex((id) => id <= here.id) : -1
  const go = (d) => show(stops[(stop + d + stops.length) % stops.length])

  const count = m.finds.filter((f) => found.has(f.id)).length
  const tray = m.finds.filter((f) => f.tray)
  const clean = m.finds.find((f) => f.clean)
  const places = ground?.plan.places
  const vars = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]))
  const slate = ground?.slate

  return (
    <div className={`${s.root} ${fonts}`} style={vars} dir={m.rtl ? 'rtl' : 'ltr'} data-live={live || undefined} data-plain={plain || undefined} data-report={report || undefined} data-empty={!m.finds.length || undefined}>
      <noscript>
        <style>{`.${s.stage}{display:none!important}.${s.report}{display:block!important;position:static!important}.${s.close}{display:none!important}`}</style>
      </noscript>
      <svg className={s.defs} aria-hidden="true">
        <filter id="fd-chalk" x="-2%" y="-5%" width="104%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.4 2.75" result="holes" />
          <feComposite in="SourceGraphic" in2="holes" operator="in" />
        </filter>
      </svg>

      <main className={s.stage} inert={report || plain || undefined}>
        <section className={s.site} ref={siteRef} aria-label="The square" id="square">
          <canvas ref={sandRef} className={s.sand} aria-hidden="true" />
          {ground && <Strings plan={ground.plan} w={ground.w} h={ground.h} />}
          {ground && (
            <div
              ref={squareRef}
              dir="ltr"
              className={s.square}
              role="group"
              aria-label="Cells of the square. Arrow keys move, Enter clears a cell."
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onPointerLeave={leave}
              onFocus={(e) => setOnCell(e.target.matches(':focus-visible'))}
              onBlur={() => setOnCell(false)}
              style={{ left: ground.plan.box.x, top: ground.plan.box.y, width: ground.plan.box.w, height: ground.plan.box.h }}
            >
              {ground.plan.cells
                .filter((c) => !c.covered)
                .map((c) => {
                  const here = m.finds.filter((f) => !f.clean && places.get(f.id)?.cells.includes(c.name))
                  const up = here.filter((f) => found.has(f.id))
                  const what = c.bare ? 'bare earth' : !here.length ? 'only sand' : up.length === here.length ? `uncovered: find ${up.map((f) => f.n).join(', ')}` : `${here.length - up.length} of ${here.length} ${here.length === 1 ? 'find' : 'finds'} still under sand`
                  return (
                    <button
                      key={c.i}
                      type="button"
                      data-cell={c.i}
                      className={s.cell}
                      tabIndex={c.i === cell ? 0 : -1}
                      aria-label={`Cell ${c.name}, ${what}`}
                      style={{ left: c.x - ground.plan.box.x, top: c.y - ground.plan.box.y, width: c.w, height: c.h }}
                      onFocus={() => setCell(c.i)}
                      onKeyDown={(e) => cellKey(e, c)}
                      onClick={(e) => e.detail === 0 && clearCell(c)}
                    >
                      <span data-rtl={m.rtl || undefined}>{c.name}</span>
                    </button>
                  )
                })}
            </div>
          )}
          {ground &&
            m.finds.map((f) => {
              const p = places.get(f.id)
              if (!p || !found.has(f.id)) return null
              return (
                <button key={f.id} type="button" tabIndex={-1} className={s.tag} data-small={f.small || undefined} data-open={open === f.id || undefined} style={{ left: p.tag.x, top: p.tag.y, '--turn': `${((f.n * 37) % 17) - 8}deg` }} onClick={() => show(f.id)} aria-label={`Find ${f.n}: ${f.title}`}>
                  <span>{f.n}</span>
                </button>
              )
            })}
          {ground && clean && places.has(clean.id) && (
            <button type="button" className={s.clean} style={{ left: places.get(clean.id).x, top: places.get(clean.id).y }} onClick={() => show(clean.id)} aria-label={`Find ${clean.n}, a small shell on the surface: about ${m.name}`}>
              <Picture find={clean} colors={colors} w={places.get(clean.id).w * 1.2} h={places.get(clean.id).w * 1.2} angle={0.6} />
            </button>
          )}

          <header className={s.slate} style={slate && { left: m.rtl ? ground.w - slate.x - slate.w : slate.x, top: slate.y, width: slate.w, height: slate.h }}>
            <div>
              <h1 ref={nameRef} dir="auto" data-hand={m.chalk.salt ? undefined : ''} style={{ fontSize: chalk.size }}>
                {chalk.lines.map((l, i) => (
                  <span key={i}>
                    {l}
                    {i < chalk.lines.length - 1 && !l.endsWith('-') ? ' ' : ''}
                  </span>
                ))}
              </h1>
              {m.line && (
                <p dir="auto" data-hand={inRockSalt(m.line) ? undefined : ''} style={{ fontSize: chalk.small, WebkitLineClamp: Math.max(1, chalk.words) }}>
                  {m.line}
                </p>
              )}
            </div>
          </header>

          <div className={s.margin}>
            {m.links.length > 0 && (
              <nav className={s.label} aria-label="Contact">
                <ul>
                  {m.links.slice(0, m.links.length > LINKS ? LINKS - 1 : LINKS).map((l, i) => (
                    <li key={i}>
                      <a href={l.href}>{l.name}</a>
                    </li>
                  ))}
                  {m.links.length > LINKS && (
                    <li>
                      <button type="button" onClick={() => show('contact')}>
                        All {m.links.length}
                      </button>
                    </li>
                  )}
                </ul>
              </nav>
            )}
            {tray.length > 0 && live && (
              <button type="button" className={s.tray} onClick={() => show(tray[0].id)} aria-label={`Finds tray: ${tray.length} more, already clean`}>
                {tray.slice(0, 5).map((f) => (
                  <Picture key={f.id} find={f} colors={colors} w={30} h={30} />
                ))}
                {tray.length > 5 && <span>+{tray.length - 5}</span>}
                <span className={s.few}>{tray.length} more</span>
              </button>
            )}
            <div className={s.scale} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
          <canvas ref={dustRef} className={s.dust} aria-hidden="true" />
          <div ref={brushRef} className={s.brush} aria-hidden="true">
            <Brush />
          </div>
        </section>

        <section className={s.register} aria-label="Finds register">
          <div className={s.paper}>
            <header className={s.head}>
              <h2>Finds register</h2>
              {m.finds.length > 0 && (
                <p dir="ltr">
                  <b>{count}</b> of {m.finds.length} uncovered
                </p>
              )}
            </header>
            <div className={s.actions}>
              <a href="#report" role="button" ref={reportButton} onClick={openReport} onKeyDown={(e) => e.key === ' ' && openReport(e)}>
                Site report
              </a>
              {buried.length > 0 && (
                <button type="button" onClick={clearAll} disabled={busy}>
                  {all && !busy ? 'Bury it again' : 'Clear the square'}
                </button>
              )}
            </div>
            {buried.length > 0 && <p className={s.hint} dir="ltr">{onCell ? 'Arrow keys move between cells. Enter clears one.' : all ? 'Press a tag or a line below to read about a find.' : 'Hold the brush down and sweep the sand aside.'}</p>}
            {stops.length > 1 && (
              <nav className={s.step} aria-label="Finds, one at a time">
                <button type="button" onClick={() => go(-1)} aria-label="Previous find">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
                </button>
                <p dir="ltr">
                  {here ? (
                    <>
                      Find <b>{here.n}</b> of {m.finds.length}
                    </>
                  ) : (
                    'Contact'
                  )}
                </p>
                <button type="button" onClick={() => go(1)} aria-label="Next find">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
                </button>
              </nav>
            )}
            <div className={s.pane} ref={paneRef} tabIndex={-1}>
              {here && <Entry key={here.id} m={m} find={here} cell={places?.get(here.id)?.cell} found={found} colors={colors} onOpen={show} onUncover={uncover} />}
              {open === 'contact' && (
                <article className={s.entry}>
                  <h3>Contact</h3>
                  <ul className={s.reportLinks}>
                    {m.links.map((l, i) => (
                      <li key={i}>
                        <span>{l.name}</span> <a href={l.href}>{l.text}</a>
                      </li>
                    ))}
                  </ul>
                </article>
              )}
            </div>
            <Index m={m} places={places} found={found} open={open} onOpen={show} />
          </div>
        </section>
        <p className={s.sr} role="status">
          {said}
        </p>
      </main>

      <Report m={m} onClose={closeReport} headRef={reportHead} />
    </div>
  )
}
