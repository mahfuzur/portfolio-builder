import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Hanken_Grotesk, Noto_Sans, Noto_Sans_Arabic, Noto_Sans_Hebrew, Share_Tech_Mono } from 'next/font/google'
import { Copper, Parts } from './Art'
import Card from './Card'
import { Index, Sheet } from './List'
import { makeBoard } from './layout'
import { connectedTo, makeModel } from './model'
import { along, beam, lightFrom, rest, trail, wiresAt } from './trails'
import s from './board.module.css'

const silk = Share_Tech_Mono({ subsets: ['latin'], weight: '400', adjustFontFallback: false, variable: '--cb-silk' })
const text = Hanken_Grotesk({ subsets: ['latin', 'latin-ext'], adjustFontFallback: false, variable: '--cb-text' })
// for names and texts in other scripts; a browser fetches these only when it meets such letters
const noto = Noto_Sans({ subsets: ['cyrillic', 'greek', 'devanagari'], preload: false, adjustFontFallback: false, variable: '--cb-noto' })
const arabic = Noto_Sans_Arabic({ subsets: ['arabic'], preload: false, adjustFontFallback: false, variable: '--cb-arabic' })
const hebrew = Noto_Sans_Hebrew({ subsets: ['hebrew'], preload: false, adjustFontFallback: false, variable: '--cb-hebrew' })
const fonts = [silk, text, noto, arabic, hebrew].map((f) => f.variable).join(' ')

const COLORS = ['mask', 'under', 'copper', 'legend', 'pulse', 'lamp']
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const DOCK = 392 // the width a docked card takes, with its margins
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (v, a, b) => Math.min(Math.max(a, b), Math.max(a, v))
const smooth = (t) => t * t * (3 - 2 * t)

// How large a board is asked for: about a screen and a half each way, less when there is little to put on it.
// Rounded, so that a small change of the window does not have the board routed again.
function sizeFor(vw, vh, count) {
  const form = vw < 640 ? 'phone' : vw < 1080 ? 'tablet' : 'desktop'
  const much = clamp((count - 2) / 14, 0, 1)
  const up = (px) => Math.ceil(px / 120) * 10
  return { form, w: form === 'desktop' ? up(clamp(vw, 1200, 2600) * (1.2 + 0.3 * much)) : 0, h: up(clamp(vh, 480, 1600) * (1.2 + 0.3 * much)) }
}

/* ------------------------------------------------------------------ light */

const Light = memo(function Light({ board, beams, className }) {
  return (
    <svg className={`${s.layer} ${className || ''}`} width={board.w} height={board.h} viewBox={`0 0 ${board.w} ${board.h}`} aria-hidden="true">
      {beams.map((b, i) => (
        <g key={i} className={b.faint ? s.faint : undefined} style={{ '--len': `${b.len.toFixed(0)}px`, '--ms': `${b.ms.toFixed(0)}ms`, '--at': `${b.start.toFixed(0)}ms` }}>
          <path d={b.d} className={s.wake} />
          <path d={b.d} className={s.halo} />
          <path d={b.d} className={s.bolt} />
        </g>
      ))}
    </svg>
  )
})

/* ------------------------------------------------------------------ parts, as buttons */

const LABEL = {
  me: (p) => <span className={s.initials}>{p.initials}</span>,
  job: (p) => (
    <>
      <b dir="auto">{p.name}</b>
      {p.role && <span dir="auto">{p.role}</span>}
      {p.when && <i dir="ltr">{p.when}</i>}
    </>
  ),
  project: (p) => (
    <>
      <b dir="auto">{p.name}</b>
      {p.when && <i dir="ltr">{p.when}</i>}
    </>
  ),
  side: (p) => (
    <>
      <b dir="auto">{p.name}</b>
      <i>Side project</i>
    </>
  ),
  skill: (p) => <b dir="auto">{p.name}</b>,
  study: (p) => (
    <>
      <b dir="auto">{p.name}</b>
      {p.role && <span dir="auto">{p.role}</span>}
      {p.when && <i dir="ltr">{p.when}</i>}
    </>
  ),
  link: (p) => <b dir="auto">{p.name}</b>,
}

function Part({ part, spot, live, model, on, peek, at, beat }) {
  const near = connectedTo(model, part.id)
  // education is its drum and the legend printed next to it
  const w = part.kind === 'study' ? 336 : spot.w
  const x = part.kind === 'study' && model.rtl ? spot.x + spot.w - w : spot.x
  const props = {
    className: s.part,
    'data-part': part.id,
    'data-kind': part.kind,
    'data-right': spot.right || undefined,
    'data-on': on || undefined,
    'data-peek': peek || undefined,
    // two names for one animation, so that it starts afresh each time the light sets out
    'data-lit': at === undefined ? undefined : beat % 2 ? 'a' : 'b',
    style: { left: x, top: spot.y, width: w, height: spot.h, '--at': at === undefined ? undefined : `${at.toFixed(0)}ms` },
    'aria-label': [part.name, part.kind === 'me' ? '' : part.role, part.when].filter(Boolean).join(', '),
    'aria-describedby': `w-${part.id}`,
  }
  return (
    <li>
      {live ? (
        <button type="button" {...props}>{LABEL[part.kind](part)}</button>
      ) : (
        <a href={`#e-${part.id}`} {...props}>{LABEL[part.kind](part)}</a>
      )}
      <span id={`w-${part.id}`} hidden>{near ? `Connected to: ${near}` : 'No connections'}</span>
    </li>
  )
}

/* ------------------------------------------------------------------ the page */

export default function CircuitBoard({ resume, settings }) {
  const model = useMemo(() => makeModel(resume, settings), [resume, settings])
  const count = model.list.length
  const [view, setView] = useState(() => sizeFor(1280, 800, count))
  const board = useMemo(() => makeBoard(model, view), [model, view])
  const [live, setLive] = useState(false) // false: the plain page the server sends
  const [active, setActive] = useState(null) // { id, held, side, beat }
  const [trace, setTrace] = useState(null) // light run ahead of the pointer along a wire
  const [ride, setRide] = useState(null) // light that the view is following
  const [peek, setPeek] = useState(null) // a name pointed at on the card
  const [power, setPower] = useState('off') // off, run, on
  const [list, setList] = useState(false)

  const root = useRef(null)
  const bench = useRef(null)
  const plane = useRef(null)
  const card = useRef(null)
  const tag = useRef(null)
  const frame = useRef(null)
  const listButton = useRef(null)
  const now = useRef({})
  const moving = useRef(0)
  const beat = useRef(0)
  const after = useRef({}) // what to do once the card has been drawn
  const mouse = useRef({ x: 0, y: 0, over: null, timer: 0, wire: '', since: 0, drag: null, dragged: false })
  now.current = { model, board, active, ride, trace, view, list }

  const light = useMemo(() => (active && model.byId[active.id] ? lightFrom(model, board, active.id) : null), [active, model, board])
  const shown = ride || trace || light

  /* ---------- where the view is ---------- */

  const sheetUp = () => {
    const r = root.current
    return r.clientWidth < 1080 && r.clientHeight > 520
  }
  // the part of the window that no card covers
  const clear = useCallback((side) => {
    const w = root.current.clientWidth
    const h = root.current.clientHeight
    if (side && sheetUp()) return { x0: 0, x1: w, y0: 56, y1: h - (card.current?.offsetHeight || h * 0.46) }
    const dock = Math.min(DOCK, w * 0.5)
    return { x0: side === 'left' ? dock : 0, x1: side === 'right' ? w - dock : w, y0: 0, y1: h }
  }, [])

  const stop = () => cancelAnimationFrame(moving.current)
  // brings a point of the board to the middle of what can be seen
  const glide = useCallback(
    (x, y, side, quick) => {
      stop()
      const b = bench.current
      const c = clear(side)
      const tx = x + plane.current.offsetLeft - (c.x0 + c.x1) / 2
      const ty = y + plane.current.offsetTop - (c.y0 + c.y1) / 2
      if (quick || isCalm()) return b.scrollTo(tx, ty)
      const [x0, y0, t0] = [b.scrollLeft, b.scrollTop, performance.now()]
      const step = (t) => {
        const k = smooth(clamp((t - t0) / 480, 0, 1))
        b.scrollTo(x0 + (tx - x0) * k, y0 + (ty - y0) * k)
        if (k < 1) moving.current = requestAnimationFrame(step)
      }
      moving.current = requestAnimationFrame(step)
    },
    [clear]
  )

  const seat = (id) => {
    const p = now.current.board.spots[id]
    const [ox, oy] = [plane.current.offsetLeft - bench.current.scrollLeft, plane.current.offsetTop - bench.current.scrollTop]
    return { x0: p.x + ox, x1: p.x + p.w + ox, y0: p.y + oy, y1: p.y + p.h + oy, cx: p.x + p.w / 2, cy: p.y + p.h / 2 }
  }

  /* ---------- choosing a part ---------- */

  const select = useCallback((id, { held = false, bring = false, focus = false, keepSide = false } = {}) => {
    const { active: was, model: m } = now.current
    let side = was?.side || (m.rtl ? 'left' : 'right')
    if (!sheetUp() && !keepSide) {
      // the card docks on the side the part is not on
      const w = root.current.clientWidth
      const p = seat(id)
      if (side === 'right' && p.x1 > w - DOCK && p.x0 > DOCK) side = 'left'
      else if (side === 'left' && p.x0 < DOCK && p.x1 < w - DOCK) side = 'right'
    }
    clearTimeout(mouse.current.timer)
    after.current = { bring, focus }
    setTrace(null)
    setRide(null)
    setPeek(null)
    setActive({ id, held, side, beat: ++beat.current })
  }, [])

  const close = useCallback(() => {
    const { active: was } = now.current
    if (!was) return
    stop()
    if (card.current?.contains(document.activeElement)) root.current.querySelector(`[data-part="${was.id}"]`)?.focus({ preventScroll: true })
    setRide(null)
    setActive(null)
  }, [])

  // once the card stands there: is the part still in sight, and does the reader go to the card?
  useIsoLayoutEffect(() => {
    if (!active || !live) return
    const { bring, focus } = after.current
    after.current = {}
    if (bring) {
      const p = seat(active.id)
      const c = clear(active.side)
      if (p.x0 < c.x0 + 24 || p.x1 > c.x1 - 24 || p.y0 < c.y0 + 24 || p.y1 > c.y1 - 24) glide(p.cx, p.cy, active.side)
    }
    if (focus) card.current?.querySelector('h2')?.focus({ preventScroll: true })
  }, [active, live, clear, glide])

  // The view goes along with the light, a moment behind it, and opens the part it reaches.
  const follow = useCallback(
    (from, to, focus = false) => {
      const { model: m, board: b, active: was } = now.current
      const pts = trail(m, b, from, to)
      if (!pts || isCalm()) return select(to, { held: true, bring: true, focus })
      stop()
      const q = beam(pts)
      const side = was?.side || (m.rtl ? 'left' : 'right')
      // a long way round takes a little less time than it should, a short hop a little more
      q.ms = clamp(q.ms, 550, 1900)
      setTrace(null)
      setRide({ beams: [q], arrive: { [to]: q.ms }, beat: ++beat.current })
      const el = bench.current
      const c = clear(was ? side : null)
      const [x0, y0, t0] = [el.scrollLeft, el.scrollTop, performance.now()]
      const [ox, oy] = [plane.current.offsetLeft - (c.x0 + c.x1) / 2, plane.current.offsetTop - (c.y0 + c.y1) / 2]
      const LAG = 220
      const step = (t) => {
        const run = t - t0
        const [px, py] = along(pts, (q.len * clamp(run - LAG, 0, q.ms)) / q.ms)
        const k = smooth(clamp(run / 520, 0, 1))
        el.scrollTo(x0 + (px + ox - x0) * k, y0 + (py + oy - y0) * k)
        if (run < q.ms + LAG) moving.current = requestAnimationFrame(step)
        else select(to, { held: true, bring: true, focus })
      }
      moving.current = requestAnimationFrame(step)
    },
    [clear, select]
  )

  /* ---------- the pointer ---------- */

  const spotOf = (e) => {
    const r = plane.current.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }

  // a part answers once the pointer rests on it, not when it is only passed over
  const rests = (id) => {
    const m = mouse.current
    clearTimeout(m.timer)
    m.over = id
    if (!id) return
    let [x, y] = [m.x, m.y]
    const look = () => {
      if (m.over !== id || m.drag) return
      if (Math.hypot(m.x - x, m.y - y) > 9) {
        ;[x, y] = [m.x, m.y]
        m.timer = setTimeout(look, 60)
      } else if (!now.current.active?.held && !now.current.ride && now.current.active?.id !== id) select(id)
    }
    m.timer = setTimeout(look, 60)
  }

  const onMove = (e) => {
    if (e.pointerType !== 'mouse') return
    const m = mouse.current
    const step = [e.clientX - m.x, e.clientY - m.y]
    m.x = e.clientX
    m.y = e.clientY
    if (m.drag) {
      const [dx, dy] = [e.clientX - m.drag.x, e.clientY - m.drag.y]
      if (!m.dragged && Math.hypot(dx, dy) < 5) return
      if (!m.dragged) {
        m.dragged = true
        bench.current.setPointerCapture(e.pointerId)
        bench.current.dataset.drag = ''
        setTrace(null)
      }
      bench.current.scrollTo(m.drag.left - dx, m.drag.top - dy)
      return
    }
    const over = e.target.closest?.('[data-part]')?.dataset.part || null
    if (over !== m.over) rests(over)
    if (over || active?.held || ride) {
      m.wire = ''
      if (trace) setTrace(null)
      return
    }
    // along the copper
    const hits = wiresAt(board, ...spotOf(e), 9)
    if (!hits) {
      m.wire = ''
      if (trace) setTrace(null)
      return
    }
    const best = hits[0]
    const push = step[0] * best.dir[0] + step[1] * best.dir[1]
    const name = hits.map((h) => h.pair.id).join()
    if (m.wire !== name) {
      m.wire = name
      m.since = performance.now()
      m.onward = push >= 0
    }
    const onward = Math.abs(push) > 1.2 ? push > 0 : m.onward
    if (tag.current) tag.current.style.transform = `translate(${e.clientX - root.current.getBoundingClientRect().left}px, ${e.clientY - root.current.getBoundingClientRect().top}px)`
    if (trace?.name === name && trace.onward === onward) return
    if (performance.now() - m.since < 40) return
    m.onward = onward
    const goes = onward ? hits : [best]
    const beams = goes.map((h) => beam(rest(h, onward)))
    const ends = goes.map((h) => (onward ? h.pair.b : h.pair.a))
    setTrace({
      name,
      onward,
      beams,
      arrive: Object.fromEntries(ends.map((id, i) => [id, beams[i].ms])),
      beat: ++beat.current,
      from: onward ? [best.pair.a] : hits.map((h) => h.pair.b),
      to: ends,
      x: e.clientX - root.current.getBoundingClientRect().left,
      y: e.clientY - root.current.getBoundingClientRect().top,
      flip: e.clientX - root.current.getBoundingClientRect().left > root.current.clientWidth * 0.55,
    })
  }

  const onDown = (e) => {
    stop()
    const m = mouse.current
    m.dragged = false
    if (e.pointerType !== 'mouse' || e.button) return
    m.drag = { x: e.clientX, y: e.clientY, left: bench.current.scrollLeft, top: bench.current.scrollTop }
  }
  const onUp = () => {
    mouse.current.drag = null
    delete bench.current.dataset.drag
  }

  const onClick = (e) => {
    const m = mouse.current
    if (m.dragged) {
      m.dragged = false
      return
    }
    const part = e.target.closest?.('[data-part]')?.dataset.part
    if (part) return select(part, { held: true, bring: true, focus: e.detail === 0, keepSide: active?.id === part })
    const touch = !window.matchMedia('(hover: hover)').matches
    const hits = wiresAt(board, ...spotOf(e), touch ? 16 : 9)
    if (!hits) return close()
    const h = hits[0]
    const onward = trace ? trace.onward : h.at < h.pair.len / 2
    follow(onward ? h.pair.a : h.pair.b, onward ? h.pair.b : h.pair.a)
  }

  const onFocus = (e) => {
    const id = e.target.dataset?.part
    if (id && e.target.matches(':focus-visible') && active?.id !== id) select(id, { bring: true })
  }

  const onKey = (e) => {
    if (e.key === 'Escape') {
      if (list) closeList()
      else close()
      return
    }
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (!way || list || e.altKey || e.ctrlKey || e.metaKey || card.current?.contains(e.target)) return
    e.preventDefault()
    stop()
    bench.current.scrollBy({ left: way[0] * 140, top: way[1] * 140, behavior: isCalm() ? 'auto' : 'smooth' })
  }
  now.current.onKey = onKey

  const closeList = () => {
    setList(false)
    requestAnimationFrame(() => listButton.current?.focus({ preventScroll: true }))
  }
  const pick = (id) => {
    setList(false)
    select(id, { held: true, bring: true, focus: true })
  }

  /* ---------- setting up ---------- */

  useIsoLayoutEffect(() => {
    const el = root.current
    let timer
    const measure = () => {
      const next = sizeFor(el.clientWidth, window.innerHeight, count)
      setView((v) => (v.form === next.form && v.w === next.w && v.h === next.h ? v : next))
    }
    measure()
    setLive(true)
    const later = () => {
      clearTimeout(timer)
      timer = setTimeout(measure, 180)
    }
    window.addEventListener('resize', later)
    const key = (e) => now.current.onKey(e)
    window.addEventListener('keydown', key)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('resize', later)
      window.removeEventListener('keydown', key)
    }
  }, [count])

  // the opening view: the middle of the board, with room at the side for the card
  const drawFrame = useCallback(() => {
    const [b, p] = [bench.current, plane.current]
    const f = frame.current
    if (!f) return
    f.setAttribute('x', b.scrollLeft - p.offsetLeft)
    f.setAttribute('y', b.scrollTop - p.offsetTop)
    f.setAttribute('width', b.clientWidth)
    f.setAttribute('height', b.clientHeight)
  }, [])
  const home = useCallback(
    (quick) => {
      const wide = root.current.clientWidth >= 1080
      glide(board.view.x, board.view.y, wide ? (model.rtl ? 'left' : 'right') : null, quick)
    },
    [board, model, glide]
  )
  useIsoLayoutEffect(() => {
    if (!live) return
    const { active: a } = now.current
    if (a) glide(seat(a.id).cx, seat(a.id).cy, a.side, true)
    else home(true)
    drawFrame()
  }, [live, board, home, drawFrame, glide])

  // power-on: once, when the page opens
  useEffect(() => {
    if (!live) return
    if (settings?.powerOn === false || isCalm()) return setPower('on')
    const { board: b } = now.current
    const last = b.power[b.power.length - 1]
    const longest = Math.max(...b.power.map((q) => q.len))
    const lamp = 250 + (1700 * last.len) / longest
    setPower('run')
    const t = [setTimeout(() => setPower('lit'), lamp), setTimeout(() => setPower('on'), 2700)]
    return () => t.forEach(clearTimeout)
  }, [live, settings])
  const start = useMemo(() => {
    const longest = Math.max(...board.power.map((q) => q.len))
    return board.power.map((q) => ({ ...q, start: 250, ms: (1700 * q.len) / longest }))
  }, [board])

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--bench')
    return () => {
      document.body.style.background = before
      cancelAnimationFrame(moving.current)
      clearTimeout(mouse.current.timer)
    }
  }, [])

  const toMini = (e) => {
    if (e.type === 'pointermove' && !e.buttons) return
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId)
    const r = e.currentTarget.getBoundingClientRect()
    const side = active ? active.side : null
    glide(((e.clientX - r.left) / r.width) * board.w, ((e.clientY - r.top) / r.height) * board.h, side, e.type === 'pointermove')
  }

  /* ---------- the page ---------- */

  const style = Object.fromEntries(COLORS.filter((k) => HEX.test(settings?.colors?.[k] || '')).map((k) => [`--${k}`, settings.colors[k]]))
  const arrive = shown?.arrive || {}
  const tick = ride?.beat || trace?.beat || active?.beat || 0
  const seated = (list) =>
    list.map((p) => <Part key={p.id} part={p} spot={board.spots[p.id]} live={live} model={model} on={active?.id === p.id && !ride && !trace} peek={peek === p.id} at={arrive[p.id]} beat={tick} />)
  const names = (ids) => (ids.length > 2 ? `${model.byId[ids[0]].name} and ${ids.length - 1} more` : ids.map((id) => model.byId[id].name).join(' and '))
  const { legend } = board
  const role = model.me.role || model.me.where

  return (
    <div ref={root} className={`${s.root} ${fonts}`} style={style} data-live={live || undefined} data-rtl={model.rtl || undefined} data-form={board.form} data-power={power} data-card={active ? '' : undefined}>
      <main
        ref={bench}
        className={s.bench}
        inert={list}
        onScroll={drawFrame}
        onPointerMove={live ? onMove : undefined}
        onPointerDown={live ? onDown : undefined}
        onPointerUp={live ? onUp : undefined}
        onPointerCancel={live ? onUp : undefined}
        onPointerLeave={live ? () => (rests(null), setTrace(null)) : undefined}
        onClick={live ? onClick : undefined}
        onFocus={live ? onFocus : undefined}
        onWheel={stop}
        onDragStart={(e) => e.preventDefault()}
      >
        <div className={s.pad}>
          <div ref={plane} className={s.plane} style={{ width: board.w, height: board.h }} data-dim={shown ? '' : undefined}>
            <Copper board={board} />
            {live && power !== 'on' && power !== 'off' && <Light board={board} beams={start} className={s.start} />}
            {shown && <Light key={tick} board={board} beams={shown.beams} />}
            <Parts board={board} model={model} />

            <div className={s.legend} style={{ left: legend.x, top: legend.y, width: legend.w, minHeight: legend.h, '--name': `${legend.nameSize}px` }}>
              <p className={s.role} dir="auto">
                <span className={s.lamp} aria-hidden="true" />
                {role}
              </p>
              <h1 dir="auto" aria-label={model.me.name}>
                {legend.lines.map((l, i) => (
                  <span key={i}>{l}</span>
                ))}
              </h1>
              {model.me.line && <p className={s.line} dir="auto">{model.me.line}</p>}
              {live && model.wires.length > 0 && (
                <p className={s.hint} dir="ltr">
                  <span>Rest on any part to see what it is wired to.</span>
                  <span>Tap any part to see what it is wired to.</span>
                </p>
              )}
            </div>
            {board.titles.map((t, i) => (
              <p key={i} className={s.title} style={{ left: t.x, top: t.y, width: t.w }} aria-hidden="true">{t.text}</p>
            ))}
            {board.banks.map((b, i) => (
              <p key={i} className={s.bank} style={{ left: b.x, top: b.y, width: b.w }} aria-hidden="true" dir="auto">{b.title}</p>
            ))}

            <ul aria-label="The person">{seated([model.me])}</ul>
            {model.jobs.length > 0 && <ul aria-label="Work">{seated(model.jobs)}</ul>}
            {model.boxes.length + model.side.length > 0 && <ul aria-label="Projects">{seated([...model.boxes, ...model.side])}</ul>}
            {model.banks.map((b, i) => (
              <ul key={i} aria-label={`Skills: ${b.title}`}>{seated(b.items)}</ul>
            ))}
            {model.studies.length > 0 && <ul aria-label="Education">{seated(model.studies)}</ul>}
            {model.contact.length > 0 && <ul aria-label="Contact">{seated(model.contact)}</ul>}
          </div>
        </div>
      </main>

      {live && (
        <>
          {trace && (
            <p ref={tag} className={s.tag} style={{ transform: `translate(${trace.x}px, ${trace.y}px)` }} data-flip={trace.flip || undefined}>
              <span dir="auto">{names(trace.from)}</span>
              <svg width="22" height="10" viewBox="0 0 22 10" aria-hidden="true"><path d="M0 5h20M15.5 1L20 5l-4.5 4" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
              <span dir="auto">{names(trace.to)}</span>
            </p>
          )}
          {active && <Card ref={card} part={model.byId[active.id]} model={model} held={active.held} side={active.side} onClose={close} onGo={follow} onHover={setPeek} />}
          <div className={s.tools} inert={list}>
            <button ref={listButton} type="button" onClick={() => setList(true)}>Parts list</button>
            <button type="button" onClick={() => (setActive(null), home())}>Centre</button>
          </div>
          <svg className={s.mini} style={{ aspectRatio: `${board.w} / ${board.h}` }} viewBox={`0 0 ${board.w} ${board.h}`} onPointerDown={toMini} onPointerMove={toMini} aria-hidden="true">
            <path d={board.outline} />
            {model.list.map((p) => {
              const q = board.spots[p.id]
              const small = p.kind === 'skill'
              return <rect key={p.id} x={q.x} y={q.y + (small ? 10 : 0)} width={small ? q.w - 40 : q.w} height={small ? 28 : q.h} data-kind={p.kind} data-on={active?.id === p.id || arrive[p.id] !== undefined || undefined} />
            })}
            <rect ref={frame} className={s.frame} />
          </svg>
          {list && <Index model={model} onPick={pick} onClose={closeList} />}
        </>
      )}
      <Sheet model={model} />
    </div>
  )
}
