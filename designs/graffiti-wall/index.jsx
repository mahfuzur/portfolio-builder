import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Can, Cap, Sign } from './Art'
import { paintConcrete, survey } from './concrete'
import Doc from './Doc'
import { clamp, mix, randomFrom, sheet } from './draw'
import { fonts } from './fonts'
import { arrange, modeOf, widthOf } from './layout'
import Map from './Map'
import { model } from './model'
import { paintPiece, setPiece } from './piece'
import { createPaint } from './spray'
import { Bit, Poster, Stencil, Sticker, Tags } from './Things'
import s from './wall.module.css'

const COLORS = { concrete: '#b9b6ae', damp: '#8d8a83', ink: '#16161a', pink: '#ff3d81', teal: '#19c2b5', yellow: '#ffd23f' }
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const CAPS = ['pink', 'teal', 'yellow']
const STRIP = 640 // the concrete is painted in squares this wide
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// which paint each title gets
const schemeOf = (id, c) => ({
  ink: c.ink,
  halo: '#fff8e6',
  light: '#ffffff',
  ...{
    about: { fill: c.pink, top: c.pink, low: c.yellow, cloud: c.teal },
    experience: { fill: c.teal, top: c.teal, low: c.yellow, cloud: c.pink },
    projects: { fill: c.pink, top: c.pink, low: c.teal, cloud: c.yellow },
    skills: { fill: c.yellow, top: c.yellow, low: c.pink, cloud: c.teal },
    education: { fill: c.teal, top: c.teal, low: '#fff8e6', cloud: c.yellow },
    contact: { fill: c.yellow, top: c.yellow, low: c.teal, cloud: c.pink },
  }[id],
})

// Small unlettered things in the gaps: stickers, arrows, a burst where somebody tried a cap.
function scatter(plan, seed) {
  const rnd = randomFrom(`${seed}/bits`)
  const taken = [...Object.values(plan.at), ...Object.values(plan.pieces)].map((b) => [b.x - 14, b.y - 14, b.x + b.w + 14, b.y + b.h + 14])
  const free = (x, y, w, h) => x > (plan.rtl ? plan.wall.corner : 6) && y > 34 && x + w < plan.w - (plan.rtl ? 6 : plan.wall.corner) && y + h < plan.h - 40 && !taken.some((t) => x < t[2] && x + w > t[0] && y < t[3] && y + h > t[1])
  const kinds = ['bolt', 'burst', 'star', 'swirl', 'drop', 'zig', 'arrow', 'rings']
  const bits = []
  const many = Math.round((plan.w * plan.h) / (plan.mode === 'phone' ? 260000 : 420000))
  for (let tries = 0; bits.length < many && tries < many * 40; tries++) {
    const kind = kinds[Math.floor(rnd() * kinds.length)]
    const paper = kind === 'bolt' || kind === 'star' || kind === 'drop'
    const size = paper ? 96 + rnd() * 30 : 110 + rnd() * 60
    const [w, h] = kind === 'arrow' || kind === 'zig' ? [size * 1.6, size * 0.8] : [size, size]
    const [x, y] = [rnd() * plan.w, 40 + rnd() * (plan.h - 160)]
    // the same thing never twice in one window
    if (!free(x, y, w, h) || bits.some((b) => b.kind === kind && Math.abs(b.x - x) < 1700 && Math.abs(b.y - y) < 1700)) continue
    taken.push([x - 210, y - 120, x + w + 210, y + h + 120])
    bits.push({ kind, x, y, w, h, turn: kind === 'burst' ? 0 : (rnd() - 0.5) * 30, flip: plan.rtl && !paper })
  }
  return bits
}

export default function GraffitiWall({ resume, settings }) {
  const m = useMemo(() => model(resume, settings), [resume, settings])
  const colors = useMemo(() => Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, HEX.test(settings?.colors?.[k] || '') ? settings.colors[k] : v])), [settings])
  const stencils = useMemo(() => m.items.filter((i) => i.kind === 'stencil'), [m])
  const finished = settings?.start === 'painted'

  const [live, setLive] = useState(false) // false: the posters the server sends
  const [size, setSize] = useState(null)
  const [plan, setPlan] = useState(null)
  const [done, setDone] = useState(() => new Set(finished ? stencils.map((i) => i.id) : []))
  const [cap, setCap] = useState('pink')
  const [tool, setTool] = useState('spray')
  const [here, setHere] = useState(m.sections[0].id)
  const [hint, setHint] = useState(true)
  const [said, setSaid] = useState('')
  const [touch, setTouch] = useState(false)

  const root = useRef(null)
  const stage = useRef(null)
  const plane = useRef(null)
  const bare = useRef(null)
  const marks = useRef(null)
  const can = useRef(null)
  const cone = useRef(null)
  const frame = useRef(null)
  const shines = useRef({})
  const cam = useRef({ x: 0, y: 0 })
  const paint = useRef(null)
  const now = useRef({})
  const glide = useRef(null)
  const raf = useRef(0)
  const strips = useRef(new globalThis.Map())
  const opened = useRef(false)
  now.current = { plan, size, cap, tool, done, here, colors }

  const view = size ? { w: size.w, h: size.h } : null
  const mode = size ? modeOf(size.w) : 'wide'

  /* ---------- the camera ---------- */

  const place = useCallback(() => {
    const { plan: p, size: v } = now.current
    if (!p || !v || !plane.current) return
    const k = cam.current
    k.x = clamp(k.x, 0, Math.max(0, p.w - v.w))
    k.y = clamp(k.y, 0, Math.max(0, p.h - v.h))
    plane.current.style.transform = `translate3d(${-k.x.toFixed(1)}px, ${-k.y.toFixed(1)}px, 0)`
    root.current.style.setProperty('--along', `${(-k.x).toFixed(0)}px`)
    frame.current?.set(k.x, k.y)
    // the concrete near the window
    const pool = strips.current
    const wall = p.wall
    const [i0, i1] = [Math.floor((k.x - 260) / STRIP), Math.floor((k.x + v.w + 260) / STRIP)]
    const [j0, j1] = [Math.floor((k.y - 200) / STRIP), Math.floor((k.y + v.h + 200) / STRIP)]
    for (let j = Math.max(0, j0); j <= j1 && j * STRIP < p.h; j++)
      for (let i = Math.max(0, i0); i <= i1 && i * STRIP < p.w; i++) {
        const key = `${i},${j}`
        if (pool.has(key)) continue
        const at = sheet(STRIP, Math.min(STRIP, p.h - j * STRIP), v.dpr)
        paintConcrete(at, wall, i * STRIP, j * STRIP, now.current.colors)
        at.c.style.cssText = `position:absolute;left:${i * STRIP}px;top:${j * STRIP}px;width:${at.w}px;height:${at.h}px`
        bare.current.append(at.c)
        pool.set(key, at.c)
      }
    if (pool.size > 26)
      for (const [key, c] of pool) {
        const [i, j] = key.split(',').map(Number)
        if (i < i0 - 1 || i > i1 + 1 || j < j0 - 1 || j > j1 + 1) {
          c.remove()
          pool.delete(key)
        }
      }
    paint.current?.near(k.x, k.y, v.w, v.h)
    // the stretch in the middle of the window
    const [mx, my] = [k.x + v.w * (p.mode === 'phone' ? 0.5 : p.rtl ? 0.72 : 0.28), k.y + v.h * (p.mode === 'phone' ? 0.24 : 0.4)]
    let best = null
    for (const x of m.sections) {
      const b = p.sections[x.id]
      const d = Math.max(b.x - mx, mx - b.x - b.w, 0) + Math.max(b.y - my, my - b.y - b.h, 0)
      if (!best || d < best.d) best = { d, id: x.id }
    }
    if (best.id !== now.current.here) setHere(best.id)
  }, [m])

  const step = useCallback(
    (t) => {
      raf.current = 0
      const g = glide.current
      if (!g) return
      if (g.vx !== undefined) {
        // a push that dies away
        const dt = Math.min(40, t - (g.last || t - 16))
        g.last = t
        cam.current.x -= g.vx * dt
        cam.current.y -= g.vy * dt
        const f = Math.exp(-dt / 260)
        g.vx *= f
        g.vy *= f
        if (Math.hypot(g.vx, g.vy) < 0.02) glide.current = null
      } else {
        g.start ??= t
        const p = clamp((t - g.start) / g.ms)
        const e = p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2
        cam.current.x = mix(g.from.x, g.to.x, e)
        cam.current.y = mix(g.from.y, g.to.y, e)
        if (p >= 1) glide.current = null
      }
      place()
      if (glide.current && !raf.current) raf.current = requestAnimationFrame(step)
    },
    [place]
  )
  const kick = useCallback(() => {
    if (!raf.current) raf.current = requestAnimationFrame(step)
  }, [step])
  const pan = useCallback(
    (dx, dy) => {
      glide.current = null
      cam.current.x += dx
      cam.current.y += dy
      place()
    },
    [place]
  )
  const goTo = useCallback(
    (x, y, ms) => {
      const { plan: p, size: v } = now.current
      if (!p) return
      const to = { x: clamp(x, 0, Math.max(0, p.w - v.w)), y: clamp(y, 0, Math.max(0, p.h - v.h)) }
      const far = Math.hypot(to.x - cam.current.x, to.y - cam.current.y)
      if (reduced() || far < 2) {
        glide.current = null
        cam.current = to
        return place()
      }
      glide.current = { from: { ...cam.current }, to, ms: ms || clamp(380 + far * 0.32, 420, 1300) }
      kick()
    },
    [kick, place]
  )
  const visit = useCallback((id) => goTo(now.current.plan.sections[id].goX, now.current.plan.sections[id].goY), [goTo])
  // bring one thing into the window, if it is not there already
  const seek = useCallback(
    (id) => {
      const { plan: p, size: v } = now.current
      const b = p?.at[id]
      if (!b) return
      const to = glide.current?.to || cam.current
      const pad = v.w < 600 ? 14 : 40
      const fit = (a, len, from, room) => (len + pad * 2 > room ? a - pad : a - pad < from ? a - pad : a + len + pad > from + room ? a + len + pad - room : from)
      const [x, y] = [fit(b.x, b.w, to.x, v.w), fit(b.y, b.h, to.y, v.h)]
      if (Math.abs(x - to.x) > 1 || Math.abs(y - to.y) > 1) goTo(x, y)
    },
    [goTo]
  )

  /* ---------- setting up ---------- */

  useEffect(() => {
    const before = document.body.style.background
    document.body.style.background = colors.damp
    return () => {
      document.body.style.background = before
    }
  }, [colors])

  // the wall takes over from the posters once it is known that it can be drawn and its lettering has arrived
  useBeforePaint(() => {
    if (!sheet(2, 2)) return
    let off = false
    const css = getComputedStyle(root.current)
    const face = (v) => css.getPropertyValue(v).trim()
    const text = [m.name, ...m.sections.map((x) => x.title)].join('') || 'A'
    const wait = Promise.all([
      ...['--gw-solid', '--gw-shade', '--gw-stencil', '--gw-marker'].map((v) => document.fonts.load(`400 40px ${face(v)}`, 'Aa')),
      document.fonts.load(`700 40px ${face('--gw-stencil')}`, 'Aa'),
      ...['--gw-noto', '--gw-arabic', '--gw-hebrew'].map((v) => document.fonts.load(`900 40px ${face(v)}`, text)),
    ]).catch(() => {})
    Promise.race([wait, new Promise((r) => setTimeout(r, 4000))]).then(() => {
      if (off) return
      // with reduced motion the wall is met finished; "Start again" puts the stencils up for whoever wants to spray
      if (reduced()) setDone(new Set(stencils.map((i) => i.id)))
      setLive(true)
    })
    setTouch(window.matchMedia('(pointer: coarse)').matches)
    return () => {
      off = true
    }
  }, [m, stencils])

  // how large the window on to the wall is. The address bar of a phone coming and going is not a new window.
  useBeforePaint(() => {
    if (!live) return
    const el = stage.current
    let timer
    const measure = () => {
      const [w, h] = [el.clientWidth, el.clientHeight]
      if (w < 40 || h < 40) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      setSize((v) => (v && v.w === w && v.h === h && v.dpr === dpr ? v : { w, h, dpr, base: v && v.w === w && Math.abs(v.base - h) < 130 ? v.base : h }))
    }
    measure()
    const watch = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(measure, 120)
    })
    watch.observe(el)
    return () => {
      watch.disconnect()
      clearTimeout(timer)
    }
  }, [live])

  // everything has been set at its own width: measure it, and hang it
  const [w, base, dpr] = [size?.w, size?.base, size?.dpr]
  useBeforePaint(() => {
    if (!w) return
    const boxes = {}
    plane.current.querySelectorAll('[data-item]').forEach((el) => (boxes[el.dataset.item] = { w: el.offsetWidth, h: el.offsetHeight }))
    const css = getComputedStyle(root.current)
    const face = (v) => css.getPropertyValue(v).trim()
    const ctx = document.createElement('canvas').getContext('2d')
    const faces = { solid: face('--gw-solid'), shade: face('--gw-shade'), heavy: `${face('--gw-noto')}, ${face('--gw-arabic')}, ${face('--gw-hebrew')}, "Arial Black", system-ui, sans-serif` }
    const titles = Object.fromEntries(m.sections.map((x) => [x.id, x.id === 'about' ? m.name : x.title]))
    const p = arrange(m, { mode: modeOf(w), vw: w, view: base, size: (id) => boxes[id], piece: (id, box, o) => setPiece(ctx, titles[id], box, faces, { ...o, seed: `${m.name}/${id}` }) })
    p.rtl = m.rtl
    p.wall = survey({ w: p.w, h: p.h, seed: m.name, narrow: p.mode === 'phone', rtl: m.rtl, words: m.items.filter((i) => i.kind === 'stencil' || i.kind === 'tags').map((i) => p.at[i.id]) })
    p.bits = scatter(p, m.name)
    strips.current.forEach((c) => c.remove())
    strips.current.clear()
    const was = now.current.plan
    const at = now.current.here
    glide.current = null
    now.current.plan = p
    const start = p.sections[was ? at : 'about']
    cam.current = { x: start.goX, y: start.goY }
    setPlan(p)
  }, [m, w, base, dpr])

  // paint the pieces and pick up the can
  useBeforePaint(() => {
    if (!plan) return
    const list = m.sections.map((x) => x.id)
    const timers = []
    const jobs = list.map((id) => () => {
      const host = shines.current[id]
      const b = plan.pieces[id]
      if (!host || !b) return
      const body = sheet(b.w, b.h, dpr)
      const light = sheet(b.w, b.h, dpr)
      paintPiece(body, light, b.plan, schemeOf(id, colors))
      light.c.dataset.light = ''
      host.replaceChildren(body.c, light.c)
    })
    jobs[0]()
    jobs.slice(1).forEach((job, i) => timers.push(setTimeout(job, 60 + i * 50)))

    const engine = createPaint({
      marks: marks.current,
      can: can.current,
      cone: cone.current,
      colors,
      R: plan.mode === 'phone' ? 33 : 42,
      dpr,
      still: reduced,
      wall: plan,
      onDone: (id) => {
        const item = m.items.find((i) => i.id === id)
        setHint(false)
        setDone((d) => new Set(d).add(id))
        setSaid(`Painted: ${item.say}.`)
      },
    })
    paint.current = engine
    engine.set(
      m.items
        .filter((i) => i.kind !== 'tags')
        .map((i) => {
          const el = plane.current.querySelector(`[data-item="${i.id}"]`)
          return { id: i.id, type: i.kind === 'stencil' ? 'stencil' : 'paper', state: now.current.done.has(i.id) ? 'down' : 'up', el, words: el.querySelector('[data-words]'), host: el.querySelector('[data-host]'), ...plan.at[i.id], rot: (lean(i) * Math.PI) / 180, seed: i.id, look: i.look }
        })
    )
    place()

    // the can waits by the first stencil that still hangs
    const rest = () => {
      const next = m.items.find((i) => i.kind === 'stencil' && !now.current.done.has(i.id))
      // with nothing left to spray it stays out of the way until the pointer brings it
      if (!next) return engine.aim(-400, -400)
      const b = plan.at[next.id]
      engine.aim(b.x + (m.rtl ? 40 : b.w - 74), b.y + Math.min(b.h * 0.42, 150))
    }
    // the opening: the line of light goes along the name in one pass
    const light = shines.current.about?.querySelector('[data-light]')
    if (opened.current || reduced() || !light) rest()
    else {
      const b = plan.pieces.about
      const draw = (e) => {
        const edge = m.rtl ? 100 - e * 118 : e * 118 - 9
        const mask = e >= 1 ? 'none' : `linear-gradient(${m.rtl ? 270 : 90}deg, #000 ${(m.rtl ? 100 - edge : edge) - 7}%, transparent ${(m.rtl ? 100 - edge : edge) + 3}%)`
        light.style.maskImage = light.style.webkitMaskImage = mask
      }
      draw(0)
      const rows = b.plan.lines.length
      timers.push(
        setTimeout(
          () =>
            engine.light({
              ms: 1500,
              draw,
              path: (e) => [b.x + b.w * (m.rtl ? 0.96 - e * 0.92 : 0.04 + e * 0.92), b.y + b.h * (0.42 + (rows > 1 ? 0.2 : 0.06) * Math.sin(e * Math.PI * 3))],
              done: (cut) => {
                opened.current = true
                if (!cut) rest()
              },
            }),
          450
        )
      )
    }
    return () => {
      timers.forEach(clearTimeout)
      engine.end()
      paint.current = null
    }
    // the stencils already down are read once, when the wall is hung
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan])

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current)
      raf.current = 0
    },
    []
  )

  /* ---------- hands ---------- */

  useEffect(() => {
    const el = stage.current
    if (!plan || !el) return
    const held = new globalThis.Map()
    let mine = null // the finger or mouse button that is doing something
    let speed = [0, 0, 0]
    const at = (e) => {
      const b = el.getBoundingClientRect()
      return [e.clientX - b.left, e.clientY - b.top]
    }
    const onWall = (p) => [p[0] + cam.current.x, p[1] + cam.current.y]
    const down = (e) => {
      if (e.target.closest?.('a[href]') && e.button === 0) return
      if (e.pointerType === 'mouse' && e.button > 2) return
      if (e.pointerType === 'touch') setTouch(true)
      paint.current?.stopLight()
      const p = at(e)
      held.set(e.pointerId, p)
      try {
        el.setPointerCapture(e.pointerId)
      } catch {}
      glide.current = null
      speed = [0, 0, e.timeStamp]
      if (held.size > 1) {
        // a second finger: this is moving, not spraying
        if (mine?.kind === 'spray') paint.current?.release()
        mine = { kind: 'move' }
        return
      }
      const kind = now.current.tool === 'move' || e.button === 1 || e.button === 2 ? 'move' : 'spray'
      mine = { kind, id: e.pointerId, from: p, t: e.timeStamp, moved: false, started: false }
      if (kind === 'move') el.dataset.held = ''
      else {
        // a moment's pause tells a tap, and a second finger, from the start of a line
        mine.timer = setTimeout(() => begin(mine), e.pointerType === 'mouse' ? 140 : 90)
      }
    }
    const begin = (h) => {
      if (h !== mine || h.started || h.kind !== 'spray') return
      h.started = true
      clearTimeout(h.timer)
      paint.current?.press(...onWall(h.from), now.current.colors[now.current.cap])
    }
    const move = (e) => {
      const p = at(e)
      if (!held.has(e.pointerId)) {
        if (e.pointerType === 'mouse' && now.current.tool === 'spray' && paint.current && !paint.current.busy) paint.current.aim(...onWall(p))
        return
      }
      const q = held.get(e.pointerId)
      held.set(e.pointerId, p)
      if (!mine) return
      if (mine.from && Math.hypot(p[0] - mine.from[0], p[1] - mine.from[1]) > 6) mine.moved = true
      if (mine.kind === 'move') {
        const n = held.size
        const [dx, dy] = [(p[0] - q[0]) / n, (p[1] - q[1]) / n]
        pan(-dx, -dy)
        const dt = Math.max(4, e.timeStamp - speed[2])
        speed = [mix(speed[0], dx / dt, 0.4), mix(speed[1], dy / dt, 0.4), e.timeStamp]
        return
      }
      if (mine.moved && !mine.started) begin(mine)
      if (!mine.started) return
      const list = e.getCoalescedEvents?.() || []
      for (const c of list.length ? list : [e]) paint.current?.drag(...onWall(at(c)))
    }
    const up = (e) => {
      if (!held.delete(e.pointerId)) return
      if (held.size) return
      delete el.dataset.held
      const h = mine
      mine = null
      if (!h) return
      clearTimeout(h.timer)
      if (h.kind === 'spray' && h.started) paint.current?.release()
      // a tap on a stencil: the can does it by itself
      if (h.from && !h.moved && !h.started && e.type === 'pointerup' && e.button !== 2) {
        const t = paint.current?.hit(...onWall(h.from))
        if (t) paint.current.auto(t.id, { color: now.current.colors[now.current.cap] })
        else if (h.kind === 'spray') {
          paint.current?.press(...onWall(h.from), now.current.colors[now.current.cap])
          setTimeout(() => paint.current?.release(), 60)
        }
      } else if (h.kind === 'move' && !reduced() && e.timeStamp - speed[2] < 60 && Math.hypot(speed[0], speed[1]) > 0.15) {
        glide.current = { vx: speed[0], vy: speed[1] }
        kick()
      }
    }
    const wheel = (e) => {
      if (e.ctrlKey) return
      e.preventDefault()
      paint.current?.stopLight()
      const k = e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? 600 : 1
      let [dx, dy] = [e.deltaX * k, e.deltaY * k]
      const { plan: p, size: v } = now.current
      if (e.shiftKey && !dx) [dx, dy] = [dy, 0]
      if (p.mode !== 'phone' && !e.shiftKey) {
        // a mouse has one wheel, and the wall runs sideways. A trackpad moves both ways, and what is left of
        // a push against the top or the foot of the wall carries on along it.
        const wheelOnly = !dx && (e.deltaMode === 1 || (Math.abs(e.wheelDeltaY || 0) % 120 === 0 && Math.abs(dy) >= 60))
        const way = p.rtl ? -1 : 1
        const y = cam.current.y + dy
        const room = Math.max(0, p.h - v.h)
        const over = wheelOnly ? dy : y < 0 ? y : y > room ? y - room : 0
        if (!dx) {
          dx = over * way
          dy -= over
        }
      }
      pan(dx, dy)
    }
    const menu = (e) => !e.target.closest?.('a[href]') && e.preventDefault()
    const slip = () => {
      // the browser tried to scroll the stage by itself
      if (el.scrollLeft || el.scrollTop) el.scrollLeft = el.scrollTop = 0
    }
    const on = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['wheel', wheel, { passive: false }], ['contextmenu', menu], ['scroll', slip]]
    on.forEach(([k, f, o]) => el.addEventListener(k, f, o))
    return () => {
      clearTimeout(mine?.timer)
      on.forEach(([k, f, o]) => el.removeEventListener(k, f, o))
    }
  }, [plan, pan, kick])

  // the arrow keys walk along the wall, unless something else is using them
  useEffect(() => {
    if (!plan) return
    const key = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, [role="slider"], [role="radiogroup"]')) return
      const v = now.current.size
      const by = { ArrowLeft: [-0.3, 0], ArrowRight: [0.3, 0], ArrowUp: [0, -0.3], ArrowDown: [0, 0.3], PageDown: [0.9, 0], PageUp: [-0.9, 0] }[e.key]
      if (!by) {
        if (e.key === 'Home') visit('about')
        else if (e.key === 'End') visit(m.sections.at(-1).id)
        else return
        e.preventDefault()
        return
      }
      e.preventDefault()
      const from = glide.current?.to || cam.current
      let [dx, dy] = by
      if (e.key.startsWith('Page') && (now.current.plan.mode === 'phone' || m.rtl)) [dx, dy] = now.current.plan.mode === 'phone' ? [0, dx] : [-dx, 0]
      goTo(from.x + dx * v.w, from.y + dy * v.h, 320)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [plan, goTo, visit, m])

  /* ---------- by itself ---------- */

  const spray = (id) => {
    paint.current?.stopLight()
    // the button goes when the card falls, so hand its focus to the words
    plane.current.querySelector(`[data-item="${id}"] article`)?.focus({ preventScroll: true })
    paint.current?.near(cam.current.x, cam.current.y, size.w, size.h)
    paint.current?.auto(id, { color: colors[cap] })
  }
  const all = done.size >= stencils.length
  const paintAll = () => {
    const engine = paint.current
    if (!engine) return
    engine.stopLight()
    if (all) {
      engine.clean()
      setDone(new Set())
      setSaid('The stencils are up again.')
      requestAnimationFrame(place)
      return
    }
    const k = cam.current
    const left = stencils.filter((i) => !done.has(i.id))
    const seen = left.filter((i) => {
      const b = plan.at[i.id]
      return b.x < k.x + size.w - 20 && b.x + b.w > k.x + 20 && b.y < k.y + size.h - 20 && b.y + b.h > k.y + 20
    })
    left.filter((i) => !seen.includes(i)).forEach((i) => engine.finish(i.id, { quiet: true }))
    seen.forEach((i, n) => engine.auto(i.id, { color: colors[CAPS[(CAPS.indexOf(cap) + n) % 3]], wait: n * 260, lead: n === 0 }))
    setSaid(`Everything is painted: ${stencils.length} ${stencils.length === 1 ? 'stencil' : 'stencils'}.`)
  }

  const vars = Object.fromEntries(Object.entries(colors).map(([k, v]) => [`--${k}`, v]))

  const show = (item, head) => {
    const box = plan?.at[item.id]
    const focus = (e) => {
      paint.current?.stopLight()
      if (e.target.matches(':focus-visible')) seek(item.id)
    }
    const body =
      item.kind === 'stencil' ? (
        <Stencil item={item} down={done.has(item.id)} live head={head} onSpray={spray} onFocus={focus} />
      ) : item.kind === 'poster' ? (
        <Poster item={item} box={box} colors={colors} live head={head} onFocus={focus} />
      ) : item.kind === 'tags' ? (
        <Tags item={item} />
      ) : (
        <Sticker item={item} box={box} colors={colors} live onFocus={focus} />
      )
    return (
      <div key={item.id} data-item={item.id} className={s.item} style={{ width: widthOf(item, mode, size.w), left: box?.x || 0, top: box?.y || 0, transform: `rotate(${lean(item)}deg)` }}>
        {body}
      </div>
    )
  }

  return (
    <div ref={root} className={`${s.root} ${fonts}`} style={vars} data-live={live || undefined} data-rtl={m.rtl || undefined}>
      <Doc m={m} colors={colors} hidden={live} />
      {live && (
        <main className={s.scene}>
          <div ref={stage} className={s.stage} data-tool={tool} data-mode={mode}>
            <div ref={plane} className={s.plane} style={plan ? { width: plan.w, height: plan.h } : { visibility: 'hidden' }}>
              <div ref={bare} aria-hidden="true" />
              {plan?.bits.map((b, i) => (
                <Bit key={`${plan.w}-${i}`} bit={b} colors={colors} />
              ))}
              {plan &&
                m.sections.map((x) => {
                  const b = plan.pieces[x.id]
                  return <div key={x.id} ref={(el) => void (shines.current[x.id] = el)} className={s.piece} aria-hidden="true" style={{ left: b.x, top: b.y, width: b.w, height: b.h }} />
                })}
              <div ref={marks} aria-hidden="true" className={s.marks} />
              {size &&
                m.sections.map((x) => (
                  <section key={x.id} aria-labelledby={`gw-${x.id}`}>
                    {x.id === 'about' ? (
                      <h1 id="gw-about" className={s.sr} dir="auto">{m.name}</h1>
                    ) : (
                      <h2 id={`gw-${x.id}`} className={s.sr}>{x.title}</h2>
                    )}
                    {x.items.map((i) => show(i, x.id === 'about' ? 'h2' : 'h3'))}
                  </section>
                ))}
              <div ref={can} className={s.can} aria-hidden="true" data-small={mode === 'phone' || undefined} data-away={tool === 'move' || undefined}>
                <canvas ref={cone} width="160" height="160" />
                <Can color={colors[cap]} />
              </div>
            </div>
            {plan && hint && stencils.length > 0 && !all && (
              <p className={s.hint}>{tool === 'move' ? 'Drag to move along the wall' : touch ? 'Drag to spray. Two fingers move the wall.' : 'Hold the button and drag over a stencil. Scroll to walk along the wall.'}</p>
            )}
          </div>

          <div className={s.kerb}>
            <div className={s.crate} role="radiogroup" aria-label="Colour of the cap">
              {CAPS.map((k) => (
                <label key={k} data-on={cap === k || undefined}>
                  <input type="radio" name="gw-cap" value={k} checked={cap === k} onChange={() => (setCap(k), setTool('spray'))} />
                  <Cap color={colors[k]} />
                  <span className={s.sr}>{k[0].toUpperCase() + k.slice(1)}</span>
                </label>
              ))}
            </div>
            <div className={s.tools} role="radiogroup" aria-label="What dragging does">
              {['spray', 'move'].map((k) => (
                <label key={k} data-on={tool === k || undefined}>
                  <input type="radio" name="gw-tool" value={k} checked={tool === k} onChange={() => setTool(k)} />
                  <Sign kind={k} />
                  <span>{k === 'spray' ? 'Spray' : 'Move'}</span>
                </label>
              ))}
            </div>
            <nav className={s.nav} aria-label="Pieces on the wall">
              {plan && <Map ref={frame} m={m} plan={plan} view={view} done={done} colors={colors} onGo={(x, y, ms) => (paint.current?.stopLight(), goTo(x, y, ms))} onPan={pan} at={cam} />}
              <ul>
                {m.sections.map((x) => (
                  <li key={x.id}>
                    <button type="button" aria-current={here === x.id || undefined} onClick={() => (paint.current?.stopLight(), visit(x.id))}>
                      {x.id === 'about' && !x.items.length ? 'Name' : x.nav}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
            {stencils.length > 0 && (
              <button type="button" className={s.all} onClick={paintAll}>
                <b>{all ? 'Start again' : 'Paint it all'}</b>
                <small>{all ? <span>stencils back up</span> : <>{done.size} of {stencils.length}<span> painted</span></>}</small>
              </button>
            )}
          </div>
          <p className={s.sr} role="status">
            {said}
          </p>
        </main>
      )}
    </div>
  )
}

// nothing on this wall was hung with a level
function lean(item) {
  const n = [...item.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7)
  const most = item.kind === 'tags' ? 1.5 : item.kind === 'sticker' ? 9 : item.look === 'plaque' ? 0.5 : item.kind === 'poster' ? 2.6 : 1.7
  return Math.round(((n / 997) * 2 - 1) * most * 100) / 100
}
