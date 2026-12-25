import { Fragment, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { plainUrl } from '../../lib/format'
import { makeCamera } from './camera'
import { fontVars } from './fonts'
import { buildModel } from './model'
import { layoutSheet } from './sheet'
import s from './blueprint.module.css'

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const COLORS = ['sheet', 'border', 'line', 'grid', 'fold', 'highlight']
const ORDER = ['outer', 'floor', 'hatch', 'thin', 'centre', 'dash', 'dim', 'line', 'wall']
const useBrowserLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Lettering that turns to a plain ruled line when it is too small to read, as drawing offices do.
const T = ({ children, dir }) => (
  <span className={s.t} dir={dir}>
    {children}
  </span>
)

const Lines = ({ layers, className }) =>
  ORDER.filter((k) => layers?.[k]).map((k) => <path key={k} className={`${s[k]} ${className || ''}`} d={layers[k].d} style={{ '--n': Math.ceil(layers[k].n) + 2 }} />)

// a caption in English must not decide the direction of the text after it
const dirOf = (text) => (/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(text) ? 'rtl' : 'ltr')

export default function Blueprint({ resume, settings }) {
  // the clock is read only in the browser: it is what a job without an end date is measured against
  const [now, setNow] = useState(null)
  const m = useMemo(() => buildModel(resume, settings, now), [resume, settings, now])
  const [layout, setLayout] = useState(null)
  const [list, setList] = useState(false)
  const [here, setHere] = useState('')

  const root = useRef(null)
  const stage = useRef(null)
  const sheet = useRef(null)
  const cam = useRef(null)
  const plan = useRef(null) // the layout, for the camera
  const inked = useRef(new Set())
  const opened = useRef(false)
  const listButton = useRef(null)
  const listBox = useRef(null)
  const clip = useId()

  // every drawing on the sheet, in reading order: [frame, name]
  const drawings = useMemo(
    () =>
      [
        m.notes.length && ['notes', 'General notes', 0, 'Notes'],
        m.rooms.length && ['plan', 'Plan'],
        m.footings.length && ['section', m.rooms.length ? 'Section A–A' : 'Section'],
        m.schedule.length && ['schedule', 'Schedule of skills', 0, 'Schedule'],
        ...m.details.map((d, i) => [`detail-${i}`, d.name, d.no]),
        ['queries', m.contact.length ? 'Queries to' : 'Title block'],
      ].filter(Boolean),
    [m]
  )

  // ---------------------------------------------------------------- laying out
  const arrange = useCallback(() => {
    const el = root.current
    el.dataset.live = '1' // from here on the stage is as large as the window allows
    const box = stage.current.getBoundingClientRect()
    if (!box.width || !box.height) return
    const format = box.width < 600 ? 'strip' : box.width < box.height * 1.02 ? 'upright' : 'wide'
    if (plan.current?.model === m && plan.current.format === format) return
    const els = {}
    sheet.current.querySelectorAll('[data-b]').forEach((e) => (els[e.dataset.b] = e))
    const seen = new Map()
    const once = (key, read) => {
      if (!seen.has(key)) seen.set(key, read())
      return seen.get(key)
    }
    const measure = (id, w, f) =>
      once(`${id}|${Math.round(w)}|${Math.round(f * 10)}`, () => {
        const e = els[id]
        if (!e) return 0
        e.style.width = `${w}px`
        e.style.fontSize = `${f}px`
        return e.offsetHeight
      })
    const width = (kind) => (id, f) =>
      once(`${id}|${kind}|${Math.round(f * 10)}`, () => {
        const e = els[id]
        e.style.width = kind
        e.style.fontSize = `${f}px`
        return e.offsetWidth
      })
    measure.line = width('max-content')
    measure.word = width('min-content')
    let next
    try {
      next = layoutSheet(m, format, measure, box.height / box.width)
    } catch (error) {
      // no sheet is better than an empty one: the plain outline stays, and nothing on it was moved for good
      console.error(error)
      Object.values(els).forEach((e) => e.removeAttribute('style'))
      delete el.dataset.live
      return
    }
    next.model = m
    next.els = els
    plan.current = next
    setLayout(next)
  }, [m])

  useEffect(() => {
    const d = new Date()
    setNow(d.getFullYear() * 12 + d.getMonth() + 1)
  }, [])

  useEffect(() => {
    if (now === null) return
    let gone = false
    let late = 0
    const again = () => {
      if (gone) return
      plan.current = null
      arrange()
    }
    // measuring needs the real letters; a slow font does not hold the sheet up for long
    const fonts = document.fonts?.ready || Promise.resolve()
    let started = false
    const begin = () => {
      if (started || gone) return
      started = true
      arrange()
    }
    late = setTimeout(() => {
      begin()
      fonts.then(again)
    }, 1500)
    fonts.then(() => {
      if (started) return
      clearTimeout(late)
      begin()
    })
    return () => {
      gone = true
      clearTimeout(late)
    }
  }, [now, arrange])

  // ---------------------------------------------------------------- looking at the sheet
  const onView = useCallback((c) => {
    const p = plan.current
    if (!p) return
    const el = root.current
    const level = c.k < c.fit * 1.25 ? 0 : c.k * 25 < 13 ? 1 : 2
    if (el.dataset.level !== String(level)) el.dataset.level = level
    if (!c.moving) el.style.setProperty('--k', c.k)
    for (const [id, b] of Object.entries(p.blocks)) {
      const read = level > 0 && b.f * c.k >= 8.5
      if (b.read !== read) {
        b.read = read
        p.els[id].toggleAttribute('data-read', read)
      }
    }
    // a drawing is inked the first time it fills enough of the view to be read
    const [hw, hh] = [c.vw / 2 / c.k, c.vh / 2 / c.k]
    const seen = (f) => {
      const w = Math.min(f.x + f.w, c.x + hw) - Math.max(f.x, c.x - hw)
      const h = Math.min(f.y + f.h, c.y + hh) - Math.max(f.y, c.y - hh)
      return w > 0 && h > 0 ? Math.max((w * h) / (f.w * f.h), (w * h) / (4 * hw * hh)) : 0
    }
    if (level)
      for (const d of p.drawings) {
        if (inked.current.has(d.id) || seen(p.frames[d.id]) < 0.34) continue
        inked.current.add(d.id)
        ink(sheet.current, d, 'go')
      }
    if (!c.moving) {
      let name = ''
      if (level) {
        // the drawing at the middle of the view, or else the one that fills most of it
        const ours = Object.entries(p.frames).filter(([id]) => /^(notes|plan|section|schedule|queries|detail-\d+)$/.test(id))
        const middle = ours.find(([, f]) => c.x >= f.x && c.x <= f.x + f.w && c.y >= f.y && c.y <= f.y + f.h)
        const most = ours.map(([id, f]) => [id, seen(f)]).sort((a, b) => b[1] - a[1])[0]
        const sent = stage.current.dataset.at || '' // where the view was last sent, until it is moved by hand
        name = p.frames[sent] ? (/^(room-|older|next)/.test(sent) ? 'plan' : sent) : middle?.[0] || (most?.[1] > 0.2 ? most[0] : '')
      }
      setHere(name)
    }
  }, [])

  const cut = (k) => Math.min(k, 3)
  const fitView = useCallback(() => {
    const p = plan.current
    const c = cam.current
    if (p.format === 'strip') return { k: c.fit, x: p.W / 2, y: (c.vh / 2 - 6) / c.fit }
    return { k: c.fit, x: p.W / 2, y: p.H / 2 }
  }, [])

  // where the camera stands to look at one thing: all of it when that can be read, else its beginning at a readable size
  const viewOf = useCallback((id) => {
    const p = plan.current
    const c = cam.current
    const f = p?.frames[id]
    if (!f) return null
    const pad = Math.min(30, c.vw * 0.035)
    if (!f.f && p.format !== 'strip') {
      // the plan: the building itself, with its dimension lines
      const b = f.text
      const k = cut(Math.max(c.fit * 1.32, Math.min(1.1, (c.vw - 2 * pad) / b.w, (c.vh - 2 * pad) / b.h)))
      return { x: b.x + b.w / 2, y: b.y + b.h / 2, k }
    }
    const whole = Math.min((c.vw - 2 * pad) / f.w, (c.vh - 2 * pad) / f.h)
    const read = f.f ? p.F.read / f.f : c.fit * 1.9
    let k = cut(Math.max(read, Math.min(whole, f.f ? read * 1.5 : 1.4)))
    const lead = f.text || f
    if (whole < read && f.f) k = cut(Math.max(Math.min(read, (c.vw - 2 * pad) / lead.w), read * (p.format === 'strip' ? 1 : 0.84)))
    const [vw, vh] = [c.vw / k, c.vh / k]
    const q = pad / k
    const x = f.w + 2 * q <= vw ? f.x + f.w / 2 : p.rtl ? lead.x + lead.w + q - vw / 2 : lead.x - q + vw / 2
    const y = f.h + 2 * q <= vh ? f.y + f.h / 2 : (f.text ? lead.y : f.y) - q + vh / 2
    return { x, y, k }
  }, [])

  const go = useCallback(
    (id) => {
      const to = id === 'sheet' ? fitView() : viewOf(id)
      if (!to) return
      stage.current.dataset.at = id === 'sheet' ? '' : id
      cam.current.travel(to, reduced())
      const el = plan.current.els[id.startsWith('detail-') ? `${id.replace('detail-', 'd-')}-b` : id]
      if (el && !reduced()) {
        el.classList.remove(s.arrived)
        void el.offsetWidth
        el.classList.add(s.arrived)
      }
    },
    [fitView, viewOf]
  )

  // places every piece of lettering, then opens the sheet
  useBrowserLayout(() => {
    if (!layout) return
    const { blocks, els, W, H } = layout
    for (const [id, b] of Object.entries(blocks)) {
      const e = els[id]
      if (!e) continue
      delete b.read
      Object.assign(e.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, fontSize: `${b.f}px`, transform: b.squeeze && b.squeeze < 1 ? `scaleX(${b.squeeze})` : '' })
      e.toggleAttribute('data-one', Boolean(b.one))
      e.toggleAttribute('data-solid', Boolean(b.solid))
      if (b.hit) {
        e.style.setProperty('--hx', `${b.hit.x - b.x}px`)
        e.style.setProperty('--hy', `${b.hit.y - b.y}px`)
        e.style.setProperty('--hw', `${b.hit.w}px`)
        e.style.setProperty('--hh', `${b.hit.h}px`)
      }
    }
    layout.drawings.forEach((d) => {
      if (reduced()) inked.current.add(d.id)
      ink(sheet.current, d, inked.current.has(d.id) ? 'done' : '')
    })
    const c = cam.current || (cam.current = makeCamera({ sheet: sheet.current, onView }))
    c.W = W
    c.H = H
    c.top = layout.format === 'strip'
    const size = () => {
      const box = stage.current.getBoundingClientRect()
      c.vw = box.width
      c.vh = box.height
      const pad = layout.format === 'strip' ? 6 : 14
      const w = (c.vw - 2 * pad) / W
      c.fit = layout.format === 'strip' ? w : Math.min(w, (c.vh - 2 * pad) / H)
    }
    size()
    c.set(fitView())
    root.current.dataset.ready = opened.current || reduced() ? 'still' : 'open'
    opened.current = true
    let first = true
    const ro = new ResizeObserver(() => {
      if (first) return void (first = false)
      const box = stage.current.getBoundingClientRect()
      if (!box.width || !box.height) return
      arrange()
      if (plan.current !== layout) return
      const whole = c.k < c.fit * 1.02
      size()
      c.set(whole ? fitView() : { x: c.x, y: c.y, k: c.k })
    })
    ro.observe(stage.current)
    return () => {
      ro.disconnect()
      c.stop()
    }
  }, [layout, onView, fitView, arrange])

  useEffect(
    () => () => {
      cam.current?.end()
      cam.current = null
    },
    []
  )

  // ---------------------------------------------------------------- hands on the sheet
  useEffect(() => {
    if (!layout) return
    const el = stage.current
    const c = cam.current
    const p = layout
    const held = new Map()
    let moved = false
    let drag = null
    let pinch = null
    let tap = null
    const local = (e) => {
      const b = el.getBoundingClientRect()
      return [e.clientX - b.left, e.clientY - b.top]
    }
    const point = ([x, y]) => ({ x: c.x + (x - c.vw / 2) / c.k, y: c.y + (y - c.vh / 2) / c.k })
    const under = (q, ids) => ids.find((id) => p.frames[id] && q.x >= p.frames[id].x && q.x <= p.frames[id].x + p.frames[id].w && q.y >= p.frames[id].y && q.y <= p.frames[id].y + p.frames[id].h)
    const all = Object.keys(p.frames)
    const rooms = all.filter((id) => /^(room-|older|next)/.test(id))
    const others = all.filter((id) => /^(detail-|notes|schedule|section|queries|key)/.test(id))
    const level = () => +root.current.dataset.level
    const step = (q) => ({ ...q, k: Math.max(c.fit * 1.9, 0.42) })

    const onTap = (at, e) => {
      const q = point(at)
      const t = performance.now()
      if (tap && t - tap.t < 330 && Math.hypot(at[0] - tap.at[0], at[1] - tap.at[1]) < 34) {
        // a second tap carries on from the first: one level further in, at the place first touched
        const { q: spot, level: was } = tap
        tap = null
        if (was === 2) return go('sheet')
        const id = under(spot, [...rooms, ...others])
        return id ? go(id) : c.travel({ ...spot, k: Math.max(0.62, c.fit * 2.2) }, reduced())
      }
      tap = { t, at, q, level: level() }
      if (e.target.closest?.('a, [data-act]')) return
      if (level() === 0) {
        const id = under(q, [...others, 'plan'])
        if (id === 'plan') return p.format === 'strip' ? c.travel(step(q), reduced()) : go('plan')
        if (id) go(id)
        return
      }
      const id = under(q, [...rooms, ...others])
      if (id && id !== el.dataset.at) {
        go(id)
      }
    }

    const down = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      c.stop()
      held.set(e.pointerId, local(e))
      if (held.size === 1) {
        moved = false
        drag = { from: local(e), last: local(e), t: e.timeStamp, vx: 0, vy: 0 }
      } else if (held.size === 2) {
        moved = true
        const [a, b] = [...held.values()]
        pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }
      }
    }
    const move = (e) => {
      if (!held.has(e.pointerId)) return
      const at = local(e)
      held.set(e.pointerId, at)
      if (held.size >= 2 && pinch) {
        const [a, b] = [...held.values()]
        const d = Math.hypot(a[0] - b[0], a[1] - b[1])
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
        c.pan(mid[0] - pinch.mid[0], mid[1] - pinch.mid[1])
        c.zoomAt(mid[0], mid[1], d / Math.max(1, pinch.d))
        pinch = { d, mid }
        el.dataset.at = ''
        return
      }
      if (!drag) return
      if (!moved && Math.hypot(at[0] - drag.from[0], at[1] - drag.from[1]) < (e.pointerType === 'mouse' ? 4 : 9)) return
      if (!moved) {
        moved = true
        el.dataset.at = ''
        el.setPointerCapture(e.pointerId)
        root.current.dataset.grab = '1'
        drag.last = at
      }
      const [dx, dy] = [at[0] - drag.last[0], at[1] - drag.last[1]]
      const dt = Math.max(1, e.timeStamp - drag.t)
      drag.vx = drag.vx * 0.6 + (dx / dt) * 0.4
      drag.vy = drag.vy * 0.6 + (dy / dt) * 0.4
      drag.last = at
      drag.t = e.timeStamp
      c.pan(dx, dy)
    }
    const up = (e) => {
      if (!held.has(e.pointerId)) return
      held.delete(e.pointerId)
      delete root.current.dataset.grab
      if (pinch && held.size) {
        // one finger stays down after a pinch: it goes on as a drag
        pinch = null
        const at = [...held.values()][0]
        drag = { from: at, last: at, t: e.timeStamp, vx: 0, vy: 0 }
        return
      }
      pinch = null
      if (moved) {
        if (drag && e.type === 'pointerup' && e.timeStamp - drag.t < 60 && !reduced()) c.glide(drag.vx, drag.vy)
      } else if (e.type === 'pointerup') onTap(local(e), e)
      drag = null
    }
    // a drag that ends on a link or a marker is not a click on it
    const click = (e) => {
      if (moved && e.detail) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    const wheel = (e) => {
      e.preventDefault()
      const by = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 400 : 1)
      el.dataset.at = ''
      c.zoomAt(...local(e), Math.exp(-Math.max(-160, Math.min(160, by)) * (e.ctrlKey ? 0.011 : 0.0022)))
    }
    const key = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select')) return
      if (!root.current.contains(e.target) && e.target !== document.body) return
      const pan = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]
      if (e.key === '+' || e.key === '=') c.zoomAt(c.vw / 2, c.vh / 2, 1.35)
      else if (e.key === '-' || e.key === '_') c.zoomAt(c.vw / 2, c.vh / 2, 1 / 1.35)
      else if (e.key === '0') go('sheet')
      else if (e.key === 'Escape') setList((open) => (open ? false : (go('sheet'), false)))
      else if (pan && !e.target.closest?.('[role=dialog]')) c.pan(pan[0] * 90, pan[1] * 90)
      else return
      el.dataset.at = ''
      e.preventDefault()
    }
    // moving through the sheet with Tab: the view follows
    const focus = (e) => {
      el.scrollTo?.(0, 0)
      const to = e.target.closest('[data-go]')?.dataset.go
      if (to && e.target.matches(':focus-visible')) go(to)
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('click', click, true)
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('focusin', focus)
    window.addEventListener('keydown', key)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('click', click, true)
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('focusin', focus)
      window.removeEventListener('keydown', key)
    }
  }, [layout, go])

  // the page behind takes the border's blue; the mottling of the sheet is painted once, small, and stretched
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = getComputedStyle(root.current).getPropertyValue('--border')
    const tile = document.createElement('canvas')
    const Z = (tile.width = tile.height = 96)
    const g = tile.getContext('2d')
    if (g) {
      let a = 7
      const roll = () => (a = (a * 16807) % 2147483647) / 2147483647
      const smooth = (t) => t * t * (3 - 2 * t)
      const field = [[4, 0.5], [9, 0.32], [31, 0.18]].map(([n, share]) => ({ n, share, v: Array.from({ length: n * n }, roll) }))
      const img = g.createImageData(Z, Z)
      for (let i = 0; i < Z * Z; i++) {
        let sum = 0
        for (const { n, share, v } of field) {
          // the values wrap round at the edges, so the tile meets itself without a seam
          const [x, y] = [((i % Z) / Z) * n, (Math.floor(i / Z) / Z) * n]
          const [x0, y0] = [Math.floor(x), Math.floor(y)]
          const [tx, ty] = [smooth(x - x0), smooth(y - y0)]
          const at = (p, q) => v[((q % n) * n) + (p % n)]
          sum += share * ((at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty)
        }
        img.data.set(sum > 0.5 ? [255, 255, 255, (sum - 0.5) * 560] : [0, 12, 44, (0.5 - sum) * 700], i * 4)
      }
      g.putImageData(img, 0, 0)
      root.current.style.setProperty('--mottle', `url(${tile.toDataURL()})`)
    }
    return () => {
      document.body.style.background = before
    }
  }, [])

  useEffect(() => {
    if (list) listBox.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [list])

  // ---------------------------------------------------------------- what is on the sheet
  const nearer = (by) => {
    const c = cam.current
    if (!c) return
    stage.current.dataset.at = ''
    c.travel({ x: c.x, y: c.y, k: Math.min(c.most, c.k * by) }, reduced())
  }
  // following a marker: with the keyboard, the focus goes along to the other end
  const follow = (id, other) => (e) => {
    go(id)
    if (e.detail === 0) plan.current?.els[other]?.focus({ preventScroll: true })
  }
  const back = (d) => (d.room === null ? null : d.room === 'yard' || d.room === -1 ? 'plan' : `room-${d.room}`)
  const marker = (i) => {
    const d = m.details[i]
    return (
      <button key={i} type="button" data-act="" data-b={`mk-${i}`} data-go={d.room === 'yard' || d.room === -1 ? `mk-${i}` : `room-${d.room}`} className={s.marker} onClick={follow(`detail-${i}`, `d-${i}-b`)} aria-label={`Detail ${d.no}: ${d.name}${layout ? `, zone ${layout.zones[`detail-${i}`]}` : ''}`} title={d.name}>
        <span>{d.no}</span>
        <span>{layout?.zones[`detail-${i}`]}</span>
      </button>
    )
  }
  const inRoom = (r) => m.details.map((d, i) => (d.room === r ? i : -1)).filter((i) => i >= 0)
  const markers = (r) => inRoom(r).map(marker)

  const colors = {}
  for (const k of COLORS) if (HEX.test(settings?.colors?.[k] || '')) colors[`--${k}`] = settings.colors[k]
  const hereName = drawings.find(([id]) => id === here)

  return (
    <div ref={root} className={`${s.root} ${fontVars}`} style={colors} data-level="0" dir={m.rtl ? 'rtl' : undefined}>
      <noscript>
        <style>{`.${s.sheet}{animation:none!important;opacity:1!important}`}</style>
      </noscript>

      <nav className={s.bar} aria-label="Sheet">
        <p className={s.where}>
          <b>
            {(hereName?.[2] || hereName?.[3]) && <span className={s.short}>{hereName[3] || `Detail ${hereName[2]}`}</span>}
            <span>{hereName ? hereName[1] : 'Whole sheet'}</span>
          </b>
          <span className={s.hint} data-for="mouse">
            {m.details.length ? 'Scroll to zoom, drag to move, follow the yellow markers' : 'Scroll to zoom, drag to move'}
          </span>
          <span className={s.hint} data-for="touch">
            Double tap to step closer
          </span>
        </p>
        <button type="button" aria-label="Zoom out" onClick={() => nearer(1 / 1.5)}>
          −
        </button>
        <button type="button" aria-label="Zoom in" onClick={() => nearer(1.5)}>
          +
        </button>
        <button type="button" className={s.wide} onClick={() => go('sheet')}>
          Whole sheet
        </button>
        <button type="button" className={s.wide} ref={listButton} aria-expanded={list} aria-haspopup="dialog" onClick={() => setList(!list)}>
          Sheets
        </button>
      </nav>

      {list && (
        <>
          <div className={s.scrim} onClick={() => setList(false)} />
          <div
            ref={listBox}
            className={s.list}
            role="dialog"
            aria-label="Drawings on this sheet"
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation()
                e.nativeEvent.stopImmediatePropagation()
                setList(false)
                listButton.current?.focus()
              }
            }}
          >
            <p>Drawings on this sheet</p>
            <ol>
              {drawings.map(([id, name, no]) => (
                <li key={id}>
                  <button
                    type="button"
                    aria-current={id === here || undefined}
                    onClick={() => {
                      setList(false)
                      go(id)
                      listButton.current?.focus({ preventScroll: true })
                    }}
                  >
                    <span>{no ? `Detail ${no}` : ''}</span>
                    <b dir="auto">{name}</b>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </>
      )}

      <main ref={stage} className={s.stage}>
        <div ref={sheet} className={s.sheet} style={layout ? { '--W': `${layout.W}px`, '--H': `${layout.H}px` } : undefined}>
          {layout && (
            <div className={s.paper} aria-hidden="true">
              {settings?.folds !== false && <i className={s.fold} data-way="down" />}
              {settings?.folds !== false && <i className={s.fold} data-way="across" />}
            </div>
          )}
          {layout && (
            <svg className={s.lines} width={layout.W} height={layout.H} viewBox={`0 0 ${layout.W} ${layout.H}`} aria-hidden="true">
              <clipPath id={clip}>
                <circle cx="200" cy="200" r="199" />
              </clipPath>
              <rect className={s.border} x={layout.inner} y={layout.inner} width={layout.W - 2 * layout.inner} height={layout.H - 2 * layout.inner} pathLength="1" />
              <rect className={s.edge} x={layout.outer} y={layout.outer} width={layout.W - 2 * layout.outer} height={layout.H - 2 * layout.outer} pathLength="1" />
              <g className={s.soon}>
                <Lines layers={layout.ticks} />
                <g transform={layout.rtl ? `translate(${layout.W} 0) scale(-1 1)` : undefined}>
                  <Lines layers={layout.rules} />
                </g>
              </g>
              <g transform={layout.rtl ? `translate(${layout.W} 0) scale(-1 1)` : undefined}>
                {layout.drawings.map((d) => (
                  <g key={d.id} data-d={d.id}>
                    {d.parts?.map((p, i) => (
                      <g key={i} transform={p.t}>
                        <g clipPath={p.clip ? `url(#${clip})` : undefined}>
                          <g className={d.opening ? s.opening : s.ghost}>
                            <Lines layers={p.first} />
                          </g>
                          <g className={s.ink}>
                            {!d.opening && <Lines layers={p.first} />}
                            <Lines layers={p.later} />
                          </g>
                        </g>
                      </g>
                    ))}
                  </g>
                ))}
              </g>
            </svg>
          )}

          <header>
            <h1 data-b="name" className={s.name} dir="auto">
              {m.basics.name}
            </h1>
            {m.sentence && (
              <p data-b="sentence" className={s.sentence} dir="auto">
                {m.sentence}
              </p>
            )}
          </header>

          {m.notes.length > 0 && (
            <section data-go="notes">
              <h2 data-b="t-notes" className={s.title}>
                General notes
              </h2>
              <ol className={s.notes}>
                {m.notes.map((n, i) => (
                  <li key={i} data-b={`note-${i}`} className={s.note}>
                    <span className={s.no} aria-hidden="true">
                      {i + 1}
                    </span>
                    <p dir={m.rtl ? 'rtl' : dirOf(n.text)}>
                      {n.lead && (
                        <b className={s.lead}>
                          <T>{n.lead}</T>
                        </b>
                      )}
                      <T>{n.text}</T>
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {m.rooms.length > 0 && (
            <section>
              <h2 data-b="t-plan" className={s.title}>
                Plan
              </h2>
              {m.older.length > 0 && (
                <div data-b="older" className={s.block}>
                  <h3 className={s.roomName}>
                    <T>Existing</T>
                  </h3>
                  {m.older.map((w, i) => (
                    <p key={i} className={s.body} dir="auto">
                      <T>{[w.name, w.position, w.when].filter(Boolean).join(', ')}</T>
                    </p>
                  ))}
                </div>
              )}
              <ol>
                {m.rooms.map((r, i) => (
                  <li key={i}>
                    <div data-b={`room-${i}`} data-go={`room-${i}`} className={`${s.block} ${s.room}`}>
                      <p className={s.tag}>
                        <span className={s.roomNo}>
                          <span className={s.sr}>Room </span>
                          {r.no}
                        </span>
                        {r.when && <T dir="ltr">{r.when}</T>}
                        {r.span && <T dir="ltr">{r.span}</T>}
                      </p>
                      <h3 className={s.roomName} dir="auto">
                        <button type="button" onClick={(e) => e.detail === 0 && go(`room-${i}`)}>
                          <T>{r.name}</T>
                        </button>
                      </h3>
                      {r.position && (
                        <p className={s.role} dir="auto">
                          <T>{r.position}</T>
                        </p>
                      )}
                      {r.summary && (
                        <p className={s.body} dir="auto">
                          <T>{r.summary}</T>
                        </p>
                      )}
                      {r.highlights.length > 0 && (
                        <ul>
                          {r.highlights.map((h, k) => (
                            <li key={k} className={s.body} dir="auto">
                              <T>{h}</T>
                            </li>
                          ))}
                        </ul>
                      )}
                      {r.url && (
                        <p className={s.body}>
                          <a href={r.url}>
                            <T>{plainUrl(r.url)}</T>
                          </a>
                        </p>
                      )}
                    </div>
                    {markers(i)}
                  </li>
                ))}
              </ol>
              {markers(-1)}
              {markers('yard')}
              {m.trees.length > 0 && (
                <ul className={s.trees}>
                  {m.trees.map((t, i) => (
                    <li key={i} data-b={`tree-${i}`} className={s.tree} dir="auto">
                      <T>{t.name}</T>
                    </li>
                  ))}
                </ul>
              )}
              {m.next && (
                <div data-b="next" data-go="next" className={s.block}>
                  <h3 className={s.roomName}>
                    <T>Proposed extension</T>
                  </h3>
                  <p className={s.body} dir="auto">
                    <T>{m.next}</T>
                  </p>
                </div>
              )}
            </section>
          )}

          {m.footings.length > 0 && (
            <section data-go="section">
              <h2 data-b="t-section" className={s.title}>
                {m.rooms.length ? 'Section A–A' : 'Section'}
              </h2>
              <ol>
                {m.footings.map((f, i) => (
                  <li key={i} data-b={`foot-${i}`} className={`${s.block} ${s.foot}`}>
                    <h3 className={s.role} dir="auto">
                      <T>{f.title}</T>
                    </h3>
                    {f.school && <p className={s.body} dir="auto">{f.url ? <a href={f.url}><T>{f.school}</T></a> : <T>{f.school}</T>}</p>}
                    {f.when && (
                      <p className={s.tag}>
                        <T dir="ltr">{f.when}</T>
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {m.schedule.length > 0 && (
            <section data-go="schedule">
              <h2 data-b="t-schedule" className={s.title}>
                Schedule of skills
              </h2>
              <Schedule m={m} />
            </section>
          )}

          {m.details.map((d, i) => (
            <article key={i} data-go={`detail-${i}`}>
              <button type="button" data-act="" data-b={`d-${i}-b`} className={`${s.marker} ${s.bubble}`} onClick={follow(back(d) || `detail-${i}`, d.room === null ? `d-${i}-b` : `mk-${i}`)} aria-label={d.room === null ? `Detail ${d.no}` : `Detail ${d.no}. Back to ${typeof d.room === 'number' && d.room >= 0 ? `room ${d.room + 1}, ${m.rooms[d.room].name},` : 'its place'} on the plan`}>
                <span>{d.no}</span>
                <span>{layout?.zones[`mk-${i}`] || '–'}</span>
              </button>
              <div data-b={`d-${i}-t`} className={s.detailTitle}>
                <h2 dir="auto">{d.name}</h2>
                {(d.when || d.side) && (
                  <p className={s.tag}>
                    <T dir="ltr">{d.side ? 'Side project' : d.when}</T>
                  </p>
                )}
              </div>
              {[
                ...d.notes.map((t) => <T key="t">{t}</T>),
                d.keywords.length > 0 && (
                  <Fragment key="k">
                    <b className={s.lead}>
                      <T>Made of</T>
                    </b>
                    <T>{d.keywords.join(', ')}</T>
                  </Fragment>
                ),
                d.url && (
                  <Fragment key="u">
                    <b className={s.lead}>
                      <T>As built</T>
                    </b>
                    <a href={d.url}>
                      <T>{plainUrl(d.url)}</T>
                    </a>
                  </Fragment>
                ),
              ]
                .filter(Boolean)
                .map((x, k) => (
                  <p key={k} data-b={`d-${i}-n-${k}`} className={s.detailNote} dir={m.rtl ? 'rtl' : dirOf(d.notes[k] || d.keywords.join())}>
                    {x}
                  </p>
                ))}
            </article>
          ))}

          {/* how to read the sheet: only shown where the sheet is drawn and has a corner free for it */}
          {m.key.length > 0 && (
            <section className={s.keyPart} data-shown={layout?.blocks.key ? '' : undefined}>
              <h2 data-b="t-key" className={s.title}>
                Key
              </h2>
              <ul data-b="key" className={s.key}>
                {m.key.map(([kind, text]) => (
                  <li key={kind}>
                    <i data-kind={kind} aria-hidden="true" />
                    <span>
                      <T>{text}</T>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section data-b="tb" data-go="queries" className={s.tb}>
            <h2 className={s.sr}>Title block</h2>
            <div>
              <p className={s.cap}>Drawn by</p>
              <p className={s.tbName} dir="auto">
                {m.basics.name}
              </p>
              {m.basics.label && (
                <p className={s.tbLabel} dir="auto">
                  {m.basics.label}
                </p>
              )}
            </div>
            {m.contact.length > 0 && (
              <div>
                <h3 className={s.cap}>Queries to</h3>
                <ul className={s.queries}>
                  {m.contact.map(([k, text, href], i) => (
                    <li key={i}>
                      <span dir="auto">{k}</span>
                      <a href={href} dir="ltr">
                        <T>{text}</T>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <dl className={s.facts}>
              {m.where && (
                <div>
                  <dt className={s.cap}>Site</dt>
                  <dd dir="auto">{m.where}</dd>
                </div>
              )}
              {m.career && (
                <div>
                  <dt className={s.cap}>Date</dt>
                  <dd dir="ltr">{m.career}</dd>
                </div>
              )}
              <div>
                <dt className={s.cap}>Sheet</dt>
                <dd dir="ltr">1 of 1</dd>
              </div>
            </dl>
          </section>

          {layout && (
            <div aria-hidden="true">
              {layout.decor.map((d) => (
                <span key={d.id} dir="ltr" className={`${s.decor} ${s[`c-${d.c}`]} ${d.round ? s.round : ''}`} data-l={d.l} data-d={d.d} style={{ left: d.x, top: d.y, width: d.w, fontSize: d.f, transform: d.turn ? `rotate(${d.turn}deg)` : undefined }}>
                  {d.text}
                </span>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

function Schedule({ m }) {
  const ticked = m.schedule.some((k) => k.rooms.length)
  return (
    <table data-b="schedule" className={s.schedule}>
      <thead>
        <tr>
          <th scope="col">
            <T>Mark</T>
          </th>
          <th scope="col">
            <T>Skill</T>
          </th>
          {ticked && (
            <th scope="col">
              <T>Named in rooms</T>
            </th>
          )}
        </tr>
      </thead>
      <tbody>
        {m.schedule.map((k) => (
          <tr key={k.mark}>
            <td>
              <T>{k.mark}</T>
            </td>
            <th scope="row" dir="auto">
              <T>{k.name}</T>
              {k.keywords.length > 0 && (
                <span className={s.kinds}>
                  <T>{k.keywords.join(', ')}</T>
                </span>
              )}
            </th>
            {ticked && (
              <td>
                {k.rooms.map((n) => (
                  <span key={n} className={s.roomNo}>
                    {n}
                  </span>
                ))}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function ink(sheet, drawing, state) {
  sheet.querySelectorAll(`[data-d="${drawing.id}"]`).forEach((e) => (e.dataset.ink = state))
  drawing.blocks?.forEach((id) => {
    const e = sheet.querySelector(`[data-b="${id}"]`)
    if (e) e.dataset.ink = state
  })
}
