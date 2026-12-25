import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fonts } from './fonts'
import { model, POWERS } from './model'
import { lay, PAPER, ROD, SLIDE } from './place'
import { scene } from './scene'
import { createScope } from './scope'
import Notes, { T } from './Notes'
import Outline from './Outline'
import Still from './Still'
import s from './microscope.module.css'

const COLORS = { surround: '#0b0b0d', field: '#f3efe4', cell: '#e58aa6', nucleus: '#5b4a9e', link: '#2f8f8a', note: '#d9d6cc' }
const HEX = /^#[0-9a-f]{6}$/i
const COVER = { w: 0.625, h: 0.535 } // the cover slip, half its sides
const ZOOM = 900 // milliseconds for a change of power
const DIVIDE = 1500 // and for a colony to grow

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2)
const chain = (node) => (node ? [...chain(node.parent), node] : [])
const inside = (node, top) => chain(node).includes(top)
// the node an address names; an address nobody wrote on purpose names nothing
const named = (m) => {
  try {
    return m.index[decodeURIComponent(window.location.hash.slice(1))]
  } catch {
    return undefined
  }
}
const pct = (v) => `${(v * 50).toFixed(3)}%`

// The camera at a node, or over one of the things in its field.
const aim = (node, i) => {
  const to = i == null ? node : node.kids[i]
  return { x: to.x, y: to.y, s: node.fs }
}

export default function Microscope({ resume, settings }) {
  const colors = useMemo(() => Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v])), [settings])
  const m = useMemo(() => {
    const made = model(resume, settings)
    lay(made)
    return made
  }, [resume, settings])

  const [live, setLive] = useState(false) // the lens is lit: scripts run and the graphics card answers
  const [dark, setDark] = useState(false) // or it cannot be lit, and the page is the outline
  const [text, setText] = useState(false) // reading the plain outline instead
  const [view, setView] = useState({ at: '', focus: null })
  const [cam, setCam] = useState({ x: 0, y: 0, s: 1 }) // where the camera rests; labels are set from it
  const [moving, setMoving] = useState(true)
  const disc = useRef(null)
  const holder = useRef(null)
  const tags = useRef(null)
  const engine = useRef(null)
  const now = useRef(view)
  now.current = view

  const at = m.index[view.at] || m.root
  const kid = view.focus == null ? null : at.kids[view.focus]
  const shown = kid || at

  // --- the lens ---------------------------------------------------------------
  useEffect(() => {
    const canvas = document.createElement('canvas')
    holder.current.append(canvas)
    let scope = null
    try {
      scope = createScope(canvas, colors, SLIDE, COVER)
    } catch {
      scope = null
    }
    if (!scope) {
      canvas.remove()
      setDark(true)
      return
    }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const e = { cam: aim(m.root), path: new Set([m.root]), born: {}, soak: still.matches ? 1 : 0, move: null, grow: null, raf: 0, last: 0, quality: 1, still }
    const paint = (q) => scope.draw(scene(m.root, e.cam, e.path, e.born, e.soak), e.cam, q)

    const tick = (t) => {
      e.raf = 0
      const dt = e.last ? Math.min(100, t - e.last) : 16
      e.last = t
      // a slow machine gets fewer pixels while things move
      if (dt > 40) e.quality = Math.max(0.4, e.quality - 0.08)
      if (e.soak < 1) e.soak = Math.min(1, e.soak + dt / 1100)
      if (e.move) {
        const v = e.move
        v.t = Math.min(1, v.t + dt / v.ms)
        const u = ease(v.t)
        const { from, to } = v
        const base = Math.exp(Math.log(from.s) * (1 - u) + Math.log(to.s) * u)
        const flat = Math.abs(Math.log(from.s / to.s)) < 0.05
        // while the power changes, the point aimed at stays where it is in the field
        const w = flat ? 1 - u : (base - to.s) / (from.s - to.s)
        e.cam = { x: to.x + (from.x - to.x) * w, y: to.y + (from.y - to.y) * w, s: base * (1 + (v.rise - 1) * Math.sin(Math.PI * v.t) ** 2) }
        if (v.t >= 1) {
          e.cam = { ...to }
          e.move = null
        }
      }
      if (e.grow && (!e.move || e.move.t > 0.62)) {
        e.grow.t = Math.min(1, e.grow.t + dt / DIVIDE)
        e.born[e.grow.key] = e.grow.t
        if (e.grow.t >= 1) e.grow = null
      }
      const busy = e.move || e.grow || e.soak < 1
      if (!busy) {
        e.path = new Set(chain(m.index[now.current.at] || m.root))
        e.last = 0
      }
      paint(busy ? e.quality : 1)
      if (busy) e.run()
      else {
        setCam(e.cam)
        setMoving(false)
      }
    }
    e.run = () => {
      if (!e.raf && !document.hidden) e.raf = requestAnimationFrame(tick)
    }
    e.paint = paint
    engine.current = e

    const onHide = () => {
      e.last = 0
      if (document.hidden) {
        cancelAnimationFrame(e.raf)
        e.raf = 0
      } else if (e.move || e.grow || e.soak < 1) e.run()
    }
    const onLost = (ev) => {
      ev.preventDefault()
      setLive(false)
      setDark(true)
    }
    const size = new ResizeObserver(([box]) => {
      const w = box.contentRect.width
      if (!w) return
      scope.resize(Math.round(w * Math.min(2, window.devicePixelRatio || 1)))
      if (!e.raf) paint(1)
    })
    size.observe(disc.current)
    document.addEventListener('visibilitychange', onHide)
    canvas.addEventListener('webglcontextlost', onLost)
    setLive(true)
    // an address like #experience/fernbank-studio opens there
    const start = named(m)
    if (start && start !== m.root) {
      e.cam = aim(start)
      e.soak = 1
      e.path = new Set(chain(start))
      now.current = { at: start.key, focus: start.alone ? 0 : null }
      setView(now.current)
      setCam(e.cam)
    }
    e.run()

    return () => {
      cancelAnimationFrame(e.raf)
      size.disconnect()
      document.removeEventListener('visibilitychange', onHide)
      canvas.removeEventListener('webglcontextlost', onLost)
      engine.current = null
      scope.destroy()
      canvas.remove()
      setLive(false)
    }
  }, [m, colors])

  // the page behind takes the colour of the surround
  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.surround
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  // --- moving about -----------------------------------------------------------
  const go = useCallback(
    (node, focus = null) => {
      const e = engine.current
      if (!e) return
      const old = m.index[now.current.at] || m.root
      if (focus == null && node.alone) focus = 0
      const to = aim(node, focus)
      const fresh = node.kind === 'part' && !node.paper && !node.alone && !inside(old, node)
      now.current = { at: node.key, focus }
      setView(now.current)
      setMoving(true)
      tags.current.style.transform = ''
      // keep the keyboard in the field when the button it was on goes away
      const held = document.activeElement
      if (node !== old && (disc.current.contains(held) || held?.closest?.('[data-flow]'))) disc.current.focus({ preventScroll: true })
      const bare = window.location.pathname + window.location.search
      try {
        window.history.replaceState(window.history.state, '', node.key ? `#${node.key}` : bare)
      } catch {
        // some frames do not allow it; the address simply stays as it was
      }
      e.path = new Set([...chain(old), ...chain(node)])
      for (const n of e.path) if (n.kind === 'part') e.born[n.key] = 1
      e.soak = Math.max(e.soak, 0.999)
      e.grow = null
      if (e.still.matches) {
        e.cam = to
        e.move = null
      } else {
        const far = Math.hypot(to.x - e.cam.x, to.y - e.cam.y)
        const level = Math.abs(Math.log(to.s / e.cam.s)) < 0.4
        // between neighbours the lens lifts a little, so both can be seen on the way
        const lift = level ? Math.min(Math.max(1, (far / to.s) * 0.55), node.parent && node.power >= 40 ? (node.parent.fs / to.s) * 1.05 : 1.15) : 1
        e.move = { from: e.cam, to, t: 0, ms: level && lift < 1.3 ? 480 : ZOOM + (Math.abs(Math.log(to.s / e.cam.s)) > 2.6 ? 400 : 0), rise: Math.max(1, lift) }
        if (fresh) {
          e.born[node.key] = 0
          e.grow = { key: node.key, t: 0 }
        }
      }
      e.run()
    },
    [m]
  )

  // what the next power would look at: the thing under the crosshair, or the nearest
  const nearest = useCallback(
    (x, y) => {
      const node = m.index[now.current.at] || m.root
      let best = null
      for (const k of node.kids) {
        const d = Math.hypot(k.x - x, k.y - y) - k.wr
        if (!best || d < best.d - 1e-6) best = { k, d }
      }
      return best?.k || null
    },
    [m]
  )
  const under = useCallback(() => {
    const { at, focus } = now.current
    const node = m.index[at] || m.root
    const c = engine.current?.cam || cam
    if (focus != null) return node.kids[focus]
    return node.kind === 'entry' ? node.kids[0] : nearest(c.x, c.y)
  }, [m, nearest, cam])

  const back = useCallback(() => {
    const node = m.index[now.current.at] || m.root
    if (!node.parent) return now.current.focus != null && go(node)
    go(node.parent)
  }, [m, go])

  // left and right: along the field at low power, from cell to cell and detail to detail at high power
  const step = useCallback(
    (d) => {
      const { at, focus } = now.current
      const node = m.index[at] || m.root
      if (node.kind === 'slide' || (node.kind === 'part' && !node.alone && !node.paper)) {
        const i = (focus ?? (d > 0 ? -1 : node.kids.length)) + d
        go(node, i < 0 || i >= node.kids.length ? null : i)
      } else {
        const all = node.parent.kids
        if (all.length > 1) go(all[(node.i + d + all.length) % all.length])
      }
    },
    [m, go]
  )

  const read = (on) => {
    setText(on)
    if (!on) requestAnimationFrame(() => disc.current?.focus({ preventScroll: true }))
  }

  const calls = useRef({})
  calls.current = { go, back, step, under, nearest, text, read }

  useEffect(() => {
    if (!live) return
    const el = disc.current
    const e = engine.current
    const point = (x, y) => {
      const b = el.getBoundingClientRect()
      return [e.cam.x + ((x - b.left) / b.width - 0.5) * 2 * e.cam.s, e.cam.y + ((y - b.top) / b.height - 0.5) * 2 * e.cam.s]
    }
    const closer = (x, y) => {
      const k = calls.current.nearest(...point(x, y))
      if (k) calls.current.go(k)
    }

    // one notch of the wheel is one objective, never more
    let sum = 0
    let last = 0
    const onWheel = (ev) => {
      ev.preventDefault()
      const t = ev.timeStamp
      const pause = t - last
      last = t
      if (e.move) return (sum = 0)
      if (pause > 220) sum = 0
      sum += ev.deltaY * (ev.deltaMode ? 30 : 1) * (ev.ctrlKey ? 6 : 1)
      if (Math.abs(sum) < 50) return
      if (sum < 0) closer(ev.clientX, ev.clientY)
      else calls.current.back()
      sum = 0
    }

    const fingers = new Map()
    let drag = null
    let pinch = 0
    const spread = () => {
      const [a, b] = [...fingers.values()]
      return [Math.hypot(a.x - b.x, a.y - b.y), (a.x + b.x) / 2, (a.y + b.y) / 2]
    }
    const down = (ev) => {
      if (ev.button > 0) return
      fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
      if (fingers.size === 2) {
        settle()
        pinch = spread()[0]
        for (const id of fingers.keys()) el.setPointerCapture(id)
      } else if (fingers.size === 1 && !e.move) drag = { x: ev.clientX, y: ev.clientY, cam: e.cam, on: false }
    }
    const move = (ev) => {
      if (!fingers.has(ev.pointerId)) return
      fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
      if (fingers.size === 2 && pinch) {
        const [d, x, y] = spread()
        if (d / pinch > 1.3) {
          pinch = 0
          closer(x, y)
        } else if (d / pinch < 0.77) {
          pinch = 0
          calls.current.back()
        }
        return
      }
      if (!drag || e.move) return
      const dx = ev.clientX - drag.x
      const dy = ev.clientY - drag.y
      if (!drag.on) {
        if (Math.hypot(dx, dy) < 6) return
        drag.on = true
        el.setPointerCapture(ev.pointerId)
        el.dataset.drag = ''
      }
      const node = m.index[now.current.at] || m.root
      const unit = (e.cam.s * 2) / el.clientWidth
      // the stage has stops: what is being looked at cannot be lost
      const reach = node.fs * 0.9
      const x = Math.min(node.x + reach, Math.max(node.x - reach, drag.cam.x - dx * unit))
      const y = Math.min(node.y + reach, Math.max(node.y - reach, drag.cam.y - dy * unit))
      tags.current.style.transform = `translate(${(drag.cam.x - x) / unit}px, ${(drag.cam.y - y) / unit}px)`
      e.cam = { x, y, s: e.cam.s }
      if (!e.raf) e.raf = requestAnimationFrame(() => {
        e.raf = 0
        e.paint(e.quality)
        if (e.grow) e.run()
      })
    }
    function settle() {
      if (drag?.on) {
        delete el.dataset.drag
        const node = m.index[now.current.at] || m.root
        const hit = node.kids.findIndex((k) => Math.hypot((k.x - e.cam.x) / (k.shape === 'rod' ? ROD + 1 : 1), k.y - e.cam.y) < k.wr * 1.05)
        now.current = { at: node.key, focus: hit < 0 ? null : hit }
        tags.current.style.transform = ''
        setView(now.current)
        setCam(e.cam)
        e.paint(1)
      }
      drag = null
    }
    const up = (ev) => {
      if (!fingers.delete(ev.pointerId)) return
      if (!fingers.size) pinch = 0
      settle()
    }

    const onKey = (ev) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.defaultPrevented) return
      const c = calls.current
      if (ev.key === 'Escape' && c.text) return c.read(false)
      if (c.text) return
      const fwd = m.rtl ? 'ArrowLeft' : 'ArrowRight'
      const rev = m.rtl ? 'ArrowRight' : 'ArrowLeft'
      const press = ev.target.closest?.('a, button')
      if (ev.key === '+' || ev.key === '=' || (ev.key === 'Enter' && !press)) {
        const k = c.under()
        if (k) c.go(k)
      } else if (ev.key === '-' || ev.key === '_' || ev.key === 'Escape') c.back()
      else if (ev.key === fwd || ev.key === 'ArrowDown') c.step(1)
      else if (ev.key === rev || ev.key === 'ArrowUp') c.step(-1)
      else return
      ev.preventDefault()
    }

    const onHash = () => {
      const node = named(m)
      if (node && node.key !== now.current.at) calls.current.go(node)
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    window.addEventListener('keydown', onKey)
    window.addEventListener('hashchange', onHash)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('hashchange', onHash)
    }
  }, [live, m])

  // --- what is drawn over the canvas ------------------------------------------
  const size = m.name.length > 30 || m.name.split(/[\s-]+/).some((w) => w.length > 13) ? 'small' : m.name.length > 18 ? 'mid' : 'big'
  const X = (x) => 50 + ((x - cam.x) / cam.s) * 50
  const Y = (y) => 50 + ((y - cam.y) / cam.s) * 50
  const press = (k) => ({ type: 'button', onClick: () => go(k), 'data-key': k.key, 'data-under': kid === k ? '' : undefined })

  const spots = at.kind === 'slide' && (
    <>
      <p className={s.endlabel} data-size={size} aria-hidden="true" style={{ left: `${X(-m.root.dir * PAPER.x)}%`, top: `${Y(0)}%` }}>
        <span>{m.name}</span>
      </p>
      {at.kids.map((k) => {
        const box = k.paper
          ? { left: `${X(k.x)}%`, top: `${Y(0)}%`, width: pct(PAPER.w * 2), height: pct(PAPER.h * 2) }
          : { left: `${X(k.x)}%`, top: `${Y(k.y)}%`, width: pct(k.wr * 2.1), height: pct(k.wr * 2.1) }
        const inner = (
          <span className={s.caption} dir="ltr">
            {k.title}
            {k.n > 1 && <b>{k.n}</b>}
          </span>
        )
        const cls = `${s.spot} ${k.paper ? s.gummed : ''}`
        return live ? (
          <button key={k.key} className={cls} style={box} {...press(k)} aria-label={[k.title, k.meta].filter(Boolean).join(', ')}>
            {inner}
          </button>
        ) : (
          <a key={k.key} className={cls} style={box} href={`#read-${k.key}`}>
            {inner}
          </a>
        )
      })}
    </>
  )

  const cells =
    at.kind === 'part' &&
    !at.paper &&
    at.kids.map((k) => {
      const rod = k.shape === 'rod'
      const w = (k.wr / cam.s) * (rod ? ROD + 1 : 1) * 2
      const h = (k.wr / cam.s) * 2
      return (
        <button
          key={k.key}
          className={s.cell}
          data-shape={k.shape}
          data-group={k.group ? '' : undefined}
          {...press(k)}
          aria-label={[k.title, k.meta].filter(Boolean).join(', ')}
          style={{ left: `${X(k.x)}%`, top: `${Y(k.y)}%`, width: pct(w), height: pct(h), '--turn': `${k.p.a || 0}rad`, '--size': Math.min(1, h).toFixed(3) }}
        >
          <span dir="auto">{k.label}</span>
        </button>
      )
    })

  const shift = { x: (at.x - cam.x) / cam.s, y: (at.y - cam.y) / cam.s }
  const bodies = at.kind === 'entry' && (
    <>
      <svg className={s.leaders} viewBox="-100 -100 200 200" aria-hidden="true">
        {at.kids.map((k) => {
          const c = Math.cos(at.rot || 0)
          const sn = Math.sin(at.rot || 0)
          const bx = k.p.x * c - k.p.y * sn
          const by = k.p.x * sn + k.p.y * c
          const side = Math.sign(k.tag.x)
          const ex = side * (k.tag.near - 0.015)
          const kx = ex - side * 0.03
          const d = Math.hypot(kx - bx, k.tag.y - by) || 1
          const r = k.p.r * (k.core ? 0.5 : 0.75)
          const p = [bx + ((kx - bx) / d) * r, by + ((k.tag.y - by) / d) * r]
          const f = (v, o) => ((v + o) * 100).toFixed(2)
          return (
            <g key={k.key}>
              <polyline points={`${f(p[0], shift.x)},${f(p[1], shift.y)} ${f(kx, shift.x)},${f(k.tag.y, shift.y)} ${f(ex, shift.x)},${f(k.tag.y, shift.y)}`} />
              <circle cx={f(p[0], shift.x)} cy={f(p[1], shift.y)} r="0.7" />
              <circle className={s.hit} cx={f(bx, shift.x)} cy={f(by, shift.y)} r={(k.p.r * 120).toFixed(1)} onClick={() => go(k)} />
            </g>
          )
        })}
      </svg>
      {at.kids.map((k) => {
        const right = k.tag.x > 0
        const near = 50 + (k.tag.near + (right ? 1 : -1) * shift.x) * 50
        return (
          <button
            key={k.key}
            className={s.tag}
            data-side={right ? 'right' : 'left'}
            {...press(k)}
            style={{ [right ? 'left' : 'right']: `${near}%`, top: `${50 + (k.tag.y + shift.y) * 50}%`, width: pct(k.tag.far - k.tag.near), '--lines': k.tag.at }}
          >
            <span dir="auto">{k.label}</span>
          </button>
        )
      })}
    </>
  )

  // the turret names what each objective shows, so it is also the way back
  const here = chain(at)
  const reach = live ? under() : null
  const down = [...here]
  for (let k = kid || reach || at.kids[0]; k; k = k.kids[0]) down.push(k)
  const turret = POWERS.map((power) => {
    const now_ = at.power === power
    const past = [...here].reverse().find((n) => n.power === power)
    const node = now_ ? at : past || down.find((n) => n.power === power)
    return { power, node, now: now_, ahead: !past }
  })
  const paper = m.root.kids.find((k) => k.paper)
  const name = (n) => (n.kind === 'slide' ? n.label : n.title)

  const alone = at.kind === 'detail' || at.kind === 'entry' || at.alone || at.paper
  const row = alone ? at.parent.kids : at.kids
  const i = alone ? at.i : (view.focus ?? -1)
  const following = alone ? (row.length > 1 ? row[(i + 1) % row.length] : null) : row.length ? row[i + 1] || at : null
  const next = following ? name(following) : ''

  const vars = { '--surround': colors.surround, '--field': colors.field, '--rose': colors.cell, '--violet': colors.nucleus, '--teal': colors.link, '--note': colors.note }

  return (
    <main className={`${s.room} ${fonts}`} dir={m.rtl ? 'rtl' : 'ltr'} data-live={live ? '' : undefined} data-dark={dark ? '' : undefined} data-text={text ? '' : undefined} style={vars}>
      <div className={s.bench}>
        <header className={s.who} data-size={size}>
          <h1 dir="auto">{m.name}</h1>
          {m.line && <p dir="auto">{m.line}</p>}
        </header>

        <div ref={disc} className={s.disc} tabIndex={live ? 0 : undefined} role="group" aria-label={`Eyepiece, ${at.power} times: ${name(at)}`}>
          <Still root={m.root} />
          <div ref={holder} className={s.lens} aria-hidden="true" />
          {settings?.reticle !== false && !at.paper && (
            <svg className={s.reticle} viewBox="-100 -100 200 200" aria-hidden="true">
              <path d="M-98 0H-4M4 0H98M0-98V-4M0 4V98M-1.6 0H1.6M0-1.6V1.6" />
              <path d={Array.from({ length: 19 }, (_, n) => (n + 1) * 5).map((v) => `M${v} 0v${v % 10 ? -1.4 : -2.6}M${-v} 0v${v % 10 ? -1.4 : -2.6}M0 ${v}h${v % 10 ? 1.4 : 2.6}M0 ${-v}h${v % 10 ? 1.4 : 2.6}`).join('')} />
            </svg>
          )}
          <div ref={tags} className={s.tags} data-moving={live && moving ? '' : undefined}>
            {spots}
            {cells}
            {bodies}
            {at.paper && (
              <div className={s.card} aria-hidden="true">
                <span>{m.name}</span>
                {m.label && <small>{m.label}</small>}
                {m.where && <small>{m.where}</small>}
              </div>
            )}
          </div>
        </div>

        {/* a résumé with nothing but a name leaves a clean slide, and nothing to turn to */}
        {m.root.kids.length > 0 && (
          <>
            <nav className={s.turret} aria-label="Objectives">
              <ol>
                {turret.map(({ power, node, now: on, ahead }) => (
                  <li key={power}>
                    <button
                      type="button"
                      className={s.power}
                      data-power={power}
                      aria-current={on ? 'true' : undefined}
                      data-ahead={ahead ? '' : undefined}
                      disabled={!node}
                      aria-label={node ? `${power} times: ${name(node)}` : `${power} times: nothing more to see here`}
                      onClick={() => node && go(node)}
                    >
                      <b dir="ltr">{power}×</b>
                      <span>
                        <T>{node ? name(node) : ''}</T>
                      </span>
                      <i aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ol>
              {paper && (
                <button type="button" className={s.label} aria-current={at === paper ? 'true' : undefined} onClick={() => go(paper)}>
                  Contact
                </button>
              )}
            </nav>

            <Notes node={shown} near={kid && kid.kids.length + kid.blocks.length > 0 ? kid : null} m={m} go={go} step={step} next={next}>
              <button type="button" className={s.astext} onClick={() => read(true)}>
                Read as text
              </button>
            </Notes>
          </>
        )}
        <p className={s.sr} role="status">
          {live && `${at.power} times. ${[shown.title, shown.meta].filter(Boolean).join(', ')}`}
        </p>
      </div>

      <div className={s.outline}>
        {live && text && (
          <button type="button" className={s.closetext} onClick={() => read(false)} autoFocus>
            Back to the eyepiece
          </button>
        )}
        <Outline resume={resume} parts={m.root.kids.map((k) => k.key)} reachable={!live || text} />
      </div>
    </main>
  )
}
