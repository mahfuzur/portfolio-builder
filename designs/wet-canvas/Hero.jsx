import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { createStudio } from './engine'
import { advance, compile, duration, paint2d } from './strokes'
import { prefersStill } from './studio'
import { heroStrokes } from './paintings'
import { brushes, INK, PAPER, rgb } from './pigments'
import s from './wet.module.css'

const cursor = (c) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='30' height='30'><circle cx='15' cy='15' r='10' fill='${c}' stroke='${INK}' stroke-width='1.5'/><circle cx='15' cy='15' r='12.5' fill='none' stroke='${PAPER}' stroke-width='2'/></svg>`
  )}") 15 15, crosshair`

const OFF_LIMITS = '[data-tape], a, button'

/*
 * The wet canvas. The name is masked off before any paint goes down, so its letters stay bare.
 * The mouse is a loaded brush. On a touch screen a brush has to be tapped first, so a thumb can still scroll.
 */
export default function Hero({ P, name, quiet, start, mirror, canvasApi, children }) {
  const section = useRef(null)
  const holder = useRef(null)
  const fieldRef = useRef(null)
  const cardRef = useRef(null)
  const heading = useRef(null)
  const api = useRef({})
  const BRUSHES = useMemo(() => brushes(P), [P])
  const [brush, setBrush] = useState(() => BRUSHES.find((b) => b.id === start) || BRUSHES[0])
  const [touch, setTouch] = useState(false) // the main pointer is a finger
  const [armed, setArmed] = useState(false) // and it holds a brush
  const [dry, setDry] = useState(false) // no fluid paint here: a finished picture
  const now = useRef({ brush, armed })

  useEffect(() => {
    now.current = { brush, armed }
  }, [brush, armed])

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)')
    const read = () => {
      setTouch(mq.matches)
      if (!mq.matches) setArmed(false)
    }
    read()
    mq.addEventListener('change', read)
    return () => mq.removeEventListener('change', read)
  }, [])

  useEffect(() => {
    const el = section.current
    const h1 = heading.current
    const still = prefersStill()
    let studio, surface, strokes, total, W, H, scale, raf, prev, canvas, timer
    let width = 0
    let height = 0
    let t = 0
    let settle = 0
    let visible = true
    let alive = true
    let extra = [] // drips and anything else that keeps going by itself
    let marks = 0
    const hand = { on: false, x: 0, y: 0, tx: 0, ty: 0, run: 0, down: false, still: 0, seed: 1, wet: 0 }

    // the largest lettering that fits the canvas beside or above the taped corner
    const fit = () => {
      const f = fieldRef.current
      const spans = [...h1.querySelectorAll('span')]
      const cs = getComputedStyle(h1)
      const lead = parseFloat(cs.lineHeight) / parseFloat(cs.fontSize) || 1
      const inset = mirror ? f.clientWidth - h1.offsetLeft - h1.offsetWidth : h1.offsetLeft
      const room = f.clientWidth - 2 * inset
      const base = 100
      h1.style.fontSize = `${base}px`
      const widest = Math.max(...spans.map((n) => n.getBoundingClientRect().width), 1)
      const tall = f.clientHeight - cardRef.current.offsetHeight - 24
      const most = Math.min(el.offsetWidth * 0.182, el.offsetHeight * (spans.length > 1 ? 0.32 : 0.46), (tall / (spans.length * lead)) * 0.9)
      h1.style.fontSize = `${Math.max(16, Math.floor(Math.min(most, (base * room) / widest)))}px`
    }

    const measure = () => {
      const box = el.getBoundingClientRect()
      const at = (n) => {
        const r = n.getBoundingClientRect()
        return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height }
      }
      return {
        W: el.offsetWidth,
        H: el.offsetHeight,
        lines: [...h1.querySelectorAll('span')].map((n) => ({ ...at(n), text: n.textContent })),
        field: at(fieldRef.current),
        card: at(cardRef.current),
        mirror,
      }
    }

    // red: lettering kept bare. green: everything under the tape.
    const maskFor = (m, k) => {
      const c = document.createElement('canvas')
      c.width = Math.round(m.W * k)
      c.height = Math.round(m.H * k)
      const ctx = c.getContext('2d')
      ctx.scale(k, k)
      ctx.fillStyle = '#0f0'
      ctx.fillRect(0, 0, m.W, m.H)
      ctx.fillStyle = '#000'
      ctx.fillRect(m.field.x, m.field.y, m.field.w, m.field.h)
      ctx.fillStyle = '#0f0'
      ctx.fillRect(m.card.x, m.card.y, m.card.w, m.card.h)
      ctx.fillStyle = '#f00'
      drawName(ctx, m, 1)
      return c
    }

    const drawName = (ctx, m, k) => {
      const cs = getComputedStyle(h1)
      ctx.save()
      ctx.scale(k, k)
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      ctx.direction = cs.direction
      ctx.textAlign = 'left'
      if ('letterSpacing' in ctx && cs.letterSpacing !== 'normal') ctx.letterSpacing = cs.letterSpacing
      m.lines.forEach((l) => {
        const f = ctx.measureText(l.text)
        const pad = (l.h - f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2
        ctx.fillText(l.text, l.x, l.y + pad + f.fontBoundingBoxAscent)
      })
      ctx.restore()
    }

    const show = () => surface.show(canvas.width, canvas.height, { guard: P.prussian })

    const build = (instant) => {
      api.current.touched = false
      fit()
      const m = measure()
      width = m.W
      height = m.H
      const list = heroStrokes(P, m)
      const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.6e6 / (m.W * m.H)))
      canvas.width = Math.round(m.W * dpr)
      canvas.height = Math.round(m.H * dpr)
      if (!studio) {
        // no WebGL: the same painting, finished
        const ctx = canvas.getContext('2d')
        const k = canvas.width / m.W
        const f = m.field
        const c = m.card
        ctx.save()
        ctx.beginPath()
        ctx.rect(f.x * k, f.y * k, f.w * k, f.h * k)
        ctx.clip()
        paint2d(ctx, compile(list, canvas.width, canvas.height))
        ctx.restore()
        ctx.fillStyle = PAPER
        ctx.fillRect(c.x * k, c.y * k, c.w * k, c.h * k)
        drawName(ctx, m, k)
        el.dataset.painted = 'still'
        return
      }
      scale = Math.min(1500 / Math.max(m.W, m.H), 1.5, dpr)
      W = Math.round(m.W * scale)
      H = Math.round(m.H * scale)
      surface?.dispose()
      surface = studio.surface(W, H, { flow: true })
      surface.setMask(maskFor(m, dpr), 13 * dpr)
      strokes = compile(list, W, H)
      total = duration(strokes)
      extra = []
      t = 0
      el.dataset.painted = 'wet'
      if (instant) {
        t = total
        advance(surface, strokes, total)
      }
      show()
    }

    const drip = (x, y, c) => {
      const len = (60 + Math.random() * 150) * scale
      const r = (3.5 + Math.random() * 4) * scale
      const [d] = compile(
        [{ p: [[x / W, y / H], [(x + (Math.random() - 0.5) * 5) / W, (y + len) / H]], r: r / H, c, d: 2.4, dry: 0, body: 1.1, run: true, seed: Math.random() * 9 }],
        W,
        H
      )
      extra.push({ list: [d], t: 0, total: 2.4 })
    }

    const paintHand = (dt) => {
      const k = 1 - Math.exp(-dt * 16)
      const nx = hand.x + (hand.tx - hand.x) * k
      const ny = hand.y + (hand.ty - hand.y) * k
      const dist = Math.hypot(nx - hand.x, ny - hand.y)
      const r = Math.max(14 * scale, Math.min(W, H) * (hand.down ? 0.062 : 0.04))
      if (dist > 0.6) {
        const c = now.current.brush.c.map(rgb)
        const n = Math.ceil(dist / (r * 0.24))
        for (let i = 0; i < n; i++) {
          surface.stamp({
            ax: hand.x + ((nx - hand.x) * i) / n,
            ay: hand.y + ((ny - hand.y) * i) / n,
            bx: hand.x + ((nx - hand.x) * (i + 1)) / n,
            by: hand.y + ((ny - hand.y) * (i + 1)) / n,
            r,
            along: hand.run,
            seed: hand.seed,
            load: Math.max(0.12, 1 - hand.run / (r * 34)),
            dry: 0.85,
            opacity: hand.down ? 1 : 0.72,
            body: hand.down ? 1.15 : 0.8,
            c1: c[0],
            c2: c[1],
          })
          hand.run += dist / n
        }
        const speed = Math.min(420, dist / Math.max(dt, 0.008)) * 0.17
        const push = { ax: hand.x, ay: hand.y, bx: nx, by: ny, r: r * 1.15, vx: ((nx - hand.x) / dist) * speed, vy: ((ny - hand.y) / dist) * speed }
        hand.x = nx
        hand.y = ny
        hand.still = 0
        hand.wet += dist / r
        settle = 2
        surface.flow(dt, still ? null : push)
        return true
      }
      // where a loaded brush comes to rest, the paint runs
      if (hand.wet > 7 && !still) {
        drip(hand.x + (Math.random() - 0.5) * r, hand.y + r * 0.3, now.current.brush.c)
        hand.wet = 0
      }
      // resting the brush reloads it; holding it down lets more paint go
      hand.run = Math.max(0, hand.run - r * 60 * dt)
      hand.still += dt
      if (hand.down && hand.still > 0.35 && !still) {
        hand.still = -0.5
        drip(hand.x + (Math.random() - 0.5) * r, hand.y + r * 0.3, now.current.brush.c)
      }
      return hand.down
    }

    const frame = (time) => {
      raf = 0
      if (!surface) return
      const dt = Math.min(0.04, (time - (prev || time - 16)) / 1000)
      prev = time
      let busy = false
      let push = null
      // what a stroke leaves moving in the paint behind it, with a little weight downwards
      const wake = (q) => {
        if (!q || q.run || still) return
        const l = Math.hypot(q.bx - q.ax, q.by - q.ay) || 1
        push = { ax: q.ax, ay: q.ay, bx: q.bx, by: q.by, r: q.r, vx: ((q.bx - q.ax) / l) * 46 * scale, vy: ((q.by - q.ay) / l) * 46 * scale + 16 * scale }
        settle = 2
      }
      if (t < total) {
        t = Math.min(total, t + dt)
        wake(advance(surface, strokes, t))
        busy = true
      }
      for (const e of extra) {
        e.t += dt
        wake(advance(surface, e.list, e.t))
        busy = true
      }
      extra = extra.filter((e) => e.t < e.total)
      if (hand.on && paintHand(dt)) busy = true
      else if (settle > 0 && !still) {
        settle -= dt
        surface.flow(dt, push)
        busy = true
      }
      show()
      if ((busy || (hand.on && hand.wet > 7)) && visible) raf = requestAnimationFrame(frame)
      else prev = 0
    }
    const kick = () => {
      if (!raf && surface && visible && !document.hidden) raf = requestAnimationFrame(frame)
    }

    const onMove = (e) => {
      if (!surface) return
      const mouse = e.pointerType === 'mouse'
      const free = !e.target.closest(OFF_LIMITS)
      const paints = free && (mouse ? !still || e.buttons : hand.down && now.current.armed)
      if (!paints) {
        hand.on = hand.down = false
        return
      }
      const r = el.getBoundingClientRect()
      hand.tx = (e.clientX - r.left) * scale
      hand.ty = (e.clientY - r.top) * scale
      if (!hand.on) {
        hand.on = true
        hand.x = hand.tx
        hand.y = hand.ty
        hand.run = hand.wet = 0
        hand.seed = (hand.seed + 1.7) % 11
      }
      if (mouse) hand.down = !!(e.buttons & 1)
      if (t >= total * 0.5) api.current.touched = true
      kick()
    }
    const onDown = (e) => {
      if (e.target.closest(OFF_LIMITS) || (e.pointerType !== 'mouse' && !now.current.armed)) return
      hand.down = true
      hand.on = false
      onMove(e)
    }
    const onUp = (e) => {
      hand.down = false
      if (e.pointerType === 'mouse' || !surface) return
      if (hand.on && hand.wet > 3 && !still) drip(hand.x, hand.y, now.current.brush.c)
      hand.on = false
      kick()
    }
    const onLeave = () => {
      hand.on = hand.down = false
    }

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (!visible) setArmed(false)
      else if (surface && (t < total || settle > 0 || extra.length)) kick()
    })
    const onVisible = () => surface && (t < total || settle > 0 || extra.length) && kick()
    const ro = new ResizeObserver(() => {
      // a phone hides and shows its address bar while scrolling: that is not a new canvas
      if (!width || (Math.abs(el.offsetWidth - width) < 2 && Math.abs(el.offsetHeight - height) < 130)) return
      clearTimeout(timer)
      timer = setTimeout(() => build(true), 200)
    })

    const mount = (withGl) => {
      canvas?.remove()
      canvas = document.createElement('canvas')
      holder.current.appendChild(canvas)
      studio = withGl ? createStudio(canvas) : null
      if (withGl && !studio) {
        canvas.remove()
        canvas = document.createElement('canvas')
        holder.current.appendChild(canvas)
      }
      surface = null
      api.current.dry = !studio
      setDry(!studio)
      canvas.addEventListener('webglcontextlost', () => {
        if (!alive) return
        cancelAnimationFrame(raf)
        raf = 0
        mount(false)
        build(true)
      })
    }

    document.fonts.ready.then(() => {
      if (!alive) return
      mount(true)
      build(still)
      kick()
      io.observe(el)
      ro.observe(el)
      el.addEventListener('pointermove', onMove, { passive: true })
      el.addEventListener('pointerdown', onDown, { passive: true })
      el.addEventListener('pointerup', onUp, { passive: true })
      el.addEventListener('pointercancel', onLeave, { passive: true })
      el.addEventListener('pointerleave', onLeave)
      document.addEventListener('visibilitychange', onVisible)
    })

    api.current.fresh = () => {
      if (!surface) return
      surface.clear()
      strokes = compile(heroStrokes(P, measure()), W, H)
      extra = []
      t = still ? total : 0
      if (still) advance(surface, strokes, total)
      settle = 0
      api.current.touched = false
      kick()
    }
    // a brush chosen from the keyboard makes one stroke by itself
    api.current.stroke = (c) => {
      if (!surface) return
      const m = measure()
      const r = Math.random
      const turn = marks++ % 2
      const y = (k) => (m.field.y + m.field.h * k) / m.H
      const x = (k) => (m.field.x + m.field.w * (turn ? 1 - k : k)) / m.W
      const base = 0.2 + r() * 0.55
      const list = compile([{ p: [[x(0.12 + r() * 0.2), y(base + 0.1)], [x(0.5), y(base - 0.12 + r() * 0.1)], [x(0.95), y(base + 0.08)]], r: 0.05, c, d: still ? 0.001 : 1.1, dry: 0.8, body: 1.15, seed: r() * 10 }], W, H)
      if (still) {
        advance(surface, list, 1)
        show()
      } else extra.push({ list, t: 0, total: 1.1 })
      api.current.touched = true
      kick()
    }
    // the last wall of the page hangs a copy of this canvas
    api.current.copy = (target) => {
      if (!canvas) return
      if (surface) show()
      // the picture without the bare edge round it, nor the taped part when that runs the full width
      const { W: full, field: f, card: c } = measure()
      const k = canvas.width / full
      const low = c.w > f.w * 0.9 ? c.y : f.y + f.h
      const [x, y, w, h] = [f.x, f.y, f.w, low - f.y].map((v) => Math.round(v * k))
      target.width = w
      target.height = h
      const ctx = target.getContext('2d')
      ctx.fillStyle = PAPER
      ctx.fillRect(0, 0, w, h)
      ctx.drawImage(canvas, x, y, w, h, 0, 0, w, h)
    }
    canvasApi.current = api.current

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      io.disconnect()
      ro.disconnect()
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onLeave)
      el.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVisible)
      surface?.dispose()
      studio?.destroy()
      canvas?.remove()
      delete el.dataset.painted
    }
  }, [P, mirror, name, canvasApi])

  const choose = (e, b) => {
    if (touch) {
      // tapping the brush in hand puts it down again
      setArmed(!(armed && brush.id === b.id))
    }
    setBrush(b)
    if (e.detail === 0) api.current.stroke?.(b.c)
  }
  const held = (b) => brush.id === b.id && (!touch || armed)

  return (
    <section ref={section} id="top" className={s.hero} data-armed={armed || undefined} data-dry={dry || undefined} style={{ cursor: dry ? 'auto' : cursor(brush.c[0]) }}>
      <div
        ref={holder}
        className={s.heroCanvas}
        role="img"
        aria-label={`A painting in wet blue, yellow and red. The name ${name.text} is left bare in the blue.`}
      />
      {children}
      <div ref={fieldRef} className={s.field}>
        <h1 ref={heading} className={s.name} data-face={name.latin ? 'latin' : 'other'} style={{ '--ems': name.ems }}>
          {name.lines.map((n, i) => (
            <Fragment key={i}>
              {i > 0 && name.gap}
              <span>{n}</span>
            </Fragment>
          ))}
        </h1>
      </div>
      <div ref={cardRef} className={s.corner} data-tape="">
        {quiet.role && <p className={s.role}>{quiet.role}</p>}
        {quiet.sentence && <p className={s.sentence}>{quiet.sentence}</p>}
        <div className={s.kit}>
          <p className={s.touch} aria-live="polite">
            <bdi>{touch ? (armed ? 'Now paint. Tap the brush again to scroll.' : 'The paint is still wet. Tap a brush to use it.') : 'The paint is still wet, so please touch.'}</bdi>
          </p>
          <div className={s.pigments} role="group" aria-label="Choose a brush">
            {BRUSHES.map((b) => (
              <button
                key={b.id}
                type="button"
                aria-label={b.name}
                title={b.name}
                aria-pressed={held(b)}
                onClick={(e) => choose(e, b)}
                style={{ '--c': b.c[0], '--c2': b.c[1] }}
              />
            ))}
            <button type="button" className={s.fresh} onClick={() => api.current.fresh?.()}>
              Repaint
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
