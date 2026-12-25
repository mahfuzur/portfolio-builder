import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { FIGURES, makeFigure } from './figure'
import { fontVars } from './fonts'
import Microtext, { Probe } from './Microtext'
import { build, initials } from './model'
import Plain from './Plain'
import Reading from './Reading'
import { BASE, GAP, LEAD, share, solve } from './solve'
import s from './poster.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = { wall: '#cbc6b9', paper: '#f3f0e8', ink: '#141414', tint: '#b9b4a6', mark: '#d7301f', lensRim: '#2b2b2b', lensPaper: '#fffdf7' }
const STEPS = [4, 8, 16]
const REST = 1.9 // lines: how far below the top of the first words the resting lens has its middle
// the step that brings type of `f` px nearest to an ordinary reading size
const suited = (f) => STEPS.reduce((a, b) => (Math.abs(Math.log((f * b) / 19)) < Math.abs(Math.log((f * a) / 19)) ? b : a))
const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// Runs while the page is being read in, before React: with scripts on, the poster is shown; without them, or when
// they fail to arrive, the whole résumé stands there as an ordinary page.
const EARLY = `(function(r){r.setAttribute('data-live','');setTimeout(function(){r.hasAttribute('data-ready')||r.removeAttribute('data-live')},8000)})(document.currentScript.parentNode)`

// The name on one line, or on two when that makes it clearly larger. `wide(text)` is a width in em. Sizes are in
// hundredths of the sheet's width, so they hold at every size of the sheet.
function fitName(name, wide) {
  const room = 91
  const one = Math.min(23, room / wide(name))
  const words = name.split(/\s+/)
  let best = { lines: [name], size: one }
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    const size = Math.min(12.5, room / Math.max(...lines.map(wide)))
    if (one < 10 && size > one * 1.15 && size > (best.lines.length > 1 ? best.size : 0)) best = { lines, size }
  }
  return best
}

export default function MicroPoster({ resume, settings }) {
  const model = useMemo(() => build(resume, settings), [resume, settings])
  const kind = FIGURES.includes(settings?.figure) ? settings.figure : 'initials'
  const colors = useMemo(() => Object.fromEntries(Object.entries(COLORS).map(([k, d]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : d])), [settings])
  const clip = `mp${useId().replace(/[^a-z0-9]/gi, '')}`

  const [live, setLive] = useState(false)
  const [mode, setMode] = useState('poster') // poster, reading or plain
  const [ready, setReady] = useState(false) // the typefaces are here
  const [title, setTitle] = useState(() => fitName(model.name, (t) => t.length * 0.47))
  const [plan, setPlan] = useState(null)
  const [picked, setPicked] = useState(STEPS.includes(settings?.lens) ? settings.lens : 0) // 0: whichever step suits the type
  const [at, setAt] = useState(null)

  const root = useRef(null)
  const sheet = useRef(null)
  const field = useRef(null)
  const probe = useRef(null)
  const lens = useRef(null)
  const glass = useRef(null)
  const laid = useRef(null) // the plan now on the sheet
  const spot = useRef(null) // where the lens is, in fractions of the field
  const back = useRef(null) // what to restore on the way back: { y, mark }
  const plainPage = useRef(null)
  const plainButton = useRef(null)
  const byKey = useRef(false) // whether the last change of view came from the keyboard

  const step = picked || (plan ? suited(plan.f) : 4)

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = mode === 'poster' ? colors.wall : colors.paper
    return () => {
      document.body.style.background = before
    }
  }, [colors, mode])

  useBrowserLayout(() => {
    root.current.setAttribute('data-live', '')
    root.current.setAttribute('data-ready', '')
    setLive(true)
  }, [])

  /* ---- the typefaces, then the name, then the sheet ---- */
  useEffect(() => {
    let off = false
    const css = getComputedStyle(root.current)
    const head = css.getPropertyValue('--mp-head')
    const body = css.getPropertyValue('--mp-body')
    const all = model.bands.map((b) => b.text).join(' ')
    const load = Promise.all([document.fonts.load(`900 100px ${head}`, model.name.toUpperCase()), document.fonts.load(`500 20px ${body}`, all), document.fonts.load(`750 20px ${body}`, all)])
    // everything on the sheet is measured, so it is measured again if a typeface arrives after the wait is over
    const fit = () => {
      if (off) return
      laid.current = null
      const ruler = document.createElement('span')
      ruler.className = s.ruler
      root.current.append(ruler)
      const wide = (t) => {
        ruler.textContent = t
        return ruler.getBoundingClientRect().width / 100 || 1
      }
      setTitle(fitName(model.name, wide))
      ruler.remove()
      setReady(true)
    }
    const wait = setTimeout(fit, 3000)
    load.catch(() => {}).then(() => {
      clearTimeout(wait)
      fit()
    })
    return () => {
      off = true
      clearTimeout(wait)
    }
  }, [model])

  const lay = useCallback(() => {
    const el = field.current
    if (!el || !probe.current) return
    const had = el.style.minHeight
    el.style.minHeight = ''
    const box = { w: el.clientWidth, h: el.clientHeight }
    el.style.minHeight = had
    if (!box.w || !box.h) return
    const old = laid.current
    if (old && old.model === model && old.kind === kind && old.box.w === box.w && old.box.h === box.h) return
    const cols = [...probe.current.children]
    probe.current.hidden = false
    // The strip of ground above the figure is as deep as the lens needs: resting on the first line of the figure it
    // must not cover the name.
    const size = lens.current.offsetWidth
    const place = el.getBoundingClientRect()
    const nameEnd = sheet.current.querySelector('h1').getBoundingClientRect().bottom
    const strip = clamp(nameEnd + size / 2 + 6 - place.top, 0, box.h * 0.2)
    const alone = model.bands.length === 1
    const measure = (width, f) => {
      for (const c of cols) c.style.width = `${width}px`
      const need = model.bands.map((_, i) => Math.max(1, ...cols.map((c) => Math.round(c.children[i].getBoundingClientRect().height / BASE))))
      if (!alone) need[0] = Math.max(need[0], Math.ceil(strip / (f * LEAD) - REST))
      return need
    }
    const p = solve(box, measure, model)
    probe.current.hidden = true

    const family = getComputedStyle(root.current).getPropertyValue('--mp-head')
    const figure = makeFigure(kind, initials(model.name), box.w / p.height, alone ? 0 : p.need[0] / p.rows, family)
    const across = Array.from({ length: 48 }, (_, i) => (i + 0.5) / 48)
    const inkOfRow = (v) => across.reduce((n, u) => n + figure.ink(u, v), 0) / across.length
    const lines = share(p.need, p.rows, alone ? 0 : 1, model.bands.findIndex((b) => b.key === 'skills'), inkOfRow)
    const starts = []
    lines.reduce((n, x, i) => ((starts[i] = n), n + x), 0)
    const first = alone ? 0 : starts[1]

    // The column that is read aloud and has the red marks is the one with most of the figure behind its marks, among
    // those where the resting lens covers neither the words above nor the space beside the sheet, and little of the figure.
    const near = STEPS.includes(settings?.lens) ? settings.lens : suited(p.f)
    const slotW = (p.colW + GAP * BASE) / p.width
    const slot = (col) => (model.rtl ? p.cols - 1 - col : col)
    const rest = (col) => {
      const lead = (size * 0.4) / (near * box.w)
      return model.rtl ? slot(col) * slotW + p.colW / p.width - lead : slot(col) * slotW + lead
    }
    const paper = sheet.current.getBoundingClientRect()
    const above = [...sheet.current.querySelectorAll(`.${s.sentence} span, h1 span`)].map((x) => x.getBoundingClientRect())
    const top = place.top + (first + REST) * p.f - size / 2
    // the share of the figure that a lens with its middle at u hides
    const spots = Array.from({ length: 900 }, (_, i) => [((i % 30) + 0.5) / 30, (Math.floor(i / 30) + 0.5) / 30]).filter(([u, v]) => figure.ink(u, v))
    const hidden = (u) =>
      spots.filter(([a, b]) => Math.hypot((a - u) * box.w, b * p.height - (first + REST) * p.f) < size / 2).length / (spots.length || 1)
    const score = (col) => {
      const x = slot(col) * slotW
      const inked = [0.05, 0.15, 0.25, 0.35].map((d) => (model.rtl ? x + slotW * (0.97 - d) : x + slotW * d))
      const rows = [...starts.slice(1).map((r) => r + 0.5), first + 4, first + 7, first + 10]
      const dark = rows.reduce((n, r) => n + inked.reduce((m, u) => m + figure.ink(u, r / p.rows), 0), 0) / rows.length
      const from = place.left + rest(col) * box.w - size / 2
      const off = Math.max(0, paper.left - from, from + size - paper.right)
      const over = above.reduce((n, r) => n + (r.bottom > top + 2 ? Math.max(0, Math.min(from + size, r.right) - Math.max(from, r.left)) : 0), 0)
      return dark - off / 10 - over / 14 - hidden(rest(col)) * 2.5
    }
    const home = Array.from({ length: p.cols }, (_, i) => i).reduce((a, b) => (score(b) > score(a) ? b : a), 0)
    spot.current = { u: rest(home), v: (first + REST) / p.rows }
    laid.current = { ...p, model, kind, box, share: lines, starts, home, d: figure.d, top: el.offsetTop }
    setPlan(laid.current)
  }, [model, kind, settings])

  useBrowserLayout(() => {
    if (mode !== 'poster' || !ready || !live) return
    lay()
    const ro = new ResizeObserver(lay)
    ro.observe(sheet.current)
    window.addEventListener('resize', lay)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', lay)
    }
  }, [mode, ready, live, lay, title])

  /* ---- the lens ---- */
  const place = useCallback(() => {
    if (!plan || !spot.current || !lens.current) return
    const { u, v } = spot.current
    const half = lens.current.clientWidth / 2
    const k = (step * plan.f) / BASE
    const w = plan.width * (plan.f / BASE)
    lens.current.style.transform = `translate(${u * w}px, ${v * plan.height}px) translate(-50%, -50%)`
    glass.current.style.transform = `translate(${half - u * plan.width * k}px, ${half - v * plan.rows * LEAD * BASE * k}px) scale(${k})`
  }, [plan, step])
  useBrowserLayout(place, [place, mode])

  const locate = (e) => {
    const r = field.current.getBoundingClientRect()
    return { u: clamp((e.clientX - r.left) / r.width, 0, 1), v: clamp((e.clientY - r.top) / r.height, 0, 1) }
  }
  const move = (e) => {
    if (e.pointerType === 'touch') return
    spot.current = locate(e)
    place()
  }

  // the wheel changes the glass, but never at the cost of scrolling: on a sheet taller than the window it only does
  // so together with Ctrl (which is also what a pinch on a trackpad sends), and at either end it lets go
  const change = (by) => {
    const next = STEPS[STEPS.indexOf(step) + by]
    if (next) setPicked(next)
    return Boolean(next)
  }
  const wheel = useRef(null)
  wheel.current = change
  useEffect(() => {
    const el = field.current
    if (mode !== 'poster' || !el) return
    let sum = 0
    let quiet = 0
    const on = (e) => {
      if (!e.ctrlKey && document.documentElement.scrollHeight > innerHeight + 1) return
      if (e.timeStamp < quiet) return e.preventDefault()
      sum += e.deltaMode ? e.deltaY * 30 : e.deltaY * (e.ctrlKey ? 6 : 1)
      if (Math.abs(sum) < 40) return
      if (wheel.current(sum < 0 ? 1 : -1)) {
        e.preventDefault()
        quiet = e.timeStamp + 260
      }
      sum = 0
    }
    el.addEventListener('wheel', on, { passive: false })
    return () => el.removeEventListener('wheel', on)
  }, [mode, plan])

  /* ---- marks: where each band begins ---- */
  const slotOf = (col) => (model.rtl ? plan.cols - 1 - col : col)
  const markAt = (band) => {
    const slotW = (plan.colW + GAP * BASE) / plan.width
    const lead = (lens.current ? lens.current.clientWidth * 0.36 : 80) / (step * plan.box.w)
    const x = slotOf(plan.home) * slotW
    return { u: model.rtl ? x + plan.colW / plan.width - lead : x + lead, v: (plan.starts[band] + 0.5) / plan.rows }
  }
  const visit = (band) => {
    spot.current = markAt(band)
    place()
  }

  /* ---- going to reading size and back ---- */
  const open = ({ u, v }, px, py, mark, byKey = false) => {
    const slotW = (plan.colW + GAP * BASE) / plan.width
    const slot = clamp(Math.floor(u / slotW), 0, plan.cols - 1)
    back.current = { y: window.scrollY, mark }
    // x: how far into its column the place is
    setAt({ x: clamp(((u - slot * slotW) * plan.width) / plan.colW, 0, 1), slot, col: slotOf(slot), row: Math.floor(v * plan.rows), px, py, byKey })
    setMode('reading')
  }
  // from a mark or a name in the key: where the lens is, which the arrow keys may have moved, near the top of the window
  const openLens = (e, mark) => {
    const r = field.current.getBoundingClientRect()
    open(spot.current, r.left + spot.current.u * r.width, 150, mark, e.detail === 0)
  }
  const close = useCallback(() => setMode('poster'), [])
  const plain = useCallback((e) => {
    back.current = { y: window.scrollY, mark: 'plain' }
    byKey.current = e.detail === 0
    setMode('plain')
  }, [])
  const plainFromReading = useCallback((e) => {
    if (back.current) back.current.mark = 'plain'
    byKey.current = e.detail === 0
    setMode('plain')
  }, [])

  const first = useRef(true)
  useBrowserLayout(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (mode === 'plain') {
      window.scrollTo(0, 0)
      ;(byKey.current ? plainButton : plainPage).current?.focus({ preventScroll: true })
    } else if (mode === 'poster' && back.current) {
      window.scrollTo(0, back.current.y)
      if (back.current.mark) root.current.querySelector(`[data-mark="${back.current.mark}"]`)?.focus({ preventScroll: true })
      back.current = null
    }
  }, [mode])

  useEffect(() => {
    if (mode === 'poster') return
    const on = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [mode, close])

  const keys = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === '+' || e.key === '=') change(1)
    else if (e.key === '-') change(-1)
    else if (e.target.dataset.band !== undefined && plan) {
      const by = { ArrowUp: [0, -2], ArrowDown: [0, 2], ArrowLeft: [-3, 0], ArrowRight: [3, 0] }[e.key]
      if (!by) return
      e.preventDefault()
      const p = spot.current
      spot.current = { u: clamp(p.u + (by[0] * BASE) / plan.width, 0, 1), v: clamp(p.v + by[1] / plan.rows, 0, 1) }
      place()
    }
  }
  const vars = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]))
  const reading = mode === 'reading' && plan && at

  // the names in the key stand beside the line where their section begins, pushed apart where that would crowd them
  const spread = (gap) => {
    const y = model.keys.map((k) => plan.top + (plan.starts[k.band] + 0.5) * LEAD * plan.f)
    const out = []
    y.forEach((v, i) => out.push(i ? Math.max(v, out[i - 1] + gap) : v))
    const end = plan.top + plan.height + 24
    for (let i = out.length - 1; i >= 0; i--) out[i] = Math.min(out[i], (i === out.length - 1 ? end : out[i + 1]) - (i === out.length - 1 ? 0 : gap))
    return y.map((v, i) => ({ from: v, to: out[i] }))
  }
  const beside = plan && spread(46)

  return (
    <div ref={root} className={`${s.root} ${fontVars}`} style={vars} data-mode={mode} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: EARLY }} />

      {plan && (
        <svg className={s.defs} width="0" height="0" aria-hidden="true">
          <clipPath id={clip} clipPathUnits="objectBoundingBox"><path d={plan.d} clipRule="evenodd" /></clipPath>
        </svg>
      )}

      {mode === 'poster' && (
        <main className={s.stand} onKeyDown={keys}>
          {/* first in the page, so that "Read as a page" is the first thing the keyboard and a screen reader meet */}
          <aside className={s.tools} aria-label="Ways to read this poster">
            <p className={s.colophon}>
              <span className={s.byMouse}>Point at the figure to read it. The wheel changes the glass, a click sets the whole sheet at reading size.</span>
              <span className={s.byTouch}>Tap the figure to read it at full size, right where you touched it.</span>
            </p>
            <button type="button" className={s.button} data-mark="plain" onClick={plain}>Read as a page</button>
            <div className={s.steps} role="group" aria-label="Strength of the glass">
              {STEPS.map((n) => (
                <button key={n} type="button" aria-pressed={n === step} aria-label={`${n} times`} onClick={() => setPicked(n)}>{n}×</button>
              ))}
            </div>
            <p className={s.facts}>
              {plan && (
                <>
                  <span>{Math.round(plan.f * 10) / 10} px type,</span>{' '}
                  <span>{plan.rows} lines,</span>{' '}
                  <span>{plan.cols} {plan.cols > 1 ? 'columns' : 'column'}</span>
                </>
              )}
            </p>
          </aside>

          <div className={s.sheet} ref={sheet} dir={model.rtl ? 'rtl' : 'ltr'} data-dense={model.dense && !/[A-Za-z]/.test(model.name) ? '' : undefined}>
            <h1 className={s.name} style={{ fontSize: `${title.size}cqw` }} dir="auto" aria-label={model.name}>
              {title.lines.map((t, i) => <span key={i}>{t}</span>)}
            </h1>
            {model.sentence && <p className={s.sentence} dir="auto" data-long={model.sentence.length > 110 ? '' : undefined}><span>{model.sentence}</span></p>}
            <div
              className={s.field}
              ref={field}
              style={plan ? { minHeight: plan.grown ? plan.height : undefined } : undefined}
              onPointerMove={plan ? move : undefined}
              onPointerDown={plan ? move : undefined}
              onClick={(e) => {
                if (!plan || e.target.closest('button')) return
                spot.current = locate(e)
                open(spot.current, e.clientX, e.clientY)
              }}
            >
              {plan && (
                <>
                  <div className={s.micro} style={{ transform: `scale(${plan.f / BASE})` }}>
                    <Microtext model={model} plan={plan} clip={clip} />
                  </div>
                  <div className={s.marks} role="group" aria-label="Places on the poster">
                    {model.bands.filter((b) => b.key || model.bands.length === 1).map((b) => {
                      const slotW = (plan.colW + GAP * BASE) / plan.width
                      const x = slotOf(plan.home) * slotW + (model.rtl ? plan.colW / plan.width : 0)
                      return (
                        <button
                          key={b.id}
                          type="button"
                          data-band={b.id}
                          data-mark={`m${b.id}`}
                          style={{ left: `${x * 100}%`, top: (plan.starts[b.id] + 0.5) * LEAD * plan.f }}
                          aria-label={`${b.label ? `${b.label}: ` : ''}${b.text.length > 70 ? b.text.slice(0, 70).replace(/\s+\S*$/, '') + '…' : b.text} Open at reading size`}
                          onFocus={() => visit(b.id)}
                          onClick={(e) => openLens(e, `m${b.id}`)}
                        />
                      )
                    })}
                  </div>
                </>
              )}
              <div className={s.lens} ref={lens} aria-hidden="true" data-on={plan ? '' : undefined}>
                <div className={s.glass} ref={glass}>{plan && <Microtext model={model} plan={plan} clip={clip} />}</div>
              </div>
              <Probe model={model} innerRef={probe} />
            </div>
            {model.contact.length > 0 && (
              <ul className={s.contact}>
                {model.contact.map((c, i) => (
                  <li key={i}>
                    <a href={c.href} aria-label={`${c.short}: ${c.full || c.long}`}>
                      <span className={s.long}>{c.long}</span>
                      <span className={s.short}>{c.short}</span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {plan && model.keys.length > 0 && (
            <nav className={s.key} aria-label="Where each section begins">
              <svg className={s.leaders} aria-hidden="true">
                {beside.map((b, i) => <path key={i} d={`M0 ${b.from}H8L22 ${b.to}H30`} />)}
              </svg>
              <ul>
                {model.keys.map((k, i) => (
                  <li key={k.key} style={{ '--y': `${beside[i].to}px` }}>
                    <button
                      type="button"
                      data-mark={`k${k.key}`}
                      onPointerEnter={(e) => e.pointerType !== 'touch' && visit(k.band)}
                      onFocus={() => visit(k.band)}
                      onClick={(e) => {
                        visit(k.band)
                        openLens(e, `k${k.key}`)
                      }}
                    >
                      <b>{k.label}</b>{' '}
                      <span>line {plan.starts[k.band] + 1}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </main>
      )}

      {reading && <Reading model={model} plan={plan} clip={clip} at={at} onBack={close} onPlain={plainFromReading} />}
      {(!live || mode === 'plain') && <Plain model={model} onPoster={live ? close : null} pageRef={plainPage} buttonRef={plainButton} />}
    </div>
  )
}
