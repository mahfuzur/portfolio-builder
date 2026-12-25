import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Card } from './Card'
import { fonts } from './fonts'
import { makeMap } from './layout'
import { makeModel } from './model'
import { Key, LineView, Lists, Title } from './Panels'
import { Drawing, Stop, Tabs } from './Sheet'
import s from './transit.module.css'

// Runs while the page is still being read. It marks the page as one that scripts will run, so the list steps
// back for the map. If they have not taken over after eight seconds the mark goes and the list is the page.
const MARK = `(function(r){r.setAttribute('data-live','');setTimeout(function(){if(!r.hasAttribute('data-ready'))r.removeAttribute('data-live')},8000)})(document.currentScript.parentElement)`

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const SPEED = 0.9 // px of ink in a millisecond
const CARD = 376 // the width of a card that stands on the sheet
const STRIP = 60 // from its top to the middle of the strip of line in it
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (v, a, b) => Math.min(Math.max(a, b), Math.max(a, v))
const smooth = (t) => t * t * (3 - 2 * t)
const formFor = (w, h) => (w < 640 ? 'phone' : w < 1080 && h > w * 0.85 ? 'tablet' : 'desktop')

// The paper around the drawing: enough that every stop can be brought beside, or above, its card.
function sheetFor(map, w, h, rtl) {
  const [x0, y0, x1, y1] = map.edge
  const wide = map.form === 'desktop'
  let left = wide ? Math.max(340, w * 0.28) : map.form === 'tablet' ? 170 : 96
  let right = wide ? Math.max(470, w * 0.36) : map.form === 'tablet' ? 170 : 96
  if (rtl) [left, right] = [right, left]
  const top = wide ? Math.max(200, h * 0.32) : 250
  const bottom = Math.max(200, h * (wide ? 0.42 : 0.5))
  const [cw, ch] = [x1 - x0 + left + right, y1 - y0 + top + bottom]
  const [bw, bh] = [Math.max(cw, w * 1.12), Math.max(ch, h * 1.12)].map(Math.round)
  return { x: Math.round(left - x0 + (bw - cw) / 2), y: Math.round(top - y0 + (bh - ch) / 2), w: bw, h: bh }
}

export default function TransitMap({ resume, settings }) {
  const model = useMemo(() => makeModel(resume, settings), [resume, settings])
  const [size, setSize] = useState(null) // null: the plain page that the server sends
  const form = size ? formFor(size.w, size.h) : 'desktop'
  const map = useMemo(() => (size ? makeMap(model, form) : null), [model, form, Boolean(size)])
  const box = useMemo(() => (map ? sheetFor(map, size.w, size.h, model.rtl) : null), [map, size, model])
  const live = Boolean(size)

  const [sel, setSel] = useState({ id: 'here', line: model.lines.length ? model.trunk : null })
  const [card, setCard] = useState(null) // { id, line }
  const [inks, setInks] = useState({}) // line -> { id, from, to, ms }: how far the pen has come, and to which stop
  const [closed, setClosed] = useState(false) // the marker about "you are here"
  const [picked, setPicked] = useState(null)
  const [far, setFar] = useState(false)
  const [keyOpen, setKeyOpen] = useState(null) // null: as the width has it
  const [lineOpen, setLineOpen] = useState(null)
  const [mode, setMode] = useState('map')
  const [cardAt, setCardAt] = useState(null)
  const [said, setSaid] = useState('')

  const root = useRef(null)
  const pane = useRef(null)
  const pad = useRef(null)
  const plane = useRef(null)
  const cardRef = useRef(null)
  const bar = useRef(null)
  const now = useRef({})
  const zoom = useRef(1)
  const shift = useRef([0, 0])
  const goal = useRef({ left: 0, top: 0 })
  const moving = useRef(0)
  const timers = useRef({})
  const focusCard = useRef(false)
  const drag = useRef(null)
  // the key lies open where there is paper to spare for it
  const showKey = keyOpen ?? (form === 'desktop' ? Boolean(size && size.h >= 720 && size.w >= 1000) : form === 'tablet' && !card && !far)
  now.current = { model, map, box, form, size, sel, card, inks, far, picked, mode, lineOpen, showKey, keyOpen }

  /* ---------- moving the sheet ---------- */

  // `left` and `top` say which part of the scaled sheet lies in the corner of the window. Close up they stay on
  // the sheet, so scrolling alone does it. From far off they may lie outside it, and the sheet is moved instead.
  const settle = useCallback((k, left, top) => {
    const { box: b, size: z } = now.current
    zoom.current = k
    shift.current = [Math.max(0, -left), Math.max(0, -top)]
    const [ox, oy] = shift.current
    pad.current.style.width = `${Math.max(z.w, b.w * k + ox, left + z.w)}px`
    pad.current.style.height = `${Math.max(z.h, b.h * k + oy, top + z.h)}px`
    plane.current.style.transform = k === 1 ? 'none' : `translate(${ox}px, ${oy}px) scale(${k})`
    plane.current.style.setProperty('--up', clamp(0.95 / k, 1, 1.4))
    pane.current.scrollTo(Math.max(0, left), Math.max(0, top))
  }, [])

  // Brings a point of the sheet to a point of the window, at a given scale.
  const glide = useCallback(
    (k1, x, y, ax, ay, ms) => {
      cancelAnimationFrame(moving.current)
      const p = pane.current
      const { box: b, size: z } = now.current
      const k0 = zoom.current
      const keep = (v, room) => (k1 < 1 ? v : clamp(v, 0, Math.max(0, room)))
      const end = [keep(x * k1 - ax, b.w - z.w), keep(y * k1 - ay, b.h - z.h)]
      goal.current = { left: end[0], top: end[1] }
      if (!ms || isCalm()) return settle(k1, ...end)
      // the middle of the window, measured on the sheet, travels in a straight line
      const mid0 = [(p.scrollLeft - shift.current[0] + z.w / 2) / k0, (p.scrollTop - shift.current[1] + z.h / 2) / k0]
      const mid1 = [(end[0] + z.w / 2) / k1, (end[1] + z.h / 2) / k1]
      const t0 = performance.now()
      const step = (t) => {
        const q = smooth(clamp((t - t0) / ms, 0, 1))
        if (q >= 1) return settle(k1, ...end)
        const k = k0 * (k1 / k0) ** q
        settle(k, (mid0[0] + (mid1[0] - mid0[0]) * q) * k - z.w / 2, (mid0[1] + (mid1[1] - mid0[1]) * q) * k - z.h / 2)
        moving.current = requestAnimationFrame(step)
      }
      moving.current = requestAnimationFrame(step)
    },
    [settle]
  )
  const halt = () => cancelAnimationFrame(moving.current)

  const titleFoot = () => root.current.querySelector('header')?.getBoundingClientRect().bottom - root.current.getBoundingClientRect().top || 0

  // how far beside its stop a card stands: clear of the mark, and of a level name
  const beside = (stop) => {
    const { model: m } = now.current
    const way = m.rtl ? -1 : 1
    const ends = Math.max(...stop.ends.map((e) => (e[0] - stop.p[0]) * way))
    const l = stop.label
    return Math.max(ends + 48, l && !l.rot ? (l.cx - stop.p[0]) * way + l.w / 2 + 16 : 0)
  }

  const seek = useCallback(
    (id, withCard, ms) => {
      const { map: m, box: b, size: z, form: f, model: mo } = now.current
      const stop = m.stops.find((x) => x.id === id)
      const flip = (v) => (mo.rtl ? z.w - v : v)
      let [ax, ay] = [z.w / 2, z.h * 0.46]
      if (f === 'desktop') {
        // clear of the title block where the window is wide enough, and high enough for a long card
        if (withCard) {
          const l = stop.label
          const before = l && !l.rot ? l.w / 2 - (l.cx - stop.p[0]) * (mo.rtl ? -1 : 1) : 0
          ax = flip(clamp(Math.max((z.w - beside(stop) - CARD) / 2, 396 + Math.max(94, before)), 70, z.w - beside(stop) - CARD - 24))
          ay = clamp(z.h * 0.25, 90, 240)
        }
        else if (id === 'here') [ax, ay] = [flip(z.w * 0.665), z.h * 0.44]
      } else {
        const top = titleFoot()
        const foot = withCard ? cardRef.current?.offsetHeight || z.h * 0.5 : 64
        ax = flip(f === 'phone' ? z.w * 0.36 : z.w * 0.44)
        ay = top + (z.h - foot - top) * (withCard ? 0.5 : 0.52)
      }
      setFar(false)
      glide(1, stop.p[0] + b.x, stop.p[1] + b.y, ax, ay, ms)
    },
    [glide]
  )

  const whole = useCallback(
    (ms = 520) => {
      const { map: m, box: b, size: z, form: f, showKey: k } = now.current
      const [x0, y0, x1, y1] = m.edge
      const [w, h] = [x1 - x0, y1 - y0]
      const top = titleFoot() + 14
      const column = root.current.querySelector(`.${s.key}`)?.offsetWidth || 0
      const rtl = now.current.model.rtl
      // beside the title block and the key, or under the title block: whichever leaves the map larger
      const spots = f === 'desktop' ? [k ? null : [24, top, z.w - 24, z.h - 24], rtl ? [24, 84, z.w - Math.max(column, 380) - 40, z.h - 24] : [Math.max(column, 380) + 40, 84, z.w - 24, z.h - 24], k && [rtl ? 24 : column + 40, top, rtl ? z.w - column - 40 : z.w - 24, z.h - 24]] : [[14, top, z.w - 14, z.h - 70]]
      const best = spots
        .filter(Boolean)
        .map((r) => ({ r, k: Math.min(1, (r[2] - r[0]) / w, (r[3] - r[1]) / h) }))
        .sort((p, q) => q.k - p.k)[0]
      setCard(null)
      setFar(true)
      if (f !== 'desktop') setKeyOpen(null)
      // the sheet must be free to lie where it is wanted, so it is placed by its own middle
      glide(best.k, (x0 + x1) / 2 + b.x, (y0 + y1) / 2 + b.y, (best.r[0] + best.r[2]) / 2, (best.r[1] + best.r[3]) / 2, ms)
    },
    [glide]
  )

  /* ---------- travelling ---------- */

  const describe = useCallback(
    (x) => {
      const names = x.lines.map((i) => model.lines[i].name)
      const on = x.kind === 'here' ? 'You are here' : x.kind === 'next' ? 'Not built yet' : names.length > 1 ? `${names.join(' and ')} share this stop` : names[0]
      return [x.name, x.when, on].filter(Boolean).join(', ')
    },
    [model]
  )

  const travel = useCallback(
    (id, { line, open: wanted = true, focus } = {}) => {
      const { model: m, map: mp, sel: was, inks: had, form: f } = now.current
      const x = m.byId[id]
      // a résumé that is only a name has nothing to put on a card
      const open = wanted && Boolean(m.lines.length || x.kind !== 'here' || x.role || x.where || x.summary || x.why || x.how || m.groups.length)
      const on = line ?? (x.lines.includes(was.line) ? was.line : (x.meets.find((q) => q.own)?.line ?? x.lines[0] ?? null))
      const calm = isCalm()
      clearTimeout(timers.current.card)
      let ms = 0
      if (on !== null && !calm) {
        // at the very first stop the pen is at least set down
        const to = Math.max(4, mp.lines[on].at[id] ?? mp.lines[on].len)
        const from = had[on]?.to || 0
        if (to > from + 1) {
          ms = Math.round(clamp((to - from) / SPEED, 260, 1500))
          setInks((q) => ({ ...q, [on]: { id, from, to, ms } }))
        }
      }
      setSel({ id, line: on })
      const l = on === null ? null : m.lines[on]
      const others = x.lines.filter((i) => i !== on)
      setSaid(`${l ? `${l.name}, stop ${l.stops.indexOf(id) + 1} of ${l.stops.length}. ` : ''}${describe(x)}.${others.length ? ' Up and down arrows change the line.' : ''}`)
      if (f !== 'desktop') {
        setKeyOpen(null)
        setLineOpen(null)
      }
      seek(id, open, Math.max(420, ms))
      if (open) {
        focusCard.current = focus === 'card'
        timers.current.card = setTimeout(() => setCard({ id, line: on }), calm ? 0 : Math.max(380, ms))
      }
      if (focus === 'stop') plane.current.querySelector(`[data-stop="${id}"]`)?.focus({ preventScroll: true })
    },
    [seek, describe]
  )

  const close = useCallback(() => {
    clearTimeout(timers.current.card)
    const inside = cardRef.current?.contains(document.activeElement)
    setCard(null)
    if (inside) plane.current.querySelector(`[data-stop="${now.current.sel.id}"]`)?.focus({ preventScroll: true })
  }, [])

  // The card stands on the sheet beside its stop. On narrow screens it is a sheet of its own at the foot.
  useIsoLayoutEffect(() => {
    if (!card || !map) return
    if (form === 'desktop') {
      // The strip at the head of the card is laid on the line itself, so that the line seems to run through it.
      const stop = map.stops.find((x) => x.id === card.id)
      const h = cardRef.current.offsetHeight
      const x = stop.p[0] + box.x
      const y = (stop.spots.find((q) => q.line === card.line)?.p || stop.p)[1] + box.y
      const top = goal.current.top + clamp(y - goal.current.top - STRIP, 16, size.h - h - 16)
      setCardAt({ left: model.rtl ? x - beside(stop) - CARD : x + beside(stop), top })
    } else {
      setCardAt(null)
      seek(card.id, true, 260)
    }
    if (focusCard.current) cardRef.current.querySelector('h2')?.focus({ preventScroll: true })
    focusCard.current = false
  }, [card, map, form, box, size, model, seek])

  /* ---------- setting up ---------- */

  useIsoLayoutEffect(() => {
    const el = root.current
    const measure = () => setSize((z) => (z && z.w === el.clientWidth && z.h === window.innerHeight ? z : { w: el.clientWidth, h: window.innerHeight }))
    measure()
    let t
    const later = () => {
      clearTimeout(t)
      t = setTimeout(measure, 120)
    }
    window.addEventListener('resize', later)
    return () => {
      clearTimeout(t)
      window.removeEventListener('resize', later)
    }
  }, [])

  // a new sheet: the same stop stays in sight, and the ink reaches as far as it did
  useIsoLayoutEffect(() => {
    if (!map) return
    setInks((q) => Object.fromEntries(Object.entries(q).map(([i, k]) => [i, { ...k, from: 0, to: Math.max(4, map.lines[i].at[k.id] ?? map.lines[i].len), ms: 0 }])))
    zoom.current = 1
    root.current.style.setProperty('--foot', `${Math.round(titleFoot())}px`)
    seek(now.current.sel.id, Boolean(now.current.card), 0)
  }, [map, box, seek])

  // once: the first line is drawn to "you are here", and the marker closes about it
  useEffect(() => {
    if (!live) return
    const { map: m, model: mo } = now.current
    const full = (i) => ({ id: 'here', from: 0, to: m.lines[i].len, ms: 0 })
    if (isCalm()) {
      setInks(Object.fromEntries(mo.lines.map((l) => [l.i, { ...full(l.i), id: 'end' }])))
      setClosed(true)
      return
    }
    if (!mo.lines.length) return setClosed(true)
    const to = m.lines[mo.trunk].at.here
    const ms = settings?.opening === false ? 0 : Math.round(clamp(to / SPEED, 500, 2000))
    const t = [
      setTimeout(() => setInks((q) => (q[mo.trunk] ? q : { ...q, [mo.trunk]: { id: 'here', from: 0, to, ms } })), ms ? 220 : 0),
      setTimeout(() => setClosed(true), ms ? 220 + ms : 0),
    ]
    return () => t.forEach(clearTimeout)
  }, [live, settings])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--paper')
    const kept = timers.current
    return () => {
      document.body.style.background = before
      cancelAnimationFrame(moving.current)
      clearTimeout(kept.card)
    }
  }, [])

  /* ---------- hands ---------- */

  const onDown = (e) => {
    halt()
    if (e.pointerType !== 'mouse' || e.button || e.target.closest(`.${s.card}`)) return
    drag.current = { x: e.clientX, y: e.clientY, left: pane.current.scrollLeft, top: pane.current.scrollTop, on: false }
  }
  const onMove = (e) => {
    const d = drag.current
    if (!d || d.done) return
    const [dx, dy] = [e.clientX - d.x, e.clientY - d.y]
    if (!d.on && Math.hypot(dx, dy) < 5) return
    if (!d.on) {
      d.on = true
      pane.current.setPointerCapture(e.pointerId)
      pane.current.dataset.drag = ''
    }
    pane.current.scrollTo(d.left - dx, d.top - dy)
  }
  const onUp = () => {
    if (!drag.current) return
    drag.current.done = true
    delete pane.current.dataset.drag
  }
  // the click that ends a drag is not a choice
  const onClickCapture = (e) => {
    const dragged = drag.current?.on
    drag.current = null
    if (dragged) {
      e.stopPropagation()
      e.preventDefault()
    }
  }
  const onPaper = (e) => {
    if (e.target.closest('button, a') || e.target.closest(`.${s.card}`)) return
    if (far) {
      // from far off a press goes down to that place
      const r = pane.current.getBoundingClientRect()
      const p = plane.current.getBoundingClientRect()
      const k = zoom.current
      setFar(false)
      glide(1, (e.clientX - p.left) / k, (e.clientY - p.top) / k, e.clientX - r.left, e.clientY - r.top, 420)
    } else close()
  }

  const onKeys = (e) => {
    if (!e.target.closest('[data-stop]') || e.altKey || e.ctrlKey || e.metaKey) return
    const x = model.byId[sel.id]
    const list = sel.line === null ? model.stops.map((q) => q.id) : model.lines[sel.line].stops
    const along = { ArrowLeft: model.rtl ? 1 : -1, ArrowRight: model.rtl ? -1 : 1 }[e.key]
    const across = { ArrowUp: -1, ArrowDown: 1 }[e.key]
    if (along) {
      e.preventDefault()
      const to = list[list.indexOf(sel.id) + along]
      if (to) travel(to, { line: sel.line, open: Boolean(card), focus: 'stop' })
    } else if (across && x.lines.length > 1) {
      e.preventDefault()
      const to = x.lines[(x.lines.indexOf(sel.line) + across + x.lines.length) % x.lines.length]
      travel(sel.id, { line: to, open: Boolean(card), focus: 'stop' })
    } else if (across) e.preventDefault()
  }

  const back = (name) => requestAnimationFrame(() => bar.current?.querySelector(`[data-do="${name}"]`)?.focus({ preventScroll: true }))
  const closeLine = () => {
    setLineOpen(null)
    back('line')
  }
  const onEscape = (e) => {
    if (e.key !== 'Escape') return
    if (lineOpen !== null) closeLine()
    else if (form !== 'desktop' && keyOpen) {
      setKeyOpen(false)
      back('key')
    } else if (card) close()
  }

  const showLine = (i) => {
    if (form !== 'desktop') {
      setKeyOpen(null)
      setCard(null)
    }
    setLineOpen(i)
    requestAnimationFrame(() => root.current.querySelector(`.${s.lineView} h2`)?.focus({ preventScroll: true }))
  }
  const pick = (n) => {
    if (picked === n) return setPicked(null)
    setPicked(n)
    if (form !== 'desktop') setKeyOpen(null)
    // step back when a stop that uses the skill is out of sight
    const at = model.groups.find((g) => g.symbol === n).at
    const p = pane.current
    const [x0, y0] = [p.scrollLeft / zoom.current, p.scrollTop / zoom.current]
    const hidden = map.stops.some((q) => at[q.id] && (q.p[0] + box.x < x0 + 30 || q.p[0] + box.x > x0 + size.w / zoom.current - 30 || q.p[1] + box.y < y0 + 30 || q.p[1] + box.y > y0 + size.h / zoom.current - 60))
    if (hidden || form !== 'desktop') whole()
  }

  const toList = () => {
    setCard(null)
    setLineOpen(null)
    setMode('list')
    requestAnimationFrame(() => {
      window.scrollTo(0, 0)
      root.current.querySelector(`.${s.back}`)?.focus({ preventScroll: true })
    })
  }
  const toMap = () => {
    setMode('map')
    requestAnimationFrame(() => {
      seek(now.current.sel.id, false, 0)
      back('list')
    })
  }

  /* ---------- the page ---------- */

  const c = settings?.colors || {}
  const style = {}
  if (HEX.test(c.paper || '')) style['--paper'] = c.paper
  if (HEX.test(c.ink || '')) style['--ink'] = c.ink
  const chosen = picked === null ? null : model.groups.find((g) => g.symbol === picked)
  const open = card && model.byId[card.id]

  return (
    <div
      ref={root}
      className={`${s.root} ${fonts}`}
      style={style}
      dir={model.rtl ? 'rtl' : 'ltr'}
      data-live={live ? '' : undefined}
      data-ready={live ? '' : undefined}
      data-form={form}
      data-mode={mode}
      data-far={far || undefined}
      data-card={card ? '' : undefined}
      data-tight={(form === 'desktop' && size?.w < 1000) || undefined}
      onKeyDown={live ? onEscape : undefined}
      suppressHydrationWarning
    >
      <script dangerouslySetInnerHTML={{ __html: MARK }} />
      <Title model={model} />

      {live && (
        <main className={s.map}>
          <div
            ref={pane}
            className={s.pane}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onClickCapture={onClickCapture}
            onClick={onPaper}
            onWheel={halt}
            onTouchStart={halt}
            onDragStart={(e) => e.preventDefault()}
          >
            <div ref={pad} className={s.pad} style={{ width: box.w, height: box.h }}>
              <div ref={plane} className={s.plane} style={{ width: box.w, height: box.h }}>
                <span className={s.folds} aria-hidden="true" />
                <Drawing map={map} model={model} inks={inks} closed={closed} box={box} />
                <Tabs map={map} model={model} box={box} />
                <div role="group" aria-label="Map. Left and right arrows travel along a line, up and down change the line at a shared stop, Enter opens the stop." onKeyDown={onKeys}>
                  {map.stops.map((x) => (
                    <Stop
                      key={x.id}
                      stop={x}
                      map={map}
                      model={model}
                      inks={inks}
                      box={box}
                      current={sel.id === x.id}
                      picked={chosen ? Boolean(chosen.at[x.id]) : null}
                      describe={describe}
                      onPick={(id, e) => travel(id, { focus: e.detail === 0 ? 'card' : undefined })}
                    />
                  ))}
                </div>
                {open && form === 'desktop' && (
                  <Card ref={cardRef} stop={open} line={card.line === null ? null : model.lines[card.line]} model={model} travel={(id) => travel(id)} change={(i) => travel(card.id, { line: i })} close={close} style={cardAt || { opacity: 0 }} />
                )}
              </div>
            </div>
          </div>

          {open && form !== 'desktop' && <Card ref={cardRef} stop={open} line={card.line === null ? null : model.lines[card.line]} model={model} travel={(id) => travel(id)} change={(i) => travel(card.id, { line: i })} close={close} />}

          {showKey && (
            <Key
              model={model}
              crossed={map.crossings.length > 0}
              picked={picked}
              pick={pick}
              showLine={showLine}
              close={() => {
                setKeyOpen(false)
                back('key')
              }}
            />
          )}

          {lineOpen !== null && <LineView model={model} line={lineOpen} show={setLineOpen} here={sel.id} close={closeLine} travel={(id, line, e) => travel(id, { line, focus: e.detail === 0 ? 'card' : undefined })} />}

          <div ref={bar} className={s.bar} role="group" aria-label="The map">
            <button type="button" data-do="key" aria-expanded={showKey} onClick={() => (form !== 'desktop' && !showKey ? (setCard(null), setLineOpen(null), setKeyOpen(true)) : setKeyOpen(!showKey))}>
              Key
            </button>
            {model.lines.length > 0 && (
              <button type="button" data-do="line" aria-expanded={lineOpen !== null} onClick={() => (lineOpen === null ? showLine(sel.line ?? model.trunk) : setLineOpen(null))}>
                Line view
              </button>
            )}
            <button type="button" data-do="far" aria-pressed={far} onClick={() => (far ? seek(sel.id, false, 520) : whole())}>
              {far ? 'Close up' : 'Whole map'}
            </button>
            <button type="button" data-do="list" onClick={toList}>
              As a list
            </button>
          </div>

          {chosen && (
            <p className={s.chosen} role="status">
              <span dir="auto">
                <b>{chosen.name}</b> is named at {Object.keys(chosen.at).length} {Object.keys(chosen.at).length === 1 ? 'stop' : 'stops'}
              </span>
              <button type="button" onClick={() => setPicked(null)}>
                Clear
              </button>
            </p>
          )}
          <p className={s.quiet} aria-live="polite">
            {said}
          </p>
        </main>
      )}

      <Lists
        model={model}
        quiet={live && mode === 'map'}
        back={
          live && mode === 'list' ? (
            <button type="button" className={s.back} onClick={toMap}>
              Back to the map
            </button>
          ) : null
        }
      />
    </div>
  )
}
